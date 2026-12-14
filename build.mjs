import {mkdir,readFile,writeFile,cp} from 'node:fs/promises';
const read=name=>readFile(name,'utf8');
const [html,client,api,translations,schema]=await Promise.all(['index.html','sync.js','api.mjs','sync-i18n.txt','schema.sql'].map(read));
const dialog=`<dialog id="syncDialog" aria-labelledby="syncTitle"><div class="row"><h2 id="syncTitle">私人资料库</h2><button onclick="$('syncDialog').close()">关闭</button></div><p class="help">仅在此站内配对。修改后点击「立即同步」，旧站的配对码不能跨站使用。</p><div id="syncContent"></div><p id="syncStatus" role="status"></p></dialog>`;
const page=html.replace("connect-src 'none'","connect-src 'self'")
 .replace('<!--SYNC_BUTTON-->','<button type="button" onclick="syncUI()">六位码同步</button>')
 .replace('<!--SYNC_DIALOG-->',()=>dialog)
 .replace('私人资料库|Private vault',()=>translations.trim()+'\n私人资料库|Private vault')
 .replace('试算在本机完成。此站不提供云同步，换设备或网址前请导出完整备份。','试算在本机完成。开启同步后可手动同步方案、规格和实装记录。')
 .replace('</html>',()=>'<script>'+client+'</script>\n</html>');
if(!page.includes('id="syncDialog"')||!page.includes('onclick="syncUI()"')||!page.includes(client))throw Error('Missing sync integration');
for(const s of page.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(s[1]);
const sql=schema.split('--> statement-breakpoint').map(s=>s.trim()).filter(Boolean);
const out=api.replace('export async function sync','async function sync')+`
const sql=${JSON.stringify(sql)};
const html=${JSON.stringify(page)};
let schemaReady;
export default {async fetch(req,env){
 const p=new URL(req.url).pathname;
 if(p.startsWith('/api/sync/')){
  if(env.DB){
   try{await (schemaReady??=env.DB.batch(sql.map(statement=>env.DB.prepare(statement))));}
   catch{schemaReady=null;return fail(503,'资料库暂不可用');}
  }
  return sync(req,env);
 }
 if(!['/','/index.html','/simulation'].includes(p))return new Response('Not found',{status:404});
 if(!env.DB&&env.ASSETS)return env.ASSETS.fetch(req);
 return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
}};`;
for(const dir of ['server','pages','offline','static'])await mkdir('dist/'+dir,{recursive:true});
await writeFile('dist/server/index.js',out);
await writeFile('dist/pages/_worker.js',out);
for(const dir of ['offline','static','pages'])await writeFile('dist/'+dir+'/index.html',html);
await cp('schema.sql','dist/schema.sql');
