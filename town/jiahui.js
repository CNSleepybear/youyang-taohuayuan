// Commercial frontage at the bridge. The photograph looks into the corner.
// Interior 'f' runs into the mall, 'r' to the right along the entrance.
// In the facade plans 'u' runs north from the bridge.
import {mix,smooth} from '../dayou/mesh.js';
import {MAT} from './mesh.js';
import {insert} from './kit.js';
import {print,printUV,image,windowUV} from './trading-art.js';
import {store,entryPoint,hallPosition,axis} from './trading-plan.js';
import {parcelOffset,bend,lateral} from './plan.js';
import {frontage} from './storefront.js';
import {sign} from './signs.js';

const stone=0x66524c,edge=0x453b3b,iron=0x2a2a2c,light=0xe0ddd1,steel=0x989a97;
const inside=0xcebba2,red=0xa81018,bronze=0x604234,blue=0x53697a;
const S=store.s-24.19,X=store.x,Z=store.z+24.19,R=6.4;
const at=(x,u,y)=>[x,y,S+u];
const arc=(t,r,y)=>at(X-r*Math.cos(t*Math.PI*.5),Z-r*Math.sin(t*Math.PI*.5),y);
const slot=(f,r,y)=>{
  const [x,u]=entryPoint(f,r);
  return [x,y,store.s+u];
};
const slope=()=>(bend(store.s+store.w)-bend(store.s-store.w))/(store.w*2);
const angle=()=>Math.atan2(1,1-slope());

export function mallDoor(life,p){
  if(Math.abs(p.s-store.s)>64)return;
  const u=p.s-store.s;
  const [f,r]=hallPosition(lateral(p)-parcelOffset(store,u),u);
  const open=(1-smooth(.873,2.716,Math.abs(f-store.door)))*(1-smooth(.834,2.894,Math.abs(r)));
  const yaw=angle(),gap=.552*Math.hypot(axis*(1-slope()),axis);
  for(const k of [-1,1])for(const sliding of [false,true]){
    const [x,v]=entryPoint(store.door+(sliding?-.065:.022),k*(sliding?.552+open*1.039:1.664));
    const a=x+parcelOffset(store,v);
    for(const [type,id] of [['door',0],['panes',4]]){
      life.put(life.model(type,id),a,store.h,store.s+v,yaw,gap*2.032);
    }
  }
}

function barrel(b,from,to,y,h,r,c,m=MAT.cladding,power=0,uv,n=16){
  const [u,v,w,d]=uv||[0,0,r*1.57*(to-from)*.36,h*.36];
  b.use(m,power).grid(n,1,(t,k)=>b.v(arc(mix(from,to,t),r,y+k*h),u+w*t,v+d*k,c));
}
function rim(b,r,y,h,depth,c,m=MAT.cladding,n=18){
  barrel(b,0,1,y,h,r,c,m,0,null,n);
  b.use(m);
  for(const level of [y,y+h])b.grid(n,1,(t,k)=>b.v(arc(t,r-depth*k,level),t*r*1.57,k*depth,c));
}
function blade(b,f,a,d,c,y,h,m=MAT.metal,k=0,uv=[0,0,1,1]){
  b.use(m,k).decal(slot(f,a,y),slot(f,d,y),slot(f,d,y+h),slot(f,a,y+h),c,uv);
}
function atrium(b){
  const s=slot;
  const beam=(p,q,w,h,c,m=MAT.metal,str=0)=>b.use(m,str).beam(p,q,w,h,c);
  const bar=(f,u,v,y,w,h,c,m,str)=>beam(s(f,u,y),s(f,v,y),w,h,c,m,str);
  const rail=(r,f,g,y,w,h,c,m,str)=>beam(s(f,r,y),s(g,r,y),w,h,c,m,str);
  // The moving stairs disappear on the far side of the mezzanine. The
  // concealed return path is clipped by the comb and top landing.
  const a=-.07,r=-2.379,run=.31,rise=.155,n=25,z=store.h;
  const side=0xaca69c,t=0x272528;
  const next=a+n*run;
  bar(a+.129,r-.749,r+.749,z+.004,.757,.029,side,MAT.brushed);
  for(let j=-1;j<=n;j++){
    // The first and last visible edges coincide when the cycle wraps.
    const f=a+(j+.5)*run,top=z+j*rise;
    bar(f,r-.578,r+.578,top-.091,run,.18,0x5e5850,MAT.brushed,-76);
    bar(f-.144,r-.571,r+.571,top-.003,.021,.006,0xf5bc49,MAT.metal,-76);
  }
  bar(next+.714,r-1.166,r+1.037,z+rise*(n+1)-.044,1.491,.096,side,MAT.brushed);
  for(const k of [-1,1]){
    const v=r+.644*k;
    const path=[[-.529,.926],[-.441,1.678],[-.407,1.833],[-.317,1.938],[-.219,1.974],
      [a+.144,1.976],[next+.427,1.972+(n+1)*rise],[8.815,1.972+(n+1)*rise]];
    for(let j=1;j<path.length;j++){
      const [f,y]=path[j-1],[g,h]=path[j];
      beam(s(f,v,y),s(g,v,h),.113,.047,t);
      beam(s(f,v,y-.031),s(g,v,h-.031),.082,.036,side,MAT.brushed);
      if(j<2)continue;
      const base=f=>.983+.5*Math.min(8.041,Math.max(f-a-.296,0));
      b.windows.use(MAT.glass,.103).quad(s(f,v,base(f)),s(g,v,base(g)),s(g,v,h-.035),s(f,v,y-.035),0x839aa1);
      beam(s(f,v,base(f)+.074),s(g,v,base(g)+.074),.146,.231,side,MAT.brushed);
      beam(s(f,v,base(f)+.193),s(g,v,base(g)+.193),.047,.024,light,MAT.lit,.876);
      b.use(MAT.slate).quad(s(f,v,.94),s(g,v,.94),s(g,v,base(g)+.018),s(f,v,base(f)+.018),0x78695b);
    }
    bar(-.45,v-.076,v+.076,1.253,.216,.568,side,MAT.brushed);
    bar(-.564,v-.033,v+.033,1.444,.021,.042,0x83fa96,MAT.lit,.721);
  }
  // Cut a real opening in the suspended ceiling. This sightline is visible
  // from both turnstiles, along the full travel of both handrails.
  bar(2.191,-3.674,-1.336,4.817,.153,.316,inside,MAT.cladding);
  bar(2.101,-3.68,-1.336,4.693,.059,.045,0xd9975d,MAT.brushed);
  const wall=(slope,lo,hi,c)=>{
    rail(slope,1.764,9.067,(lo+hi)*.5,.186,hi-lo,c,MAT.cladding);
    for(const z of [5.109,6.228,7.119])rail(slope+Math.sign(r-slope)*.107,2.14,8.813,z,.032,.057,
      z===7.119?light:bronze,z===7.119?MAT.lit:MAT.brushed,1.43);
  };
  wall(-3.706,4.71,7.61,inside);
  wall(-1.256,4.655,7.61,inside);
  bar(5.346,-3.719,-1.291,7.413,7.161,.22,0xceb198,MAT.cladding);
  bar(8.857,-3.754,-1.218,6.056,.192,2.952,bronze,MAT.slate);
  blade(b,8.738,-3.725,-1.321,light,4.873,2.488,MAT.arcadeView,.913,windowUV(1));
  for(let j=0;j<7;j++){
    bar(3.036+j*.806,-3.701,-1.304,7.233,.223,.036,0xffeed4,MAT.lit,1.263);
    bar(2.92+j*.883,-3.701,-1.305,7.187,.069,.131,bronze);
  }
  bar(5.839,-1.531,1.689,4.746,.162,.288,inside,MAT.cladding);
  rail(-1.349,2.141,5.918,4.715,.149,.183,inside,MAT.cladding);
  // Staggered retail stands fill the foreground. The rear plate only
  // contributes the distant part of the aisle behind the second counter.
  for(const [f,g,r,h,w] of [[-.81,1.35,2.512,.918,1.346],[1.583,3.894,2.327,.803,1.407],[3.963,5.683,.986,.882,1.143]]){
    const rim=z+h;
    rail(r,f,g,z+.065,w-.138,.153,bronze,MAT.slate);
    rail(r,f,g,z+h*.5+.035,w,h-.115,0xcfb698,MAT.cladding);
    rail(r,f-.028,g+.029,rim,w+.043,.082,light,MAT.polished);
    rail(r,f,g,z+.174,w+.007,.031,0xfbe9c7,MAT.lit,.49);
    const l=r-w*.49;
    for(const k of [0,1]){
      const y=rim+.072+k*.291;
      rail(r,f,g,y,w,.024,steel,MAT.brushed);
      rail(l,f,g,y+.023,.054,.026,light,MAT.lit,1.172);
      b.windows.use(MAT.glass,.059).quad(s(f,l,y),s(g,l,y),s(g,l,y+.268),s(f,l,y+.268),0xb1bcbc);
      for(let j=0;j<9;j++){
        const x=mix(f+.128,g-.136,j/8),u=r-.399+.336*k;
        const c=[0xb97d89,0xf3cda7,0xf3e6df,0x725257,0xd49a9e,0xf2decb][(j+k+Math.floor(f+1))%6];
        const h=.209-((j+k)%4)*.019;
        const label=(x,w,u,y,z,name)=>{
          b.use(MAT.print,.328).decal(s(x-w,u,y),s(x+w,u,y),s(x+w,u,z),s(x-w,u,z),light,printUV(name));
        };
        if((j+k)%3){
          rail(u,x-.068,x+.069,y+.021+h*.5,.157,h,c,MAT.fascia);
          label(x,.052,u-.081,y+.046,y+h+.009,k?'补水':'玫瑰');
        }else{
          const [a,z,v]=s(x,u,y+.02);
          b.use(MAT.metal).turn(a,v,[[z,.051],[z+h,.055],[z+h+.031,.028],[z+h+.058,.026]],c,9);
          b.post(a,v,z+h+.056,.025,.041,0x9c713c);
          label(x,.033,u-.056,y+.053,y+h-.014,'山茶');
        }
      }
    }
    for(const x of [f,g])bar(x,l,l+w,rim+.322,.029,.527,steel,MAT.brushed);
    bar(f-.016,l,l+w,rim+.587,.027,.046,light,MAT.lit,.852);
    blade(b,f-.022,l+.094,l+w-.09,light,rim+.086,.455,MAT.print,.83,printUV('彩妆'));
    blade(b,f-.022,l+.267,l+w-.267,light,z+.371,.234,MAT.print,.731,printUV('试用'));
    rail(r,f,g,rim+.603,w,.034,light,MAT.polished);
  }
  // The bright right side turns inwards following the river wall.
  const [u,v,w,h]=windowUV(0);
  const returnWall=(f,r,g,l)=>{
    b.use(MAT.arcadeView,.972).decal(s(f,r,.941),s(g,l,.941),s(g,l,4.824),s(f,r,4.824),light,[u+w*.98,v,-w*.295,h]);
  };
  returnWall(3.232,3.627,5.821,1.645);
  blade(b,5.819,-1.551,1.68,0xf3e1cd,.943,3.916,MAT.arcadeView,1.028,[u+w*.395,v,w*.459,h]);
  for(const [f,r] of [[5.718,-1.372],[3.16,3.341],[5.625,1.556]]){
    bar(f,r-.179,r+.178,2.859,.348,3.921,0xbb9675,MAT.polished);
    for(const h of [1.195,3.947,4.36])bar(f,r-.19,r+.19,h,.371,.052,light,MAT.brushed);
  }
  // Black and gold wayfinding, suspended below the ceiling.
  for(const r of [-.777,.777])bar(2.261,r-.015,r+.015,4.495,.031,.574,bronze);
  bar(2.222,-.916,.916,4.129,.114,.424,iron,MAT.slate);
  blade(b,2.161,-.903,.903,light,3.935,.386,MAT.print,1.17,printUV('到达'));
}

function interior(b,far){
  const F=store.door;
  const s=(f,r,y)=>slot(f,r,y);
  const step=(a,r,q,t,y,c,m=MAT.polished)=>{
    b.use(m).quad(s(a,r,y),s(a,t,y),s(q,t,y),s(q,r,y),c,(t-r)*.36,(q-a)*.36);
  };
  const bar=(f,u,v,y,w,h,c,m=MAT.metal)=>b.use(m).beam(s(f,u,y),s(f,v,y),w,h,c);
  // Open entrance and a clear floor all the way to the two checkout gates.
  step(-6.845,-3.784,3.33,3.784,store.h,0xb7a58d);
  step(-5.292,-3.687,2.222,3.687,4.765,0xe4d3ba,MAT.cladding);
  step(2.222,-1.333,3.33,3.687,4.765,0xe4d3ba,MAT.cladding);
  if(!far){
    for(const y of [store.h,4.765]){
      b.use(y===store.h?MAT.polished:MAT.cladding).quad(
        s(3.33,y===store.h?-3.687:-1.333,y),s(3.33,3.692,y),s(5.846,1.602,y),s(5.846,y===store.h?-3.687:-1.333,y),
        y===store.h?0xb7a58d:0xe4d3ba,2.7,.963);
    }
    atrium(b);
  }
  if(far)blade(b,3.312,-3.74,3.74,light,.965,3.893,MAT.arcadeView,1.261,windowUV(0));
  for(const k of [-1,1]){
    const r=3.628*k;
    const begin=-5.196,end=k===-1&&!far?5.851:3.332;
    const [u,v,w,h]=windowUV(0);
    b.use(MAT.arcadeView,.537).decal(s(begin,r,.945),s(end,r,.945),s(end,r,4.785),s(begin,r,4.785),
      0xd2c4a8,k<0?[u+w*.412,v,w*.549,h]:[u+w*.996,v,-w*.589,h]);
    // Break up the side-wall images with lit counters and metal trim.
    for(const f of [-3.55,-.97,1.694]){
      const s0=s(f,r,.971),s1=s(f,r,4.768);
      b.use(MAT.cladding).beam(s0,s1,.221,.221,0xae9171);
    }
    b.use(MAT.slate).beam(s(begin,r,1.084),s(end,r,1.084),.164,.238,bronze);
    bar(F,k*2.207,k*2.327,2.456,.28,3.008,0xb19365);
    for(let i=0;i<2;i++){
      const t=k<0?0:1,q=.2678;
      const r0=k*2.264,a=s(F,r0,1.017),d=s(F,r0,3.955);
      const f=arc(t===0?q:1-q,6.264,.974),e=arc(t===0?q:1-q,6.264,3.955);
      if(!i){
        if(!far)b.windows.use(MAT.glass,.22).quad(a,f,e,d,0xd2cbb8);
        b.use(MAT.metal).beam(a,f,.073,.073,steel);
      }else{
        const v=arc(t,6.264,.978);
        if(!far)barrel(b.windows,0+(.7322*t),q+(.7322*t),.985,2.97,6.264,0xc9c1b9,MAT.glass,.207,null,5);
        for(let j=0;j<=3;j++){
          const t0=(j/3*q)+.7322*t;
          b.use(MAT.metal).beam(arc(t0,6.264,.959),arc(t0,6.264,3.947),.071,.063,bronze);
        }
        const col=s(-4.366,3.792*k,2.552);
        b.use(MAT.polished).box(...col,.382,3.284,.382,inside);
        b.box(...v,.33,.142,.326,iron);
      }
    }
    if(!far){
      insert(b,'storegate',s(-1.614,2.306*k,.974),1,.929,false,1,Math.PI/4);
      insert(b,'baskets',s(-2.921,2.974*k,.972),1,1,false,1,Math.PI/4);
      b.use(MAT.metal).beam(s(-5.321,1.621*k,4.694),s(k===-1?2.186:3.983,1.621*k,4.694),.148,.074,bronze);
      for(let j=0;j<6;j++){
        const [x,y,z]=s(-4.839+j*1.343,1.621*k,4.637);
        b.use(MAT.lit,2.427).post(x,z,y,.043,.103,0xfde9b4);
        b.disk(x,y-.002,z,.102,0xffe8b1,1,9,1);
      }
      const f=-.63,r=3.46*k;
      b.use(MAT.brushed).beam(s(f,r,.986),s(f,r,2.548),.053,.053,0xb99b63);
    }
  }
  bar(F-.208,-2.347,2.347,3.952,.946,.493,bronze);
  blade(b,F-.686,-1.216,1.216,0xfff6e3,3.753,.409,MAT.print,1.211,printUV('红底'));
  bar(F-.673,-2.348,2.348,4.191,.064,.031,0xdba64a);
  bar(F,-2.346,2.346,.963,.533,.022,steel);
  step(-5.804,-1.211,-4.597,1.211,.979,0x822322,MAT.cloth);
  if(!far)for(let j=-9;j<=9;j++)bar(-6.203+j*.017,-2.213,2.213,.978,.007,.006,iron);
  // The lintel covers the small chord between the sliding doors and the drum.
  barrel(b,0,1,3.891,1.057,6.44,0x887454,MAT.mirror,.328);
  bar(F,-2.313,2.313,3.719,.241,.125,bronze);
  rim(b,6.551,3.889,.083,.672,bronze,MAT.metal);
  for(let i=0;i<=13;i++)b.use(MAT.metal).beam(arc(i/13,6.476,3.941),arc(i/13,6.476,4.945),.056,.052,bronze);
  if(far)barrel(b,0,1,.946,2.975,6.322,light,MAT.arcadeView,1.346,windowUV(0));
}

function drum(b,far){
  // Six levels. Recess each glazing run between spandrels. The top band
  // carries a raised white sign. The balcony fascia is a separate LED band.
  const bays=[[6.707,2.026,0,.644],[9.696,2.903,2,1.213],[13.702,2.862,3,.386],[17.564,2.782,3,.247],[21.282,2.078,3,.173]];
  for(const [j,[y,h,cell,gain]] of bays.entries()){
    const n=far?8:16;
    barrel(b,0,1,y,h,6.284,j===0?0xd8c09f:0xd7d6d8,MAT.arcadeView,gain,windowUV(cell),n);
    if(!far)barrel(b.windows,0,1,y,h,6.392,0x9c9994,MAT.glass,j>=2?.331:.145,undefined,n);
    const lit=j<2;
    for(let i=0;i<=n;i++){
      if(i%2===1&&far)continue;
      const key=i%4===0;
      const r=key?6.442:6.407,thick=key?.098:.035;
      b.use(MAT.metal).beam(arc(i/n,r,y-.039),arc(i/n,r,y+h+.093),thick,thick,lit?edge:iron);
    }
    if(!far)for(const p of [0,.274,1])rim(b,6.455,y+p*h,.053,.21,iron,MAT.metal,16);
  }
  for(const [y,h] of [[4.812,1.974],[8.697,1.022],[12.538,1.248],[16.518,1.086],[20.297,1.046],[23.312,.794]]){
    const c=y===8.697?red:stone;
    rim(b,6.685,y,h,1.021,c,y===8.697?MAT.fascia:MAT.cladding);
    rim(b,6.718,y-.018,.07,.166,edge,MAT.metal);
    rim(b,6.704,y+h-.057,.083,.186,edge,MAT.metal);
    if(!far)for(let i=1;i<12;i++){
      b.use(MAT.metal).beam(arc(i/12,6.674,y),arc(i/12,6.674,y+h),.016,.017,0x393435);
    }
  }
  barrel(b,0,1,12.714,.941,6.733,light,MAT.print,2.025,printUV('乐玩客'),20);
  if(!far){
    for(const y of [13.782,17.126,20.837])for(let i=0;i<15;i++){
      const [x,h,s]=arc((i+.5)/15,6.713,y);
      b.use(MAT.shine,1.644).box(x,h,s,.071,.062,.069,0xf9e9aa);
    }
    const logo=(x,y)=>arc(.013+.104*x,6.815,y+5.237);
    b.use(MAT.lit,2.649).quad(logo(.15,.018),logo(.235,.018),logo(.235,1.218),logo(.15,1.218),light);
    b.use(MAT.lit,2.017).quad(logo(.237,.424),logo(.998,.369),logo(.998,1.21),logo(.237,1.214),0xdde5f1);
    b.use(MAT.metal).quad(logo(.526,.565),logo(.782,.547),logo(.782,.983),logo(.526,.996),0x514e62);
  }
  barrel(b,.051,.949,24.082,1.383,6.283,edge,MAT.slate,.021,null,14);
  insert(b,'jhlights',at(X,Z,0),1);
  b.use(MAT.grain).grid(20,1,(t,k)=>b.v(arc(t,6.671-(1-k)*6.666,24.085),t,k,0x7e7571));
}

function elevators(b,far){
  const col=0x506064;
  // The paired exposed shafts face the main avenue. Vertical glazing has
  // its own depth-tested transparent pass. Cabins travel behind the rails.
  const m=21.521;
  const box=(x,u,y,a,w,h,c,mat=MAT.metal,p=0)=>b.use(mat,p).box(...at(x,u,y),a,h,w,c);
  box(13.024,m,13.764,.233,5.041,25.682,iron,MAT.cladding);
  for(const k of [-1,1]){
    const r=m+1.147*k;
    for(const l of [-1,1])box(12.513,r+l*.861,13.871,.245,.093,25.449,steel);
    if(!far){
      const move=k===1?-74:-75;
      box(11.921,r,2.483,1.621,1.896,2.941,0x584d43,MAT.metal,move);
      box(11.089,r,2.716,.066,1.757,1.79,0x445259,MAT.mirror,move);
      for(const y of [1.675,3.676])box(11.054,r,y,.085,1.777,.049,0xffd79c,MAT.lit,move);
      for(const l of [-1,1])box(11.023,r+.846*l,2.671,.073,.074,2.018,0xad8a4b,MAT.metal,move);
      for(const c of [-.15,0,.15])box(11.953,r+c,13.43,.016,.016,24.855,0x514128);
    }
    box(11.801,m+k*2.421,2.496,2.774,.199,3.319,stone,MAT.cladding);
    box(10.487,m+k*2.43,15.098,.189,.251,22.054,stone,MAT.cladding);
    box(12.974,m+k*2.428,15.098,.365,.231,22.054,stone,MAT.cladding);
    box(11.689,m+k*2.415,15.098,.077,.114,22.054,col);
    const side=far?b:b.windows;
    side.use(far?MAT.mirror:MAT.glass,far?.039:.261).page(...at(11.698,m+k*2.447,4.057),2.421,21.965,0x536571);
    for(let j=0;j<10;j++)box(11.692,m+k*2.438,5.174+j*2.271,2.433,.156,.103,col);
    box(11.768,m+k*2.462,26.434,2.899,.327,1.192,stone,MAT.cladding);
    box(11.826,m+k*2.294,2.683,2.644,.23,3.534,0x52463a,MAT.polished);
    box(10.734,r,2.227,.31,2.038,2.616,0x272b2e,MAT.slate);
    for(const l of [-1,1]){
      box(10.572,r+.417*l,2.226,.034,.824,2.521,0x56575a,MAT.brushed);
      box(10.552,r+.417*l,2.554,.011,.698,1.39,0x3b3c3d,MAT.mirror,.066);
    }
    box(10.518,r-1.066,2.347,.07,.149,.429,steel);
    box(10.475,r-1.066,2.437,.026,.032,.032,0xffb441,MAT.lit,1.126);
    for(const y of [1.008,3.511])box(10.496,r,y,.662,2.181,.103,0x7f7971);
  }
  for(let i=0;i<5;i++)box(10.552,m+(i-2)*1.161,15.739,.182,i%2?.051:.109,21.373,col);
  for(let j=0;j<10;j++)box(10.537,m,5.174+j*2.271,.169,4.628,.096,col);
  const pane=far?b:b.windows;
  pane.use(far?MAT.mirror:MAT.glass,far?.033:.337).panel(...at(10.527,m,5.293),4.594,20.36,0x64777c);
  box(11.82,m,26.443,2.964,5.167,1.063,0x5e4c43,MAT.cladding);
  box(11.825,m,26.976,2.992,5.212,.112,iron);
  box(10.617,m,4.435,.56,5.486,1.878,0x4b4445,MAT.metal);
  print(b,'双梯',at(10.318,m,4.548),5.402,.901,1,false,1.861);
  box(10.361,m,4.503,.817,5.586,.11,red);
  print(b,'运动',at(10.321,m,3.612),5.417,.832,1,false,1.286);
  print(b,'K派',at(10.431,m,15.127),3.947,1.978,1,false,.327);
  box(11.066,m,.943,1.354,5.068,.07,0x7c766c,MAT.polished);
}

function phones(b,far){
  const box=(x,u,y,a,w,h,c,m=MAT.metal,k=0)=>b.use(m,k).box(...at(x,u,y),a,h,w,c);
  const o=17.302;
  box(13.456,18.272,2.895,.216,5.141,4.062,0xb8aa98,MAT.cladding);
  box(13.058,o,4.623,.347,3.34,.924,0x76675c,MAT.polished);
  print(b,'数码厅',at(12.873,o,4.202),3.144,.788,1,false,.222);
  for(const u of [15.731,17.872,18.819])box(13.058,u,2.551,.375,.183,3.331,stone,MAT.polished);
  box(13.014,18.347,2.585,.194,.976,3.285,stone);
  for(let i=0;i<9;i++)box(12.885,18.354,3.206+i*.097,.064,.798,.073,steel,MAT.brushed);
  for(const h of [1.093,4.136])box(13.068,16.795,h,.689,2.177,.104,bronze,MAT.brushed);
  image(b,0,at(13.334,16.818,1.083),2.08,3.142,1,false,1.392);
  if(!far){
    for(let i=0;i<3;i++)box(12.847,16.838+(i-1)*.964,2.558,.109,.058,3.091,iron,MAT.brushed);
    for(const y of [1.091,3.758,4.089])box(12.846,16.839,y,.087,1.96,.06,iron,MAT.metal);
    box(13.081,16.802,1.569,.413,1.724,.878,light,MAT.polished);
    box(13.072,16.802,1.994,.438,1.786,.091,0xf7efdf,MAT.lit,1.228);
    for(let k=0;k<7;k++){
      const u=16.819+(k-3)*.233;
      box(12.98,u,2.088,.103,.083,.097,light);
      box(12.959,u,2.168,.022,.121,.227,iron);
      box(12.943,u,2.168,.011,.107,.207,[0x728baa,0x71938b,0xe49f86][k%3],MAT.lit,1.657);
      box(12.881,u,2.063,.03,.118,.043,light);
    }
    for(const u of [16.722,16.954])box(12.784,u,2.417,.043,.037,.782,steel,MAT.brushed);
    b.windows.use(MAT.glass,.093).panel(...at(12.837,16.826,1.052),1.959,3.13,0x9ca49a);
    box(13.126,16.806,3.927,.134,1.882,.042,0xffffd4,MAT.lit,1.721);
  }
}

function wing(b,far){
  const box=(x,u,y,a,w,h,c,m=MAT.cladding,k=0)=>b.use(m,k).box(...at(x,u,y),a,h,w,c);
  const end=40.888;
  const warm=0xf1d6b2;
  // Two wings overlap behind the drum. Keep nine metres clear on the
  // ground floor for the entrance, the shop windows and the takeaway.
  box(19.179,28.288,15.775,12.297,25.161,16.584,stone,MAT.fascia);
  box(13.214,28.288,6.119,.367,25.161,2.72,stone,MAT.fascia);
  box(22.298,12.582,14.5,6.012,6.414,19.156,stone,MAT.fascia);
  box(19.741,32.825,4.016,11.051,16.094,7.222,stone,MAT.slate);
  box(25.028,16.159,2.907,.542,13.623,4.438,stone,MAT.slate);
  // Close the joins from the shop fronts to the slab soffit.
  box(14.841,24.492,4.884,3.904,17.631,.226,0xb4ada4);
  box(22.136,12.663,4.884,6.235,6.596,.226,0xbca898);
  box(24.686,19.044,4.884,1.127,6.261,.226,0xbca898);
  box(19.129,28.188,24.105,12.93,25.31,.251,edge);
  box(22.384,12.432,24.105,6.158,6.449,.251,edge);
  // River elevation. Exposed service core, ventilation slots and enclosed
  // gallery windows. The viewer can walk within two metres of this side.
  for(let i=0;i<6;i++){
    const v=9.273+5.257*(i+.5),ramp=i===1||i===4;
    box(25.239,v,12.619,.433,5.312,23.429,ramp?edge:0xb7b4ac,MAT.ceramic,ramp?1:0);
    for(let j=0;j<5;j++){
      const y=5.821+3.724*j;
      if(ramp&&j<4){
        box(25.478,v,y+.912,.117,4.241,1.686,0x282623);
        for(let a=0;a<8;a++)box(25.567,v,y+.273+a*.187,.166,4.246,.091,0x635d58,MAT.metal);
      }else{
        b.use(MAT.mirror,(i+j)%7===1?.576:.046).panel(...at(25.469,v,y),4.881,2.713,blue,-1);
        for(let g=0;g<5;g++)box(25.511,v+(g-2)*1.222,y+1.392,.107,.064,2.819,edge,MAT.metal);
        box(25.521,v,y+1.946,.093,4.924,.081,iron,MAT.metal);
        box(25.543,v,y-.117,.491,5.064,.203,0x726e65);
      }
    }
    if(ramp&&i===4)sign(b,'门店',at(25.487,v,3.918),4.188,.816,-1,false,.491);
    else sign(b,['便民超市','油茶馆','童装','家纺','优选','生鲜行'][i],
      at(25.487,v,3.918),4.791,.816,-1,false,.49);
    b.use(MAT.shutter).panel(...at(25.47,v,.953),4.337,2.914,0x767875,-1);
    for(const k of [-1,1])box(25.55,v+2.184*k,2.457,.198,.142,3.036,steel,MAT.metal);
    if(!far&&i%2===0)insert(b,'ac',at(25.535,v-.831,8.633),-1);
  }
  box(25.298,25.079,24.283,.798,31.672,.617,0x807c73);
  for(const u of [10.63,21.821,37.404])b.use(MAT.metal).post(25.731,S+u,.937,23.596,.071,steel);
  // Street gallery, lower bays and the side of the lift.
  const {shop}=frontage(S,0,1);
  for(let i=0;i<3;i++){
    const q=24.169+i*5.543;
    shop(b,[-q-5.403,12.987],[-q,12.987],['数码','黄金','霓裳'][i],i===1?3:4,far,{light:.962,banner:false});
    if(i===2)print(b,'太平鸟',at(12.674,q+2.722,4.037),5.401,1.054);
  }
  phones(b,far);
  print(b,'咖啡',at(12.871,17.221,10.096),2.341,2.314,1,false,1.214);
  for(const y of [5.126,8.671,13.129,17.211,21.29,23.982])box(12.796,28.231,y,.683,25.079,.342,edge);
  for(let j=0;j<5;j++)for(let i=0;i<6;i++){
    const x=12.955,v=i===0?17.216:24.132+(i-.5)*3.328;
    const y=5.632+j*3.77,h=j===4?2.478:2.793;
    if(j===1&&i===0||j===2&&i===0)continue;
    b.use(MAT.mirror,j===0?.373:.085).panel(...at(x,v,y),3.068,h,blue,1);
    for(const k of [-1,0,1])box(x-.036,v+k*1.536,y+h*.5,.074,.057,h,iron,MAT.metal);
    box(x-.032,v,y+h*.311,.066,3.12,.049,iron,MAT.metal);
    if(!far&&j===0&&i>0)b.use(MAT.lit,.733).panel(...at(x-.023,v,y+.117),2.51,.034,warm,1);
  }
  box(19.164,40.758,12.471,12.164,.444,23.218,0xb7aea1,MAT.tile);
  box(19.19,35.51,25.773,5.757,7.348,2.824,0xb5b1a8,MAT.tile);
  for(let i=0;i<3;i++){
    box(19.056+i*1.433,27.519,24.916,1.141,2.171,1.392,steel,MAT.metal);
  }
}

function cafe(b,far){
  const box=(x,u,y,a,d,h,c,m=MAT.cladding,k=0)=>b.use(m,k).box(...at(x,u,y),a,h,d,c);
  const y=9.271;
  // Three stacked signs above the set-back restaurant. A slim run of
  // illuminated pictures comes around the curved corner.
  box(22.21,y,14.638,6.354,.509,19.031,stone);
  box(23.415,y-.298,14.716,3.526,.184,13.986,edge,MAT.slate);
  print(b,'竞技',at(23.433,y-.399,7.928),3.207,10.953,1,true,.886);
  print(b,'彩格',at(23.387,y-.413,19.569),3.119,2.386,1,true,1.019);
  for(let i=0;i<4;i++){
    const lo=5.551+i*4.183;
    box(20.436,y-.198,lo+1.682,2.314,.167,3.43,iron);
    image(b,[1,2,2,3][i],at(20.435,y-.291,lo),2.171,3.32,1,true,[.767,1.271,.357,.211][i]);
    for(const k of [-1,1])box(20.435+.431*k,y-.318,lo+1.652,.044,.047,3.372,edge,MAT.metal);
    box(20.435,y-.32,lo+.872,2.177,.042,.064,iron,MAT.metal);
  }
  box(22.396,y-.17,23.148,6.381,.771,1.177,edge);
  print(b,'健身',at(22.034,y-.576,22.738),4.799,.845,1,true,1.339);
  for(const x of [19.318,21.637,25.307])box(x,y-.324,14.514,.168,.207,18.771,edge);
  for(const z of [5.166,9.511,13.172,17.468,21.771,24.078])box(22.323,y-.156,z,6.40,.723,.216,edge);
  box(22.473,9.109,4.721,6.356,.831,1.054,red,MAT.fascia);
  print(b,'铺标',at(22.461,8.675,4.266),6.238,.919,1,true,1.476);
  for(const k of [-1,1])box(22.472,9.037,4.743+.517*k,6.486,.916,.056,steel,MAT.metal);
  box(22.459,9.189,2.401,6.11,.114,3.899,0x4a3a2f,MAT.slate);
  image(b,1,at(22.458,9.115,.969),6.093,3.193,1,true,1.159);
  for(let k=-2;k<=2;k++){
    const x=22.48+k*1.236;
    if(far)continue;
    b.windows.use(MAT.glass,.146).page(...at(x,8.976,1.053),1.218,3.092,light,1);
    box(x-.611,8.958,2.527,.063,.101,3.241,bronze,MAT.metal);
    box(x,8.954,3.216,1.253,.071,.051,bronze,MAT.metal);
    if(k===0)for(const sign of [-1,1])box(x+sign*.081,8.894,2.184,.026,.04,.739,light,MAT.brushed);
    if(k===1||k===2){
      box(x,8.967,2.151,1.124,.043,.92,0x943e26,MAT.cladding);
      image(b,5,at(x,8.935,1.755),1.09,.806,1,true,1.297);
    }
  }
  for(const a of [19.271,21.728,23.25,25.48])
    box(a,8.99,2.479,.173,.397,3.289,edge,MAT.polished);
  if(!far){
    for(const k of [-1,1])box(24.487+k*.239,8.248,1.574,.028,.031,1.332,steel,MAT.metal);
    box(24.493,8.227,1.733,.573,.087,1.08,iron);
    print(b,'餐牌',at(24.493,8.175,1.231),.552,1.025,1,true,1.035);
    insert(b,'moped',at(19.982,8.035,.932),-1,1,false,.893,-.978,[.18,.21,.24]);
  }
}

// One arched composition spans the lift, canopy, shops and open gallery.
// A separate mesh is reserved for transparent glazing and excluded from AO.
export function supermarket(b,far,t){
  b.rigid(t.s,t.w);
  b.windows.anchor=b.anchor;
  b.use(MAT.grain).flat(...at(17.272,24.235,.921),16.383,33.335,0xb3a597);
  for(const n of [-1,1])b.use(MAT.metal).box(...at(15.583,13.421+n*3,.926),9.198,.009,.047,0x896c51);
  wing(b,far);
  interior(b,far);
  cafe(b,far);
  drum(b,far);
  elevators(b,far);
  b.rigid();
}

