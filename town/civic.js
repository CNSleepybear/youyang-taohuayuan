import {rng,TAU} from '../dayou/mesh.js';
import {MAT,tint,line,leaves} from './mesh.js';
import {shadeTree,lantern,classicLight,seat,redWood,stone,metal} from './props.js';
import {artKey,sign,trades} from './signs.js';
import {tenants} from './merchants.js';
import {insert} from './kit.js';
import {opening} from './openings.js';
import {bijin,clinicVans} from './plan.js';
import {commerce} from './west.js';
import {supermarket} from './jiahui.js';
import {display} from './shops.js';
import {cornerPark} from './garden.js';
import {coach} from './coach.js';
import {campus} from './campus.js';
import {tower,hillsideForest} from './upland.js';
import {hillside} from './hillside.js';

const skins={
  station:[0xc2c4c1,0x356475,0x304955],
  mall:[0x988476,0x6b2022,0x304555],
  post:[0xc9c7ad,0x25614f,0x4e635a],
  market:[0xa89882,0x683825,0x363e3c],
  park:[0xbfb5a3,0x40352e,0x3d4c50]
};
function arcade(b,a,y,s,w,h,side,id,brightness=.55){
  const bands=[[.758,.989],[.505,.743],[.262,.481],[.005,.235]];
  const [v,top]=bands[id];
  b.use(MAT.arcade,brightness).panel(a,y,s,w,h,0xffffff,side,.988,top-v,.006,v);
}
function wing(b,r,far,a,s,w,side,levels,type,setback=0){
  b.rigid(s,w/2);
  const [wall,rim,glass]=skins[type]||skins.park;
  a+=side*setback;
  const floor=type==='station'?4.22:3.35,top=5.13+levels*floor;
  const depth=type==='post'?6.1-setback:13,steps=Math.ceil(w/3.6),unit=w/steps;
  const housing=type==='garden'||type==='park'||type==='market';
  const at=(d,y,z=0)=>[a-side*d,y,s+z];
  b.use(type==='mall'?MAT.fascia:MAT.tile).box(...at(-depth*.5,top*.5),depth,top,w,wall,false);
  if(type==='post'){
    b.use(MAT.windows).panel(...at(-depth-.071,4.97),w,top-5,0xe2e4da,-side,steps/4,levels/4);
    b.use(MAT.shutter).panel(...at(-depth-.061,.88),w,3.62,0x858e85,-side);
    b.use().box(...at(-depth-.165,4.68),.68,.56,w,0x28634c);
    if(!setback)sign(b,artKey('邮政局'),at(-depth-.55,3.82),8.76,1.37,-side,false,.51);
    for(let j=0;j<steps;j++){
      b.use(MAT.tile).box(...at(-depth,2.72,(j+.5)*unit-.5*w),.394,3.66,.298,wall);
    }
    for(const k of [-1,1]){
      b.use(MAT.windows).page(...at(-depth/2,5.09,k*(w/2+.056)),depth,top-5.12,0xeae9dc,-k,.5,levels*.25);
      b.use(MAT.tile).box(...at(-depth*.5,4.8,k*w*.5),depth+.11,.371,.376,rim);
    }
  }
  b.use().box(...at(.21,top-.22),.62,.4,w+.39,rim);
  b.box(...at(.34,top+.12),.92,.23,w+.57,stone);
  for(let j=0;j<levels;j++){
    const y=5.13+floor*j;
    if(housing){
      const passage=type==='market',other=type==='garden';
      b.use(other?MAT.balcony:MAT.windows).panel(...at(.081,y),w-.08,floor,0xe4dac7,side,steps/4,.25,
        Math.floor(r(0,4))*.25,j%4*.25);
      for(let i=0;i<steps;i++){
        const z=unit*(i+.5)-w*.5;
        if(!passage&&i%3!==1)continue;
        b.use(MAT.fascia).box(...at(.44,y+.089,z),1.21,.247,unit,other?0xbba697:0xb0b1a1);
        b.use(MAT.metal).box(...at(.951,y+1.16,z),.081,.063,unit,metal);
        if(!far){
          for(let j=0;j<9;j++)b.panel(...at(.94,y+.192,z+unit*(j/9-.5)),.039,.965,metal,side);
          if((j+i)%3===0)leaves(b,rng(i+j*29),at(.79,y+.81,z+.7),.82,8,8,[.78,.97,.78]);
        }
      }
    }else if(type==='mall'){
      b.use(MAT.curtain,.29).panel(...at(.158,y+.28),w-.17,floor-.29,glass,side);
      for(let i=0;i<=steps*2;i++)b.use(MAT.metal).box(...at(.218,y+floor*.55,unit*i*.5-w*.5),.153,3.11,.074,0x676e76);
      b.use(MAT.cladding).box(...at(.314,y+.258),.58,.38,w+.313,0xb7ac9c);
    }else if(far)b.use(MAT.glass,.12).panel(...at(.058,y+.47),w-.98,floor-1.32,glass,side);
    else for(let i=0;i<steps;i++){
      const z=unit*(i+.5)-w*.5;
      const lit=r()>.65;
      const c=lit?0xd8c495:glass;
      b.use(MAT.glass,lit?r(.32,.9):r(.015,.061)).panel(...at(.06,y+.47,z),unit-.46,floor-1.29,c,side);
      b.use().box(...at(.098,y+floor*.5-.11,z),.12,floor-1.11,.1,0x6b7874);
      b.box(...at(.096,y+floor-1.47,z),.104,.091,unit-.38,0x81908b);
    }
    b.use().box(...at(.181,y+.217),.49,.215,w+.21,j%4===0?rim:wall);
  }
  for(let i=0;i<=steps;i+=3){
    const z=w*(.5-i/steps);
    b.use().box(...at(.19,top*.5,z),.64,top,.48,rim);
  }
  const group=Math.max(1,Math.round(w/(housing?5.45:14.76)));
  const shop=type==='station'?0:type==='post'?1:2;
  const first=Math.floor(rng(Math.floor(s*913))(0,trades.length));
  for(let i=0;i<group;i++){
    const z=w/group*(i+.5)-w*.5;
    if(housing){
      const {name,shop:key}=tenants[(first*5+i*31)%tenants.length],span=w/group;
      b.panel(...at(.102,.93,z),span-.13,3.01,0xfff9e7,side,...display(b,name,key,.81));
      b.use(MAT.timber).box(...at(.38,4.36,z),.87,1.054,span,rim);
      sign(b,name,at(.844,3.861,z),span-.059,.96,side,false,.69);
      b.use(MAT.metal).box(...at(.71,3.778,z),1.83,.122,span,metal);
      b.use(MAT.lit,1.14).box(...at(.96,3.702,z),.084,.049,span*.81,0xffd99d);
      for(const k of [-1,1])b.use().box(...at(.173,2.384,z+span*.238*k),.068,2.98,.081,metal);
    }else{
      arcade(b,...at(.142,.91,z),w/group-.09,3.85,side,shop,.74);
      if(!far&&type!=='station')for(let k=-3;k<=3;k++){
        b.use(MAT.metal).box(...at(.232,2.67,z+k*w/group/7),.115,3.67,.092,metal);
      }
    }
    if(!far)b.use().box(...at(.19,2.64,z-w/(2*group)),.421,3.89,.31,0x716f65);
  }
  if(!housing)b.use().box(...at(.61,4.69),1.42,.52,w+.11,rim);
  if(type==='market'||type==='garden'){
    b.use(MAT.roof).quad(at(-4,top+2,-w/2),at(-4,top+2,w/2),at(2,top,w/2),at(2,top,-w/2),0x575d60,w*.36,1.86);
    b.use(MAT.timber).box(...at(1.91,top-.08),.286,.28,w+.26,redWood);
    if(!far)for(let i=0;i<steps;i++)lantern(b,a-side*1.91,top-.81,s+(i+.5)*unit-w/2,.269);
  }
  b.rigid();
  return top;
}
function park(b,r,far,t){
  const {s,side,road,d,kind}=t;
  const x=road+side*(11+d*.54),garden=kind==='garden';
  for(let i=0;i<3;i++){
    const k=5.51-i*.26;
    b.use(MAT.grain).turn(x,s,[[.896+i*.18,k],[1.055+i*.18,k],[1.062+i*.18,.01]],i===2?0x585d36:0xb3aea1,26,1.37);
  }
  for(let i=0;i<16;i++){
    const a=i/16*TAU,at=[x+Math.cos(a)*4.04,1.72,s+Math.sin(a)*5.96];
    leaves(b,r,at,.84,far?2:7,7,i%3?[.61,.94,.56]:[1.87,.58,.37]);
    if(!far)b.use(MAT.lit,.84).post(at[0],at[2],1.29,.24,.096,0xfbe7ad);
  }
  if(garden){
    shadeTree(b,r,x,s,11.3,far,true,1.38);
    for(let i=0;i<10&&!far;i++){
      const a=i/10*TAU;
      const dx=Math.cos(a)*2.47,dz=Math.sin(a)*2.43,h=4.31+r(0,.61);
      lantern(b,x+dx,h,s+dz,.29);
      line(b.use(),[x,5.831,s],[x+dx,h+.442,s+dz],.012,0x493628);
      line(b,[x+dx,h+.422,s+dz],[x+dx*1.278,6.56,s+dz*1.267],.008,0x48372f);
    }
  }else{
    // Three bronze petals, each a twisted taper rather than a flat cutout.
    for(let k=0;k<3;k++){
      const a=k/3*TAU;
      const p=t=>[x+(.6+t*1.56)*Math.cos(a+t*2.51),1.44+t*6.09,s+(.6+t*1.56)*Math.sin(a+t*2.51)];
      for(let j=0;j<16;j++){
        const width=i=>.064+.54*Math.sin(Math.PI*i/16);
        b.use(MAT.metal).pole(p(j/16),p((j+1)/16),width(j),width(j+1),0xc59653,7);
      }
    }
  }
  const a=x-side*5.21;
  b.use(MAT.grain).box(a,1.86,s,.58,1.31,5.46,0x504538);
  sign(b,artKey(t.name),[a-side*.306,1.32,s],5.21,1.09,side,false,.48);
}

// The three pale blocks enclose a planted courtyard. Dark glazed ends face
// the street, with the lower outpatient awning connecting the side wings.
function hospital(b,r,far,t){
  const {s,side,w}=t,a=side*(11+t.d);
  const at=(x,y,z=0)=>[a+x,y,s+z];
  b.rigid(s,w);
  insert(b,'clinic',[a,0,s],side);
  for(let i=-1;i<=1;i++)arcade(b,...at(-35.94,.91,i*11.98),11.97,3.81,side,1,.78);
  sign(b,'住 院 部',at(-35.83,3.78),8.8,1.14,side,false,.62);
  for(const [x,z] of clinicVans){
    insert(b,'ambulance',at(x,.9,z),side,1,false,1,Math.PI/2);
    for(const k of [-1,1]){
      b.use(MAT.metal).panel(...at(x+k*.994,1.708,z-.993),1.68,.18,0xb61611,-k);
      sign(b,'急救车',at(x+k*.997,2.189,z-.977),1.83,.359,-k,false,.081);
      sign(b,'号牌急救',at(x,1.241,z+k*2.645),.443,.137,-k,true,.14);
    }
  }
  for(const k of [-1,1]){
    const z=k*12.87;
    b.use(MAT.grain).box(...at(-16.46,1.123,z),26.8,.514,7.98,stone);
    b.box(...at(-16.46,1.384,z),26.54,.071,7.8,0x445032);
    for(let j=0;j<6;j++){
      const dx=5.1+j*4.52;
      shadeTree(b,r,a-dx,s+z+r(-1.6,1.6),r(5.1,9.6),far,false,1.4);
      leaves(b,r,at(-dx,1.57,z-2.43*k),2.27,far?4:15,7,[.71,.86,.51]);
      leaves(b,r,at(-dx+.8,1.749,z+2.4*k),2.3,far?3:13,7,[.58,.83,.41]);
      if(j%2===1&&!far)seat(b,a-dx,s+z-3.25*k,-1);
      b.use(MAT.metal).post(a-dx,s+z-k*3.82,1.349,2.69,.056,metal);
      b.use(MAT.lit,1.41).box(...at(-dx,4.11,z-k*3.82),.32,.216,.32,0xffd899);
    }
    // Low glazed entrance bays leave the central path open.
    arcade(b,...at(.37,.917,12.2*k),11.2,3.29,side,1,.7);
    for(let i=-4;i<=4;i++){
      b.use(MAT.metal).box(...at(.419,2.58,12.2*k+i*1.37),.11,3.324,.09,0x919a9e);
    }
    b.use(MAT.metal).box(...at(.444,3.45,12.2*k),.127,.094,11.26,0x99a3a4);
    for(let i=0;i<2;i++)b.use().box(...at(.532,2.21,12.2*k+(i-.5)*.28),.048,.61,.042,0xbfc9cb);
    for(const d of [4.54,19.66])for(let j=-2;j<=2;j++)leaves(b,r,at(.28+j*1.23,2.206,k*d),.61,far?4:11,8,[.62,.87,.48]);
    b.use(MAT.grain).box(...at(10.63,1.018,24*k),2.24,.353,6.08,stone);
    for(const dz of [-1.41,1.58]){
      shadeTree(b,r,a+10.63,s+24*k+dz,6.99+dz,far,false,1.13);
    }
  }
  b.use(MAT.grain).box(...at(10.878,1.031,6.85),1.645,.337,18.63,0xafa892);
  b.box(...at(10.878,1.333,6.85),1.561,.312,18.59,0x4e683c);
  for(let j=0;j<18;j++){
    const nearName=j>=4&&j<=13;
    leaves(b,r,at(nearName?10.411:10.78,1.53,j-1.78),nearName?.44:1.04,far?3:12,8,[.64,.81,.44]);
  }
  for(const z of [-1.29,15.1])shadeTree(b,r,a+10.69,s+z,r(4.1,5.93),far,false,1.248);
  // A low planted island breaks up the long axis near the rear lobby.
  b.use(MAT.grain).turn(a-26.08,s,[[.9,2.24],[1.428,2.24],[1.46,2.124],[1.46,.001]],0x999a95,32,1.113);
  for(let j=0;j<20;j++){
    const t=j*.05*TAU;
    leaves(b,r,at(-26.08+Math.cos(t)*1.64,1.534,Math.sin(t)*1.67),1.07,far?4:12,7,[.91,.88,.553]);
  }
  shadeTree(b,r,a-26.08,s,6.4,far,false,1.46);
  b.rigid();
}

export function civic({b,wet,far,old},t){
  const {name,s,w,d,road,side,kind}=t;
  const front=road+side*(11+d);
  const at=(x,y,z=0)=>[front-side*x,y,s+z];
  const r=rng(s*1171);
  if(old&&Math.abs(s-bijin)<202){
    b.use(MAT.grain).box(...at(-5,3.66),10,6.64,2*w,0xbcb39e);
    b.use(MAT.roof).box(...at(-5,7.08),13,.6,2*w,0x625e55);
    for(let j=-w+3;j<w;j+=3.74)b.use(MAT.glass,.11).panel(...at(.1,4.33,j),1.86,1.6,0x45382d,side);
    b.use().box(...at(.34,3.61),1.64,.57,2*w,0x413e33);
    for(let j=-w+3;j<w;j+=5.1)b.box(...at(.1,2.16,j),.24,2.6,2.4,0x644837);
    for(let j=-w+3;j<w;j+=13)shadeTree(b,r,front-side*3,s+j,r(8,11),far,true);
    return;
  }
  if(kind==='garden'){
    // Keep the hill visible to the right of the eaves from the water.
    tower(b,far,{a:-32.052,s:s-16.52,n:21,w:28.85,seed:520});
    tower(b,far,{a:-58.17,s:s-8.31,n:25,w:14.51,seed:77});
    hillsideForest(b,far,{s:s+50.14,w:157,d:37,height:61.13});
    b.use(MAT.rail).panel(-29.527,-1,s,2*w,3.009,0xbfb7a3,-1,31,.97);
    b.use().box(-29.527,2.036,s,.52,.23,2*w,0xccc6b9);
    for(const side of [-1,1]){
      const z=s+side*(w-.61);
      b.use(MAT.grain).box(-20.01,1.94,z,18.57,2.12,.643,0x988f79);
      for(let i=0;i<3;i++){
        const x=-12.771-i*5.721;
        b.use(MAT.grain).box(x,1.134,z-side*1.01,4.948,.497,1.713,0x9e978a);
        shadeTree(b,r,x,z-side*1.11,7.52+i*.963,far,false,1.363);
      }
    }
    for(let j=0;j<13;j++){
      const z=s+5.47*j-32.813;
      b.use().box(-29.04,1.028,z,.441,.58,5.493,0x756956);
      shadeTree(b,r,-30.581,z,r(5.77,10.8),true,false,1.37);
      leaves(b,r,[-29.323,2.36,z],2.785,far?5:13,7,[.638,.798,.587]);
      if(j%3===0)classicLight(b,-28.278,z);
      else seat(b,-28.403,z,-1);
    }
    b.rigid(s,7.696);
    park(b,r,far,t);
    b.rigid();
    cornerPark({b,wet,far});
    return;
  }
  if(kind==='clinic')return hospital(b,r,far,t);
  if(kind==='school')return campus(b,r,far,t,wet);
  if(kind==='alley'){
    hillside(b,r,far,t);
    return commerce(b,far,t);
  }
  if(kind==='supermarket')return supermarket(b,far,t);
  const color=(skins[kind]||skins.park)[1];
  const levels={station:1,post:4,mall:5,market:3,park:5}[kind];
  const width=Math.min(w*1.21,43.5);
  const top=wing(b,r,far,front,s,width,side,levels,kind);
  for(const dir of [-1,1]){
    const len=w-width*.5;
    wing(b,r,far,front,s+dir*(w-len*.5),len-.24,side,
      kind==='station'?2:Math.max(2,levels-1),kind,1.72);
    b.use(MAT.grain).box(...at(d*.5,2.35,dir*(w-.45)),d+1.76,3.1,.71,0x857e71);
  }
  b.rigid(s,width*.5);
  const label=artKey(name);
  if(kind==='station'){
    const south=name==='城南汽车站';
    insert(b,south?'south':'north',at(0,0),side);
    if(!south){
      // Recessed six-storey residential block above the northern ticket hall.
      b.use(MAT.tile).box(...at(-8.81,top+8.94),13.56,17.88,width,0xe6e4d9,false);
      const bay=width/11;
      for(let i=-5;i<=5;i++){
        const z=i*bay,utility=i%4===0;
        for(let j=0;j<6;j++){
          const y=top+j*2.98,id=(j*11+i*i+7)%16;
          const dx=utility?-1.808:-1.39;
          if(far)b.use(MAT.windows).panel(...at(dx,y,z),bay,2.98,0xffffff,side,.249,.249,(id%4)*.25,(id>>2)*.25);
          else opening(b,(d,h,u)=>at(dx+d,y+h,z+u),side,bay,2.98,id,MAT.windows,0xe4e5df,true);
          if(utility){
            b.use(MAT.cladding).box(...at(-1.33,y+.118,z),1.1,.237,bay,0xc9c9c1);
            for(const k of [-1,1])b.use(MAT.tile).box(...at(-1.441,y+1.487,z+k*(bay/2-.085)),1.087,2.98,.196,0xe5e6df);
            if(!far)for(let n=0;n<6;n++)b.use(MAT.metal).box(...at(-.944,y+.24+n*.104,z),.108,.052,bay-.38,0x999f99);
          }else if(!far&&id%3===0){
            insert(b,'ac',at(-1.42,y+.184,z+.93),side);
          }
        }
      }
      for(const k of [-1,1])b.use(MAT.tile).box(...at(-1.616,top+8.94,k*(width/2-.124)),1.04,17.88,.25,0xe5e6df);
      b.use().box(...at(-1.35,top+17.97),.76,.39,width+.56,0xe2dfd4);
    }
    const placard=south?'武鞍路':'钟灵山大道西路';
    b.use().box(...at(.62,4.01,17.7),.32,1.09,4.49,metal);
    sign(b,placard,at(.811,3.509,17.7),4.41,.987,side,false,.43);
    for(const [key,pos] of [['售 票 处',-11],['候 车 厅',0],['出 站 口',11]])sign(b,key,at(.596,3.62,-pos*side),5.87,.88,side,false,.77);
    b.rigid();
    for(const dir of [-1,1])coach(b,road+side*16.3,s+17*dir,side,far,dir>0?1:0);
  }else{
    const isMall=kind==='mall';
    const h=isMall?6.42:kind==='market'?5.67:5.05;
    if(kind!=='park'){
      b.use().box(...at(1.17,h+1.02),2.58,2.53,17.01,color);
      sign(b,label,at(2.524,h-.075),16.68,2.26,side,false,.7);
    }
    if(isMall){
      b.use(MAT.curtain,.12).box(...at(1.751,5.341),4.69,.237,21.93,0x556167);
      b.use(MAT.cladding).box(...at(4.14,5.34),.152,.304,22.21,stone);
      for(let i=-6;i<=6;i++){
        b.use(MAT.metal).box(...at(1.833,5.21,i*1.702),4.514,.142,.092,metal);
        b.use(MAT.lit,1.6).box(...at(2.533,5.113,i*1.702),2.13,.061,.067,0xffcc88);
      }
      for(const k of [-1,1])for(let i=0;i<8;i++){
        b.use(MAT.lit,.91).box(...at(.672,top*.5+2.52,k*(9+i*1.06)),.32,top-5.11,.13,i%3?0xe59852:0xe4c596);
      }
    }
    if(kind==='park')park(b,r,far,t);
    if(kind==='post'){
      for(const k of [-1,1])b.use().post(front-side*.11,s+k*5.4,.9,1.52,.34,0x275a42);
    }
  }
  b.rigid();
  for(let j=-1;j<2;j+=2){
    // Fixtures stay against the excluded side boundary of the court.
    const z=s+(w-1)*j;
    classicLight(b,front-side*.64*d,z);
    if(!far)shadeTree(b,r,front-side*.3*d,z,r(5,7),false);
  }
}
