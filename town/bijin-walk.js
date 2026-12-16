import {bijin,worldX,pavement} from './plan.js';
import {innerView} from './bijin-plan.js';
import {makeWalk,streetPath} from './local-walk.js';

const facing=(a,u,tx,tz,h,fov)=>{
  const x=worldX(tx,bijin+tz)-worldX(a,bijin+u),z=tz-u;
  return [Math.atan2(x,z),Math.atan2(h-pavement(a,bijin+u)-1.58,Math.hypot(x,z)),fov];
};
const head=(name,a,u,tx,tz,h,fov)=>({name,a,u,look:facing(a,u,tx,tz,h,fov)});
const stops=[
  {name:'广场内街',a:innerView.a,u:innerView.u,look:[innerView.yaw,innerView.pitch,innerView.fov]},
  head('广场入口',13.034,-4.918,-19.68,1.735,8.314,43.73),
  head('桥西口',18.321,-4.971,42,1.841,10.714,64.3),
  head('桥廊',41.862,-6.318,55.12,15.83,4.167,59),
  head('东桥头',70.83,-5.16,98.965,4.73,6.496,43),
  head('沿河回望',54.555,-42.86,41.53,-.389,6.031,37.9)
];

// A third coordinate limits the tangent cut at each corner. The narrower
// turns thread the bollards, lamp, end of the railing and bridge columns.
const legs=[
  {
    points:[[-46.23,6.685],[-43.31,5.278,.61],[-43.216,3.219],[-42.06,-.569],[-39.21,-1.729],
      [-35.98,-1.54],[-34.19,-1.208],[-31.27,-1.529],[-26.21,-1.957],[-14.77,-2.21],
      [-10.48,-3.441],[-8.137,-4.462,.396],[-7.548,-5.29,.286],[-7.548,-8.928,.267],
      [8.841,-8.928,.597],[9.474,-8.246,.42],[9.69,-5.484,.672],[11.28,-5.158]],
    // Gaze keys in metres from the start of this leg. Negative distances
    // are measured back from the next stop.
    look:[[0,...stops[0].look],[5.13,2.827,-.023,55],[12.96,1.748,.091,62],
      [22.8,1.4,.176,62],[33.4,1.617,.028,63],[40.7,2.701,-.032,63],
      [46.36,1.564,.04,63],[-9.76,1.442,.111,61],[-5.01,.143,.045,60]]
  },
  {
    points:[[17.62,-5.144]],
    look:[[0,1.207,.171,62],[2.32,1.279,.239,63]]
  },
  {
    points:[[30.16,-5.121],[37.919,-5.121],[40.578,-5.138,.42],[41.728,-5.807,.381]],
    look:[[0,1.271,.295,65],[7.44,1.485,.219,64],[15.65,1.704,.087,66]]
  },
  {
    points:[[42.41,-5.169,.33],[43.24,-5.12,.23],[56.88,-5.118],[65.83,-5.151]],
    look:[[0,1.029,.152,64],[5.446,1.633,.139,65],[13.6,1.448,.084,61],[20.31,1.345,.117,55]]
  },
  {
    points:[[62.28,-5.178],[56.628,-5.321],[55.58,-6.938],[55.58,-14.891],
      [55.603,-26.22],[55.286,-34.591],[54.667,-40.137]],
    look:[[0,4.323,.183,60],[10.2,4.629,.169,61],[17.535,3.38,.056,59],
      [27.06,3.47,-.043,62],[35.76,4.73,-.066,62],[43.88,5.709,.029,55]]
  }
];

export const bijinPath=points=>streetPath(points,bijin);
export const bijinWalk=makeWalk({
  id:'bijin',name:'碧津漫步',intro:'内街出发 · 六站步行约 2 分半',end:'已到河街',
  origin:bijin,stops,legs
});
