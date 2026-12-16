// An index of the modelled river-facing row, not cadastral lots. The
// distances start on the centreline of the bridge and increase northward.
import {bijin,worldX,pavement} from './plan.js';
export const cuts=[7.35,17.35,25.3,37.61,47.03,56.45,62.67,70.89,79.4,91.4,100.38,108.63,116.71,126.35];
export const inventory=[
  // storeys, window style, projection over water, roof orientation
  [2,3,.63,1],[3,2,-.39,0],[3,3,.28,0],[4,0,-.23,1],[3,1,.442,1],
  [3,3,.931,1],[4,2,-.561,0],[4,0,.267,0],[5,1,-.351,0],[3,3,.497,1],
  [3,0,-.057,1],[4,1,.189,0],[3,2,-.157,0]];
export const rowLots=inventory.map(([stories,style,reach,across],i)=>{
  const lo=cuts[i],hi=cuts[i+1],width=hi-lo-.027;
  return {code:'H'+String(i+1).padStart(2,'0'),i,lo,hi,width,stories,style,reach,across,
    bays:Math.max(2,Math.round(width/3.41)),top:4.271+2.889*(stories-1)};
});

// Both sides stand on navigable paving. Keep one fixed lens per property
// so that a future change in the storey count will show up in comparisons.
const lenses=[25,32,31,35,32,33,35,35,42,33,32,35,31];
export function houseView(code,side){
  const t=rowLots.find(q=>q.code===code);
  if(!t)return null;
  const lane=side==='lane',center=.5*(t.lo+t.hi);
  const a=lane?21.836:54.616,u=lane?t.lo-(t.i===3?.492:1.861):center;
  const s=bijin+u,x=worldX(a,s),y=pavement(a,s)+1.58;
  const target=bijin+center,dz=target-s,dx=worldX(lane?26.146:30.671,target)-x;
  const level=lane?2.815:4.557+(lenses[t.i]-25)*.232;
  return {town:true,x,y,s,yaw:Math.atan2(dx,dz),pitch:Math.atan2(level-y,Math.hypot(dx,dz)),
    fov:lane?57:lenses[t.i],name:'河街 '+t.code+(lane?' · 内街':' · 临水面'),house:t.code,side:lane?'lane':'bank'};
}
