import {rng} from '../dayou/mesh.js';
import {bijin,bend} from './plan.js';
import {bays,beds} from './quay-plan.js';
import {MAT,PAVE,tint} from './mesh.js';
import {riversideTree,spray} from './canopy.js';

function paintBay(wet,{x,u,angle},idx){
  const s=bijin+u,c=Math.cos(angle),t=Math.sin(angle);
  const at=(along,across,y=.912)=>{
    const z=s+along*c-across*t;
    return [x+bend(s)-bend(z)+along*t+across*c,y,z];
  };
  const stripe=(lo,hi,l,h,color)=>{
    wet.use(PAVE.mark).quad(at(lo,l),at(lo,h),at(hi,h),at(hi,l),color,h-l,hi-lo);
  };
  // Use the midpoint between two adjacent centres. Split the line only
  // at the clear lane to the footbridge, keeping the two end bays open.
  const boundary=(dir)=>{
    const next=bays[idx-dir];
    if(!next||Math.abs(next.u-u)>4)return 1.473*dir;
    return .5*((bend(bijin+next.u)-bend(s))*c-(next.u-u)*t);
  };
  const left=boundary(-1),right=boundary(1),tone=idx%4?0xd2c9ac:0xb7b6a2;
  stripe(-2.552,2.561,left-.046,left+.046,tone);
  if(idx===0||idx===7)stripe(-2.552,2.561,right-.046,right+.046,tone);
  stripe(-2.612,-2.531,left-.021,right+.021,tone);
  for(const offset of [left,right]){
    const sign=Math.sign(offset);
    stripe(2.457,2.544,Math.min(offset,offset-sign*.467),Math.max(offset,offset-sign*.467),tone);
  }
}

function treeWell(b,far,[a,u,r,h,height],i){
  const s=bijin+u,z=rng(86609+i*737),cap=0xafa790;
  b.use(MAT.grain).box(a,1.09,s,2*r-.16,.425,2*h-.159,0x716e61);
  b.use(MAT.coping).box(a,1.337,s,2*r,.124,2*h,cap);
  b.use(MAT.grain).box(a,1.404,s,2*r-.728,.052,2*h-.688,0x504129);
  // The stone caps double as seats. Small timber inserts face the clear
  // central walk. Each seed belongs to a tree, independent of the LOD.
  if(i&&!far){
    const side=a>16?-1:1;
    for(let j=-1;j<=1;j++){
      b.use(MAT.timber).box(a+side*(r-.172+j*.111),1.431,s,.098,.069,4.316,0x855b40);
    }
    for(const k of [-1,1])for(const off of [-2.37,2.37]){
      b.use(MAT.grain).box(a+k*(r-.166),1.398,s+off,.33,.008,.025,0x675e52);
    }
  }
  for(const v of i?[-1,1]:[0]){
    const centre=s+v*h*.475;
    riversideTree(b,rng(5813+i*417+v*317),a,centre,height*(1+.073*v),far,a>16?-1:1,1);
  }
  for(let j=0;j<(i?25:8);j++){
    const root=[a+z(-r+.51,r-.51),1.411,s+z(-h+.5,h-.5)];
    const color=tint([.582,.742,.489],z(.731,1.32)),radius=z(.418,.89);
    for(let k=0;k<3;k++)spray(b,root,3,j*2.39+k*2.02,radius,z(.361,.861),color,radius*.58,.04,far);
  }
  b.use();
}

export function quayCourt({b,wet,lo,hi,old,far,mark}){
  if(old||hi<=bijin-116||lo>=bijin-7)return;
  const inside=u=>bijin+u>=lo&&bijin+u<hi;
  bays.forEach((bay,i)=>{
    if(!inside(bay.u))return;
    paintBay(wet,bay,i);
    mark?.('bay',i+1);
  });
  beds.forEach((bed,i)=>{
    if(!inside(bed[1]))return;
    treeWell(b,far,bed,i);
    mark?.('treewell',i+1);
  });
  // A slotted drain separates the parking stones from the riverside lane.
  // It is recessed into the pavers, with no step at the two approaches.
  for(let j=0;j<22;j++){
    const s=bijin-12.2-j*2.28;
    if(s<lo||s>=hi)continue;
    b.use(MAT.metal).flat(23.721,.911,s,.213,2.262,0x484843);
    if(!far)for(let k=-12;k<=12;k++){
      b.use(MAT.metal).flat(23.721,.917,s+k*.09,.159,.046,0x272b29);
    }
  }
  mark?.('grate',lo);
  b.use();
}
