import {stairX,rampBottom,deckPlan,top} from './overpass-plan.js';
export {stairX,rampBottom,deckHeight} from './overpass-plan.js';
import {flyovers,lateral,bend,worldX,cityPose,landmarks} from './plan.js';

export const stairDoors={sw:'西南口',se:'东南口',nw:'西北口',ne:'东北口'};
export function stairDoor(p){
  if(p.deck||p.past)return;
  const a=lateral(p);
  for(const f of flyovers){
    const z=p.s-f,d=Math.abs(z);
    if(d<rampBottom-.02||d>rampBottom+1.86)continue;
    const {road,r,name}=deckPlan(f),u=a-road;
    if(Math.abs(Math.abs(u)-stairX)<r-.19){
      return {name,entry:(z<0?'s':'n')+(u<0?'w':'e')};
    }
  }
}
// Keep the two established school views and all numbered stops unchanged.
// Additional deck and stair entrances are named bookmarks for free walking.
export function overpassView(name,entry){
  const f=flyovers.find(s=>deckPlan(s).name===name);
  if(!f)return;
  const {road,id}=deckPlan(f);
  if(Object.hasOwn(stairDoors,entry)){
    const dir=entry[0]==='s'?-1:1,a=road+stairX*(entry[1]==='w'?-1:1);
    const p=cityPose(a,f+dir*(rampBottom+1.41),0,.227,64);
    return {...p,name:name+' · '+stairDoors[entry],town:true,flyover:f,
      yaw:Math.atan2(worldX(a,f)-p.x,f-p.s)};
  }
  const known=landmarks.find(p=>p.deck===f);
  if(known)return {...known,flyover:f};
  const [x,a,u]=id===1?[-2.1,road+8,-32]:id===2?[1.87,road-4,51]:[-1.68,road+6,-30];
  const p=cityPose(road+x,f,0,-.135,57);
  return {...p,y:top+1.58,name,town:true,deck:f,flyover:f,yaw:Math.atan2(worldX(a,f+u)-p.x,u)};
}

// An overpass has two independent walkable surfaces at the same X and Z.
// Only walking in through the bottom of a stair transfers between the layers.
export function onDeck(a,s,f){
  const {road,r,limit}=deckPlan(f);
  const d=Math.abs(s-f),u=Math.abs(a-road);
  return d<limit&&u<9.35||d<=rampBottom&&Math.abs(u-stairX)<r-.304;
}
export function climb(p,dx,ds){
  if(p.past)return false;
  const f=p.deck||flyovers.find(z=>Math.abs(p.s-z)<rampBottom+Math.abs(ds)+.07);
  if(!f)return false;
  const {road,r}=deckPlan(f);
  const d=Math.abs(p.s-f),end=p.s+ds;
  if(!p.deck&&(d<rampBottom||Math.abs(end-f)>rampBottom||Math.abs(Math.abs(lateral(p)-road)-stairX)>r-.312))return false;
  const n=Math.max(1,Math.ceil(Math.hypot(dx,ds)/.045));
  for(let j=0;j<n;j++){
    const s=p.s+ds/n,a=lateral(p),b=p.x+dx/n-bend(s);
    if(Math.abs(s-f)>rampBottom&&Math.abs(Math.abs(a-road)-stairX)<r-.296){
      p.s=s;p.x=worldX(a,s);delete p.deck;
      continue;
    }
    if(onDeck(b,s,f)){p.x+=dx/n;p.s=s;p.deck=f}
    else if(onDeck(a,s,f)){p.x=worldX(a,s);p.s=s;p.deck=f}
    else if(onDeck(a+dx/n,p.s,f)){p.x+=dx/n;p.deck=f}
  }
  return true;
}

// Join automation on the street after a real descent, including if the
// visitor paused mid-flight. The bottom point is outside the stair collider.
export function descent(p){
  const f=p.deck,{road,limit}=deckPlan(f);
  const a=road+stairX*Math.sign(lateral(p)-road||1);
  const sign=Math.abs(p.s-f)>limit?Math.sign(p.s-f):1;
  const at=(a,z)=>({x:worldX(a,z),s:z,deck:f});
  const points=[p];
  if(Math.abs(p.s-f)<limit)points.push(at(a,f));
  else points.push(at(a,p.s));
  for(let d=Math.floor(Math.abs(p.s-f))+1;d<=15;d+=2)points.push(at(a,f+d*sign));
  points.push(at(a,f+sign*rampBottom));
  const last=at(a,f+sign*(rampBottom+.33));delete last.deck;
  points.push(last);
  return points.filter((q,i)=>!i||Math.hypot(q.x-points[i-1].x,q.s-points[i-1].s)>.0001);
}
