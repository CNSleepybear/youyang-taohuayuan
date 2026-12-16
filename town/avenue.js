// The middle and southern avenues. Parts of the elevation are visible in
// dated photos. The unseen sides and neighbouring lots are an interpretation.
import {rng} from '../dayou/mesh.js';
import {MAT,PAVE,tint,line,leaves} from './mesh.js';
import {insert} from './kit.js';
import {sign} from './signs.js';
import {shadeTree} from './props.js';
import {frontage} from './storefront.js';

const iron=0x343c41,steel=0x909595,black=0x222323,ivory=0xe6e3de,beige=0xc1b6a6;
const slate=0x645f58,gray=0x9e998c,glass=0x354352;
function drawing({b,wet,far},t){
  const {road,side,s,w,face:f,depth:d,seed}=t;
  const r=rng(seed);
  const store=frontage(s,road,side);
  const at=store.at;
  const box=(u,v,y,a,m,h,c,shader=MAT.grain,k=0)=>b.use(shader,k).box(...at(u,v,y),m,h,a,c);
  const board=(u,v,y,a,h,c,mat=MAT.fascia,k=0,...uv)=>b.use(mat,k).panel(...at(u,v,y),a,h,c,side,...uv);
  const label=(text,u,v,y,a,h,k=.54)=>sign(b,text,at(u,v,y),a,h,side,false,k);
  const post=(u,v,y,h,r,c,k=MAT.metal,n=8)=>{
    const [x,,z]=at(u,v,y);
    b.use(k).post(x,z,y,h,r,c,r,n);
  };
  const cast=(id,u,v,y=0.916,scale=1)=>insert(b,id,at(u,v,y),side,scale);
  // Frontages and their wet paving follow the same chord of the street.
  wet.rigid(s,w);
  wet.use(PAVE.court).flat(...at(0,(10.42+f+2)*.5,.917),f-8.42,w*2,0x948f85);
  wet.rigid();
  function wall(height,ink,low=.612,offset=0){
    const depth=d-offset,x=f+offset;
    box(0,x+depth*.5,(height+low)*.5,2*w,depth,height-low,ink,MAT.fascia);
    box(0,x+depth*.5,height+.228,2*w+.034,depth+.186,.476,slate,MAT.grain);
    for(const k of [-1,1]){
      for(let j=0;j<3;j++){
        const v=x+depth*(.19+.31*j);
        const n=Math.max(1,Math.round((height-low-2.65)/3.33));
        for(let i=0;i<n;i++){
          const h=low+2.055+i*(height-low-2.279)/n;
          b.use(MAT.glass,i%4===0?.24:.04).page(...at(k*(w+.036),v,h),1.523,1.843,0x526175,side*k);
          if(!far)box(k*w,v,h-.016,.452,1.837,.136,gray);
        }
      }
    }
    if(t.inner){
      const cols=Math.round(2*w/3.57);
      for(let j=0;j<cols;j++){
        const a=2*w/cols;
        b.use(MAT.windows).panel(...at(-w+a*(j+.5),f+d+.054,low),a,height-low,ivory,-side,.247,1.224,.25*(j%4),.25*(j%2));
      }
    }
  }
  function pane(u,v,h,a,y,div,rows,bright=0,color=glass){
    board(u,v,h,a,y,color,MAT.office,bright);
    const depth=v-.054;
    for(const q of rows)box(u,depth,h+q*y,a+.062,.108,.069,iron,MAT.metal);
    for(let i=0;i<=div;i++){
      const edge=i===0||i===div;
      if(!edge&&far&&div>3&&i%2)continue;
      box(u+a*(i/div-.5),depth-.007,h+y*.5,edge?.095:.059,.119,y+.068,iron,MAT.metal);
    }
  }
  function door(u,v,h,a,height,lit=.013){
    pane(u,v,h,a,height,4,[0,.826,1],lit,0x111719);
    if(far)return;
    for(const j of [-1,1]){
      const x=u+.156*j;
      for(const z of [h+.927,h+1.664])line(b,at(x,v-.074,z),at(x,v-.224,z),.014,steel,6);
      post(x,v-.224,h+.866,.864,.018,0xc2c3ba);
      box(u+a*.25*j,v-.129,h+1.233,.033,.025,2.441,steel,MAT.metal);
      box(u+.021*j,v-.129,h+1.233,.028,.025,2.441,steel,MAT.metal);
      box(u+.559*j,v-.142,h+1.257,.748,.012,.053,0xd4d0bd,MAT.cladding);
    }
  }
  const spade=(u,v,y,l,m)=>{
    box(u,v,y-.183,l,m,.366,0x78786f,MAT.waterStone);
    box(u,v,y+.038,l+.16,m+.15,.144,0xaea490,MAT.springStone);
    box(u,v,y+.102,l-.14,m-.19,.094,0x484734,MAT.bark);
    const count=Math.max(2,Math.ceil(l/(far?1.264:.54)));
    for(let j=0;j<count;j++){
      const loc=at(u-l*.5+l*(j+.5)/count,v+r(-.211,.234),y+r(.367,.571));
      leaves(b,r,loc,r(.524,.863),far?2:6,j%2?6:8,j%7?[.569,.761,.346]:[.903,.69,.38]);
    }
  };
  return {b,far,t,f,d,w,r,at,store,box,board,label,post,cast,wall,pane,door,spade};
}

// Tujia Baqian. The public exterior pair shows two recessed commercial
// floors, paired dark masonry fins, louvres and open concrete balconies.
function terrace(g){
  const {b,far,r,at,box,board,post,cast,wall,pane,door,spade,t,w,f}=g;
  const height=21.97,n=12,bay=(2*w-6.17)/n,span=bay*n;
  const light=0xf4f6f4;
  wall(height,light,.673,2.211);
  box(0,f+1.136,5.424,span,1.977,9.35,light,MAT.wall);
  for(const k of [-1,1]){
    const x=k*(w-1.514);
    box(x,f+.539,11.28,3.028,3.825,21.44,0x736e67,MAT.slate);
    box(x,f+.411,22.113,3.05,3.717,.266,slate);
    for(let j=0;j<5;j++){
      pane(x,f-1.393,2.145+4.077*j,1.294,2.363,2,[.77],j===2?.529:.011);
      box(x,f-1.517,2.126+4.077*j,1.546,.368,.106,gray);
    }
    // Open terrace at the ends. Grey masonry turns around the end frame.
    box(k*(span*.5-2.014),f+1.051,17.591,4.013,2.523,8.434,0x8d8983,MAT.slate);
  }
  for(let i=0;i<=n;i++){
    const u=i*bay-span*.5;
    if(i===0||i===n){
      box(u,f-.161,5.46,.773,.756,9.17,slate,MAT.slate);
      continue;
    }
    box(u,f-.031,5.491,1.098,.468,9.274,light,MAT.wall);
    for(const j of [-1,1]){
      box(u+j*.191,f-.431,5.415,.328,.71,9.339,0x78756f,MAT.slate);
      box(u+j*.189,f-.462,10.132,.366,.747,.116,slate);
    }
    if(!far&&i%3===1){
      post(u,f-.724,1.054,10.273,.069,0xb7b6b1);
      for(let j=0;j<5;j++)post(u,f-.726,1.494+j*1.951,.047,.082,0x979692);
    }
  }
  for(let i=0;i<n;i++){
    const u=(i+.5)*bay-span*.5,a=bay-.938;
    const glow=[.048,.024,.052,.043,.012,.641][i%6];
    door(u,f+.038,.962,a-.221,2.956);
    box(u,f-.139,.954,a+.092,.618,.081,gray);
    board(u,f+.086,4.097,a-.178,.574,iron,MAT.shutter);
    if(!far)for(let j=0;j<7;j++)box(u,f+.02,4.137+.077*j,a-.187,.106,.024,0x686660,MAT.metal);
    pane(u,f+.029,5.204,a,3.439,3,[0,.496,.726,1],glow,0x354556);
    box(u,f-.074,8.735,a+.222,.486,.138,slate,MAT.slate);
    // Upper railings sit in front of a separate row of sliding doors.
    board(u,f+2.173,9.915,bay-.086,3.793,0x999b97,MAT.tile);
    pane(u,f+2.073,10.037,a-.316,2.841,3,[.788],glow);
    box(u,f+.69,10.004,bay,3.224,.269,0xb9b6aa);
    box(u,f-.61,10.533,bay,.258,1.054,light,MAT.tile);
    box(u,f-.659,11.077,bay,.355,.117,slate,MAT.slate);
    box(u-bay*.5,f+.786,11.869,.298,3.133,3.466,slate,MAT.slate);
    for(let j=0;j<2;j++){
      const h=13.632+j*3.912;
      const end=i===0||i===n-1;
      pane(u,end?f-.264:f+2.146,h+.79,bay-1.23,2.575,3,[.724],(i+j)%5===2?.62:.084);
      box(u,f+.876,h,bay,2.844,.261,slate);
      if(i%3!==2&&!end){
        box(u,f-.531,h+.986,bay,.061,.067,iron,MAT.metal);
        if(!far)for(let j=0;j<14;j++)box(u+bay*(j/14-.5),f-.53,h+.54,.033,.04,.918,iron,MAT.metal);
      }
      if(i%3===0)box(u-bay*.5,f+.737,h+1.914,.412,3.278,3.977,slate,MAT.slate);
    }
    box(u,f+.724,21.544,bay,3.848,.427,ivory,MAT.cladding);
    box(u,f+.631,21.911,bay,3.88,.269,slate,MAT.slate);
  }
  for(const k of [-1,1]){
    const l=w-7.38,u=k*(w/2+2.991);
    spade(u,13.381,1.241,l,1.961);
    for(let j=0;j<3;j++){
      const [x,,s]=at(k*(9.51+j*9.03),13.891,1.369);
      shadeTree(b,rng(14621+7*k+j),x,s,r(5.91,8.35),far,false,1.378,[.756,.832,.617]);
    }
    if(!far)cast('pavilionlit',k*6.834,13.03);
  }
  if(!far){
    cast(t.plate,17.56,12.527);
    for(const u of [-17.66,14.9,15.75,16.32,18.96,19.82]){
      leaves(b,r,at(u,12.734,1.454),.592,6,9,[.648,.741,.437]);
    }
  }
  else g.label(t.name,17.56,12.16,1.348,5.18,1.149);
}

// Street-level setbacks, public counter and separate stair tower. The
// positions are taken from the traffic sketch, the elevations are designed
// here. Keep lobbies dark under the portico even at midday.
function publicHall(g){
  const {b,t,w,f,box,label,r,at,pane,door,far,post,board,wall,spade}=g;
  const court=t.name==='法院',power=t.name==='供电',college=t.name==='党校';
  const service=t.name==='人社',water=t.name==='水利';
  const panels=court?9:power?8:college?7:6;
  const bay=2*w/panels;
  const stone=court?0xdad6ca:college?0xc08469:service?0xe1dccf:power?0xe2e1dc:0xb8c4c7;
  const cap=power?0x016861:water?0x28495d:college?0x823428:service?0x41566d:0x877966;
  const color=power?0x244742:service?0x38516a:0x394c5a;
  const delta=3.542,high=5.61+delta*t.floors;
  const half=court?8.926:college?6.479:service?6.281:power?7.621:5.204;
  const slot=college?-2.311:power?3.916:service?1.534:0;
  wall(high,stone);
  box(0,f+.429,high+.68,2*w+.169,2.317,.586,cap,MAT.metal);
  box(0,f+2.899,high+.991,2*w+.227,5.871,.137,ivory,MAT.cladding);
  box(0,f+7.75,high+1.156,8.046,7.774,2.766,gray,MAT.wall);
  box(0,f+7.75,high+2.686,8.373,7.978,.224,slate);
  // Rain strips and projecting brows on every bay. Service wings have a
  // continuous stair window, with real intermediate landings.
  for(let j=0;j<panels;j++){
    const u=-w+bay*(j+.5),middle=Math.abs(u-slot)<half;
    const core=!court&&j===(power?1:panels-1);
    const returnWall=(j===0||j===panels-1)&&!core;
    const shift=returnWall?(college?1.861:.744):0;
    const edge=f-shift;
    if(court&&middle){
      board(u,f-.13,5.47,bay-.024,delta*(t.floors-1)-.213,0x485765,MAT.curtain,.017);
    }
    if(returnWall){
      box(u,edge+shift*.5,high*.5+.384,bay,shift+.06,high-.768,stone,college?MAT.roughcast:MAT.fascia);
      box(u,edge+.23,high+.454,bay+.12,shift+1.157,.709,cap,MAT.cladding);
    }
    if(core){
      box(u,edge+.18,high*.5+.931,bay-.048,2.47,high+.123,cap,MAT.cladding);
      box(u,edge-.274,high+1.57,bay+.41,3.742,1.121,ivory,MAT.tile);
      for(let j=0;j<2;j++)box(u+(j-.5)*(bay-.442),edge-.912,high*.5+.863,.481,1.141,high+.637,ivory,MAT.tile);
    }
    for(let i=0;i<t.floors;i++){
      const h=5.47+i*delta;
      if(core){
        pane(u,edge-1.074,h,bay-1.206,delta,4,[.424,.866],.07,color);
        box(u,edge-1.136,h+.139,bay-.793,.234,.241,steel,MAT.metal);
        continue;
      }
      if(court&&middle&&i!==t.floors-1)continue;
      const aperture=returnWall?.508:college?.529:power?.926:water?.484:.747;
      const window=bay*aperture;
      const width=power?bay-.166:window+.45;
      box(u,edge-.177,h+1.932,width,.364,2.672,returnWall?slate:0xb3b7b4,MAT.cladding);
      const rows=service?[.274,.747]:college?[.716]:court?[.188,.816]:power?[.473]:[.218,.691];
      pane(u,edge-.376,h+.779,window,2.253,returnWall?2:power?5:college?2:water?2:3,rows,(i+j*3)%8===2?.672:.012,color);
      box(u,edge-.262,h+.66,width+.15,.713,.192,returnWall?ivory:gray);
      box(u,edge-.348,h+3.176,width+.277,.874,.144,cap,MAT.cladding);
      if(!far&&i<4&&(j===0||j===panels-1)&&(i+j)%2&&!middle){
        insert(b,'ac',at(u+.039,edge-.44,h+.051),t.side,.89);
      }
    }
    const column=u-bay/2+.063;
    box(column,edge-.112,high*.5+2.699,.24,.37,high-5.314,returnWall?cap:beige,MAT.tile);
    if(!middle){
      const a=bay-.729;
      box(u,edge-.118,3.186,bay,.23,4.641,slate,MAT.slate);
      pane(u,edge-.264,1.437,a,3.223,4,[.764],power?.517:.1);
      box(u,edge-.252,1.181,a+.29,.509,.521,gray);
      board(u,edge-.253,4.742,bay-.04,.427,cap,MAT.shutter);
    }
    if(!far&&!middle&&j%2===1){
      post(column+.235,edge-.383,1.068,high-.528,.072,steel);
      for(let j=0;j<6;j++)post(column+.235,edge-.385,2.795+j*3.592,.073,.094,iron);
    }
  }
  // Portico with an exposed row of columns and a second, recessed wall.
  const top=court?high-delta-.237:college?9.297:power?6.674:5.872;
  const start=f-3.41;
  if(power){
    for(let j=0;j<t.floors;j++){
      const h=5.565+j*delta;
      box(0,f-1.172,h,w*2,1.09,.474,ivory,MAT.cladding);
      box(0,f-1.621,h-.144,w*2,.389,.146,cap,MAT.metal);
      if(!far)for(let i=-6;i<=6;i++){
        box(i*(w-.17)/6,f-.716,h,.312,1.37,.348,0x737570,MAT.cladding);
      }
    }
    box(w*.516,f-.813,high+1.943,w*.913,3.262,2.137,cap,MAT.cladding);
    box(w*.516,f-.893,high+3.008,w*.94,3.674,.281,ivory,MAT.tile);
  }
  if(service){
    // Stone returns around the recessed blue glass in the stair lobby.
    for(const k of [-1,1]){
      const x=k*(w*.5+1.198);
      box(x,f-1.127,high/2+2.448,.979,2.47,high-4.936,beige,MAT.fascia);
      box(x,f-2.422,high/2+2.658,.393,.278,high-5.263,cap,MAT.cladding);
    }
    for(let j=0;j<5;j++){
      box(w-10.33+.379*j,f-.752,high/2+2.486,.167,1.893,high-4.952,0xb7ac9d,MAT.metal);
    }
    box(0,f-.074,high+1.364,w*1.369,5.924,.639,ivory,MAT.fascia);
  }
  if(college){
    for(let j=0;j<=panels;j++){
      const u=(j/panels-.5)*(w*2-.513);
      if(Math.abs(u-slot)<half)continue;
      box(u,f-1.207,high/2+.677,.633,2.694,high-.838,0xb87958,MAT.roughcast);
      box(u,f-2.36,high+.299,.887,.751,.634,beige,MAT.tile);
    }
    box(0,f+3.224,high+.788,2*w+1.26,12.125,.868,slate,MAT.roof);
    for(const k of [-1,1]){
      b.use(MAT.roof).quad(at(-w,4.021+f,high+4.469),at(w,4.021+f,high+4.469),
        at(w+.659,4.021+f+k*6.851,high+1.13),at(-w-.659,4.021+f+k*6.851,high+1.13),
        0x695955,w*.924,4);
    }
  }
  box(slot,f-.429,3.227,half*2+.174,.955,4.693,cap,MAT.slate);
  for(let j=-1;j<=1;j++)door(slot+j*half*.616,f-.933,1.439,half*.563,3.374,j===0?.638:.181);
  if(court)for(let i=0;i<4;i++){
    const y=5.229+delta*i;
    box(slot,f-1.043,y,2*half,1.313,.241,beige);
    box(slot,f-1.612,y+1.19,2*half,.083,.073,iron,MAT.metal);
    if(!far)for(let j=-12;j<=12;j++)box(slot+half*j/12,f-1.612,y+.647,.035,.043,1.106,iron,MAT.metal);
  }
  for(let k=0;k<=3;k++){
    box(slot,f-1.978+.169*k,.973+.134*k,2*half+.311-.173*k,4.29-.339*k,.131,0xbcb9b2,MAT.waterStone);
    box(slot,f-4.113+.338*k,.994+.134*k,2*half+.31-.17*k,.091,.076,0x939592,MAT.cladding);
  }
  const legs=court?6:4;
  for(let i=0;i<legs;i++){
    const u=slot+(2*i/(legs-1)-1)*(half-.491);
    const base=1.342;
    box(u,start,base+.307,.873,.895,.617,gray,MAT.waterStone);
    if(court){
      post(u,start,base+.603,top-base-.829,.331,0xe1ddd2,MAT.springStone,far?8:16);
      for(const [h,r] of [[.554,.407],[.719,.379],[top-base-.289,.437]])post(u,start,base+h,.142,r,ivory,MAT.waterStone,12);
      box(u,start,top-.117,.978,.986,.277,beige);
    }else{
      box(u,start,(base+top)*.5,.512,.743,top-base,ivory,MAT.fascia);
      box(u,start-.379,(base+top)*.5,.091,.038,top-base,cap,MAT.metal);
    }
    if(!far)box(u,start+.941,top-.053,.529,.537,.133,0xffdfc0,MAT.lit,1.316);
  }
  box(slot,f-2.138,top+.211,2*half+.91,5.34,.476,slate,MAT.cladding);
  box(slot,f-1.88,top+.863,2*half+.526,4.98,.916,cap,MAT.cladding);
  const front=f-4.624,caption=service?'人社服务':t.name;
  if(court||college){
    box(slot,f-1.945,top+1.363,2*half+1.069,5.199,.197,beige,MAT.springStone);
    box(slot,f-1.945,top+1.569,2*half+1.21,5.312,.233,slate,MAT.waterStone);
  }
  const width=court?14.2:college?11.738:service?8.561:power?10.37:8.797;
  box(slot,front+.123,top+.862,width+.185,.274,1.389,cap,MAT.metal);
  label(caption,slot,front-.036,top+.257,width,1.216,court?.213:power?.721:.433);
  if(court)label('服务中心',slot,f-1.761,4.831,6.69,.772);
  if(service)label('南路292',slot-half+.491,start-.387,2.91,.489,.296);
  for(const k of [-1,1]){
    const end=slot+k*(half+1.381),length=w-Math.abs(end)-.694;
    if(length<1.476)continue;
    const u=end+k*length*.5;
    spade(u,13.016,1.348,length,1.462);
    if(length>4.371){
      const [a,,s]=at(u+.317*k,13.169,1.469);
      shadeTree(b,r,a,s,college?9.882:6.756,far,false,1.46);
    }
    if(far)continue;
    if(k>0&&length>4.87&&!power){
      const title=service?'人社':college?'党校':court?'法院':'水利';
      const a=Math.min(length-.539,8.872);
      box(u,12.197,1.953,a+.179,.379,1.398,0x817564,MAT.springStone);
      label(title,u,11.989,1.471,a,.941,.147);
    }else{
      for(let i=0;i<2;i++)post(u+(i-.5)*2.234,12.311,1.133,1.929,.044,steel);
      box(u,12.288,2.44,2.88,.147,1.363,steel,MAT.metal);
      label(power?'办事指引':'公告',u,12.193,2.632,2.817,.434,.293);
      for(let i=0;i<4;i++)box(u+(i-1.5)*.642,12.188,2.219,.538,.011,.676,i===1?beige:ivory,MAT.cladding);
    }
    for(const u of [slot+k*(half-.277)]){
      const low=at(u,f-4.69,1.867),high=at(u,f-2.408,2.429);
      line(b,low,high,.034,steel,7);
      post(u,f-4.69,.917,.951,.026,steel);
      post(u,f-2.408,1.397,1.036,.026,steel);
    }
  }
}

// The street turns onto Xiangzhang Road here. The name belongs on the
// corner facing the crossing as well as on the avenue, with a shallow
// treatment on the river side to keep the towpath clear.
function newsroom(g){
  const {b,f,w,at,t,box,wall,pane,label,far,door}=g;
  const high=19.986,blue=0x3a535e;
  wall(high,ivory);
  for(let i=0;i<6;i++){
    const u=w*(2*i/6-1)+w/6;
    for(let j=0;j<4;j++){
      const y=5.474+j*3.56;
      pane(u,f-.053,y+.476,w/3-.61,2.639,3,[.728],(i+j)%6?.09:.711,0x36536a);
      box(u,f-.245,y+.349,w/3,.588,.284,blue,MAT.cladding);
    }
    if(i===0||i===1)door(u,f-.075,1.031,w/3-.343,3.2,.463);
    else pane(u,f-.064,1.282,w/3-.7,2.92,3,[.801],.261,glass);
    box(u+w/6-.101,f-.113,10.379,.234,.579,19.637,beige,MAT.cladding);
  }
  const dark=0x243439;
  const v=f+t.depth*.48;
  for(let i=0;i<4;i++){
    const y=5.496+i*3.561;
    b.use(MAT.curtain).page(...at(-w-.079,v,y+.481),t.depth-1.039,2.665,0x37576b,-1);
    box(-w-.163,v,y+.391,.383,t.depth-.947,.342,blue);
  }
  const z=-w+5.331;
  box(z,f-.533,4.935,11.713,1.631,1.387,dark,MAT.metal);
  box(z,f-.822,4.231,12.23,2.817,.215,ivory,MAT.cladding);
  label('新闻中心',z,f-1.369,4.441,9.737,1.116,.681);
  box(-w-.156,v,4.936,.547,t.depth+.28,1.383,dark,MAT.metal);
  sign(b,'新闻中心',at(-w-.446,v,4.437),9.543,1.093,-1,true,.671);
  box(z,f,1.002,11.257,1.21,.169,gray);
  box(z,f-.369,19.884,11.782,1.374,1.084,blue,MAT.cladding);
  box(z,f+.727,20.519,12.237,4.139,.232,ivory,MAT.tile);
  box(-w+7.53,v,20.973,5.499,5.491,2.063,gray,MAT.tile);
  if(!far){
    insert(b,'antenna',at(-w+7.53,v,22.027),1,1.66);
    for(let j=0;j<3;j++)insert(b,'ac',at(w*.43,f-.19,5.59+j*3.55),1);
  }
}

const districtShops=[['小家电',1],['鲜面坊',0],['城南药房',3],['包子铺',0],['霓裳',2],['生鲜行',2],['照相',5],
  ['米粉店',0],['晒图',1],['理发',11],['酸汤鱼',4],['便民超市',7],['油茶馆',0],['自行车行',3],['坝坝面',6]];
function retail(g,lo,hi,start,step=1){
  const {box,f,store,b,far,t,at}=g;
  const n=Math.max(2,Math.round((hi-lo)/5.516)),size=(hi-lo)/n;
  for(let i=0;i<n;i++){
    const p=lo+size*i,v=f+(i%3)*.114;
    const [title,cell]=districtShops[(start+step*i)%districtShops.length];
    store.shop(b,[p+.083,v],[p+size-.083,v],title,cell,far,{light:.436+(i%4)*.093,shutter:i===n-1&&start%4===0});
    if(!far&&i%2===1){
      const c=i%3===1?0x7e4330:0x385555;
      box(p+size*.5,v-.526,3.893,size-.229,1.291,.091,c,MAT.cladding);
      box(p+size*.5,v-1.117,3.841,size-.229,.073,.204,c,MAT.cladding);
      for(const j of [-1,1]){
        const u=p+size*(.5+.41*j);
        line(b.use(MAT.metal),at(u,v-.812,3.872),at(u,v-.107,3.411),.025,steel,5);
      }
    }
    box(p,v+.693,2.529,.288,1.941,3.335,slate,MAT.slate);
    if(!far&&i%3===2&&size>4.752){
      insert(b,'ac',at(p+.729,f-.303,5.284),t.side,.916);
    }
  }
}

function apartments(g,center,length,offset,base,count,style){
  const {t,far,f,r,box,board,b,at,post}=g,side=t.side;
  const depth=14.631,dy=3.056,high=count*dy,top=base+high;
  const pale=[0xe4e0d2,0xe1dbd6,0xe7e7df,0xd4d7d2][style];
  const band=[0x826451,0x59565b,0x7b8584,0x96543f][style];
  const outer=f+offset,core=outer+.492;
  box(center,core+depth/2,base+high*.5,length,depth,high,pale,MAT.tile);
  box(center,core+depth/2,top+.362,length+.16,depth+.27,.758,band,MAT.cladding);
  box(center,core+depth/2,top+.794,length+.362,depth+.466,.122,slate);
  box(center,core+depth*.38,top+2.041,6.544,5.469,3.335,pale,MAT.fascia);
  box(center,core+depth*.38,top+3.692,6.849,5.621,.22,band);
  const n=Math.round(length/(style===0?3.468:3.216)),bay=length/n;
  for(const k of [-1,1]){
    const u=center+k*(length/2+.027);
    b.use(MAT.windows).page(...at(u,core+4.79,base),2.82,high,pale,k*side,.25,count*.25,.25,0);
    b.page(...at(u,core+11.12,base),2.61,high,pale,k*side,.25,count*.25,0,0);
    box(u,core+.925,base+high*.5,.256,1.958,high,band,MAT.cladding);
    if(!far)post(u,core+12.736,base,high,.097,0xb1ada5);
    b.use(MAT.windows).panel(...at(center,core+depth+.036,base),length,high,pale,-side,length/13,count*.25);
  }
  for(let j=0;j<n;j++){
    const u=center+(j+.5-n/2)*bay;
    const end=j===0||j===n-1,stair=j===Math.floor(n/2);
    const loggia=!end&&!stair&&(j+style)%3===1;
    const out=outer-(end?.71:stair?-.368:loggia?1.134:.162);
    const stroke=end?band:stair?gray:pale;
    box(u,(out+core+.261)/2,base+high/2,bay+.021,core-out+.269,high,stroke,end&&style===3?MAT.roughcast:MAT.tile);
    if(loggia||end)box(u,out+.758,top+.428,bay+.143,1.917,.817,stroke,MAT.tile);
    const ink=stair?tint(pale,.797):pale;
    for(let i=0;i<count;i++){
      const h=base+i*dy,id=Math.floor(r(0,16));
      if(stair){
        board(u,out-.071,h+.39,bay*.613,2.424,0x4b5d5c,MAT.glass,i%3===0?.39:.107);
        box(u,out-.129,h+1.618,bay*.71,.202,.086,steel,MAT.metal);
        if(!far)box(u,out-.119,h+1.616,.076,.196,2.433,steel,MAT.metal);
      }else{
        const x=loggia?.21:.249;
        const span=loggia?bay*.838:bay-.31;
        const low=h+(loggia?.693:.018);
        const type=loggia?MAT.balcony:MAT.windows;
        board(u,out-.067,low,span,dy-(low-h),ink,type,0,.244,x,.25*(id%4),.25*(id>>2)+(loggia?.028:0));
        if(!far&&i<9){
          const shade=style===3&&j%3===0?0x72564c:0x96938a;
          box(u,out-.178,h+.681,bay-.149,.482,.129,shade,MAT.grain);
          if(loggia){
            for(const z of [1.071,1.383])box(u,out-.298,h+z,bay,.062,.052,iron,MAT.metal);
            for(let l=0;l<7;l++)box(u+(l-3)*bay/7,out-.295,h+.978,.032,.039,.843,iron,MAT.metal);
          }else if(i<4&&j%3===0&&i%2===1)insert(b,'ac',at(u-.463,out-.23,h+.078),side,.796);
        }
      }
      box(u,out-.037,h+.137,bay,.345,.261,stair?band:style===2&&i===count-2?gray:pale,MAT.tile);
    }
    box(u-bay*.5,out-.032,base+high*.5,.237,.316,high+.224,stair||j%4===0?band:slate,MAT.cladding);
  }
}

// A rear court seen through the entrance, shops on both sides at street
// depth and a second skyline set farther back from the street.
function estate(g){
  const {f,w,t,b,r,box,at,pane,label,cast,spade,far,post}=g;
  const style=['伴山华府','盛世华典','酉州花园','阳光佳苑'].indexOf(t.name);
  const arch=[7.181,6.379,5.804,5.846][style],middle=style===2?-1.79:0;
  const span=2*w,stone=[0xbda894,0x735746,0xc5c3ba,0x934d41][style];
  const cornice=[0x654d43,0xbca687,0x858776,0x625853][style];
  const tall=style===0||style===1;
  const base=tall?8.695:5.58,back=f+t.depth;
  for(const k of [-1,1]){
    const u=middle+k*arch,x=k*w,mid=(x+u)*.5,l=Math.abs(u-x);
    box(mid,(back+f+1.59)/2,(base+.41)*.5,l,t.depth-1.59,base-.41,stone,MAT.fascia);
    box(mid,f+.209,base-.171,l,1.816,.536,cornice,MAT.cladding);
    if(tall){
      const n=Math.round(l/4.66);
      for(let i=0;i<n;i++){
        const p=u+k*(i+.5)*l/n;
        pane(p,f+.313,5.581,l/n-.318,2.571,4,[.733],(i+style)%4?.011:.683,0x345263);
        box(p,f+.744,6.818,l/n,1.063,3.369,stone,MAT.tile);
      }
    }
    retail(g,Math.min(x,u),Math.max(x,u),style*3+(k>0?5:0),style===1?2:1);
    box(mid,f+.517,5.329,l+.037,2.366,.247,cornice,MAT.waterStone);
    box(u+k*.554,f+4.361,3.114,1.105,9.35,4.782,stone,MAT.slate);
    if(k<0){
      spade(u+3.313,f+1.961,1.39,6.335,2.222);
      if(!far)cast(t.plate,u+3.218,f+.674);
      else label(t.name,u+3.218,f+.313,1.386,5.118,1.127);
    }else{
      const width=2.53;
      box(u-1.616,f+2.831,2.327,width,3.094,2.859,0xcac5be,MAT.metal);
      pane(u-1.616,f+1.261,1.572,width-.203,1.872,3,[.833],.42);
      box(u-1.616,f+2.891,3.873,width+.549,4.302,.316,cornice,MAT.metal);
      label('人行入口',u-1.62,f+.706,3.582,2.76,.65,.632);
      b.use(MAT.office).page(...at(u-2.91,f+2.85,1.622),2.736,1.675,0x40575a,t.side);
    }
    box(u,f-.036,4.111,.633,1.168,6.524,cornice,MAT.slate);
    for(const h of [1.107,6.484])box(u,f-.054,h,.865,1.449,.509,slate,MAT.waterStone);
    if(!far)cast('pavilionlit',u-k*.956,f+.08,.916,.724);
  }
  box(middle,f+1.86,6.937,arch*2+1.954,6.374,1.384,cornice,MAT.cladding);
  box(middle,f+1.771,7.764,arch*2+2.721,7.729,.342,stone,MAT.slate);
  if(style===2||style===3){
    const top=8.991,edge=f+1.741;
    for(const k of [-1,1])b.use(MAT.roof).quad(at(middle-arch-1.43,edge,top),at(middle+arch+1.43,edge,top),
      at(middle+arch+1.43,edge+k*4.045,7.811),at(middle-arch-1.43,edge+k*4.045,7.811),0x6e6150,8,2.3);
  }
  label(t.name,middle,f-1.35,6.309,6.638,1.237,.494);
  box(middle,f+11,1.011,arch*2+.22,18.747,.182,0x818477,MAT.waterStone);
  box(middle,back,2.356,2*arch+.188,.452,3.397,0xb1aa98,MAT.fascia);
  // Enclosed drive and recessed compound in perspective.
  for(let k=0;k<4;k++){
    const [x,,z]=at(middle-arch+2.17+k*3.542,back-1.47,.987);
    shadeTree(b,r,x,z,r(6.335,10.211),far,false,1.047);
  }
  const p=middle+arch-3.494;
  post(p,f+6.28,1.051,1.029,.124,0xe88a2f);
  for(let j=0;j<11;j++)box(p-.23-.442*j,f+6.28,1.935,.442,.108,.142,j%2?0xe3dfce:0xaf3529,MAT.metal);
  const width=w-2.81;
  if(style===2){
    apartments(g,-w*.5-2.376,w-5.25,1.227,base,6,style);
    apartments(g,w*.5+2.876,w-5.95,.237,base,6,style);
    box(middle,back+2.267,7.071,arch*2+2.076,4.772,13.53,ivory,MAT.tile);
    boardCourt(g,middle,back-.209,11.8,4);
  }else{
    for(const k of [-1,1]){
      apartments(g,k*(w*.5+.827),width,k<0?1.511:.522,base,t.floors+(k===1&&style===1?2:0),style);
    }
  }
}
function boardCourt(g,center,at,width,n){
  for(let j=0;j<n;j++)for(let i=0;i<4;i++){
    g.board(center+(i-1.5)*width/4,at,1.54+j*3,width/4,2.996,ivory,MAT.windows,0,.247,.248,.25*i,.25*j);
  }
}

// East landing at Bijin. Roof beds, grey steel along the south end and
// a much lower skyline than the west bank. The storefront is conjectural.
function department(g){
  const {t,b,far,r,at,w,f,d,wall,pane,post,board,box,store,cast,label}=g;
  const red=0x922d29,charcoal=0x4a413b;
  const crown=21.358,center=-7.793,size=27.701;
  wall(crown,beige,.66,3.36);
  // A narrower row of dwellings stands above the shops.
  for(let k=0;k<4;k++){
    const band=w*.5;
    const u=(k-1.5)*band;
    const left=k===0||k===3;
    const top=crown+(k===2?2.994:0);
    box(u,f+1.917,13.603,band-.024,3.352,16.311,left?0x9d9487:beige,MAT.tile);
    box(u,f+d*.5,top+.243,band,d,.613,slate);
    if(k===2)box(u,f+d*.5,top-1.34,band,d,2.943,beige,MAT.tile);
    for(let j=0;j<(k===2?5:4);j++){
      const h=9.239+j*2.991;
      for(let i=0;i<4;i++){
        const x=u+(i-1.5)*band/4,id=Math.floor(r(0,16));
        board(x,f+.076,h,band/4-.027,2.985,ivory,i===1||i===2?MAT.balcony:MAT.windows,
          0,.249,.249,.25*(id%4),.25*(id>>2));
        if(!far&&i===0&&j%2===1)cast('ac',x+.479,f-.084,h+.177,.964);
      }
      box(u,f+.023,h+.138,band+.013,.584,.209,gray);
      if(!far&&k%2===0){
        box(u,f-.456,h+.973,band,.064,.051,steel,MAT.metal);
        for(let j=0;j<23;j++)box(u+(j-11)*band/23,f-.456,h+.612,.038,.059,.956,steel,MAT.metal);
      }
    }
    box(u-band*.5+.138,f-.028,15.487,.48,.784,12.62,beige,MAT.fascia);
    box(u,f+.304,top+.478,band+.13,2.883,.221,black);
    // Roof vegetable beds behind the parapet and a lean-to frame.
    for(const sign of [-1,1]){
      box(u+sign*(band/2-.083),f+d/2,top+1.06,.194,d,1.074,gray);
      box(u,f+d/2+sign*(d/2-.116),top+1.088,band,.225,1.12,gray);
    }
    if(k!==3){
      for(let j=0;j<3;j++){
        const x=u-3.44+3.217*j;
        box(x,f+5.384,top+.793,2.71,6.941,.441,0x876d53);
        b.use(MAT.bark).flat(...at(x,f+5.384,top+1.031),6.656,2.48,0x564737);
        for(let q=0;q<5;q++)leaves(b,r,at(x+r(-.626,.626),f+2.761+q*1.238,top+1.478),1.104,far?2:7,6,[.577,.797,.382]);
      }
      if(!far)cast('solar',u+1.772,f+10.526,top+.613,.953);
    }else{
      for(const x of [-5.738,5.738])for(const a of [1.636,d-1.658])
        post(u+x,f+a,top+.41,2.933,.082,steel);
      for(const dir of [-1,1]){
        const a=f+d/2;
        b.use(MAT.sheet).quad(at(u-6.039,a,top+4.662),at(u+6.039,a,top+4.662),
          at(u+6.039,a+dir*(d/2-.498),top+3.217),at(u-6.039,a+dir*(d/2-.498),top+3.217),
          0x4d6979,11,7);
      }
    }
  }
  for(const k of [-1,1]){
    box(center+k*(size/2-.263),f-.883,4.996,.872,2.171,8.186,charcoal,MAT.slate);
  }
  // Shopfront, recessed arcade and fascia carried around the corner.
  box(center,f+.238,7.31,size,4.006,3.677,red,MAT.cladding);
  box(center,f-.996,5.296,size+.219,3.915,.379,0x575050,MAT.metal);
  box(center,f-.462,9.149,size+.254,3.042,.301,beige,MAT.grain);
  for(let i=0;i<3;i++){
    const u=center+(i-1)*5.67;
    if(i===1){
      // Recess the sliding doors into the returns. The central opening and
      // the floor are clear of mullions all the way to the mat.
      b.use(MAT.arcade,.692).panel(...at(u,f+3.133,.971),5.46,3.61,0xece5dc,1,.976,.214,.012,.269);
      label('渝都入口',u,f-.507,4.286,5.911,.849,.914);
      box(u,f-.406,4.691,5.956,.153,.894,red,MAT.cladding);
      box(u,f+1.442,.929,5.432,3.463,.061,0xafa69c,MAT.springStone);
      box(u,f+1.411,4.371,5.639,3.617,.213,beige,MAT.tile);
      box(u,f+.746,.977,3.849,1.738,.037,0x842324,MAT.grain);
      box(u,f+.573,4.037,5.511,.257,.412,steel,MAT.metal);
      for(const q of [-1,1]){
        box(u+q*2.755,f+1.503,2.639,.246,3.283,3.382,beige,MAT.cladding);
        box(u+q*2.776,f-.096,2.641,.333,.284,3.372,charcoal,MAT.slate);
        box(u+q*1.842,f+.636,2.376,.062,.146,2.873,steel,MAT.metal);
        box(u+q*2.247,f+.651,1.953,.882,.154,.083,red,MAT.cladding);
        for(const y of [1.033,3.788])box(u+q*2.247,f+.651,y,.882,.132,.073,steel,MAT.metal);
        if(far)continue;
        for(const j of [0,1,2])box(u+q*1.723,f+.343+.994*j,4.212,.371,.27,.076,0xffe9c9,MAT.lit,1.638);
        for(let j=0;j<13;j++)box(u+q*2.555,f+.794+.169*j,2.479,.111,.067,2.992,0x846455,MAT.timber);
      }
      if(!far)box(u,f-.986,5.013,3.971,.261,.035,0xffefba,MAT.lit,1.518);
    }else store.shop(b,[u-2.86,f+.388],[u+2.86,f+.388],i?'家纺':'童装',i?2:0,far);
  }
  for(const k of [-1,1]){
    const u=center+k*(size/2-2.742);
    store.shop(b,[u-2.13,f+.192],[u+2.13,f+.192],k>0?'黄金':'数码',k>0?3:4,far);
    for(const i of [-1,1]){
      const v=u+i*2.252;
      box(v,f-.638,2.987,.351,1.984,4.184,beige,MAT.fascia);
      box(v,f-1.539,2.992,.184,.191,4.108,red,MAT.cladding);
    }
    label(k<0?'霓裳':'换季',u,f-1.789,5.883,4.669,2.794,.396);
  }
  if(!far)cast('yudutitle',center,f-1.803,7.208,1.074);
  else label('渝都百货',center,f-1.841,5.868,12.03,2.793,.646);
  retail(g,center+size*.5,w,11,2);
  store.shop(b,[-w+.073,f],[center-size*.5-.038,f],'照相',5,far);
  for(const [l,h] of [[-w,center-size/2],[center+size/2,w]]){
    const n=Math.ceil((h-l)/4.63),a=(h-l)/n;
    for(let i=0;i<n;i++)pane(l+(i+.5)*a,f+.029,5.632,a-.204,3.432,3,[.657],i===1?.777:.166);
    box((l+h)/2,f-.066,9.046,h-l,1.476,.182,iron,MAT.metal);
  }
  if(far)return;
  for(const k of [-1,1]){
    const u=center+3.92*k;
    box(u,f-.922,.967,1.713,.777,.099,charcoal);
    for(const j of [-1,1])post(u+j*.782,f-.962,1.007,1.541,.027,steel);
    box(u,f-.962,2.552,1.613,.045,.041,steel,MAT.metal);
    for(let i=0;i<6;i++){
      insert(b,'clothes',at(u+(i-2.5)*.232,f-.962,1.02),1,.993,false,1,.976+.12*Math.sin(i*3.87),[2,3,5,5,0,7][i]);
    }
  }
}

export function avenue(part,t){
  const g=drawing(part,t);
  if(t.form==='terrace')terrace(g);
  if(t.form==='public')publicHall(g);
  if(t.form==='news')newsroom(g);
  if(t.form==='estate')estate(g);
  if(t.form==='shop')department(g);
}

