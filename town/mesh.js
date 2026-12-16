import * as T from '../dayou/engine.js';
import {Batch,tone,white,TAU,add} from '../dayou/mesh.js';
import {bend} from './plan.js';

// One draw per district, instead of a draw per window, post or shop. The
// material and paint are independent vertex attributes shared by all shapes.
export const MAT={paint:0,windows:1,balcony:2,shop:3,sign:4,lit:5,leaf:6,glass:7,
  wall:8,roof:9,timber:10,metal:11,grain:12,shine:13,arcade:14,block:15,
  tile:16,curtain:17,cladding:18,fascia:19,shutter:20,rail:21,car:22,skirt:23,
  porcelain:24,roughcast:25,stationTile:32,showroom:33,plaza:34,ashlar:35,portrait:38,coat:39,hair:40,riverside:42,coping:43,sheet:44,bronze:45,smokeGlass:46,countdown:47,vehicleGlass:48,bark:49,sundries:50,inside:51,reflector:52,entryGlass:53,waterStone:54,woodland:55,brushed:56,kitchenTile:57,springStone:58,springWater:59,patch:60,local:61,office:62,slate:63,trade:64,tradeRoom:65,flat:66,foyer:67,mirror:68,ceramic:69,brick:70,polished:71,shopSign:72,cloth:75,stock:76,bay:77,print:78,arcadeView:79,pennant:80,filament:81};
export const PAVE={street:0,pavers:1,river:2,track:3,mark:4,kerb:5,tactile:6,court:7,cement:8};
export const rgb=n=>typeof n==='number'?[(n>>16)/255,(n>>8&255)/255,(n&255)/255]:n;
export const gray=k=>[k,k,k];
export const tint=(n,k)=>tone(k,rgb(n));

export class Blocks extends Batch {
  detail=[];id=0;local=false;extra=0;
  use(id=0,extra=0){this.id=id;this.extra=extra;return this}
  v(p,u=0,v=0,c=white){
    this.detail.push(this.id,this.extra,p[0]);
    if(!this.local){
      // Buildings sit on the chord between parcel corners. Every pane, trim
      // and door must share the same plane even on the tightest street bend.
      const {anchor}=this;
      const offset=anchor?anchor.x+(p[2]-anchor.s)*anchor.slope:bend(p[2]);
      p=[p[0]+offset,p[1],p[2]];
    }
    return super.v(p,u,v,rgb(c));
  }
  rigid(s,w){
    this.anchor=w?{s,x:(bend(s-w)+bend(s+w))*.5,slope:(bend(s+w)-bend(s-w))/(2*w)}:null;
  }
  disk(a,y,s,r,c,facing=1,n=15,axis=0){
    // Cover the end of a cylinder (wheels, lantern caps, and cast finials).
    const middle=this.v([a,y,s],.5,.5,c);
    for(let i=0;i<=n;i++){
      const t=facing*TAU*i/n,u=Math.cos(t)*r,v=Math.sin(t)*r;
      const j=this.v(axis===0?[a,y+u,s+v]:axis===1?[a+u,y,s+v]:[a+u,y+v,s],u,v,c);
      if(i)this.indices.push(middle,j-1,j);
    }
  }
  // Faces are ordered from image bottom left to top left. The sign is
  // legible looking north for pages, and towards the building for panels.
  page(x,y,s,w,h,c=white,sign=1,...uv){
    const dx=w*.5*sign,top=y+h;
    this.quad([x-dx,y,s],[x+dx,y,s],[x+dx,top,s],[x-dx,top,s],c,...uv);
  }
  panel(a,y,s,w,h,c=white,side=1,...uv){
    const dz=w*.5*side,top=y+h;
    this.quad([a,y,s+dz],[a,y,s-dz],[a,top,s-dz],[a,top,s+dz],c,...uv);
  }
  flat(x,y,s,w,d,c=white,...uv){
    const dx=w*.5,dz=d*.5;
    this.quad([x-dx,y,s-dz],[x+dx,y,s-dz],[x+dx,y,s+dz],[x-dx,y,s+dz],c,...uv);
  }
  box(a,y,s,w,h,d,c=white,underside=true){
    // Centre coordinates; shallow panels share the same batching path as
    // masonry. Ceiling and foundation faces can be omitted for ground props.
    const x=w*.5,t=h*.5,z=d*.5;
    this.page(a,y-t,s-z,w,h,c,1,w*.41,h*.41);
    this.page(a,y-t,s+z,w,h,c,-1,w*.41,h*.41);
    this.panel(a-x,y-t,s,d,h,c,1,d*.41,h*.41);
    this.panel(a+x,y-t,s,d,h,c,-1,d*.41,h*.41);
    this.flat(a,y+t,s,w,d,c,w*.41,d*.41);
    if(underside)this.flat(a,y-t,s,w,d,c,w*.41,d*.41);
  }
  post(a,s,y,h,r,c,r2=r,n=7){
    this.pole([a,y,s],[a,y+h,s],r,r2,c,n);
  }
  // Lathed cross-sections are also used for people, pots and lamp hardware.
  turn(a,s,shape,c,n=9,ratio=1){
    this.grid(n,shape.length-1,(u,v,i,j)=>{
      const [y,r,dx=0,dz=0]=shape[j];
      this.v([a+dx+r*Math.cos(u*TAU),y,s+dz+r*ratio*Math.sin(u*TAU)],u,v,c);
    });
  }
  decal(p,q,r,t,c,uv){
    const [u,v,w,h]=uv;
    this.quad(p,q,r,t,c,w,h,u,v);
  }
  face(pos,w,h,c,side,uv=[0,0,1,1],page=false){
    const [u,v,du,dv]=uv;
    this[page?'page':'panel'](...pos,w,h,c,side,du,dv,u,v);
  }
  finish(mat){
    const m=super.finish(mat);
    m.geometry.setAttribute('detail',new T.BufferAttribute(new Float32Array(this.detail),3));
    this.detail=null;
    return m;
  }
}

export function line(b,p,q,r,c,n=5){
  b.pole(p,q,r,r,c,n);
}
export function cable(b,p,q,sag,r,c,n=7){
  // Static catenary under its own weight. The specified drop is relative
  // to the straight chord, even when the two anchors are on different floors.
  const span=Math.hypot(q[0]-p[0],q[2]-p[2]),h=q[1]-p[1];
  if(span<.053||sag<.004){line(b,p,q,r,c,4);return}
  let low=span/16,high=span*span/sag+Math.abs(h)*span/sag;
  for(let j=0;j<16;j++){
    const a=(low+high)*.5,x=span/(2*a);
    const mid=Math.asinh(h/(2*a*Math.sinh(x)));
    if(a*Math.cosh(mid)*(Math.cosh(x)-1)>sag)low=a;else high=a;
  }
  const a=high,x0=span*.5-a*Math.asinh(h/(2*a*Math.sinh(span/(2*a))));
  const offset=p[1]-a*Math.cosh(x0/a);
  let prev=p;
  n=Math.max(n,Math.min(48,Math.ceil(span*2.3+4)));
  for(let i=1;i<=n;i++){
    const t=i/n;
    const next=i===n?q:[p[0]+(q[0]-p[0])*t,offset+a*Math.cosh((span*t-x0)/a),p[2]+(q[2]-p[2])*t];
    line(b,prev,next,r,c,4);prev=next;
  }
}
// Atlas strips from the original project's procedural, transparent foliage.
const foliage=[
  [.009,.67,.218,.326],[.24,.669,.381,.329],[.628,.669,.366,.329],
  [.005,.507,.486,.15],[.506,.504,.488,.158],[.006,.342,.487,.149],
  [.51,.34,.48,.153],[.006,.174,.451,.155],[.468,.174,.53,.155],
  [.005,.004,.448,.167],[.487,.004,.504,.166]
];
export function leaves(b,rand,p,size,n=9,k=7,c=[.9,1,.88],droop=0){
  b.use(MAT.leaf);
  for(let i=0;i<n;i++){
    const ang=rand(0,TAU),r=rand(.04,.76)*size;
    const q=add(p,[r*Math.cos(ang),size*rand(-.62,.35),r*Math.sin(ang)]);
    const a=ang+rand(-1.3,1.3),w=size*rand(.47,.91);
    const d=[Math.cos(a)*w,0,Math.sin(a)*w];
    const t=add(q,[rand(-.5,.5)*w,w*rand(.92,1.56)*(droop?-1:1),rand(-.5,.5)*w]);
    const [u,v,du,dv]=foliage[k===7&&rand()<.45?8:k];
    const ink=tone(rand(.78,1.08),c);
    b.quad(add(q,d,-1),add(q,d),add(t,d),add(t,d,-1),tone(.76,ink),du,dv,u,v,ink);
  }
  b.use();
}
