// The postal bridge uses the same north sidewalk and turn as the long
// east-bank guide. Stay on the centre line in the vault and between stalls.
import {gate,postalTurn} from './plan.js';
import {makeWalk} from './local-walk.js';

const west=-Math.PI/2,postal=postalTurn.apron-gate.s,zebra=postalTurn.stripes-gate.s;
const stop=(name,a,u,yaw,pitch,fov)=>({name,a,u,look:[yaw,pitch,fov]});
const stops=[
  stop('邮政桥',48.32,postal,-1.801,.075,54),
  stop('西桥头路口',postalTurn.east,zebra,west,.039,59),
  stop('南门外街',gate.a,-42.59,0,.142,36.3),
  stop('古城南门',gate.a,-20.718,0,.307,51.2),
  stop('门内小街',gate.a,12.31,-.548,.014,52),
  {...stop('广场回望',gate.a,26.66,Math.PI,.217,46),arrive:[.223,.066,61]},
  stop('桃花源广场',gate.a,35,0,.093,46)
];
const legs=[
  {points:[[42,postal],[35.4,postal],[24.54,postal],[postalTurn.east,postal,postalTurn.corner]],look:[
    [0,...stops[0].look],[9,west,.071,61],[22,-1.173,.174,58],[33,-1.516,.091,61],
    [-2.93,-.647,.063,64]]},
  {points:[[gate.a,zebra,postalTurn.exit],[gate.a,-75],[gate.a,-65],[gate.a,-54]],
    look:[[0,...stops[1].look],[12.6,west,.043,63],[15.43,-1.279,.041,63],
      [20.21,0,.073,64],[31.74,-.364,.139,58],[43.78,.054,.118,56],[-7,.024,.132,46]]},
  {points:[[gate.a,-31.282]],look:[
    [0,...stops[2].look],[7.261,0,.166,49],[14.349,0,.232,54]]},
  {points:[[gate.a,-6],[gate.a,5]],look:[
    [0,...stops[3].look],[5.6,0,.359,62],[11.53,0,.272,68],[16.86,0,.078,68],
    [24.74,0,.041,64],[28.45,-.175,.02,62]]},
  {points:[[gate.a,18.84]],look:[[0,.032,.043,64],[4.13,.677,-.045,63],[9.43,.334,.054,64]]},
  {points:[],look:[[0,0,.063,61],[4.37,0,.084,56]]}
];

export const nanmenWalk=makeWalk({
  id:'nanmen',name:'南门漫步',intro:'邮政桥出发 · 七站步行约 2 分半',end:'已到桃花源广场',
  origin:gate.s,stops,legs
});
