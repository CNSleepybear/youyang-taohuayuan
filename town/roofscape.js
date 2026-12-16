import {rng} from '../dayou/mesh.js';
import {MAT,tint,leaves} from './mesh.js';
import {insert} from './kit.js';
import {bijin} from './plan.js';

const dark=0x454944;
// Two brick-faced stacks across the water, stepped where the side walls
// return. A second row of grilles sits outside the masonry / timber reveals.
export function riverFlat(b,r,far,a,side,s,w,floors){
  const n=Math.round(w/3.437),bw=w/n;
  for(let j=0;j<floors;j++){
    const y=5.04+3.02*j;
    for(let i=0;i<n;i++){
      const z=s+(i+.5-n*.5)*bw,id=Math.floor(r(0,9));
      const at=(d,v,u=0)=>[a-side*d,y+v,z+u];
      const enclosed=i===n-1||i===0,depth=enclosed?.583:.09;
      const uv=[.503+(id%3)/6,.503+Math.floor(id/3)/6,.16,.16];
      b.use(MAT.riverside,j%3===2&&i===1?.654:0).face(at(depth,0),bw,3.02,
        tint(j===0?0xeedac5:0xfff1df,r(.81,1.139)),side,uv);
      b.use(MAT.grain).box(...at(.29,.014),enclosed?.946:.798,.167,bw+.027,0x8f8679);
      for(const k of [-1,1]){
        b.use(MAT.wall).box(...at(depth*.5,1.52,k*(bw*.5-.066)),depth+.111,3.052,.122,0xa2745d);
      }
      if(far)continue;
      b.use(MAT.grain).box(...at(depth+.126,.481),.296,.081,bw*.72,0xb6afa0);
      if(i===1&&j%2===0)insert(b,'ac',at(depth+.101,.071,-.81),side,.831);
      else if((i+j)%4===1){
        b.use(MAT.metal).box(...at(depth+.142,2.452),.593,.082,2.531,0x516372);
        for(let k=-6;k<=6;k++){
          b.box(...at(depth+.381,1.401,k*.187),.03,1.926,.03,0x727573);
        }
        for(const v of [.421,1.119])b.box(...at(depth+.317,v),.151,.048,2.299,0x747973);
      }
    }
  }
}
function sheetRoof(b,r,x,z,depth,span,top,far,blue){
  const bank=blue&&Math.abs(z-bijin+83.12)<1;
  const peak=top+(bank?3.389:blue?4.302:3.517),rise=.854;
  const shade=blue?(z< -2380?[0x3485b1,0x5092ad,0x729dab,0x2f749d][Math.floor(r(0,4))]:0x30769e):[0x526373,0x465656,0x688890,0x716c60][Math.floor(r(0,4))];
  const steel=0x666c68;
  if(bank){
    // The high gable and the change from a pale lower wall to the blue
    // sheet are legible above the trees. Interior bays are inferred.
    b.use(MAT.fascia).box(x,top+.659,z,2*depth-.276,1.337,2*span-.291,0xc3c5bc);
    const face=x-depth-.017;
    b.use(MAT.sheet).panel(face,peak-rise-1.417,z+.164*span,span*1.039,1.267,0x853e39,1,span,1.33);
    for(let j=-1;j<3;j++)b.use(MAT.metal).box(face-.045,peak-rise-.72,z+span*(.021+.302*j),.087,1.38,.072,0x8ba0a2);
    b.use(MAT.metal).box(face,peak-rise-1.476,z, .22,.104,2*span,0x9a9f91);
  }
  for(const k of [-1,1]){
    const e=depth*k,edge=x+e;
    b.use(MAT.sheet).quad([x,peak,z-span],[edge,peak-rise,z-span],[edge,peak-rise,z+span],[x,peak,z+span],
      shade,depth,2*span);
    b.use(MAT.metal).box(edge,peak-rise-.074,z,.109,.228,2*span,shade);
    b.box(x+e*.94,peak-rise-.172,z,.087,.103,span*2.004,steel);
    for(let j=-2;j<=2;j++){
      const s=z+j*span*.464;
      const ht=peak-rise-top;
      b.box(x+.944*e,top+ht*.5,s,.117,ht,.112,steel);
      if(far)continue;
      b.beam([x+.944*e,peak-rise-.76,s],[x+.728*e,peak-rise+.018,s],.052,.058,steel);
      b.beam([x,peak-.123,s],[edge,peak-rise-.106,s],.078,.102,steel);
    }
    if(blue){
      for(const q of [-1,1]){
        const s=z+q*span;
        b.use(MAT.sheet).quad([x,peak-1.66,s],[edge,peak-1.66,s],[edge,peak-rise,s],[x,peak,s],shade,depth,1.66);
      }
      b.use(MAT.sheet).panel(edge,peak-rise-1.82,z,2*span,1.683,shade,-k,2*span,1.683);
    }
  }
  b.use(MAT.metal).box(x,peak+.014,z,.198,.107,2*span+.044,shade);
}
export function rooftop(b,block,far){
  const {s,front,back,inner,side,wide:w,seed,sheet,copper,lane}=block;
  const x=(front+back)/2,width=Math.abs(front-back);
  const top=5.04+3.02*block.floors;
  const r=rng(seed+91131),focus=Math.abs(s-bijin)<184;
  const shade=sheet||!copper&&(seed%5===0||inner&&seed%3===0);
  if(shade)sheetRoof(b,r,x,s,width*(sheet?.493:.43),w*(sheet?.478:.404),top,far,sheet);
  if(far||w<7.21||width<8.38)return;
  if(!shade&&(lane||seed%3!==1)){
    if(seed%4===3||focus){
      insert(b,'solar',[x+side*(width/2-1.86),top+.01,s+w*.247],-1,1,false,1,-Math.PI/2);
    }
    if(seed%7===4||copper||lane)insert(b,'antenna',[x-side*(width/2-1.37),top,s-w*.279],-1);
    // Terrace vegetable boxes, leaf silhouettes and a weathered shade line.
    if(w>8.9&&(focus||seed%4===1)){
      const a=x-side*(width/2-1.23);
      for(let j=0;j<3;j++){
        const z=s+(j-1)*1.756;
        b.use(MAT.grain).box(a,top+.201,z,.957,.403,1.653,0x907459);
        b.use().flat(a,top+.41,z,.822,1.476,0x443d2e);
        for(let k=0;k<3;k++)leaves(b,r,[a,top+.537,z+(k-1)*.474],r(.431,.971),6,7,[.7,1.021,.624]);
      }
      for(const k of [-1,1])b.use(MAT.metal).post(a,s+k*2.46,top,1.871,.036,dark);
      b.beam([a,top+1.861,s-2.46],[a,top+1.861,s+2.46],.034,.033,dark);
    }
  }
}

