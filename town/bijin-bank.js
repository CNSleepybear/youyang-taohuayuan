// Local river geometry inferred from the winter view. The bow of the wall
// and the planting are estimates. The sidewalk, shop line and public route
// retain the same coordinates as the straight segment to either side.
import {add,rng,mix,TAU} from '../dayou/mesh.js';
import {bijin,waterY} from './plan.js';
import {MAT,PAVE,tint,line} from './mesh.js';
import {spray,riversideTree} from './canopy.js';
import {coping,utility} from './revetment.js';
import {bankX,bankSections,shore} from './bank-plan.js';

// A small overlap tucks the water beneath the masonry. UV carries both
// local wall positions at each end, so the contact band and the reflection
// fade follow the identical chords on either side of the channel.
export function gardenWater(wet,l,h){
  const vertex=(s,x,west,east)=>wet.v([x,waterY,s],west,east,0x8d9690);
  wet.use(PAVE.river,1);
  bankSections(l,h,1,(s,e,a,z)=>{
    const w=bankX(s,-1),t=bankX(e,-1);
    wet.rect(vertex(s,w-.1,w,a),vertex(s,a+.1,w,a),
      vertex(e,z+.1,t,z),vertex(e,t-.1,t,z));
  });
}

export function gardenEdge(b,l,h,far,dir){
  const edge=shore(dir),paver=edge+dir*.012;
  bankSections(l,h,dir,(s,e,a,z)=>{
    const floor=waterY-.17,top=floor+4.41;
    const [x,u,y,v]=dir>0?[z,e,a,s]:[a,s,z,e];
    b.use(MAT.rail).quad([x,floor,u],[y,floor,v],[y,top,v],[x,top,u],
      0xb3a892,Math.hypot(z-a,e-s)*.306,1.21);
    utility(b,a,dir,s,e,far,z);
    coping(b,[a+dir*.21,.9,s],[z+dir*.21,.9,e],far);
    b.use(MAT.grain).quad([y,.902,v],[paver,.902,v],
      [paver,.902,u],[x,.902,u],0x69573e,Math.abs(edge-.5*(a+z))*.68,.73*(e-s));
  });
  if(Math.abs(edge-bankX((l+h)*.5,dir))>.30){
    const x=edge+dir*.174;
    b.use(MAT.coping).beam([x,1.023,l],[x,1.023,h],.228,.254,0xb8ac94,undefined,.021);
  }
  b.use();
}
// A light crown of real tapered twigs remains visible behind the wall
// when the summer sprays are absent. The branching seed is independent
// of the near/far mesh cut and of the wet-surface material.
function sapling(b,x,s,h,far,id){
  const r=rng(18378+id),foot=[x,.883,s],kink=add(foot,[-.061,h*.219,-.057]);
  const heart=add(foot,[-.127,h*.395,.084]);
  const limb=(a,z,w,d)=>b.use(MAT.bark).pole(a,z,w,d,0x584e3d,far?4:6);
  limb(foot,kink,.106,.085);
  limb(kink,heart,.085,.068);
  for(let n=0;n<3;n++){
    const angle=TAU*n/3+.25;
    const t=add(foot,[.775*Math.cos(angle),.041,.89*Math.sin(angle)]);
    const anchor=add(kink,[0,.18,0]);
    line(b.use(MAT.metal),t,anchor,.034,0x466e6e,6);
    if(!far)line(b,add(t,[0,.086,0]),add(t,[0,-.023,0]),.049,0x626658,6);
  }
  limb(add(kink,[0,.08,0]),add(kink,[0,.225,0]),.117,.11);
  for(let n=0;n<8;n++){
    const start=n<6?heart:kink;
    const t=2.39996*n+r(-.241,.241),reach=r(1.36,2.77);
    const goal=add(foot,[Math.cos(t)*reach,h*r(.667,1.051),Math.sin(t)*reach]);
    const crook=rng(719*id+n);
    const elbow=add(start,[(goal[0]-start[0])*.278,r(.273,.54)*(goal[1]-start[1]),(goal[2]-start[2])*.37]);
    limb(start,elbow,.048,.031);
    const knot=elbow.map((v,i)=>mix(v,goal[i],.536)+crook(-.257,.236));
    limb(elbow,knot,.032,.024);
    limb(knot,goal,.024,.008);
    for(let m=0;m<5;m++){
      const a=t+m*2.299,rise=r(.76,1.44),step=r(.39,1.29);
      const t0=.128+.175*m;
      const root=elbow.map((v,i)=>t0<.536?mix(v,knot[i],t0/.536):mix(knot[i],goal[i],(t0-.536)/.464));
      const tip=add(root,[Math.cos(a)*step,rise,Math.sin(a)*step]);
      if(!far||m%2===0)limb(root,tip,.019,.005);
      if(!far)for(let j=0;j<3;j++){
        const u=tip.map((v,i)=>mix(root[i],v,.231+.269*j));
        const v=add(u,[crook(.21,.682)*Math.cos(a+2.1*j),crook(.236,.793),crook(.276,.713)*Math.sin(a+2.1*j)]);
        limb(u,v,.009,.002);
      }
      if(!far||m%2===0)spray(b,tip,2,a,1.541,1.21,[.727,.869,.721],.76,.19,far,true);
    }
  }
}

function bush(b,r,x,s,h,far){
  const n=far?8:16;
  for(let i=0;i<n;i++){
    const a=i*2.39996;
    const root=[x+.261*Math.cos(a),.883,s+.444*Math.sin(a)];
    const tip=add(root,[.314*Math.cos(a),r(.211,.572)*h,.398*Math.sin(a)]);
    if(!far)b.use(MAT.timber).pole(root,tip,.03,.012,0x544530,4);
    const color=tint([.568,.779,.601],r(.71,1.31));
    spray(b,tip,2,a,r(.926,1.64),h*r(.381,.736),color,r(.176,.617),r(-.182,.24),far);
    if(!far)spray(b,tip,2,a+1.57,1.289,h*.636,color,-.29,.119);
  }
}

// A second stem of fine shoots, visible through the leaves in summer
// and against the shopfronts in winter. All forks meet a parent twig.
function thicket(b,x,z,height,seed,far){
  const r=rng(seed),root=[x,1.361,z],base=add(root,[.013,.437,-.042]);
  const twig=(p,q,a,d)=>b.use(MAT.bark).pole(p,q,a,d,0x635443,far?3:4);
  twig(root,base,.051,.047);
  for(let i=0;i<8;i++){
    const az=i*2.39996;
    const end=add(root,[1.04*Math.cos(az),height*r(.724,1.073),1.383*Math.sin(az)]);
    const mid=base.map((v,k)=>mix(v,end[k],.594));
    mid[0]+=r(-.23,.29);
    twig(base,mid,.031,.021);
    twig(mid,end,.021,.008);
    for(let j=0;j<(far?2:5);j++){
      const t=(j+.64)/5,angle=az+2.23*j;
      const origin=mid.map((v,k)=>mix(v,end[k],t));
      const tip=add(origin,[.53*Math.cos(angle),r(.428,.977),.624*Math.sin(angle)]);
      twig(origin,tip,.014,.004);
      if(!far)for(let n=1;n<=2;n++){
        const p=tip.map((v,k)=>mix(origin[k],v,n*.317));
        twig(p,add(p,[r(-.28,.26),r(.29,.64),r(-.318,.291)]),.007,.002);
      }
      if(j<3)spray(b,tip,2,angle,1.473,1.12,[.733,.923,.642],.54,.14,far,true);
    }
  }
}

function groundCover(b,r,s,dir){
  // Bare soil, small stones, ferns and tufts beneath the woody canopy.
  // Limit widths at both tapered ends so stems don't float over the water.
  const edge=bankX(s,dir)+dir*.545,limit=shore(dir)-dir*.26;
  if((limit-edge)*dir<.12)return;
  const a=r(edge,limit),width=Math.min(.54,.103+.37*Math.abs(limit-edge));
  const col=tint([.568,.693,.397],r(.68,1.226));
  const h=r(.21,.639);
  for(let i=0;i<4;i++){
    const angle=r(0,TAU);
    const p=[a+.093*Math.cos(angle),.886,s+.144*Math.sin(angle)];
    spray(b,p,i%2?2:3,angle,width*1.639,h*r(.74,1.386),col,r(.12,width),.043);
  }
  if(r()<.36){
    const scale=r(.039,.121);
    b.use(MAT.grain).turn(a,s,[[.887,scale*1.62],[.917,scale*1.52],[.91+scale*.64,scale],[.927+scale*.66,0]],
      tint(0x584738,r(.764,1.321)),6);
  }
}

export function bankPlants({b,lo,hi,far,old}){
  if(old||lo>=bijin-20||hi<=bijin-150)return;
  const inside=s=>s>=lo&&s<hi;
  for(const [i,u] of [-130.51,-125.61,-121.68,-116.77,-112.33,-108.05].entries()){
    const s=bijin+u;
    if(!inside(s))continue;
    const x=mix(bankX(s),shore(1),[.466,.638,.247,.338,.545,.553][i]);
    sapling(b,x,s,[7.38,8.83,7.53,8.637,7.344,6.019][i],far,474+i);
  }
  // Mature trees in the west bed. Two lower limbs hang over the water,
  // the higher crowns shade the running track and the bench behind.
  for(const [i,[u,h,spread]] of [[-81.2,5.27],[-73.91,7.815],[-65.41,9.37],
    [-58.93,8.24,.574],[-49.86,10.017,.571],[-40.37,8.68],[-34.01,6.63]].entries()){
    const s=bijin+u;
    if(!inside(s))continue;
    const x=mix(bankX(s,-1),shore(-1),.436+.139*Math.sin(i*2.76));
    riversideTree(b,rng(327902+i*71),x,s,h,far,1,spread?2:1,spread);
  }
  for(const [dir,start,count] of [[1,-142,24],[-1,-100,41]]){
    for(let j=0;j<count;j++){
      const s=bijin+start+j*1.723;
      if(!inside(s))continue;
      const r=rng(3817+64*j+dir*113);
      const edge=bankX(s,dir),width=Math.abs(shore(dir)-edge);
      if(width<1.43)continue;
      const high=dir>0?r(1.534,2.253):r(.723,1.29);
      const outer=r(Math.min(1.257,width-.56),Math.min(width-.54,1.619));
      bush(b,r,edge+dir*outer,s,high,far);
      if(width>3.27)bush(b,r,shore(dir)-dir*r(.72,1.27),s,r(.923,1.664),far);
    }
    if(!far)for(let i=0;i<count*12;i++){
      const s=bijin+start+i*.144;
      if(inside(s))groundCover(b,rng(7949+i*71+dir*137),s,dir);
    }
  }
  b.use();
}

export function hedge(b,far,{a,s,length,height,tree},r){
  b.use(MAT.grain).box(a,1.126,s,.997,.455,length,0x867967);
  b.use(MAT.coping).box(a,1.327,s,1.081,.126,length+.081,0xb1a998);
  b.use(MAT.grain).box(a,1.395,s,.894,.044,length-.097,0x493e2b);
  if(tree)sapling(b,a,s+.26,tree,far,Math.round(-s*12));
  if(Math.abs(s-bijin+108)<.02)riversideTree(b,rng(1215932),a,s+1.591,7.986,far,-1,1);
  if(s<bijin-50)for(const dir of [-1,1]){
    if(dir>0&&s<bijin-104)continue;
    thicket(b,a,s+dir*length*.317,3.323+.67*Math.sin(s*1.33+dir),Math.round(-s*117)+dir,far);
  }
  for(let i=0;i<5;i++){
    const z=s+length*(i-2)*.186;
    bush(b,r,a+r(-.144,.163),z,r(.693,1.017)*height,far);
  }
  b.use();
}
