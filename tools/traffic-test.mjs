import assert from 'node:assert/strict';
import {Life,loop} from '../town/life.js';
import {inTown,crossings,fixtures} from '../town/plan.js';
import {stopList,trafficState,approach,phases,redPhase,walkStart,walkEnd,cycle} from '../town/transit.js';
const shelters=fixtures.filter(o=>o.kind==='stop');
assert.equal(shelters.length,stopList.length);
for(const o of shelters){
  assert(!inTown(o.a,o.s)&&inTown(o.a,o.s,true),o.stop.name);
  assert(inTown(o.a+o.side*1.33,o.s),'Blocked pavement around '+o.stop.name);
  assert(!fixtures.some(v=>v!==o&&Math.abs(v.a-o.a)<v.r+o.r&&Math.abs(v.s-o.s)<v.w+o.w),'Intersecting stop '+o.stop.name);
}
const lane=loop(0);
for(const fps of [12,60]){
  for(const line of [101,102]){
    const car={v:7.5,hold:0,served:null,line};
    const seen=new Set();
    const dt=1/fps;
    let minimum=Infinity,waits=0,d=0,t=0;
    while(d<lane.total){
      const pos=lane.point(d),last=car.served;
      const speed=Math.min(7.5,trafficState(car,pos,true,t,dt,crossings));
      car.v=approach(car.v,speed,dt);
      d+=car.v*dt;
      if(last!==car.served&&car.served){
        assert(Math.abs(car.served.s-pos.s)<.7,'Unaligned stop');
        assert(!seen.has(car.served.name),'Duplicate stop '+car.served.name);
        seen.add(car.served.name);
      }
      if(car.v<.05)waits+=dt;
      for(const i of phases){
        const phase=redPhase(t,i);
        if(phase<walkStart||phase>=walkEnd)continue;
        const dist=(crossings[i].s-pos.s)*(pos.a>42?1:-1);
        if(Math.abs(dist)<9.13+4.85)minimum=Math.min(minimum,Math.abs(dist));
      }
      t+=dt;
      assert(t<1600,'Stuck at '+pos.s);
    }
    const want=stopList.filter(x=>line===101||x.both);
    assert.deepEqual(seen,new Set(want.map(x=>x.name)));
    assert(waits>3*want.length,'No dwell');
    assert(minimum===Infinity,'During walk phase, distance from crossing '+minimum);
    console.log('PASS:',fps+' Hz, line',line,seen.size,'stops,',Math.round(waits)+'s at rest, full circuit');
  }
}
for(let phase=0;phase<cycle;phase+=.375){
  let s=crossings[1].s+75,car={v:8.9};
  for(let j=0;j<600;j++){
    const t=j/12+phase,dt=1/12;
    const v=trafficState(car,{a:0,s,yaw:Math.PI},false,t,dt,crossings);
    const rel=s-crossings[1].s,h=redPhase(t,1);
    if(h>=walkStart&&h<walkEnd)assert(Math.abs(rel)>9.13+2.3,'Crosswalk occupied on green '+h);
    car.v=approach(car.v,Math.min(8.9,v),dt);
    s-=dt*car.v;
  }
  assert(s<crossings[1].s-16);
}
console.log('PASS: signal timing and 123 approach offsets');
// Include every lane and the actual seeded traffic. Exclude rendering, the
// visitor and collisions with a user deliberately standing in the road.
const fleet=new Life(null,{uni:{}});
fleet.range=-100;
let gap=Infinity,braked=0,queued=0;
for(let frame=0;frame<12*1100;frame++){
  const time=frame/12;
  fleet.traffic({x:-9999,s:0},1/12,time);
  for(const {point,total,list} of fleet.roads)for(let i=0;i<list.length;i++){
    const car=list[i],next=list[(i+1)%list.length];
    const space=(next.d-car.d+total)%total-(next.model>=6?4.87:2.42)-(car.model>=6?4.87:2.42);
    if(space<gap)gap=space;
    if(space<7&&car.v<.25)queued++;
    if(car.v<.1)braked++;
    const pos=point(car.d);
    if(Math.min(Math.abs(pos.a),Math.abs(pos.a-84))>7.4)continue;
    for(const k of phases){
      const h=redPhase(time,k);
      if(h<walkStart||h>=walkEnd)continue;
      const dist=(crossings[k].s-pos.s)*(pos.a>42?1:-1);
      const width=car.model>=6?4.85:2.32;
      assert(Math.abs(dist)>width+10.46,'Fleet crossing blocked at '+time+' '+k+' '+dist+' '+car.v);
    }
  }
}
assert(gap>1.15&&queued>0&&braked>0);
console.log('PASS: 1,100s multi-lane fleet, minimum bumper gap',gap.toFixed(2)+'m');


