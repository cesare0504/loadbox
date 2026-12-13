const MAX=800000,TTL=300000;
const hex=b=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');
const hash=async v=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v))));
const secret=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const validToken=s=>/^[0-9a-f]{64}$/.test(s??'');
const validCode=s=>/^\d{6}$/.test(s??'');
function code6(){let n;do{n=crypto.getRandomValues(new Uint32Array(1))[0]}while(n>=4294000000);return String(n%1000000).padStart(6,'0')}
function json(d,status=200){return Response.json(d,{status,headers:{'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}})}
const fail=(status,error)=>json({error},status);
const snapshotOk=s=>s?.schema==='rollworkbench-2'&&Array.isArray(s.state?.items)&&s.state.items.length<=60&&Array.isArray(s.db?.profiles)&&s.db.profiles.length<=1000&&Array.isArray(s.db?.records)&&s.db.records.length<=10000;
async function read(req,limit){
 if(!req.body||+req.headers.get('Content-Length')>limit)throw 413;
 const rd=req.body.getReader(),d=new TextDecoder();let count=0,raw='';
 while(true){const r=await rd.read();if(r.done)break;count+=r.value.byteLength;if(count>limit){await rd.cancel();throw 413}raw+=d.decode(r.value,{stream:true})}
 return JSON.parse(raw+d.decode());
}
export async function sync(req,env){
 try{
  if(!env.DB)return fail(503,'资料库暂不可用');
  const u=new URL(req.url),route=u.pathname.slice('/api/sync/'.length),method=req.method,now=Date.now();
  if(!['GET','POST','PUT','DELETE'].includes(method))return fail(405,'方法不支持');
  if(method!=='GET'&&req.headers.get('Origin')&&req.headers.get('Origin')!==u.origin)return fail(403,'来源不匹配');
  const q=(sql,...args)=>env.DB.prepare(sql).bind(...args);
  const ip=req.headers.get('CF-Connecting-IP')||'unknown';
  async function limit(k,n,ms){
    const bucket=Math.floor(now/ms),key=await hash(k+':'+bucket);
    const out=await q('INSERT INTO limits VALUES(?,?,1) ON CONFLICT(rate_key) DO UPDATE SET n=n+1 RETURNING n',key,(bucket+2)*ms).first();
    return out.n<=n;
  }
  const token=req.headers.get('Authorization')?.match(/^Bearer ([0-9a-f]{64})$/)?.[1];
  const th=token?await hash(token):null;
  const device=th?await q('SELECT vault_id FROM devices WHERE token_hash=?',th).first():null;
  if(route==='create'&&method==='POST'){
   if(!await limit('create:'+ip,8,600000)||!await limit('create-global',80,600000))return fail(429,'创建太频繁，请稍后再试');
   const d=await read(req,MAX);
   if(!snapshotOk(d.snapshot))return fail(400,'资料格式不正确');
   const id=crypto.randomUUID(),tok=secret(),key=await hash(tok);
   await env.DB.batch([q('INSERT INTO vaults VALUES(?,?,?,1,?)',id,key,JSON.stringify(d.snapshot),now),q('INSERT INTO devices VALUES(?,?,?)',key,id,now),q('DELETE FROM limits WHERE expires<?',now),q('DELETE FROM pairs WHERE expiry<?',now)]);
   return json({token:tok,rev:1},201);
  }
  if(route==='claim'&&method==='POST'){
   if(!await limit('claim:'+ip,12,TTL)||!await limit('claim-global',150,60000))return fail(429,'尝试过多，请稍后再试');
   const d=await read(req,4096);if(!validCode(d.code)||!validToken(d.token))return fail(400,'请填写六位数字');
   const cand=await hash(d.token),finger=cand.slice(0,8).toUpperCase();
   const r=await q('UPDATE pairs SET candidate=?,fingerprint=? WHERE code=? AND expiry>? AND approved=0 AND candidate IS NULL',cand,finger,d.code,now).run();
   if(!r.meta.changes)return fail(404,'配对码无效、已用过或过期');
   return json({finger,expiresIn:300});
  }
  if(!device)return fail(401,'此设备尚未连接');
  const id=device.vault_id;
  if(route==='state'&&method==='GET'){
   const v=await q('SELECT snapshot,rev,updated FROM vaults WHERE id=?',id).first();if(!v)return fail(404,'资料库不存在');
   const version=u.searchParams.get('rev');
   return +version===v.rev&&version!==null?json({rev:v.rev,unchanged:true}):json({rev:v.rev,updated:v.updated,snapshot:JSON.parse(v.snapshot)});
  }
  if(route==='state'&&method==='PUT'){
   if(!await limit('write:'+th,120,60000))return fail(429,'同步过于频繁');
   const d=await read(req,MAX);if(!Number.isSafeInteger(d.rev)||!snapshotOk(d.snapshot))return fail(400,'同步数据无效');
   const r=await q('UPDATE vaults SET snapshot=?,rev=rev+1,updated=? WHERE id=? AND rev=?',JSON.stringify(d.snapshot),now,id,d.rev).run();
   if(!r.meta.changes)return fail(409,'另一台设备更新过，未覆盖任何数据');
   return json({rev:d.rev+1,updated:now});
  }
  if(route==='code'&&method==='POST'){
   if(!await limit('code:'+th,8,TTL))return fail(429,'请稍后再生成');
   await q('DELETE FROM pairs WHERE expiry<? OR host_hash=?',now,th).run();
   for(let i=0;i<10;i++){const c=code6(),r=await q('INSERT OR IGNORE INTO pairs(code,vault_id,host_hash,expiry) VALUES(?,?,?,?)',c,id,th,now+TTL).run();
    if(r.meta.changes)return json({code:c,expiry:now+TTL});}
   return fail(503,'暂时不能生成码');
  }
  if(route==='pair'&&method==='GET'){
   const c=u.searchParams.get('code');
   if(!validCode(c))return fail(400,'配对码无效');
   const a=await q('SELECT fingerprint,approved,expiry FROM pairs WHERE code=? AND host_hash=? AND expiry>?',c,th,now).first();
   return a?json({finger:a.fingerprint,approved:!!a.approved,expiry:a.expiry}):fail(404,'配对已过期');
  }
  if(route==='approve'&&method==='POST'){
   const d=await read(req,4096);
   if(!validCode(d.code)||!/^[0-9A-F]{8}$/.test(d.finger??''))return fail(400,'设备校验号不正确');
   const p=await q('SELECT candidate FROM pairs WHERE code=? AND host_hash=? AND fingerprint=? AND approved=0 AND expiry>?',d.code,th,d.finger,now).first();
   if(!p)return fail(404,'配对请求无效或已过期');
   const [x]=await env.DB.batch([
    q('INSERT OR IGNORE INTO devices SELECT candidate,vault_id,? FROM pairs WHERE code=? AND host_hash=? AND fingerprint=? AND approved=0 AND expiry>?',now,d.code,th,d.finger,now),
    q('UPDATE pairs SET approved=1 WHERE code=? AND host_hash=? AND fingerprint=? AND expiry>?',d.code,th,d.finger,now)]
   );
   if(!x.meta.changes)return fail(409,'这台设备已连接，或请求已失效');
   return json({approved:true});
  }
  if(route==='vault'&&method==='DELETE'){
   const v=await q('SELECT owner_hash FROM vaults WHERE id=?',id).first();
   if(v?.owner_hash!==th)return fail(403,'只有创建这份资料库的设备可删除云端资料');
   await env.DB.batch([q('DELETE FROM pairs WHERE vault_id=?',id),q('DELETE FROM devices WHERE vault_id=?',id),q('DELETE FROM vaults WHERE id=?',id)]);
   return json({deleted:true});
  }
  if(route==='device'&&method==='DELETE'){
   await env.DB.batch([q('DELETE FROM pairs WHERE host_hash=?',th),q('DELETE FROM devices WHERE token_hash=?',th)]);
   return json({disconnected:true});
  }
  return fail(404,'接口不存在');
 }catch(e){return typeof e==='number'?fail(e,'备份过大，请先导出归档后再同步'):e instanceof SyntaxError?fail(400,'资料格式不正确'):fail(503,'同步服务暂不可用，本机资料不受影响');}
}
