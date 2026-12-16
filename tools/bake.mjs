// Deterministic, offline light transport through the actual scene meshes.
// Units in metres. Channel 0 is local sky visibility, channel 1 is incoming
// low-angle daylight. Run again after moving architecture or the cave walls.
import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
import {Yard} from '../dayou/mesh.js';
import {buildCave,banks} from '../dayou/terrain.js';
import {structures} from '../dayou/buildings.js';
import {plant} from '../dayou/garden.js';
import {floor,track,bank,bridge,pathX} from '../dayou/route.js';

const W=192,H=88,D=1024,A=W*H,N=A*D;
const grid=new Uint8Array(N),labels=new Map();
const id=key=>{if(!labels.has(key))labels.set(key,labels.size+1);return labels.get(key)};
let tris=0;
function add(o) {
  const kind=o.userData.kind;
  if(kind==='reed'||kind==='leaves')return;
  const g=o.geometry,arr=g.attributes.position.array,index=g.index.array;
  const mark=id(kind);
  function voxel(i,j,k){
    if(i>=0 && j>=0 && k>=0 && i<W && j<H && k<D)grid[i+W*j+A*k]=mark;
  }
  // Subdivide along each triangle's two edges slightly finer than the grid.
  for(let j=0;j<index.length;j+=3){
    const a=index[j]*3,b=index[j+1]*3,c=index[j+2]*3;
    const x=arr[a]*4+96,y=arr[a+1]*4+4,z=-arr[a+2]*4+172;
    const ax=4*(arr[b]-arr[a]),ay=4*(arr[b+1]-arr[a+1]),az=-4*(arr[b+2]-arr[a+2]);
    const bx=4*(arr[c]-arr[a]),by=4*(arr[c+1]-arr[a+1]),bz=-4*(arr[c+2]-arr[a+2]);
    if((x<0&&x+ax<0&&x+bx<0)||(x>W&&x+ax>W&&x+bx>W)||(y>H&&y+ay>H&&y+by>H))continue;
    const n=1+Math.ceil(Math.max(Math.abs(ax),Math.abs(ay),Math.abs(az),Math.abs(bx),Math.abs(by),Math.abs(bz))*1.33);
    tris++;
    for(let r=0;r<=n;r++)for(let t=0;t<=n-r;t++) {
      voxel(Math.floor(x+(ax*r+bx*t)/n),Math.floor(y+(ay*r+by*t)/n),Math.floor(z+(az*r+bz*t)/n));
    }
  }
}
const yard=new Yard({add},new Proxy({},{get:()=>({})}));
const ledges=buildCave(yard,fs.readFileSync('dayou/maps/relief.bin'));
banks(yard);structures(yard);plant(yard,ledges);
console.log('Triangle samples',tris);
const names=Array.from(labels.keys());
function audit(){
  const hits=new Map();
  for(let k=8;k<D;k++){
    const s=(k+.5)/4-43,p=track(s),base=floor(s),x=Math.floor(p.x*4+96);
    for(let i=-1;i<=1;i++)for(let y=Math.ceil((base+.26)*4)/4;y<base+1.97;y+=.25){
      const j=Math.floor(y*4+4);
      const block=grid[x+i+j*W+k*A];
      if(block) {
        if(process.argv.includes("--report"))console.log(s,x/4-24,i,y,names[block-1]);
        const name=names[block-1];
        const group=name+' near '+Math.round(s/2)*2;
        hits.set(group,(hits.get(group)||0)+1);
      }
    }
  }
  console.log('Cells on walking route',Object.fromEntries(hits));
  return hits.size;
}
const failed=audit();
if(process.argv.includes('--audit'))process.exit(failed?1:0);
const ray=new Float32Array(N),result=new Float32Array(N),light=new Uint8Array(N*2);
let weight=0;
// Each sweep traces a parallel family of rays, with a linear recurrence
// for free space. Re-use the previous voxel instead of marching from scratch.
function sweep(dx,dy,dz,w,falloff) {
  const offset=dx+dy*W+dz*A,step=offset>0?1:-1;
  let n=step===1?0:N-1;
  const stepX=dx>0?0:W-1,stepY=dy>0?0:H-1,stepZ=dz>0?0:D-1;
  for(let z=0;z<D;z++){
    const k=step===1?z:D-z-1;
    for(let y=0;y<H;y++){
      const j=step===1?y:H-y-1,clear=(dz&&k===stepZ)||(dy&&j===stepY);
      for(let x=0;x<W;x++,n+=step) {
        const i=step===1?x:W-x-1;
        const prev=clear||(dx&&i===stepX)?1:ray[n-offset];
        const v=prev*falloff+1-falloff;
        result[n]+=v*w;ray[n]=grid[n]?0:v;
      }
    }
  }
  weight+=w;
}
function store(channel) {
  for(let i=0;i<N;i++)light[i*2+channel]=Math.round(31*result[i]/weight)*8;
  result.fill(0);weight=0;
}
for(let z=-1;z<=1;z++)for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){
  if(x||y||z)sweep(x,y,z,y>0?.55:y<0?1.33:1,Math.exp(-.212*Math.hypot(x,y,z)));
}
store(0);
console.log('Near field integrated');
// Shallow portal rays with different slopes. The step pattern is a discrete
// shear of the volume, so rays can cross a full gallery without blurring.
function portal(dx,dy,step) {
  const falloff=.995;
  for(let z=0;z<D;z++){
    const k=step>0?z:D-1-z;
    const ix=Math.floor(z*dx+.5)-Math.floor((z-1)*dx+.5);
    const iy=Math.floor(z*dy+.5)-Math.floor((z-1)*dy+.5);
    const offset=step*A-iy*W-ix;
    for(let j=0;j<H;j++)for(let i=0,n=j*W+k*A;i<W;i++,n++){
      const prev=z===0||i+ix<0||i+ix>=W||j+iy>=H?1:ray[n-offset];
      const v=prev*falloff;
      result[n]+=v;ray[n]=grid[n]?0:v;
    }
  }
  weight++;
}
for(const sign of [-1,1])for(const dy of [.045,.12,.22,.37,.59])for(const dx of [-.29,-.11,.03,.18,.34])portal(dx,dy,sign);
store(1);
console.log('Portal visibility integrated');
const file='dayou/maps/bounce.bin.gz';
fs.writeFileSync(file,gzipSync(light,{level:6}));
console.log('Saved',file,fs.statSync(file).size);
