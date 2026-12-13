import {smooth, fit, clamp, mix} from './mesh.js';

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
export const routeStart=-41.2,routeEnd=213;
export const pathX=s=>bank(s)-apron(s)-1.9+2.87*smooth(117,124.8,s)*(1-smooth(124.8,129.9,s))+.4*smooth(126,142,s)*(1-smooth(170,180,s));
// Named compositions also serve as the stops in the route navigator.
export const shots=[
  {name:'桃源洞口',s:-41.2,x:-2.76,y:2.55,yaw:.069,pitch:.14,fov:62},
  {name:'问津亭',s:4,x:bank(4)-1.52,y:floor(4)+1.51,yaw:-.12,pitch:.09,fov:66},
  {name:'大酉洞天',s:54,x:pathX(54),y:2.55,yaw:.09,pitch:.105,fov:64},
  {name:'太古藏书',s:99,x:bank(99)-.42,y:1.98,yaw:-.041,pitch:.076,fov:54},
  {name:'桃花溪',s:125.4,x:-1.16,y:2.20,yaw:-.12,pitch:.031,fov:51.5},
  {name:'豁然开朗',s:184,x:pathX(184),y:2.53,yaw:.12,pitch:.072,fov:57},
  {name:'美池',s:213,x:pathX(213),y:2.38,yaw:.55,pitch:.116,fov:57},
  {name:'俯瞰美池',s:187,x:12.8,y:19.8,yaw:-.135,pitch:-.168,fov:69,overlook:true}
];
export function track(s) {
  const x=pathX(s), sight=pathX(s+9), center=axis(s+21);
  const towards=mix((sight-x)/9,(center-x)/21,.68);
  const yaw=fit([[-40,.26],[-27,.23],[-15,.17],[0,.08],[19,.04],[48,.17],[65,-.03],[87,.04],[97,-.08],[111,-.035],[117,.04],[125,-.103],[135,.14],[147,.29],[163,.16],[177,.09],[190,.12],[203,.42],[213,.58]],s);
  const pitch=fit([[-40,.115],[-18,.15],[-10,.084],[-6,.14],[4,.008],[26,.13],[48,.03],[71,.04],[85,.09],[102,.14],[118,.03],[128,.05],[140,-.025],[162,.045],[181,.14],[196,.03],[213,.105]],s);
  const low=smooth(92,99,s)*(1-smooth(99,106,s)),deck=smooth(116,125,s)*(1-smooth(126,134,s));
  return {x:x+1.31*low,s,y:floor(s)+1.5-low*.49-deck*.31,yaw:mix(yaw,Math.atan(towards),.24*(1-deck)),pitch,fov:61-5*low-8*deck};
}
export function confine(x,s) {
  s=clamp(s,routeStart,routeEnd);
  if(s<=-39.35)return [clamp(x,bank(s)-3.55,0),s];
  const w=bridge(s)?2.73:3.55;
  return [clamp(x,bank(s)-w-apron(s),bank(s)-.31),s];
}
