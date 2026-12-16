import {rng} from '../dayou/mesh.js';
import {insert} from './kit.js';
import {MAT,tint,line,cable,leaves} from './mesh.js';
import {bayWindow,dwelling} from './veranda.js';

// Party walls remain in the lot plan. Between them the proportions of the
// stair, the width of an apartment and which bays project are independent.
// A local key keeps all four elevations consistent as streets stream in.
const plans={
  lanes:   [1,2,3,2,1,4,5,1,0,3,0,2],
  river:   [2,6,1,0,2,5,2,1,0,4,3,1],
  avenue:  [3,4,1,6,5,0,2,3,4,2,0,6],
  north:   [5,3,0,2,1,6,4,5,0,6,1,4]
};
const accent=[0xa7937a,0x686d70,0x86674d,0x567472,0x697c84,0x844e42,0x556479];
const enamel=[0x97a8a3,0x79968f,0x446569,0x77796f,0xb9b8a9,0x826857];
const plaster=[0xd3d2c9,0xcac4b2,0xd6d7d2,0xe7e3d9,0xd7cebc,0xded8ce];
const variant=(id,items)=>items[(id>>>0)%items.length];
const tan=0xd4d2c9,dark=0x353c3c;
const floor=3.02,start=5.04;
export function housingPlan(t,back){
  if(!t||t.wide<7.021||t.copper||t.podium)return 0;
  const key=t.seed+(back?101:0),s=t.s;
  const set=back?plans.river:s< -2359?plans.lanes:s> -1040?plans.north:plans.avenue;
  return set[key%set.length];
}

// Deep central well, its glazing and brise-soleil are half a storey out of
// phase with the two occupied stacks on either side.
function stair(b,at,w,n,key,far){
  const height=n*floor;
  const skin=variant(key,accent);
  const darken=key%3===0;
  b.use(MAT.slate).panel(...at(-.42,0,0),w,height,skin,1);
  for(const k of [-1,1]){
    b.use(MAT.tile).box(...at(-.088,height/2,k*(w-.169)*.5),.838,height,.179,tan);
    b.use(MAT.cladding).box(...at(.329,height/2,k*(w-.24)*.5),.106,height,.209,skin);
  }
  const clear=w-.365;
  for(let j=0;j<n;j++){
    const y=j*floor,hot=!darken&&(key+j)%4===0;
    b.use(MAT.glass,hot?.49:.07).panel(...at(-.206,y+.075,0),clear,2.946,hot?0xb39d7e:0x4b616a,1);
    b.use(MAT.tile).box(...at(-.057,y+1.326,0),.638,.497,clear+.016,0xa3a098);
    if(far)continue;
    b.use(MAT.metal);
    for(const k of [-1,1])b.box(...at(-.093,y+1.51,k*clear*.15),.137,3.012,.058,0x7e8177);
    for(const v of [.185,.911,1.698,2.946])b.box(...at(-.067,y+v,0),.119,.058,clear,0x647070);
    if(darken)for(let k=0;k<6;k++){
      b.box(...at(.173,y+1.893+.173*k,0),.094,.083,clear-.014,skin);
    }
  }
  b.use(MAT.grain).box(...at(-.446,height+.54,0),1.836,1.128,w+.03,tan);
  b.use(MAT.sheet).box(...at(-.44,height+1.151,0),2.112,.153,w+.243,skin);
}

// Potted chives and groundcover hang outside a kitchen, a cable comes off
// the compressor and the low grille returns into the sides of the reveal.
function smallGarden(b,r,at,w,side,y,depth){
  const c=variant(Math.floor(r(0,100)),[0x8f4f39,0x525e53,0x917963,0x666666]);
  const u=(r()-.5)*w*.349;
  b.use(MAT.metal).box(...at(depth,y,u),.437,.049,w*.489,dark);
  for(const k of [-1,1]){
    line(b,at(depth+.166,y-.018,u+k*w*.185),at(depth-.253,y-.32,u+k*w*.185),.021,0x616864,4);
  }
  for(const k of [-1,1]){
    const [x,h,s]=at(depth,y+.026,u+k*w*.086);
    const rise=r(.145,.261);
    b.use(MAT.grain).turn(x,s,[[h,.108],[h+rise,.157],[h+rise+.041,.17]],c,7);
    leaves(b,r,[x-side*.041,h+rise+.166,s],r(.529,.807),6,7,[.618,.903,.491]);
  }
}
function screen(b,at,w,y,h,d,id,covered){
  const c=variant(id,[0x726b5b,0x7d888b,0x44595c,0x9da198]);
  const p=(f,u,v)=>at(d+f,y+v,u*w*.5);
  const ledge=.322+(id%3)*.073;
  const ht=covered?h:Math.min(h,1.036);
  for(const v of [0,ht-.02]){
    b.use(MAT.metal).box(...p(ledge*.5,0,v),ledge+.092,.042,w+.076,c);
  }
  if(covered){
    b.use(MAT.sheet).quad(p(-.086,-1,h+.18),p(-.086,1,h+.18),p(ledge+.104,1,h+.043),p(ledge+.104,-1,h+.043),
      variant(id,[0x607785,0x577e84,0x946b57,0x7e8686]),.583,w);
  }
  const count=Math.min(23,Math.max(9,Math.round(w/.163)));
  b.use(MAT.metal);
  for(const sign of [-1,1]){
    b.box(...p(ledge,sign,ht*.5),.042,ht,.042,c);
    for(const v of [.339,ht-.197])b.box(...p(ledge*.5,sign,v),ledge,.031,.025,c);
    const [a,l,s]=p(ledge*.56,sign,0);
    b.post(a,s,l,ht,.012,c,.012,4);
  }
  for(const v of covered?[.341,1.163,ht-.197]:[.321,ht-.174]){
    b.panel(...p(ledge+.007,0,v),w,.028,c,1);
  }
  for(let i=1;i<count;i++){
    b.panel(...p(ledge,2*i/count-1,0),.024,ht,c,1);
  }
}

// A continuous balcony slab, on some floors behind an aluminium enclosure.
// All heights and reveals are in metres. The side orients only the texture.
function living(b,at,side,w,y,id,n,mode,far,seed,r,exposed){
  const early=mode===1,open=mode===2,fresh=mode===5;
  const color=variant(seed+17,plaster);
  const pilaster=early?variant(seed,[0xc9ad95,0x9c705c,0xb69074,0xc1ac89]):mode===6?variant(seed,accent):color;
  const bay=mode===4||mode===6;
  const deep=open?.993:bay&&exposed?.784:.24;
  const face=open?.006:deep-.166;
  const trim=variant(seed+2,enamel);
  const half=w*.5;
  const h0=fresh?.371:early?.748:open?.716:.643;
  const h1=fresh?2.817:early?2.478:2.674;
  const gap=open?.182:fresh?.233:early?.437:bay?.214:.327;
  const span=w-2*gap,glassWidth=span+.017;
  const c=tint(color,.939+.067*((id%5)/4));
  const shade=fresh?MAT.stationTile:early&&seed%3===0?MAT.roughcast:MAT.porcelain;
  const facing=exposed&&bay&&mode===4;
  const box=(d,l,z,a,h,q,c,m=MAT.metal)=>b.use(m).box(...at(d,y+l,z),a,h,q,c);
  const panel=(d,l,z,length,h,c,m=MAT.metal)=>b.use(m).panel(...at(d,y+l,z),length,h,c,side);
  // Retain only visible faces at each opening. Four outer patches share
  // the same sill coordinates for drips. No hidden boxes inside the wall.
  const point=(x,h,d=deep)=>at(d,y+h,x);
  const surface=(l,r,bottom,top,paint)=>{
    b.use(shade,span*.5/w).quad(point(l,bottom),point(r,bottom),point(r,top),point(l,top),
      paint,(r-l)/w,(top-bottom)/floor,l/w,bottom/floor);
  };
  surface(-half,half,0,h0,c);
  surface(-half,half,h1,floor,c);
  const reveal=tint(c,.707);
  for(const k of [-1,1]){
    const x=k*span*.5,e=k*half,h=k>0?h1:h0;
    surface(Math.min(e,x),Math.max(e,x),h0,h1,pilaster);
    b.use(MAT.grain).quad(point(x,h0),point(x,h1),point(x,h1,face),point(x,h0,face),reveal);
    b.quad(point(-x,h),point(x,h),point(x,h,face),point(-x,h,face),reveal);
    if(exposed||open)b.use(MAT.tile).quad(point(e,0),point(e,floor),point(e,floor,-.386),point(e,0,-.386),pilaster);
  }
  if(n===0&&!far)b.use(MAT.grain).flat(...at((deep-.24)*.5,y,0),deep+.249,w,reveal);
  if(facing)box(deep+.031,.18,0,.124,.266,w-.012,variant(seed,accent),MAT.cladding);
  const cold=variant(id+seed,[0xb6c5c2,0x85aeb0,0x9cbbb2,0xbebfb9,0xdab899]);
  const glass=mode===6&&id%4===0||fresh&&id%5!==0?cold:0xe1ded7;
  const enc=open&&id%5===0;
  const window=enc?deep-.115:face;
  dwelling(b,at(window,y+h0,0),side,glassWidth,h1-h0,id,glass);
  if(open){
    box(.561,.014,0,1.23,.137,w-.014,0x939489,MAT.grain);
    box(deep,.764,0,.21,.136,w-.077,0xacaba1,MAT.grain);
    box(deep,1.144,0,.085,.069,w-.16,0x565755);
    if(!enc&&!far&&n<4){
      for(let k=0;k<13;k++)panel(deep,.799,(k-6)*span/13,.036,.352,0x777a70);
      if(id%3===1){
        box(.627,2.422,0,.036,.027,span,0x6c736e);
        if(w>2.61)for(const k of [-1,1])box(.617,2.534,k*span*.393,.031,.232,.038,0x686761);
        for(const k of [-1,1]){
          if(n<2)insert(b,'clothes',at(.62,y+.892,k*.411),side,.832,false,.87,k*.154,(id+(k<0?1:3))%9);
          else{
            const c=k<0?0x576f81:0xb78468;
            panel(.62,1.59,k*.41,.38,.819,c);
            panel(.611,1.976,k*.41,.604,.344,c);
          }
        }
      }else if(id%3===2)smallGarden(b,r,at,w,side,y+.793,.621);
    }
  }
  if(far){
    panel(window+.009,h0,0,.051,h1-h0,trim);
    return;
  }
  const count=fresh?Math.max(3,Math.round(span/.816)):early?3:bay?4:3;
  const detail=n<3;
  for(let k=0;k<=count;k++){
    const u=(k/count-.5)*span;
    const width=k===0||k===count?.068:k===1?.056:.037;
    if(detail&&k===1)box(window+.06,(h0+h1)*.5,u,.093,h1-h0,width,trim);
    else panel(window+.035,h0,u,width,h1-h0,trim);
  }
  for(const h of [h0,h1-.429,h1-.039]){
    panel(window+.067,h,0,span,.041,trim);
  }
  if(fresh&&n<2){
    panel(deep+.025,.101,0,w-.013,.117,pilaster,MAT.cladding);
    box(deep+.133,2.829,0,.429,.069,w-.073,variant(seed+8,accent));
  }
  if(!open&&detail)box(deep+.027,h0-.032,0,.287,.079,span+.159,0xb5ada1,MAT.grain);
  if(!detail||open)return;
  if(!fresh&&(id===3||id===5||id===11||early&&n===0)){
    screen(b,at,span+.08,y+h0,h1-h0+.029,deep+.022,id,id!==3);
  }
  if(id%5===1&&h0>.588&&span>1.547){
    const z=side*(span*.5-.286);
    insert(b,'ac',at(deep+.053,y+.012,z),side,.869,false,.952);
    cable(b.use(),at(deep+.314,y+.47,z-side*.359),at(deep-.015,y+.425,z-side*.881),.286,.023,0x89847a);
  }
  if(id===8||id===4&&n===0)smallGarden(b,r,at,w,side,y+h0-.011,deep+.257);
}

// Put a small ventilating window above the landing. Its position stays fixed
// when loading the lower-detail district. Never spend the ground-floor shop RNG.
export function upper(b,t,side,a,back,far,mode){
  const {s,wide:w,floors:n}=t;
  const seed=t.seed+(back?71:0);
  const r=rng(seed*137+23);
  const stairwell=(w>11.79&&[1,3,5,6].includes(mode))||mode===4&&w>17;
  const stairW=stairwell?r(1.762,2.279):0;
  const target=[0,3.119,4.871,4.146,3.529,3.647,3.919][mode];
  const count=Math.max(2,Math.round((w-stairW)/target));
  const width=(w-stairW)/count;
  const cut=Math.floor((count+seed%2)*.5);
  const at=(u,d,y)=>[a-side*d,start+y,s+u];
  const top=n*floor;
  b.use(MAT.fascia).panel(...at(0,-.481,0),w,top,0x656057,side);
  for(let j=0;j<=count;j++){
    const u=(j-count*.5)*width+(j<cut?-1:1)*stairW*.5;
    if(j===cut&&stairwell)stair(b,(d,y,z)=>at(u-stairW/2+z,d,y),stairW,n,seed,far);
    if(j===count)break;
    const center=u+width*.5;
    const pos=(d,y,v=0)=>at(center+v,d,y);
    const sideBay=j===0||j===count-1;
    const projecting=mode===2?j%2===seed%2:mode===4?sideBay:mode===6?j===cut||j===cut-1:false;
    const special=mode===3&&(j===seed%count||sideBay&&count>=4);
    const suite=mode===2&&!projecting?1:mode===3?4:mode;
    for(let level=0;level<n;level++){
      const unique=seed+137*j+level*207;
      const id=Math.floor(r(0,12)),local=rng(unique*53);
      if(special&&width>3.46){
        // Glaze some of the balconies independently. Reserve the high
        // resolution swept grille for lower floors visible from the deck.
        const mode=id%5===0?1:id%3===1||level>2?2:0; 
        bayWindow(b,(d,y,v)=>pos(d,y+level*floor,v),side,width,id,mode,unique,far||level>3,
          .887+.081*(id%3));
      }else living(b,pos,side,width,level*floor,id,level,suite,far,seed,local,projecting);
    }
    if(mode===1||mode===6||mode===5&&sideBay){ 
      const depth=mode===6?.828:.347;
      b.use(mode===5?MAT.slate:MAT.tile).box(...at(u+.113,depth*.408,top*.5),depth+.218,top,.256,variant(seed+4,accent));
    }
    if(far||j!==cut)continue;
    if(mode===2||mode===4||mode===6){
      const x=mode===2?1.072:.881;
      const p=(z,y,d)=>at(u+z,d,y);
      const metal=0x999890;
      b.use(MAT.metal).post(a-side*x,s+u,start+.198,top-.217,.054,metal,.054,7);
      for(let i=0;i<n;i++){
        const y=i*floor;
        b.use(MAT.metal).box(...p(.0,y+.377,x),.137,.116,.125,0x777363);
        b.box(...p(0,y+.379,x*.49),x,.044,.056,0x645940);
        if(i%2===0)line(b,p(.397,y+.614,x-.073),p(0,y+.311,x),.032,metal,5);
      }
    }
  }
  const edge=mode===5?.86:mode===2?1.117:.73;
  b.use(MAT.grain).box(...at(0,.276,top+.018),edge+.42,.151,w+.111,0x918878);
  if(mode===5||mode===6){
    b.use(MAT.cladding).box(...at(0,.364,top+.201),1.016,.324,w+.124,variant(seed,accent));
    b.use(MAT.metal).box(...at(0,.917,top+.325),.209,.078,w+.262,0xa59c8d);
  }
}

