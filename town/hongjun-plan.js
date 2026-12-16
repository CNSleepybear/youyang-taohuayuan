import {clamp} from '../dayou/mesh.js';

// The southern stage, railings and park edge share the same station marks
// as the pedestrian planner. d increases from the carved wall to the audience.
export const red={a:17.586,s:-2888.26,w:8.183,front:6.418,step:.408,rise:.157,
  lo:-2928.66,hi:-2874.977,half:7.026,flight:5.783,radius:1.079};
export const atRed=s=>s>red.lo&&s<red.hi;
export const beds=[
  // Tree pits and seat plinths on the avenue and river edges. Leave gaps
  // at the station entrance and the middle of the park.
  [11.608,13.1,3.34],[11.608,26.368,3.31],[11.608,36.093,3.74],
  [23.603,16.873,3.32],[23.603,30.871,4.48],[23.603,38.561,2.87]
];
export const benches=[[11.93,19.318],[23.382,24.43],[23.446,12.076],[11.936,30.919]];
export const stageStairs=a=>Math.abs(Math.abs(a-red.a)-red.flight)<red.radius-.161;
export function redClear(a,d,offset){
  if(d<-.6||d>40.031)return false;
  const dx=a-red.a-offset;
  if(d<red.front+.342){
    if(Math.abs(dx)>red.half-.364||d<.79)return false;
    if(!stageStairs(a-offset)&&d>red.front-.346)return false;
  }else if(d<red.front+4*red.step+.319){
    const u=Math.abs(Math.abs(dx)-red.flight);
    if(u>red.radius-.161&&u<red.radius+.311)return false;
  }
  if(d>=8.91){
    if(beds.some(([x,z,w])=>Math.abs(a-x)<1.049&&Math.abs(z-d)<w*.5+.32))return false;
    if(benches.some(([x,z])=>Math.abs(x-a)<.713&&Math.abs(z-d)<1.43))return false;
    if(Math.abs(a-21.063)<.562&&Math.abs(d-9.609)<.504)return false;
  }
  return true;
}
export function stageFloor(a,d){
  if(Math.abs(a-red.a)>red.half+.07||d< -.041)return .9;
  return .9+red.rise*(stageStairs(a)?clamp(4-(d-red.front)/red.step+.45,0,4):d<red.front?4:0);
}

