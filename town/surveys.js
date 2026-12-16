import {alley,bijin,griddle,spring,crossings,sites} from './plan.js';

// Finer bakes cover the tight passages, courts, bridge mouths and shop
// fronts. A second, overlapping series covers the entire length of both
// banks at 23 cm per ground texel, without gaps between the focal areas.
const site=kind=>sites.find(q=>q.kind===kind);
export const floorSize=640,gridSize=128,levels=30;
const focal=[
  ['plaza',-28,bijin,80,82,.76,20.82],
  ['bridge',45,bijin,82,77,-3.75,17.55],
  ['gate',-8.5,-181,58,61,.68,21.08],
  ['comfort',-22,-2056,52,53,.676,20.716],
  ['store',14,-2099,32,51,.689,23.728],
  ['west',-40.4,alley.s,96,60,.68,17.48],
  ['camphor',43,crossings[10].s,126,98,-3.75,19.22],
  ['terrace',94,-3230,63,92,.61,21.76],
  ['yudu',89,-1692,68,77,.68,20.26],
  ['service',-14,-3277,71,74,.65,20.724],
  ['power',87,-3134,63,85,.63,21.127],
  ['justice',-15,-3025,75,77,.65,21.772],
  ['college',-12,-2399,67,93,.61,19.5],
  ['irrigation',-9,-822,79,72,.61,19.34],
  ['ginkgo',40,crossings[9].s,124,94,-3.75,20.16],
  ['south',-6,site('station').s,61,91,.68,18.68],
  ['hongjun',17,-2907,38,69,.706,15.961],
  ['inn',16,-2779,34,48,.731,15.267],
  ['hostel',-25,-2836,55,39,.726,15.311],
  ['huafu',92,-3003,63,91,.64,21.616],
  ['shengdian',94,-2697,66,89,.66,21.33],
  ['sunny',92,-2384,65,81,.65,21],
  ['bridgewalk',0,-1010,46,62,.65,18.12],
  ['road',7,crossings[0].s,70,62,.68,17.68],
  ['clinic',-25.4,site('clinic').s,89,91,.68,20.68],
  ['park',-13.3,site('park').s,60,86,.68,17.68],
  ['spring',104,spring.s,25,18,.68,7.611],
  ['cafe',27.616,griddle.s,16,19,.68,5.61],
  ['hejie',43,bijin+71,78,96,-3.75,17.55],
  ['banks',38,bijin-71,90,96,-3.75,17.55],
  ['north',87,sites.find(o=>o.road===84&&o.kind==='station').s,67,101,.68,18.68],
  ['minzu',-6,-2794,74,91,.67,19.02],
  ['yuzhu',0,crossings[1].s-7,74,94,.65,19.71],
  ['tang',49,crossings[2].s,119,84,-3.75,19.81],
  ['hongwei',82,crossings[5].s-34,86,113,.64,19.73],
  ['middle',-9,sites.find(q=>q.name==='桃花源中学').s,75,109,.65,19.61],
  ['clock',46,crossings[6].s,119,91,-3.75,20.23],
  ['dong',119,-924,103,69,.614,20.38],
  ['hong',107,-1043,81,67,.637,19.616],
  ['bell',-26,-745,74,67,.63,19.81],
  ['liyu',-21,-584,83,67,.629,19.678],
  ['mail',-23,-302,86,72,.64,19.824],
  ['steps',26,-542.63,56,60,-3.75,14.1],
  ['fish',43,crossings[7].s,118,79,-3.75,20.27],
  ['post',6,site('post').s+6,83,113,.66,19.69],
  ['hotel',91,-366,66,86,.62,22.31],
  ['garden',-9,site('garden').s,61,84,.68,17.68]
].map(([id,a,s,w,d,low,high])=>({id,a,s,w,d,low,high}));
export const blocks=Array.from({length:26},(_,i)=>({
  id:'bank'+String(i+1).padStart(2,'0'),a:42,s:-2931+108*i,
  w:147,d:i===25?151:127,low:-3.75,high:20.25,continuous:true
}));
// Extend southward without renumbering previously baked districts.
for(let i=1;i<=4;i++)blocks.unshift({...blocks[0],id:'bankS'+i,s:-2931-108*i});
export const surveys=[...focal,...blocks];

