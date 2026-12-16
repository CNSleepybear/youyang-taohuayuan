import {comfort} from './trading-plan.js';
// Survey metres. The hotels face along and across the valley respectively.
// Coordinates are relative to the parcel chord, including all parked cars.
export const hostel={s:-2836,w:14.862};
export const inn={s:-2774.3147,w:19.976,x:15.62,z:-3.32,floor:.932};
export const carParks=[
  // parcel, x, north offset, fleet, yaw
  [hostel,-15.65,2.885,3,3.089],[hostel,-18.44,2.84,1,3.196],
  [hostel,-21.267,2.72,2,3.144],[hostel,-24.13,2.891,3,3.077],
  [hostel,-38.131,1.219,2,-1.563],[hostel,-38.081,-1.942,5,-1.52],
  [comfort,-41.228,14.855,1,1.574],[comfort,-41.877,17.663,3,-1.594],
  [inn,21.086,-14.76,3,3.172],[inn,23.511,-14.622,4,.02]
];
export const arches=[
  [12.163,-15.841,1],[12.163,-13.476,1],[12.163,-11.111,1],[12.163,-8.746,1],
  [13.557,-17.853,0],[15.986,-17.853,0],[18.415,-17.853,0]
];
const mopeds=[[23.136,-4.482],[24.428,-4.512],[25.722,-4.441],[33.627,4.694],[35.097,4.587]];
export {mopeds};
function space(t,x,u){
  for(const [p,b,z,k,phi] of carParks){
    if(p!==t)continue;
    const cos=Math.cos(phi),sin=Math.sin(phi);
    const dx=x-b,dz=u-z;
    if(Math.abs(dx*cos-dz*sin)<1.394&&Math.abs(dx*sin+dz*cos)<(k===2||k===4?2.927:2.677))return false;
  }
  return true;
}
export function hostelWalk(d,u){
  if(d>40.864||Math.abs(u)>4.976)return false;
  if(Math.abs(u)>4.37&&d<13.06)return false;
  if(d>36.14&&Math.abs(u)>3.615)return false;
  if(d>27.13&&d<32.53&&u>4.283)return false;
  if(u< -4.339&&(d>29.44||Math.abs(d-15.81)<1.564))return false;
  if(mopeds.some(([v,k])=>Math.abs(d-v)<.722&&Math.abs(u-k)<1.286))return false;
  return space(hostel,-d,u);
}
export function innWalk(x,u){
  const a=x-inn.x,d=u-inn.z;
  if(d> -1.279){
    if(d< -.338)return Math.abs(a)<1.603;
    if(d<.46)return Math.abs(a)<.633;
    // Between the doors, cylindrical piers, sofa and the desk.
    if(d>6.491||Math.abs(a)>3.238||d<1.904&&a< -1.051)return false;
    if(a< -2.364&&d>2.747&&d<5.947)return false;
    for(const y of [2.19,4.936])if(Math.hypot(Math.abs(a)-2.163,d-y)<.797)return false;
    return true;
  }
  if(u< -18.872||x>=24.958)return false;
  if(u> -10.448&&x>19.454)return false;
  if(x<11.813&&u> -14.942&&u< -6.258)return false;
  if(arches.some(([p,q,k])=>Math.abs(x-p)<(k?.353:.736)&&Math.abs(u-q)<(k?.736:.353)))return false;
  return space(inn,x,u);
}

