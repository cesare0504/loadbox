// Two isolated browser-like clients, the built Worker and an empty SQLite database.
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import app from './dist/pages/_worker.js';
const db=new DatabaseSync(':memory:');
const env={DB:{prepare(query){
 const stmt=db.prepare(query);
 const bind=(...args)=>({first:async()=>stmt.get(...args),run:async()=>({meta:{changes:Number(stmt.run(...args).changes)}})});
 return {...bind(),bind};
},async batch(stmts){
 db.exec('BEGIN');try{const responses=[];for(const s of stmts)responses.push(await s.run());db.exec('COMMIT');return responses;}
 catch(e){db.exec('ROLLBACK');throw e;}
}}};
const base='https://test.invalid';
const html=await (await app.fetch(new Request(base),env)).text();
const client=await readFile('sync.js','utf8'),fixture=JSON.parse(await readFile('40HQ.json','utf8'));
assert(html.includes(client)&&html.includes('onclick="syncUI()"'));
const req=(path,init)=>app.fetch(new Request(base+path,init),env);
function browser(state,profiles,records){
 const window={},nodes={},map=new Map();let poll;
 const getElementById=id=>nodes[id]??={showModal(){this.open=true;},replaceChildren(){}};
 const localStorage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 const api=Function('window','document','localStorage','state','db','fetch','setInterval',
 `let plan=null,lb23Run=null,lb24Previous=null;
 const lb23IsSim=false,lb23Offline=false,v2db="profiles",storage="state",refresh=()=>{},withLegacy=x=>x,confirm=()=>true;
 const lb24Keep=()=>state.items.length>0,valid=x=>!x.kind,lb2CheckBackup=s=>{if(!s.state.kind||!s.db.records)throw Error()};
 ${client}
 return {current:()=>({state,db})}`)(window,{getElementById},localStorage,state,{profiles,records},req,f=>{poll=f});
 window.syncUI();
 return {...window,...api,el:getElementById,poll,status:()=>nodes.syncStatus.textContent,ui:()=>nodes.syncContent.innerHTML};
}
const host=browser(fixture,[{id:'spec',data:fixture.items[1]}],[{id:'log',state:structuredClone(fixture),lines:[{planned:491,actual:480,name:'B02'}]}]);
const peer=browser({kind:null,items:[]},[],[]);
await host.syncCreate();await host.syncCode();
const code=host.ui().match(/>(\d{6})</)?.[1];assert(code,host.status());
peer.syncJoinForm();peer.el('syncCodeEntry').value=code;await peer.syncClaim();await host.poll();
const fingerprint=peer.ui().match(/>([0-9A-F]{8})</)?.[1];assert(fingerprint&&host.ui().includes(fingerprint));
await peer.poll();assert.equal(peer.current().state.kind,null);
await host.syncConfirm();await peer.poll();assert.deepEqual(peer.current().db,host.current().db);
peer.current().state.items[2].n=497;await peer.syncNow();await host.syncNow();assert.equal(host.current().state.items[2].n,497);
host.current().db.records[0].lines[0].actual=470;await host.syncNow();await peer.syncNow();
assert.equal(peer.current().db.records[0].lines[0].actual,470);
host.current().state.cols=5;peer.current().state.cols=6;await host.syncNow();await peer.syncNow();
assert(peer.ui().includes('另一台设备也改了资料'));assert.equal(peer.current().state.cols,6);
await peer.syncUseCloud();assert.equal(peer.current().state.cols,5);
assert.equal((await req('/api/sync/state',{method:'PUT',headers:{Origin:'https://elsewhere.invalid'}})).status,403);
assert.equal((await app.fetch(new Request(base+'/api/sync/state'),{})).status,503);
const offline=await readFile('dist/offline/index.html','utf8');assert(!offline.includes('fetch('));assert(!offline.includes('试用版'));
assert.equal(offline,await readFile('dist/pages/index.html','utf8'));
console.log('PASS: clean database bootstrap, isolated pairing, profile and actual-log sync, revision conflicts, origin, static offline parity');
