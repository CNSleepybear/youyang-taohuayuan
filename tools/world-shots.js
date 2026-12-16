// Match the lens, camera and clock in each pass. "lines" is a second
// rendering of the same district meshes with a hidden-line depth prepass.
import {bijin,worldX} from '../town/plan.js';
import {mix,smooth} from '../dayou/mesh.js';
import {cuts} from './ormes-shots.js';

export function worldClips(tall){
  const {city,process:more}=cuts(tall);
  const view=(s,u,v,h,a,b,y,fov,weather='day',roll=0)=>{
    const x=worldX(u,s+v),dx=worldX(a,s+b)-x,dz=b-v;
    return {x,s:s+v,y:h,town:true,weather,roll,fov,
      yaw:Math.atan2(dx,dz),pitch:Math.atan2(y-h,Math.hypot(dx,dz))};
  };
  const take=(id,len,at)=>({id,len,at});
  const push=f=>.25*f+.75*(1-(1-f)**3);
  const bridge=f=>{
    const k=.45*f+.55*smooth(0,1,f);
    return view(bijin,50.4-9*k,-62+22*k,5.8-2*k,40,0,5.3,tall?39:32);
  };
  const entrance=f=>{
    const k=push(f);
    return view(-173,-3.2-5.35*k,-33+17*k,1.04+2.65*k,-8.54,0,7.3,tall?53:54,'blue',-.095*(1-k));
  };
  const roof=city.find(c=>c.id==='roof');
  return [
    ...more.filter(c=>!tall&&['light','lamp','feet','hero','red'].includes(c.id)),
    take('arrival',2,entrance),
    take('dive',2,f=>{
      const k=push(f);
      return view(bijin,27+17*k,-109+54*k,50-34*k,43,6,2,tall?53:48,'day',.12*(1-k));
    }),
    ...['memory','mesh','built','winter','neon'].map(id=>take(id,4,f=>({...bridge(f),
      past:id==='memory',lines:id==='mesh',weather:id==='neon'?'blue':'day',
      riverLens:id==='winter',frost:id==='winter'}))),
    take('rafters',3,f=>({...roof.at(f),lines:true})),
    take('current',2,f=>{
      const k=.65*f+.35*f**2;
      return view(bijin,47.15,-34+41*k,-2.62+.22*Math.sin(f*Math.PI),47.25,25,.4,tall?69:64,'day',.072*Math.sin(f*Math.PI));
    }),
    take('rush',2,f=>({...city.find(c=>c.id==='peach').at(push(f)),roll:.04*(1-f)})),
    take('flight',6,f=>{
      // Pull away from the lit sign, clear the eaves and rise up the river.
      const k=.57*f+.43*(1-(1-f)**3);
      return view(bijin,47-2*k,-18-39*k,-.62+14.15*k*k,42,1.8+6*k,6.35-2*k,
        (tall?64:56)-15*k,'blue',.05*(1-k)-.042*Math.sin(f*Math.PI));
    })
  ];
}
