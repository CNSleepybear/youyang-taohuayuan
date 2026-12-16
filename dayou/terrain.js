import {Batch, clamp, mix, smooth, noise, rng, TAU, PI, tone, add, scale} from './mesh.js';
import {axis, width, bank, wall, ceiling, apex, floor, bridge} from './route.js';

const {sin,cos,pow,max,min,abs}=Math;
const signed=(x,e)=>Math.sign(x)*pow(abs(x),e);
let heights;
function height(x,y) {
  x*=512;y*=-512;
  const i=Math.floor(x),j=Math.floor(y);
  const k=(j&511)<<9,k2=((j+1)&511)<<9;
  const a=i&511,b=(i+1)&511;
  return mix(mix(heights[k+a],heights[k+b],x-i),mix(heights[k2+a],heights[k2+b],x-i),y-j)/255-.52;
}
function section(s){
  return [wall(s,-1),wall(s,1),ceiling(s),apex(s)];
}
// The vault is lofted between asymmetric cross sections, then undercut by
// tilted strata, ridged erosion, mineral drips and a sampled displacement map.
function vault(u,s,profile=section(s)) {
  const [l,r,h,m]=profile, left=u<.5, a=u*PI;
  const c=cos(a),d=sin(a),side=left?-1:1;
  const t=pow(abs(c),.78);
  const z=s+.84*noise(u*15,s*.26)+.19*noise(u*54,s*.83);
  const y=-2+(h+2)*pow(max(0,d),.87);
  const w=s+y*.39;
  const k=u*58+1.4*noise(s*.22,u*8);
  const ribs=abs(noise(k*.5,w*.15)+.27*noise(k*1.6,w*.31));
  const bed=noise(k*.19,w*.15)*1.26+noise(k*.08,w*.073)*1.85;
  const groove=smooth(.5,.95,abs(noise(k*.66+s*.21,w*.18)));
  let relief=bed+ribs*1.18-.6+noise(k*.84,w*.72)*.39+noise(k*2,w*2)*.13;
  relief+=height(k/8.5,w/9)*1.52-.56*groove;
  let x=mix(m,left?l:r,t)-side*(relief*d*.47+relief*t*.88);
  const bound=bank(s,side)+side*(left?3.98:4.12);
  if (y<5.4) x=mix(side<0?min(x,bound):max(x,bound),x,smooth(2.9,5.4,y));
  const v=y-relief*(1-t)*(1.46-.95*smooth(155,180,s));
  const lamp=smooth(-.82,.47,relief)*.52+.46;
  return [[x,v,z],tone(lamp,[1,.974,.93])];
}
export function boulder(b,rng,p,rad,n=8,m=5,col=[1,1,1],flat=.64){
  const [rx,ry,rz]=rad, rot=rng(-.58,.58),a=cos(rot),c=sin(rot),j=rng(-.31,.31),q=rng(-.22,.22);
  const phase=rng(0,TAU);
  const side=Array.from({length:n},()=>rng(.83,1.14));
  b.grid(n,m,(u,v,i,l)=>{
    const ang=u*TAU+phase+sin(v*4)*.13;
    const dr=(l===0||l===m)?0:side[i%n]*signed(sin(v*PI),flat)*rng(.89,1.09);
    const dx=rx*dr*signed(cos(ang),flat),dz=rz*dr*signed(sin(ang),flat);
    const dy=-ry*signed(cos(v*PI),flat)+(dx*j+q*dz)*min(1,ry/max(rx,rz)*1.3);
    const pos=[p[0]+a*dx-c*dz+dy*.09,p[1]+dy,p[2]+c*dx+a*dz];
    b.v(pos,u*rx*3,v*ry,tone((.44+.56*smooth(.04,.7,v))*(.88+.17*dr),col));
  });
}

export function buildCave(yard,displacement) {
  heights=displacement;
  const rand=rng(4041),grove=rng(21899),ledges=[];
  for(let start=0;start<180;start+=15) {
    const b=yard.get('cliff',start),r=yard.get('cliff',start+.1);
    const steps=90,profiles=Array.from({length:steps+1},(_,j)=>section(start+j*15/steps));
    b.grid(344,steps,(u,v,i,j)=>{
      const s=start+v*15,[p,c]=vault(u,s,profiles[j]);
      b.v(p,u*6,v,c);
    });
    // Buttresses, bands of fracture debris and pendant flowstone.
    for(let n=0;n<122;n++){
      const u=rand(.046,.954),s=start+rand(0,15);
      const [[x,y,t],c]=vault(u,s);
      const left=u<.5;
      const size=(n<21?rand(.48,2.45):rand(.10,.92))*(1-.76*smooth(148,174,s));
      if(y<4.7 && abs(x-axis(t))-size<width(t)+4.7) continue;
      boulder(r,rand,[x,y,t],[size*.8,size*rand(.68,1.9),size*1.48],10,6,tone(rand(.66,1),c),rand(.46,.94));
      if(n%9===0&&y>6&&s<160){
        for(let j=0;j<rand(4,19);j++){
          const rad=rand(.06,.33),length=rand(.6,2.8);
          const off=rand(-1.3,1.3);
          const p=[x+off,y+.2,t+rand(-.51,.51)];
          r.pole(p,add(p,[.13,-length,.07]),rad,.025,tone(rand(.55,1.25),c),7);
        }
      }
    }
    if(start%30===15)yard.flush();
  }
  // Fuse the opening to a vertical cliff face. Both rings share the exact lip.
  for (const front of [true,false]){
    const s=front?0:180,d=front?-1:1;
    const b=yard.get('cliff',s);
    const edge=Array.from({length:345},(_,i)=>vault(i/344,s)[0]);
    b.grid(344,145,(u,v,i,j)=>{
      const origin=edge[i],a=u*PI,f=v*v*62+v*12;
      // Retain the sheer rock around the lip and the inscription. Above it
      // limestone shelves step back, with a longer spur along the west bank.
      const rise=max(0,f-16),hill=rise*smooth(0,14,rise);
      const x=origin[0]-cos(a)*(f+hill*.47);
      const fold=noise(x*.037,s*.073+f*.023);
      const crest=-.418+.256*cos(a)+.154*fold+.088*noise(x*.089,f*.032);
      const y=origin[1]+sin(a)*(f*.83+crest*hill);
      const n=noise(x*.085,y*.14)+.36*noise(x*.41,y*.55)+.12*noise(x*1.47,y*1.5);
      const retreat=hill*(1.16+.31*fold+.24*sin(a*4.6))*smooth(4,33,y);
      const z=origin[2]+d*(Math.sqrt(f)*1.42+(n*2.8+height(x/10,y/9)*1.1)*smooth(0,3,f)-.001*f*f-retreat);
      const trees=smooth(14,37,f+8*fold+8*n);
      b.v([x,y,z],x/9,y/9,tone(.74+.21*n,[1-.69*trees,1-.23*trees,1-.72*trees]));
      // Use actual vertices for planting, including along the crest. The
      // front and rear groves have their own seed independent of the pond.
      if(y>12 && f>16 && (j===145||grove()<.016+.068*trees+.128*smooth(21,13,f))){
        ledges.push({x,y,s:z,trees,crest:j===145});
      }
      // Patchy trailing vegetation on exposed seams. Leave a bare band
      // around the carved characters using their projection in lighting.js.
      if(f>2 && f<24 && y>9 && grove()<.118){
        const k=38/(41.2+z);
        if(front && abs((x+2.76)*k-18.51)<7 && abs((y-2.55)*k-20.2)<5)return;
        const crack=noise(.178*x+.036*y,.32*y+.18*n);
        if(crack+.34*n+.043*(f-15)>.22)ledges.push({x,y,s:z,vine:d});
      }
    });
    for(const side of [-1,1]) {
      for(let i=0;i<120;i++){
        const t=s+d*rand(0,31);
        const size=rand(1,5.4),x=wall(t,side)+side*(rand(2,9)+size*.54);
        boulder(b,rand,[x,rand(-1,4)+(i%4===0?7:0),t],[1.6*size,size*rand(1,3),size],10,6,tone(rand(.52,.97)));
      }
    }
    // Preserve pedestrian clearance where the wide mouth meets the pond.
    for(let i=0;i<b.pos.length;i+=3){
      const px=b.pos[i],py=b.pos[i+1],d=-b.pos[i+2];
      const side=px<axis(d)?-1:1;
      const limit=bank(d,side)+side*(4.65-3.1*smooth(3,9,py));
      if(py<9&&(px-limit)*side<0)b.pos[i]=mix(limit,px,smooth(3,9,py));
    }
  }
  yard.flush();
  return ledges;
}

export function banks(yard) {
  const rand=rng(971);
  for(let start=-90;start<300;start+=15){
    for(const side of [-1,1]){
      const b=yard.get('soil',start),stone=yard.get('stone',start),paving=yard.get('paving',start);
      b.grid(34,82,(u,v)=>{
        const s=start+v*15,k=bank(s,side),offset=u*u*65;
        const x=k+side*offset;
        const rim=bridge(s,side)?4.3:.48;
        const level=smooth(rim-.86,rim+.28,offset);
        const hills=smooth(6,33,offset)*(7+6*noise(.1*x,.08*s))*(1-smooth(-4,5,s)+smooth(175,190,s));
        const y=floor(s)-.16-1.9*(1-level)+hills+.09*noise(x,s)+.5*smooth(4,9,offset)*noise(x*.36,s*.33);
        b.v([x,y,s],x/3,s/3,tone(.44+.29*level));
      });
      for(let j=0;j<60;j++){
        const s=start+j*.25,x=bank(s,side),wood=bridge(s+.125,side),h=floor(s);
        if (j%2===0&&!wood && (s< -45.5||s>=-39)&&s<271) {
          const to=s+.5,x2=bank(to,side),y2=floor(to);
          const far=side*(side===-1?4.54:4.16),edge=.11*side;
          const pad=s>=120&&s<128&&side===-1;
          const step=(s>=-18&&s< -14.5)||(s>=-11&&s< -7.5);
          const surface=pad?yard.get('plank',s):paving;
          if(step){
            const block=yard.get('limestone',s);
            block.quad([x+edge,h,s],[x+far,h,s],[x+far,y2,s],[x+edge,y2,s],tone(.69),1.87,.06,0,s/2.9);
            block.beam([x+edge,y2-.014,s],[x+far,y2-.014,s],.055,.062,tone(.92),[0,1,0],.009);
          }
          surface.quad([x+edge,step?y2:h,s],[x+far,step?y2:h,s],[x2+far,y2,to],[x2+edge,y2,to],tone(.92),abs(far)/2.9,.5/2.9,0,s/2.9);
          const face=yard.get('wall',start);
          face.quad([x+edge,-.55,s],[x2+edge,-.55,to],[x2+edge,y2,to],[x+edge,step?y2:h,s],tone(.58),.5/2.9,.59,s/2.9);
        }
        if(wood)continue;
        const size=rand(.15,.315);
        if(j%2===0 || size<.25) {
          boulder(stone,rand,[x+rand(-.13,.13),h-.116,s],[size,rand(.12,.29),rand(.2,.37)],8,4,tone(rand(.34,.94)));
          boulder(stone,rand,[x-side*rand(0,.1),.34,s],[size*1.22,.51,.32],8,4,tone(rand(.32,.69)));
        }
        if(j%3===0 && !(side<0&&((s>9&&s<17)||(s>118&&s<128)))){
          const d=rand(.35,1.38);
          boulder(stone,rand,[x+side*(5.2+rand(.24,2)),h-.19,s],[d,d*rand(.65,1.72),d*1.43],9,5,tone(rand(.23,.72)));
        }
      }
    }
    if(start%30===0)yard.flush();
  }
  for(const [x,s,rx,rz] of [[6.4,237,7.4,5.35],[-10,255,4,5.8],[21,228,3.2,5]]) {
    const b=yard.get('stone',s);
    boulder(b,rand,[x,-.31,s],[rx,.86,rz],36,8,tone(.8),.55);
    for(let i=0;i<84;i++){
      let a=TAU*i/84;
      boulder(b,rand,[x+cos(a)*rx,.06,s+sin(a)*rz],[rand(.4,1.21),rand(.42,.89),rand(.42,.92)],8,5,tone(rand(.47,.91)));
    }
  }
  yard.flush();
}
