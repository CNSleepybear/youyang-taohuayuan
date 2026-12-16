// South stair to south stair, then north through the west-bank gardens.
// Keep to the outside on each flight. The animated stair walkers use the
// inner rail and turn into their own lanes either side of the deck centre.
import {bijin,worldX,pavement} from './plan.js';
import {deckPlan,stairX,top,rampBottom} from './overpass-plan.js';
import {makeWalk} from './local-walk.js';

const z=-56,deck=bijin+z,plan=deckPlan(deck),axis=stairX+.39;
function facing(a,u,x,v,h,fov,height=pavement(a,bijin+u)){
  const dx=worldX(x,bijin+v)-worldX(a,bijin+u),ds=v-u;
  return [Math.atan2(dx,ds),Math.atan2(h-height-1.58,Math.hypot(dx,ds)),fov];
}
const stairs=z-rampBottom-1.41;
const stops=[
  {name:'天桥西南口',a:-axis,u:stairs,look:facing(-axis,stairs,-axis,z,top+1.25,62)},
  {name:'天桥上望碧津桥',a:2.83,u:z,arrive:[1.18,-.047,60],look:facing(2.83,z,25.56,-25.27,3.642,53,top)},
  {name:'树下步道',a:16.734,u:-75.54,arrive:[1.442,.023,64],look:facing(16.734,-75.54,18.7,-45.11,3.25,54)},
  {name:'隔街望广场',a:27.91,u:-40.74,arrive:[1.097,.04,61],look:facing(27.91,-40.74,-16.19,-3.011,5.21,54)},
  {name:'河岸桥楼',a:29.314,u:-18.254,look:facing(29.314,-18.254,40.181,-3.78,9.856,62.4)}
];

// Include every landing boundary in the distance integral. The eased
// elevation follows the same slope as the free walking controller.
const treads=[plan.stages[0].start,...plan.stages.map(t=>t.end)];
const climb=treads.map(d=>[-axis,z-d,0]),descent=treads.map(d=>[axis,z-d,0]).reverse();
const legs=[
  {over:true,speed:1.118,points:[...climb,[-axis,z,.515]],
    look:[[0,...stops[0].look],[5.75,.169,.228,64],[12.3,.17,.253,64],
      [16.63,.241,.112,64],[20.96,1.546,.036,63],[-3.6,1.545,-.006,62]]},
  {over:true,speed:1.071,points:[[axis,z,.515],...descent,[axis,-75.54,1.26]],
    look:[[0,1.578,-.008,62],[2.66,1.589,-.044,63],[7.22,3.289,-.274,65],
      [13.98,3.306,-.342,65],[19.421,3.302,-.326,65],[24.524,3.246,-.094,63],
      [-6.69,1.594,.017,63]]},
  {speed:1.476,points:[[16.648,-58.411],[16.61,-45.16],[16.52,-35.124,1.36],
      [20.61,-37.356],[24.11,-39.575,.52],[25.54,-40.596,.614]],
    look:[[0,...stops[2].look],[9.112,.155,.111,61],[18.626,.112,.146,64],
      [26.58,.628,.074,61],[34.538,.613,.109,56],[38.342,.284,.054,62],
      [42.781,2.104,-.055,63],[-5.47,2.104,.035,63]]},
  {speed:1.428,points:[[28.679,-34.07],[29.018,-27.843],[29.231,-21.847]],
    look:[[0,.267,.042,57],[5.04,.438,.061,62],[10.831,1.088,.086,63],[18.376,.564,.122,60]]}
];
export const quayWalk=makeWalk({
  id:'quay',name:'天桥望河',intro:'天桥西南口出发 · 五站步行约 2 分半',end:'已到碧津桥西岸',
  origin:bijin,stops,legs,deck
});
