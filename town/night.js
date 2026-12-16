import {gate,archways,bijin,river} from './plan.js';
import {parapets,pavilions,gateBoard,hanging} from './gate-plan.js';
import {bridgePillars,bridgeSide} from './bijin-plan.js';
import {MAT,line} from './mesh.js';

// The fittings and their light sources share their mounting coordinates.
// Only the small silhouette is kept in the WebGL scene. The baker sees
// the position and beam in the same world basis as the occluder mesh.
export function source(b,p,power,rgb,range,dir=[0,0,0],cone=0,radius=.29){
  const {x,s,slope}=b.anchor;
  const a=p[0]+x+(p[2]-s)*slope;
  (b.sources??=[]).push([a,p[1],-p[2],...rgb.map(t=>t*power),range,
    dir[0]+dir[2]*slope,dir[1],-dir[2],cone,radius]);
}
const honey=[1,.438,.112],lantern=[1,.186,.034],shade=[1,.62,.274];
function cornice(b,at,width,depth,y,rise,power){
  const fine=power<2.4;
  const run=(p,q)=>line(b.use(MAT.filament,power),p,q,fine?.018:.021,0xffb34b,5);
  for(const sign of [1,-1])for(const gable of [0,1]){
    const n=gable?12:20;
    const pt=u=>at((gable?sign:u)*(width+.028),(gable?u:sign)*(depth+.032),y+rise*Math.abs(u)**4.3-.093);
    for(let j=0;j<n;j++)run(pt(2*j/n-1),pt(2*(j+1)/n-1));
  }
}
export function gateLights(b){
  const {a,s,top,z}=gate;
  const at=(x,d,y)=>[a+x,y,s+d];
  for(const t of pavilions){
    const side=t.id==='flank';
    const p=(x,d,y)=>at(x+t.x,d+t.d,y);
    for(const e of t.roofs){
      cornice(b,p,e.w*e.width,e.d*e.depth,top+e.y*t.height,e.rise*t.height,side?2.53:3.612);
    }
    for(const k of [-1,1]){
      for(const u of (side?[-1.38,1.38]:[-3.793,-1.891,0,1.891,3.793])){
        // Uplights fastened to the parapet-facing edges of the platform.
        const v=k*(side?2.37:3.368)*t.depth,x=u*t.width;
        b.use(MAT.metal).box(...p(x,v,top+.067),.522,.142,.232,0x383636);
        b.use(MAT.filament,4.261).box(...p(x,v,top+.151),.44,.038,.151,0xffc166);
        source(b,p(x,v,top+.298),8.72,honey,5.31,[0,1,-.438*k],1.311,.239);
        source(b,p(x,v,top+2.461*t.height),1.573,shade,2.844,[0,.37,-.967*k],.487);
      }
      const num=side?2:6;
      for(let i=0;i<num;i++){
        const x=(i-(num-1)/2)*(side?1.476:1.263)*t.width;
        const h=top+(side?3.256:3.951)*t.height;
        source(b,p(x,k*(side?1.779:3.127)*t.depth,h),side?1.752:3.864,honey,3.412,[0,.631,-.681*k],.554);
      }
    }
  }
  for(const {x,d,y,r} of hanging)source(b,at(x,d,y+r*1.21),.852,lantern,2.037);
  for(const k of [-1,1]){
    for(const row of parapets)for(let j=0;j<row.bays;j++){
      const x=row.start+(j+.5)*row.w,y=row.base,v=k*(row.z+.261),w=row.w*.556;
      b.use(MAT.metal).box(...at(x,v-.036*k,y-.032),w,.093,.152,0x493c31);
      b.use(MAT.filament,3.214).box(...at(x,v+.046*k,y+.019),w-.114,.034,.066,0xffc25d);
      source(b,at(x,v+.32*k,y+.085),1.563*w/1.462,shade,2.154,[0,.729,-.742*k],.926,.168);
    }
    for(const [x,r,h] of archways){
      // Warm reflected light in the soffit. Two pools along each vault
      // leave the deepest part of the masonry cooler than the openings.
      const u=at(x,k*(z-1.104),h+r-.507);
      source(b,u,x?9.32:21.64,shade,x?6.173:8.311,[0,-.964,.218*k],.23,.526);
      for(const side of [-1,1]){
        source(b,at(x+side*(r-.323),k*(z-.281),h-.383),x?2.417:4.146,honey,4.786,[0,-.861,-.511*k],.341,.323);
      }
    }
    source(b,at(0,k*(z+.952),gateBoard.height+.126),2.912,honey,3.841,[0,.067,-k],.859,.636);
  }
  for(const side of [-1,1]){
    source(b,at(side*3.43,-z-2.093,1.14),2.425,shade,3.191,[0,.752,.734],1.832,.272);
  }
}
export function bridgeLights(b){
  const at=(x,d,h)=>[river+x,h,bijin+d];
  cornice(b,at,10.976,6.48,14.38,.291,1.68);
  for(const k of [-1,1]){
    for(let i=-2;i<=2;i++){
      source(b,at(i*4.437,k*2.759,6.042),6.728,[1,.812,.583],7.692,[0,-1,0],.867,.483);
    }
    for(const [w,d,y] of [[11.382,6.564,6.98],[9.836,5.533,10.868]]){
      for(const side of [0,1]){
        const a=side?d:w,r=side?w:d;
        const p=(x,v,z)=>side?at(k*(r+v),x,z):at(x,k*(r+v),z);
        const n=side?4:7;
        for(let j=0;j<n;j++){
          const x=(a-.57)*((j+.5)*2/n-1);
          b.use(MAT.metal).box(...p(x,-.474,y+.163),side?.139:.679,.162,side?.679:.139,0x524231);
          b.use(MAT.filament,1.723).box(...p(x,-.474,y+.256),side?.095:.526,.027,side?.526:.095,0xffbd61);
          source(b,p(x,-.486,y+.45),3.392,honey,3.552,side?[-.689*k,.72,0]:[0,.72,-.689*k],.721);
        }
        line(b.use(MAT.filament,1.343),p(-a,.123,y-.121),p(a,.123,y-.121),.019,0xffbf63,6);
      }
    }
    for(const x of bridgePillars){
      source(b,at(x,k*(bridgeSide+.403),1.385),1.721,shade,4.618,[0,1,-.314*k],1.739);
    }
    source(b,at(0,k*7.069,5.787),1.315,honey,2.886,[0,0,-k],1.304);
  }
}

