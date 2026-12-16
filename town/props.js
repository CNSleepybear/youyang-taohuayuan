import {add,rng,TAU} from '../dayou/mesh.js';
import {MAT,line,leaves,tint,gray} from './mesh.js';
import {sign} from './signs.js';
import {trunk} from './trunk.js';
import {shelter,beacon} from './busstop.js';
import {flowering,cherry} from './blossom.js';
import {insert} from './kit.js';
import {riversideTree} from './canopy.js';
import {hedge} from './bijin-bank.js';
import {bijin,absent,streetName} from './plan.js';

export const redWood=0x73372a,darkWood=0x45352c,stone=0xb4ab97,metal=0x3d4b49;
export function lantern(b,x,y,s,r=.27){
  const v=(h,w)=>[y+h*r,w*r];
  // Painted fabric, darker in the furrows. Keep the body legible in
  // daylight rather than losing all detail in a single emissive colour.
  const profile=[v(-1,.45),v(-.81,.76),v(-.4,.96),v(0,1),v(.41,.94),v(.82,.74),v(1,.46)];
  b.use(MAT.lit,.94).grid(24,6,(u,t,i,j)=>{
    const [h,rad]=profile[j],w=rad*(i%2?1:.941),warm=(i%2?.98:.637)*(.593+.42*Math.sin(t*Math.PI));
    b.v([x+w*Math.cos(u*2*Math.PI),h,s+w*Math.sin(u*2*Math.PI)],u,t,[warm,.088*warm,.019*warm]);
  });
  for(const k of [-1,1]){
    b.use().post(x,s,y+r*(k-.12),r*.26,r*.5,0x64311f);
    b.use(MAT.lit,1.45).post(x,s,y+.82*k*r,r*.092,r*.78,0xffbb42);
  }
  b.use().post(x,s,y+r,r*.79,.021,darkWood);
  b.post(x,s,y-1.88*r,r*.83,r*.127,0xd35a1a,.034);
}

export function shadeTree(b,r,a,s,height,far, willow=false,base=.87,ink=null){
  const p=[a,base,s],off=r(-.3,.3),tilt=r(-.24,.24);
  const root=add(p,[tilt,height*.275,off]);
  const shoot=add(root,[tilt*.42,height*.24,off*.29]);
  trunk(b,[[p,height*.035],[add(p,[.021,.214,-.017]),height*.0247],
    [add(p,[.46*tilt,.95,off*.37]),height*.021],[root,height*.016],[shoot,.029]],
    far?6:12,far?5:13,base+.87,.882);
  const color=ink||(willow?[.88,.94,.85]:r()>.85?[1.16,.88,.58]:[.73,.84,.76]);
  const detail=rng(Math.floor((s+a)*701));
  for(let i=0;i<(far?6:10);i++){
    const angle=i*2.4+s,f=r(.115,.39)*height;
    const u=Math.cos(angle)*f,w=Math.sin(angle)*f;
    const fork=add(root,[tilt*.42,height*.24,off*.29],i*.022/.24);
    const branch=add(fork,[u*.39,r(.07,.195)*height,w*.36]);
    const end=add(root,[u,height*(r(.4,.66)-f*.48/height),w]);
    if(!far)trunk(b,[[fork,.076],[branch,.046],[end,.012]],5,4,0,.875);
    else{
      b.use(MAT.timber).pole(fork,branch,.091,.046,0x785d48,5);
      b.pole(branch,end,.049,.016,0x775c42,4);
    }
    leaves(b,detail,end,height*(far?.317:detail(.224,.316)),far?5:12,7,color);
    if(!far){
      const twig=add(branch,[.22*u-.361*w,height*detail(.089,.217),.203*w+.36*u]);
      b.use(MAT.timber).pole(branch,twig,.042,.013,0x685741,4);
      leaves(b,detail,twig,height*.198,8,8,color);
    }
    if(willow&&!far){
      const drip=add(end,[u*.16,.03,w*.16]);
      leaves(b,detail,drip,height*.195,6,8,ink||[.84,.89,.71],1);
    }
  }
  b.use();
}
function tree({b,far,old},o,r){
  const {a,s,kind}=o;
  const willow=kind==='willow';
  if(!old){
    const d=willow?.65:.8;
    b.use().box(a,.941,s,d*1.34,.096,d*1.76,0x514e42,false);
    if(!far)for(const dir of [-1,1]){
      b.box(a+dir*d*.699,.967,s,.1,.139,d*1.83,0x908779);
      b.box(a,.967,s+dir*d*.91,d*1.5,.139,.099,0x908779);
    }
  }
  if(!old&&!willow&&(o.camphor||s<-2560&&o.road===0)){
    riversideTree(b,r,a,s,r(6.63,9.81),far,-o.side,1);
    return;
  }
  if(willow&&!old&&flowering(a,s))return cherry(b,a,s,far,a<42?1:-1);
  if(willow&&!old){
    const row=s-bijin;
    if(a<42&&(row===-23||row===-33)){
      riversideTree(b,r,a,s,row===-23?9.32:8.53,far,1,2);
      return;
    }
    if(a>42&&row<=-53&&row>=-103){
      riversideTree(b,r,a,s,7.836+1.155*Math.cos(row),far,-1,1);
      if(!far){
        for(const k of [-1,1]){
          const t=[a-.347,.911,s+.494*k],u=[a-.228,2.565,s+.074*k];
          line(b.use(MAT.metal),t,u,.038,0x4a7666,6);
          line(b,[a+.336,.927,s+.428*k],u,.034,0x687c6b,6);
        }
        b.use(MAT.metal).post(a-.197,s,2.482,.091,.199,0x434734,.196,10);
      }
      return;
    }
    const shape=row===-33&&a<42?4:row===-53&&a>42?3:row===-23&&a>42?2:Math.floor(r(0,6));
    if(shape!==2){
      const height=shape===3?r(5.26,7.1):r(6.73,11.42);
      riversideTree(b,r,a,s,height,far,a>42?-1:1,shape===0||shape===3||shape===5?1:0);
      return;
    }
  }
  shadeTree(b,r,a,s,r(5.85,8.83)*(old?1.23:1),far,willow);
}
function streetLight({b,far,old},o){
  const {a,s,side}=o;
  const dir=-side,h=old?5.63:8.47;
  b.use(MAT.metal).post(a,s,.85,h-.82,.114,old?darkWood:metal,.061,6);
  b.post(a,s,.88,.63,.195,metal,.162);
  const d=old?.83:2.58;
  b.pole([a,h-.67,s],[a+dir*d,h,s],.064,.047,metal,5);
  b.box(a+dir*d,h+.04,s,old?.51:1.09,.169,.337,0x454643);
  b.use(MAT.lit,old?1.97:5.71).box(a+dir*d,h-.061,s,old?.45:.96,.093,.295,[1,.769,.466]);
  if(!old&&!far){
    b.use().pole([a,h-1.2,s],[a+dir*1.87,h-.184,s],.032,.032,metal,4);
    b.box(a,5.74,s,.146,.112,1.96,0x484039);
    for(const k of [-1,1])lantern(b,a,5.19,s+k*.647,.317);
    b.use().box(a,3.37,s,.211,.492,.249,0x777465);
  }
  b.use();
}
export function classicLight(b,a,s){
  b.use().post(a,s,.8,3.84,.096,darkWood,.07,6);
  b.post(a,s,.84,.61,.178,stone,.148);
  b.box(a,4.19,s,.53,.106,.53,darkWood);
  b.use(MAT.lit,2.12).box(a,4.54,s,.417,.623,.417,0xffb962);
  b.use().box(a,4.9,s,.654,.163,.654,darkWood);
  b.post(a,s,4.95,.292,.371,darkWood,.065,4);
  for(const i of [-1,1])for(const j of [-1,1])b.box(a+i*.21,4.5,s+j*.21,.037,.75,.037,0x69432c);
}
export function seat(b,a,s,side){
  for(const k of [-1,1]){
    b.use().box(a,1.071,s+k*.74,.57,.34,.21,0x666457);
    b.box(a+side*.18,1.43,s+k*.74,.097,.86,.079,metal);
  }
  for(let i=0;i<4;i++)b.use(MAT.timber).box(a+side*(i*.126-.273),1.283,s,.112,.089,2.14,0xa46b37);
  for(let i=0;i<3;i++)b.box(a+side*.145,1.58+i*.124,s,.098,.106,2.14,0x8d5b32);
  b.use();
}
function roadBoard(b,o){
  const {a,s,cross,side}=o;
  b.use(MAT.metal).post(a,s,.89,5.75,.087,0x878887,.065);
  b.box(a,6.16,s,5.5,.139,.098,0x777c79);
  const p=a-side*2.64;
  b.box(p,5.89,s,4.72,1.51,.149,0x78797a);
  for(const k of [-1,1])sign(b,'路牌'+cross.name,[p,5.16,s-k*.085],4.68,1.46,k,true,.31);
  b.use().box(a,3.92,s,.139,.76,2.83,metal);
  for(const k of [-1,1])sign(b,'路牌'+streetName(a,s),[a-k*.079,3.56,s],2.78,.716,k,false,.41);
}
export {flyover} from './footbridge.js';
export function cart({b,far},o,r){
  const {a,s,i}=o;
  const fabric=[0x913930,0xb1722c,0x246360][i],ink=0x70503a;
  b.use().box(a,1.35,s,1.62,.82,3.37,ink);
  b.box(a,1.83,s,1.83,.145,3.53,0xa47a51);
  for(const side of [-1,1]){
    b.box(a+side*.76,2.18,s-1.52,.087,2.5,.092,metal);
    b.box(a+side*.76,2.18,s+1.52,.087,2.5,.092,metal);
    const x=a+side*1.37;
    b.quad([a,3.86,s-2],[a,3.86,s+2],[x,3.34,s+2],[x,3.34,s-2],fabric);
    b.box(x,3.22,s,.061,.29,4,fabric);
    b.use(MAT.lit,2.06).box(a+side*.56,3.3,s,.077,.081,2.64,0xffc77b);
    sign(b,['麻辣洋芋','碗碗米豆腐','龚滩绿豆粉'][i]||'土家油茶汤',[a-side*.849,1.18,s],3.09,.5,side,false,.46);
  }
  if(far)return;
  for(let k=-1;k<=1;k++){
    if(i===1){
      b.use(MAT.metal).post(a,s+k*.96,1.91,.43,.361,0x878581);
      b.post(a,s+k*.96,2.33,.096,.427,0xafa695,.126);
    }else{
      b.use().box(a,1.97,s+k,1.26,.131,.9,0x936b3c);
      for(let j=0;j<22;j++){
        const x=a+r(-.49,.49),z=s+k+r(-.36,.36);
        b.turn(x,z,[[2.018,.043],[2.103,.116],[2.193,.065],[2.212,0]],[0xb98d39,0x758632,0xad3826][k+1],5);
      }
    }
  }
  lantern(b,a+.84,2.97,s+1.58,.224);
}
export function fixture(chunk,o){
  const {b,old,far}=chunk,{a,s,kind,side}=o;
  if(absent(o,old))return;
  const r=rng(Math.floor(s*549+a*14));
  if(kind==='tree'||kind==='willow')tree(chunk,o,r);
  else if(kind==='hedge')hedge(b,far,o,r);
  else if(kind==='stop')shelter(chunk,o);
  else if(kind==='signal')beacon(chunk,o);
  else if(kind==='light')streetLight(chunk,o);
  else if(kind==='bankLamp'&&!old&&(s> -1265||s< -2268)){
    b.rigid(s,.987);
    insert(b,'scrolllamp',[a,.911,s],1);
    b.rigid();
  }else if(kind==='bankLamp')classicLight(b,a,s);
  else if(kind==='bench')seat(b,a,s,side);
  else if(kind==='board'&&!old)roadBoard(b,o);
  else if(kind==='vendor')cart(chunk,o,r);
}
