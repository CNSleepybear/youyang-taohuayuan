// Continuous footpaths. Distances are measured after rounding corners and
// following the valley curve. The walkers meet each crossing during the
// pedestrian part of its cycle, without changing speed on the road.
import {bend,bijin,bazaar,bankEnd,firstTown,orderedCrossings,plaza,parcelOffset,schools} from './plan.js';
import {streetPath} from './local-walk.js';
import {walkStart,walkEnd,cycle} from './transit.js';
import {flowPhase,walkDelay} from './turns.js';
import {landing,lookoutPath} from './landing.js';
import {clamp,mix,smooth} from '../dayou/mesh.js';
import {gate,archways} from './gate-plan.js';

const lane=[0,9.319,27.823,56.33,74.629];
const saved=[];
const mid=(walkStart+walkEnd)*.5;
const pace=1.237;
const wrap=(t,n)=>t-n*Math.floor(t/n);

// Preserve the order of the four streams across the forecourt. The two
// inner files use the main arch. Each narrow arch is one way for visitors.
// Continue beyond the square so nobody disappears in the doorway.
export function gateFile(side,dir,s){
  const outer=side===dir;
  const lane=outer?archways[2][0]:1.073;
  const gap=mix(lane,outer?1.969:.667,smooth(-110,-97.4,s));
  return gate.a+side*gap;
}
export function westFile(a,s,dir){
  const verge=Math.abs(s-schools[0].s+3.351);
  if(verge<5.31)return mix(a,Math.min(a,-8.946),smooth(5.31,3.56,verge));
  return mix(a,gateFile(-1,dir,s),smooth(-216.47,-193.868,s));
}

// At the mouth of Bijin Square a lamp and the median obstruct the usual
// pavement. Keep the streams in order as they round the exposed rail end.
// The two cross over staggered curb cuts. Parameterise the rounded corners
// by distance so that no one sidesteps three metres in a single stride.
const westPaths=[new Map(),new Map()],approach=22;
function turnAtPlaza(a,dir){
  const outer=dir<0;
  const post=outer?10.048:9.489,end=outer?7.112:6.117;
  const before=outer?4.345:4.925,after=outer?2.116:2.893;
  const at=(d,u,r)=>[parcelOffset(plaza,u)-d,u,r];
  const path=streetPath([[a,-approach],[a,-12,1.61],
    at(post,-8.27,1.36),at(post,-before,.83),at(end,-after,1.19),
    at(end,after,1.19),at(post,before,.83),at(post,8.27,1.36),
    [a,12,1.61],[a,approach]],bijin);
  return u=>{
    const t=(u+approach)/(2*approach);
    return path.position(u+approach+(path.length-2*approach)*smooth(0,1,t));
  };
}
export function plazaFile(a,s,dir){
  if(Math.abs(s-bijin)>=approach)return null;
  const paths=westPaths[Number(dir>0)];
  if(!paths.has(a))paths.set(a,turnAtPlaza(a,dir));
  const position=paths.get(a),u=s-bijin;
  const [x,z]=position(u),[p,v]=position(u-.21),[q,w]=position(u+.21);
  return {a:x,s:bijin+z,yaw:(dir<0?Math.PI:0)+Math.atan2(q+bend(bijin+w)-p-bend(bijin+v),w-v)};
}

function geometry(k,dir){
  const points=[],offset=dir*.396,a=lane[k]+offset;
  const push=(u,z)=>{
    const previous=points.at(-1),x=u+bend(z);
    const d=previous?previous.d+Math.hypot(x-previous.x,z-previous.s):0;
    points.push({a:u,s:z,x,d});
  };
  function straight(u,z){
    const p=points.at(-1),n=Math.max(1,Math.ceil(Math.hypot(u-p.a,z-p.s)/4.31));
    for(let j=1;j<=n;j++)push(mix(p.a,u,j/n),mix(p.s,z,j/n));
  }
  const corner=(x,z,u,v,r)=>{
    const p=points.at(-1);
    const l=Math.hypot(x-p.a,z-p.s),h=Math.hypot(u-x,v-z);
    const radius=Math.min(r,.48*l,.48*h);
    const x0=mix(x,p.a,radius/l),z0=mix(z,p.s,radius/l);
    const x1=mix(x,u,radius/h),z1=mix(z,v,radius/h);
    straight(x0,z0);
    for(let i=1;i<=10;i++){
      const t=i/10;
      push(mix(mix(x0,x,t),mix(x,x1,t),t),mix(mix(z0,z,t),mix(z,z1,t),t));
    }
  };
  push(a,firstTown-16);
  const marks=[];
  for(const {id,s} of orderedCrossings){
    straight(a,s);
    marks.push({id,d:points.at(-1).d});
    if(id===4&&k===2){
      // The riverside houses stand on the embankment. Turn at the raised
      // sidewalk and use the cut at the *other* end of the market row.
      const inner=bazaar.center+.125+offset;
      const mouth=bijin+5.791+offset,back=bazaar.hi+3.14-offset;
      corner(a,mouth,inner,mouth,1.09);
      corner(inner,mouth,inner,back,.964);
      corner(inner,back,a,back,1.39);
      corner(a,back,a,back+4,1.56);
    }
    if(id===7&&k===2){
      straight(a,landing.lo);
      for(let j=1;j<=96;j++){
        const z=mix(landing.lo,landing.hi,j/96);
        push(lookoutPath(z)+offset,z);
      }
    }
  }
  if(k===1){
    straight(a,bankEnd-.284);
    straight(5.721+offset,-216.7);
    const start=5.721+offset;
    for(let i=1;i<=136;i++){
      const s=mix(-216.7,-79,i/136);
      straight(mix(start,gateFile(1,dir,s),smooth(-216.7,-186.13,s)),s);
    }
  }else straight(a,bankEnd-4.7);
  const total=points.at(-1).d;
  if(dir<0){
    points.reverse();marks.reverse();
    for(const p of [...points,...marks])p.d=total-p.d;
  }
  let last=0,prev=0;
  const motion=[],rate=1.087+.048*((k+dir+4)%4);
  for(const m of marks){
    const desired=mid+flowPhase(m.id)+walkDelay(m.id,k)-7*m.id;
    const target=last+(m.d-prev)/rate;
    const t=desired+cycle*Math.round((target-desired)/cycle);
    for(const duration of [-4.383,4.383])motion.push({d:m.d+duration*pace,t:t+duration});
    last=t;prev=m.d;
  }
  motion.unshift({d:0,t:motion[0].t-motion[0].d/rate});
  motion.push({d:total,t:last+(total-prev)/rate});
  const find=(table,key,value)=>{
    let lo=0,hi=table.length-1;
    while(hi-lo>1){
      const m=(lo+hi)>>1;
      if(table[m][key]<value)lo=m;
      else hi=m;
    }
    const p=table[lo],q=table[hi];
    return {p,q,f:clamp((value-p[key])/(q[key]-p[key]))};
  };
  const sample=d=>{
    const {p,q,f}=find(points,'d',d);
    return {a:mix(p.a,q.a,f),s:mix(p.s,q.s,f),x:mix(p.x,q.x,f)};
  };
  function pose(t){
    const {p,q,f}=find(motion,'t',t);
    const d=mix(p.d,q.d,f),before=sample(d-.312),after=sample(d+.312);
    return {...sample(d),d,yaw:Math.atan2(after.x-before.x,after.s-before.s),pace:(q.d-p.d)/(q.t-p.t)};
  }
  function timeAt(s){
    let lo=0,hi=points.length-1;
    while(hi-lo>1){
      const m=(hi+lo)>>1;
      if((points[m].s-s)*dir<0)lo=m;
      else hi=m;
    }
    const {p,q,f}=find(motion,'d',points[lo].d);
    return mix(p.t,q.t,f);
  }
  return {k,dir,points,marks,motion,pose,timeAt};
}

export function footways(){
  if(!saved.length)for(let k=1;k<5;k++)for(const dir of [-1,1])saved.push(geometry(k,dir));
  return saved;
}

export function walkerTime(k,dir,t,i){
  const id=Math.abs(239*i+73*k+37*dir);
  return {id,moment:t+i*cycle+.372*Math.sin(3.813*id)};
}

export function promenaders(t,s,range,fn){
  for(const track of footways()){
    const {k,dir,motion,pose,timeAt}=track;
    const start=motion[0].t,end=motion.at(-1).t;
    const min=timeAt(s-dir*(range+5))-5,max=timeAt(s+dir*(range+5))+5;
    for(let i=Math.ceil((min-t)/cycle);i<=Math.floor((max-t)/cycle);i++){
      const {id,moment}=walkerTime(k,dir,t,i);
      if(moment<start||moment>end)continue;
      const p=pose(moment);
      if(Math.abs(s-p.s)>range+2)continue;
      fn(p,k,dir,id);
    }
  }
}

// A visitor crosses on the countdown, walks up the pavement and pauses at
// a shop before returning. Keep both turns on the same side of the junction
// so the return leg never cuts across the active perpendicular carriageway.
export function atLights(time,id,road,j){
  const clock=wrap(time+id*7-walkStart-.138-j*.553,cycle*2);
  const phase=clock%cycle,dir=(clock<cycle?1:-1)*(j===0?1:-1);
  const out=(road?-1:1)*(j===0?1:-1),grove=id===1&&!road;
  const x=8.747-.108*j,z=grove?8.187:9.123;
  const across=12.21-.264*j,length=6.773+.571*(id%3)+.318*j;
  let a=dir*x,u=out*z,yaw=dir*Math.PI/2,wait=false,speed=1;
  const toward=out>0?0:Math.PI,shop=dir*Math.PI*.5;
  const face=(a,b,f)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*f;
  if(phase<across){
    a=mix(-dir*x,dir*x,phase/across);
    speed=x*2/across;
  }else{
    const t=phase-across;
    const d=clamp(Math.min(t-.336,30.97-t)/7.07);
    a+=dir*1.506*smooth(.082,.77,d);
    u+=out*length*d;
    speed=length/7.07;
    if(t<.336)yaw=face(yaw,toward,t/.336);
    else if(t<7.406)yaw=toward;
    else if(t<23.9){
      wait=true;
      const angle=face(toward,shop,smooth(7.406,8.47,t));
      yaw=face(angle,toward+Math.PI,smooth(22.63,23.9,t));
    }else if(t<30.97)yaw=toward+Math.PI;
    else{
      wait=true;
      yaw=face(toward+Math.PI,-shop,smooth(30.97,32.18,t));
    }
  }
  if(grove&&u<0)u-=.913*smooth(-3.93,3.43,a)*smooth(-6,-8.18,u);
  return {a:road+a,u,yaw,wait,speed};
}


