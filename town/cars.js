import {MAT,rgb} from './mesh.js';
import {cityBus,cabinRider} from './bus.js';
export {busGlass} from './bus.js';
import {sign} from './signs.js';

const tyre=0x161a1b,chrome=0x989d99;
export function axle(b,x,y,z,r,dir,far=false){
  b.joint=8;b.stride=-z;b.phase=y;
  // A rounded outer shoulder, two bead seats and a dished rim. Keep the
  // centre on the same axle in both the rotating and parked variants.
  const heavy=r>.41,n=heavy?32:far?12:32;
  if(far){
    const point=t=>[x-(t?.16:0)*dir,y,z];
    b.use().pole(point(1),point(0),r,r,tyre,12);
    b.disk(...point(0),r,tyre,dir,12);
    b.disk(x+.005*dir,y,z,r*.627,0x777978,dir,12);
    b.disk(x+.012*dir,y,z,r*.261,0x444346,dir,8);
    b.joint=0;b.stride=0;b.phase=0;
    return;
  }
  const profile=[
    [-.188,.93,0x1b1f21],[-.158,.992,tyre],[-.033,1,tyre],[-.012,.976,0x2b2c2b],
    [.006,.912,0x202022],[.014,.768,0x1e2122],[.009,.743,0x343637],
    [.004,.642,tyre],[.016,.633,0x878880],[.018,.598,0xb1b4b3],
    [.006,.578,0x736f66],[-.013,.547,heavy?0x9c9d96:0x333b3e],[-.023,.411,0x464b4d],
    [.004,.268,0x817d79],[.031,.24,0xa0a29d],[.049,.187,0x606566],[.052,.01,0x41474b]
  ];
  b.use(MAT.metal);
  b.grid(n,profile.length-1,(u,v,i,j)=>{
    const [dx,r0,c]=profile[j],angle=u*6.283185;
    b.v([x+dx*dir,y+r*r0*Math.cos(angle),z+r*r0*Math.sin(angle)],u,v,c);
  });
  const count=heavy?10:7;
  for(let i=0;i<count;i++){
    const t=i*6.283185/count,cos=Math.cos(t),sin=Math.sin(t);
    const at=(dx,q)=>[x+dx*dir,y+r*q*cos,z+r*q*sin];
    if(heavy){
      b.use().disk(...at(.009,.456),r*.082,0x292a2b,dir,9);
      const nut=at(.032,.211);
      b.use(MAT.metal).pole(nut,at(.044,.211),r*.033,r*.039,0x454947,6);
      b.disk(...at(.045,.211),r*.038,0x929899,dir,6);
    }else{
      b.use(MAT.metal).beam(at(.039,.179),at(.012,.59),.009,.031,chrome);
    }
  }
  b.disk(x+dir*.053,y,z,r*.126,chrome,dir,12);b.use();
  b.joint=0;b.stride=0;b.phase=0;
}

// Split only the windscreen and window surfaces into the second draw. Each
// vehicle shape uses one shared glass mesh, independent of the car's livery.
function skin(b,kit,van,panes,finish,trim,parked,far=false){
  const {verts:v,indices}=kit.get((van?'van':'sedan')+(far?'far':''));
  const map=new Int32Array(v.length/8).fill(-1);
  for(let i=0;i<v.length;i+=8){
    const mat=v[i+3];
    if((mat===MAT.vehicleGlass)!==panes)continue;
    const coat=mat===MAT.car?finish:mat===MAT.skirt?trim:null;
    const c=[v[i+5],v[i+6],v[i+7]];
    if(coat)for(let j=0;j<3;j++)c[j]*=coat[j];
    map[i/8]=b.use(mat,mat===MAT.lit&&parked?0:v[i+4]).v([v[i],v[i+2],-v[i+1]],0,0,c);
  }
  for(let i=0;i<indices.length;i+=3){
    if(map[indices[i]]<0)continue;
    b.indices.push(map[indices[i]],map[indices[i+1]],map[indices[i+2]]);
  }
}
export function carGlass(b,kit,van){
  skin(b,kit,van,true);
}
function sedan(b,kind,kit,parked,far){
  const {color,taxi,van}=fleet[kind];
  const length=van?2.372:2.214,r=van?.352:.318,w=van?.937:.884;
  const finish=rgb(color),trim=taxi?rgb(0xf2f3f1):finish;
  skin(b,kit,van,false,finish,trim,parked,far);
  for(const side of [-1,1]){
    for(const z of van?[-1.391,1.467]:[-1.323,1.393]){
      axle(b,side*w,r,z,r,side,far);
      b.use().disk(side*(w-.172),r,z,r*.927,tyre,-side,22);
    }
    const z=(length+.061)*side;
    const h=side>0?.435:.494;
    sign(b,'车号'+kind,[0,h-.07,z],.444,.14,-side,true,.146);
    if(far)continue;
    for(const x of [-.179,.179])for(const y of [-.054,.054]){
      b.use(MAT.metal).disk(x,h+y,z+side*.003,.008,0x989fa3,-side,6,2);
    }
    if(taxi){
      sign(b,'出租门徽',[side*.914,.526,.324],.565,.135,-side,false,.057);
      b.use().box(.917*side,.723,.095,.009,.026,1.981,0x3588aa);
      b.use(MAT.metal).box(.918*side,.693,.095,.008,.009,1.981,0xb1baba);
    }
  }
  if(!parked&&!far){
    cabinRider(b,kind===0?13:kind===5?4:kind+1,-.392,van?.327:.035,true,van?.936:.884,van?-.341:-.523);
    if(taxi)cabinRider(b,11,.408,-.752,false,.851,-.49);
    if(van&&kind===4)cabinRider(b,6,.392,.33,false,.925,-.338);
  }
  if(taxi){
    const y=1.464,z=-.283;
    b.use().box(0,y+.008,z,.617,.056,.216,0x22272a);
    for(let k=0;k<3;k++)b.use().box(0,y+.037+k*.042,z,.643-.037*k,.048,.203-.009*k,0xe6edf1);
    for(const d of [-1,1]){
      sign(b,'出租',[0,y+.028,z+d*.107],.558,.112,-d,true,.87);
      b.use(MAT.lit,.668).box(.307*d,y+.07,z,.028,.049,.186,0xb3ddac);
    }
    b.use().box(.316,1.056,.671,.295,.029,.109,0x272c2e);
    sign(b,'载客标',[.316,1.013,.693],.273,.091,-1,true,.941);
  }
  b.use();
}
export const fleet=[
  {color:0x248dc1,taxi:true},{color:0xf8f8f6},{color:0x58636b,van:true},
  {color:0x212731},{color:0xd0d6db,van:true},{color:0x8d342a},
  {bus:true,up:true,line:101},{bus:true,up:false,line:101},
  {bus:true,up:true,line:102},{bus:true,up:false,line:102}
];
export function vehicle(b,kind,kit,parked=false,far=false){
  const spec=fleet[kind];
  if(spec.bus)cityBus(b,spec.up,spec.line,kit,axle);
  else sedan(b,kind,kit,parked,far);
}
