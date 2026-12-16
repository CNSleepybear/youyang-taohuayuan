import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from '../dayou/engine.js';
import {moveOnPath} from '../dayou/route.js';
import {Blocks,MAT,PAVE} from '../town/mesh.js';
import {streetSections} from '../town/streets.js';
import {bankTraces,traceError} from './bank-projection.mjs';
import {bankX,bankSections,gardenBend,serviceLine,shore} from '../town/bank-plan.js';
import {gardenEdge,gardenWater,bankPlants} from '../town/bijin-bank.js';
import {bijin,bend,cityPose,inTown,lateral,pavement,quayParked,waterY,worldX} from '../town/plan.js';
import {bays,beds} from '../town/quay-plan.js';
import {blocks} from '../town/houses.js';
import {nearestRoute,routes} from '../town/journey.js';
import {passable,reconnect} from '../town/rejoin.js';
import {decodeKit} from '../town/kit.js';
import {Life} from '../town/life.js';

const rows=bankTraces(),baseline=bankTraces(true);
for(const [i,t] of rows.entries()){
  const from=baseline[i].rms;
  assert(t.rms<from&&t.rms<[13,8,24,6,4,21][i],t.name+' slipped');
  console.log(t.name,t.points.length,'image samples, RMS px',from.toFixed(2),'->',t.rms.toFixed(2));
}
const total=arr=>traceError(arr.flatMap(t=>t.points));
assert.equal(rows.flatMap(t=>t.points).length,40);
assert(total(rows)<14&&total(rows)<total(baseline)*.36);
console.log('PASS bank contours',total(baseline).toFixed(2),'->',total(rows).toFixed(2));

// Match the actual water vertices to the wall endpoints. Check both
// normal orientations and the UVs used by the contact shading.
let panels=0,river=0,roots=0,minWidth=Infinity,dist=Infinity;
const close=(x,y)=>assert(Math.abs(x-y)<.000006,'Mismatched endpoint '+[x,y]);
for(const far of [true,false]){
  const plants=new Blocks();
  bankPlants({b:plants,lo:bijin-154,hi:bijin-18,far,old:false});
  for(let i=0;i<plants.pos.length;i+=3){
    const y=plants.pos[i+1],s=-plants.pos[i+2],a=plants.detail[i+2];
    if(y<.873||y>1.003||plants.detail[i]===MAT.leaf)continue;
    // The two mature trees have downward twigs at the same elevation
    // as their roots, well outside the wall and above the channel.
    if(plants.detail[i]===MAT.timber&&a>36&&a<41&&s>bijin-66&&s<bijin-43)continue;
    const dir=a>42?1:-1;
    const gap=(a-bankX(s,dir))*dir;
    assert(gap>0&&dir*(shore(dir)-a)>0,'Stem outside planter '+[a,s,gap]);
    dist=Math.min(dist,gap);
    roots++;
  }
  for(let j=-26;j<=-24;j++)for(const [l,h,m] of streetSections(j*72,(j+1)*72,false)){
    if(!gardenBend(m,-1)&&!gardenBend(m,1))continue;
    const wet=new Blocks();
    gardenWater(wet,l,h);
    for(let i=0;i<wet.pos.length;i+=3){
      const s=-wet.pos[i+2],a=wet.detail[i+2];
      const w=bankX(s,-1),e=bankX(s,1);
      assert(wet.detail[i]===PAVE.river&&wet.detail[i+1]===1);
      close(wet.pos[i+1],waterY);
      close(wet.tex[2*i/3],w);close(wet.tex[2*i/3+1],e);
      close(a,a>42?e+.1:w-.1);
      minWidth=Math.min(minWidth,e-w);river++;
    }
    for(const dir of [-1,1]){
      if(!gardenBend(m,dir))continue;
      const b=new Blocks();
      gardenEdge(b,l,h,far,dir);
      let start=l;
      bankSections(l,h,dir,(s,e,a,z)=>{
        close(s,start);start=e;
        const [y0]=serviceLine(s,dir),[y1]=serviceLine(e,dir);
        assert(Math.abs(y1-y0)/(e-s)<.056);
        assert((e-s)<=1.34&&Math.abs(a-z)/(e-s)<.656);
      });
      close(start,h);
      for(let i=0;i<b.pos.length;i+=3){
        if(b.detail[i]!==MAT.rail)continue;
        const s=-b.pos[i+2];
        close(b.detail[i+2],bankX(s,dir));
        close(b.pos[i],worldX(bankX(s,dir),s));
        if(b.pos[i+1]<waterY){
          assert(wet.pos.some((v,k)=>k%3===2&&Math.abs(-v-s)<1e-6));
          panels++;
        }
      }
    }
  }
}
assert(panels>300&&river>600&&roots>300&&minWidth>14.1);
console.log('PASS two LODs, water overlaps wall',{panels,river,roots,minWidth,dist});

assert.equal(blocks.filter(t=>t.quay).length,6);
assert.equal(quayParked.length,12);
for(const t of blocks.filter(t=>t.quay))assert(!inTown(15,t.s,true));
for(const [a,u] of beds)assert(!inTown(a,bijin+u));
for(const t of bays)assert.equal(inTown(t.x,bijin+t.u),t.k<0,'Bay '+t.u);
const bytes=gunzipSync(readFileSync(new URL('../town/street.bin.gz',import.meta.url)));
const kit=decodeKit(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
const life=new Life(new T.Scene(),{kit,uni:{},prop:{uniforms:{cloudDay:{value:1},blueHour:{value:0},gardenDrive:{value:new T.Vector2()}}}});
let vertices=0,minBody=Infinity,models=0;
const matrix=new T.Matrix4(),v=new T.Vector3();
for(const near of [true,false]){
  for(const obj of life.models.values())obj.count=0;
  life.detail=near?90:0;life.range=130;life.light.start(bijin-34,17);
  life.parked(cityPose(17,bijin-34));
  for(const m of life.models.values()){
    if(!m.name.includes('car'))continue;
    for(let j=0;j<m.count;j++){
      m.getMatrixAt(j,matrix);
      const e=matrix.elements;
      // The runtime keeps stride/scale data in the bottom row and reads
      // only .xyz of the product. Avoid Vector3's perspective division.
      e[3]=e[7]=e[11]=0;e[15]=1;
      const c=quayParked.find(t=>Math.hypot(t.x-e[12],t.s+e[14])<.003);
      if(!c)continue;
      models++;
      const pos=m.geometry.attributes.position;
      for(let i=0;i<pos.count;i++){
        v.fromBufferAttribute(pos,i).applyMatrix4(matrix);
        const dx=v.x-c.x,ds=-v.z-c.s;
        const long=Math.abs(dx*c.along+ds*c.across),side=Math.abs(dx*c.across-ds*c.along);
        const clearance=.317-Math.hypot(Math.max(0,long-c.half),Math.max(0,side-1.076));
        minBody=Math.min(minBody,clearance);
        assert(clearance>.19&&!inTown(v.x-bend(-v.z),-v.z),'Body escapes collision at '+[v.x,v.z,clearance]);
        vertices++;
      }
    }
  }
}
assert.equal(models,quayParked.length*2);
console.log('PASS all parked car instances',{models,vertices,minBody});

// Step across the open spaces, including both empty bays and the gap
// through the line of cars. Then walk the full length of the new path.
let strides=0,walks=0;
function traverse(a,u,x,z){
  let s=bijin+u,position=worldX(a,s);
  const n=Math.ceil(Math.hypot(x-a,z-u)/.048);
  for(let i=1;i<=n;i++){
    const next=bijin+u+(z-u)*i/n,ax=a+(x-a)*i/n,q=worldX(ax,next);
    [position,s]=moveOnPath(position,s,q-position,next-s);
    assert(Math.hypot(position-q,s-next)<.000001,'Walk blocked '+[ax,next-bijin]);
    assert.equal(pavement(ax,s),.9);
    strides++;
  }
  walks++;
}
for(const u of [-111.49,-96.32,-81,-75.38,-64.71,-47.26,-36.462,-24.424,-12.06,-8.172]){
  traverse(9.31,u,27.86,u);traverse(27.86,u,9.31,u);
}
for(const a of [16.173,17.043,24.038,24.612]){
  traverse(a,-114.75,a,-7.105);traverse(a,-7.105,a,-114.75);
}
console.log('PASS continuous controller movements',{strides,walks});
let maxReturn=0,joins=0,frames=0;
const sweep=process.argv.includes('--sweep');
const stations=sweep?Array.from({length:143},(_,i)=>-114.57+i*.754):
  [-111,-105,-99,-88,-75,-65,-59,-49,-41,-37.3,-28.6,-19,-13,-8.35];
const lanes=sweep?Array.from({length:21},(_,i)=>10.66+i*.709):
  [10.87,14.24,16.87,19.48,21.2,23.763,24.621];
for(const u of stations){
  for(const a of lanes){
    const p=cityPose(a,bijin+u);
    if(!passable(p))continue;
    const id=nearestRoute(p,'town'),r=reconnect(p,routes[id]);
    assert(r,'No guide return at '+[a,u,id]);
    maxReturn=Math.max(maxReturn,r.length);
    assert(r.length<32,'Detour to bridge at '+[a,u,r.length,id]);
    for(let d=0;d<r.length;d+=sweep?.013:.039){
      const q=r.view(d);
      assert(passable(q),'Blocked return at '+[a,u,d,lateral(q),q.s]);
      frames++;
    }
    joins++;
  }
}
assert(joins>=60&&frames>6000);
console.log('PASS manual to automatic, no crossing detours',{joins,frames,maxReturn});
