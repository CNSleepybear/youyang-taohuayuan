import {TAU,rng} from '../dayou/mesh.js';
import {MAT,PAVE,line,tint,leaves} from './mesh.js';
import {shadeTree,seat} from './props.js';
import {gardenS,games,tableU,stations,shadySeats,gardenBeds} from './garden-plan.js';
import {bend} from './plan.js';
import {insert} from './kit.js';
import {boardUV,tokenUV} from './board-art.js';

const stone=0x989890;
const layout=[
  ['车',0,0],['马',2,2],['相',2,0],['仕',3,0],['帅',4,0],['仕',5,0],['相',6,0],
  ['马',6,2],['车',8,1],['炮',1,2],['炮',4,2],['兵',0,3],['兵',2,4],['兵',4,3],['兵',6,3],['兵',8,3],
  ['車',0,8],['馬',2,7],['象',2,9],['士',3,9],['将',4,9],['士',5,9],['象',6,9],
  ['馬',7,9],['車',8,9],['砲',1,7],['砲',7,7],['卒',0,6],['卒',2,6],['卒',4,6],['卒',6,5],['卒',8,6]
];
function token(b,x,z,letter,rng){
  const mat=tokenUV(letter),angle=rng(-.19,.19);
  const y=1.678,n=16;
  b.use(MAT.timber).turn(x,z,[[1.653,.029],[1.657,.033],[1.674,.033],[y,.03]],0xb67a47,n);
  b.use(MAT.local,.091);
  const i=b.v([x,y,z],mat[0]+mat[2]*.5,mat[1]+mat[3]*.5);
  for(let j=0;j<=n;j++){
    const t=TAU*j/n;
    const u=.5+.491*Math.cos(t-angle),v=.5+.491*Math.sin(t-angle);
    const p=b.v([x+.0302*Math.cos(t),y,z+.0302*Math.sin(t)],mat[0]+mat[2]*u,mat[1]+mat[3]*v);
    if(j)b.indices.push(i,p-1,p);
  }
}
function game(b,u,active){
  const x=games.a,z=gardenS+u;
  const r=rng(113);
  const size=.766,d=.876;
  b.use(MAT.local,.072).flat(x,1.652,z,size,d,0xffffff,boardUV[2],boardUV[3],boardUV[0],boardUV[1]);
  if(!active)return;
  for(const [label,i,j] of layout){
    const a=x+((22+i*47.88)/428-.5)*size+r(-.0019,.0019);
    const s=z+(.5-(464-j*50)/490)*d+r(-.002,.002);
    token(b,a,s,label,r);
  }
  for(const side of [-1,1]){
    const a=x+.444*side,s=z-.283*side;
    b.use(MAT.brushed,.81).turn(a,s,[[1.65,.034],[1.664,.039],[1.796,.041],[1.822,.036],[1.828,.01]],0xbcbdb5,16);
    b.use().turn(a,s,[[1.793,.044],[1.824,.045],[1.841,.035],[1.842,.001]],0x543832,14);
    b.use().turn(a,s,[[1.674,.04],[1.717,.041]],0x613d2b,12);
  }
}
const anchor=(b,u)=>{
  b.anchor={x:bend(gardenS+u),s:gardenS+u,slope:0};
};
export function cornerPark({b,wet,far}){
  const r=rng(61844),s=gardenS;
  const slab=(x,u,w,d,c,h=.912)=>{
    wet.use(PAVE.court).flat(x,h,s+u,w,d,c);
  };
  // Thin bands continue the joints through the two small courts, with
  // underpasses in the borders at the four gaps in the planting.
  for(const [z,w,d] of [[games.u,6.866,12.768],[18.493,8.253,13.758]]){
    const x=-21.032;
    anchor(wet,z);
    slab(x,z,w+.36,d+.36,0x746c60,.904);
    slab(x,z,w,d,0xb1a695,.906);
    for(const k of [-1,1]){
      slab(x+k*(w*.5-.22),z,.035,d-.37,0x675746);
      slab(x,z+(d*.5-.206)*k,w-.398,.041,0x675746);
    }
  }
  wet.rigid();
  for(const k of [-1,1]){
    for(const z of [8.773,9.066,29.47]){
      slab(-19.827,k*z,18.018,z>10?.133:.066,0x686352);
    }
    slab(-10.773,k*19.491,.091,20.899,0x474444);
    slab(-10.961,k*19.491,.033,20.899,0x8a6549);
  }
  for(const [a,u,width,depth] of gardenBeds){
    const z=s+u;
    b.rigid();
    b.use(MAT.grain).box(a,1.112,z,width,.417,depth,stone);
    b.use(MAT.coping).box(a,1.333,z,width+.095,.106,depth+.094,0xb1aca1);
    b.use(MAT.grain).box(a,1.392,z,width-.283,.038,depth-.284,0x584c35);
    const count=Math.max(2,Math.floor(width*depth/(far?2.3:.514)));
    const color=width>depth?[.764,.88,.62]:[.573,.783,.53];
    for(let i=0;i<count;i++){
      const x=a+(width-.683)*r(-.5,.5),d=z+(depth-.661)*r(-.5,.5);
      leaves(b,r,[x,1.687+r(-.092,.092),d],r(.711,1.32),far?3:6,7,color);
      if(!far&&i%3===0)leaves(b,r,[x,1.789,d],.384,5,7,[1.921,.538,.347]);
    }
    const long=width>depth,countTrees=Math.max(1,Math.round(Math.max(width,depth)/4.064));
    for(let j=0;j<countTrees;j++){
      const v=(j+.5)/countTrees-.5;
      shadeTree(b,r,a+(long?v*width:0),z+(long?0:v*depth),r(8.256,11.351),far,false,1.377,[.729,.897,.693]);
    }
  }
  for(const [x,u,k] of shadySeats)seat(b,x,s+u,k);
  anchor(b,games.u);
  insert(b,'trellis',[games.a,.91,s+games.u],-1,1,false,1,-TAU*.25);
  for(const [i,u] of tableU.entries()){
    insert(b,'gametable',[games.a,.9,s+u],-1,1,false,1,-TAU*.25);
    if(!far)game(b,u,i===0);
  }
  const colors=[[.452,.751,.45],[.611,.825,.489],[.746,.868,.486]];
  for(let i=0;i<84;i++){
    const x=r(-2.772,2.772),z=r(-5.8,5.8);
    if(Math.sin(x+z*1.207)<-.738)continue;
    leaves(b,r,[games.a+x,4.56+r(-.213,.22),s+games.u+z],r(.985,1.379),far?3:7,7,colors[i%3]);
  }
  if(!far)for(const k of [-1,1])for(const u of [-games.dz,0,games.dz]){
    let prev;
    for(let j=0;j<12;j++){
      const angle=j*1.43,y=1.287+j*.274;
      const p=[games.a+games.dx*k+.294*Math.sin(angle),y,s+games.u+u+.294*Math.cos(angle)];
      if(prev)line(b.use(MAT.timber),p,prev,.016,0x4d4428);
      if(j>3&&j%2)leaves(b,r,p,.559,6,7,[.586,.789,.537]);
      prev=p;
    }
  }
  for(const [j,[id,a,u]] of stations.entries()){ 
    anchor(b,u);
    const start=b.detail.length;
    insert(b,id,[a,.912,s+u],-1,1,false,1,-TAU*.25);
    if(j===2)continue;
    // Store the two coordinates relative to each spindle in the unused
    // metal UVs. Only the near tread and the first pair of rims can turn.
    for(let i=start;i<b.detail.length;i+=3){
      const x=b.pos[i]-b.anchor.x-a,z=b.pos[i+2]+s+u,y=b.pos[i+1]-.912;
      const tread=j===0&&z>.54&&y>.098&&y<.157;
      const rim=j===1&&z>.132&&Math.abs(x)>.071&&y>1.017;
      if(!tread&&!rim)continue;
      b.detail[i+1]=tread?-71:x<0?-72:-73;
      b.tex[i/3*2]=tread?x:x-Math.sign(x)*.429;
      b.tex[i/3*2+1]=tread?z-.735:y-1.414;
    }
  }
  b.rigid();
}

