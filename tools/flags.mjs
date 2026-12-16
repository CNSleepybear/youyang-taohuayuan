// Bake a repeating crosswind response in material coordinates. Integrate
// Verlet at 240Hz, then solve stretch, shear and bending constraints. All
// dimensions in metres. No repeating animation is solved during a walk.
import {writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {cols,rows,count,frames,width,height,warp,weft} from '../town/pennants.js';

const A=new Float64Array(3*count),B=new Float64Array(A.length);
const inverse=new Float64Array(count);
const links=[];
const index=(x,y)=>y*(cols+1)+x;
const step=width/cols,dt=1/240;
for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){
  const i=index(x,y);
  inverse[i]=x===0?0:1;
  A.set([x*step,-y*step,.026*Math.sin(x*1.912)*x/cols],i*3);
  for(const [u,v,k] of [[1,0,.98],[0,1,.968],[1,1,.69],[1,-1,.693],[2,0,.33],[0,2,.351]]){
    if(x<u||y<v||y-v>rows)continue;
    const j=index(x-u,y-v);
    if(x)links.push([3*i,3*j,step*Math.hypot(u,v),k*.5]);
  }
}
B.set(A);
const edge=Float64Array.from(links.flat().map(Number));
for(let j=0;j<edge.length;j+=4){
  const i=edge[j],v=edge[j+1];
  edge[j+3]*=2/(inverse[i/3]+inverse[v/3]);
}
function tick(t){
  const phase=t*2*Math.PI;
  const gust=1+.29*Math.sin(phase)+.17*Math.cos(2*phase+.41)+.074*Math.sin(5*phase+.31);
  const bias=2.24*Math.cos(2*phase+.4)+1.181*Math.cos(3*phase);
  for(let j=0;j<count;j++){
    if(!inverse[j])continue;
    const i=j*3,u=(j%(cols+1))/cols,v=Math.floor(j/(cols+1))/rows;
    const v1=5*phase-12.1*u+.36*Math.sin(2.35*v+phase);
    const wave=Math.cos(v1)+.32*Math.cos(8*phase-19.*u+4.113*v);
    const w=Math.sin(v1+.63*v)+.41*Math.sin(8*phase-17.151*u+3.41*v);
    const x=A[i],y=A[i+1],z=A[i+2];
    const drag=gust*(.87+.13*Math.cos(v*4.23+phase));
    A[i]=x+.987*(x-B[i])+dt*dt*(21.9*drag+wave*4.1);
    A[i+1]=y+.989*(y-B[i+1])+dt*dt*(-9.81+3.115*w+.74*bias);
    A[i+2]=z+.99*(z-B[i+2])+dt*dt*(bias+(7.262+u*6.31)*wave*drag);
    B[i]=x;B[i+1]=y;B[i+2]=z;
  }
  for(let it=0;it<45;it++){
    const rev=it%2;
    for(let k=0;k<edge.length;k+=4){
      const j=rev?edge.length-4-k:k;
      const i=edge[j],l=edge[j+1],d=edge[j+2],s=edge[j+3];
      const dx=A[i]-A[l],dy=A[i+1]-A[l+1],dz=A[i+2]-A[l+2];
      const len=Math.sqrt(dx*dx+dy*dy+dz*dz);
      const w=s*(1-d/Math.max(.001,len));
      const a=inverse[i/3]*w,b=inverse[l/3]*w;
      A[i]-=dx*a;A[i+1]-=dy*a;A[i+2]-=dz*a;
      A[l]+=dx*b;A[l+1]+=dy*b;A[l+2]+=dz*b;
    }
  }
}

const series=[],snap=10,overlap=20;
for(let j=-frames*snap;j<(frames+overlap)*snap;j++){
  tick(j/(snap*frames));
  if(j>=0&&j%snap===0)series.push(A.slice());
}
// Join two settled cycles. Blend in configuration space before storing
// displacements. Quantising to tenths of a millimetre keeps the hem steady.
const clip=new Int16Array(frames*count*3);
let min=5,max=-5,stretch=0,minX=9,maxZ=0,sag=0;
for(let t=0;t<frames;t++){
  const frame=series[t],mix=t>=overlap?0:.5+.5*Math.cos(t*Math.PI/overlap);
  for(let i=0;i<frame.length;i++)if(mix)frame[i]+=mix*(series[frames+t][i]-frame[i]);
  for(let i=0;i<count;i++){
    const u=(i%(cols+1))/cols,v=Math.floor(i/(cols+1))/rows,j=3*i;
    const a=frame[j]-u*width,b=frame[j+1]+v*height,c=frame[j+2];
    const xyz=[a*warp[0]+c*weft[0],b,a*warp[2]+c*weft[2]];
    if(!u&&Math.hypot(...xyz)>1e-5)throw Error('slipping from mast');
    if(u===1){minX=Math.min(minX,frame[j]);maxZ=Math.max(maxZ,Math.abs(c));sag=Math.max(sag,-b)}
    for(let k=0;k<3;k++){
      min=Math.min(min,xyz[k]);max=Math.max(max,xyz[k]);
      clip[t*count*3+j+k]=Math.round(1e4*xyz[k]);
    }
    for(const d of [u?3:0,v?3*(cols+1):0]){
      if(d)stretch=Math.max(stretch,Math.hypot(frame[j]-frame[j-d],frame[j+1]-frame[j-d+1],frame[j+2]-frame[j-d+2])/step-1);
    }
  }
}
if(max>3.27||min< -3.27||minX<.33*width||stretch>.05)throw Error(JSON.stringify({min,max,minX,stretch}));
const compressed=gzipSync(Buffer.from(clip.buffer),{level:9});
writeFileSync(new URL('../town/flags.bin.gz',import.meta.url),compressed);
console.log({min,max,minX,maxZ,sag,stretch,bytes:compressed.length});
