// Low-poly shells continue the river beyond the street draw distance. The
// near and far rows use the same parcels, elevations, bends and metre origin.
// The two wooded slopes are independent of the streamed streets. They end
// below the elevation panorama and are present at both detail settings.
import * as T from '../dayou/engine.js';
import {rng,mix,smooth} from '../dayou/mesh.js';
import {Blocks,MAT,tint} from './mesh.js';
import {bankEnd,crossings,hotel,sites,south,waterY,bend,westInset} from './plan.js';
import {blocks,riverTowers} from './houses.js';
import {spray} from './canopy.js';

const width=72;
function shell(b,a,s,w,d,h,c,seed=4){
  b.rigid(s,d*.5);
  const y=h+.5;
  b.use().flat(a,y,s,w,d,0x73736c);
  for(const k of [-1,1]){
    b.use(seed%2?MAT.windows:MAT.balcony);
    b.panel(a+k*w*.5,.5,s,d,h,c,-k,d/15,h/12,.25*(seed%4),0);
    b.use(seed%4?MAT.windows:MAT.balcony);
    b.page(a,.5,s+k*d*.5,w,h,tint(c,.892),-k,w/15,h/12,.25*(seed%3),0);
  }
  if(h>28){
    for(const k of [-1,1]){
      const z=s+k*(d/2+.19);
      for(const x of [-.392,-.121,.212,.396]){
        b.use().box(a+x*w,y/2,z,w*.093,y,.457,0xd9d8cf,false);
      }
    }
    b.use().box(a,y+1.571,s+1.4,w*.61,3.142,d*.36,tint(c,.87),false);
    b.box(a,y+.143,s,w+.319,.414,d+.328,0xaaa8a1,false);
  }
  b.rigid();
}

function blocksBeyond(b,lo,hi){
  const contains=s=>lo<=s&&s<hi;
  for(const t of blocks){
    if(!contains(t.s)||t.quay)continue;
    shell(b,(t.front+t.back)*.5,t.s,Math.abs(t.back-t.front),t.wide,4.93+t.floors*3.02,0xe8e3db,t.seed);
  }
  const heights={school:21,station:15,clinic:32,post:23,park:19,garden:14,alley:26,market:31,supermarket:17};
  for(const t of sites)if(contains(t.s)){
    shell(b,t.road+t.side*(t.d+17.1),t.s,13,t.w*1.431,heights[t.kind],0xdbcfc0);
  }
  for(const t of riverTowers)if(contains(t.s)){
    const w=t.podium?11:14.49;
    shell(b,t.a+t.side*w*.5,t.s,w,t.w,(t.base||4.75)+3.071*t.n,0xe8e5df);
  }
  if(contains(-535)){
    shell(b,-39.2,-551.52,14.5,28.85,69.24,0xeeeeeb,3);
    shell(b,-65.4,-543.31,14.5,14.51,81.5,0xf1eeeb);
  }
  if(contains(hotel.s))shell(b,111.7,hotel.s+3.54,15.5,29.84,74.22,0xf7f3ea,3);
  const end=Math.min(hi,bankEnd);
  for(let l=lo;l<end;l+=9){
    const h=Math.min(end,l+9);
    const strip=(a,d,y,c)=>b.use().quad([a,y,l],[d,y,l],[d,y,h],[a,y,h],c);
    strip(-53,30.51,.754,0x6f716a);strip(53.49,137,.754,0x6f716a);
    strip(30.3,53.7,waterY,0x567d72);
    for(const i of [-1,1])b.panel(42+11.5*i,waterY-.14,(l+h)*.5,h-l,5.28,0x918b78,i);
  }
  for(const t of crossings)if(contains(t.s)){
    b.box(42,.003,t.s,76,1.574,14,0x8b8980);
    b.box(42,-1.67,t.s,1.25,4.04,14,0x757163);
    if(t.id===4)b.box(42,6.21,t.s,22,7.71,12,0x664332);
  }
}

// A continuous rise to the denser tree cover. Coordinates depend on the
// station of the sample, not the random seed used for the individual parcel.
// The high road is visible *through* saddles in the western foothill.
// Generalised curve of the G65 seen from Yuzhu, compressed to the same
// depth as the skyline. Both decks share the parcel-independent chord.
function highroad(b,lo,hi){
  const left=-3498,n=18,step=38.2;
  const path=(i,k,h=0)=>{
    const s=left+step*i;
    const x=-154-i*4.538+Math.sin(.33*i)*6.92+k;
    const y=58.367+.705*i+Math.sin(i*.244)*.84+h;
    return [x-bend(s),y,s];
  };
  for(let i=0;i<n;i++){
    const s=left+step*i;
    if(s<lo||s>=hi)continue;
    for(const k of [0,9.82]){
      b.use().beam(path(i,k),path(i+1,k),9.413,1.426,0xb5b3a6);
      b.beam(path(i,k,-1.138),path(i+1,k,-1.138),6.864,1.081,0x7b786c);
      for(const e of [-1,1]){
        b.beam(path(i,k+e*4.5,1.16),path(i+1,k+e*4.5,1.16),.511,1.053,0xd4d1c3);
        b.beam(path(i,k+e*3.36,-.838),path(i+1,k+e*3.36,-.838),.361,.428,0x524d42);
      }
      b.box(...path(i,k,-2.06),8.217,1.25,2.44,0xbab7a9);
      const [a,y,z]=path(i,k);
      for(const j of [-1,1])b.box(a+j*1.931,(y-2.44)*.5,z,1.87,y-2.44,1.74,0xc1bdaf);
    }
  }
}
// The western stairs and their adjoining ground-floor premises extend much
// farther into the hillside than ordinary parcels. Blend the terrain cut
// over neighbouring plots and keep both the toe and the shells behind it.
const setbacks=sites.filter(q=>q.side<0||q.road===84).map(q=>({
  ...q,clearance:q.kind==='alley'?westInset+52:q.kind==='garden'?81:q.kind==='market'?86:
    q.kind==='clinic'?72:q.kind==='school'?65:Math.max(53,q.d+36)
}));
function bench(s,side){
  let edge=51;
  for(const q of setbacks){
    if(q.side!==side)continue;
    const gap=Math.abs(s-q.s)-q.w;
    if(gap>56)continue;
    edge=Math.max(edge,51+(q.clearance-51)*(1-smooth(8,56,gap)));
  }
  return edge;
}
function rim(b,lo,hi){
  const r=rng(lo+15961);
  highroad(b,lo,hi);
  for(const side of [-1,1]){
    const road=side<0?0:84;
    const at=(s,v)=>{
      const k=side*2.72;
      const depth=Math.max(bench(s,side)+v*88,
        68+v*119+10.12*Math.sin(.035*s+v*3+k)+7.65*Math.sin(.074*s-k));
      let h=45.13+17.14*Math.sin(.014*s-k)+10.41*Math.sin(.0447*s+.051*k)+3.824*Math.sin(.127*s+v*2.23);
      if(side<0&&s<-2670){
        // Let the abutments disappear into the hill. Beyond the shelf a
        // second, green wall of the valley fills the gaps below the deck.
        const ridge=74*Math.exp(-(((s+2821)/66)**2))+69*Math.exp(-(((s+3452)/70)**2));
        h=35+.62*(h-35)+ridge+12.72*Math.sin((s+3003)*.032);
      }
      const rise=1-1.081*Math.pow(1-v,1.68);
      const altitude=-1.6+rise*h+4.48*Math.sin(.073*s+v*4.43);
      return [road+side*depth,v?altitude:Math.min(-1.7,altitude),s];
    };
    b.use(MAT.woodland).grid(12,6,(u,v)=>{
      const s=mix(lo,hi,u);
      b.v(at(s,v),s/91,v*1.35,tint(0xaebebd,.84+.22*v+.098*Math.sin(.075*s)));
    });
    for(let j=0;j<30;j++){
      const p=at(r(lo,hi),j%2?r(.15,.94):1);
      p[1]-=4.471;
      spray(b,p,2,(j%2?1.919:1.052)+r(-.29,.29),r(11,18),r(10,14),[.693,.756,.717],.43,0,true);
    }
    const residential=Math.sin((lo-264*side)*.023);
    if(residential<-.25||lo> -350||side<0&&lo< -2660)continue;
    const a=road+side*r(79.13,103.8);
    const h=r(27,41)+19.4*residential;
    for(const k of [-1,1]){
      const s=lo+36+16*k;
      const limit=Math.max(bench(s-14,side),bench(s,side),bench(s+14,side))+8.23;
      shell(b,road+side*Math.max(limit,side*(a-road)+k*7.34),s,14.76,r(17.62,26.35),h+r(-6.4,8.34),k<0?0xd8d5ca:0xe1e2de,k);
    }
  }
}

export class Horizon{
  constructor(town){
    this.town=town;
    this.cache=new Map();
  }
  show(s,range){
    const {world,materials,shown}=this.town;
    const add=(i,shell)=>{
      const key=i*2+Number(shell);
      let mesh=this.cache.get(key);
      if(!mesh){
        const b=new Blocks();
        const lo=i*width;
        if(shell)blocksBeyond(b,lo,lo+width);
        else rim(b,lo,lo+width);
        if(!b.indices.length)return;
        const group=new T.Group();
        group.name=(shell?'沿河远景 ':'山脚林带 ')+lo;
        group.matrixAutoUpdate=false;
        const part=b.finish(materials.horizon);
        part.matrixAutoUpdate=false;
        part.renderOrder=3;
        group.add(part);
        world.add(group);
        mesh=group;
      }
      mesh.visible=true;
      shown.push(mesh);
      this.cache.delete(key);
      this.cache.set(key,mesh);
    };
    for(let i=Math.floor((s-435)/width);i<=Math.floor((s+435)/width);i++){
      const lo=i*width;
      if(lo>bankEnd||lo+width<south-114)continue;
      add(i,false);
      if(lo>s+range||lo+width<=s-range)add(i,true);
    }
    while(this.cache.size>32){
      const [key,mesh]=this.cache.entries().next().value;
      this.cache.delete(key);
      world.remove(mesh);
      mesh.children[0].geometry.dispose();
    }
  }
}

