import {BufferGeometry, BufferAttribute, Mesh} from './engine.js';

// Survey coordinates [east, elevation, chainage]. Forward is -Z in the renderer.
export const PI = Math.PI, TAU = PI * 2;
export const clamp = (x,a=0,b=1) => Math.max(a,Math.min(b,x));
export const mix = (a,b,t) => a + (b-a)*t;
export function smooth(a,b,t) { t=clamp((t-a)/(b-a)); return t*t*(3-2*t); }
export function fit(keys,s,col=1) {
  let i=0;
  while (i<keys.length-2 && keys[i+1][0]<s) i++;
  const p=keys[Math.max(0,i-1)],a=keys[i],b=keys[i+1],q=keys[Math.min(keys.length-1,i+2)];
  const d=b[0]-a[0],t=clamp((s-a[0])/d);
  return mix(a[col],b[col],smooth(0,1,t))+d*t*(1-t)*((1-t)*(b[col]-p[col])/(b[0]-p[0])-t*(q[col]-a[col])/(q[0]-a[0]));
}
export function rng(seed) {
  return (a=0,b=1) => {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return mix(a,b,seed/4294967296);
  }
}
const table=Float32Array.from({length:65536},rngTable());
function rngTable(){const r=rng(451);return ()=>r(-1,1)}
export function noise(x,y) {
  const i=Math.floor(x),j=Math.floor(y),k=(i&255)+(j<<8);
  const fx=x-i,fy=y-j;
  const a=fx*fx*(3-2*fx),b=fy*fy*(3-2*fy);
  return mix(mix(table[k&65535],table[(k+1)&65535],a),mix(table[(k+256)&65535],table[(k+257)&65535],a),b);
}
export const add = (p,v,k=1)=>[p[0]+k*v[0],p[1]+k*v[1],p[2]+k*v[2]];
export const sub = (a,b)=>add(a,b,-1);
export const scale = (v,k)=>[v[0]*k,v[1]*k,v[2]*k];
export const cross = (a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const unit = v=>scale(v,1/(Math.hypot(...v)||1));
export const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],white=[1,1,1];
export const tone=(v,t=white)=>scale(t,v);
export class Batch {
  pos=[]; tex=[]; tint=[]; indices=[];
  v(p,u=0,v=0,c=white) {
    this.pos.push(p[0],p[1],-p[2]); this.tex.push(u,v); this.tint.push(...c);
    return this.tex.length/2-1;
  }
  rect(a,b,c,d){ this.indices.push(a,b,d,b,c,d) }
  grid(w,h,fn) {
    const i=this.tex.length/2, stride=w+1;
    for(let y=0;y<=h;y++)for(let x=0;x<=w;x++){
      fn(x/w,y/h,x,y);
      if(x<w && y<h) {
        const n=i+x+y*stride;
        this.rect(n,n+1,n+1+stride,n+stride);
      }
    }
  }
  quad(a,b,c,d,color=white,w=1,h=1,u=0,v=0,top=color) {
    const n=this.v(a,u,v,color);
    this.v(b,u+w,v,color); this.v(c,u+w,v+h,top); this.v(d,u,v+h,top);
    this.rect(n,n+1,n+2,n+3);
  }
  // Long grain always follows the beam. A narrow bevel catches the rim light.
  beam(a,b,width,depth=width,color=white,axis=Y,bevel=0) {
    const dv=sub(b,a),len=Math.hypot(...dv);
    if(len<.0001)return;
    const t=unit(dv),r=unit(cross(t,Math.abs(t[1])>.999&&axis===Y?Z:axis)),s=cross(r,t);
    const x=width*.5,y=depth*.5,f=Math.min(bevel,x*.45,y*.45);
    const profile=f>0?[[-x+f,-y],[x-f,-y],[x,-y+f],[x,y-f],[x-f,y],[-x+f,y],[-x,y-f],[-x,-y+f]]:[[-x,-y],[x,-y],[x,y],[-x,y]];
    const n=profile.length;
    const ends=[a,b].map(p=>profile.map(([dx,dy])=>add(add(p,r,dx),s,dy)));
    const u=(a[0]*.3+a[2]*.74+a[1]*.1)%1,v=(a[1]*.43+a[0]*.73+a[2]*.55)%1;
    for (let i=0;i<n;i++) {
      const j=(i+1)%n;
      this.quad(ends[0][i],ends[1][i],ends[1][j],ends[0][j],color,len*.57,Math.hypot(...sub(ends[0][i],ends[0][j]))*.72,u,v+i*.137);
    }
    for(const e of ends){
      const first=this.tex.length/2;
      for(let i=0;i<n;i++){
        this.v(e[i],u+profile[i][0],v+profile[i][1],color);
        if(i>=2)this.indices.push(first,first+i-1,first+i);
      }
    }
  }
  pole(a,b,radius,r2=radius,color=white,n=7){
    const t=unit(sub(b,a)),p=unit(cross(t,Math.abs(t[1])>.93?X:Y)),q=cross(p,t);
    const len=Math.hypot(...sub(a,b));
    this.grid(n,1,(u,v)=>this.v(add(add(v?b:a,p,Math.cos(u*TAU)*(v?r2:radius)),q,Math.sin(u*TAU)*(v?r2:radius)),v*len*.63,u*TAU*radius,color));
  }
  finish(mat) {
    const geom=new BufferGeometry();
    for(const [name,data,size] of [['position',this.pos,3],['uv',this.tex,2],['tint',this.tint,3]]) geom.setAttribute(name,new BufferAttribute(new Float32Array(data),size));
    geom.setIndex(this.indices);
    geom.computeVertexNormals();
    geom.computeBoundingSphere();
    this.pos=this.tex=this.tint=this.indices=null;
    return new Mesh(geom,mat);
  }
}
// Keep material batches local so bends in the route cull the far ends of the valley.
export class Yard{
  constructor(scene,mats){this.scene=scene;this.mats=mats;this.parts=new Map()}
  get(name,s=0) {
    const key=name+':'+Math.floor(s/30);
    if(!this.parts.has(key))this.parts.set(key,{b:new Batch(),name});
    return this.parts.get(key).b;
  }
  flush(){
    for(const [k,{b,name}] of this.parts){
      if(!b.indices.length)continue;
      const mesh=b.finish(this.mats[name]);
      mesh.name=k;
      mesh.userData.kind=name;
      if(!mesh.material) throw new Error('缺少材质 '+name);
      this.scene.add(mesh);
    }
    this.parts.clear();
  }
}
