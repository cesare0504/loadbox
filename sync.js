(()=>{
if(lb23IsSim||lb23Offline)return;
const key='cargo-sync-device-v1';
const getEl=id=>document.getElementById(id);
let session=null,code=null,request=null,busy=false,applying=false,conflict=false,waiting=null;
try{const raw=JSON.parse(localStorage.getItem(key));if(/^[a-f0-9]{64}$/.test(raw?.token)&&Number.isInteger(raw?.rev))session=raw;}catch{}
const snap=()=>({schema:'rollworkbench-2',state:withLegacy({...state,groupMode:state.groupMode??'off',anchorChoice:state.anchorChoice===undefined?(state.anchor?'yes':null):state.anchorChoice,boxModeChoice:state.boxModeChoice===undefined?(state.boxmode||null):state.boxModeChoice}),db});
const hex=b=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');
const digest=async obj=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(obj)))));
const newDevice=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const msg=t=>getEl('syncStatus').textContent=t;
const remember=(token,rev,base)=>{
 const next={token,rev,base};
 localStorage.setItem(key,JSON.stringify(next));session=next;
};
async function api(path,method='GET',data,auth=session?.token){
 const headers={Accept:'application/json'};
 if(auth)headers.Authorization='Bearer '+auth;
 if(data!==undefined)headers['Content-Type']='application/json';
 const r=await fetch('/api/sync/'+path,{method,headers,cache:'no-store',...(data!==undefined?{body:JSON.stringify(data)}:{})});
 const out=await r.json().catch(()=>({error:'同步服务暂不可用'}));
 if(!r.ok||out.error)throw Object.assign(new Error(out.error||'同步失败'),{status:r.status});
 return out;
}
function checked(s){
 try{lb2CheckBackup(s);}catch{throw new Error('云端备份格式不完整，本机资料未更改');}
}
function adopt(s){
 checked(s);
 const prior={state,db,plan,lb23Run},old=localStorage.getItem(v2db),stored=localStorage.getItem(storage);
 const candidate=withLegacy(s.state);
 applying=true;
 try{
  localStorage.setItem(storage,JSON.stringify(candidate));
  localStorage.setItem(v2db,JSON.stringify(s.db));
  lb23Run=null;plan=null;db=s.db;state=candidate;
  getEl('lb23ResultBody').replaceChildren();refresh();
 }catch(e){
  ({state,db,plan,lb23Run}=prior);
  for(const [k,v] of [[storage,stored],[v2db,old]])if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);
  throw e;
 }finally{applying=false;}
}
function alreadyHasLocal(){return lb24Previous||lb24Keep()||db.records.length>0||db.profiles.length>0;}
function paint(){
 const x=getEl('syncContent');
 if(waiting){
  x.innerHTML='<p class="next">请在原设备确认这个校验号：<strong>'+waiting.finger+'</strong></p><div class="tight next"><button onclick="syncCancelWait()">取消等待</button></div>';return;
 }
 if(!session){
  x.innerHTML='<p class="help">不连接也能完整试算。开启后，本机当前方案、规格档案和实装记录才会存入私人云端资料库。</p><div class="tight next"><button class="primary" onclick="syncCreate()">开启同步</button><button onclick="syncJoinForm()">连接已有文件夹</button></div>';return;
 }
 if(conflict){
  x.innerHTML='<p class="notice next">另一台设备也改了资料，本机和云端都没被覆盖。请先下载本机备份，再决定是否使用云端副本。</p><div class="tight next"><button onclick="exportBackup()">导出本机完整备份</button><button onclick="syncUseCloud()">使用云端副本</button></div>';return;
 }
 x.innerHTML='<div class="tight next"><button class="primary" onclick="syncCode()">生成六位配对码</button><button onclick="syncNow()">立即同步</button><button onclick="syncUseCloud()">使用云端副本</button><button onclick="syncDisconnect()">断开本机</button><button onclick="syncDelete()">删除云端资料库</button></div>'+
 (code?'<p class="next">配对码（五分钟内有效，仅一次）： <strong style="font-size:1.6rem;letter-spacing:.15em">'+code.code+'</strong></p>':'')+
 (request?.finger&&!request.approved?'<p class="next">新设备校验号：<strong>'+request.finger+'</strong>。与手机上显示的一致才确认。</p><button class="primary next" onclick="syncConfirm()">确认配对</button>':'');
}
async function tick(){
 if(!session||busy||applying||conflict||waiting||lb23IsSim)return;
 if(!state.kind||!lb24Keep()||valid(state)){
  msg('请先恢复上次方案或选择云端副本。');return;
 }
 busy=true;const initial=session;
 try{
  const local=JSON.parse(JSON.stringify(snap())),before=await digest(local),changed=before!==initial.base;
  if(changed){
   checked(local);
   try{
    if(valid(local.state)){msg('本机还有字段未填完整，填好后继续同步。');return;}
    const d=await api('state','PUT',{rev:initial.rev,snapshot:local},initial.token);
    if(session?.token===initial.token){remember(initial.token,d.rev,before);msg('已同步。');}
   }catch(e){
    if(e.status===409){conflict=true;msg('检测到双端同时修改。');if(getEl('syncDialog').open)paint();return;}
    throw e;
   }
  }else{
   const d=await api('state?rev='+encodeURIComponent(initial.rev),'GET',undefined,initial.token);
   if(d.unchanged)msg('本机与云端已一致。');
   if(d.snapshot&&session?.token===initial.token){
    if(await digest(snap())!==before){conflict=true;msg('检测到双端同时修改。');if(getEl('syncDialog').open)paint();return;}
    checked(d.snapshot);adopt(d.snapshot);remember(initial.token,d.rev,await digest(snap()));msg('已收到另一台设备的更新。');
   }
  }
 }catch(e){msg(e.message+'；本机资料仍保留。');}
 finally{busy=false;}
}
window.syncNow=()=>tick();
window.syncUI=()=>{paint();msg(conflict?'有同步冲突，资料均未覆盖。':session?'这台设备已连接。':waiting?'等待原设备确认。':'网页免登录；同步文件夹仅配对设备可访问。');getEl('syncDialog').showModal();};
window.syncCreate=async()=>{
 if(session||busy)return;
 if(!state.kind||!lb24Keep()||valid(state))return msg('请先填完正在编辑的规格，或将未填完的货量先置零。');
 if(!confirm('开启后会把当前方案、常用规格和实装台账上传到配对设备专用的云端资料库。继续吗？'))return;
 busy=true;
 try{const s=JSON.parse(JSON.stringify(snap()));checked(s);const d=await api('create','POST',{snapshot:s},null);remember(d.token,d.rev,await digest(s));msg('私人资料库已创建。用「生成六位配对码」连接另一台设备。');paint();}
 catch(e){msg(e.message+'；本机资料未更改。');}finally{busy=false;}
};
window.syncCode=async()=>{
 if(!session||busy||conflict)return;
 try{if(state.kind&&await digest(snap())!==session.base){msg('请先点击立即同步，再生成配对码。');return;}code=await api('code','POST',{});request=null;msg('把配对码输入另一台设备，再核对两边的校验号。');paint();}
 catch(e){msg(e.message);}
};
window.syncJoinForm=()=>{
 getEl('syncContent').innerHTML='<label class="next">六位配对码 <input id="syncCodeEntry" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" placeholder="例如 123456"></label><div class="tight next"><button class="primary" onclick="syncClaim()">请求连接</button><button onclick="syncResetForm()">返回</button></div>';
};
window.syncResetForm=()=>paint();
window.syncClaim=async()=>{
 if(waiting||busy)return;
 try{
  const code=getEl('syncCodeEntry').value.trim();
  if(!/^\d{6}$/.test(code))return msg('请输入六位数字。');
  if(alreadyHasLocal()&&!confirm('连接后将打开云端副本，当前设备的独有资料不会合并。若需要保留，请先取消并导出完整备份。继续吗？'))return;
  busy=true;
  const token=newDevice(),d=await api('claim','POST',{code,token},null);
  waiting={before:JSON.stringify(snap()),token,finger:d.finger,end:Date.now()+300000};msg('等待原设备确认。');paint();
 }catch(e){msg(e.message);}finally{busy=false;}
};
window.syncCancelWait=()=>{waiting=null;msg('已停止等待。若原设备之后批准，请重新生成配对码。');paint();};
window.syncConfirm=async()=>{
 try{
  if(!code||!request?.finger||request.approved)return;
  await api('approve','POST',{code:code.code,finger:request.finger});
  code=null;request=null;msg('已批准。另一台设备即将收到资料。');paint();
 }catch(e){msg(e.message);}
};
window.syncUseCloud=async()=>{
 if(!session||busy||!confirm('请先导出本机备份。继续会用云端副本替换当前浏览器里的工作资料。'))return;
 busy=true;
 try{const s=session,before=JSON.stringify(snap()),d=await api('state');if(session!==s||before!==JSON.stringify(snap()))return msg('检测到双端同时修改。');adopt(d.snapshot);remember(s.token,d.rev,await digest(snap()));conflict=false;msg('已加载云端副本。');paint();}
 catch(e){msg(e.message);}finally{busy=false;}
};
window.syncDisconnect=async()=>{
 if(busy||!confirm('断开这台设备保留本机资料，其他设备不受影响。如果这已是最后一台，需在本机重新创建资料库才能再次同步。确定断开？'))return;
 try{await api('device','DELETE');localStorage.removeItem(key);session=null;code=null;request=null;conflict=false;msg('已断开，本机资料保留。');paint();}
 catch(e){msg(e.message);}
};
window.syncDelete=async()=>{
 if(busy||!confirm('永久删除云端资料库，所有已配对设备都会失去云端访问；各自浏览器的本机副本不会被删除。确认前请先备份。继续吗？'))return;
 try{await api('vault','DELETE');localStorage.removeItem(key);session=null;code=null;request=null;conflict=false;msg('云端资料库已删除，本机副本保留。');paint();}
 catch(e){msg(e.message);}
};
let checking=false;
async function pairTick(){
 if(checking||!getEl('syncDialog').open)return;checking=true;
 try{
  if(waiting){
   const w=waiting;if(Date.now()>w.end){waiting=null;msg('配对等待已过期。');paint();return;}
   try{const d=await api('state','GET',undefined,w.token);
    if(waiting!==w||!getEl('syncDialog').open)return;
    if(w.before!==JSON.stringify(snap())){waiting=null;paint();msg('检测到本机修改，请重新配对。');return;}
    adopt(d.snapshot);remember(w.token,d.rev,await digest(snap()));waiting=null;msg('配对成功，已经可以双端同步。');paint();
   }catch(e){if(e.status!==401)msg(e.message);}
  }
  if(code&&session){
   try{const pending=code,d=await api('pair?code='+encodeURIComponent(pending.code));if(code!==pending)return;
    if(d.finger!==request?.finger||d.approved!==request?.approved){request=d;paint();}
   }catch(e){if(e.status===404&&code){code=null;request=null;msg('配对码已过期。');paint();}}
  }
 }finally{checking=false;}
}
setInterval(pairTick,2200);
})();
