// All four guides, the same camera lag and curved lane coordinates as in
// the viewer. Skip rendering only. Extra seeds vary the initial traffic phase.
import assert from 'node:assert/strict';
import {smooth} from '../dayou/mesh.js';
import {routeStart} from '../dayou/route.js';
import {routes,guideStep} from '../town/journey.js';
import {lateral,nearestBridge} from '../town/plan.js';
import {passable} from '../town/rejoin.js';
import {Life} from '../town/life.js';

const rounds=Number(process.env.ROUNDS||1);
const speeds=[1,1.5,2,4,8,.65];
let total=0,overlap=0,stalled=0,longest=0,trips=0;
for(let seed=0;seed<rounds;seed++)for(const [id,route] of Object.entries(routes)){
  const life=new Life(null,{uni:{}});
  life.put=life.model=()=>{};life.light={draw(){},stamp(){}};
  life.range=44;life.detail=0;
  const hz=[12,20,30,15,60][seed%5],dt=1/hz;
  let t=0;
  for(let i=0;i<seed*hz*13.37;i++)life.traffic({x:0,s:0},dt,t+=dt);
  for(const speed of speeds){
    let d=route.start,p=route.view(d),wait=0,hits=0;
    const where=()=>[seed,id,speed,nearestBridge(p.s).name,+lateral(p).toFixed(3),+p.s.toFixed(3)].join(' ');
    life.bodies.length=0;
    while(d<routeStart){
      const cruise=1+.24*smooth(-159,-242,p.s);
      const next=Math.min(routeStart,d+dt*speed*2.36*cruise);
      const q=guideStep(p,route.at(next),dt,speed);
      if(life.guideClear(p,q)){d=next;p=q;wait=0}
      else if((wait+=dt)>48){console.error('Stalled',where());stalled++;break}
      longest=Math.max(wait,longest);
      life.bodies.length=0;
      life.traffic(p,dt,t+=dt);
      if(!life.clear(p.x,p.s)){
        if(!hits++)console.error('Overlap',where(),t);
        overlap++;
      }
      if(!passable(p))throw Error('Route obstructed '+where());
      total++;
    }
    trips++;
  }
  console.log(hz+' Hz',id,'trips',trips,'frames',total,'overlap',overlap,'stalled',stalled,'max wait',longest.toFixed(2));
}
assert.equal(overlap+stalled,0,'Vehicle overlaps or stalled guides');
console.log('PASS: four routes, six speeds, '+trips+' trips');
