// Street elevations on the three approaches to the schools. Recess depth,
// shop dimensions and the inside of the lane are inferred, see SOURCES.md.
import {MAT,PAVE,line,cable,leaves} from './mesh.js';
import {schoolSteps,schools} from './plan.js';
import {sign,artKey,tile} from './signs.js';
import {frontage} from './storefront.js';
import {insert} from './kit.js';
import {bayWindow,oldEaves} from './veranda.js';
import {opening} from './openings.js';
import {shadeTree,lantern} from './props.js';

const granite=0xa2a09a,ash=0xd8d8cd,steel=0x969f9f,iron=0x343c3e,blue=0x1c568a;
const pale=0xe0d5b9,blood=0x853d2c,wood=0x522f20;

// A metre of clear sidewalk between the schoolshops and the tactile strip.
// The merchandised facades wrap both corners at the mouth of Hongguang Lane.
export function campus(b,r,far,t,wet){
  const {name,s,w,side,road}=t;
  const i=schools.indexOf(t),narrow=i===1,high=i===2;
  b.rigid(s,w);
  const at=(d,y,u=0)=>[road+side*d,y,s+u];
  const box=(m,c,d,y,u,a,h,v,k=0)=>b.use(m,k).box(...at(d,y,u),a,h,v,c);
  const placard=(key,d,y,u,width,height,e=.53)=>sign(b,key,at(d,y,u),width,height,side,false,e);
  const {shop}=frontage(s,road,side);
  const step=schoolSteps[i],rise=step?step.n*step.rise:0;
  const finish=.9+rise;
  const rim=[0xbc522c,0x545355,0xa66c45][i];
  function tree(d,u,h,floor=.87){
    shadeTree(b,r,road+side*d,s+u,h,far,false,floor);
  }
  function sill(d,u,len){
    for(let j=0;j<2;j++)box(MAT.grain,j?0xb2b1ad:0x8f918e,d-.21+j*.141,.932+j*.093,u,.816-.284*j,.14,len-.096);
  }
  function retail(u0,u1,jobs,floors,style){
    const center=.5*(u1+u0),length=u1-u0;
    const bay=length/jobs.length,front=11.627,depth=12.267;
    const wall=[0xc4c6be,0xd1c6af,0xb8b5a9][style];
    const curved=i===0&&u1<0;
    const levels=curved?3.021:2.966,top=5.22+floors*levels;
    // Rear shell is set behind the display recesses.
    const cut=narrow?1.24:0;
    box(MAT.wall,wall,front+depth/2+1.181,top*.5,center+Math.sign(center)*cut*.5,depth,top,length-cut);
    const openEnd=u1<0?1:-1,edge=openEnd>0?u1:u0;
    for(let j=0;j<jobs.length;j++){
      const u=u0+bay*(j+.5),[key,cell,object]=jobs[j];
      shop(b,[-side*u-bay/2+.05,front],[-side*u+bay/2-.05,front],key,cell,far,
        {light:.606+.047*(j%3),shutter:cell<0});
      box(MAT.porcelain,0xbbb6aa,front+.54,2.869,u+.5*bay,1.32,3.99,.235);
      if(!j)box(MAT.porcelain,0xbbb6aa,front+.54,2.869,u-.5*bay,1.32,3.99,.235);
      if(far)continue;
      sill(front,u,bay);
      if(object===1){
        insert(b,'icechest',at(front-.325,1.093,u+side*1.21),side);
        placard('冰品',front-.663,1.294,u+side*1.21,1.071,.517,.042);
      }
      if(object===2){
        insert(b,'bookstand',at(front-.346,1.092,u-side*.914),side);
        placard('文具',front-.303,2.67,u-side*.914,.89,.122,.133);
      }
      if(object===3)insert(b,'produce',at(front-.134,1.09,u),side);
      if(curved)oldEaves(b,(d,y,z=0)=>at(front-d,y,u+z),side,bay,934+j);
      else if(j%3===1){
        for(let k=-1;k<=1;k++)box(MAT.metal,0x9b9384,front-.115,3.732+k*.077,u,.17,.052,bay-.16);
        // Rolled cloth canopy with distinct scallops and struts.
        const point=(p,f)=>at(front-.041-f*.932,3.772-f*.246,u+bay*p);
        for(let v=0;v<16;v++){
          const a=(v/16-.5)*.92,d=a+.0575;
          const c=v%2?(style?0x5a734e:0xac3e2b):0xe5cfaa;
          b.use().quad(point(a,0),point(d,0),point(d,1),point(a,1),c);
          b.panel(...at(front-.978,3.392,u+bay*(a+d)*.5),.0576*bay,.145,c,side);
        }
        for(const k of [-.44,.44])line(b.use(),point(k,1),at(front,2.95,u+bay*k),.023,steel);
      }
    }
    const panes=jobs.length*(curved?1:2),broad=length/panes;
    for(let j=0;j<floors;j++){
      for(let k=0;k<panes;k++){
        const z=u0+(k+.5)*broad,idx=(k*5+j+j*style)%16;
        const y=5.22+j*levels;
        if(curved){
          const tenant=[[8,4,2,9,14,4],[3,7,10,15,5,6],[1,11,7,4,10,2],[6,8,15,3,5,12]][j][k];
          const screen=(k===1&&j===1||k===4&&j===2)?1:k===4&&j===0?2:0;
          bayWindow(b,(d,h,t)=>at(front-d,y+h,z+t),side,broad,tenant,screen,121+k*3+j,far,.917+.019*((j+3*k)%5));
        }else if(far)b.use(MAT.windows).panel(...at(front,y,z),broad,levels,wall,side,.247,.247,(idx%4)*.25,(idx>>2)*.25);
        else{
          opening(b,(d,h,u)=>at(front-d,y+h,z+u),side,broad,levels,idx,style===1?MAT.balcony:MAT.windows,wall);
          if((k+j*7)%5===0)insert(b,'ac',at(front-.111,y+.111,z+.619),side);
          if(k%3===0&&j%2===0)for(let f=0;f<7;f++)
            box(MAT.metal,steel,front-.316,y+.842+f*.16,z,.057,.031,broad*.796);
        }
      }
      if(!curved)box(MAT.cladding,0x868886,front,5.166+j*levels,center,.561,.203,length+.113);
      b.use(MAT.windows).page(...at(front+6.62,5.22+j*levels,edge+openEnd*.146),13.27,levels,wall,-openEnd,1.003,.246,.003,(j%4)*.25);
    }
    if(curved){
      for(let j=0;j<=panes;j++){
        const z=u0+j*broad;
        box(MAT.tile,0xd7d8d0,front+.56,2.605+top*.5,z,1.681,top-5.21,.337);
        if(far||j%2===0)continue;
        b.use(MAT.metal).post(road+side*(front-.355),s+z,5.386,top-5.394,.056,0xbebdb5);
        for(let f=0;f<floors;f++)box(MAT.metal,0x656b65,front-.343,5.511+levels*f,z,.181,.083,.166);
      }
      if(!far)insert(b,'shadepipe',at(front-.242,5.709,u0+broad*2),side,.923);
    }
    box(MAT.grain,0x807e75,front+6.56,top+.19,center,14.39,.419,length+.364);
    if(!far){
      if(!curved)for(let k=0;k<3;k++)cable(b.use(),at(front-.37,5.462+k*.16,u0),at(front-.37,5.678+k*.143,u1),
        .25+.163*k,.014,iron);
      for(let k=-1;k<=1;k+=2)insert(b,'antenna',at(16.45,top+.4,center+k*length*.24),side);
    }
    if(narrow){
      // The opening is 8.6 m wide here. Plates face along the lane,
      // leaving a real cut between the two blocks.
      const q=-side*edge;
      for(let n=0;n<3;n++){
        const lo=11.697+n*4.16,hi=lo+4.13;
        const keys=openEnd>0?[['文印室',7],['书报亭',7],['课外阅读',4]]:[['小食店',6],['副食店',7],['晨光书屋',7]];
        const order=-side*openEnd;
        shop(b,[q,order>0?lo:hi],[q,order>0?hi:lo],...keys[n],far,{light:.41});
      }
      box(MAT.tile,wall,18.029,3.06,edge-openEnd*1.39,13.391,4.27,.39);
      if(!far)for(let n=0;n<3;n++){
        const d=13.49+n*3.757;
        box(MAT.timber,wood,d,4.467,edge+.28*openEnd,.059,.066,.674);
        lantern(b,road+side*d,4.081,s+edge+.507*openEnd,.211);
      }
    }
    // Close the return faces, including unseen undersides of the floor slabs.
    box(MAT.grain,wall,front+.599,5.136,center,1.459,.146,length);
    box(MAT.grain,wall,front+.676,top,center,1.57,.153,length);
  }
  function classrooms(d,u,span,count,n,height=.9){
    const cell=span/count,floor=high?3.66:3.41;
    const top=height+floor*n;
    box(MAT.tile,narrow?0xc8c6bf:0xe3ddc9,d+7.63,top*.5,u,11.42,top,span);
    for(let j=0;j<n;j++){
      const y=height+j*floor;
      // A deep shaded walkway separates each classroom from the sun.
      b.use(MAT.windows).panel(...at(d+1.88,y,u),span,floor,ash,side,count*.25,.245,.003,(j%4)*.25+.003);
      box(MAT.grain,0xadab9d,d+1.056,y+.111,u,2.374,.222,span+.146);
      box(MAT.tile,rim,d-.075,y+.05,u,.184,.374,span+.119);
      if(j||high){
        box(MAT.tile,pale,d+.039,y+.439,u,.121,.513,span);
        box(MAT.metal,iron,d+.011,y+1.134,u,.074,.075,span);
        if(!far)for(let k=0;k<3;k++)box(MAT.metal,iron,d+.068,y+.759+.147*k,u,.05,.039,span);
      }
      if(!far)for(let k=0;k<count;k++){
        const t=u-span/2+cell*(k+.5);
        if((j*3+k)%4===0){
          box(MAT.glass,0x485965,d+1.832,y+1.419,t,.091,2.343,1.18,.11);
          box(MAT.metal,steel,d+1.754,y+1.236,t,.034,1.921,.054);
        }
        box(MAT.lit,0xffefd2,d+1.078,y+floor-.183,t,.19,.078,1.197,.427);
      }
    }
    for(let k=0;k<=count;k++){
      const v=u+(k-count/2)*cell;
      box(MAT.tile,high?0xddd7c3:rim,d+.023,(top+height)*.5,v,.497,top-height,.423);
      if(!far&&k!==count)box(MAT.metal,steel,d-.011,(top+height)*.5,v+cell*.5,.056,top-height,.057);
    }
    for(const k of [-1,1]){
      const v=u+span/2*k;
      box(MAT.tile,ash,d+6.7,.5*top,v,13.44,top,.277);
      b.use(MAT.windows).page(...at(d+7.51,height+.28,v+k*.154),9.164,top-height-.28,ash,-k,.753,n*.25);
    }
    box(MAT.cladding,ash,d+6.45,top+.13,u,14.118,.39,span+.92);
    box(MAT.cladding,rim,d+6.45,top+.425,u,14.59,.217,span+1.34);
    box(MAT.tile,pale,d+1.08,top+1.039,u,.289,1.123,span+.33);
    if(!far)for(let k=-1;k<=1;k+=2)insert(b,'solar',at(d+5.671,top+.537,u+span*k*.331),side);
    return top;
  }
  function fence(d,l,h,base=.91){
    const steps=Math.ceil((h-l)/2.7);
    box(MAT.grain,0x817c72,d,base+.261,(l+h)*.5,.497,.574,h-l);
    for(let j=0;j<=steps;j++){
      const u=l+(h-l)*j/steps;
      box(MAT.tile,ash,d,base+1.159,u,.465,2.35,.379);
      box(MAT.grain,granite,d,base+2.352,u,.564,.138,.492);
    }
    for(let j=0;j<3;j++)box(MAT.metal,iron,d,base+.714+.611*j,(l+h)*.5,.074,.048,h-l);
    for(let u=l+.211;u<h;u+=far?.32:.173)box(MAT.metal,iron,d,base+1.335,u,.043,1.587,.036);
  }
  function foldedGate(d,l,h){
    const count=Math.round((h-l)/.35),du=(h-l)/count;
    for(let j=0;j<=count;j++){
      const u=l+j*du;
      box(MAT.metal,steel,d,finish+.599,u,.064,1.2,.046);
      box(MAT.metal,j%4===0?0x313d42:0xb6bbbf,d,finish+.136,u,.186,.233,.082);
      if(!far){
        box(MAT.metal,0x8ba6ad,d,finish+1.203,u,.23,.06,.054);
        if(j!==count)for(const k of [-1,1])line(b.use(MAT.metal),
          at(d-.054,finish+.627-.389*k,u),at(d-.054,finish+.627+.389*k,u+du),.019,steel,4);
      }
    }
    box(MAT.metal,0x41494c,d,finish+.685,h,.395,1.37,.433);
    box(MAT.lit,0xca412a,d-.225,finish+1.198,h,.043,.172,.326,.79);
  }
  function stairs(){
    const {n,tread,rise,half,start}=step;
    const end=start+n*tread;
    for(let k=0;k<n;k++){
      const y=.9+(k+1)*rise;
      box(MAT.grain,granite,start+(k+.5)*tread,y-.084,0,tread+.012,.18,2*half);
      box(MAT.grain,0x847f74,start+k*tread,y-.116,0,.026,.116,2*half);
      if(!far)box(MAT.metal,0xc7b792,start+k*tread+.019,y,0,.031,.011,2*half);
    }
    for(const dir of [-1,1]){
      const z=dir*(half-.174);
      for(let k=0;k<=n;k+=3){
        b.use(MAT.metal).post(road+side*(start+tread*k),s+z,.9+rise*k,1.035,.033,steel);
      }
      for(const y of [1.347,1.94]){
        line(b.use(MAT.metal),at(start,y,z),at(end,y+n*rise,z),.042,steel,8);
        line(b,at(start-.417,y,z),at(start,y,z),.042,steel,8);
        line(b,at(end,y+n*rise,z),at(end+.682,y+n*rise,z),.042,steel,8);
      }
    }
    const len=49-end; // continuous raised rear court
    box(MAT.grain,0xb5ac9e,end+len*.5,finish*.5,0,len,finish,2*w-.11);
    for(const k of [-1,1]){
      const q=half*k;
      box(MAT.block,0xbeb3a2,start+(end-start)*.5,finish*.5,q+.751*k,end-start,finish,1.502);
      for(let j=0;j<4;j++){
        const u=start+(end-start)*(.12+.25*j);
        leaves(b,r,at(u,finish+.22,q+.749*k),.66,far?3:10,6,[.55,.67,.53]);
      }
    }
  }
  function kiosk(d,u){
    box(MAT.metal,blue,d,finish+1.376,u,2.172,2.739,3.35);
    for(const k of [-1,1]){
      b.use(MAT.glass,.25).page(...at(d,finish+.791,u+1.69*k),2.097,1.481,0x374950,-k);
      box(MAT.metal,ash,d,finish+1.586,u+1.707*k,.038,1.551,.035);
    }
    b.use(MAT.glass,.16).panel(...at(d-1.099,finish+.791,u),3.26,1.481,0x51666c,side);
    for(let j=-2;j<=2;j++)box(MAT.metal,ash,d-1.121,finish+1.564,u+j*.779,.041,1.567,.041);
    box(MAT.metal,ash,d,finish+2.748,u,2.545,.173,3.759);
    placard('护学',d-1.114,finish+2.313,u,1.55,.396,.34);
  }
  if(i===0){
    retail(-w,-7.446,[['早点',6],['文印室',7],['副食店',7,1],['新华文具',7,2],['文体店',7,2],['小食店',6]],4,0);
    retail(10.212,w,[['小食店',6],['晨光书屋',7,2],['转角便利店',7,1],['酉城照相馆',5],['文具书店',7],['鲜面铺',6]],4,2);
    // Footbridge, retail awning, inscribed left pier, accordion gate.
    classrooms(33.71,-.87,62.61,16,5);
    placard('健善达观　共荣成长',33.385,11.351,-1.21,13.09,1.052,.27);
    tree(27.64,-10.39,12.73);tree(26.53,11.01,11.46);
    if(!far)insert(b,'schoolpost',at(11.701,.909,-6.671),side);
    else box(MAT.grain,ash,11.701,3.292,-6.671,1.338,4.766,1.392);
    box(MAT.grain,ash,12.415,3.222,6.177,1.341,4.612,1.211);
    box(MAT.grain,pale,12.415,5.563,6.177,1.429,.147,1.367);
    box(MAT.tile,ash,13.883,2.167,-6.373,4.670,2.557,.461);
    box(MAT.tile,ash,14.061,2.167,6.172,3.469,2.557,.461);
    placard('南路74',11.731,3.026,6.212,.72,.318,.106);
    foldedGate(15.482,-6.094,5.963);
    kiosk(17.37,7.976);
    fence(16.81,6.832,10.349);
    box(MAT.metal,wood,16.491,4.256,7.948,.622,.817,4.532);
    placard(artKey(name),16.163,3.884,7.948,4.386,.741,.319);
    box(MAT.metal,steel,15.624,2.487,7.779,.302,1.403,3.469);
    placard('橱窗',15.446,1.852,7.779,3.34,1.265,.117);
    if(!far){
      for(let j=0;j<5;j++){
        const u=-3.493+1.747*j;
        b.use(MAT.metal).post(road+side*14.998,s+u,.882,.597,.076,steel,.077,10);
        box(MAT.metal,0x9d2025,14.997,1.373,u,.143,.062,.143);
      }
      // Two small notice boards lean on the foot of the masonry.
      for(const [u,c,w,h,mat] of [[-6.931,0x99242b,.619,.892,'放学慢行'],[-6.269,0x2d7093,.626,1.043,'护学']]){
        b.use(MAT.metal).beam(at(10.782,.926,u),at(11.026,h+.93,u),w,.073,c);
        box(MAT.metal,0x352922,10.831,.979,u,.251,.108,w);
        const face=(p,v)=>at(10.739+.244*v,.926+(h+.004)*v,u+p*w);
        b.use(MAT.sign,.221).decal(face(-.459,.583),face(.459,.583),face(.459,.773),face(-.459,.773),ash,tile(mat));
        for(const v of [.131,.169,.321,.39,.455,.863,.894]){
          const span=v<.15?.182:v<.5?.338:.421;
          b.use().quad(face(-span,v),face(span,v),face(span,v+.017),face(-span,v+.017),0xf6e3bb);
        }
      }
      // A yellow box on the apron, clear of the blind path. Clip both
      // families of diagonals against the frame to avoid overhanging paint.
      const x0=9.937,x1=14.586,z0=-4.715,z1=4.965,paint=0xcfa94d;
      wet.rigid(s,w);wet.use(PAVE.mark);
      const stripe=(a,c,d,e,y=0)=>{
        const q=1/Math.hypot(c-a,e-d)*.037;
        const p=(x,z,k)=>at(x+k*(e-d)*q,.911+y,z-k*(c-a)*q);
        wet.quad(p(a,d,1),p(c,e,1),p(c,e,-1),p(a,d,-1),paint);
      };
      for(const x of [x0,x1])stripe(x,x,z0,z1,.002);
      for(const z of [z0,z1])stripe(x0,x1,z,z,.003);
      for(let i=-12;i<=12;i++)for(const k of [-1,1]){
        const a=x0+Math.max(0,i*.969),c=Math.min(x1,x0+i*.969+z1-z0);
        if(c-a<.12)continue;
        const f=x=>(k>0?z0:z1)+k*(x-x0-i*.969);
        stripe(a,c,f(a),f(c),k*.001);
      }
      wet.rigid();
      // Short folding yellow barriers and the rail at the overpass stair.
      b.rigid();
      b.rigid(s-3.351,1.554);
      insert(b,'freight',[-7.783,.901,s-3.351],-1,1,false,1,-Math.PI/2);
      b.rigid();
      box(MAT.grain,0x8a8980,6.657,1.011,-3.512,.641,.245,4.173);
      box(MAT.grain,0x55543f,6.657,1.126,-3.521,.494,.052,4.049);
      box(MAT.metal,0xc6c8bf,6.621,1.811,-2.384,.382,1.073,1.434);
      for(const k of [-1,1]){
        const z=-2.384+.352*k;
        box(MAT.metal,0xb4bcb8,6.414,1.796,z,.051,.934,.661);
        box(MAT.metal,iron,6.379,1.763,z-.237*k,.047,.118,.036);
        box(MAT.metal,0x767a77,6.637,1.185,z,.12,.241,.105);
        for(let j=0;j<4;j++)box(MAT.metal,0x5f6058,6.381,1.494-.027*j,z,.023,.011,.37);
      }
      for(let j=0;j<9;j++){
        const u=-5.336+j*.456;
        leaves(b,r,at(6.667,1.371,u),.696,6,7,[.43,.615,.274]);
      }
      for(const z of [-5.134,-1.723]){
        b.use(MAT.bark).post(-6.677,s+z,1.153,1.821,.059,0x614837,.031,8);
        for(let j=0;j<4;j++){
          const d=r(6.419,7.084),u=z+r(-.352,.36),h=r(2.627,2.897);
          line(b.use(MAT.bark),at(6.677,2.016,z),at(d,h,u),.028,0x584137);
          leaves(b,r,at(d,h,u),1.268,8,7,[.707,.343,.261]);
        }
      }
      for(const u of [4.162]){
        const a=-6.576;
        line(b.use(MAT.metal),[a,1.89,s+u-1.467],[a,1.89,s+u+1.467],.064,0xd79e32,9);
        for(let j=-3;j<=3;j++){
          const q=u+j*.413;
          for(const k of [-1,1]){
            const d=.24*k;
            b.use(MAT.metal);
            for(let f=0;f<4;f++)line(b,[a+d*(1-f*.25),.9+f*.247,s+q-.229*k*(1-f*.5)],
              [a+d*(.75-f*.25),.9+(f+1)*.247,s+q-.229*k*(.5-f*.5)],.029,(j+f)%2?0xe1ad33:0x35393a,5);
          }
        }
      }
      for(let j=0;j<17;j++){
        const z=s-36.187+j*1.52;
        box(MAT.metal,blue,6.489,1.44,z-s,.054,1.13,.072);
        for(const y of [1.087,1.913])box(MAT.metal,ash,6.489,y,z-s+.76,.054,.053,1.52);
        for(let k=1;k<9;k++)box(MAT.metal,0xb6d1df,6.489,1.49,z-s+1.52*k/9,.029,.835,.027);
      }
      b.rigid(s,w);
    }
  }else if(narrow){
    retail(-w,-4.224,[['一碗小面',6],['好邻居药房',9],['正街五金',7],['文具书店',7,2],['转角便利店',7,1],['早点',6]],5,1);
    retail(4.224,w,[['文印室',5],['课外阅读',7,2],['小卖部',7,1],['桃源果行',8],['小食店',6],['酉城照相馆',5]],4,0);
    stairs();
    classrooms(40.11,-.714,52,14,4,finish);
    for(const k of [-1,1]){
      fence(30.67,Math.min(4*k,27*k),Math.max(4*k,27*k),finish);
      tree(29.1,7.679*k,11.461,finish);
      tree(35.114,12*k,9.536,finish);
      box(MAT.grain,granite,30.925,finish+2.169,3.983*k,1.298,4.382,1.248);
      box(MAT.timber,wood,30.111,finish+2.081,k*3.982,.404,4.182,.391);
      box(MAT.timber,blood,29.927,finish+1.839,k*3.982,.227,3.643,.249);
      lantern(b,road+side*29.688,finish+3.501,s+3.071*k,.263);
      box(MAT.block,0xb9b3a1,27.402,finish+.732,4.116*k,5.651,1.451,.309);
      box(MAT.grain,granite,27.401,finish+1.504,4.114*k,5.864,.166,.412);
      for(let j=0;j<4;j++)box(MAT.grain,granite,24.611+j*1.681,finish+.913,4.113*k,.491,1.986,.496);
    }
    for(const k of [-1,1]){
      const v=at(30.482,finish+5.896,0),p=at(30.482+2.661*k,finish+4.32,0);
      const pt=(a,u,y=0)=>[a[0],a[1]+y,s+u];
      b.use(MAT.roof).quad(pt(v,-5.14),pt(v,5.14),pt(p,5.795),pt(p,-5.795),0x9c9f96,2.93,1.46);
      for(let j=-15;j<=15;j++)line(b.use(MAT.timber),pt(v,j*.341,-.131),pt(p,j*.38,-.094),.072,wood);
      box(MAT.timber,wood,30.481+2.616*k,finish+4.269,0,.233,.265,11.662);
    }
    box(MAT.timber,wood,30.168,finish+4.61,0,2.667,.769,9.31);
    box(MAT.timber,wood,30.168,finish+4.05,0,2.14,.733,9.309);
    box(MAT.timber,blood,29.701,finish+3.996,0,1.444,.983,7.236);
    placard(artKey(name),28.951,finish+3.55,0,7.081,.891,.44);
    foldedGate(30.516,-3.417,3.021);
    for(const [key,z,w] of [['红光巷',5.093,1.671],['实验小学门牌',-5.89,2.84]]){
      box(MAT.metal,iron,11.247,3.791,z,.164,.686,w+.066);
      placard(key,11.154,3.473,z,w,.623,.19);
    }
    placard('红光3',29.794,finish+1.73,4.084,.644,.237,.216);
    // A history panel recalls the former school. No reconstruction of a
    // particular Qing dynasty building is asserted here.
    box(MAT.timber,wood,25.89,finish+1.43,-3.794,2.473,1.253,.057);
    sign(b,'山墙',at(25.89,finish+.866,-3.744),2.319,1.14,-1,true,.115);
    if(!far)for(let j=0;j<4;j++)cable(b.use(),at(13.78+j*.138,9.529+j*.091,-4.396),
        at(13.539+j*.112,8.417+j*.117,4.371),1.134+.1*j,.012,iron,12);
  }else{
    stairs();
    const top=classrooms(38.32,-7.768,43.1,12,5,finish);
    classrooms(29.92,27.293,23.98,6,4,finish);
    classrooms(28.367,-36.41,16.49,5,4,finish);
    placard('正气卓越　责任担当',38.028,top-.287,-6.681,15.397,1.321,.354);
    for(const k of [-1,1]){
      const a=12.148*k;
      box(MAT.block,0xbbb29d,16.524,finish*.5,k*(w*.5+5.26),10.417,finish+.02,w-10.52);
      fence(13.816,Math.min(a,(w-.21)*k),Math.max(a,(w-.21)*k),finish);
      box(MAT.block,0xb4ac9c,12.874,1.531,k*(w/2+5.645),2.611,1.482,w-11.29);
      box(MAT.grain,granite,11.726,2.329,k*(w/2+5.645),.615,.16,w-11.29);
      for(let j=0;j<5;j++){
        const u=(13.21+j*6.976)*k;
        tree(15.12,u,r(7.1,10.389),finish);
        for(let z=0;z<5;z++)leaves(b,r,at(12.499,finish-.103,u-1.152+z*1.271),r(.8,1.33),far?3:9,7,[.64,.78,.518]);
      }
      box(MAT.tile,ash,20.781,finish+2.136,k*6.311,1.32,4.43,.976);
      box(MAT.fascia,0x8c5952,20.002,finish+2.033,k*6.311,.381,4.257,.644);
      for(let f=0;f<4;f++)box(MAT.metal,steel,19.77,finish+1.719+f*.409,k*6.311,.082,.113,.684);
      box(MAT.grain,0x938b77,14.736,finish-.436,k*8.739,5.621,1.469,4.629);
      box(MAT.tile,ash,14.742,finish+.281,k*8.739,5.794,.151,4.814);
      for(let j=0;j<12;j++)leaves(b,r,at(12.102+(j%4)*1.232,finish+.722,k*(7.367+Math.floor(j/4)*1.341)),1.041,far?4:10,7,[.666,.829,.661]);
      tree(14.602,k*8.936,k<0?8.08:7.033,finish+.178);
      fence(21.118,Math.min(6.74*k,14*k),Math.max(6.74*k,14*k),finish);
    }
    kiosk(21.223,-8.827);
    foldedGate(21.024,-5.999,5.745);
    box(MAT.grain,0x834f43,11.603,finish+.22,11.487,.834,2.903,9.868);
    box(MAT.tile,ash,11.074,finish+.46,11.438,.245,1.949,9.422);
    placard(artKey(name),10.931,finish-.381,11.436,9.21,1.658,.249);
    box(MAT.metal,0x844a38,20.457,finish+4.327,-.443,4.275,.433,19.797);
    box(MAT.tile,ash,20.154,finish+4.681,-.398,4.896,.307,21.244);
    for(let j=-10;j<=10;j++)box(MAT.metal,0x934e3b,19.477,finish+4.975,j*.994,3.755,.311,.132);
    placard('校门前',20.627,finish+.311,0,3.76,.612,.146);
  }
  b.rigid();
}

