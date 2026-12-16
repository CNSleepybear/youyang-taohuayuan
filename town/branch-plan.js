import {smooth} from '../dayou/mesh.js';

// The course and order of the five spurs follow the public traffic plan
// and OSM. Only the approaches are modelled, not the distant neighbourhoods.
// The street taper is the same for the geometry, step height and navigation.
export const branches=[
  // Local id, road, centre, half lot, asphalt half width, sidewalk,
  // open length, bend slope, grade. Widths and heights are estimates.
  ['hong',84,-1041.609,5.761,2.78,1.823,38,-.228,.047],
  ['dong',84,-912.087,14.393,5.618,3.03,72,-.407,.066],
  ['bell',0,-744.571,6.429,2.473,2.141,37,-.128,.089],
  ['fish',0,-577.429,6.429,3.372,1.981,47,-.161,.054],
  ['mail',0,-307.559,8.324,4.061,2.426,49,.214,.081]
].map(([id,road,s,w,lane,walk,end,slope,grade])=>({id,road,s,w,lane,walk,end,slope,grade,side:road?1:-1}));
export const fork=branches[1];
export const onAvenue=(road,s)=>branches.find(t=>t.road===road&&Math.abs(t.s-s)<t.lane);
export const sideD=(t,a)=>(a-t.road)*t.side;
export const sideA=(t,d)=>t.road+t.side*d;
export function sideS(t,d){
  const u=Math.max(0,d-14),main=t.id==='dong';
  // Smooth the grade into the flat bridgehead and turn around the foot of
  // the slope after the last accessible point, so no street ends in the sky.
  const k=main?.386:.139,arc=Math.max(0,d-t.end+24);
  const ease=arc<18?arc*arc/36:arc-9;
  const turn=Math.max(0,d-t.end-2);
  return t.s+t.slope*(u-10*(1-Math.exp(-u/10)))+
    Math.sign(t.slope)*(.0167*turn*turn-k*ease);
}
export function sideY(t,d){
  const u=Math.max(0,d-16.71);
  return .77+t.grade*(u-4.32*(1-Math.exp(-u/4.32)));
}
export function returnWidth(t,d){
  return t.lane+t.walk+Math.max(0,t.w-t.lane-t.walk)*(1-smooth(19.7,31.14,d));
}
export const onBranch=(t,a,s)=>{
  const d=sideD(t,a);
  return d>=6.305&&d<t.end&&Math.abs(s-sideS(t,d))<returnWidth(t,d)-.548;
};
export const branchAt=(a,s)=>branches.find(t=>onBranch(t,a,s));
export function sideFloor(t,a,s){
  const d=sideD(t,a);
  const curb=smooth(t.lane-.124,t.lane+.187,Math.abs(s-sideS(t,d)));
  return sideY(t,d)+.13*curb*smooth(6.1,6.44,d);
}
// These objects also occupy space on the sidewalk. Drives stay open.
export const corners=[
  [11.63,-8.227,.46],[11.601,8.835,.708],
  [15.27,-8.706,.751],[19.022,8.641,.737],
  [18.661,-10.725,.71]
];
export const cornerClear=(t,d,u)=>t.id!=='dong'||!corners.some(([x,z,r])=>Math.hypot(x-d,z-u)<r);

