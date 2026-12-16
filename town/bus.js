import {MAT,rgb,line} from './mesh.js';
import {MovingModel,pedestrian} from './people.js';
import {sign} from './signs.js';
import {lineKey} from './transit.js';
import {TAU,clamp} from '../dayou/mesh.js';

const trim=0x202e34,rail=0xe3a543;
function doors(b,glass){
  for(const center of [-1.219,3.699])for(const k of [-1,1]){
    const z=center+.279*k,w=.559;
    b.joint=k*7;
    if(glass)b.use(MAT.vehicleGlass,.499).panel(1.249,.554,z,w,1.956,0xffffff,-1);
    else{
      b.use().box(1.251,.412,z,.039,.31,w,trim);
      for(const i of [-1,1]){
        b.box(1.25,1.477,z+i*.25,.042,2.162,.058,trim);
        b.box(1.25,1.551+i*.995,z,.042,.079,w,trim);
      }
      b.box(1.25,1.22,z,.043,.041,w,trim);
      b.box(1.248,.628,z,.047,.058,.389,rail);
      b.box(1.226,1.538,z-.192*k,.047,.714,.041,rail);
    }
    b.joint=0;
  }
}
export function busGlass(b){
  for(const side of [-1,1]){
    const bars=[-4.427,-3.243,-1.833,-.612,.624,1.836,3.143,4.269,4.432];
    for(let i=1;i<bars.length;i++){
      if(side>0&&(i===3||i===7))continue;
      const z=(bars[i]+bars[i-1])/2;
      b.use(MAT.vehicleGlass,.621).panel(1.212*side,1.381,z,bars[i]-bars[i-1],1.236,0xffffff,-side);
    }
    for(let j=0;j<2;j++){
      const a=side*(.986+.128*j),x=side*(1.114+.143*j);
      b.use(MAT.vehicleGlass,.507).quad([a,1.242,4.62-j*.11],[x,1.242,4.51-j*.11],
        [x,2.407,4.51-j*.11],[a,2.407,4.62-j*.11],0xffffff);
    }
  }
  for(let j=-3;j<3;j++){
    const at=(i,y)=>[i*.343,y,4.703-.097*Math.pow(i/3,2)-.043*(y-1.212)];
    b.use(MAT.vehicleGlass,.431).quad(at(j,1.208),at(j+1,1.208),at(j+1,2.39),at(j,2.39),0xf7f9f9);
  }
  b.use(MAT.vehicleGlass,.749).page(0,1.49,-4.652,2.193,.916,0xfffdf8,1);
  doors(b,true);
}

// Re-pose the same figures that walk on the pavement. The hip stays on the
// seat, the thighs project forwards, the driver's hands reach the wheel.
export function cabinRider(b,id,x,z,driver=false,size=1,lift=0){
  const m=new MovingModel();
  pedestrian(m,id,false,true,true,false);
  const base=b.pos.length/3;
  for(let i=0;i<m.pos.length/3;i++){
    const v=i*3,joint=Math.abs(m.skin[v]),k=Math.sign(m.skin[v]);
    let u=m.pos[v],y=m.pos[v+1],d=-m.pos[v+2];
    if(joint===2){
      const v=y;y=1.174-d-.055*(v-.47);d=.864-v;
    }else if(joint===3||joint===6){
      d+=.408;y+=.719;
    }else{
      if(driver&&joint===4){
        const turn=clamp((1.391-y)/.581);
        d+=.307*turn;
        y+=.461*turn*turn;
        u+=k*.028*turn;
      }
      y+=.331;
    }
    b.use(m.detail[v],m.detail[v+1]).v([x+u*size,y*size+lift,z+d*size],m.tex[i*2],m.tex[i*2+1],
      [m.tint[v]*.804,m.tint[v+1]*.842,m.tint[v+2]*.865]);
  }
  for(const i of m.indices)b.indices.push(base+i);
}
const seated=cabinRider;
export function cityBus(b,up,number,kit,axle){
  const paint=rgb(number===102?0x1579b9:0x137d78),{verts,indices}=kit.get('citybus');
  const base=b.pos.length/3;
  for(let i=0;i<verts.length;i+=8){
    const mat=verts[i+3],c=[verts[i+5],verts[i+6],verts[i+7]];
    if(mat===MAT.car)for(let j=0;j<3;j++)c[j]*=paint[j];
    b.use(mat,verts[i+4]).v([verts[i],verts[i+2],-verts[i+1]],0,0,c);
  }
  for(const i of indices)b.indices.push(i+base);
  for(const k of [-1,1]){
    for(const z of [-2.911,2.388])axle(b,k*1.284,.454,z,.456,k);
    const front=k>0;
    const z=front?4.728:-4.728;
    sign(b,lineKey(number,up),[0,2.403,z],1.842,.379,-k,true,2.28);
    sign(b,'黄车牌',[0,.435,front?4.816:-4.802],.471,.134,-k,true,.214);
    b.use().box(1.212*k,2.352,.032,.062,.353,1.134,trim);
    sign(b,lineKey(number,up),[1.246*k,2.21,.032],1.079,.274,-k,false,2.44);
    sign(b,'公交车身',[1.254*k,.809,.692],1.448,.292,-k,false,.127);
    const a=.488*k;
    line(b.use(),[a-.22,1.197,4.741],[a-.012,1.572,4.744],.019,trim,6);
    line(b,[a-.319,1.521,4.742],[a+.348,1.645,4.726],.016,trim,5);
  }
  doors(b,false);
  for(let i=0;i<21;i++){
    const p=j=>[-.624+.271*Math.sin(j*TAU/21),1.493+.177*Math.cos(j*TAU/21),3.786+.133*Math.cos(j*TAU/21)];
    line(b.use(),p(i),p(i+1),.023,trim,5);
  }
  line(b,[-.628,1.082,4.109],[-.624,1.489,3.779],.058,trim,7);
  b.use().box(-.628,1.491,3.786,.213,.157,.136,0x323a41);
  b.box(-.628,1.421,4.047,.563,.154,.362,trim);
  for(let j=0;j<7;j++)b.use(MAT.lit,.476).box(-.868+j*.081,1.462,3.862,.043,.019,.034,j%3?0xa1c4cc:0xf79863);
  for(let j=0;j<5;j++)b.use(MAT.metal).box(-.78+j*.29,1.361,4.289,.194,.019,.073,0x181d21);
  b.use().box(.401,1.991,3.092,.24,.216,.061,trim);
  b.use(MAT.lit,.62).box(.401,1.992,3.134,.188,.172,.036,0x639197);
  b.use(MAT.metal).box(.401,1.864,3.096,.056,.148,.052,trim);
  b.use().box(-.596,2.259,4.278,.373,.143,.116,trim);
  b.use(MAT.metal).box(-.591,2.251,4.196,.321,.103,.049,0x8fa7ae);
  b.use().box(-.592,2.423,4.281,.048,.286,.036,trim);
  seated(b,1,-.628,3.482,true);
  seated(b,number===102?7:5,-.876,1.689);
  seated(b,9,.873,.891);
  seated(b,number===102?11:15,-.476,-1.476);
  seated(b,4,.438,-3.818);
}

