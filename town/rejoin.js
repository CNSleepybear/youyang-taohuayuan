import {branchAt,sideA,sideD,sideS} from './branch-plan.js';
import {landing,inLanding,inlet,cheek} from './landing.js';
import {atQuay,quayClear,bayAngle} from './quay-plan.js';
import {clamp,mix} from '../dayou/mesh.js';
import {atRed,red} from './hongjun-plan.js';
import {inn,hostel} from './inn-plan.js';
import {store,entryPoint,hallPosition,insideStore} from './trading-plan.js';
import {limits,routeStart,routeEnd,ground,gateX,lampRows} from '../dayou/route.js';
import {inTown,lateral,byBridge,orderedCrossings as crossings,cityPose,bazaar,griddle,spring,bijin,parcelOffset,quayParked,localObjects} from './plan.js';
import {deckHeight,descent,onDeck} from './overpass.js';

// This planner only runs when taking over from free walking. In particular, a
// player who stopped on a branch should never be cut back across a city block.
export function passable(p){
  if(p.deck)return onDeck(lateral(p),p.s,p.deck);
  if(p.s<routeStart)return inTown(lateral(p),p.s,p.past);
  const [l,h]=limits(p.s);
  if(p.s>routeEnd||p.x<l||p.x>h)return false;
  if(p.s< -101&&Math.abs(Math.abs(p.x-gateX)-10.71)<.5){
    for(const s of lampRows)if(Math.hypot(Math.abs(p.x-gateX)-10.71,p.s-s)<.477)return false;
  }
  return true;
}
const len=(p,q)=>Math.hypot(q.x-p.x,q.s-p.s);
const between=(p,q,t)=>({x:mix(p.x,q.x,t),s:mix(p.s,q.s,t),past:p.past});
function sight(p,q,margin=false,tight=false){
  const steps=Math.ceil(len(p,q)/(tight?.015:margin?.049:.087));
  for(let i=1;i<=steps;i++){
    const a=between(p,q,i/steps);
    if(!passable(a))return false;
    // A grid edge can graze a planter corner between two clear samples.
    // Include half a sample plus the local shear in the search envelope.
    if(!a.past&&atQuay(a.s-bijin)){
      const x=lateral(a);
      if(x>10&&x<25.1&&!quayClear(x,a.s,a.s-bijin,a.x,quayParked,tight?.008:.047))return false;
      if(x>8.3&&x<29.95)for(const o of localObjects(a.s)){
        if(Math.abs(x-o.a)<o.r+.047&&Math.abs(a.s-o.s)<o.w+.047)return false;
      }
    }
    if(margin&&i>1&&i<steps-1&&a.s<routeStart){
      const x=lateral(a),s=a.s;
      if(!inTown(x+.05,s,a.past)||!inTown(x-.05,s,a.past)||!inTown(x,s+.05,a.past)||!inTown(x,s-.05,a.past))return false;
    }
  }
  return true;
}
class Heap{
  list=[];
  push(n){
    const arr=this.list;
    let i=arr.length;
    while(i>0){
      const p=(i-1)>>1;
      if(arr[p].score<=n.score)break;
      arr[i]=arr[p];i=p;
    }
    arr[i]=n;
  }
  pop(){
    const arr=this.list,head=arr[0],tail=arr.pop();
    if(arr.length){
      let i=0;
      while(2*i+1<arr.length){
        let j=i*2+1;
        if(j+1<arr.length&&arr[j+1].score<arr[j].score)j++;
        if(arr[j].score>=tail.score)break;
        arr[i]=arr[j];i=j;
      }
      arr[i]=tail;
    }
    return head;
  }
}
const steps=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]];
function route(from,to,unit,bay=false){
  if(sight(from,to,true,bay))return [from,to];
  const c=bay?Math.cos(bayAngle):1,s=bay?Math.sin(bayAngle):0;
  const start={x:from.x,s:from.s,past:from.past,u:0,v:0,key:0,score:0,cost:0};
  const queue=new Heap(),best=new Map([[0,0]]);
  queue.push(start);
  let searched=0;
  while(queue.list.length&&++searched<24000){
    const node=queue.pop();
    if(node.cost>best.get(node.key))continue;
    if(len(node,to)<unit*1.78&&sight(node,to,false,bay)){
      const result=[to];let p=node;
      while(p){
        let last=p;
        while(last.prev&&sight(last.prev,result.at(-1),true,bay))last=last.prev;
        result.push(last);p=last.prev;
      }
      return result.reverse();
    }
    for(const [i,j] of steps){
      const u=node.u+i,v=node.v+j,key=u*65536+v;
      const cost=node.cost+unit*(i*j?Math.SQRT2:1);
      if(cost>=(best.get(key)??Infinity)-1e-6)continue;
      const p={x:from.x+(u*c+v*s)*unit,s:from.s+(v*c-u*s)*unit,past:from.past};
      if(!passable(p)||!sight(node,p,false,bay))continue;
      best.set(key,cost);
      queue.push({...p,u,v,key,cost,prev:node,score:cost+1.05*len(p,to)});
    }
  }
  return null;
}
export function reconnect(p,rail){
  const d0=rail.project(p),distance=len(p,rail.view(d0));
  if(distance<.14&&!p.deck)return null;
  let d1=Math.min(p.s<routeStart?routeStart:routeEnd,d0+clamp(distance*1.4,2.2,9));
  const vertices=p.deck?descent(p):[p],visit=aim=>{
    const from=vertices.at(-1);
    aim.past=p.past;
    // The narrow gap between two angled cars may contain no edge of
    // either street-aligned grid. Try a finer grid along the parking bays.
    const bays=!p.past&&atQuay(from.s-bijin)&&lateral(from)>16&&lateral(from)<24.5;
    const plan=route(from,aim,.59)||route(from,aim,.26)||(bays&&route(from,aim,.149,true));
    if(plan)vertices.push(...plan.slice(1));
    return !!plan;
  };
  // If the selected guide runs on another bank, first walk to the next
  // crossing. This also bounds the local search size on long city blocks.
  const corridor=a=>a<19?9.35:a<42?27.55:a<67?56.45:74.65;
  const byStore=Math.abs(p.s-store.s)<store.w&&lateral(p)>10.48&&lateral(p)<24.526;
  const lane=byStore?9.35:corridor(lateral(p));
  const u=lateral(p);
  // At the open west apron the riverside and the avenue are connected
  // on foot. Search around the parked cars and tree wells directly.
  // The historical lots still require a detour to the crossing.
  const target=lateral(rail.view(d1));
  const alongside=!p.past&&!p.deck&&atQuay(p.s-bijin)&&u>6.32&&u<30.5&&target>6.32&&
    (target<30.5||byBridge(rail.view(d1).s,6.53));
  const cafe=u>24.38&&u<30.38&&Math.abs(p.s-griddle.s)<4.269;
  const inLane=cafe||(p.s>=bazaar.lo-.87&&p.s<=bazaar.hi+.48&&u>20&&u<26)||
    (p.s>bazaar.hi+.48&&p.s<bazaar.hi+5.5&&u>10.48&&u<30);
  const spur=branchAt(u,p.s);
  if(u>94.25&&u<113.93&&Math.abs(p.s-spring.s)<2.599){
    // The well has two narrow returns. Get around the balustrade before
    // heading west. The shelter straddles the direct diagonal to the rail.
    const side=p.s>=spring.s?1:-1;
    const sideLane=spring.s+side*2.056;
    if(u>109.78&&!visit(cityPose(110.29,sideLane)))return false;
    if(u>105.51&&!visit(cityPose(105.421,sideLane)))return false;
    if((u>103.463&&!visit(cityPose(103.433,spring.s)))||!visit(cityPose(93.544,spring.s)))return false;
    if(!visit(cityPose(93.373,spring.s+5.462)))return false;
    d1=rail.project(cityPose(74.65,spring.s+5.819));
  }else if(byStore){
    const v=p.s-store.s,x=u-parcelOffset(store,v);
    const inside=insideStore(x,v);
    const center=f=>{
      const [a,z]=entryPoint(f,0);
      return cityPose(a+parcelOffset(store,z),store.s+z);
    };
    if(inside){
      if(hallPosition(x,v)[0]>-4.697&&!visit(center(-4.796)))return false;
      if(!visit(center(-7.393)))return false;
    }
    if(!visit(cityPose(9.35,vertices.at(-1).s)))return false;
    d1=rail.project(vertices.at(-1))+5.106;
  }else if(u>=10.5&&u<24.96&&Math.abs(p.s-inn.s)<inn.w){
    const entry=q=>cityPose(inn.x+parcelOffset(inn,q),inn.s+q);
    if(p.s>inn.s+inn.z+.671&&!visit(entry(inn.z+.621)))return false;
    if(p.s>inn.s+inn.z-1.567&&!visit(entry(inn.z-1.724)))return false;
    // Clear the last low steel rail before turning left on the pavement.
    const gap=-16.994;
    if(u>12.41&&p.s>inn.s+gap&&!visit(cityPose(13.028+parcelOffset(inn,gap),inn.s+gap)))return false;
    if(!visit(cityPose(9.355,inn.s+gap)))return false;
    d1=rail.project(vertices.at(-1))+5.18;
  }else if(u< -10.52&&Math.abs(p.s-hostel.s)<5.31){
    if(u< -24&&!visit(cityPose(-23.993,hostel.s)))return false;
    if(!visit(cityPose(-9.356,hostel.s)))return false;
    d1=rail.project(vertices.at(-1))+5.18;
  }else if(spur&&sideD(spur,u)>10.39){
    const from=sideD(spur,u);
    for(let d=from;d>11.19;d-=14){
      if(!visit(cityPose(sideA(spur,d),sideS(spur,d))))return false;
    }
    if(!visit(cityPose(sideA(spur,9.32),spur.s)))return false;
    // Re-project on leaving the bend. The avenue guide may be across the road.
    d1=Math.min(routeStart,rail.project(vertices.at(-1))+5.17);
  }else if(u>10.457&&u<25.086&&atRed(p.s)){
    // The stage has two short flights, with no step down its central edge.
    const d=red.s-p.s;
    if(d<red.front+4*red.step+.319){
      const side=u-red.a-parcelOffset(red,-d);
      const a=red.a+(side>4?1:-1)*red.flight;
      const stair=z=>cityPose(a+parcelOffset(red,-z),red.s-z);
      if(d<red.front-.54&&!visit(stair(red.front-.54)))return false;
      if(!visit(stair(red.front+4*red.step+.722)))return false;
    }
    if(!visit(cityPose(9.35,vertices.at(-1).s)))return false;
    d1=Math.max(d1,rail.project(vertices.at(-1))+3.46);
  }else if(u>10.47&&u<50&&inLanding(p.s)){
    if(u>inlet.top-.24&&Math.abs(p.s-landing.s-landing.line)<inlet.half&&
        !visit(cityPose(inlet.top-.27,landing.s+landing.line)))return false;
    const z=p.s-landing.s;
    if(u>landing.top&&z>landing.half-.61&&z<cheek(u)&&
        !visit(cityPose(landing.top-.5,landing.s+landing.half-1.24)))return false;
    if(u>21.08&&!visit(cityPose(19.741,vertices.at(-1).s)))return false;
    if(!visit(cityPose(9.35,p.s)))return false;
    d1=Math.max(d1,rail.project(vertices.at(-1))+3.46);
  }else if(inLane){
    // The market is separated from the avenue by a solid block. Leave
    // through one of its real openings before joining the guide.
    if(cafe){
      if(p.s<griddle.s-.712&&!visit(cityPose(27.717,griddle.s-.132)))return false;
      if(!visit(cityPose(bazaar.center,griddle.s-.186)))return false;
    }
    const main=corridor(lateral(rail.view(d1)))===9.35;
    if(!main&&p.s-bijin<63){
      // Joining from the southern half, pick up the guide at the mouth,
      // before it swings across the water.
      d1=rail.project(cityPose(30.14,bijin));
    }
    const exit=main&&p.s-bijin>37?bazaar.hi+3.219:bijin+2.08;
    const n=Math.max(1,Math.ceil(Math.abs(exit-p.s)/14));
    for(let i=1;i<=n;i++)if(!visit(cityPose(bazaar.center,mix(p.s,exit,i/n))))return false;
    if(main&&!visit(cityPose(9.35,exit)))return false;
    d1=Math.max(d1,rail.project(vertices.at(-1))+3.73);
  }else if(p.s< -224&&!byBridge(p.s,6.53)&&!alongside&&lane!==corridor(lateral(rail.view(d1)))){
    const cross=crossings.find(b=>b.s>=p.s)||crossings.at(-1);
    const station=cross.s;
    const count=Math.ceil(Math.abs(station-p.s)/25);
    for(let i=1;i<=count;i++)if(!visit(cityPose(lane,mix(p.s,station,i/count))))return false;
    const end=rail.project(vertices.at(-1));
    d1=Math.min(routeStart,end+3.5);
  }
  if(p.deck)d1=Math.max(d1,rail.project(vertices.at(-1))+3.8);
  const aim=rail.view(d1);
  if(!visit(aim))return false;
  let length=0;
  const points=vertices.map((a,i)=>{
    if(i)length+=len(a,vertices[i-1]);
    return {x:a.x,s:a.s,past:p.past,deck:a.deck,d:length};
  });
  function at(d){
    if(d>=length)return rail.view(Math.min(routeEnd,d1+d-length));
    let i=1;
    while(i<points.length-1&&points[i].d<d)i++;
    const l=points[i-1],r=points[i];
    const a=between(l,r,clamp((d-l.d)/Math.max(1e-5,r.d-l.d)));
    if(l.deck&&onDeck(lateral(a),a.s,l.deck))a.deck=l.deck;
    return a;
  }
  return {
    d0,d1,length,points,travel:0,
    view(d){
      const a=at(d),b=at(d+1.9);
      const t=clamp(d/Math.max(.01,length));
      return {...a,y:(a.deck?deckHeight(a.s,a.deck):ground(a.s,a.x,p.past))+1.58,yaw:Math.atan2(b.x-a.x,b.s-a.s),
        pitch:mix(p.pitch,aim.pitch,t),fov:mix(p.fov,aim.fov,t)};
    }
  };
}
