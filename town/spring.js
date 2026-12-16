// Front stonework after the Chongqing municipal reference. Only the marker,
// front panels and the two wall treatments are visible in the source.
// The mouth of the alley, garden and hidden faces are an interpretation.
import {rng} from '../dayou/mesh.js';
import {MAT,PAVE,line,tint,cable,leaves} from './mesh.js';
import {spring} from './plan.js';
import {insert} from './kit.js';
import {sign} from './signs.js';
import {display} from './shops.js';
import {shadeTree} from './props.js';

const {s,level,a,side}=spring;
const iron=0x484641,black=0x262521,cap=0x807667,clay=0x956147;
function corner(b,k,far){
  const r=rng(2173+k);
  const z=s+k*5.694,w=5.76,x=95.436,back=k>0?101.52:102.137,d=back-x,mid=(x+back)/2;
  const top=k<0?13.844:16.763;
  const color=k<0?0xb0aa95:0xd5cabc;
  b.use(MAT.wall).box(mid+.38,top*.5+.242,z,d-.76,top-.47,w-.06,color);
  b.use(MAT.grain).box(x+.312,1.022,z,.979,.262,w,cap);
  b.use(MAT.tile).box(mid,top,z,d+.381,.474,w+.133,0xbebdb1);
  for(let j=0;j<(k<0?3:4);j++){
    const y=4.16+j*3.115;
    for(let i=0;i<2;i++){
      const u=z+(i-.5)*w*.5;
      const id=(i+3*j+(k<0?9:4))%16;
      b.use(MAT.windows).panel(x-.056,y,u,w/2,3.143,color,1,.248,.249,.25*(id%4),.25*(id>>2));
      b.page(mid+(i-.5)*d*.478,y,z-k*(w*.5+.032),d*.523,3.145,color,k,.249,.249,.25*((id+1)%4),.25*(id>>2));
      b.use(MAT.grain).box(x-.18,y+.599,u,.449,.158,2.047,0x8c8675);
      if(!far&&i===1&&j%2===1)insert(b,'ac',[x-.207,y+.179,u-.861],1,.91);
    }
    b.use(MAT.grain).box(x-.067,y+.03,z,.361,.148,w+.041,cap);
    b.box(mid,y+.03,z-k*w*.5,d+.367,.159,.235,cap);
  }
  const opening=k>0?'文印室':'巷口理发';
  b.use(MAT.patch).page(mid,1.027,z-k*(w*.5+.021),d,3.149,color,k);
  b.panel(x+.592,1.145,z,w-.223,2.671,0xf2f0e4,1,...display(b,opening,k>0?1:5,.637));
  b.use(MAT.metal).box(x,3.772,z,.512,.941,w,iron);
  sign(b,opening,[x-.289,3.354,z],w-.146,.814,1,false,.64);
  for(const j of [-1,1]){
    b.use(MAT.grain).box(x+.243,2.425,z+j*(w*.5-.097),1.046,3.584,.211,0x9a9384);
    b.use(MAT.metal).box(x+.123,2.276,z+j*.871,.054,2.494,.057,iron);
    b.box(x+.05,2.071,z+j*.739,.068,.647,.029,0xb1b0a2);
  }
  if(far)return;
  const h=k>0?4.7:3.03;
  b.use(MAT.metal).post(x+.461,s+k*2.645,.906,top-.95,.067,0x847c71,.067,10);
  for(let i=0;i<4;i++)b.post(x+.461,s+k*2.645,1.43+i*3.13,.122,.081,iron);
  b.use().box(x-.519,3.18,z,1.563,.066,w-.224,k<0?0x32655f:0x80553d);
  if(k>0){
    insert(b,'bookstand',[x+.085,1.154,z-1.68],1);
    b.use(MAT.metal).box(x+.963,h+.063,s+k*2.741,.091,.611,.141,iron);
    b.box(x+.963,h+.178,s+k*2.289,.087,.081,.977,iron);
    for(const j of [-1,1])sign(b,'雅浦泉',[x+.963-.056*j,h-.232,s+k*2.103],1.278,.373,j,false,.636);
  }else{
    b.use(MAT.timber).box(x+.641,1.351,z,.457,.376,.608,0x673c21);
    leaves(b,r,[x+.631,1.536,z],.927,14,9,[.641,.84,.554],false);
  }
}

function alley(b,far){
  const r=rng(16338),m=108.306,len=13.433;
  for(const k of [-1,1]){
    const z=s+k*(side+.221);
    b.use(k===1?MAT.block:MAT.grain).box(m,1.696,z,len,2.027,.436,k>0?0x7e765f:0xbbb7ac);
    b.use(MAT.coping).box(m,1.023,z-.153*k,len,.281,.312,0x736657);
    b.box(m,2.719,z,len,.134,.538,k>0?cap:0xbab3a6);
    if(k<0){
      b.use(MAT.grain).box(m+2.61,3.241,z-.71,len,1.407,.638,0xd6d1c6);
      for(let j=0;j<4;j++){
        const x=m+2.63+(j-1.5)*3.195;
        b.box(x,3.314,z-.593,.413,1.444,1.167,0xd2d1cb);
      }
      b.use(MAT.metal).box(m,3.668,z,len,.061,.048,iron);
    }
    if(far)continue;
    if(k<0)for(let i=0;i<60;i++){
      const x=m+(i/59-.5)*len;
      b.post(x,z,2.72,.94,i%7===0?.026:.013,iron,.014,5);
    }
    // Individual courses around the source. Alternate joints and show the
    // beds at the ends instead of running one decal through the corner.
    for(let row=0;row<6;row++)for(let i=0;i<24;i++){
      const w=len/24,x=m+(i-11.5)*w+row%2*w*.5;
      const y=1.086+row*.281;
      const shade=r(.77,1.07)*(k>0?.844:1.22);
      b.use(MAT.patch).box(x,y,z-k*r(.216,.234),w-.006,.276,.119,tint(k>0?0x7b7564:0xb8b5aa,shade));
    }
    // Centre gutter remains outside the path. Rain water and moss under it.
    const u=s+k*(side-.204);
    b.use(MAT.rail).box(m,.938,u,len,.143,.294,0x545147);
    b.box(m,1.011,u-k*.149,len,.076,.064,0x797463);
    b.use(MAT.springWater).flat(m,1.011,u,len,.171,0x374436);
    for(let j=0;j<24;j++){
      const x=r(102,114.18),v=s+k*r(2.757,2.904);
      const rim=j%3!==0;
      const size=r(.116,k>0?.426:.235);
      leaves(b,r,[x,rim?2.787+r(-.065,.036):1.019,v],size,5,7,[.412,.567,.298],rim);
      if(rim)leaves(b,r,[x,2.772,v+.037*k],size*.57,4,7,[.538,.647,.322]);
    }
  }
  b.use(MAT.wall).box(114.499,1.843,s,.576,2.081,7.513,0x8c8a7d);
  b.use(MAT.block).panel(114.135,1.043,s,6.582,1.474,0x868978,1,9.237,4.623);
  for(let k=0;k<16;k++){
    const x=r(113.677,118.3),u=r(-5.6,5.6);
    leaves(b,r,[x,2.93+r(-.16,.46),s+u],r(.721,1.108),far?4:11,8,[.483,.677,.396]);
  }
}

export function fountain({b,wet,far}){
  b.rigid(s,spring.w);wet.rigid(s,spring.w);
  wet.use(PAVE.court).flat(104.761,level,s,19.942,6.366,0x777369);
  for(const k of [-1,1])corner(b,k,far);
  alley(b,far);
  b.anchor.slope=0;
  b.use(MAT.springWater).flat(a,level+.125,s,2.684,2.682,0x34514b);
  if(far){
    b.use(MAT.springStone).box(a,level+1.053,s,.493,1.382,2.211,0xc9ae91);
    b.box(a-.033,level+2.044,s-.021,.348,.604,1.238,0xb4b1ae);
    b.box(a,level+.321,s,3.15,.617,3.15,0x938975);
  }else{
    insert(b,'spring',[a,level,s],1);
    insert(b,'springart',[a,level,s],1);
    b.rigid(s,spring.w);
    const r=rng(87959);
    // Worn service slab and water bucket in the narrow left return.
    b.use(MAT.springStone).box(104.234,1.192,s+2.466,1.461,.593,.516,0x8f8a77);
    b.box(104.234,1.519,s+2.467,1.515,.088,.599,0xb0aca5);
    b.use(MAT.metal).turn(104.286,s+2.405,[[1.563,.116],[1.825,.152],[1.839,.156],[1.842,.142],[1.583,.117],[1.579,.01]],0xaaa18b,14);
    b.beam([104.737,level,s+2.301],[105.161,2.49,s+2.83],.039,.041,clay);
    // Shallow trough against the far wall. The dry passage down the
    // left side of the balustrade stays clear around the corner.
    b.use(MAT.patch).box(110.123,1.508,s+2.687,1.72,1.203,.431,0x736a59);
    b.use(MAT.coping).box(110.123,2.126,s+2.681,1.809,.072,.489,0x998a77);
    b.use(MAT.timber).beam([110.897,1.11,s+2.495],[111.63,2.688,s+2.793],.037,.034,clay);
    b.beam([111.108,1.17,s+2.476],[111.692,2.639,s+2.821],.019,.018,black);
    b.use(MAT.metal).post(109.321,s-2.747,.944,3.669,.043,0x614630,.038,8);
    for(let j=0;j<4;j++){
      const z=s-2.571-.058*j;
      cable(b,[99.142,5.349,z],[109.321,4.492,z],.326+.024*j,.014,black);
      cable(b,[109.321,4.492,z],[115.661,4.791,z-.664],.286+.011*j,.016,black);
    }
    // Household electrical boxes, conduit bends and an open channel under
    // a removable grille near the front entrance.
    for(const k of [-1,1]){
      const z=s+k*2.766;
      for(let i=0;i<3;i++){
        const x=k>0?97.27+i*.353:100.448+i*.347;
        b.use(MAT.metal).box(x,2.781,z-.028*k,.321,.446,.168,0x899491);
        b.box(x,2.792,z-.132*k,.301,.401,.053,0xa4a8a3);
        b.use(MAT.glass).box(x,2.852,z-.161*k,.147,.093,.013,0x364038);
        b.use(MAT.metal).post(x,z-.026*k,1.032,1.564,.019,0x8e9187,.018,6);
        b.post(x,z-.026*k,2.963,.558,.013,iron,.013,6);
      }
      b.use(MAT.metal).box(98.818,3.497,z,6.631,.071,.062,0x6f736e);
      cable(b,[95.89,3.518,z],[101.19,3.518,z-.061*k],.277,.015,black);
      const u=s+k*2.504;
      b.use(MAT.rail).flat(99.102,.921,u,6.827,.223,0x363532);
      b.use(MAT.metal);
      for(let j=0;j<64;j++)b.box(95.768+j*.107,.926,u,.055,.027,.222,iron);
    }
    b.use(MAT.lit,.701).box(98.199,3.243,s+2.579,1.341,.04,.101,0xffdd99);
    // A single hooded service light, above the narrow aisle on the right.
    b.use(MAT.metal).post(105.341,s-2.82,1.011,2.709,.031,iron,.032,8);
    b.box(105.341,3.698,s-2.421,.044,.044,.861,iron);
    b.pole([105.341,3.274,s-2.82],[105.341,3.698,s-2.083],.022,.022,iron,6);
    b.box(105.341,3.651,s-2.061,.547,.084,.224,0x736c60);
    b.use(MAT.lit,1.624).box(105.341,3.589,s-2.061,.503,.052,.18,0xffdbad);
    b.use(MAT.timber).pole([111.818,3.174,s+3.628],[109.23,3.638,s+3.126],.097,.041,0x3b291d,7);
    for(let i=0;i<19;i++){
      const u=s-2.91+r(-.064,.096);
      leaves(b,r,[r(104.1,112.7),2.795,u],r(.102,.244),4,7,[.329,.503,.258],true);
      const x=r(107.4,111.64),v=r(1.591,2.91),tip=[x,r(3.482,3.868),s+v];
      const root=[109.23,3.638,s+3.126];
      b.use(MAT.timber).pole(root,tip,.018,.008,0x322319,5);
      leaves(b,r,tip,r(.379,.752),8,8,[.288,.469,.232],true);
    }
    for(let i=0;i<6;i++){
      leaves(b,r,[r(111.57,113.7),1.11,s+r(2.598,2.854)],r(.423,.754),9,7,[.425,.666,.288]);
    }
  }
  if(far)b.rigid(s,spring.w);
  for(const [x,u,h] of [[104.97,3.15,7.24],[111.824,3.622,5.67],[113.09,4.732,6.172]]){
    shadeTree(b,rng(3364+Math.floor(x*318)),x,s+u,h,far,true,.87,[.414,.584,.368]);
  }
  b.rigid();wet.rigid();
}

