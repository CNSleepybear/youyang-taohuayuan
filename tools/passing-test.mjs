// Drive the real sidewalk streams and traffic while a local walk runs.
// Inspect the positions actually sent to Life.put, including animation phase.
import assert from 'node:assert/strict';
import {bijinWalk} from '../town/bijin-walk.js';
import {nanmenWalk} from '../town/nanmen-walk.js';
import {quayWalk} from '../town/quay-walk.js';
import {inTown,worldX,lateral} from '../town/plan.js';
import {Life} from '../town/life.js';

const rounds=+(process.env.ROUNDS||3);
const errors=new Map();
function issue(name,data){
  const count=errors.get(name)||0;
  if(count<2)console.error(name,JSON.stringify(data));
  errors.set(name,count+1);
}
for(const walk of [nanmenWalk,bijinWalk,quayWalk]){
  if(process.env.WALK&&process.env.WALK!==walk.id)continue;
  let frames=0,near=0,sidestep=0,wait=0,peak=0,turn=0,stride=0,closest=Infinity,foot=Infinity;
  for(let seed=0;seed<rounds;seed++){
    const life=new Life(null,{uni:{}});
    const hz=[30,12,60,20,45][seed%5],dt=1/hz;
    life.light={draw(){},stamp(){},contact(){},grounded(){}};
    life.mat={uniforms:{gardenDrive:{value:{set(){}}},cloudDay:{value:seed%2}}};
    life.range=44;life.detail=17;
    const draw=life.passing.move.bind(life.passing);
    let t=0,local=0,p=walk.view(0),prev=new Map(),seen=new Map(),key=null;
    life.passing.move=(id,...args)=>{
      key=id;
      const q=draw(id,...args);
      if(q&&(Math.abs(q.a-args[0])>.001||Math.abs(q.s-args[1])>.001))sidestep++;
      return q;
    };
    life.model=(type,id,old,still)=>({type,id,still});
    life.put=(m,a,y,s,yaw,h,speed,phase)=>{
      const slot=key;key=null;
      if(m.type!=='walker'||m.still||slot===null)return;
      // The same XZ point can be directly under the camera on a bridge.
      // Walkers on the lower level do not have a passing slot upstairs.
      const x=worldX(a,s),d=Math.hypot(x-p.x,s-p.s,p.y-1.58-y);
      if(d>3.91)return;
      const now={key:slot,x,a,s,d,yaw,phase,h,local,t,player:lateral(p),station:p.s};
      seen.set(slot,now);
      if(d<2.56){
        near++;
        closest=Math.min(closest,d);
        if(!inTown(a,s))issue('Off path',[seed,now]);
        if(!life.clear(x,s))issue('In vehicle',[seed,now]);
      }
      const prevPose=prev.get(now.key);
      if(prevPose){
        const speed=Math.hypot(x-prevPose.x,s-prevPose.s)*hz;
        const theta=Math.atan2(Math.sin(yaw-prevPose.yaw),Math.cos(yaw-prevPose.yaw));
        const step=(phase-prevPose.phase)*hz*h*1.201;
        turn=Math.max(turn,Math.abs(theta)*hz);
        if(Math.abs(theta)*hz>6)issue('Turn',[theta*hz,seed,prevPose,now]);
        stride=Math.max(stride,Math.abs(step));
        peak=Math.max(peak,speed);
        if(speed>4)issue('Jump',[speed,seed,prevPose,now]);
        if(Math.abs(step)>2.56)issue('Gait change',[step,seed,prevPose,now]);
      }else if(local>dt*2&&d<1.27)issue('Appeared',[seed,now]);
    };
    for(let j=0;j<seed*7.37*hz;j++){
      life.bodies.length=0;
      life.traffic({x:0,s:0},dt,t+=dt);
    }
    while(local<walk.duration){
      const next=Math.min(walk.duration,local+dt),q=walk.view(next);
      if(walk===bijinWalk?life.walkClear(q):life.guideClear(p,q)){local=next;p=q}
      else wait+=dt;
      assert(t<seed*7.37+walk.duration+37,'Stalled');
      life.bodies.length=0;
      if(p.s< -173)life.traffic(p,dt,t+dt);
      t+=dt;
      key=null;
      seen=new Map();
      life.pedestrians(p,t,false);
      for(const [id,pose] of prev){
        if(pose.d<1.27&&!seen.has(id))issue('Disappeared',[seed,pose]);
      }
      for(const [id,slot] of life.passing.slots){
        if(slot.t!==t)continue;
        const d=Math.hypot(slot.dx+slot.x,slot.dz+slot.z);
        foot=Math.min(foot,d);
        if(d<2.4&&!seen.has(id))issue('Hidden',[seed,id,t,d,lateral(p),p.s]);
      }
      prev=seen;frames++;
    }
  }
  console.log(walk.name,{rounds,frames,near,sidestep,wait,peak,turn,stride,closest,foot});
  assert(near>100&&sidestep>100);
}
console.log('Issues',Object.fromEntries(errors));
assert(!errors.size,'Discontinuity in moving pedestrian stream');
