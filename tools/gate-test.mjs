// Exercise the assembled gate with the shipped Blender buffers. All
// distances in these checks describe the model, not surveyed clearances.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {gatePoints} from './gate-projection.mjs';
import {rms} from './bijin-projection.mjs';
import {decodeKit} from '../town/kit.js';
import {Blocks,MAT} from '../town/mesh.js';
import {gate,gateViews,cityPose,lateral,worldX,inTown,archways} from '../town/plan.js';
import {parapets,hanging,gateShops,gateStands,gateVisitors} from '../town/gate-plan.js';
import {oldGate} from '../town/gate.js';
import {staffedTea} from '../town/gate-lane.js';
import {teaStation} from '../town/gate-plan.js';
import {gateFile,westFile,footways} from '../town/walkers.js';
import {passable,reconnect} from '../town/rejoin.js';
import {routes} from '../town/journey.js';
import {moveOnPath} from '../dayou/route.js';

const old=gatePoints(true),updated=gatePoints(false,true),all=gatePoints();
assert.deepEqual(old.map(x=>x[0]),updated.map(x=>x[0]));
assert.equal(old.length,42);assert.equal(all.length,56);
assert(rms(updated)<rms(old)*.45&&rms(all)<28,'South elevation framing regression');
console.log('Gate, 1920 x 1440. Same camera, 42 common landmarks:',rms(old).toFixed(2),'->',rms(updated).toFixed(2),
  'px, all 56:',rms(all).toFixed(2),'px');
assert.deepEqual(parapets.map(t=>t.bays),[7,2,2]);

const data=gunzipSync(readFileSync(new URL('../town/street.bin.gz',import.meta.url)));
const kit=decodeKit(data.buffer.slice(data.byteOffset,data.byteOffset+data.length));
{
  const original=kit.get('oiltea'),before=original.verts.slice(),tea=staffedTea(kit);
  assert.deepEqual(original.verts,before);
  assert.equal(original.indices.length-tea.indices.length,38*3);
  const retained=new Set(tea.indices),removed=new Set([...original.indices].filter(i=>!retained.has(i)));
  assert.equal(removed.size,92);
  for(const i of removed)assert([MAT.timber,MAT.metal].includes(before[8*i+3]));
  for(let i=0;i<original.indices.length;i+=3){
    const face=original.indices.subarray(i,i+3);
    assert(face.every(idx=>removed.has(idx))||face.every(idx=>retained.has(idx)));
  }
  const changed=[...retained].filter(i=>before[i*8+2]!==tea.verts[i*8+2]);
  assert.equal(changed.length,78);
  assert(changed.every(i=>before[i*8+3]===MAT.paint));
  assert(Math.abs(Math.max(...changed.map(i=>tea.verts[i*8+2]))+teaStation.base-teaStation.fill)<.001);
}
// Cast up from the lantern into the triangles of the corresponding eave.
function roofHit({x,d,t,roof}){
  const u=(x-t.x)/roof.width,v=(d-t.d)/roof.depth;
  const {verts:g,indices:i}=kit.get(roof.id);
  let h=Infinity;
  for(let j=0;j<i.length;j+=3){
    const a=i[j]*8,b=i[j+1]*8,c=i[j+2]*8;
    const dx=g[b]-g[a],dy=g[b+1]-g[a+1],ex=g[c]-g[a],ey=g[c+1]-g[a+1];
    const det=dx*ey-ex*dy;
    if(Math.abs(det)<1e-8)continue;
    const q=((u-g[a])*ey-(v-g[a+1])*ex)/det,r=(dx*(v-g[a+1])-dy*(u-g[a]))/det;
    if(q>=-1e-6&&r>=-1e-6&&q+r<=1.000001)
      h=Math.min(h,g[a+2]+q*(g[b+2]-g[a+2])+r*(g[c+2]-g[a+2]));
  }
  return gate.top+h*t.height;
}
let error=0;
for(const l of hanging){
  const h=roofHit(l);
  assert(Number.isFinite(h)&&h>l.y+l.r*1.79,'Lantern embedded or outside roof');
  error=Math.max(error,Math.abs(h-l.hook));
}
assert.equal(hanging.length,24);assert(error<.001,'Eave attachment gap '+error);
console.log('PASS',hanging.length,'hooks, largest roof residual',Math.round(error*1e6)/1000,'mm');
const origin=worldX(gate.a,gate.s);
for(const far of [true,false]){
  const b=new Blocks();
  b.kit=kit;b.windows=new Blocks();b.pots=[];
  oldGate({b,far,wet:new Blocks()});
  assert(b.pos.every(Number.isFinite)&&b.detail.every(Number.isFinite)&&b.tint.every(Number.isFinite));
  assert(b.indices.every(i=>i>=0&&i*3<b.pos.length));
  const {indices:j,pos:p,detail:m}=b;
  let foliage=0,clear=0;
  const support=hanging.map(()=>0);
  for(let n=0;n<p.length;n+=3){
    if(m[n]!==MAT.metal||p[n+1]<11)continue;
    const x=p[n]-origin,d=-p[n+2]-gate.s;
    for(const [i,l] of hanging.entries()){
      if(Math.abs(x-l.x)>.021||Math.abs(d-l.d)>.021)continue;
      if(Math.abs(p[n+1]-l.hook-.031)<1e-5)support[i]|=2;
      if(Math.abs(p[n+1]-l.y-l.r*1.72)<1e-5)support[i]|=1;
    }
  }
  assert(support.every(hit=>hit===3),'Missing geometric suspension rods');
  for(let n=0;n<j.length;n+=3){
    const a=j[n]*3,b=j[n+1]*3,c=j[n+2]*3;
    const y=Math.min(p[a+1],p[b+1],p[c+1]);
    if(y>7.74)continue;
    const near=-Math.max(p[a+2],p[b+2],p[c+2])-gate.s;
    const last=-Math.min(p[a+2],p[b+2],p[c+2])-gate.s;
    if(last< -16||near>gate.z+.21)continue;
    const lo=Math.min(p[a],p[b],p[c])-origin,hi=Math.max(p[a],p[b],p[c])-origin;
    if(hi< -7||lo>7)continue;
    const leaf=m[a]===MAT.leaf||m[a]===MAT.bark;
    if(leaf)foliage++;
    if(near<gate.z&&last>-gate.z&&y<3.01)clear++;
    for(const [x,r,h] of archways){
      const dx=Math.max(lo-x,x-hi,0);
      if(leaf)assert(Math.hypot(dx,Math.max(0,y-h))>=r+.045,'Growth in arch '+[x,dx,y,near]);
      if(near<gate.z&&last>-gate.z&&y<3.01)
        assert(dx>=r-.1,'Passage intrusion '+[x,dx,lo,hi,y,near,m[a]]);
    }
  }
  assert(foliage>0&&clear>0);
  if(!far){
    assert.equal(b.pots.length,2);
    assert(b.sources.length>100&&b.sources.every(l=>l.every(Number.isFinite)));
  }
  console.log('PASS',far?'far':'near',j.length/3,'triangles, three open passages,',foliage,'foliage and bark bounds');
}

let walked=0;
for(const [u] of archways)for(const side of [-1,1])for(const hz of [12,30,60,120])for(const speed of [1.76,3.62]){
  for(const offset of [-.24,0,.24]){
    let s=gate.s+(side>0?-12:24),x=worldX(gate.a+u+offset,s);
    const start=s;
    while(Math.abs(s-start)<36){
      const [nx,ns]=moveOnPath(x,s,0,side*speed/hz);
      assert(Math.abs(nx-x)<1e-6&&Math.abs(ns-s-side*speed/hz)<1e-6,'Blocked through lane '+[u,offset,s]);
      x=nx;s=ns;
    }
    walked++;
  }
}
console.log('PASS',walked,'straight crossings with both speeds, four rates and three offsets');
let joins=0;
for(const p of [...Object.values(gateViews),...gateVisitors.map(([x,d])=>cityPose(gate.a+x,gate.s+d))]){
  assert(passable(p),'Invalid visitor or camera '+[lateral(p),p.s]);
  for(const r of Object.values(routes)){
    assert.notEqual(reconnect(p,r),false,'No route from visitor or camera');
    joins++;
  }
}
for(const q of [...gateStands,...gateShops]){
  const a=gate.a+q.x,s=gate.s+q.d;
  assert(!inTown(a,s));
  for(const k of [-1,1]){
    assert(!inTown(a+k*q.w,s));
    assert(!inTown(a,s+k*q.l));
  }
}
for(const path of footways().filter(p=>p.k===1)){
  const {points,dir}=path;
  assert(Math.max(...points.map(p=>p.s))>=-79.01);
  for(const {a,s} of points){
    if(s> -186.12&&s< -110)assert(Math.abs(a-gateFile(1,dir,s))<.014);
  }
}
for(const dir of [-1,1])for(let i=-22000;i<=-9700;i++){
  const s=i*.01,a=westFile(-9.35+dir*.4,s,dir);
  assert(passable(cityPose(a,s)),'West visitor in structure '+[a,s]);
}
console.log('PASS',joins,'guide reconnects, four visitor files, both stands and shops');
