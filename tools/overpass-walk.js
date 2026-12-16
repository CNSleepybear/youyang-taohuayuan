// Drive the same damped walking axes in the headless tests and WebGL views.
// No reset or height correction between the first and the last waypoint.
import {Walker} from '../dayou/walk.js';
import {cityPose,lateral} from '../town/plan.js';
import {deckPlan,stairX,rampBottom,top,deckHeight} from '../town/overpass-plan.js';
import {passable} from '../town/rejoin.js';

export function trip(f,side,from,to,offset=0){
  const {road,id,name}=deckPlan(f);
  const points=[];
  const add=(a,d,angle,frame)=>{
    const p=cityPose(a,f+d,0,angle,66);
    points.push({...p,frame});
  };
  const up=road+stairX*side+offset,down=road-stairX*side+offset;
  add(up,from*(rampBottom+1.41),.2,'entry');
  add(up,from*13.8,.32);
  add(up,from*8.2,.34,'up');
  add(up,from*1.124,.11);
  add(up,from*.17,-.04);
  add(road+5.6*side,.04,-.045,'landing');
  add(road,.015,-.04,'span');
  add(road-5.76*side,0,-.06);
  add(down,to*.076,-.16);
  add(down,to*1.337,-.416,'turn');
  add(down,to*8.5,-.484,'down');
  add(down,to*14.823,-.34);
  add(down,to*(rampBottom+1.62),-.055,'exit');
  const key=[id+1,side<0?'W':'E',from<0?'S':'N',to<0?'S':'N'].join('');
  return {key,name,points,f};
}
export function below(f,side,from){
  const {road,id,name}=deckPlan(f);
  const points=[[-17,'entry'],[-7,null],[-3.6,'below'],[.8,'under'],[6.2,null],[17,'exit']]
    .map(([d,frame])=>({...cityPose(road+side*9.3,f-from*d,0,d<0?.24:.06,66),frame}));
  return {key:(id+1)+(side<0?'W':'E')+(from<0?'S':'N')+'U',name,points,f,under:true};
}
const yaw=(a,b)=>Math.atan2(b.x-a.x,b.s-a.s);
export function traverse(path,{life,draw,capture,hz=24,fast=false}){
  const {points,key,f,under}=path;
  const pose={...points[0],town:true,yaw:yaw(points[0],points[1])};
  const dt=Math.min(.083,1/hz),walker=new Walker(pose);
  const result={key,frames:0,distance:0,peak:0,vertical:0,vehiclesBelow:0,entries:0,exits:0,roof:0};
  const check=(ok,label)=>{
    if(!ok)throw Error(key+' '+label+' at '+[lateral(pose),pose.s-f,pose.y].map(v=>v.toFixed(3)).join(','));
  };
  walker.canStand=(x,s)=>life.clear(x,s);
  check(passable(pose),'start');
  draw(pose,0);
  capture?.(pose,'entry');
  for(const target of points.slice(1)){
    let ticks=0;
    while(true){
      const distance=Math.hypot(target.x-pose.x,target.s-pose.s);
      if(distance<.078)break;
      check(++ticks*dt<12,'stalled');
      const want=yaw(pose,target);
      const delta=want-walker.yaw,turn=Math.atan2(Math.sin(delta),Math.cos(delta));
      const angle=want-pose.yaw;
      const tilt=target.pitch-walker.pitch;
      walker.look(Math.max(-3.52*dt,Math.min(3.52*dt,turn)),-Math.max(-dt,Math.min(dt,tilt)));
      const push=Math.min(1,distance*(fast?1.23:2.4))*Math.max(.25,Math.cos(turn));
      const y=pose.y,deck=pose.deck;
      const step=walker.step(pose,dt,push*Math.sin(angle),push*Math.cos(angle),fast);
      result.frames++;result.distance+=step;
      result.peak=Math.max(result.peak,step);
      result.vertical=Math.max(result.vertical,Math.abs(pose.y-y));
      result.roof=Math.max(result.roof,pose.y);
      check(step<(fast?3.74:1.86)*dt,'position jumped');
      check(Math.abs(pose.y-y)<(fast?2.48:1.25)*dt,'height jumped');
      check(passable(pose),'out of bounds');
      if(pose.deck!==deck){
        check(Math.abs(Math.abs(pose.s-f)-rampBottom)<.32,'layer change');
        if(pose.deck)result.entries++;else result.exits++;
      }
      if(pose.deck){
        check(pose.deck===f&&!under,'wrong layer');
        check(Math.abs(pose.y-1.58-deckHeight(pose.s,f))<.23,'step height');
      }
      draw(pose,dt);
      if(!life.clear(pose.x,pose.s)){
        check(pose.deck===f&&pose.y>top+1.36,'car contact');
        result.vehiclesBelow++;
      }
    }
    if(target.frame)capture?.(pose,target.frame);
  }
  check(result.entries===+!under&&result.exits===+!under&&!pose.deck,'missing entrance or exit');
  check(Math.abs(result.roof-(under?.9:top)-1.58)<.08&&Math.abs(pose.y-2.48)<.08,'wrong eye height');
  return result;
}
