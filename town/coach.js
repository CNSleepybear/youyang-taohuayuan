import {MAT,rgb,line} from './mesh.js';
import {axle} from './cars.js';
import {sign} from './signs.js';
import {bend} from './plan.js';
import {TAU} from '../dayou/mesh.js';

const trim=0x202831;
const front=(x,y)=>5.216-.246*x*x-.087*(y-1.214);
export function coachGlass(b){
  for(let i=-9;i<9;i++){
    const at=(j,y)=>[j*.128,y,front(j*.128,y)];
    b.use(MAT.vehicleGlass,.359).quad(at(i,1.193),at(i+1,1.193),at(i+1,2.728),at(i,2.728),0xffffff);
  }
  for(const k of [-1,1]){
    for(let j=0;j<7;j++){
      const s=-4.829+j*1.176;
      b.use(MAT.vehicleGlass,.523).panel(k*1.219,1.531,s+.588,1.176,1.432,0xffffff,-k);
    }
    b.use(MAT.vehicleGlass,.472).panel(k*1.221,k>0?.366:1.51,4.101,1.437,k===1?2.583:1.437,0xffffff,-k);
    b.use(MAT.vehicleGlass,.536).quad([k*1.137,1.244,4.881],[k*1.237,1.254,4.709],
      [k*1.237,2.886,4.706],[k*1.137,2.868,4.806],0xffffff);
    b.use(MAT.vehicleGlass,.546).quad([k*1.222,1.621,-4.819],[k*1.081,1.621,-5.129],
      [k*1.081,2.834,-5.113],[k*1.222,2.833,-4.812],0xffffff);
  }
  b.use(MAT.vehicleGlass,.513).page(0,1.74,-5.119,2.172,1.024,0xffffff,1);
}

// A single rigid transform shared by the baked body and the transparent pass.
// Both doors are on the right. Neither end uses the through-town bus route.
export function coach(b,a,s,side,far,index){
  const dir=-side,base=b.pos.length/3;
  const place=(x,y,d)=>[a+dir*x,.9+y,s+dir*d];
  const {verts:v,indices}=b.kit.get('coach');
  const plate=(side>0?['黔江','彭水']:['秀山','李溪'])[index];
  const paint=rgb((side>0?[0x197869,0x236eaa]:[0x147cb0,0x97443e])[index]);
  b.anchor={s,x:bend(s),slope:0};
  for(let i=0;i<v.length;i+=8){
    const mat=v[i+3],c=[v[i+5],v[i+6],v[i+7]];
    if(mat===MAT.skirt)for(let j=0;j<3;j++)c[j]*=paint[j];
    b.use(mat,v[i+4]).v(place(v[i],v[i+2],-v[i+1]),0,0,c);
  }
  for(const i of indices)b.indices.push(base+i);
  sign(b,'班车'+plate,place(0,2.679,5.093),1.739,.283,-dir,true,.973);
  sign(b,'黄车牌',place(0,.413,5.318),.474,.147,-dir,true,.096);
  sign(b,'黄车牌',place(0,.412,-5.263),.474,.147,dir,true,.096);
  for(const k of [-1,1]){
    for(const d of [-2.984,2.692]){
      axle(b,...place(k*1.25,.468,d),.462,k*dir,far);
      b.use().disk(...place(k*1.076,.469,d),.457,0x191919,-dir*k,16);
    }
    if(far)continue;
    b.use().box(...place(k*1.226,2.558,2.796),.048,.357,1.139,trim);
    sign(b,'班车'+plate,place(k*1.254,2.441,2.796),1.113,.241,-dir*k,false,.699);
    const x=k*.499;
    const mount=(x,y)=>place(x,y,front(x,y)+.049);
    line(b.use(),mount(x-.146,1.215),mount(x+.031,1.606),.016,trim,7);
    for(let i=0;i<6;i++){
      const point=j=>mount(x-.392+j*.14,1.516+j*.032);
      line(b,point(i),point(i+1),.013,trim,6);
    }
    for(let n=0;n<4;n++)b.use(MAT.lit,.323).box(...place(k*(.669+.121*n),3.067,4.988),.079,.055,.07,0xef983a);
  }
  if(!far){
    const rim=t=>place(-.611+.275*Math.sin(t),1.586+.162*Math.cos(t),4.262+.16*Math.cos(t));
    for(let i=0;i<20;i++)line(b.use(),rim(TAU*i/20),rim(TAU*(i+1)/20),.023,trim,6);
    b.box(...place(-.615,1.574,4.262),.528,.075,.059,trim);
    line(b,place(-.614,.989,4.379),place(-.614,1.587,4.265),.044,trim,7);
    b.use().box(...place(-.669,1.478,4.618),.526,.161,.246,trim);
    b.box(...place(.019,1.554,4.666),.309,.212,.093,0x384144);
    b.use(MAT.lit,.531).box(...place(.019,1.562,4.612),.268,.168,.024,0x43718b);
  }
  b.rigid();
}

