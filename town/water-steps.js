import {rng,mix,TAU} from '../dayou/mesh.js';
import {landing as t,platform,low,cheek,inlet,inletLevel,shrubs,lamps,stoneZ,stoneX,stoneY} from './landing.js';
import {MAT,tint,leaves} from './mesh.js';
import {insert} from './kit.js';
import {coping} from './revetment.js';
import {shadeTree,classicLight} from './props.js';

// Segment each tread along the actual splayed cheek, including the
// thin mortar backing between slabs. The inset uses the same profile.
function course(b,r,far,x,run,high,y,left,right,end,n,cold=1){
  const rim=x+run,front=right-left;
  b.use(MAT.waterStone).panel(x-.005,y-.024,left+front/2,front,high-y+.018,0x605c54,-1);
  b.quad([x,y-.01,left],[rim,y-.01,left],[rim,y-.01,end],[x,y-.01,right],0x5c574e);
  for(let j=0;j<n;j++){
    const w=front/n,tail=(end-left)/n;
    const l=left+w*j+.003,h=left+w*(j+1)-.003;
    const a=left+tail*j+.003,d=left+tail*(j+1)-.003;
    const tone=(far?1:r(.897,1.082))*cold;
    const color=tint(0xc9c0ae,tone);
    if(high>y){
      b.panel(x,y,(l+h)/2,h-l,high-y-.012,tint(0xa79d8c,tone),-1,w*.49,.052);
      b.quad([x,high-.012,l],[x,high-.012,h],[x-.01,high,h],[x-.01,high,l],tint(color,1.075),w*.42,.01);
    }
    b.quad([x,y,l],[rim-.006,y,a],[rim-.006,y,d],[x,y,h],color,run*.6,w*.51,r(),r());
  }
}
function apron(b,r,far){
  const z=t.s+t.line,l=z-inlet.half,h=z+inlet.half;
  for(let i=0;i<t.count;i++){
    const x=t.top+t.tread*i,high=t.base-i*t.rise;
    course(b,r,far,x,t.tread,high,high-t.rise,t.s-t.half,t.s+cheek(x),t.s+cheek(x+t.tread),
      far?1:15+i%3,i>21?.883:1);
  }
  // The landing stops short of the narrow stairwell. Separate jambs and
  // a lowered front wall keep the five lower risers visible from the water.
  const edge=t.s+cheek(t.toe),start=t.s+cheek(platform);
  const face=(u,v,y)=>{
    b.use(MAT.ashlar).panel(t.toe-.009,-3.63,(u+v)/2,v-u,y+3.62,0x958d7d,-1,(v-u)*.46,(y+3.63)*.58);
    const n=Math.ceil((v-u)/1.41);
    for(let j=0;j<n;j++)b.use(MAT.waterStone).box(t.toe-.092,y-.084,u+(v-u)*(j+.5)/n,.212,.16,(v-u)/n-.008,tint(0xada795,r(.91,1.06)));
  };
  course(b,r,far,platform,t.toe-platform,low,low,t.s-t.half,l,l,far?1:5);
  course(b,r,far,platform,t.toe-platform,low,low,h,start,edge,far?1:14);
  course(b,r,far,platform,inlet.top-platform,low,low,l,h,h,1);
  face(t.s-t.half,l,low);face(h,edge,low);face(l,h,inletLevel);
  for(let i=0;i<inlet.count;i++){
    const x=inlet.top+i*inlet.tread,high=low-i*inlet.rise;
    course(b,r,far,x,inlet.tread,high,high-inlet.rise,l,h,h,1,.842);
  }
  for(const k of [-1,1]){
    b.use(MAT.ashlar).page((inlet.top+t.toe)/2,inletLevel,z+k*inlet.half,t.toe-inlet.top,low-inletLevel,0x908574,k);
    const u=t.s+k*t.half,v=k<0?u:edge;
    const from=[t.top,-3.557,u],to=[t.toe,-3.557,v];
    const [a,c]=k>0?[from,to]:[to,from];
    b.use(MAT.rail).quad(a,c,[c[0],t.base,c[2]],[a[0],t.base,a[2]],0xa99f88,3.65,1.61);
    b.use(MAT.metal).pole([t.top,.209,u-k*.15],[t.toe,.209,v-k*.15],.083,.083,0x747f81,9);
    for(let i=0;i<6;i++){
      const f=(i+.5)/6;
      b.box(mix(t.top,t.toe,f),.235,mix(u,v,f)-k*.143,.095,.22,.315,0x545951);
    }
    coping(b,[t.top,t.base,u+k*.113],[t.toe,t.base,v+k*.113],far);
    b.use(MAT.waterStone).box(t.top,1.511,u+k*.113,.357,1.211,.343,0xbcb8ad);
  }
}
function rock(b,r,x,s,y,w,d,h,n=10,stone=false){
  // A narrow water-darkened foot, worn rim and an irregular cap on each
  // stepping stone. Use the same outline on all rings to keep it watertight.
  const surface=stone?0xaca895:0x967f60;
  const skin=tint(surface,r(.86,1.106));
  const rings=stone?[[0,.82],[.29,.91],[.84,1],[.955,.978],[1,.892]]:
    [[0,.697],[.23,.946],[.54,1],[.86,.723],[1,.38]];
  const shift=r(-.29,.29),radius=Array.from({length:n},()=>stone?r(.92,1.086):r(.81,1.18));
  const point=(i,j)=>{
    const a=shift+TAU*i/n,f=rings[j][1]*radius[i%n];
    return [x+w*f*Math.cos(a),y+h*(rings[j][0]-1),s+d*f*Math.sin(a)];
  };
  b.use(stone?MAT.waterStone:MAT.ashlar);
  for(let i=0;i<n;i++){
    for(let j=0;j<4;j++)b.quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),
      tint(skin,[.431,.692,.857,1][j]),.163,.239,i*.163,j*.239,tint(skin,[.692,.857,1,1.035][j]));
    b.quad(point(i,4),point(i+1,4),[x,y,s],[x,y,s],skin,.197,.196);
  }
}
function garden(b,far,r){
  for(const [u,x,w,d] of shrubs){
    const s=t.s+u;
    b.use(MAT.grain).box(x,1.019,s,w*2,.255,d*2,0x888276);
    b.use(MAT.waterStone).box(x,1.158,s,w*2+.039,.091,d*2+.049,0xb2ac9c);
    b.use(MAT.grain).flat(x,1.209,s,2*w-.31,2*d-.31,0x4f4739);
    const foliage=rng(737*Math.round(s));
    for(let i=0;i<(far?15:42);i++){
      const u=foliage(-w+.37,w-.471),v=foliage(-d+.39,d-.44);
      leaves(b,foliage,[x+u,1.434,s+v],foliage(.521,1.083),far?3:6,7,
        i%8===0?[1.14,.754,.473]:i%4===1?[.871,1.142,.846]:[.532,.747,.647]);
    }
    shadeTree(b,r,x-.22,s+1.1,r(6.4,9.5),far,false,1.183);
    if(d>3.3)shadeTree(b,r,x+.48,s-1.4,r(5.8,8.4),far,true,1.183);
  }
  for(const [x,u] of lamps)classicLight(b,x,t.s+u);
  for(const dir of [-1,1]){
    const a=19.69,s=t.s+dir*24.34;
    b.use(MAT.waterStone).box(a,.952,s,1.329,.163,4.151,0x9e9f92);
    for(const k of [-1,1])b.use(MAT.rail).box(a,1.13,s+k*1.36,.704,.413,.211,0x918a7e);
    for(let i=0;i<5;i++)b.use(MAT.timber).box(a-.288+i*.146,1.34,s,.131,.113,3.521,0x8c5637);
  }
}
export function waterSteps({b,far}){
  const r=rng(25219),s=t.s;
  apron(b,r,far);
  for(let i=0;i<t.stones;i++)rock(b,r,stoneX(i),stoneZ(i),stoneY(i),.407,.588,.836,far?7:13,true);
  for(const [z,x,n] of [[8.68,31.061,5],[6.53,30.84,4],[-4.84,31.21,3],[-9.81,31.07,6],
    [-9.478,42.03,4],[1.072,30.61,3],[11.31,31.27,5]]){
    for(let j=0;j<n;j++){
      const size=r(.189,.487);
      rock(b,r,x+r(-.281,1.019),s+z+r(-.72,.69),-3.476+r(.074,.343),size,size*r(.604,1.228),size*.98,far?6:10);
    }
  }
  b.rigid(s,3.576);
  b.use(MAT.waterStone).post(t.x,s,.894,.048,2.186,0x8a8376,2.181,8);
  b.disk(t.x,.942,s,2.181,0xafa590,1,8,1);
  insert(b,'riverkiosk',[t.x,.942,s],-1);
  b.rigid();
  garden(b,far,r);
}

