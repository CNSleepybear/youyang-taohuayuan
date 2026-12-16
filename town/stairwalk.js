// Contact marks are at the centre of the sole, not at the ankle. Each step
// shares its rise and run with the triangles in footbridge.js.
import {mix,smooth} from '../dayou/mesh.js';
import {deckPlan,flyovers,stairX,top} from './overpass-plan.js';
import {bend} from './plan.js';

const wrap=(u,m)=>u-Math.floor(u/m)*m;
const turn=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;

function marks(plan,dir){
  const {s,road,stages}=plan;
  // Keep a passing lane on the middle of each stair. Offset all contact
  // marks, including the rests and turns, so a planted foot never drifts
  // sideways in response to the camera. Leave room for the inner handrail.
  const lane=.692*dir,axis=stairX-Math.min(.519,plan.r-.44);
  const flight=[];
  function station(d,y,n){
    flight.push({d,y:y+.006,n});
  }
  for(const d of [17.568,17.068,16.568,16.068,15.683,15.359])station(d,.9,0);
  let tread=0;
  for(const step of stages){
    const {start,end,n,y0,y1}=step;
    const count=n||Math.round((start-end)/.41);
    for(let i=0;i<count;i++){
      station(mix(start,end,(i+.5)/count),mix(y0,y1,(i+1)/count),n?++tread:0);
    }
  }
  const edge=plan.edge;
  for(let i=0;i<3;i++)station(mix(edge-.199,.986,i/2),top,0);
  const points=[];
  function push(x,u,y,n){
    const a=road+x,z=s+u;
    points.push({a,s:z,x:a+bend(z),y,n});
  }
  for(const {d,y,n} of flight)push(dir*axis,dir*d,y,n);
  push(dir*(axis-.134),lane,top+.006,0);
  const inner=axis-.581;
  for(let i=0;i<=25;i++)push(dir*mix(inner,-inner,i/25),lane,top+.006,0);
  push(-dir*(axis-.134),lane,top+.006,0);
  for(let i=flight.length-1;i>=0;i--){
    const {d,y,n}=flight[i];
    push(-dir*axis,dir*d,y,n);
  }
  return points;
}

function make(plan,dir){
  const base=marks(plan,dir);
  const duration=.493+.013*((plan.id+dir+2)%3);
  const points=[];
  for(const way of [1,-1]){
    const half=way===1?base:base.slice().reverse();
    const next=half[1],first=half[0];
    const facing=Math.atan2(next.x-first.x,next.s-first.s);
    for(let j=0;j<10;j++){
      points.push({...first,hold:true,yaw:facing+Math.PI*smooth(8,3,j)});
    }
    for(let i=0;i<half.length;i++){
      const a=half[Math.max(0,i-1)],b=half[Math.min(half.length-1,i+1)];
      points.push({...half[i],yaw:Math.atan2(b.x-a.x,b.s-a.s)});
    }
  }
  const period=duration*points.length;
  const offset=wrap(17+plan.id*13.197+(dir>0?64.256:0),points.length);
  return {plan,dir,points,period,duration,offset,id:(plan.id*3+(dir>0?13:3))%18,scale:dir>0?.969:1.006};
}
const paths=flyovers.flatMap(s=>[-1,1].map(k=>make(deckPlan(s),k)));
export const stairPaths=()=>paths;

export function sampleStair(path,time){
  const {points,period,offset,duration,scale}=path,len=points.length;
  const tick=wrap(wrap(time,period)/duration+offset,len);
  const i=Math.floor(tick),u=tick-i,c=points[i],l=points[(i-1+len)%len],r=points[(i+1)%len];
  const left=.5*(1-u)**2,right=.5*u*u,middle=1-left-right;
  const yaw=c.yaw+left*turn(0,l.yaw-c.yaw,1)+right*turn(0,r.yaw-c.yaw,1);
  const sn=Math.sin(yaw),cs=Math.cos(yaw);
  const s=l.s*left+c.s*middle+r.s*right,x=l.x*left+c.x*middle+r.x*right;
  const foot=(x0,s0,y0)=>({y:(y0-c.y)/scale,z:((x-x0)*sn+(s-s0)*cs)/scale+.042});
  const planted=foot(c.x,c.s,c.y);
  const delay=l.y===r.y&&c.y===l.y?0:.145;
  const t=smooth(delay,1-delay,u),air=c.hold?.018:.117;
  const rise1=mix(l.y,c.y,smooth(l.y<c.y?0:.421,l.y<c.y?.171:.607,u));
  const rise2=(r.y-c.y)*smooth(c.y<r.y?.391:.83,c.y<r.y?.578:1,u);
  const swing=foot(mix(l.x,r.x,t),mix(l.s,r.s,t),rise1+rise2+air*Math.sin(Math.PI*u)**2);
  const rise=mix(Math.min(c.y,l.y),Math.min(c.y,r.y),smooth(0,1,u));
  // The avenue curves. Correct the longitudinal shift of each ankle
  // caused by yaw, or the uphill heel grazes the next riser on a bend.
  if(Math.abs(cs)>.937){
    const d=.091*sn/cs*(i%2?-1:1);
    planted.z-=d;swing.z+=d;
  }
  const idle=left*Number(!!l.hold)+middle*Number(!!c.hold)+right*Number(!!r.hold);
  const limit=foot=>c.y+scale*(foot.y+Math.sqrt(.751**2-foot.z**2)-.752);
  const y=Math.min(limit(planted),limit(swing),rise-mix(.015+.031*Math.cos(u*Math.PI)**2,.009,idle));
  const dy=(c.y-y)/scale;
  planted.y+=dy;swing.y+=dy;
  return {a:x-bend(s),s,y,yaw,step:c.n,scale,which:i%2,right:i%2?swing:planted,left:i%2?planted:swing};
}

export function stairPeople(time,eye,range,draw){
  for(const path of paths){
    if(Math.abs(path.plan.s-eye.s)>range+18||Math.abs(path.plan.road-eye.a)>range+11)continue;
    const p=sampleStair(path,time);
    const d=Math.hypot(p.a-eye.a+bend(p.s)-bend(eye.s),p.s-eye.s,p.y+1.58-eye.y);
    // Keep a close pass visible outside the near plane and head radius.
    if(d<.364||d>range)continue;
    draw(p,path.id,d);
  }
}

