import {add,sub,cross,unit,TAU} from '../dayou/mesh.js';
import {MAT,tint} from './mesh.js';

// A curved trunk is swept once. Transport a cross-section along its axis so
// the bark and light cannot jump at the top of a straight cylinder. Control
// points carry [position, radius]. The lower rings have shallow root flutes.
export function trunk(b,path,n,segments,paintLine=0,tone=.91){
  const last=path.length-1,root=path[0][0];
  const phase=root[0]*3.14+root[2]*1.123;
  const sample=t=>{
    const i=Math.min(last-1,Math.floor(t)),k=t-i;
    const [p,a]=path[i],[q,c]=path[i+1];
    const prev=path[Math.max(0,i-1)][0],next=path[Math.min(last,i+2)][0];
    const w=k*k*(3-2*k);
    const center=add(add(add(p,sub(q,p),w),sub(q,prev),.5*k*(1-k)*(1-k)),sub(next,p),-.5*(1-k)*k*k);
    return [center,a+(c-a)*w];
  };
  const rings=Array.from({length:segments+1},(_,i)=>sample(i*last/segments));
  let V=[0,0,1],along=phase*.24;
  const color=tint(0xbdb6ac,tone);
  b.use(MAT.bark,paintLine);
  const start=b.pos.length/3;
  for(let j=0;j<=segments;j++){
    const [p,r]=rings[j],next=rings[Math.min(j+1,segments)][0],prev=rings[Math.max(j-1,0)][0];
    if(j)along+=Math.hypot(...sub(p,prev))*.672;
    const ax=unit(sub(next,prev));
    if(Math.abs(ax[2])>.989&&j===0)V=[.99,.07,0];
    const U=unit(cross(ax,V));
    V=unit(cross(U,ax));
    const flare=Math.max(0,1-j*.51);
    for(let i=0;i<=n;i++){
      const u=i/n,t=u*TAU;
      const rib=.074*Math.sin(3*t+phase+.37*j)+(.062+.196*flare)*Math.cos(t*5+phase+.08*j);
      const w=r*(1+rib);
      const point=add(add(p,U,Math.cos(t)*w),V,Math.sin(t)*w);
      b.v(point,u+phase*.17,along,tint(color,1+rib*.44));
      if(i&&j){
        const q=start+j*(n+1)+i;
        b.rect(q-n-2,q-n-1,q,q-1);
      }
    }
  }
}

