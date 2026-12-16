// Original camera tracks for the two Youyang films. The reference stills
// provide world poses only. All intermediate frames are real 3D renders.
import views from './street-views.js';
import {shots} from './bijin-cuts.js';
import {worldX,bijin,tea,cityPose} from '../town/plan.js';
import {landing as t,stoneX,stoneZ} from '../town/landing.js';
import {mix,clamp,smooth} from '../dayou/mesh.js';
import {track} from '../dayou/route.js';

export const fps=30;
const curve=f=>f*(.64+.36*f*(3-2*f));
export function cuts(portrait){
  const shape=(a,b)=>portrait?b:a;
  const C=(id,len,fn)=>({id,len,at:f=>fn(curve(f))});
  // Camera, target and field of view. Both lateral positions are relative
  // to the local road, so a bend does not silently move the point of aim.
  const crane=(id,len,s,a,b,weather='day',extra={})=>C(id,len,f=>{
    const [u,v,y,A,B,h,fov]=a.map((n,i)=>mix(n,b[i],f));
    const x=worldX(u,s+v),dx=worldX(A,s+B)-x,dz=B-v;
    return {x,y,s:s+v,yaw:Math.atan2(dx,dz),pitch:Math.atan2(h-y,Math.hypot(dx,dz)),fov,weather,town:true,...extra};
  });
  function dolly(id,len,where,forward,side,up,yaw,pitch,zoom,extra={}){
    const [zone,name]=where.split('.'),p=views[zone][name];
    if(!p)throw Error(where);
    return C(id,len,f=>{
      const u=f-.5,s=Math.sin(p.yaw),c=Math.cos(p.yaw);
      return {...p,album:false,x:p.x+(forward*s+side*c)*u,s:p.s+(forward*c-side*s)*u,
        y:p.y+up*u,pitch:p.pitch+pitch*u,yaw:p.yaw+yaw*u,fov:p.fov+zoom*u,...extra};
    });
  }
  const bridge=shots(portrait),reuse=(id,len,i)=>C(id,len,f=>bridge[i].aim(f));
  const city=[
    crane('bend',4,bijin,[35,-102,28,42,-1,1,shape(45,50)],[43,-68,12,42,-2,5,shape(39,46)]),
    dolly('bus',4,'road.approach',4.6,-.92,-.2,-.124,.042,-5,{fov:shape(54,59)}),
    crane('square',2,-2885,[17.5,-4.32,4.3,17.31,-15.4,1.81,51],[19.4,-6,3.13,16.6,-15,2,46]),
    crane('school',2,-2805.58,[8.26,-17.29,19.8,0,.1,6.12,46],[4.17,-14.47,17.6,-1.26,0,6.1,42]),
    crane('tea',4,tea.s,[-57.81,-1.31,2.24,-64.8,0,3.07,shape(55,62)],[-62.49,-.06,2.36,-67,.13,2.33,shape(61,64)]),
    dolly('cups',2,'tea.cups',.12,.18,-.047,-.131,.036,-1),
    dolly('lane',2,'morning.conversation',3.12,.14,.18,.026,.087,-4),
    dolly('chef',2,'kitchen.chef',.67,.66,-.18,-.19,.083,-4),
    crane('fly',2,-1746,[5,.25,9.13,.21,51,6,52],[2,1.17,11.01,.04,54,7.4,48]),
    reuse('before',2,0),reuse('today',2,1),
    crane('arcade',2,bijin,[30.213,-.34,3.88,58,.44,4.13,62],[39.7,-.21,4.32,55,2.71,4.57,64]),reuse('houses',2,7),
    crane('spring',3,-1362,[97.04,-.068,2.29,107.61,0,1.87,shape(32,44)],[102.32,-.01,2.47,107.65,0,1.93,shape(29,46)]),
    crane('stone',3,t.s,[43,-6.35,-1.22,17.21,.16,1.54,shape(47,54)],[36.91,-5.79,-.35,17.24,.2,1.64,shape(49,56)]),
    crane('roof',3,t.s,[20.86,-4.84,2.42,16.49,0,3.56,50],[22.35,1.16,4.31,16.49,0,4.28,51]),
    crane('snow',3,bijin,[48,-73,4.61,40,0,3.46,38],[46,-64,3.26,41,0,5.93,37],'day',{riverLens:true,frost:true}),
    dolly('shop',2,'blue.street',1.46,-3,.5,.073,.081,-1),
    crane('rain',2,bijin,[44.1,-33,.92,42,-3.16,5.74,54],[42.37,-25,.61,41,-3.5,6.87,53],'rain'),
    crane('gate',4,-173,[-3.41,-26.2,2.14,-8.5,0,6.49,shape(51,57)],[-8.51,-17.45,4.45,-8.53,0,8.53,shape(60,64)],'blue'),
    C('mouth',4,f=>({x:-3.74+2.3*f,s:-44+10*f,y:2.27+.58*f,yaw:.094-.043*f,pitch:.154+.051*f,fov:shape(56,60)-4*f})),
    C('cave',3,f=>({...track(48+12*f),yaw:.11-.12*f,pitch:.104-.048*f,fov:58-5*f})),
    C('peach',5,f=>({x:10+6*f,s:182+9*f,y:8.1+11*f,yaw:-.08-.13*f,pitch:-.051-.118*f,fov:60+4*f}))
  ];
  const process=[
    crane('inlet',3,t.s,[32.71,-6.81,-1.94,29.76,-5.92,-2.41,49],[31.66,-6.02,-1.91,29.78,-5.92,-2.38,52]),
    crane('reverse',3,t.s,[34,-6.02,-.21,17,0,1,55],[45,-6.21,2.87,20,-1,1.21,43]),
    C('feet',4,f=>{
      const a=26.48+8.03*f,k=clamp((a-stoneX(0))/t.spacing,0,6),i=Math.floor(k);
      const s=mix(t.s+t.line,mix(stoneZ(i),stoneZ(i+1),k-i),smooth(29.1,31,a));
      const p=cityPose(a,s);
      return {...p,town:true,yaw:1.57-.04*Math.sin(5*f),pitch:-.605-.18*Math.sin(f*Math.PI)+.455*smooth(.55,1,f),
        fov:59,y:p.y+.021*Math.sin(f*50)};
    }),
    crane('under',2,bijin,[47,-24.3,-.82,42,-1,4.98,65],[47.3,-9.6,-1.37,47,7,-.63,69]),
    dolly('red',2,'kitchen.rainy',1.1,.19,.33,-.062,.048,-2),
    crane('lamp',3,-173,[-1.51,-19.72,2.17,-8.55,-2.4,5.02,59],[-6.95,-16.87,9.27,-8.51,-1.11,11.18,53],'blue'),
    C('light',3,f=>({x:-1.39+.58*f,s:123.8+2.84*f,y:2.15+.15*f,yaw:-.041+.089*f,pitch:.066-.039*f,fov:59-7*f})),
    crane('hero',4,bijin,[40,-25.9,-.12,42,-.69,6.36,66],[42,-43.77,3.72,42,-.64,6.63,53],'blue')
  ];
  return {city,process};
}
