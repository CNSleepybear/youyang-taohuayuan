// Street paths store lateral offsets relative to the local valley curve.
// Ease at the stops and turn on the spot before walking in a new direction.
import {clamp,mix,smooth} from '../dayou/mesh.js';
import {worldX,pavement} from './plan.js';
import {deckHeight,onDeck} from './overpass.js';

const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const ramp=.78;
export function streetPath(points,origin,elevation){
  const samples=[];
  let length=0;
  const add=([a,u])=>{
    const x=worldX(a,origin+u),last=samples.at(-1),y=elevation?.(a,origin+u)??0;
    if(last){
      const step=Math.hypot(x-last.x,u-last.u,y-last.y);
      if(step<1e-6)return;
      length+=step;
    }
    samples.push({a,u,x,y,d:length});
  };
  const towards=([x,y],[u,v],t)=>[mix(x,u,t),mix(y,v,t)];
  add(points[0]);
  for(let i=1;i<points.length-1;i++){
    const p=points[i],offset=q=>towards(p,q,Math.min(.425,(p[2]??1.33)/Math.hypot(q[0]-p[0],q[1]-p[1])));
    const l=offset(points[i-1]),r=offset(points[i+1]);
    for(let j=0;j<=12;j++){
      const t=j/12;
      add(towards(towards(l,p,t),towards(p,r,t),t));
    }
  }
  add(points.at(-1));
  return {length,position:d=>{
    let lo=0,hi=samples.length-1;
    while(lo+1<hi){
      const m=(hi+lo)>>1;
      if(samples[m].d<d)lo=m;
      else hi=m;
    }
    const p=samples[lo],q=samples[hi],t=clamp((d-p.d)/(q.d-p.d));
    return [mix(p.a,q.a,t),mix(p.u,q.u,t)];
  }};
}
const lookBetween=([yaw,pitch,fov],[b,c,e],t)=>[yaw+angle(yaw,b)*t,mix(pitch,c,t),mix(fov,e,t)];

export function makeWalk({id,name,intro,end,origin,stops,legs,deck}){
  const phases=[];
  let duration=0,length=0;
  // Only the legs that enter through a stair may use the upper surface.
  // At an identical plan position an ordinary walk stays on the avenue.
  const elevated=(a,s)=>onDeck(a,s,deck)?deckHeight(s,deck):pavement(a,s);
  function frame([a,u],[yaw,pitch,fov],walked,index){
    const s=origin+u;
    const above=deck&&(legs[index]?.over||legs[index-1]?.over)&&onDeck(a,s,deck);
    const y=above?deckHeight(s,deck):pavement(a,s);
    const p={x:worldX(a,s),s,y:y+1.58,yaw,pitch,fov,town:true,localWalk:true,walked,stage:index};
    if(above)p.deck=deck;
    return p;
  }
  function segment(seconds,view){
    phases.push({start:duration,end:duration+seconds,view});
    duration+=seconds;
  }
  for(const [i,p] of stops.entries()){
    const point=[p.a,p.u],start=length;
    if(p.arrive){
      const turn=Math.abs(angle(p.arrive[0],p.look[0]));
      segment(1+turn*1.24,t=>frame(point,lookBetween(p.arrive,p.look,smooth(0,1,t)),start,i));
    }
    p.time=duration;p.distance=start;
    segment(i===0?2.44:3.16,()=>frame(point,p.look,start,i));
    if(!legs[i])break;
    const q=stops[i+1],{points,look,speed=1.62,over}=legs[i];
    const line=streetPath([point,...points,[q.a,q.u]],origin,over?elevated:undefined);
    const keys=look.map(([d,...gaze])=>({d:d<0?line.length+d:d,gaze}));
    keys.push({d:line.length,gaze:q.arrive||q.look});
    if(keys[0].d!==0||keys.some((k,i)=>i&&k.d<=keys[i-1].d))throw Error('Invalid gaze distance '+p.name);
    const heading=keys[0].gaze;
    const turn=Math.abs(angle(p.look[0],heading[0]));
    if(turn>.012)segment(1+turn*1.24,t=>frame(point,lookBetween(p.look,heading,smooth(0,1,t)),start,i));
    const seconds=line.length/speed+ramp;
    segment(seconds,t=>{
      const elapsed=seconds*t,rem=seconds-elapsed;
      const d=elapsed<ramp?speed*elapsed**2/(2*ramp):rem<ramp?
        line.length-speed*rem**2/(2*ramp):speed*(elapsed-ramp*.5);
      let j=1;
      while(j<keys.length-1&&keys[j].d<d)j++;
      const a=keys[j-1],b=keys[j],gaze=lookBetween(a.gaze,b.gaze,smooth(a.d,b.d,d));
      return frame(line.position(d),gaze,start+d,i);
    });
    length+=line.length;
  }
  return {id,name,intro,end,duration,length,stops,view(time){
    const phase=phases.find(q=>time<q.end)??phases.at(-1);
    return phase.view(clamp((time-phase.start)/(phase.end-phase.start)));
  }};
}
