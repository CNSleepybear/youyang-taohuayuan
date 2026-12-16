import {mix,smooth,add,TAU,rng} from '../dayou/mesh.js';
import {bridgeWidth,beamBridge,roads,river,east,quays,byBridge,crossings,sites,bankEnd,court as endStreet,bijin,alley,tea,leftEdge,rightEdge,south,waterY,bazaar,inBazaar,exitBazaar,yard,forecourt,stripeOffset} from './plan.js';
import {MAT,PAVE,rgb,gray,tint,line} from './mesh.js';
import {onAvenue,branches} from './branch-plan.js';
import {landing,inLanding,cheekX} from './landing.js';
import {pierced,springRail,flatBridge} from './riverwork.js';
import {coping,utility} from './revetment.js';
import {bridgeFoot} from './bijin-bridge.js';
import {gardenEdge,gardenWater} from './bijin-bank.js';
import {gardenBend} from './bank-plan.js';
import {atQuay,quayLo} from './quay-plan.js';
import {quayCourt} from './quay-court.js';
import {sign} from './signs.js';

const pale=0xb8b6a7,stone=0x969486,paint=0xb5b5ae,asphalt=0x424348;
const yStreet=s=>mix(.77,.9,smooth(endStreet-4,endStreet,s));
const row=(x,y,z)=>[x,y,z];
function slab(q,a,d,s,e,y,color,factor=1){
  const v=typeof y==='function'?y:()=>y;
  q.quad([a,v(s),s],[d,v(s),s],[d,v(e),e],[a,v(e),e],color,d-a,(e-s)*factor);
}
function stripe(b,x,z,w,d,c){
  const h=yStreet(z)+.012;
  b.use(PAVE.mark).flat(x,h,z,w,d,c);
}
function arrow(b,a,s,dir,flip=false){
  b.use(PAVE.mark);
  const at=(x,z)=>flip?[a+z*dir,.788,s+x]:[a+x,.788,s+z*dir];
  b.quad(at(-.135,-2.3),at(.135,-2.3),at(.135,.66),at(-.135,.66),paint);
  b.quad(at(-.73,.25),at(0,1.84),at(.73,.25),at(0,.59),paint);
}
// Split every strip precisely at the mouth of a bridge, also on chunk edges.
function breaks(l,h,points){
  const cut=[l,h,...points.filter(v=>v>l&&v<h)];
  for(let s=Math.ceil((l+.001)/5)*5;s<h;s+=5)cut.push(s);
  const sorted=Array.from(new Set(cut)).sort((a,b)=>a-b);
  return sorted.slice(1).map((e,i)=>[sorted[i],e,(e+sorted[i])*.5]);
}
const edges=crossings.flatMap(b=>[-7,7].map(z=>b.s+z));
const cuts=[...edges,...branches.flatMap(t=>[t.s-t.lane,t.s+t.lane]),landing.lo,landing.hi,landing.s-landing.half,landing.s+landing.half,bazaar.lo,bazaar.hi,bazaar.hi+6.05,yard.lo,yard.hi,forecourt.lo,forecourt.hi,bijin-32,bijin-20,alley.s-3.87,alley.s+3.87,bijin-3.87,bijin+3.87,bankEnd,endStreet,endStreet-4,...sites.flatMap(t=>[t.s-t.w,t.s+t.w])];
export function streetSections(lo,hi,old){
  return breaks(lo,hi,old?cuts:[...cuts,bijin+quayLo,bijin-63,landing.s+landing.half+landing.flare]);
}
export function streets({b,wet,lo,hi,far,old,mark}){
  if(lo>=endStreet)return;
  quayCourt({b,wet,lo,hi,far,old,mark});
  const last=Math.min(hi,endStreet);
  // The lots extend behind the street. Continue below courtyards, rooftop
  // gaps and the lower hill so a look down never sees the sky through them.
  for(let z=lo;z<last;z+=7.3){
    const e=Math.min(last,z+7.3);
    slab(wet.use(PAVE.court),-97,landing.top-.08,z,e,.377,0x726c5d);
    slab(wet,54.887,181,z,e,.377,0x726c5d);
  }
  for(const [l,h,s] of streetSections(lo,last,old)){
    const across=byBridge(s);
    for(const road of roads){
      if(road===east&&s>bankEnd)continue;
      wet.use(PAVE.street);
      slab(wet,road-6.32,road+6.32,l,h,yStreet,old?0x777369:asphalt);
      for(const side of [-1,1]){
        const a=road+side*6.32,inside=road?side<0:side>0;
        if(across&&inside||!inside&&onAvenue(road,s))continue;
        const site=sites.find(q=>q.road===road&&q.side===side&&Math.abs(s-q.s)<q.w);
        const d=road+side*(11.8+(site?.d||0));
        // Continue the paving into the recessed side courtyards up to the
        // rear edge. It remains hidden under the middle wing.
        const edge=site?.kind==='school'?road+side*53:site?.kind==='alley'?tea.a-.14:site?.kind==='clinic'?-62.81:site?d+side*3.25:d;
        if(site?.kind==='alley'&&Math.abs(s-alley.s)<3.87){
          slab(wet.use(PAVE.street),-48,a,l,h,.77,asphalt);
          wet.quad([-51,.9,l],[-48,.77,l],[-48,.77,h],[-51,.9,h],asphalt);
          slab(wet.use(PAVE.court),edge,-51,l,h,.9,0xaaa498);
          continue;
        }
        if(site?.kind==='market'&&Math.abs(s-bijin)<3.87){
          slab(wet.use(PAVE.street),edge,a,l,h,.77,asphalt);
          continue;
        }
        wet.use(site&&site.kind!=='school'?PAVE.pavers:PAVE.track);
        slab(wet,Math.min(a,edge),Math.max(a,edge),l,h,.9,site?.kind==='school'?0x989c9d:site?0xaaa797:0x949189);
        b.use().panel(a,.73,s,h-l,.17,pale,side);
        if(!far){
          const kerb=a+.094*side;
          slab(wet.use(PAVE.kerb),kerb-.095,kerb+.095,l,h,.914,stone);
          const band=road+side*9.41;
          if(!site&&!old)slab(wet.use(PAVE.tactile),band-.148,band+.148,l,h,.911,0xb99550);
          if(site?.kind==='school'&&!old){
            const half=site.name==='民族小学'?.259:.17;
            slab(wet.use(PAVE.tactile),band-half,band+half,l,h,.911,0xd6a83c);
          }
          if(s<endStreet-5&&!old)slab(wet.use(PAVE.mark),a-side*.32,a-side*.42,l,h,.784,paint);
        }
      }
    }
    if(s>bankEnd)continue;
    if(!old&&(gardenBend(s,1)||gardenBend(s,-1)))gardenWater(wet,l,h);
    else slab(wet.use(PAVE.river),leftEdge-.1,rightEdge+.1,l,h,old?-1.42:waterY,0x8d9690);
    if(!across)for(const dir of [-1,1]){
      const a=river+dir*11.5,d=a+dir*6.45;
      if(dir<0&&inLanding(s)){
        const u=s-landing.s,wing=u>landing.half&&u<landing.half+landing.flare;
        const stairs=Math.abs(u)<landing.half||wing;
        wet.use(PAVE.pavers);
        if(wing)wet.quad([11.8,.9,l],[cheekX(l-landing.s),.9,l],[cheekX(h-landing.s),.9,h],
          [11.8,.9,h],0x998e7c,13.6,h-l);
        else slab(wet,11.8,stairs?landing.top:30.5,l,h,.9,0x998e7c);
        if(!stairs){
          b.use(MAT.rail).panel(a,waterY-.17,s,h-l,4.41,0xb3a892,dir,(h-l)*.306,1.21);
          utility(b,a,dir,l,h,far);
          rail(b,[a+dir*.21,.9,l],[a+dir*.21,.9,h],far,old);
        }
        continue;
      }
      const shops=dir<0&&inBazaar(s),opening=dir<0&&exitBazaar(s),parking=dir>0&&s>yard.lo&&s<yard.hi;
      const court=!old&&dir<0&&atQuay(s-bijin);
      if(court)slab(wet.use(PAVE.court),11.8,d,l,h,.9,s<bijin-63?0xaba494:0x8e877e);
      wet.use(PAVE.pavers);
      const outer=dir>0&&s>forecourt.lo&&s<forecourt.hi?66.74:parking?72.2:opening?11.8:shops?20.151:d;
      slab(wet,a,outer,l,h,.9,old?0x9a9581:0x978e81);
      if(!old&&!shops){
        wet.use(PAVE.track);
        slab(wet,a+dir*1.94,a+dir*3.88,l,h,.906,0x813f35);
        for(const k of [1.96,3.88])slab(b.use(),a+dir*k,a+dir*(k+.064),l,h,.915,0xbda999);
      }
      if(!old&&!shops&&gardenBend(s,dir)){
        // The river path stays continuous past the planted point. Only
        // the wall, capping stones and pipes follow the outer curve.
        gardenEdge(b,l,h,far,dir);
        if(!court)b.use(MAT.wall).panel(d,-1,s,h-l,2,stone,dir,(h-l)/3,.62);
        continue;
      }
      b.use(MAT.rail).panel(a,waterY-.17,s,h-l,4.41,0xb3a892,dir,(h-l)*.306,1.21);
      if(!old&&!shops)utility(b,a,dir,l,h,far);
      else b.use(MAT.grain).panel(a-dir*.065,.39,s,h-l,.48,stone,dir);
      if(!shops&&!(old&&dir<0&&s>bijin-32&&s<bijin-20))rail(b,[a+dir*.21,.9,l],[a+dir*.21,.9,h],far,old);
      // Solid continuous return behind the river-facing houses.
      if(!court)b.use(MAT.wall).panel(d,-1,s,h-l,2,stone,dir,(h-l)/3,.62);
    }
  }
  for(const road of roads){
    const end=road?Math.min(last,bankEnd):last;
    if(lo>=end)continue;
    if(!old){
      for(let z=Math.ceil(lo/9)*9;z<end-2;z+=9){
        if(byBridge(z,13)||z>endStreet-7||branches.some(t=>t.road===road&&Math.abs(t.s-z)<10))continue;
        for(const x of [-2.08,2.08])stripe(wet,road+x,z,.123,3.72,paint);
      }
      if(!far)for(let z=Math.ceil(lo/18)*18;z<end;z+=18){
        if(byBridge(z,12)||z>endStreet-6)continue;
        for(const k of [-1,1]){
          const x=road+k*6.163;
          b.use(MAT.metal).flat(x,.784,z,.289,.676,0x373833);
          b.use().flat(x,.786,z,.237,.623,0x171c1c);
          for(let j=-5;j<=5;j++)b.use(MAT.metal).flat(x,.789,z+.054*j,.25,.022,0x625f55);
        }
      }
      for(let z=Math.ceil(lo/36)*36;z<end;z+=36){
        if(byBridge(z,9)||z>endStreet-4)continue;
        const a=road+(z%72?5.63:-5.63);
        b.use(MAT.metal).post(a,z,.769,.018,.398,0x32373a,.398,14);
        b.post(a,z,.785,.012,.343,0x4a4a47,.343,14);
        b.disk(a,.785,z,.398,0x292d2b,1,14,1);
        b.disk(a,.798,z,.343,0x4c4c43,1,14,1);
        if(!far)for(let k=-2;k<=2;k++)b.flat(a+k*.088,.801,z,.039,.37,0x292c29);
      }
    }
  }
  if(lo<=bankEnd&&hi>bankEnd){
    b.use(MAT.wall).page(42,-4,bankEnd,29,5.5,0x777062,1,6.2,1.6);
    rail(b,[30,.92,bankEnd],[54,.92,bankEnd],false,false);
  }
  if(lo<=south&&hi>south)for(const a of [0,east])for(const dir of [-1,1]){
    b.use().box(a+dir*8,1.36,south-1.1,5.8,.94,.65,stone);
  }
}

export function rail(b,p,q,far=false,old=false){
  if(!old)return springRail(p[2])?pierced(b,p,q,far):coping(b,p,q,far);
  const dist=Math.hypot(q[0]-p[0],q[2]-p[2]);
  const at=(t,h)=>[mix(p[0],q[0],t),p[1]+h,mix(p[2],q[2],t)];
  const n=Math.max(1,Math.round(dist/2.58)),ink=0x53514a;
  b.use(MAT.timber).beam(at(0,.938),at(1,.938),.067,.089,ink);
  b.beam(at(0,.164),at(1,.164),.183,.25,stone);
  for(let i=0;i<n;i++){
    const t=i/n;
    b.beam(at(t,.02),at(t,1.065),.092,.108,ink);
    for(let j=1;j<=6;j++){
      const v=(i+j/7)/n;
      b.beam(at(v,.21),at(v,.954),.042,.042,ink);
    }
  }
}

export function crossingRoad({b,wet,far,old},cross){
  const {s,dir,id,name}=cross,w=bridgeWidth(id);
  // The two sidewalks stay open all the way across. Arch springers and the
  // outer beams are modelled under the deck for views up and down the river.
  wet.use(PAVE.street,1);
  slab(wet,6.32,east-6.32,s-w,s+w,.77,old?0x777369:asphalt);
  for(const signum of [-1,1]){
    const edge=s+7*signum;
    wet.use(PAVE.track);
    slab(wet,6.32,east-6.32,s+signum*w,edge,.9,0xab9d89);
    b.use().box(river,.821,s+signum*(w+.02),east-12.6,.163,.13,pale);
    if(id===4&&!old){
      bridgeFoot(b,far,signum);
      continue;
    }
    if(!old&&beamBridge(id)){
      flatBridge({b,far},cross,signum);
      continue;
    }
    b.box(river,.16,s+signum*6.72,24.5,1.34,.62,stone);
    b.box(river,.74,edge,24.5,.42,.42,pale);
    rail(b,[30.4,.9,edge],[53.6,.9,edge],far,old);
    if(!far&&!old){
      for(let i=0;i<4;i++){
        const a=30.21+i*7.86;
        const h=3.35;
        b.use().post(a,edge,1,h,.082,0x362f2c,.062);
        b.box(a,h+1.04,edge,.48,.18,.48,0x413c33);
        b.use(MAT.lit,2.9).box(a,h+1.36,edge,.274,.55,.274,[1,.53,.186]);
        b.use().box(a,h+1.73,edge,.51,.23,.51,0x403b34);
      }
    }
    if(!old){
      b.use().box(42,.21,edge+signum*.08,4,.78,.26,0x373a36);
      sign(b,'路牌'+name,[42,-.054,edge+signum*.225],3.53,.61,-signum,true,.51);
    }
    const point=(t,h)=>[river+t*11.77,h,edge-signum*.1];
    // The flood leaves only narrow dark openings. Model a low break in
    // the support left of centre. Its submerged foundations are inferred.
    if(old&&id===4){
      const wall=0x716b61;
      b.use(MAT.grain).box(36.762,-1.332,s,.968,3.821,13.891,wall);
      b.box(36.762,-.624,s,1.32,.35,14.093,stone);
      for(const [l,r,rise] of [[30.34,36.76,.431],[36.76,53.67,.722]]){
        const arch=t=>[l+(r-l)*t,-.53-rise*(2*t-1)**2,edge-signum*.069];
        for(let i=0;i<16;i++){
          const a=arch(i/16),c=arch((i+1)/16);
          b.quad(a,c,[c[0],.35,c[2]],[a[0],.35,a[2]],wall);
          b.beam(a,c,.471,.167,stone);
        }
      }
      continue;
    }
    for(let i=0;i<18;i++){
      const u=i/9-1,v=u+1/9;
      const bottom=t=>-.48-2.65*Math.pow(Math.abs(t),3.38);
      b.use(MAT.grain).quad(point(u,bottom(u)),point(v,bottom(v)),point(v,.78),point(u,.78),0x978978,.52,.54);
      if(!far)b.use().beam(point(u,bottom(u)),point(v,bottom(v)),.49,.23,pale);
    }
  }
  b.use().box(42,.19,s,24,1.09,13.83,0x706c64);
  // Keep the abutment below the wearing course across the traffic lanes.
  for(const x of [30.26,53.74]){
    b.box(x,-1.399,s,.81,4.274,14.25,stone);
    for(const k of [-1,1]){
      b.use(MAT.metal).flat(x+.051*k,.776,s,.042,2*w-.002,0x22292b);
      b.use(MAT.coping).box(x,.811,s+k*(7+w)*.5,.81,.135,6.94-w,stone);
    }
  }
  if(old)return;
  for(const road of roads){
    for(const side of [-1,1]){
      for(let k=0;k<13;k++)stripe(wet,road-5.5+k*.92,s+side*stripeOffset,.47,2.65,0xc6c4bb);
    }
    const go=road?1:-1;
    for(const x of [-4.17,0,4.17])arrow(wet,road+x,s-18.8*go,go);
    stripe(wet,road,s-11.26*go,11.9,.25,paint);
  }
  if(!dir){
    for(const k of [-1,1]){
      stripe(wet,42,s+.132*k,64.1,.102,0xd2a449);
      for(const x of [17.15,38,66.85])arrow(wet,x,s-2.29*k,k,true);
    }
  }else{
    const lanes=id===8?[-3.13,-.27,2.649]:[-2.29,2.29];
    for(const x of [17.15,37,66.85])for(const k of lanes)arrow(wet,x,s+k,dir,true);
    for(let x=14.8;x<76;x+=8)for(const d of id===8?[-1.716,1.199]:[0])stripe(wet,x,s+d,3.3,.127,0xd6cfc3);
  }
  for(const k of [9.63,74.37])for(let z=-4;z<=4;z++)stripe(wet,k,s+z,2.13,.51,paint);
}
