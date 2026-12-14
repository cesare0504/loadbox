import {readFileSync} from 'node:fs';

import assert from 'node:assert/strict';
const html=readFileSync(process.argv[2]||'index.html','utf8').replace(/\r\n/g,'\n');
const source=html.split('\n'), lines=([a,b])=>source.slice(a-1,b).join('\n');
const ranges=[[263,425],[437,443],[451,451],[629,641],[654,831],[1086,1529],[1535,1536],[1538,1544],[1564,1572],[1858,2003],[2168,2181],[2283,2288],[2374,2383],[2391,2532],[2554,2620],[2731,2743],[432,432]];
const solver=ranges.concat([[460,460],[574,578],[1651,1830],[2114,2135]]).map(lines).join('\n');
const sheet=[[2925,2932],[3007,3007],[3036,3179]].map(lines).join('\n');
const api=Function(solver+'\n'+"const window={},document={documentElement:{lang:'zh'}};\nfunction input(cols){\nconst common={type:'b',rot:1,boxLong:1,boxCross:1,boxStand:1,required:0};\nreturn lb23Active({kind:'40HQ',L:1203.2,W:235.2,H:262,dw:234,dh:258.5,limit:28690,groupMode:'size',groupAccessory:'auto',rows:11,door:11,cols,anchorChoice:'yes',reserve:0,items:[\n{...roll(),name:'面料卷',n:300,l:158,d:25,kg:25,stack:11,groupOrder:1,required:0,stand:1,cross:1},\n{...common,name:'大箱',l:56,w:75,h:33,kg:20,n:200,stack:7,groupOrder:1},\n{...common,name:'小箱',l:45,w:23,h:13,kg:35,n:500,stack:20,groupOrder:2}]});\n}\nconst summary=(t,p)=>[p.arr.map(loaded),p.used,spaceEstimate(t,p).rate,p.sections.map(u=>u.end-u.start),p.linear,p.groups.map(g=>[g.n,g.len])];"+
  '\nconst reports=(()=>{'+sheet+';return {materialReport,makeSheet,printProjections,projection}})();'+
  '\nreturn {input,lb2CheckBackup,lbFlowState,lb20Weight,lb2Legacy:t=>lb26Comparison(t,false,true),valid,lbGroupConflict,lb23Caps,lb26Comparison,lb26Configs,lb26Restore,lbGroupPlan,solve,loaded,spaceEstimate,lb24Pack,lb24Unpack,lb27ExportRows,recommendPlan,...reports,document,'+
  '}')();
const {input,loaded,solve,spaceEstimate,lb26Configs,lb26Restore}=api;
const eps=1e-6, near=(a,b)=>Math.abs(a-b)<eps;
const qty=p=>p.arr.map(loaded);
const span=p=>p.sections.map(s=>s.end-s.start);
const metrics=(t,p)=>({qty:qty(p),left:p.arr.map(a=>a.left),count:p.pieces.length,kg:p.used,
  spareKg:t.limit-p.used,cm:span(p),freeCm:+p.linear.toFixed(1),m3:+spaceEstimate(t,p).loaded.toFixed(4),
  pct:+spaceEstimate(t,p).rate.toFixed(4)});
function check(t,p,key,write){
 const counts=[0,0,0],layers=[0,0,0],directions=[{},{},{}];
 assert.deepEqual(p.sections.map(g=>g.itemIds),[[0],[1],[2]]);
 assert.equal(p.placementMode,'grouped');
 assert(!p.groupConflict);
 let last=0,weight=0;
 for(const [i,s] of p.sections.entries()){
   assert(s.start>=last-eps&&s.end<=t.L+eps);
   last=s.end;
   const a=t.items[i];
   for(const k of Object.keys(a))assert.equal(p.arr[i][k],a[k],k);
 }
 for(const [idx,u] of p.pieces.entries()){
   const id=u.a.id,a=t.items[id],s=p.sections[id],dir=u.boxDirection||u.dir;
   counts[id]++;weight+=a.kg;
   assert.equal(u.loadingSection,id+1);
   if(idx)assert(p.pieces[idx-1].loadingSection<=u.loadingSection);
   assert.equal(p.groups[u.g].loadingSection,id+1);
   assert(u.x>=s.start-eps&&u.x+u.dx<=s.end+eps&&u.y>=0&&u.y+u.dy<=t.W+eps&&u.z>=0&&u.z+u.dz<=Math.min(t.H,t.dh)+eps);
   assert(u.dy<=t.dw&&u.dz<=t.dh);
   assert(u.layer>=1&&u.layer<=a.stack);
   layers[id]=Math.max(layers[id],u.layer);
   directions[id][dir]=(directions[id][dir]||0)+1;
   const dims=id?{long:a.boxLong&&[a.l,a.w,a.h],cross:a.boxCross&&[a.w,a.l,a.h],stand:a.boxStand&&[a.w,a.h,a.l]}:
     {x:[a.l,a.d,a.d],y:a.cross&&[a.d,a.l,a.d],z:a.stand&&[a.d,a.d,a.l]};
   assert.deepEqual([u.dx,u.dy,u.dz],dims[dir]);
   if(dir==='stand')assert.equal(u.layer,1);
   if(!id)assert(u.layer<=Math.min(t.rows,t.door));
   if(id||dir==='y'){
     assert.equal(u.z,(u.layer-1)*u.dz);
     if(u.z)assert(p.pieces.some(v=>v.a.id===id&&v.x===u.x&&v.y===u.y&&v.z+v.dz===u.z&&v.dx===u.dx&&v.dy===u.dy));
   }
   if(dir==='x')assert(near(u.z,(u.layer-1)*a.d*Math.sqrt(3)/2));
   for(let j=0;j<idx;j++){
     const v=p.pieces[j];
     if(u.x>=v.x+v.dx-eps||v.x>=u.x+u.dx-eps||u.y>=v.y+v.dy-eps||v.y>=u.y+u.dy-eps||u.z>=v.z+v.dz-eps||v.z>=u.z+u.dz-eps)continue;
     // The interleaved longitudinal cylinders have overlapping bounding boxes.
     assert(!id&&v.a.id===0&&u.dir==='x'&&v.dir==='x'&&Math.hypot(u.y-v.y,u.z-v.z)>=a.d-eps,'overlap');
   }
 }
 assert(new Set(p.pieces.filter(u=>u.dir==='y').map(u=>u.x)).size<=t.cols);
 assert.deepEqual(counts,qty(p));assert.deepEqual(counts,p.sections.map(g=>g.loaded));
 assert(weight===p.used&&weight<=t.limit);
 assert(t.items.every((a,i)=>counts[i]<=a.n&&(!a.required||counts[i]===a.n)));
 const packed=api.lb24Pack(p),sim=api.lb24Unpack(JSON.parse(JSON.stringify(packed)));
 const rows=api.lb27ExportRows(t,sim);
 assert.deepEqual(rows,api.lb27ExportRows(t,p));
 assert.equal(rows.length,9+p.pieces.length);
 const {materials,byId}=api.materialReport(t,sim),sheet=api.makeSheet(t,sim,true);
 assert.deepEqual(materials.map(m=>m.needed-m.left),counts);
 assert.deepEqual(materials.map(m=>m.code),['R01','B01','B02']);
 for(const k of ['top','side','door'])assert(sheet.includes('data-lb-view="'+k+'"'));
 const detail=rows.slice(9);
 for(const [i,a] of t.items.entries()){
   assert.deepEqual(rows[i+4].slice(3,6),[a.n,counts[i],a.n-counts[i]]);
   assert.equal(detail.filter(row=>row[1]===a.name).length,counts[i]);
   assert.equal(materials[i].spans.length,counts[i]);
   assert(sheet.includes('<td class="lb-n">'+a.n+'</td><td class="lb-n">'+counts[i]+'</td><td class="lb-n">'+(a.n-counts[i])+'</td>'));
 }
 assert.equal(detail.reduce((s,row)=>s+row[10],0),weight);
}
for(const cols of [2,48]){
 const t=input(cols),before=structuredClone(t);
 assert.equal(api.valid(t),'');
 const baseline=api.lb2Legacy(t).primary;
 console.log('legacy',cols,qty(baseline));
 const cmp=api.lb26Comparison(t),p=cmp.primary;console.log(cmp.out.map(({p})=>[qty(p),p.used,api.lb20Weight(t,p)?.peak]));console.log('joint',cols,metrics(t,p),p.joint);
 assert.deepEqual(before,t);
 check(t,p);
 assert.deepEqual(qty(p),[300,200,491]);assert.equal(p.used,28685);
 const req=input(cols);req.items[2].required=1;
 const r=api.lb26Comparison(req).primary;console.log('required',qty(r));check(req,r);assert.equal(r.arr[2].left,0);
}
const t=input(2);t.items.forEach(a=>a.required=1);
const p=api.lb26Comparison(t).primary;assert(p.arr.some(a=>a.required&&a.left));
console.log('PASS');
// Old plans and four-stage validation.
const fixture=JSON.parse(readFileSync('40HQ.json','utf8'));
const flow=(overrides={})=>api.lbFlowState({...structuredClone(fixture),...overrides});
assert.equal(flow({kind:null}).cabinet,false);
assert.equal(flow({dw:240}).layout,false);
assert.equal(flow({H:200}).ready,false);
assert.equal(flow({groupMode:null}).layout,false);
assert.equal(flow({items:[]}).ready,false);
assert.equal(flow({offTypes:['r','b']}).ready,false);
assert.equal(flow({ruleTouched:{rows:true},rows:50}).ready,false);
assert.equal(flow({ruleTouched:{rows:false},rows:50}).ready,true);
assert.equal(flow({offTypes:['r'],ruleTouched:{cols:true},cols:48}).ready,true);
assert.equal(flow().ready,true);
const missing=structuredClone(fixture);
missing.items[2].boxLong=missing.items[2].boxStand=missing.items[2].boxCross=0;
assert.equal(api.lbFlowState(missing).ready,false);
const conflict=structuredClone(fixture);
conflict.items.push({...conflict.items[2],groupOrder:1});
assert.equal(api.lbFlowState(conflict).ready,false);
const folded=structuredClone(fixture);
folded.items.push({...folded.items[2],n:1});
const foldedP=api.lb26Comparison(folded).primary;
assert.equal(foldedP.sections.length,3);
assert.equal(api.materialReport(folded,foldedP).materials.length,3);
const oldBackup={schema:'rollworkbench-2',state:fixture,db:{profiles:[{id:'1',data:fixture.items[0]}],records:[{id:'2',state:fixture,lines:[{name:'大箱',planned:49,actual:48}]}]}};
assert.doesNotThrow(()=>api.lb2CheckBackup(oldBackup));
oldBackup.db.records[0].lines[0].actual=-1;
assert.throws(()=>api.lb2CheckBackup(oldBackup));
for(const mode of ['long','cross','stand']){
 const t=input(2);
 for(const a of t.items.slice(1))Object.assign(a,{boxLong:+(mode==='long'),boxCross:+(mode==='cross'),boxStand:+(mode==='stand')});
 const p=api.lb26Comparison(t).primary;
 check(t,p);assert(p.pieces.filter(u=>u.dir==='b').every(u=>u.boxDirection===mode));
}
const c=api.lb26Comparison(fixture);
assert.deepEqual(c.out.map(o=>qty(o.p)),[[300,200,491],[300,200,475],[300,49,190]]);
for(const {p} of c.out){
 check(fixture,p);
 const b=api.lb20Weight(fixture,p);
 assert(near(b.thirds.reduce((a,b)=>a+b,0),p.used));
 const rows=api.lb27ExportRows(fixture,p);
 assert.equal(rows[1][3],29000);assert.equal(rows[1][5],310);
 assert.equal(rows[1][7],+b.peak.toFixed(2));
 assert.deepEqual(rows.slice(4,7).map(r=>r[9]),['R01','B01','B02']);
 assert.deepEqual(rows.slice(9).map(r=>r[11]),p.pieces.map(x=>['R01','B01','B02'][x.a.id]));
}
const x=input(2);x.anchor=0;x.anchorChoice='no';x.cols=0;
const y=api.lb26Comparison(x).primary;check(x,y);assert(!y.pieces.some(u=>u.dir==='y'));
const test2=input(2);test2.items[2].n=470;test2.items[1].l=55;
check(test2,api.lb26Comparison(test2).primary);
console.log('PASS: four-stage gating, defaults, grouped alternatives, CSV codes, three-view counts, backup checks and orientations');
