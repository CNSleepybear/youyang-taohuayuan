// Check both underlying foot traffic and the first-person solver. Many
// visitors will never touch a guide rail, especially at the market exits.
import assert from 'node:assert/strict';
import {bijin,clinic,plaza,firstTown,worldX,inTown,parcelOffset,plazaLamps} from '../town/plan.js';
import {moveOnPath} from '../dayou/route.js';
import {footways,westFile,plazaFile} from '../town/walkers.js';
const ds=.025;
let samples=0,steps=0,peak=0,lamp=100,slow=1;
function check(a,s){
  assert(inTown(a,s),'Pavement blocked at '+[a,s]);
  samples++;
}
for(const dir of [-1,1])for(let i=0;i<4;i++){
  const a=-9.35+(dir>0?.396:-.33)+i*.054;
  let prev;
  for(let n=firstTown/ds;n<-79/ds;n++){
    const station=ds*n,curve=plazaFile(a,station,dir);
    const x=curve?.a??westFile(a,station,dir),s=curve?.s??station;
    check(x,s);
    const p=worldX(x,s);
    if(curve){
      const u=s-bijin,d=parcelOffset(plaza,u)-x;
      for(const [z,q] of plazaLamps)lamp=Math.min(lamp,Math.hypot(u-z,d-q));
    }
    if(prev){
      const speed=Math.hypot(p-prev.x,s-prev.s)/ds;
      peak=Math.max(peak,speed);slow=Math.min(slow,speed);
      assert(speed>.88&&speed<1.41,'Discontinuity at '+[station,dir,a,speed]);
    }
    prev={x:p,s};
  }
}
for(const {pose,motion} of footways()){
  for(let n=0;n*ds<motion.at(-1).t-motion[0].t;n++){
    const {a,s}=pose(motion[0].t+n*ds);
    if(s>=firstTown)check(a,s);
  }
}
assert(lamp>.65);
let traversals=0;
for(const site of [plaza,clinic])for(const end of [-1,1])for(const dir of [-1,1]){
  // The southern end has a stair landing up to a = -8.54 m.
  for(const a of [-8.628,-8.79,-9.56,-9.892]){
    const z=site.s+end*site.w;
    let s=z-dir*3,x=worldX(a,s);
    for(let i=1;i<=120;i++){
      const to=z-dir*3+.05*dir*i,tx=worldX(a,to);
      [x,s]=moveOnPath(x,s,tx-x,to-s);
      assert(Math.hypot(x-tx,s-to)<1e-6,site.name+' seam at '+[a,to]);
      steps++;
    }
    traversals++;
  }
}
console.log('PASS 8 west files, 8 other streams',{samples,peak,slow,lamp,steps,traversals});
