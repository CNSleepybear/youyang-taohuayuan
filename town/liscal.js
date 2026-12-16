import {rng} from '../dayou/mesh.js';
import {MAT,PAVE,tint,line,leaves} from './mesh.js';
import {insert} from './kit.js';
import {sign} from './signs.js';
import {frontage} from './storefront.js';
import {opening} from './openings.js';
import {shadeTree} from './props.js';
import {hotel} from './plan.js';

// The tower behind the black podium has two narrow service stacks, AC units,
// white walls and deep window reveals. One set of proportions for both LODs.
const steel=0x646572,black=0x212431,gold=0xd6b881,white=0xd5d2cb;
function tower(b,x,s,base,far){
  const levels=17,h=levels*3.026,depth=15.45,w=29.84,at=(d,y,u)=>[x+d,y+base,s+u];
  b.use(MAT.tile).box(...at(depth*.5,h*.5,0),depth,h,w,0xd4d3cf);
  for(const k of [-1,1]){
    const u=k*(w/2+.035);
    b.use(MAT.porcelain).box(...at(depth*.5,h*.5,u),depth,h,.172,0xe1dfda);
    for(const t of [3.733,8.927,10.343,12.054]){
      const c=t>10;
      b.use(MAT.cladding).box(...at(t,h*.5,u+k*.11),c?.918:1.361,h,.18,c?0x8e8983:0xb5b8b7);
      for(let j=0;j<levels;j++){
        const z=1.067+j*3.026;
        b.use(MAT.glass,(j*11+Math.round(t))%6?.055:.492).page(...at(t,z,u+k*.235),c?.55:.713,1.323,0x706a65,-k);
        if(!far)b.use(MAT.metal).box(...at(t,z,u+k*.267),.971,.087,.271,steel);
      }
    }
    b.use().box(...at(1.21,h*.5,u),1.38,h,.424,white);
  }
  for(let col=0;col<10;col++){
    const span=w/10,u=(col-4.5)*span,shaft=col%4===2;
    const proj=col===1||col===8?.46:.043;
    if(shaft){
      b.use(MAT.cladding).box(...at(-proj,h*.5,u),.312,h,span-.143,0x8d8d82);
      for(let j=0;j<levels;j++){
        const y=j*3.026;
        b.use(MAT.glass,.123).panel(...at(-proj-.228,y+.91,u),span*.55,1.63,0x454746,1);
        if(!far){
          insert(b,'ac',at(-proj-.119,y+.058,u+.58),1);
          for(let m=0;m<4;m++)b.use(MAT.metal).box(...at(-proj-.575,y+.139+.136*m,u-.481),.256,.063,1.461,white);
        }
      }
      continue;
    }
    const ink=col%4===1?0xc6c2ba:0xdad7d4;
    if(far)b.use(MAT.windows).panel(...at(-proj,0,u),span,h,ink,1,.249,levels/4,.25*(col%4),0);
    else for(let j=0;j<levels;j++){
      const y=j*3.026;
      opening(b,(d,t,z)=>at(-proj-.312-d,y+t,u+z),1,span,3.026,(j*7+col)%16,MAT.windows,ink,true);
    }
    b.use(MAT.tile).box(...at(-.314,h*.5,u-span*.5),.762,h,.197,0xe0dedb);
  }
  b.use(MAT.grain).box(...at(depth*.5,h+.137,0),depth+.677,.413,w+.54,0xb9b8ae);
  b.use(MAT.cladding).box(...at(9.41,h+1.71,-2.1),8.842,3.374,9.334,white);
  for(const u of [-5.11,4.973])insert(b,'antenna',at(4.185,h+.341,u),1);
}

export function liscal({b,wet,far}){
  const {s,w,entry}=hotel;
  const r=rng(7112);
  const hi=23.717,lo=-w+.122,length=hi-lo,center=(hi+lo)*.5;
  const face=97.88,y0=1.517;
  b.rigid(s,w);wet.rigid(s,w);
  const at=(d,y,z=0)=>[face+d,y,s+z];
  const box=(m,c,d,y,u,width,h,len,k=0)=>b.use(m,k).box(...at(d,y,u),width,h,len,c);
  // Recess the display, leaving the doors, canopy and fretwork in the kit.
  box(MAT.grain,0x9d9288,10.462,10.783,center,17.95,21.631,length);
  const roof=22.667;
  box(MAT.tile,0x9d9693,9.17,roof-.658,center,19.866,1.154,length+.547);
  box(MAT.metal,0x9b8674,9.226,roof+.015,center,20.264,.191,length+.863);
  box(MAT.metal,black,9.226,roof-1.233,center,19.931,.23,length+.637);
  for(let j=0;j<30;j++){
    const z=lo+(j+.5)*length/30;
    box(MAT.cladding,0x7d7676,-.773,roof-.673,z-length/60,.032,1.09,.033);
  }
  // Spandrel and vision panels reflect the opposite row at different depths.
  const base=7.976,rows=12,cols=32,step=(roof-1.291-base)/rows,span=length/cols;
  box(MAT.metal,black,.673,14.417,center,1.602,14.089,length);
  for(let i=0;i<cols;i++){
    const z=lo+(i+.5)*span;
    for(let j=0;j<rows;j++){
      const y=base+j*step;
      const window=(j+1)%3!==0,light=window&&r()>.92;
      const shade=tint(light?0x997a5d:window?0x353948:0x272938,r(.91,1.12));
      b.use(MAT.reflector,light?.61:window?.13:.04).panel(...at(-.171,y,z),span-.028,step-.034,shade,1);
      if(!far&&j%3===1&&i%3===1){
        const ht=.611;
        const pt=(f,sn)=>at(-.242-f*.281,y+step-.078-f*ht,z+sn*(span*.472));
        b.use(MAT.reflector,.28).quad(pt(1,1),pt(1,-1),pt(0,-1),pt(0,1),0x73717b);
        for(const k of [-1,1])line(b.use(MAT.metal),pt(1,k),pt(0,k),.031,black,4);
        line(b.use(MAT.metal),pt(1,-1),pt(1,1),.031,steel,4);
      }
    }
    box(MAT.metal,steel,-.19,14.62,z-span/2,.052,13.369,.038);
  }
  for(let j=0;j<=rows;j++)box(MAT.metal,steel,-.187,base+j*step,center,.057,.041,length);
  // The corner of the building is turned onto the narrow uphill lane.
  box(MAT.cladding,0x999592,9.16,10.81,hi,19.03,21.637,.328);
  for(let j=0;j<4;j++){
    for(let k=0;k<3;k++){
      const x=4.756+k*5.449,y=8.862+j*3.162;
      b.use(MAT.glass,r()<.6?.13:1.87).page(...at(x,y,hi+.197),1.48,1.588,0xaa916d,-1);
      for(const dir of [-1,1])box(MAT.metal,steel,x+.731*dir,y+.794,hi+.222,.045,1.64,.091);
    }
    box(MAT.metal,steel,9.117,7.891+j*3.17,hi+.188,18.846,.055,.052);
  }
  for(let j=0;j<10;j++){
    const x=.721+j*1.798;
    b.use(MAT.glass,.822).page(...at(x,1.471,hi+.212),1.782,5.163,0x8e7354,-1);
    box(MAT.metal,black,x-.861,4.168,hi+.262,.094,5.52,.088);
  }
  box(MAT.metal,black,9.267,5.018,hi+.18,19.071,.514,.542);
  box(MAT.metal,black,9.267,7.292,hi+.18,19.071,.651,.542);
  for(const [j,label] of [...'久龍酒店'].entries())
    sign(b,'侧字'+label,at(.926,18.717-j*1.932,hi+.241),1.291,1.496,-1,true,2.174);
  // Three retail units to the left of the entrance, and a row to the right.
  const {shop}=frontage(s,0,1,.566);
  for(const [l,h,list] of [
    [lo+.111,entry-3.813,[['时光美发',11],['数码',1],['巷口理发',11],['酒店餐厅',10],['早点',6],['文具书店',7],['酒店餐厅',10]]],
    [entry+3.813,hi-.216,[['名品',3],['桥头副食',7],['银行服务',4]]]
  ]){
    const du=(h-l)/list.length;
    for(let j=0;j<list.length;j++){
      const z=l+(j+.5)*du;
      shop(b,[-z-du*.5+.086,face],[-z+du*.5-.086,face],...list[j],far,{light:.62});
      box(MAT.grain,0xaba29c,.566,4.634,z-du/2,1.726,6.315,.317);
      b.use(MAT.glass,.235).panel(...at(-.017,5.782,z),du-.32,2.19,0x52525e,1);
      box(MAT.metal,steel,-.093,6.792,z,.13,2.483,.067);
      box(MAT.metal,black,-.133,7.951,z,.217,.126,du);
      if(j%3===0&&z<entry&&!far)insert(b,'ac',at(-.261,6.018,z-1.278),1);
    }
  }
  sign(b,'球室',at(-.243,5.982,entry+6.949),5.978,1.62,1,false,.613);
  for(const k of [-1,1]){
    box(MAT.cladding,0xb6ac95,.59,4.416,entry+k*3.768,2.03,6.435,.422);
    box(MAT.grain,0x635748,-.658,1.784,entry+k*3.888,.506,.61,.592);
  }
  insert(b,'liscal',at(-.741,y0,entry),1);
  sign(b,'欢迎光临',at(-4.03,y0+3.739,entry),7.413,.434,1,false,.282);
  // Four black risers, bright anti-slip strips, shallow landing.
  box(MAT.grain,0x625a5c,-.286,1.198,center,3.549,.638,length+.041);
  for(let j=0;j<4;j++){
    const d=-3.362+j*.362,top=.9+(j+1)*.15425;
    box(MAT.grain,0x2c2b2e,d,top-.097,center,.378,.194,length+.035);
    if(!far){
      box(MAT.metal,0x9d9590,d-.154,top+.001,center,.026,.012,length+.073);
      box(MAT.metal,0x6d635e,d-.11,top+.001,center,.018,.012,length+.073);
    }
  }
  // Rail and tree pits align with the curb, outside the rigid building.
  const point=(d,z)=>at(d,.9,z);
  wet.use(PAVE.track).quad(point(-2.13,hi),point(27.39,hi),point(27.39,w),point(-2.13,w),0x88817e);
  box(MAT.grain,0xb7b59c,24.482,5.293,hi+3.824,5.706,10.646,9.484);
  box(MAT.shutter,0x63655f,21.546,2.937,hi+3.751,.243,4.163,4.832);
  for(const d of [4.832,15.373]){
    if(!far)insert(b,'moped',at(d,.91,hi+1.916),1,1,false,.86,1.91,[.35,.37,.41]);
    box(MAT.grain,0x776a56,d,.996,hi+6.515,1.761,.244,1.448);
    shadeTree(b,r,face+d,s+hi+6.515,r(7.622,9.425),far);
    if(!far)leaves(b,r,at(d,1.374,hi+6.515),1.431,6,6,[.54,.62,.422]);
  }
  tower(b,face+6.114,s+3.541,roof+.12,far);
  wet.rigid();b.rigid();
  for(let j=0;j<6;j++){
    const x=90.529,z=s+entry-5.61+2.343*j;
    b.use(MAT.metal).box(x,1.176,z,.139,.546,.127,0x1b5594);
    if(!j)continue;
    for(const y of [1.121,1.407]){
      line(b,[x,y,z],[x,y,z-2.347],.046,0xdce1d7,7);
      if(!far)for(const a of [-2.321,-.334])line(b,[x,y,z+a],[x,y,z+a+.29],.049,0x185a91,7);
    }
  }
}

