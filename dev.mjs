import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {mkdir,readFile} from 'node:fs/promises';
import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import site from './dist/server/index.js';

await mkdir('.local-data',{recursive:true});
const sql=new DatabaseSync('.local-data/workbench.sqlite');
sql.exec('PRAGMA foreign_keys=ON');
if(!sql.prepare("SELECT 1 FROM sqlite_master WHERE name='vaults'").get()){
  sql.exec('BEGIN');
  try{
    sql.exec(await readFile(new URL('./schema.sql',import.meta.url),'utf8'));
    sql.exec('COMMIT');
  }catch(e){sql.exec('ROLLBACK');throw e;}
}

function adapter(){
 return {
  prepare(statement){
   return {async run(){return this.bind().run()},bind(...args){
    const p=sql.prepare(statement);
    return {async first(){return p.get(...args)},async run(){return {meta:{changes:Number(p.run(...args).changes)}}}};
   }};
  },
  async batch(statements){
   sql.exec('BEGIN');
   try{
    const result=[];
    for(const op of statements)result.push(await op.run());
    sql.exec('COMMIT');
    return result;
   }catch(e){sql.exec('ROLLBACK');throw e;}
  }
 };
}
const DB=adapter();
const port=Number(process.env.PORT)||8787;
const host='127.0.0.1';
// Bind only on loopback. Serialize the dev SQLite adapter because it uses one connection.
let queue=Promise.resolve();
createServer((req,res)=>{
 queue=queue.then(async()=>{
  try{
   const origin='http://'+host+':'+port;
   const input=new URL(req.url,origin);
   const url=new URL(input.pathname+input.search,origin);
   const headers=new Headers();
   for(const [key,val] of Object.entries(req.headers)){if(val)headers.set(key,Array.isArray(val)?val.join(', '):val);}
   if(headers.get('origin')==='http://localhost:'+port)headers.set('origin',origin);
   const opts={method:req.method,headers};
   if(req.method!=='GET'&&req.method!=='HEAD'){opts.body=Readable.toWeb(req);opts.duplex='half';}
   const out=await site.fetch(new Request(url,opts),{DB});
   res.writeHead(out.status,Object.fromEntries(out.headers));
   if(out.body)await pipeline(Readable.fromWeb(out.body),res);
   else res.end();
  }catch{if(!res.headersSent)res.writeHead(500);res.end('Development server error');}
 });
}).listen(port,host,()=>console.log('Cargo Loading Workbench: http://'+host+':'+port));
