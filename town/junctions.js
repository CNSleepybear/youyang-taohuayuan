import {rng,mix} from '../dayou/mesh.js';
import {MAT,PAVE,tint,cable,leaves} from './mesh.js';
import {fork,sideA,sideY,sideS,returnWidth,corners} from './branch-plan.js';
import {tile,sign} from './signs.js';
import {display} from './shops.js';
import {shadeTree} from './props.js';
import {insert} from './kit.js';
import {hillsideForest} from './upland.js';

// Work in cross-street coordinates. A shared section keeps the asphalt,
// pavement, retaining walls and walkable grade together through the bends.
const point=(t,d,u,h=0)=>[sideA(t,d),sideY(t,d)+h,sideS(t,d)+u];
function pave({wet,b,far},t){
  const {lane,side}=t,main=t===fork,full=main||t.id==='mail';
  const laneInk=main?0x414246:t.id==='bell'?0x696765:0x54534d;
  const length=t.end+37;
  for(let i=0;i<length;i+=1){
    const d=6.32+i,e=d+1;
    const quad=(m,p,q,l,r,h,c)=>m.quad(point(t,d,p,h),point(t,e,q,h),point(t,e,r,h),point(t,d,l,h),c,.44,Math.abs(p-l)*.35);
    quad(wet.use(PAVE.street,1),-lane,-lane,lane,lane,0,laneInk);
    for(const k of [-1,1]){
      const l=lane*k,a=returnWidth(t,d)*k,z=returnWidth(t,e)*k;
      if(e>11.8){
        const v=Math.max(11.8,d);
        wet.use(PAVE.track).quad(point(t,v,l,.13),point(t,e,l,.13),point(t,e,z,.13),point(t,v,a,.13),0xa39f95);
        b.use(MAT.waterStone).quad(point(t,v,l,-.073),point(t,e,l,-.073),point(t,e,l,.13),point(t,v,l,.13),0x928d84);
        quad(wet.use(PAVE.kerb),l,l,l+k*.154,l+k*.154,.138,0xbbb4a4);
        if(main)quad(wet.use(PAVE.tactile),l+k*1.57,l+k*1.57,l+k*1.85,l+k*1.85,.144,0xbf9d56);
        if(d>22){
          b.use(MAT.rail).quad(point(t,d,a,-3.3),point(t,e,z,-3.3),point(t,e,z,.121),point(t,d,a,.121),0x797871,.34,1.008);
        }
      }
      if(d>11.3&&t.id!=='bell')quad(wet.use(PAVE.mark),l-k*.42,l-k*.42,l-k*.311,l-k*.311,.013,0xc6c2b7);
      if(full&&d>13)quad(wet.use(PAVE.mark),.061*k,.061*k,.169*k,.169*k,.014,0xe2ac4b);
      if(!far&&main&&i%9<4&&d>14)quad(wet.use(PAVE.mark),l*.518,l*.518,l*.537,l*.537,.014,0xd7d1c1);
    }
    if(!full&&t.id!=='bell'&&d>10&&i%7<3)quad(wet.use(PAVE.mark),-.054,-.054,.054,.054,.016,0xe4c182);
  }
  for(let i=0;i<2*lane-.3;i+=1.005){
    wet.use(PAVE.mark).flat(t.road+side*8.47,.785,t.s-lane+.546+i,2.59,.466,0xc9c8c1);
  }
  if(full){
    wet.use(PAVE.mark).flat(sideA(t,10.93),.785,t.s+side*lane*.49,.212,lane*.852,0xcecdbf);
  }
}

function frontage(b,r,far,t,k,d,e,n,id){
  const side=k*t.side,y=sideY(t,e)+.166;
  const palette=[0xd8d6cc,0xac9880,0xc9beb1,0xcac8bc,0xabb4b4,0xab826b];
  const c=palette[id%palette.length],w=e-d,top=3.672+3.034*n;
  // A rectangular building spans the chord. Bending the wall through the
  // centre sample would punch its own storefront through the shop signs.
  const edge=x=>sideS(t,x)+k*(returnWidth(t,x)+.264);
  const left=edge(d),right=edge(e);
  b.rigid((left+right)/2,Math.max(2,Math.abs(right-left)/2));
  const at=(q,h,v=0)=>{
    const m=side===1?q:1-q,x=mix(d,e,m);
    const u=mix(left,right,m)+k*v;
    return [sideA(t,x),y+h,u];
  };
  const strip=(l,r,h,H,v)=>[at(l,h,v),at(r,h,v),at(r,H,v),at(l,H,v)];
  const band=(h,H,v,mat,ink)=>b.use(mat).quad(...strip(0,1,h,H,v),ink,w*.381,(H-h)*.381);
  const depth=10.124;
  band(-3.36,3.677,0,MAT.roughcast,c);
  band(3.626,top,.092,MAT.tile,tint(c,.883));
  const end=(u,h,H,from,to)=>[at(u,h,from),at(u,h,to),at(u,H,to),at(u,H,from)];
  for(const u of [0,1]){
    b.use(MAT.grain).quad(...end(u,-2.71,top+.191,-.032,depth),c,3.227,top*.26);
    b.use(MAT.windows).quad(...end(u,3.665,top,-.041,depth*.86),c,.75,.25*n);
    b.use(MAT.tile).quad(...end(u,0,top+.291,-.298,.1),c,.11,top*.42);
  }
  b.use(MAT.grain).quad(at(0,top,-.336),at(1,top,-.336),at(1,top,depth),at(0,top,depth),0x98927d,w*.286,2.3);
  band(top-.101,top+.272,-.331,MAT.tile,0xaba495);
  band(top+.232,top+.412,-.431,MAT.metal,id%2?0x5b7684:0x525754);
  const cells=Math.max(2,Math.round(w/3.47));
  for(let i=0;i<cells;i++){
    const l=i/cells,h=(i+1)/cells,v=i%3===1?-.239:.041;
    const ink=tint(0xffffff,r(.798,.989));
    b.use(i%3===0?MAT.balcony:MAT.windows).quad(...strip(l,h,3.659,top,v),ink,.249,n*.25,.25*(id%4),.25*Math.floor(r(0,4)));
    b.use(MAT.tile).quad(...strip(l-.005,l+.017,3.496,top,-.29),c,.121,top*.496);
    if(!far&&i%3===1){
      for(let j=0;j<n;j++){
        const y=3.648+3.034*j;
        b.use(MAT.waterStone).quad(...strip(l,h,y,y+.177,-.371),c,1.17,.076);
        b.use(MAT.metal).beam(at(l,y+1.002,-.421),at(h,y+1.002,-.421),.061,.081,0x545756);
        b.use(MAT.tile).quad(...end(h,y,y+3.032,-.324,.141),c,.1,.96);
        if(j%2===0)b.use(MAT.curtain,.076).quad(...strip(l+.023,h-.016,y+.262,y+.931,-.362),0x667b7b);
      }
    }
  }
  const shops=t===fork?['水暖五金','汽修门市','早点','小卖部','正街五金','桥头副食']:['小卖部','鲜面铺','粮油门市','土家油茶汤','正街五金','副食店'];
  for(let i=0;i<2;i++){
    const label=shops[(id+i)%shops.length],l=i*.5+.008,h=l+.478;
    b.quad(...strip(l,h,-.008,2.692,-.055),0xfff9ef,...display(b,label,i,.71));
    b.use(MAT.fascia).quad(...strip(l-.009,h+.013,2.631,3.511,-.299),0x333230,1,.46);
    b.use(MAT.sign,.63).decal(...strip(l,h,2.731,3.469,-.318),0xffffff,tile(label));
    if(!far){
      b.use(MAT.metal).beam(at(l+.215,.005,-.114),at(l+.215,2.741,-.114),.086,.108,0x33393b);
      b.use(MAT.cladding).beam(at(l,2.67,-.141),at(h,2.67,-.141),.386,.089,0x827866);
      const awning=[0x664332,0x7b3327,0x326252,0x214d64][(id+i)%4];
      b.use(MAT.grain).quad(at(l,2.638,-.251),at(h,2.638,-.251),at(h,2.298,-1.243),at(l,2.298,-1.243),awning,1.478,.671);
      b.quad(...strip(l,h,2.128,2.309,-1.242),awning,1.387,.139);
      for(const u of [l,h])b.use(MAT.metal).beam(at(u,1.803,-.144),at(u,2.302,-1.193),.028,.031,0x909193);
      b.use(MAT.lit,1.34).beam(at(l+.028,2.469,-.465),at(h-.028,2.469,-.465),.062,.042,0xfde4bd);
      for(let j=0;j<2;j++){
        b.use(MAT.grain).quad(...strip(l,h,-.162*(j+1),-.161*j,-.172*j-.296),0xa7a196,1.621,.056);
        b.quad(at(l,-.161*j,-.172*j-.296),at(h,-.161*j,-.172*j-.296),at(h,-.161*j,-.172*j-.069),at(l,-.161*j,-.172*j-.069),0xb0ab9c);
      }
    }
  }
  if(!far){
    const h=4.8+r(0,1.31);
    for(let i=0;i<3;i++)cable(b.use(MAT.metal),at(.012,h-.11*i,-.641),at(1,h+.191-.11*i,-.62),.218+i*.097,.019,0x262925);
    for(const u of [.022,.971])b.pole(at(u,-.35,-.421),at(u,top,-.421),.061,.061,0x929592,7);
  }
  b.rigid();
}
function retaining(b,r,far,t,k,d,e){
  const at=(x,y,v=0)=>point(t,x,k*(returnWidth(t,x)+.148+v),y);
  for(let i=d;i<e;i+=2.3){
    const j=Math.min(i+2.3,e);
    b.use(MAT.rail).quad(at(i,-.276),at(j,-.276),at(j,2.191),at(i,2.191),0xada79b,.74,.719);
    b.use(MAT.coping).beam(at(i,2.211),at(j,2.211),.395,.219,0xbdbaad);
    b.use(MAT.coping).beam(at(i,.357,-.077),at(j,.357,-.077),.238,.369,0x8d8b79);
    leaves(b,r,at(i,2.536,.275),r(.741,1.574),far?2:8,7,[.637,.804,.607],i%3>1);
  }
  for(let i=d+1.94;i<e;i+=6.56){
    const [a,y,z]=at(i,1.826,1.541);
    shadeTree(b,r,a,z,r(5.6,8.9),far,false,y);
  }
}
function dongfeng({b,wet,far},r,t){
  for(const z of [-8.341,8.119]){
    for(let k=0;k<13;k++)wet.use(PAVE.mark).flat(t.road-5.486+.917*k,.784,t.s+z,.517,2.41,0xc9c5b8);
  }
  const [d,z]=corners[0],a=sideA(t,d),s=sideS(t,d)+z;
  b.use(MAT.metal).post(a,s,.89,5.88,.112,0x737775,.061,10);
  b.box(a,5.51,s,.119,.427,.108,0xa4a39d);
  b.box(a-2.678,5.778,s,5.779,1.756,.194,0x646e70);
  sign(b,'东风坝指路',[a-2.678,4.964,s-.111],5.724,1.671,1,true,.4);
  b.use(MAT.metal).box(a,3.449,s,.163,.787,3.684,0x898e8d);
  sign(b,'钟灵山大道东路',[a-.093,3.069,s],3.643,.749,1,false,.51);
  for(const [d,u] of corners.slice(1,4)){
    const [x,y,v]=point(t,d,u,.13);
    b.use(MAT.grain).box(x,y+.031,v,.977,.133,1.063,0x8d8b76);
    b.flat(x,y+.099,v,.824,.904,0x3f382e);
    shadeTree(b,r,x,v,r(6.11,7.967),far,false,y+.074);
  }
  const [p,q]=corners[4];
  b.rigid(t.s,13.118);
  insert(b,'moped',point(t,p,q,.143),1,1,false,.87,-1.486,[.813,.414,.378]);
  b.rigid();
}
export function junction(part,t){
  const {b,far}=part,r=rng(16-Math.round(t.s*12));
  pave(part,t);
  if(t===fork)dongfeng(part,r,t);
  const v=t.id==='fish',hill=t.id==='bell'||t.id==='hong';
  for(const side of [-1,1]){
    const wall=hill&&side<0||v&&side>0||t===fork&&side>0;
    const start=27.76;
    if(wall)retaining(b,r,far,t,side,start,t.end+10);
    else{
      const n=t===fork?4:hill?2:3;
      for(let i=0;i<n;i++){
        const l=start+i*11.31;
        frontage(b,r,far,t,side,l,l+11.263,2+Math.floor(r(1,5)),i+Math.floor(r(0,2))*2);
      }
      retaining(b,r,true,t,side,start+n*11.31,t.end+27);
    }
  }
  for(let i=0;i<3;i++){
    const d=30.66+i*(t===fork?18.12:10.453),k=t===fork?1:-1;
    const at=(u,y)=>point(t,d,k*(returnWidth(t,d)+.191-u),y);
    const [a,y,z]=at(0,0);
    b.use(MAT.metal).post(a,z,y-.09,6.919,.107,0x696c6b,.066,9);
    b.beam(at(0,6.66),at(1.023,6.991),.081,.079,0x64635b);
    b.beam(at(1.023,6.991),at(2.203,7.163),.086,.083,0x6b675e);
    b.beam(at(1.969,7.181),at(2.93,7.209),.319,.159,0x404545);
    b.use(MAT.lit,2.67).beam(at(2.081,7.104),at(2.883,7.139),.237,.051,0xffedc9);
    if(!far){
      for(const v of [1.31,1.52])b.use().post(a,z,y+v,.117,.119,0xe4b946,.119,8);
      if(i){
        const l=d-(t===fork?18.12:10.453);
        const prev=(u,h)=>point(t,l,k*(returnWidth(t,l)+.191-u),h);
        for(let j=0;j<3;j++)cable(b.use(MAT.metal),prev(.122,6.29-j*.19),at(.122,6.29-j*.19),.719+j*.164,.022,0x2f312e);
      }
    }
  }
  const main=t===fork;
  hillsideForest(b,true,{road:t.road,side:t.side,s:sideS(t,t.end+21),w:main?203:137,
    d:t.end+25,height:main?62:56,seed:1-Math.round(t.s)});
}

