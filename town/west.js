// Westbound branch from Youzhou Bridge. The positions of the malls relative
// to the main road are estimated, their façades are interpretations.
import {mix,rng} from '../dayou/mesh.js';
import {alley} from './plan.js';
import {frontage} from './storefront.js';
import {MAT,line,cable,tint,leaves} from './mesh.js';
import {insert} from './kit.js';
import {sign} from './signs.js';
import {shadeTree} from './props.js';

const {at,label,strip,shop,glass,surface}=frontage(alley.s);
const beige=0xd2cdbf,gray=0x999b94,black=0x2d3536,bronze=0x69412e;
const stone=0xa7a193;
function dwellings(b,rand,far,u,d,side,n,floors,y0,red){
  const w=3.74*n,depth=13.83,h=floors*3.025;
  const paint=red?0xb88d76:0xd6d2c6;
  const main=at(u,d+depth*.5,y0+h*.5);
  b.use(MAT.tile).box(...main,depth,h,w,paint);
  for(const k of [-1,1]){
    const wall=u+w*.5*k;
    const x=at(wall+k*.026,d+depth*.5,y0);
    b.use(red?MAT.balcony:MAT.windows).page(...x,depth-.14,h,tint(0xcdc8bf,.94),-k,.982,floors*.25);
    for(const m of [0,1,2]){
      b.use(MAT.tile).box(...at(wall,d+m*depth*.5,y0+h*.5),.363,h+.26,.577,paint);
    }
    if(k===-side){
      for(let m=0;m<4;m++){
        const v=d+(m+.5)*depth/4;
        if((m%2===0)===red){
          b.use(MAT.fascia).box(...at(wall+.36*k,v,y0+h*.5),3.09,h+.28,1.06,paint);
          b.use(MAT.windows).page(...at(wall+k*.916,v,y0),2.886,h,0xdedacd,-k,.239,floors*.25,.25*m,0);
          for(const sign of [-1,1]){
            b.use(MAT.windows).panel(...at(wall+k*.612,v+sign*1.575,y0),.658,h,0xc3c0ae,sign,.061,floors*.25,.34,0);
          }
        }
      }
    }
  }
  for(let i=0;i<n;i++){
    const x=u+(i-(n-1)/2)*3.74;
    const bay=i%3===0,style=bay||i%5===1?MAT.balcony:MAT.windows;
    const v=d-(bay?1.12:.318);
    b.use(MAT.fascia).box(...at(x,mix(v,d,.5),y0+h*.5),d-v+.117,h,3.62,bay?0x756359:paint);
    b.use(style).panel(...at(x,v-.066,y0),3.48,h,0xdad5cd,-1,.244,floors*.25,(i%4)*.25,rand(0,3)|0);
    if(bay){
      for(const dir of [-1,1])b.use(MAT.cladding).box(...at(x+dir*1.739,v-.061,y0+h*.5),.31,h+.44,.152,red?bronze:beige);
    }
    if(!far)for(let j=0;j<Math.min(floors,7);j++){
      const level=y0+j*3.025;
      if(!bay&&j%3===0)insert(b,'ac',at(x-1.43,v-.172,level+.089),-1);
      if(bay){
        b.use(MAT.grain).box(...at(x,v-.074,level+.107),.637,.211,3.666,paint);
        b.use(MAT.metal).box(...at(x,v-.357,level+1.131),.052,.066,3.58,black);
        for(let m=-5;m<=5;m++)b.box(...at(x+m*.296,v-.319,level+.671),.026,.919,.036,black);
        if(rand()<.183){
          b.use(MAT.grain).box(...at(x+.433,v-.414,level+.759),.091,.841,1.369,rand()<.63?0x8c413b:0x839496);
        }
      }
    }
  }
  b.use(MAT.grain).box(...at(u,d+6.574,y0+h+.327),15.82,.73,w+1.29,red?bronze:gray);
  b.box(...at(u,d+7,y0+h+1.65),6.26,3.28,7.72,gray);
}
// The shop returns step back at the crossing. The street face and the long
// arcade have different scales and tenants.
function podium(b,r,side,far){
  const southern=side<0;
  const front=southern?13.38:14.98;
  const wall=southern?0x9b9286:0x8f5d47;
  const low=8.82,edge=12.24,top=southern?14.61:12.746;
  const corner=front+3.42;
  const span=42-edge;
  const farEdge=52.12;
  const faces=[];
  const n=5;
  for(let i=0;i<n;i++){
    const a=southern?-42+i*span/n:edge+i*span/n;
    const q=[a,front],p=[a+span/n,front];
    const key=southern?['净水','黄金','萝布仓储','重庆银行','重庆银行'][i]:['数码','优选','同春堂','摆手老火锅','文具书店'][i];
    shop(b,q,p,key,southern?1:[4,5,9,10,7][i],far,{banner:!southern||i<3});
    faces.push([q,p]);
  }
  const right=[edge*side,front],left=[low*side,corner];
  const chamfer=southern?[right,left]:[left,right];
  shop(b,...chamfer,southern?'24h 自助银行':'净水',4,far);
  faces.push(chamfer);
  const names=southern?['24h 自助银行','钟多眼镜','老城修表','酉州八大碗','酉城照相馆','家纺']:['酉水豆腐鱼','数码','桃源果行','三姐烧烤','巷口理发','优选'];
  for(let i=0;i<6;i++){
    const point=f=>[side*low,mix(corner,farEdge,f/6)];
    const pair=southern?[point(i),point(i+1)]:[point(i+1),point(i)];
    shop(b,...pair,names[i],[10,4,8,6,11,5][i],far);
    faces.push(pair);
  }
  for(const [left,right] of faces){
    const p=left,q=right;
    // The horizontal ribbons are returned around the chamfer.
    strip(b,p,q,5.173,.429,1.43,beige,MAT.cladding);
    strip(b,p,q,8.481,.826,1.16,wall,MAT.fascia);
    strip(b,p,q,top-.339,.673,1.536,wall,MAT.cladding);
    const start=[p[0],p[1]],end=[q[0],q[1]];
    glass(b,start,end,5.31,8.227,far,.94);
    glass(b,start,end,8.78,top-.433,far,.69);
    if(far)continue;
    const span=Math.hypot(q[0]-p[0],q[1]-p[1]);
    for(let j=0;j<3;j++){
      const a=(q[1]-p[1])/span,d=-(q[0]-p[0])/span;
      const x=mix(p[0],q[0],j/3)+a*.14,z=mix(p[1],q[1],j/3)+d*.14;
      b.use(MAT.metal).beam(at(x,z,5.25),at(x,z,top),j?.12:.294,j?.12:.314,j?0x838582:beige);
      if(j===0)b.use(MAT.grain).box(...at(x,z,2.98),.355,4.28,.351,beige);
    }
  }
  if(southern){
    strip(b,[-24.2,front-.337],[-12.21,front-.337],4.212,1.376,.726,beige);
    label(b,'重庆银行',[-24.11,front-.709],[-12.21,front-.709],3.583,1.25,.54);
    for(let i=0;i<2;i++){
      const u=-19.912+i*1.51;
      b.use(MAT.cladding).box(...at(u,front-.12,1.913),.47,1.882,1.312,0x8e979c);
      b.use(MAT.glass,.32).panel(...at(u,front-.362,1.93),.557,.457,0x51807b,-1);
      b.use().box(...at(u,front-.416,1.78),.324,.07,.696,0xc5bdb7);
      b.use(MAT.metal).box(...at(u,front-.36,1.56),.053,.062,.466,black);
      if(!far)for(let j=0;j<3;j++)b.box(...at(u-.414,front-.37,1.983+j*.134),.043,.051,.081,0x5f5854);
    }
    strip(b,[-36.14,front-.21],[-17.86,front-.21],10.68,3.46,.964,0x694031,MAT.fascia);
    if(b.kit.has('huisheng'))insert(b,'huisheng',at(-27,front-.735,10.71),-1);
    else label(b,'汇升广场',[-33.73,front-.722],[-20.26,front-.722],9.44,2.53);
  }else{
    strip(b,[13.94,front-.2],[31.57,front-.2],9.351,3.31,1.112,0x785238,MAT.fascia);
    if(b.kit.has('yashen'))insert(b,'yashen',at(22.71,front-.782,9.358),-1);
    else label(b,'亚伸广场',[16.12,front-.837],[29.39,front-.837],8.092,2.514);
    strip(b,[13.94,front-.77],[31.57,front-.77],5.491,.125,2.04,0x49606a,MAT.curtain,.105);
    for(let i=0;i<11;i++)b.use(MAT.metal).box(...at(14.22+i*1.688,front-.948,5.56),2.19,.132,.093,0xa6a79c);
  }
  // Dense return to the existing apartments, kept behind the shop displays.
  b.use(MAT.fascia).box(...at(side*26.621,(front+farEdge)/2+.97,top*.5),farEdge-front-2.142,top-.15,30.6,wall);
  b.box(...at(side*30.58,55.67,top*.425),11.54,top*.85,22.83,wall);
  const rows=southern?[14,20]:[14,17];
  const row=southern?front+3.937:front+15.941;
  dwellings(b,r,far,side*27.71,row,side,7,rows[0],top-.12,!southern);
  dwellings(b,r,far,side*25.35,row+17.603,side,7,rows[1],top-.12,!southern);
  if(!southern){
    const topY=top-.12+3.025*rows[0]+.688;
    insert(b,'yashenroof',at(27.716,row-.631,topY+2.412),-1);
    for(const y of [topY+.111,topY+2.364])b.use(MAT.grain).box(...at(27.711,row+.724,y),3.207,.359,25.994,gray);
    for(let n=0;n<=12;n++){
      b.use(MAT.grain).box(...at(27.713+(n-6)*2.129,row-.613,topY+1.218),.41,2.499,.397,gray);
    }
  }
  for(let j=0;j<3;j++){
    const depth=18.7+j*9.6;
    b.use(MAT.grain).box(...at(side*4.65,depth,.971),1.176,.142,1.051,0x655d50);
    shadeTree(b,r,-depth,alley.s+side*4.65,r(4.71,6.01),far);
  }
}
export function commerce(b,far,t){
  const r=rng(200705);
  b.rigid(t.s,t.w);
  for(const side of [-1,1]){
    podium(b,r,side,far);
    b.use(MAT.grain).box(...at(side*3.87,28.676,.838),44.71,.154,.111,beige);
    if(side<0)for(let j=0;j<6;j++)b.use().flat(-10-j*6,.781,alley.s,2.31,.11,0xccccbd);
    const d=18.7+3*9.6;
    b.use(MAT.metal).post(-d,alley.s+side*4.65,.91,5.16,.074,black,.047);
    b.box(...at(4.44*side,d,6.04),.19,.112,.89,black);
    b.use(MAT.lit,2.03).box(...at(4.11*side,d,5.974),.21,.032,.506,0xfcd898);
    b.use(MAT.block).page(...at(18.66*side,57.21,.544),11.48,4.916,stone,side,8.24,9.3);
    for(let i=0;i<3;i++){
      const p=at(18.27*side,53.753+i*3.35,.934);
      shadeTree(b,r,p[0],p[2],r(6.18,9.72),far);
      if(!far)leaves(b,r,at(18.09*side,53.87+i*3.35,1.68),1.578,14,7,[.74,.91,.58]);
    }
  }
  // Separate fibre runs and drooping feeders, anchored at both ends.
  if(!far){
    for(let i=0;i<5;i++){
      b.use(MAT.metal);
      cable(b,at(-8.83,46.3+.14*i,10.47+.206*i),at(8.92,41.88+i*.31,9.63+.171*i),1.07+.093*i,.016+i*.002,0x28272a);
    }
    for(const dir of [-1,1]){
      const q=at(dir*7.11,51.231,8.49);
      b.use(MAT.grain).post(q[0],q[2],.92,8.01,.142,gray,.116,8);
      b.use(MAT.metal).box(...q,.16,.16,1.214,black);
      for(let k=-2;k<=2;k++){
        const u=dir*7.11+k*.214;
        b.use(MAT.glass,.03).post(q[0],alley.s+u,8.523,.183,.046,0x2f494c);
        cable(b,at(u,51.23,8.67),at(dir*(8.52+k*.187),63.16,9.12+k*.091),.43+.096*(k+2),.02,0x332d27);
      }
    }
    for(const side of [-1,1]){
      for(let j=0;j<4;j++){
        const x=side*7.61,d=24.9+j*1.16+(side>0?6:0);
        insert(b,'moped',at(x,d,.913),-1,1,false,1,-side*1.73+j*.161,[.86-j*.161,.69-j*.131,.63]);
      }
    }
  }
  const signX=-5.11;
  b.use(MAT.metal).post(-13.42,t.s+signX,.9,4.57,.073,gray);
  b.box(...at(signX,13.42,4.667),.152,.918,3.579,black);
  sign(b,'酉州路',at(signX,13.331,4.263),3.474,.828,-1,false,.48);
  sign(b,'酉州路',at(signX,13.51,4.263),3.474,.828,1,false,.48);
  b.rigid();
}



