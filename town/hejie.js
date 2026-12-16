// The river edge is a sequence of rear elevations, recesses, makeshift
// balconies and projecting eaves. See SOURCES.md for the reference envelope.
import {rng,mix} from '../dayou/mesh.js';
import {bijin,bazaar,yard,forecourt} from './plan.js';
import {oldGables,oldTrees,oldLamp} from './bijin-plan.js';
import {cuts,inventory,rowLots} from './hejie-plan.js';
import {MAT,PAVE,tint,cable,line,leaves} from './mesh.js';
import {insert} from './kit.js';
import {stall} from './booths.js';
import {breakfast} from './breakfast.js';
import {sign} from './signs.js';
import {shadeTree} from './props.js';
const black=0x292421,post=0x48372a,base=0x948b79;
const plaster=[0xe6e2d6,0xc8c6bf,0xe2d8bd,0xb8b7ae],metal=0x7b7974;
function tile(id,k){
  const i=id%2,j=Math.floor(id/2);
  return [i*.5+k%3/6+.003,(1-j)*.5+Math.floor(k/3)/6+.003,.161,.161];
}
function casement(b,x,y,s,w,h,id,k,side,far,r,back=false){
  const uv=tile(id,k),shade=tint(0xfffaf1,r(.863,1.151));
  const warm=back&&id!==3&&k%4===2?.57:0;
  const at=(dx,v,t)=>[x-side*dx,y+v,s+t];
  // A continuous recess with return shadows, actual timber lintels and
  // sills. The textured leaf is held off the backing wall by 25 mm.
  b.use(MAT.riverside,warm).face(at(.026,0,0),w,h,shade,side,uv);
  if(far)return;
  const timber=id===3;
  const beam=timber?post:id===1?0x79665a:0x988f7e;
  const ledge=y+(timber?.213:.174)*h;
  const wide=w*(timber?.926:.76);
  b.use(timber?MAT.timber:MAT.grain);
  b.box(x-side*.114,ledge,s,.233,.109,wide,beam);
  b.box(x-side*.097,y+h*.867,s,.208,.106,wide,beam);
  for(const d of [-1,1]){
    b.box(...at(.074,.516*h,d*wide*.484),.134,h*.721,.084,beam);
  }
  if(k===1||timber||k===7){
    const z1=s-wide*.49,z2=s+wide*.49;
    b.use(timber?MAT.timber:MAT.metal);
    for(const ht of [.059,.201,.677])line(b,[x-.37*side,ledge+ht,z1],[x-.37*side,ledge+ht,z2],.025,beam,4);
    for(let i=0;i<=10;i++){
      const z=mix(z1,z2,i/10);
      b.post(x-.37*side,z,ledge+.05,.64,i===0||i===10?.037:.014,beam,.017,4);
    }
    for(const z of [z1,z2])line(b,[x,ledge+.65,z],[x-.37*side,ledge+.65,z],.035,beam,4);
  }
}
function balcony(b,a,y,s,w,h,far,r){
  b.use(MAT.timber).box(a+.451,y,s,1.109,.152,w,post);
  b.box(a+.937,y-.085,s,.155,.268,w+.174,0x523c2e);
  for(const j of [-1,0,1]){
    const z=s+j*w*.48;
    b.box(a+.896,y+h*.47,z,.107,h,.115,post);
    b.beam([a,y-1.02,z],[a+.87,y,z],.125,.115,post);
    b.box(a+.48,y+.911,z,.932,.093,.096,post);
  }
  for(const dy of [.163,.907,.998]){
    b.box(a+.918,y+dy,s,.092,.076,w,post);
  }
  b.use(MAT.roof).quad([a,y+h,s-w*.52],[a+1.322,y+h-.3,s-w*.52],
    [a+1.322,y+h-.3,s+w*.52],[a,y+h,s+w*.52],0x6a706b,1,w*.31);
  if(far)return;
  b.use(MAT.timber);
  for(let i=0;i<30;i++)b.box(a+.91,y+.51,s+(i/29-.5)*w,.043,.74,.052,post);
  for(const side of [-1,1]){
    const z=s+side*w*.313;
    b.use(MAT.grain).turn(a+.861,z,[[y+.972,.157],[y+1.232,.21],[y+1.263,.225]],0x82583d,8);
    leaves(b,r,[a+.857,y+1.223,z],.862,8,7,[.683,.885,.49],true);
  }
}
function eave(b,a,z,top,width,depth,h,across,far,kind=MAT.roof,repair=false){
  const x=across?depth*.5:width*.5;
  const d=across?width*.5:depth*.5;
  const at=(u,v,t)=>[a+(across?v:u),top+t,z+(across?u:v)];
  for(const k of [-1,1]){
    const e=(x+.541)*k,l=d+.497;
    const sheet=repair&&k<0,finish=sheet?MAT.sheet:kind;
    const tileColor=sheet?0xa43f47:kind===MAT.metal?0x346886:0x585955;
    b.use(finish).quad(at(e,-l,0),at(e,l,0),at(0,l,h),at(0,-l,h),tileColor,d*.92,x*.412);
    b.use(MAT.timber).beam(at(e,-l,-.071),at(e,l,-.071),.178,.181,post);
    b.use(MAT.wall).quad(at(-x,k*d,-.03),at(0,k*d,h),at(x,k*d,-.03),at(0,k*d,.041),0xb4ac97,2,1);
    if(far)continue;
    b.use(finish);
    const n=Math.floor(l*(sheet?3:8));
    for(let j=0;j<n;j++){
      const v=l*(2*j/n-1);
      line(b,at(e,v,.02),at(0,v,h+.02),sheet?.024:.042,tileColor,4);
      if(j%3===0)b.use(MAT.timber).beam(at(e,v,-.109),at(e-k*.771,v,h*.124-.124),.07,.083,post);
      b.use(finish);
    }
    for(const side of [-1,1])line(b,at(e,side*l,.043),at(0,side*l,h),.092,0x53504a,6);
  }
  b.use(kind).beam(at(0,-d-.492,h+.036),at(0,d+.492,h+.036),.191,.196,0x67675e);
}
function shopfront(b,a,s,w,j,old,far){
  if(!old)return stall(b,a,s,w,j,far);
  const title=['新华书店','供销合作社','百货门市部','茶馆'][j%4],span=w-.312,color=post;
  b.use(MAT.timber).box(a+.533,1.017,s,.99,.222,w-.07,post);
  // No present-day display photographs in the old market. Open shutters
  // reveal timber shelving, paper packets, books and enamel bowls.
  b.use(MAT.timber).panel(a+.744,1.028,s,span,2.431,0x372a22,1,1.4,.9);
  for(const k of [-1,1]){
    const z=s+k*span*.5;
    b.use(MAT.timber).box(a+.458,2.197,z,.663,2.496,.101,post);
    if(!far)for(let i=0;i<3;i++){
      b.box(a+.064-i*.044,2.271,z-k*(.086+i*.126),.142,2.456,.128,i%2?0x705440:0x735e45);
    }
  }
  if(!far){
    const stock=rng(8127+j);
    for(let k=0;k<3;k++){
      const y=1.969+k*.463;
      b.use(MAT.timber).box(a+.518,y,s,.401,.064,span-.36,0x79583b);
      for(let i=0;i<9;i++){
        const z=s+span*(i-4)*.086,h=stock(.16,.395);
        if(j%4===3){
          b.use(MAT.porcelain).turn(a+.497,z,[[y+.03,.059],[y+.101,.106],[y+.13,.112],[y+.126,.094]],0xb8b9a8,7);
        }else{
          const ink=[0x7b3729,0x8d805c,0xb59d79,0x675044,0x4f564a][Math.floor(stock(0,5))];
          b.use(MAT.grain).box(a+.53,y+.032+h*.5,z,.257,h,span*.075,ink);
          if(i%3!==1)b.box(a+.396,y+.033+h*.61,z,.015,h*.3,span*.055,0xc1ae85);
        }
      }
    }
  }
  b.use(MAT.grain).box(a+.46,3.628,s,.883,.312,w-.054,0x594639);
  if(!far){
    for(const edge of [-1,1]){
      b.use(MAT.metal).box(a+.17,2.316,s+edge*span*.484,.419,2.54,.074,color);
      b.box(a+.01,2.259,s+edge*.464,.053,2.322,.053,color);
    }
    b.use(MAT.timber).box(a+.201,3.283,s,.094,.075,w*.77,0x74583e);
    for(let k=0;k<4;k++){
      const z=s+(k-1.5)*span*.171;
      b.use(MAT.timber).box(a+.212,1.386,z,.41,.679,.663,0x624b33);
      b.use(MAT.grain).box(a+.211,1.853,z,.45,.322,.635,k%2?0x907455:0xa8926f);
      if(j%2===0)b.use().box(a-.022,1.852,z,.012,.31,.103,0xb59659);
    }
  }
  b.use(MAT.timber);
  for(const d of [-1,1])b.box(a+.193,2.616,s+d*w*.473,.606,3.452,.249,color);
  b.box(a+.023,3.911,s,.416,.83,w-.031,post);
  sign(b,title,[a-.201,3.551,s],Math.min(w-.13,4.291),.733,1,false,.073);
}
// The long west-bank ridge runs past the low south gable in the print.
// Its reverse elevation and the covered passage beneath it are inferred.
function oldNorthEnd(b,far){
  const {station,length,front,edge,wall,rise}=oldGables.far;
  const w=length-.027,s=bijin+station,x=(front+edge)*.5,span=edge-front;
  const lintel=0x69594a;
  b.rigid(s,w/2);
  b.use(MAT.wall).box(x,(wall+4.04)*.5,s,span,wall-4.04,w,0xdad4be);
  for(const [l,r] of [[front,bazaar.back],[bazaar.shop,edge]]){
    b.use(MAT.rail).box((l+r)/2,-1.244,s,r-l,4.298,w,0x8d877b);
    b.use(MAT.grain).box((l+r)/2,2.447,s,r-l,3.192,w,0xa59b87);
    for(const side of [-1,1]){
      const a=side===1?r:l;
      for(const z of [s-2.38,s+2.38]){
        const d=a+side*.047;
        b.use(MAT.timber).box(d,2.293,z,.157,2.76,3.564,post);
        b.use(MAT.glass,0).panel(d+side*.089,1.228,z,3.265,2.19,0x403b2e,-side);
        if(!far)for(let k=-3;k<=3;k++)b.use(MAT.timber).box(d+side*.123,2.36,z+k*.443,.072,2.269,.057,lintel);
      }
      b.use(MAT.timber).box(a,3.921,s,.306,.258,w,post);
    }
  }
  for(let n=-2;n<=2;n++)b.use(MAT.timber).box(bazaar.center,3.951,s+n*2.347,5.262,.233,.164,post);
  for(const k of [-1,1]){
    const z=s+k*w*.5,side=k<0?front:edge;
    b.use(MAT.timber).box(x,4.042,z,span,.346,.198,post);
    b.box(x,wall-.102,z,span+.22,.176,.223,post);
    for(let layer=0;layer<2;layer++){
      const y=5.004+layer*3.4;
      for(let j=0;j<5;j++){
        const mid=front+span*(j+.5)/5,plane=z+k*.035;
        b.use(MAT.timber).box(mid,y+.956,plane,2.352,2.086,.096,lintel);
        b.use(MAT.glass,0).page(mid,y,plane+.057*k,2.196,1.886,0x403c35,-k);
        if(!far){
          for(let i=-2;i<=2;i++)b.use(MAT.timber).box(mid+i*.366,y+.896,plane+.084*k,.063,1.898,.072,post);
          b.box(mid,y+1.349,plane+.102*k,2.314,.071,.085,post);
          b.use(MAT.grain).box(mid,y-.079,plane,2.561,.11,.359,0xaaa18e);
        }
      }
      for(const dz of [-2.09,1.963]){
        b.use(MAT.timber).box(side,y+.904,s+dz,.122,2.238,1.832,lintel);
        b.use(MAT.glass,0).panel(side+k*.074,y,s+dz,1.64,1.891,0x484237,-k);
        if(!far)for(let n=-1;n<=1;n++)b.use(MAT.timber).box(side+k*.102,y+.906,s+dz+n*.41,.068,1.927,.062,post);
      }
    }
  }
  eave(b,x,s,wall,span,w,rise,true,far);
  b.rigid();
}
function riverside({b,far,old},index){
  if(old&&index===0)return oldNorthEnd(b,far);
  const r=rng(268106+110*index);
  const {width:w,bays:n}=rowLots[index],s=bijin+.5*(cuts[index]+cuts[index+1]);
  const [stories,id,reach,across]=inventory[index],layers=old?Math.min(2,stories):stories;
  const a=bazaar.shop+r(-.192,.136),back=30.62+reach,depth=back-a,x=a+.5*depth;
  const top=4.271+2.889*(layers-1);
  b.rigid(s,w/2);
  b.use(MAT.rail).box(x,-1.221,s,depth+.005,4.318,w,0x8d877b);
  const cafe=!old&&index===3,baseY=cafe?4.26:.73;
  const recess=old||cafe?0:1.751;
  b.use(MAT.wall).box(x+.349+recess*.5,(top+baseY)/2,s,depth-.83-recess,top-baseY,w,plaster[index%4]);
  if(recess)b.box(a+1.46,4.122,s,2.291,.319,w,base);
  for(const k of [-1,1]){
    const z=s+k*(w/2-.052);
    b.use(id===3?MAT.timber:MAT.wall).box(x,top*.5+.346,z,depth,top-.699,.138,id===3?0x644d3c:plaster[index%4]);
    if(index===0&&k<0||index===inventory.length-1&&k>0){
      for(let j=0;j<layers;j++){
        const y=j===0?1.123:4.26+(j-1)*2.884;
        for(const side of [-1,1]){
          b.use(MAT.riverside).face([x+side*depth*.231,y,z+.093*k],depth*.445,2.768,0xe2dfcf,-k,tile(old?3:id,1+2*j),true);
        }
      }
    }
  }
  for(let i=0;i<n;i++){
    const z=s+(i/n-.5)*w+.5*w/n;
    for(let layer=0;layer<layers;layer++){
      const y=layer?4.271+2.889*(layer-1):.89;
      const h=layer?2.889:3.382;
      const k=(1+i+layer*3+index)%9;
      if(!cafe||layer)casement(b,back,y,z,w/n+.008,h,old?3:id,k,-1,far,r,true);
      if(layer)casement(b,a,y,z,w/n+.008,h,old?3:id,(k+4)%9,1,far,r);
      if(!far&&layer&&!old&&k===2&&id!==3){
        insert(b,'ac',[back+.117,y+.055,z-.962],-1,.796);
      }
    }
  }
  b.use(MAT.grain).box(back,.872,s,.319,.318,w+.101,base);
  for(let k=0;k<layers;k++){
    b.use(id===3?MAT.timber:MAT.grain).box(back,4.218+k*2.889,s,.221,.145,w+.023,id===3?post:base);
  }
  if(index%3!==1)balcony(b,back,4.272,s-.066,w*.716,2.874,far,r);
  if(!far){
    for(const u of [a-.049,back+.139]){
      const z=s+.439*w;
      b.use(MAT.metal).post(u,z,-.562,top+.49,.062,id===3?0x55483b:0xa8a29b,.062,7);
      for(let v=.53;v<top;v+=2.887)b.post(u,z,v,.124,.077,0x57564b);
    }
    if(!old)for(let j=0;j<3;j++)cable(b,[a-.23,4.406+j*.13,s-w/2],[a-.23,4.406+j*.17,s+w/2],.23+.09*j,.018,black);
    for(let t=0;t<9;t++){
      const pt=[back+.128,r(-.72,1.14),s+r(-.453,.453)*w];
      leaves(b,r,pt,r(.399,1.13),5,10,[.62,.821,.56],true);
    }
  }
  const doors=Math.max(1,Math.round(w/4.51));
  if(cafe)breakfast(b,far);
  else for(let i=0;i<doors;i++){
    const z=s-.5*w+(i+.5)*w/doors;
    shopfront(b,a,z,w/doors,index*3+i,old,far);
  }
  eave(b,x,s,top,depth,w,id===3?1.84:1.313,across,far,index===6&&!old?MAT.metal:MAT.roof);
  if(!old)riverReturns(b,far,back,s,w,top,index,across);
  b.rigid();
}

function riverReturns(b,far,back,s,w,y,index,across){
  const color=index%2?0x717067:0x606862;
  // Small roof patches and window boxes break up the long river elevation.
  if([1,4,7,9,11].includes(index)){
    const r=rng(34292+index),width=1.714+r(.21,1.439);
    const z=s+w*(index%2?.18:-.265);
    const h=4.268+2.889*(index%2);
    b.use(MAT.sheet).quad([back+.061,h+.37,z-width/2],[back+.061,h+.37,z+width/2],
      [back+.714,h+.161,z+width/2],[back+.714,h+.161,z-width/2],index%3?0x7a8583:0x844838,1.072,width);
    b.use(MAT.metal).box(back+.701,h+.13,z,.065,.096,width+.031,color);
    b.box(back+.259,h+.661,z,.326,.24,width-.391,0x6e4b36);
    if(!far)for(let i=0;i<4;i++){
      leaves(b,r,[back+.286,h+.793,z+(i-1.5)*width*.193],r(.348,.663),8,6,[.579,.785,.456],true);
    }
  }
  if(far)return;
  const z=s+w*.439;
  // The pipe on each riverside return turns under the eaves, then away
  // from the masonry. Anchor both joints to the same property as the wall.
  const pipe=(p,q,r=.066)=>line(b.use(MAT.metal),p,q,r,color,8);
  const elbow=[back+.331,-.699,z],lip=[back+.484,-.844,z];
  pipe([back+.139,-.542,z],elbow);
  pipe(elbow,lip);
  pipe(lip,[back+.489,-.857,z],.083);
  b.use(MAT.metal).disk(back+.494,-.835,z,.062,0x242421,-1,8);
  if(!across){
    const a=back+.493,left=s-w*.5-.346,right=s+w*.5+.354;
    pipe([a,y-.073,left],[a,y-.073,right],.087);
    pipe([a,y-.073,z],[back+.139,y-.348,z]);
    for(let i=0;i<6;i++){
      const v=mix(left,right,(i+.5)/6);
      pipe([a,y-.187,v],[back-.044,y-.29,v],.028);
    }
  }
  if(index===0||index===5||index===10){
    const r=rng(67439+index);
    for(let i=0;i<4;i++){
      const q=[back+.081,.581,s-w*.33+i*.443],tip=[back+r(.257,.547),r(-1.414,-.637),q[2]+r(-.139,.178)];
      line(b.use(MAT.timber),q,tip,.016,0x4f5433,4);
      for(let j=0;j<5;j++){
        const t=j/5;
        leaves(b,r,q.map((x,k)=>mix(x,tip[k],t)),.438*(1-t*.62),6,5,[.513,.763,.39],true);
      }
    }
  }
}

// The river is visible through the open side of this three-wing court.
export function guestCourt(b,far,frontages,gable,old){
  const z=bijin+29.113,width=43.18,back=forecourt.wall,front=72.84,depth=front-back;
  const top=14.1,r=rng(895401),x=(back+front)/2;
  const hue=0xd6c7a6;
  b.rigid(z,width/2);
  b.use(MAT.wall).box(x,(top+.83)/2,z,depth-.187,top-.83,width-.063,hue);
  if(!old)frontages(b,rng(748441),far,front,-1,z,width,3,MAT.windows,0xe2dac9);
  else for(let i=0;i<13;i++)for(let j=0;j<4;j++){
    casement(b,front,.88+3.303*j,z+(i-6)*width/13,width/13,3.303,3,i%9,-1,far,r);
  }
  for(const k of [-1,1]){
    const join=k<0?forecourt.lo:forecourt.hi,outer=z+k*width/2;
    const mid=(join+outer)*.5,length=Math.abs(join-outer);
    const edge=k<0?59.67:60.31,span=front-edge;
    b.use(MAT.wall).box((back+edge)/2+.05,(top+.84)/2,mid,back-edge-.06,top-.84,length-.154,hue);
    if(!old)gable(b,{s:z,wide:width,front,back:edge,seed:k+872,floors:3},far,k,MAT.windows,0xeee2cc);
    else b.use(MAT.timber).page((edge+front)*.5,.87,outer,span,top-.87,post,-k);
    for(let j=0;j<4;j++){
      const y=j*3.301+.9;
      for(let i=0;i<3;i++){
        const s=mid+(i-1)*length/3;
        casement(b,edge,y,s,length/3,3.302,old?3:0,Math.floor(r(0,9)),1,far,r);
      }
      for(let i=0;i<2;i++){
        const w=(back-edge)*.5;
        b.use(MAT.riverside).face([edge+w*(i+.5),y,join],w,3.302,0xe3d9ca,k,tile(old?3:2,(j*4+i)%9),true);
      }
      b.use(MAT.timber).box(edge-.112,y+.009,mid,.251,.216,length+.096,post);
      b.box((edge+back)*.5,y+.009,join,back-edge,.188,.227,post);
    }
    for(const h of [3.94,7.28,10.6]){
      b.use(MAT.roof).quad([edge-.03,h+.44,mid-length*.5],[edge-.03,h+.44,mid+length*.5],
        [edge-.931,h+.086,mid+length*.5],[edge-.931,h+.086,mid-length*.5],0x555451,length*.31,.41);
      b.use(MAT.timber).box(edge-.88,h+.051,mid,.188,.151,length+.12,0x513b2c);
    }
    for(let i=0;i<=3;i++)b.use(MAT.timber).box(edge-.053,7.475,mid+length*(i/3-.5),.178,13.346,.171,0x614830);
    // Only the red patch as seen from above is documented. Its roofing
    // material, drainage and the unwitnessed courtyard side are inferred.
    eave(b,(edge+back)*.5,mid,top,back-edge+.126,length,1.407,true,far,MAT.roof,!old&&k<0);
  }
  const span=forecourt.hi-forecourt.lo,c=(forecourt.hi+forecourt.lo)*.5;
  for(let j=0;j<4;j++){
    const y=.891+j*3.302;
    for(let i=0;i<6;i++){
      const s=c+(i-2.5)*span/6;
      if(j||i!==2&&i!==3){
        casement(b,back,y,s,span/6,3.31,old?3:2,Math.floor(r(0,9)),1,far,r);
      }else{
        b.use(MAT.timber).panel(back-.034,y,s,span/6,3.35,post);
        for(const k of [-1,0,1]){
          const turn=i===2?-1:1,z=s+k*.971;
          b.use(MAT.riverside,.76).face([back-.063,y+.48,z],.873,1.938,0xaaa79e,1,tile(3,4));
          if(!far){
            b.use(MAT.timber).box(back-.093,y+.595,z,.049,.192,.83,0x473325);
            b.box(back-.109,y+1.89,z,.132,.064,.92,0x745237);
            for(let h=-3;h<=3;h++)b.box(back-.11,y+2.154,z+h*.112,.079,.52,.029,0x977950);
            if(k===turn){
              const at=h=>[back-.119,y+h,z-turn*.281];
              b.use(MAT.metal).beam(at(.993),at(1.589),.051,.036,0xb39a6d);
              b.box(back-.132,y+1.283,z-turn*.281,.037,.493,.036,0x9b7947);
            }
          }
        }
        if(!old)b.use(MAT.lit,.82).box(back-.48,3.604,s,.091,.039,2.77,0xf9ce8d);
      }
      if(i%2===1)continue;
      b.use(MAT.timber).box(back-.824,y+1.683,s-span/12+.054,.171,3.417,.171,0x604531);
    }
    b.use(MAT.timber).box(back-.462,y-.023,c,1.135,.222,span,0x73543d);
    if(j>0){
      b.box(back-.841,y+.953,c,.091,.086,span,post);
      if(!far)for(let i=0;i<99;i++)b.box(back-.841,y+.5,c+span*(i/99-.5),.045,.89,.052,post);
    }
  }
  if(!far)for(const k of [-1,1]){
    const s=c+k*8.324;
    for(let j=0;j<3;j++){
      const a=back-2.218-j*.926;
      b.use(MAT.grain).turn(a,s,[[.89,.255],[1.283,.361],[1.339,.379],[1.35,.001]],0x77513d,10);
      leaves(b,r,[a,1.47,s],1.141,15,7,[.635,.97,.55],false);
    }
  }
  eave(b,x-.325,z,top+.206,depth+.651,width,1.752,false,far);
}

function court({b,wet,old,far}){
  const width=yard.hi-yard.lo,center=.5*(yard.hi+yard.lo);
  if(!old){
    for(const side of [-1,1]){
      const x=side<0?61.196:70.28;
      for(let j=0;j<=10;j++){
        const s=yard.lo+.244+j*2.784;
        wet.use(PAVE.mark).flat(x,.91,s,5.058,.067,0xd6ceba);
        if(!far&&j<10)for(const k of [-1,1]){
          b.use(MAT.grain).box(x+side*1.825,.976,s+1.39+k*.666,.133,.154,.514,0x464038);
          b.use().box(x+side*1.825,1.013,s+1.39+k*.666,.142,.079,.216,0xb68632);
        }
      }
    }
    wet.use(PAVE.mark).flat(66.101,.91,center,.094,width-.77,0xe4c575);
    if(!far)for(let j=0;j<5;j++)wet.flat(66.106,.91,center+(j-2)*4,.317,.661,0xd4cfc0);
  }
  for(const d of [-1,1])shadeTree(b,rng(5327+d),58.67,center+d*(width*.41),5.8,far,true);
}

// 1983 photograph: a whitewashed outbuilding sits on the revetment, with
// three close-set vent panels below a shallow roof. The function of the
// little building and its unseen side cannot be established from the print.
export function riverside1983({b,lo,hi,far}){
  for(const [a,u,h,seed] of oldTrees){
    const s=bijin+u;
    if(s<lo||s>=hi)continue;
    const r=rng(seed);
    if(seed!==2115)shadeTree(b,r,a,s,h,far,false);
    if(seed===3811){
      const root=[a,2.091,s],fork=[a+.89,3.12,s+.329],tip=[a+2.068,3.913,s+.24];
      b.use(MAT.timber).pole(root,fork,.121,.078,0x422e21,7);
      b.pole(fork,tip,.079,.029,0x453529,6);
      for(let j=0;j<5;j++)leaves(b,r,[a+1.688,3.202+j*.27,s+.36],1.433,far?5:12,7,[.53,.669,.53],j<1);
    }
    if(seed===2115){
      // A bent limb drops over the east wall, on the water side of the rail.
      // Keep the walking surface clear all the way back to the first fork.
      const fork=[a+.122,2.63,s+.124],ink=[.648,.696,.53];
      b.use(MAT.timber).pole([a,.873,s],fork,.185,.117,0x564637,8);
      for(let j=-3;j<=3;j++){
        const elbow=[a+r(.086,.637),3.715,s+j*.622];
        const tip=[a-r(.756,1.32),r(2.56,3.561),s+j*1.048];
        b.use(MAT.timber).pole(fork,elbow,.079,.05,0x5b513a,6);
        b.pole(elbow,tip,.051,.023,0x53472f,5);
        const top=[a+r(.326,1.623),h+r(-.712,.715),s+j*1.183];
        b.pole(elbow,top,.065,.026,0x53472f,5);
        leaves(b,r,top,r(1.294,1.779),far?6:17,7,ink);
        leaves(b,r,elbow,r(1.211,1.61),far?6:16,7,ink);
        for(let k=1;k<4;k++){
          const q=elbow.map((x,i)=>mix(x,tip[i],k/3));
          leaves(b,r,q,r(1.111,1.404),far?6:14,7,ink,k>1);
        }
      }
    }
  }
  const middle=bijin-26;
  if(middle<lo||middle>=hi)return;
  b.rigid(middle,6);
  const x=31.611,z=middle,white=0xf5ead6;
  b.use(MAT.rail).box(x,-1.984,z,2.72,2.47,12.11,0x5b5349);
  b.use(MAT.shine,.223).box(x,1.034,z,2.67,4.056,11.913,white);
  b.use(MAT.grain).box(x,-.722,z,2.732,.174,12.156,0x68635a);
  b.box(x,2.973,z,3.05,.18,12.56,0xd0c7b8);
  b.use(MAT.grain).quad([x-1.737,3.861,z-6.413],[x+1.682,3.067,z-6.413],
    [x+1.682,3.067,z+6.413],[x-1.737,3.861,z+6.413],0xf2eee2,1,4);
  b.box(x-1.306,3.331,z,.174,.801,11.927,white);
  for(let i=-6;i<=6;i++)b.beam([x-1.704,3.87,z+i],[x+1.677,3.071,z+i],.044,.045,0xe2dbc6);
  for(const side of [-1,1]){
    b.use(MAT.grain).box(x+1.623*side,side<0?3.771:2.984,z,.109,.17,12.846,0xc4bbac);
    const edge=x+side*1.356;
    for(let j=-1;j<=1;j++){
      const s=z+j*3.694;
      b.use().panel(edge,2.069,s,3.07,.81,0x323535,-side);
      b.use(MAT.grain).box(edge,2.083,s,.23,.086,3.118,0xcecab3);
      for(let i=-5;i<=5;i++){
        const u=s+i*.278;
        const d=edge+side*.085;
        b.beam([d,2.126,u-.213],[d,2.88,u+.213],.107,.081,0xf2ebd5);
      }
      for(const k of [-1,1])b.box(edge+side*.027,2.477,s+k*1.541,.122,.844,.072,white);
    }
    const end=z+side*5.96;
    b.use(MAT.timber).page(x-.429,1.827,end+.026*side,1.19,.858,0x392e25,-side,.43,.736);
    for(let k=-3;k<=3;k++)b.box(x-.429+.189*k,2.235,end+.077*side,.046,.937,.071,0x786552);
    for(const y of [1.803,2.711])b.box(x-.429,y,end+.077*side,1.265,.098,.109,0x51392c);
    b.use().quad([x-1.342,2.983,end],[x+1.342,2.983,end],
      [x+1.342,3.134,end],[x-1.342,3.751,end],white);
    b.beam([x-1.703,3.803,end+side*.392],[x+1.673,3.026,end+side*.392],.13,.18,white);
  }
  b.rigid();
  // Tall, bifurcated lamp near the corner with curved, tapering arms.
  {
    const x=oldLamp.a,z=bijin+oldLamp.u;
    b.use(MAT.grain).post(x,z,.86,4.662,.118,0xa69d8e,.073,9);
    for(const k of [-1,1]){
      for(let i=0;i<7;i++){
        const q=j=>[x+k*.844*(1-Math.cos(j*Math.PI/14)),5.389+(k<0?.577:1.151)*Math.sin(j*Math.PI/14),z];
        line(b.use(MAT.lit,.368),q(i),q(i+1),.073,0xece7cb,6);
      }
      const h=k<0?5.963:6.536;
      b.use(MAT.lit,1.894).turn(x+k*.902,z,[[h-.07,.134],[h,.233],[h+.127,.18],[h+.179,0]],0xf9edda,11,.624);
    }
  }
}
export function oldCompound(b,t,far){
  const {wide:w,s,front:a,back:edge,seed}=t;
  const r=rng(seed);
  const depth=edge-a,home=(edge+a)*.5;
  const first=s>bijin-26;
  const near=oldGables.near,top=first?near.wall:7.13;
  // Roofs extend *back* from the bank. From the river the end gable, three
  // window bays, brick partition and a deeper roof behind it are all visible.
  const parts=first?[[s-6.97,3.418,2,2],[s+near.offset,near.width,2,2]]:
    [[s-3.97,9.786,2,0],[s+4.941,7.944,2,2]];
  for(const [z,width,layers,id] of parts){
    const main=first&&z>s,n=main?3:Math.round(width/3.39),h=main?near.wall:1+layers*3.065;
    b.use(MAT.wall).box(home,.5*h+.328,z,depth-.349,h-.64,width-.268,id===2?0xb5ae9c:0xd7d1bb);
    b.use(MAT.grain).box(home,.811,z,depth,.621,width,0x767167);
    for(const side of [-1,1]){
      const x=home-side*.499*depth;
      for(let j=0;j<layers;j++){
        const y=1.06+j*3.065;
        for(let k=0;k<n;k++){
          const u=z+((k+.5)/n-.5)*width;
          // Narrow timber casements set into the white gables in the print.
          const glassWidth=Math.min(1.77,width/n*.61),xx=x-side*.112;
          b.use(MAT.timber).box(xx,y+1.616,u,.149,1.926,glassWidth+.18,0x554739);
          b.use(MAT.glass,.037).panel(xx-side*.084,y+.769,u,glassWidth,1.64,
            r()>.5?0x465259:0x3a3b36,side);
          b.use(MAT.grain).box(xx,y+.641,u,.34,.123,glassWidth+.348,0xada68f);
          if(!far){
            for(const v of [-1,0,1])b.use(MAT.timber).box(xx-side*.103,y+1.576,u+v*glassWidth*.251,.069,1.643,.054,0x5a4835);
            b.box(xx-side*.116,y+1.978,u,.073,.079,glassWidth,0x594734);
            if(j&&k%2===0)b.box(xx-side*.111,y+1.516,u+side*(glassWidth*.5+.233),.095,1.649,.442,0x705b46);
          }
          if(!j&&k===0&&side===1){
            b.use(MAT.timber).panel(x-side*.238,.9,u,1.324,2.355,0x413731,side);
          }
        }
        b.use(MAT.grain).box(x,y-.022,z,.224,.162,width,0x9f9384);
      }
      b.use(MAT.grain).box(x,h,z,.239,.168,width+.088,0xb1a78f);
      const g=z+side*width*.503;
      for(let j=0;j<layers;j++){
        for(let i=0;i<4;i++){
          b.use(MAT.riverside).face([home+depth*((i+.5)/4-.5),1+j*3.066,g],
            depth*.251,3.066,0xb9af9a,-side,tile(3,(i+j*4)%9),true);
        }
      }
      b.use(MAT.grain).box(home,h-.083,g,depth+.481,.127,.299,base);
    }
    const rise=main?near.rise:first?1.109:1.517;
    eave(b,home,z,h+.044,depth,width,rise,first,far);
    for(const side of [-1,1]){
      const x=home-side*(depth*.5+.029);
      if(first)b.use(MAT.wall).quad([x,h,z-width/2],[x,h+.038,z+width/2],[x,h+rise,z],[x,h+rise,z],0xe4dccc,1,1);
      if(!far){
        const u=z+side*(width/2-.18);
        b.use(MAT.metal).post(x-side*.084,u,.91,h-.712,.066,0x838173,.066,6);
      }
    }
  }
  const start=first?bijin-13:bijin-30;
  for(const k of [-1,1]){
    const y=top-.523+k*.113;
    cable(b,[edge+.529,y,s-w*.491],[edge+.529,y,s+w*.491],.439,.014,0x4b463a);
  }
  if(first)sign(b,'供销合作社',[a-.279,3.193,start],4.653,.894,1,false,.324);
}

export function banks(part){
  if(part.old)riverside1983(part);
  part.mark?.('historic',0);
  const inside=s=>s>=part.lo&&s<part.hi;
  for(let i=0;i<inventory.length;i++)if(inside(bijin+.5*(cuts[i]+cuts[i+1]))){
    riverside(part,i);
    part.mark?.('row',{...rowLots[i],stories:part.old?(i?2:3):inventory[i][0]});
  }
  if(inside(.5*(yard.lo+yard.hi)))court(part);
  const {b,old,far}=part;
  if(!old){
    for(const side of [-1,1]){
      const z=side<0?bazaar.lo-.08:bazaar.hi+.101;
      if(!inside(z))continue;
      b.use(MAT.metal).post(20.883,z,.91,3.649,.051,metal);
      b.box(21.834,4.279,z,2.036,.603,.087,post);
      sign(b,'小商品街',[21.834,4.022,z+side*.062],1.982,.524,-side,true,.552);
    }
  }
  if(!far&&!old&&inside(bijin+10.69)){
    b.rigid(bijin+10.69,2);
    for(let i=0;i<3;i++){
      const z=bijin+9.6+i*1.049;
      insert(b,'moped',[21.189,.906,z],-1,.894,false,1,i*.087-.22,[.415,.431,.413]);
    }
    b.rigid();
  }
}

