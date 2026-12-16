import {smooth, fit, clamp, mix} from './mesh.js';
import {townStep,bend,pavement} from '../town/plan.js';

// The official length of the through-cave is 180 m. The intermediate sections
// are estimated from the supplied photographs. Station, stream axis, half width,
// left and right spring lines relative to the axis, crown height, crown offset.
const sections=[
  [-85,-1,7,34,37,36,0],[-42,-1,12,25,25,31,0],[-29,1,10,19,20,32,0],
  [-16,2,5.1,16,17,31,0],[-7,1,2.8,16,15,30,-1],
  [0,0,2.2,15.4,14.7,30,-1],[10,-1.4,1.8,11,14.2,26,1],
  [29,-1.6,2.6,10.8,12,22,2],[47,1,2,9.1,10,20,0],
  [62,2.8,1.7,8.8,7.6,17,-1],[78,1,2,11,10,18,1],
  [93,-1.4,2.35,12,11,22,1],[104,-1.6,2,13.4,11,23,3],
  [116,-.7,1.65,12,9,21,2],[126,-.45,1.92,8.6,10,20,.1],
  [132,-.82,2.23,6.5,11.3,19,-.4],[140,-.23,2.5,6.1,11.4,18,2],
  [152,1.23,1.93,6.1,9.4,18,2],[163,2.1,1.8,6.7,10.8,19,1.6],
  [173,3.1,1.7,6.9,9.4,16,1.5],[180,4.25,2,8.3,10.4,17,1],
  [190,6.4,2.5,15,21,24,0],[198,6.8,4.7,23,25,34,0],
  [208,6,11,34,36,40,0],[224,3,18,51,54,50,0],[242,2,23,62,59,50,0],
  [253,0,19,60,60,50,0],[269,5,3,68,60,50,0],[310,4,5,65,65,50,0]
];
export const axis=s=>fit(sections,s,1);
export const width=s=>fit(sections,s,2);
export const apron=s=>1.66*smooth(120,124,s)*(1-smooth(126,128,s));
export const bank=(s,side=-1)=>axis(s)+side*width(s)+(side<0?apron(s):0);
export const wall=(s,side)=>axis(s)+side*fit(sections,s,side<0?3:4);
export const ceiling=s=>fit(sections,s,5);
export const apex=s=>axis(s)+fit(sections,s,6);
export const steps=s=>1.21*(.5*clamp((s+18)/3.5)+.5*clamp((s+11)/3.5))*(1-smooth(-3,19,s));
export const floor=s=>steps(s)+.87+.12*smooth(-24,-6,s)+.10*smooth(-2,8,s)+.06*Math.sin(s*.09)-.22*smooth(165,199,s);
export const bridge=(s,side=-1)=>side<0 ? s>=128&&s<=176 : s>=32&&s<=124;
export const routeStart=-138,routeEnd=213;
export const gateX=-10,gateS=-94,plazaLevel=.9;
export const ground=(s,x,past=false)=>s< -138&&x!=null?pavement(x-bend(s),s,past):mix(floor(s),plazaLevel,1-smooth(-91,-88,s)+smooth(-46,-44,s)*smooth(-38,-40,s));
export const pathX=s=>bank(s)-apron(s)-1.9+2.87*smooth(117,124.8,s)*(1-smooth(124.8,129.9,s))+.4*smooth(126,142,s)*(1-smooth(170,180,s));
// Named compositions also serve as the stops in the route navigator.
export const shots=[
  {...track(routeStart),name:'桃花源广场'},
  {...track(-79),name:'桃林溪岸',yaw:-.042},
  {...track(-41.2),name:'桃源洞口'},
  {name:'问津亭',s:4,x:bank(4)-1.52,y:floor(4)+1.51,yaw:-.12,pitch:.09,fov:66},
  {...track(72.9),name:'大酉洞天'},
  {name:'太古藏书',s:99,x:bank(99)-.42,y:1.98,yaw:-.041,pitch:.076,fov:54},
  {name:'桃花溪',s:125.4,x:-1.16,y:2.20,yaw:-.12,pitch:.031,fov:51.5},
  {name:'豁然开朗',s:184,x:pathX(184),y:2.53,yaw:.12,pitch:.072,fov:57},
  {name:'美池',s:213,x:pathX(213),y:2.38,yaw:.55,pitch:.116,fov:57},
  {name:'俯瞰美池',s:187,x:12.8,y:19.8,yaw:-.135,pitch:-.168,fov:69,overlook:true}
];
export function track(s) {
  if(s< -41.2){
    const x=mix(gateX,pathX(s),smooth(-92,-84,s));
    return {x,s,y:ground(s)+1.56-.06*smooth(-47,-41.2,s),yaw:fit([[-138,0],[-101,0],[-92,.015],[-76,.12],[-57,.18],[-41.2,.3338]],s),
      pitch:fit([[-138,.058],[-112,.12],[-99,.16],[-92,.065],[-81,.04],[-59,.058],[-41.2,.115]],s),fov:62-smooth(-47,-41.2,s)};
  }
  const x=pathX(s), sight=pathX(s+9), center=axis(s+21);
  const towards=mix((sight-x)/9,(center-x)/21,.68);
  const yaw=fit([[-40,.26],[-27,.23],[-15,.17],[0,.08],[19,.04],[48,.17],[65,-.03],[87,.04],[97,-.08],[111,-.035],[117,.04],[125,-.103],[135,.14],[147,.29],[163,.16],[177,.09],[190,.12],[203,.42],[213,.58]],s);
  const pitch=fit([[-40,.115],[-18,.15],[-10,.084],[-6,.14],[4,.008],[26,.13],[48,.03],[71,.04],[85,.09],[102,.14],[118,.03],[128,.05],[140,-.025],[162,.045],[181,.14],[196,.03],[213,.105]],s);
  const low=smooth(92,99,s)*(1-smooth(99,106,s)),deck=smooth(116,125,s)*(1-smooth(126,134,s));
  return {x:x+1.31*low,s,y:ground(s)+1.5-low*.49-deck*.31,yaw:mix(yaw,Math.atan(towards),.24*(1-deck)),pitch,fov:61-5*low-8*deck};
}
// Walkable cross-sections. The square opens out behind the gate and the
// forecourt is a real stopping place, not a scripted sideways camera move.
export function limits(s) {
  if(s< -97)return [gateX-16,gateX+16];
  if(s< -90)return [gateX-2.8,gateX+2.8];
  if(s>=-44.9&&s<=-39.56)return [bank(s)-3.46,5];
  const w=3.46-1.08*smooth(125,128,s)*smooth(179,176,s);
  return [bank(s)-w-apron(s),bank(s)-.42];
}
export const lampRows=Array.from({length:5},(_,i)=>-102-i*9.5);
function avoidPosts(x,s){
  if(s> -101||Math.abs(Math.abs(x-gateX)-10.71)>.49)return [x,s];
  const px=gateX+Math.sign(x-gateX)*10.71;
  for(const z of lampRows){
    const d=Math.hypot(x-px,s-z);
    if(d>0&&d<.48)return [px+(x-px)*.48/d,z+(s-z)*.48/d];
  }
  return [x,s];
}
export function moveOnPath(x,s,dx,ds,old=false) {
  // Resolve small segments against the tangent of each bank. A sharp
  // narrowing stops forward movement instead of teleporting across a ledge.
  const count=Math.max(1,Math.ceil(Math.hypot(dx,ds)/.045));
  dx/=count;ds/=count;
  for(let i=0;i<count;i++){
    if(s<routeStart||s+ds<routeStart){
      [x,s]=avoidPosts(...townStep(x,s,dx,ds,old));
      continue;
    }
    const [a,b]=limits(s);
    let next=clamp(s+ds,routeStart,routeEnd),[lo,hi]=limits(next);
    if(x+dx<lo||x+dx>hi){
      const left=x+dx<lo,edge=left?lo:hi,old=left?a:b;
      if(Math.abs(edge-old)>.15){
        if(x<lo||x>hi){next=s;lo=a;hi=b}
      }else if(next!==s){
        const slope=(edge-old)/(next-s);
        const projected=(ds+slope*(x+dx-old))/(1+slope*slope);
        next=clamp(s+projected,Math.min(s,next),Math.max(s,next));
        [lo,hi]=limits(next);
      }
    }
    [x,s]=avoidPosts(clamp(x+dx,lo,hi),next);
  }
  return [x,s];
}
