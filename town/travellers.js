// Coordinates grow into each forecourt. u increases to the right of the
// station sign, so an arrival at the east-bank station faces the other way.
import {MAT,rgb} from './mesh.js';
import {smooth} from '../dayou/mesh.js';

export function luggage(b,kit,id,near){
  const paint=rgb([0x53687a,0xAE6051,0x372d39,0x448080,0xc5aa92,0x772e38,0x5c6471][id%7]);
  const x=.376,z=.034;
  b.joint=0;
  if(!near){
    b.use(MAT.car).box(x,.325,z,.373,.493,.228,paint);
    b.use().box(x,.065,z,.299,.086,.163,0x232228);
    b.use().box(x,.844,z-.065,.171,.028,.031,0x151820);
    for(const k of [-1,1])b.use(MAT.metal).post(x+k*.073,z-.065,.563,.287,.013,0xc7c7c6);
    return;
  }
  const {verts:v,indices}=kit.get('suitcase'),base=b.pos.length/3;
  for(let i=0;i<v.length;i+=8){
    const color=[v[i+5],v[i+6],v[i+7]];
    if(v[i+3]===MAT.car)for(let j=0;j<3;j++)color[j]*=paint[j];
    b.use(v[i+3],v[i+4]).v([x+v[i],v[i+2],z-v[i+1]],0,0,color);
  }
  for(const i of indices)b.indices.push(base+i);
}

const waiting=[
  // d, u, facing from the front door, wardrobe, resting pose
  [13.19,-14.615,.786,14,'wait'],[12.961,-13.58,2.781,7,'browse'],
  [18.289,-9.63,-1.001,1,'wait'],[19.351,-9.114,2.688,4,'browse'],
  [21.146,-11.484,1.642,3,'browse'],[22.215,-12.406,2.078,12,'wait'],
  [19.688,3.212,-1.811,9,'wait'],[18.594,3.147,1.712,10,'browse'],
  [21.882,5.297,2.194,11,'browse'],[15.271,6.833,1.713,5,'wait'],
  [11.815,-4.953,-1.337,13,'browse'],[12.412,-5.907,-.714,2,'browse'],
  [22.44,10.87,1.196,6,'browse'],[14.628,10.657,2.271,8,'browse']
];
const loop=(time,span)=>time-span*Math.floor(time/span);

export function passengers(t,time,person){
  const {side,s,road}=t,south=side<0;
  function show(d,u,angle,id,pose,pace){
    const a=road+side*d,yaw=-angle+(south?0:Math.PI);
    person(a,s-side*u,yaw,south?id:(id+5)%18,pose,.907,1,pace);
  }
  for(const [d,u,yaw,id,pose] of waiting){
    if(!south&&id===9)continue;
    const dz=south?0:Math.sin(id*1.07)*.176;
    show(d+(!south&&d>17?.924:.002),u+dz,yaw,id,pose);
  }
  // The central bay leads to the pavement, clear of the canopy piers.
  // Each person comes to rest before turning around at either end.
  for(let i=0;i<3;i++){
    const from=11.476+i*.321,to=22.361-(south?.64:0)-i*.303;
    const speed=1.059+i*.076,walk=(to-from)/speed;
    const interval=walk+4.387+i*.57;
    const tick=loop(time+i*10.41+(south?2.183:6.328),interval*2);
    const back=tick>=interval,h=tick%interval;
    const d=(back?to:from)+(back?-1:1)*Math.min(h,walk)*speed;
    const u=(i-1)*1.737-.604;
    const turn=smooth(1.027,2.965,h-walk);
    show(d,u,(back?1.5:.5)*Math.PI+turn*Math.PI,[6,15,0][i],
      i===1?h>walk?'wait':'travel':h>walk?'browse':false,speed);
  }
}

export function springWalk(person){
  // A photo stop on the stone margin of the track, clear of both running lanes.
  person(29.05,-724.49,-.847,4,'photo');
  person(29.547,-721.82,-2.864,16,'browse');
  person(29.351,-722.951,-.378,0,'browse');
  person(29.153,-670.637,-1.78,7,'photo');
  person(29.586,-664.433,-1.879,3,'browse');
  person(29.344,-665.422,-.147,13,'browse');
  person(54.567,-675.277,.644,11,'photo');
  person(54.572,-670.188,2.375,4,'browse');
  person(54.718,-669.156,3.118,9,'browse');
}

