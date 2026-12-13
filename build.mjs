import {mkdir,readFile,writeFile,cp,rm} from 'node:fs/promises';
await rm('dist',{recursive:true,force:true});
await mkdir('dist/server',{recursive:true}); 
const html=await readFile('index.html','utf8'),client=await readFile('sync.js','utf8'),api=await readFile('api.mjs','utf8');
const page=html.replace('<!--SYNC_CLIENT-->',()=>'<script>'+client+'</script>');
const out=api.replace('export async function sync','async function sync')+'\nconst html='+JSON.stringify(page)+';\nexport default {fetch(req,env){ const p=new URL(req.url).pathname;if(p.startsWith("/api/sync/"))return sync(req,env);if(p!=="/")return new Response("Not found",{status:404});return new Response(html,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"}});}};';
await writeFile('dist/server/index.js',out);await cp('schema.sql','dist/schema.sql');
