// Local photo checks use hand-read landmarks in the source images. These
// are in-sample framing residuals, never a survey of real building sizes.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {moveOnPath} from '../dayou/route.js';
import {bijinWalk} from '../town/bijin-walk.js';
import {rowLots,houseView} from '../town/hejie-plan.js';
import {bankX} from '../town/bank-plan.js';
import {bridgeWalkers,plazaWalkers,plazaVisitors,oldWalkers} from '../town/bijin-people.js';
import {bridgePillars,bridgeSide,plazaLamps,floors,innerPosts,innerView,shopBoard,northDoor,notices,
  oldLamp,oldTrees,racks,rackTop,salePanel} from '../town/bijin-plan.js';
import {plaza,bijin,galleryPosts,memorySpot,printView,parcelOffset,worldX,lateral,inTown,pavement,
  riverView,riverReturn,fixtures,rightEdge} from '../town/plan.js';
import {square,arcade,past,winter,rms,project} from './bijin-projection.mjs';
import {passable,reconnect} from '../town/rejoin.js';
import {routes,nearestRoute} from '../town/journey.js';
import {district} from '../town/town.js';
import {MAT} from '../town/mesh.js';
import {decodeKit} from '../town/kit.js';
import {Life} from '../town/life.js';
for(const [name,view] of [['2026 plaza',square],['2026 arcade',arcade],['1983 river',past]]){
  const rows=view(false),a=rms(view(true)),b=rms(rows);
  console.log(name,rows.length,'manual image anchors, RMS',a.toFixed(2),'->',b.toFixed(2),'px');
  if(process.argv.includes('--points'))console.table(rows.map(([name,x,y,u,v])=>({name,x,y,u:Math.round(u),v:Math.round(v)})));
  assert(b<(view===arcade?17:15)&&b<a*.6,'Framing regression '+name);
}
const archival=past(false,printView);
console.log('1983 print',archival.length,'manual anchors, RMS',rms(archival).toFixed(2),'px');
if(process.argv.includes('--points'))console.table(archival.map(([name,x,y,u,v])=>({name,x,y,u:Math.round(u),v:Math.round(v)})));
assert(rms(archival)<18&&printView.y>4.5,'Historic photo framing changed');
const snow=winter(false);
console.log('Winter river',snow.length,'manual anchors, RMS',rms(winter(true)).toFixed(2),'->',rms(snow).toFixed(2),'px');
if(process.argv.includes('--points'))console.table(snow.map(([name,x,y,u,v])=>({name,x,y,u:Math.round(u),v:Math.round(v)})));
assert(rms(snow)<13&&rms(snow)<rms(winter(true))*.33,'Winter print framing changed');
assert(!passable(riverView)&&passable(riverReturn));
assert.notEqual(reconnect(riverReturn,routes[nearestRoute(riverReturn,'town')]),false);
for(const u of [-150,-95])assert.equal(bankX(bijin+u),rightEdge);
for(const u of [-110,-20])assert.equal(bankX(bijin+u,-1),30.5);
for(let tick=-15000;tick<=-2000;tick++){
  const s=bijin+tick/100;
  assert(bankX(s)-bankX(s,-1)>14.1);
  for(const dir of [-1,1]){
    assert(bankX(s,dir)>=30.5&&bankX(s,dir)<=rightEdge);
    assert(Math.abs(bankX(s,dir)-bankX(s-.01,dir))<.00655);
  }
  for(const x of [26.64,27.86,28.74,29.63,54.17,55.3,56.45,57.46])assert(inTown(x,s),'Blocked river walk '+s+' '+x);
}
for(const p of fixtures.filter(o=>o.kind==='hedge')){
  assert(!inTown(p.a,p.s)&&inTown(p.a,p.s,true),'Seasonal planter collision mismatch');
}
assert(inTown(lateral(memorySpot),memorySpot.s,true)&&inTown(lateral(memorySpot),memorySpot.s,false));
assert.equal(houseView('H00'),null);
assert.equal(rowLots.length,13);
for(const lot of rowLots){
  assert(lot.hi>lot.lo);
  if(lot.i)assert.equal(lot.lo,rowLots[lot.i-1].hi,'Gap between inspection lots');
  for(const side of ['bank','lane']){
    const view=houseView(lot.code,side);
    assert(passable(view),'Standing inside a wall at '+lot.code+' '+side);
    assert.equal(view.house,lot.code);
    assert.equal(view.side,side);
    assert.notEqual(reconnect(view,routes[nearestRoute(view,'town')]),false,'Cannot resume from '+lot.code+' '+side);
  }
}

// Inspect real batches from both editions, including the actual packed
// Blender models. A missing current-day shop would also invalidate this test.
const buf=gunzipSync(readFileSync(new URL('../town/street.bin.gz',import.meta.url)));
const kit=decodeKit(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength));
for(const far of [true,false])for(const i of [-26,-25,-24]){
  const root=district(i,{kit},far,false);
  for(const mesh of root.children){
    const g=mesh.geometry;
    for(const [key,entry] of Object.entries(g.attributes))
      assert(entry.array.every(Number.isFinite),'Invalid '+key+' at river bend '+i);
    g.computeBoundingSphere();
    assert(Number.isFinite(g.boundingSphere.radius));
    g.dispose();
  }
}
for(const old of [false,true]){
  const root=district(Math.floor(bijin/72),{kit},false,old);
  const types=new Set();
  for(const mesh of root.children){
    const {attributes,index}=mesh.geometry,attr=attributes.detail;
    for(const [name,{array}] of Object.entries(attributes))assert(array.every(Number.isFinite),name+' contains a non-finite vertex');
    assert(index.array.every(i=>i<attr.count),'Missing vertex');
    if(mesh!==root.userData.floor)for(let j=0;j<attr.count;j++)types.add(attr.getX(j));
    mesh.geometry.dispose();
  }
  for(const name of ['plaza','windows','stock','shop','car','pennant','filament']){
    assert.equal(types.has(MAT[name]),!old,'Unexpected material '+name+' in '+(old?'1983':'current'));
  }
  assert.equal(root.userData.sources.length===0,old,'Contemporary lights left in the print');
}
for(const side of [-1,1])for(const x of bridgePillars){
  const u=side*bridgeSide;
  const a=42+x+parcelOffset({s:bijin,w:7},u);
  assert(!inTown(a,bijin+u)&&inTown(a,bijin+u,true));
  const {verts}=kit.get('bridgebase');
  let n=0;
  for(let i=0;i<verts.length;i+=8){
    if(verts[i+3]===36&&Math.abs(verts[i+2]-.36)<.003&&Math.abs(Math.hypot(verts[i]-x,verts[i+1]-u)-.258)<.003)n++;
  }
  assert(n>=12,'Collision cylinder not aligned with Blender column '+x);
}
for(const [u,d] of innerPosts.concat(notices,[[shopBoard.u,shopBoard.d]]))assert(!inTown(parcelOffset(plaza,u)-d,bijin+u));

// Oblique approaches to the shifted north post used to pin the walker
// against both street axes. Check both sides in real world coordinates.
{
  const [u,d]=galleryPosts[0],radius=.68;
  const point=(a,v)=>[worldX(a,bijin+v),bijin+v];
  const center=point(parcelOffset(plaza,u)-d,u);
  const mirror=p=>p.map((v,i)=>2*center[i]-v);
  const distance=(x,s)=>Math.hypot(s-bijin-u,parcelOffset(plaza,s-bijin)-lateral({x,s})-d);
  const p=point(-35.262,-6.881),q=point(-34.633,-3.963);
  for(const [start,end] of [[p,q],[q,p],[mirror(p),mirror(q)],[mirror(q),mirror(p)]]){
    for(const hz of [12,30,60])for(const speed of [1.76,3.62]){
      let [x,s]=start,near=Infinity,remaining=Math.hypot(x-end[0],s-end[1]);
      for(let f=0;f<4*hz&&remaining>.001;f++){
        const k=Math.min(1,speed/(hz*remaining)),last=remaining;
        [x,s]=moveOnPath(x,s,(end[0]-x)*k,(end[1]-s)*k);
        remaining=Math.hypot(end[0]-x,end[1]-s);
        assert(remaining<last,'Stuck on gallery post');
        near=Math.min(near,distance(x,s));
      }
      assert(near>=radius-1e-6&&near<radius+.02&&remaining<.001,'Column clearance or arrival changed');
    }
  }
  for(const sign of [-1,1]){
    let [x,s]=point(parcelOffset(plaza,u)-d+sign*1.45,u);
    for(let i=0;i<60;i++){
      [x,s]=moveOnPath(x,s,-sign*.038,0);
      assert(distance(x,s)>=radius-1e-6&&sign*(x-center[0])>0,'Walked through gallery post');
    }
    assert(!inTown(lateral({x:center[0],s:center[1]}),center[1]));
    assert(inTown(lateral({x:center[0],s:center[1]}),center[1],true));
  }
}
for(const [u,d,scale] of plazaLamps){
  if(d>23.9&&Math.abs(u)>4.502){
    // Five-headed lamp with a raised central finial. Leave 10 cm to the
    // underside of the first storey including the light fitting.
    assert(.9+5.474*scale+.1<floors[0]-.852,'Lamp intersects covered arcade');
  }
}
const aim=bijinWalk.view(0);
for(const key of ['yaw','pitch','y','fov'])assert.equal(aim[key],innerView[key]);
const crossing=project(aim,720,429),rails=[];
for(const [i,[u,d,,r]] of racks.entries()){
  assert(d-r>salePanel.to&&d+r<northDoor.left,'Rack extends beyond the shopfront');
  for(const pos of [d-r,d,d+r]){
    const s=bijin+u,a=-pos+parcelOffset(plaza,u);
    assert(!inTown(a,s),'Walked into a clothes rail');
    assert(inTown(-pos+parcelOffset(plaza,u+1.23),s+1.23),'Clothes rail blocks the aisle');
  }
  // Treat these four endpoints separately from the fixed building anchors.
  const [x,y,b,j]=[[444,218,477,263],[477,214,520,260]][i];
  rails.push(['top',x,y,...crossing([r-d,u,rackTop,plaza])],['wheel',b,j,...crossing([-r-d,u,.9,plaza])]);
}
console.log('North shop, two garment rails',rails.length,'endpoints, RMS',rms(rails).toFixed(2),'px');
assert.equal(rails.length,4);
assert(rms(rails)<11);
assert.equal(pavement(-(northDoor.left+northDoor.right)/2,bijin-10,true),.9);
console.log('PASS: finite meshes, two editions, twelve column bases and arcade furniture');

const spacing=(p,q)=>Math.hypot(worldX(p.a,p.s)-worldX(q.a,q.s),q.s-p.s);
const localCrowd=[...bridgeWalkers,plazaWalkers];
for(const [a,u] of [...oldTrees,[oldLamp.a,oldLamp.u]]){
  assert(!inTown(a,bijin+u,true),'Walkable historic trunk / lamppost');
}
for(const [u,d] of plazaVisitors)assert(inTown(-d,bijin+u),'Visitor behind a shop wall');
for(const path of [...localCrowd,...oldWalkers]){
  const {sample,length,count}=path;
  for(let m=0;m<length;m+=.04){
    const p=sample(m),q=sample(m+.04);
    assert(inTown(p.a,p.s,oldWalkers.includes(path)),'Path intersects furniture at '+[p.a,p.s]);
    assert(Math.abs(spacing(p,q)-.04)<.001,'Jump in footpath');
    assert(Math.abs(Math.atan2(Math.sin(p.yaw-q.yaw),Math.cos(p.yaw-q.yaw)))<.117,'Abrupt change of heading');
    for(let j=1;j<count;j++)assert(spacing(p,sample(m+j*length/count))>1,'Walkers passing too closely');
    if(path===plazaWalkers)for(const [u,d] of plazaVisitors){
      assert(spacing(p,{a:-d,s:bijin+u})>1,'Path intersects a standing visitor');
    }
  }
}
// Sample the actual uneven slots and lateral variation, including opposite
// streams and paired turns. A straight centreline check cannot catch these.
let closest=Infinity;
for(let tick=0;tick<1450;tick++){
  const group=[];
  for(const path of oldWalkers)path.visit(tick*.12,null,(a,s,yaw)=>{
    assert(Number.isFinite(yaw)&&inTown(a,s,true),'Historic pedestrian outside the deck');
    const x=worldX(a,s);
    for(const q of group)if(Math.abs(q.x-x)<2&&Math.abs(q.s-s)<2)closest=Math.min(closest,Math.hypot(q.x-x,q.s-s));
    group.push({x,s});
  });
  assert.equal(group.length,126);
}
assert(closest>1.05,'Historic pedestrians pass too closely '+closest);
console.log('PASS: continuous footpaths, turns, market visitors and bridge columns, minimum old spacing',closest.toFixed(2));

for(const {time} of bijinWalk.stops){
  const p=bijinWalk.view(time);
  assert.notEqual(reconnect(p,routes[nearestRoute(p,'town')]),false,'Could not leave short walk');
}
for(const hz of [12,30,60,120]){
  let prev=bijinWalk.view(0);
  for(let f=1;f<=Math.ceil(bijinWalk.duration*hz);f++){
    const p=bijinWalk.view(f/hz);
    assert(passable(p),'Impassable at '+f/hz);
    assert(Math.hypot(p.x-prev.x,p.s-prev.s)*hz<1.64);
    assert(Math.abs(p.y-prev.y)*hz<1.12);
    assert(Math.abs(Math.atan2(Math.sin(p.yaw-prev.yaw),Math.cos(p.yaw-prev.yaw)))*hz<1.1);
    assert(p.walked>=prev.walked&&p.stage>=prev.stage);
    prev=p;
  }
  assert.equal(prev.stage,5);
}
const life=new Life(null,{uni:{}});
// The real road logic and vehicle footprints, without GPU draws.
life.put=()=>{};life.model=()=>{};life.light={draw(){},stamp(){}};
life.detail=0;life.range=44;
let clock=0;
for(const mult of [1,1.5,2,4,8,.65]){
  const dt=1/15;
  let time=0;
  for(let j=0;time<bijinWalk.duration&&j<(bijinWalk.duration/mult+15)/dt;j++){
    if(life.walkClear(bijinWalk.view(time+dt*mult)))time+=dt*mult;
    const p=bijinWalk.view(time);
    life.bodies.length=0;life.traffic(p,dt,clock+=dt);
    assert(life.clear(p.x,p.s),'Vehicle overlap at '+time+' s, '+lateral(p));
    // Use the normal starting time for each speed. The vehicle clock above
    // intentionally keeps running to exercise different signal phases.
    const viewer={...p,a:lateral(p)};
    for(const path of localCrowd)path.visit((j+1)*dt,viewer,(a,s)=>{
      const distance=spacing(viewer,{a,s});
      assert(inTown(a,s)&&distance>=.72,'Pedestrian too close at '+[mult,time,a,s]);
      if(mult===1&&bijinWalk.stops.some(t=>time>=t.time&&time<t.time+3.16)){
        assert(distance>3.5,'Obstructed stop at '+time);
      }
      assert(life.clear(worldX(a,s),s),'Pedestrian overlaps a vehicle');
    });
  }
  assert(time>=bijinWalk.duration,'Stuck at crossing');
}
console.log('PASS: six stops, four sampling rates, six speeds and all guide returns');
