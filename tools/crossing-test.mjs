// The navigation mesh alone cannot detect traffic passing through each other.
// Exercise the actual timetable, corner curves and joint pedestrian releases.
import assert from 'node:assert/strict';
import {Life} from '../town/life.js';
import {bend,crossings,inTown} from '../town/plan.js';
import {cycle,phases,walkStart,walkEnd} from '../town/transit.js';
import {footways,atLights,walkerTime} from '../town/walkers.js';
import {crossingPhase,walkDelay} from '../town/turns.js';

const paths=footways(),roads=[0,84];
for(const track of paths){
  for(let t=track.motion[0].t;t<track.motion.at(-1).t;t+=1/12){
    const {a,s,pace}=track.pose(t);
    assert(inTown(a,s),'Footpath outside route at '+a+', '+s);
    assert(pace>.91&&pace<1.53);
  }
}
for(const id of phases)for(const road of roads)for(const j of [0,1]){
  for(let t=0;t<2*cycle;t+=1/12){
    const {a,u}=atLights(t,id,road,j);
    assert(inTown(a,crossings[id].s+u));
    if(Math.abs(a-road)<6.4){
      const phase=crossingPhase(t,id);
      assert(phase>=walkStart&&phase<walkEnd,'Pedestrian entered on red');
    }
  }
}
console.log('PASS: eight continuous footpaths and twenty signal crossing routes');

// Oriented rectangles including the width of both wing mirrors. Store the
// maximum separating-axis distance. Only a negative result is an overlap.
function gap(a,b){
  let best=-Infinity;
  for(const {u,v} of [a,b])for(const [x,y] of [[u,v],[v,-u]]){
    const extent=p=>Math.abs(p.u*x+p.v*y)*p.length+Math.abs(p.v*x-p.u*y)*p.width;
    const sep=Math.abs((a.x-b.x)*x+(a.s-b.s)*y)-extent(a)-extent(b);
    best=Math.max(best,sep);
  }
  return best;
}

const life=new Life(null,{uni:{}});
life.range=-100;
const count=crossings.map(()=>0);
let clearance=Infinity,pedestrian=Infinity;
const half=(walkStart+walkEnd)/2;
const people=Array.from({length:crossings.length},()=>[]);
const add=(id,x,s)=>people[id].push({x,s,width:.3,length:.3,u:0,v:1});
for(let frame=0;frame<1100*12;frame++){
  const t=frame/12;
  life.traffic({x:-9999,s:0},1/12,t);
  for(const list of people)list.length=0;
  for(const {k,dir,motion,marks,pose} of paths)for(let i=0;i<marks.length;i++){
    const {id}=marks[i];
    const phase=crossingPhase(t,id,walkDelay(id,k));
    const eta=(motion[2*i].t+motion[2*i+1].t)/2;
    const offset=phase-half+(phase<half-cycle/2?cycle:0);
    const {moment}=walkerTime(k,dir,t,Math.round((eta+offset-t)/cycle));
    const {x,s}=pose(moment);
    add(id,x,s);
  }
  for(const id of phases)for(const road of roads)for(let j=0;j<2;j++){
    const {a,u}=atLights(t,id,road,j);
    const s=crossings[id].s+u;
    add(id,bend(s)+a,s);
  }
  const all=[];
  for(const lane of life.roads)for(const car of lane.list){
    const p=lane.point(car.d),bus=car.model>=6,van=car.model===2||car.model===4;
    const width=bus?1.365:van?1.175:1.124,length=bus?4.797:van?2.374:2.221;
    const c={...p,u:Math.sin(p.yaw),v:Math.cos(p.yaw),width,length};
    all.push(c);
    for(const {id,s,dir} of crossings){
      if(Math.abs(p.s-s)>20)continue;
      if(Math.abs(p.a-42)<.53&&p.s>s-4.4&&p.s<s+4.4&&car.v>1){
        assert(dir===0||dir*c.u>.98,'Wrong direction at '+id);
        count[id]++;
      }
      for(const actor of people[id]){
        if(Math.abs(actor.x-c.x)>7||Math.abs(actor.s-c.s)>7)continue;
        const d=gap(actor,c);
        assert(d>=0,'Car and walker overlap at '+id+' after '+t+' s');
        pedestrian=Math.min(pedestrian,d);
      }
    }
  }
  all.sort((a,b)=>a.s-b.s);
  for(let i=0;i<all.length;i++){
    const a=all[i];
    for(let j=i+1;j<all.length&&all[j].s-a.s<11;j++){
      const b=all[j];
      if(Math.abs(a.x-b.x)>11)continue;
      const d=gap(a,b);
      assert(d>=0,'Overlap at '+a.s+', '+b.s+' after '+t+' s');
      clearance=Math.min(clearance,d);
    }
  }
}
assert(count.every(n=>n>0),'Missing traffic at one of the eleven crossings');
assert(Number.isFinite(pedestrian)&&Number.isFinite(clearance));
console.log('PASS: 1,100s, eleven crossings, right-of-way checks, no overlaps');
console.log('Minimum gap including mirrors',clearance.toFixed(3),'m, to foot traffic',pedestrian.toFixed(3),'m');

