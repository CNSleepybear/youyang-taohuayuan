import {bijin,river} from './plan.js';
import {MAT,line} from './mesh.js';
import {insert} from './kit.js';
import {sign} from './signs.js';
import {bridgeLights} from './night.js';
import {galleryEaves} from './bijin-bridge.js';
import {bridgePillars,bridgeSide} from './bijin-plan.js';
export {oldGate} from './gate.js';

// A simplified far silhouette has the same setbacks as the Blender model.
function proxy(b){
  const x=river,s=bijin;
  for(const k of [-1,1]){
    const z=s+k*bridgeSide;
    for(const a of bridgePillars){
      b.use(MAT.grain).post(x+a,z,.9,.48,.387,0xa9a194,.279,7);
      b.use(36).post(x+a,z,1.22,5.33,.261,0x813e2c,.236,8);
    }
    b.box(x,6.104,z,23.06,.49,.41,0x813e2c);
    sign(b,'碧津桥',[x,5.33,z+k*.265],3.55,.877,-k,true,.38);
  }
  b.use(MAT.grain).box(x,6.691,s,23.68,.478,13.719,0x9b907e);
  for(const [w,d,y,h] of [[11.382,6.564,6.99,3.473],[9.836,5.533,10.874,3.231]]){
    b.use().box(x,y+h*.5,s,w*2-2.974,h,d*2-3.07,0x483832);
    b.box(x,y-.135,s,w*2+.287,.44,d*2+.36,0x968673);
    for(const k of [-1,1]){
      const z=s+k*d;
      b.use(MAT.glass,.061).page(x,y+1.03,z-k*1.441,w*2-3.11,1.537,0x4d514d,-k);
      b.use(MAT.grain).box(x,y+.27,z,w*2+.19,.478,.32,0xa29c8a);
      b.box(x+k*w,y+.27,s,.32,.478,d*2+.22,0xa29c8a);
      b.box(x,y+.975,z,w*2+.174,.16,.139,0xa28b73);
      b.box(x+k*w,y+.975,s,.181,.139,d*2,0xa28b73);
      b.use(36).box(x,y+h-.285,z-k*.59,w*2,.54,.363,0x582c1e);
      for(let j=-3.5;j<=3.5;j++)b.box(x+(w-.5)*j/3.5,y+h*.5,z-k*.59,.197,h,.192,0x813f31);
    }
  }
  b.use(MAT.grain).box(x,14.049,s,20,.319,11.2,0x664739);
  for(const k of [-1,1]){
    const a=[x-11,14.56,s+k*6.48],b0=[x+11,14.56,s+k*6.48];
    const l=[x-5.79,15.66,s],r=[x+5.79,15.66,s];
    b.use(MAT.roof).quad(a,b0,r,l,0x51514b,6,2);
    const end=[x+11*k,14.56,s];
    b.quad([end[0],14.56,s-6.48],[end[0],14.56,s+6.48],k===1?r:l,k===1?r:l,0x545852,3,1);
    line(b,a,b0,.17,0x50514d,5);
  }
}
export function bridgeHouse({b,far,old,mark}){
  if(old)return;
  b.rigid(bijin,7);
  galleryEaves(b,far);
  mark?.('gallery','eaves');
  if(far||!b.kit?.has('bridgebase'))proxy(b);
  else{
    for(const key of ['bridgebase','bridge0','bridge1','bridgecap']){
      insert(b,key,[river,.9,bijin],-1,1,false,1,-Math.PI*.5);
      mark?.('gallery',key);
    }
    bridgeLights(b);
    mark?.('gallery','lights');
    for(const dir of [-1,1]){
      insert(b,'bridgename',[river,5.779,bijin+dir*6.49],-1,1,false,1,dir*Math.PI*.5);
    }
    mark?.('gallery','name');
  }
  b.rigid();
}

