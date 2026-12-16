// Two planted shoulders inferred from the low view towards Bijin Bridge.
// Coordinates are estimates in the model. No shifts to the bridge, lots,
// walking strip, flood level or the separate historical reconstruction.
import {smooth,mix} from '../dayou/mesh.js';
import {bijin,leftEdge,rightEdge} from './plan.js';

// Station, extra width in the channel, derivative with respect to station.
// Endpoints and tangents meet the straight parapet on both sides.
const east=[[-150,0],[-135,4.248,.553],[-124,8.85],[-113,4.06,-.63],[-106,1.36,-.267],[-95,0]];
const west=[[-110,0],[-85,2.66,.106],[-68,4.09],[-48,3.72,-.049],[-20,0]];
const run=dir=>dir>0?east:west;
export const shore=dir=>dir>0?rightEdge:leftEdge;
export function gardenBend(s,dir=1){
  const a=run(dir),u=s-bijin;
  return u>a[0][0]&&u<a.at(-1)[0];
}
export function bankX(s,dir=1){
  const base=shore(dir),a=run(dir),u=s-bijin;
  if(u<=a[0][0]||u>=a.at(-1)[0])return base;
  let i=0;
  while(a[i+1][0]<u)i++;
  const [l,y,m=0]=a[i],[h,w,n=0]=a[i+1],t=(u-l)/(h-l);
  const width=mix(y,w,t*t*(3-2*t))+(h-l)*t*(1-t)*((1-t)*m-t*n);
  return base-dir*width;
}
// The service pipe climbs to the ledge, then returns to the normal level
// well clear of the deck. The brackets follow the same three-dimensional
// chords as the tubes. The masonry coping keeps its original height.
export function serviceLine(s,dir){
  const u=s-bijin;
  const t=smooth(-150,-132,u)*(1-smooth(-52,-19,u));
  return [-.022+(dir>0?.614:.524)*t,.26+.047*t];
}
export function bankSections(lo,hi,dir,emit){
  const parts=Math.ceil((hi-lo)/1.34);
  for(let i=0;i<parts;i++){
    const s=mix(lo,hi,i/parts),e=mix(lo,hi,(i+1)/parts);
    emit(s,e,bankX(s,dir),bankX(e,dir));
  }
}
