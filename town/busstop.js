import {MAT,line} from './mesh.js';
import {sign,tile,signColumns} from './signs.js';

const blue=0x164267,steel=0x4a5557,zinc=0x929da1;
export function shelter({b,far},{a,s,side,stop}){
  const label='站点'+stop.index,route=side<0?'公交下':'公交上';
  const at=(u,y=0,d=0)=>[a-side*d,y,s+side*u];
  b.rigid(s,3.7);
  for(const u of [-3.02,-.83,1.04,3.02]){
    b.use(MAT.metal).post(a,s+side*u,.886,2.724,.061,steel,.058,9);
    b.post(a,s+side*u,.895,.28,.117,zinc,.081,9);
    b.beam(at(u,3.44,-.311),at(u,3.64,1.068),.062,.069,zinc);
    b.beam(at(u,3.031),at(u,3.609,.823),.07,.067,steel);
  }
  b.use(MAT.metal).box(...at(0,3.715,.37),1.69,.147,6.54,blue);
  b.box(...at(0,3.816,.37),1.72,.069,6.571,zinc);
  for(const k of [-1,1]){
    b.box(...at(0,3.659,.375+k*.86),.071,.254,6.566,blue);
    b.use(MAT.lit,.76).box(...at(0,3.587,.375+k*.86),.097,.026,6.582,0xcbdcd3);
    b.use(MAT.glass,.11).panel(...at(1.826*k,1.644),1.995,1.01,0x42544c,side);
    b.use(MAT.metal).box(...at(.17,2.281),.096,1.294,1.742,0x626d65);
    sign(b,label,at(.118,2.42,k*.068),1.663,.43,k*side,false,.486);
    sign(b,route,at(.118,1.881,k*.069),1.66,.497,k*side,false,.39);
    if(!far){
      b.use(MAT.metal).box(...at(.118,1.771,k*.074),.042,.061,1.624,zinc);
      for(const u of [-2.714,-1.3,1.32,2.68]){
        b.use(MAT.metal).box(...at(u,1.151,k*.12),.056,.51,.063,zinc);
      }
      for(const t of [-1,0,1])b.use(MAT.timber).box(...at(1.96*k,1.393,t*.15),.14,.068,1.86,0x786048);
    }
  }
  for(const u of [2.048,-1.95]){
    b.use(MAT.metal).box(...at(u,2.659),.086,.065,1.972,zinc);
    b.box(...at(u,1.639),.086,.065,1.972,zinc);
    b.use(MAT.lit,.847).box(...at(u,3.628,.412),.14,.039,1.74,0xfff3db);
  }
  for(const k of [-1,1]){
    b.use(MAT.metal).box(...at(k*3.113,3.365,.348),1.466,.43,.156,blue);
    sign(b,label,at(k*3.197,3.211,.348),1.388,.339,-k*side,true,.613);
  }
  b.rigid();
}
export function beacon({b,far},{a,s,side,dir,i,road}){
  const ink=0x192527,white=0xebebe2;
  b.use(MAT.metal).box(a,2.416,s,.31,3.169,.294,ink);
  b.box(a,1.042,s,.413,.287,.38,0x373c37);
  b.box(a,4.013,s,.366,.049,.364,steel);
  const [dx,dy,dw,dh]=tile('计时'),[px,py,pw,ph]=tile('过街灯');
  const cu=.1/signColumns,ix=dx-.008/signColumns,ip=px-.008/signColumns;
  const face=(mode,y,w,h,rect,shift=0)=>{
    b.use(MAT.countdown,i+10*mode).face([a-side*.164,y,s-side*shift],w,h,white,side,rect);
  };
  face(2,3.571,.297,.308,[ip+.002,py,.25/signColumns-.004,ph]);
  for(let j=0;j<2;j++)face(j,3.212,.142,.239,[ix+.00036,dy,cu-.00072,dh],(j-.5)*.14);
  if(!far)for(let j=0;j<4;j++)face(3,2.835-j*.292,.215,.229,[ip+.500/signColumns+j*pw/8+.0015,py,pw/8-.001,ph]);
  if(!road&&i===1&&side>0){
    // Low street sign next to the luminous column in the Yuzhu Road photo.
    const x=8.313,z=s+dir*1.57;
    b.use(MAT.metal).post(x,z,.887,2.61,.038,zinc);
    b.box(x,3.229,z,.079,.535,1.683,zinc);
    for(const k of [-1,1])sign(b,'玉柱路口',[x-.054*k,2.981,z],1.651,.492,k,false,.14);
  }
  if(side!==dir)return;
  const dark=0x293b40;
  b.use(MAT.metal).post(a,s,3.988,3.49,.091,steel,.061,9);
  const aim=road+dir*3.27;
  line(b,[a,7.348,s],[aim-dir*.38,7.348,s],.052,steel);
  line(b,[a,6.921,s],[aim+dir*.49,7.348,s],.043,steel);
  b.box(aim,6.743,s,.457,1.328,.241,dark);
  for(let j=0;j<3;j++){
    const y=7.167-.421*j;
    b.use(MAT.metal).box(aim,y+.177,s-dir*.243,.411,.041,.32,ink);
    b.disk(aim,y,s-dir*.128,.178,0x090e0d,dir,16,2);
    b.use(MAT.countdown,i+10*(4+j)).disk(aim,y,s-dir*.149,.141,white,dir,16,2);
  }
  b.use();
}

