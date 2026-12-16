import {fit,clamp,smooth,mix} from '../dayou/mesh.js';
import {quayCars,quayClear,quayLo} from './quay-plan.js';

import {branches,branchAt,cornerClear,sideD,sideS,sideFloor,fork} from './branch-plan.js';
import {landing,inLanding,onLanding,landingHeight,lastStone} from './landing.js';
import {stopList,phases} from './transit.js';
import {flyovers,stairX,underFlight,deckPlan,top as deckTop} from './overpass-plan.js';
export {flyovers} from './overpass-plan.js';
import {gardenFurniture} from './garden-plan.js';
import {red,atRed,redClear,stageFloor} from './hongjun-plan.js';
import {avenueside,apron} from './avenue-plan.js';
import {comfort,store,storeWalk,insideStore} from './trading-plan.js';
import {inn,innWalk} from './inn-plan.js';
import {drum as bendCorner,plazaLamps,flagBase,wallD,blocks as barriers,railEnds,
  bollardDepths,bridgePillars,bridgeSide,porchColumns,northDoor,innerPosts,notices,shopBoard,frontRails,oldTrees,oldLamp,racks} from './bijin-plan.js';
export {bendCorner,plazaLamps,wallD};

// Longitudinal coordinates run north, in local scene metres. Lateral coordinates
// follow the winding valley. Dimensions and chainages are artistic estimates.
// Keep the ordering from the 2022 county circulation diagram (see SOURCES.md).
export const south=-3340, endStreet=-179, bankEnd=-224, east=84, river=42, waterY=-3.35;
export const crossings=[
  ['红军路',-2936,-1],['玉柱路',-2720,1],['塘湾桥',-2384,-1],['酉州桥',-2118,1],
  ['碧津桥',-1690,-1],['红卫桥',-1040,1],['钟灵桥',-744,-1],['鲤鱼桥',-580,1],['邮政桥',-265,-1],
  // Keep the route, lighting and signal IDs of the original crossings.
  ['银杏路',-3100,1],['香樟路',-3270,0]
].map(([name,s,dir],id)=>({name,s,dir,id}));
export const bridgeWidth=id=>id===8?4.996:4.6;
// The pedestrian apron does not run straight into the zebra. Round the
// northwest corner of the bridge before crossing the western avenue.
export const stripeOffset=9.13;
export const postalTurn={apron:crossings[8].s+5.67,stripes:crossings[8].s+stripeOffset,
  east:9.35,west:-8.5,corner:1.38,exit:2.27};
export const postalLane=offset=>-offset*.69-.264*clamp((offset+3.84)/3.84,0,2);
export const beamBridge=id=>[1,2,5,6,7,8,9,10].includes(id);
export const orderedCrossings=[...crossings].sort((a,b)=>a.s-b.s);
export const bijin=crossings[4].s;
// On the north-west side the older riverside lots reach the revetment.
// A shop alley connects to the bridge at its south end, a narrow cut at its north.
export const bazaar={lo:bijin+7.35,hi:bijin+126.35,back:20.31,shop:25.28,center:22.81};
// The courtyards follow a chord across the curved street. The square
// stone enclosure keeps its right angles at the centre of that chord.
export const spring={s:-1362,w:8.52,a:107.73,level:.911,side:2.946};
export const springCentre=()=>worldX(spring.a,spring.s)+parcelOffset(spring,0);
export function onSpring(a,s){
  const u=s-spring.s,d=a-parcelOffset(spring,u);
  if(Math.abs(u)>2.562||d>113.219||d<94)return false;
  if(d<102.267&&Math.abs(u)>2.214)return false;
  if(d>103.257&&u>2.177&&d<105.092)return false;
  if(d>109.014&&d<111.924&&u>2.201)return false;
  if(d>109.99&&u< -2.142)return false;
  return Math.abs(u)>1.982||Math.abs(worldX(a,s)-springCentre())>1.982;
}
// The fourth timber-and-brick shop group contains a through-room.
// Use its facade chord for walking and the diners’ seats.
export const griddle={s:bijin+42.32,w:4.6965,front:25.17626,back:30.39,level:.986};
export const breakfastTables=[26.437,29.164];
export function insideCafe(a,s,old){
  if(old||Math.abs(s-griddle.s)>griddle.w)return false;
  const x=a-parcelOffset(griddle,s-griddle.s);
  return x>griddle.front-.065&&x<griddle.back;
}
function cafeWalk(a,s){
  const u=s-griddle.s,x=a-parcelOffset(griddle,u);
  if(x<24.54||x>griddle.back-.48||Math.abs(u)>4.162)return false;
  if(x<25.714)return u>-.739&&u<.349;
  if(u>.368)return false;
  return u>-.753||x>27.44&&x<28.151;
}
export const inBazaar=s=>s>bazaar.lo&&s<bazaar.hi;
export const exitBazaar=s=>s>=bazaar.hi&&s<bazaar.hi+6.05;
export const forecourt={lo:bijin+18.716,hi:bijin+39.44,wall:65.83};
export const yard={lo:bijin+50.87,hi:bijin+79.43};
export const parked=[[62.17,23.19,3],[62.19,32.17,1],[61.09,54.4,1],[61.09,57.17,3],[61.09,59.99,1],[61.09,65.47,2],
  [61.09,68.21,1],[61.09,71,5],[70.62,56.36,4],[70.62,59.2,1],[70.62,65.34,3],[70.62,75.28,1]];
// Relative bridge intervals informed by the north-south separation of
// crossings on OpenStreetMap. See SOURCES.md. Hand-shaped local curvature
// keeps the bridge mouth, stairs, overpasses and shop rows on a common axis.
const turns=[[-3600,9],[-3360,-6],[-3270,-14],[-3200,-16],[-2960,-4],[-2700,22],[-2400,-19],[-2240,-42],
  [-2118,-41],[-1980,-17],[-1780,8],[-1580,41],[-1390,49],[-1190,13],
  [-1040,-4],[-835,6],[-627,21],[-523,14],[-325,-1.5],[-225,-1.5],[-179,-1.5],[-90,-1.5]];
export const bend=s=>fit(turns,s);
export const quayParked=quayCars(bijin,bend);
export const worldX=(a,s)=>bend(s)+a;
export const lateral=p=>p.x-bend(p.s);
export const along=(a,y,s)=>[worldX(a,s),y,s];
export const facing=s=>Math.atan2(bend(s+2)-bend(s-2),4);
export const nearestBridge=s=>crossings.reduce((prev,c)=>Math.abs(c.s-s)<Math.abs(prev.s-s)?c:prev);
export const byBridge=(s,width=7)=>Math.abs(nearestBridge(s).s-s)<=width;
export const pastZone=s=>Math.abs(s-bijin)<126;
export const leftEdge=30.5,rightEdge=53.5;
export const roads=[0,east];
export const quays=[27.4,56.6];
export const footway=8.5;
export const court=-216;
import {gate,castings,archways,gateLaneClear} from './gate-plan.js';
export {gate,castings,archways};

// Centre, half length, depth of forecourt, road, outside face, architectural type.
// These same footprints drive the facade builder, collision layout and map.
export const sites=[
  ['城南汽车站',-2885,34,13,0,-1,'station'],
  ['民族小学',-2782,39,9,0,-1,'school'],
  ['西山沟',crossings[3].s,42,52,0,-1,'alley'],
  ['佳惠生活广场',store.s,store.w,0,0,1,'supermarket'],
  ['紫园广场',-2251,39,19,0,-1,'park'],
  ['碧津广场',bijin,38,51,0,-1,'market'],
  ['县人民医院',-1391,40,12,0,-1,'clinic'],
  ['实验小学',-1092,36,8,east,1,'school'],
  ['桃花源中学',-886,45,10,0,-1,'school'],
  ['城北汽车站',-681,44,14,east,1,'station'],
  ['街心花园',-535,36,18,0,-1,'garden'],
  ['邮政局',-304,29,7,0,1,'post']
].map(([name,s,w,d,road,side,kind])=>({name,s,w,d,road,side,kind}));
export const hotel={s:-367.92,w:31.266,side:1,road:east,entry:5.42};
export const terminals=sites.filter(t=>t.kind==='station').map(t=>({...t,canopy:{s:t.s,w:Math.min(21.75,t.w*.605)}}));
export const schools=sites.filter(t=>t.kind==='school');
// The lane is measured on the same chord as both rows of shopfronts.
export const schoolA=(t,d,u)=>t.road+t.side*d+parcelOffset(t,u);
export const schoolSteps=[
  null,{start:20.98,n:9,tread:.397,rise:.155,half:3.04},
  {start:13.09,n:12,tread:.385,rise:.151,half:5.987}
];
function schoolClear(i,d,u){
  if(d<=10.37)return true;
  if(i===0)return u> -5.61&&u<5.191&&d<14.39;
  if(i===1)return d<29.77&&Math.abs(u)<(d<19.19?3.19:2.61);
  if(u>6.078&&u<16.92&&d>10.993)return false;
  if(d>20.24)return false;
  if(d>12.31)return Math.abs(u)<5.51;
  return Math.abs(u)<10.25;
}
export const clinic=sites.find(t=>t.kind==='clinic');
export const clinicVans=[[6.24,-13.84],[4.998,13.18]];
// In local hospital coordinates d grows towards the inpatient building.
// Match Blocks.rigid exactly, including the offset inside the road bend.
export function parcelOffset(t,u){
  return mix(bend(t.s-t.w),bend(t.s+t.w),.5+.5*u/t.w)-bend(t.s+u);
}
export function hospitalA(d,u){return -11-clinic.d-d+parcelOffset(clinic,u)}
function hospitalClear(d,u){
  const z=Math.abs(u);
  // The end setback closes the hospital courtyard, not the public footway.
  if(z>38.12)return d< -12.62;
  if(d>35.46||z>18.08&&d>1.89||z>19.7&&d>-.99)return false;
  if(z>8.42&&z<17.24&&d>2.62&&d<30.31)return false;
  if(Math.abs(d+1.41)<.619&&z<21.85&&Math.abs(z-3.31-4.41*Math.round((z-3.31)/4.41))<.572)return false;
  if(d> -3.37&&d<4.19&&(Math.abs(z-4.54)<.674||Math.abs(z-19.66)<.671))return false;
  if(Math.abs(d+10.88)<1.286&&u> -2.76&&u<16.46)return false;
  if(Math.abs(d+10.63)<1.57&&Math.abs(z-24)<3.6)return false;
  if(d> -1&&d<1&&z>6.7&&z<18.2)return false;
  if(d>22.61&&d<29.65&&z<2.84)return false;
  return !clinicVans.some(([x,v])=>Math.abs(d+x)<1.547&&Math.abs(u-v)<3.213);
}
export const plaza=sites.find(t=>t.kind==='market');
// Signed frontage u runs from the rounded corner to the video wall.
// The same control points are used for the cladding and the pedestrian hull.
export const carport=[23.9,32.45,41.23,50.45,58.1];
export const carportSide=5.45;
export const galleryPosts=[[-carportSide,porchColumns[0][1],.389],[4.228,33.654,.372]];
const postHulls=porchColumns.flatMap((row,i)=>row.map(d=>[(i?1:-1)*carportSide,d,.68]));
for(const [u,d,r] of galleryPosts){
  if(!postHulls.some(([x,z])=>u===x&&d===z))postHulls.push([u,d,r+.286]);
}
const plazaSlope=(bend(plaza.s+plaza.w)-bend(plaza.s-plaza.w))/(2*plaza.w);
const postExtent=Math.max(...postHulls.map(([u,,r])=>Math.abs(u)+r));
function columnAt(d,u){
  if(Math.abs(u)>postExtent)return;
  return postHulls.find(([x,z,r])=>(u-x)**2+(d-z)**2<r*r);
}
export const mopeds=[[-8.38,11.32,.18],[-9.56,11.29,.27],[-10.48,11.36,.19],
  [-12.31,11.33,-.08],[-13.36,11.36,.04],[-15.12,11.41,.1],
  [8.8,14.83,3.27],[9.7,14.66,3.1],[11.02,14.47,3.17],[12.05,14.39,3.11],
  [-4.98,16.31,-1.25],[-4.97,18.12,-1.04],[-5.03,19.29,-1.1],
  [5.08,26.5,1.46],[5.08,27.75,1.34],[5.09,30.21,1.67],[-8.024,44.832,1.858]];
function inPlaza(d,u){
  const a=Math.abs(u);
  // Continue the avenue across both 27 cm joins to the adjoining shops.
  if(a>37.58)return d<10.38;
  if(d>=60.87)return false;
  if(d>11){
    if(u< -northDoor.first+.31&&d>northDoor.left-.26&&d<northDoor.right+.26){
      return d>northDoor.left+.94&&d<northDoor.right-.94&&u> -northDoor.back+.48;
    }
    if(d<bendCorner.d){
      if(u<bendCorner.u&&d>15.27)return false;
      if(u>8&&d>wallD(u)-.51)return false;
      if(u< -7.08&&d>15.27&&Math.hypot(u-bendCorner.u,d-bendCorner.d)<bendCorner.r+.48)return false;
    }else if(a>9.43)return false;
    if(d>21&&a>7.18&&d<26.8)return false;
    if(a>7.31&&d>=26.8&&d<32.5)return false;
    if(d>56.7&&a>7.41)return false;
    if(racks.some(([x,z,,r])=>Math.abs(u-x)<.776&&Math.abs(d-z)<r+.319))return false;
    if(Math.hypot(d-shopBoard.d,u-shopBoard.u+.145)<.58)return false;
    if(columnAt(d,u))return false;
    if(d>31.87&&d<42.3&&a>8.78)return false;
    if(d>14.86&&d<21&&u>7.74)return false;
  }
  if(Math.abs(u-.46)<.57&&barriers.some(([lo,hi])=>d>lo-.29&&d<hi+.29))return false;
  if(Math.abs(u-.46)<.38&&railEnds.some(([lo,hi])=>d>lo-.32&&d<hi+.32))return false;
  if(Math.abs(d-6.63)<.35&&frontRails.some(([lo,hi])=>a>lo-.31&&a<hi+.31))return false;
  if(Math.abs(a-4.099)<.45&&bollardDepths.some(v=>Math.hypot(a-4.099,d-v)<.45))return false;
  if(Math.abs(u-flagBase.u)<flagBase.w/2+.29&&Math.abs(d-flagBase.d)<flagBase.l/2+.29)return false;
  if(innerPosts.some(([x,z])=>Math.hypot(u-x,d-z)<.449))return false;
  if(notices.some(([x,z])=>Math.hypot(u-x,d-z)<.61))return false;
  if(plazaLamps.some(([x,z])=>Math.hypot(x-u,z-d)<.56))return false;
  return !mopeds.some(([x,z])=>Math.abs(x-u)<(z>16?1.19:.67)&&Math.abs(z-d)<(z>16?.74:1.18));
}
export const alley=sites.find(t=>t.kind==='alley');
export const westInset=alley.d-6;
export const tea={a:-16.86-westInset,s:alley.s-5.61,name:'酉州茶馆'};
export const flights=[19.5,25.5,31.5],steps=12,tread=.36,rise=.153;
export const alleyHeight=a=>flights.reduce((y,d)=>y+rise*clamp((-a-westInset-d)/tread,0,steps),.9);
export const avenues=['桃花源大道','翠屏山大道','钟灵山大道'];
export const streetName=(a,s)=>a<river?avenues[0]:avenues[s<fork.s?1:2];

// Extras in the pedestrian space have a physical footprint. Spatial bins keep
// collision checks bounded even when the entire town has been visited.
const bins=new Map();
export const fixtures=[];
function object(kind,a,s,r=.39,w=r,extra={}){
  const o={kind,a,s,r,w,...extra};
  fixtures.push(o);
  for(let i=Math.floor((s-w)/20);i<=Math.floor((s+w)/20);i++){
    if(!bins.has(i))bins.set(i,[]);
    bins.get(i).push(o);
  }
}
for(const road of roads)for(const side of [-1,1]){
  const last=road===east?bankEnd:endStreet;
  for(let n=0,s=south+6;s<last-3;n++,s+=12){
    if(branches.some(t=>t.road===road&&t.side===side&&Math.abs(t.s-s)<t.lane+(t===fork?8.32:3.79)))continue;
    if(!road&&side===1&&Math.abs(s-crossings[10].s+10)<6.43)continue;
    if(stopList.some(t=>t.road===road&&t.side===side&&Math.abs(t.s-s)<6.8))continue;
    if(byBridge(s,13)||underFlight(road,s,2.46))continue;
    if(sites.some(t=>road===t.road&&Math.abs(t.s-s)<(t.side===side?t.kind==='market'?25:17:6)))continue;
    if(road===0&&s>court-3)continue;
    const isLamp=n%3===1;
    // Keep the break in the planting opposite each public entrance.
    // Relocate the whole pit, trunk, crown and collision volume together.
    let z=s;
    if(road===84&&side===1&&s===-3130)z=-3124.82;
    if(!road&&side===-1&&s===-2062)z=-2066.322;
    if(!road&&side===-1&&s===-2398)z=-2407.23;
    if(!road&&side===-1&&s===-826)z=-830.548;
    object(isLamp?'light':'tree',road+side*(isLamp?6.86:7.05),z,isLamp?.43:.73,isLamp?.43:.8,{side,road});
  }
}
for(const [a,z] of [[7.82,14.77],[7.06,19.38],[7.12,-7.69],[-7.29,-9.12],[-7.19,6.82],[-7.44,13.27]]){
  const s=crossings[1].s+z;
  if(!fixtures.some(o=>Math.abs(o.s-s)<3.27&&Math.abs(o.a-a)<2.14))object('tree',a,s,.68,.774,{side:Math.sign(a),road:0,camphor:true});
}
for(const [i,us] of [[0,[-30.33,-24.83,-12.33,6.181]],[1,[-12,9,18]],[2,[-16.33,-9.61,10.73,18.52]]]){
  const t=schools[i];
  for(const u of us)if(!underFlight(t.road,t.s+u,1.8))object('tree',t.road+t.side*7.07,t.s+u,.706,.768,{side:t.side,camphor:true,road:t.road});
}
for(const t of stopList){
  object('stop',t.road+t.side*7.86,t.s,.59,3.65,{stop:t,side:t.side,road:t.road});
}
for(const i of phases)for(const road of roads)for(const side of [-1,1]){
  const dir=road?1:-1,z=crossings[i].s-dir*10.913;
  if(road===84&&side===-1||!road&&side===1){
    // The road board has its own pole, set back a metre.
    object('signal',road+side*6.83,z,.396,.433,{side,road,dir,i});
  }else object('signal',road+side*6.905,z,.424,.397,{side,road,dir,i});
}
for(const a of [25.66,58.34]){
  for(let i=0,s=south+7;s<bankEnd-3;s+=10,i++){
    if(byBridge(s,9)||a<42&&(inBazaar(s)||exitBazaar(s)||inLanding(s)))continue;
    object(i%3===1?'bankLamp':'willow',a,s,.54,.59,{side:a<river?-1:1});
    if(i%4===0&&!byBridge(s+5,10)&&(a>42||!inBazaar(s+5)&&!exitBazaar(s+5)&&!inLanding(s+5)))object('bench',a,s+5,.59,1.39,{side:a<river?-1:1});
  }
}
// Small planted beds between the existing tree pits and lamps. Leave the
// bench bays and the lane in front of the shops clear for pedestrians.
for(const [u,length,height,tree] of [[-108,5.37,2.38,7.9],[-98.29,4.81,2.84,7.25],
  [-88,5.81,2.48,8.35],[-68.31,4.39,1.93,6.46],[-58,5.33,2.57,0],[-48,4.26,1.81,5.97],
  [-28.37,5.19,1.892,0],[-18.34,3.39,1.74,5.44]]){
  object('hedge',58.521,bijin+u,.781,length*.5+.29,{length,height,tree});
}
for(const f of flyovers)for(const side of [-1,1]){
  const {road,r}=deckPlan(f);
  object('stairs',road+side*stairX,f,r+.28,15.6,{side,road});
}
for(const b of crossings){
  for(const a of [8,76])object('board',a,b.s-10,.41,.41,{cross:b,side:a===8?1:-1});
}
for(const site of sites){
  const {kind,road,side,s,d,w}=site;
  if(kind==='park'||kind==='garden')object('island',road+side*(11+d*.54),s,5.55,7.7,{site});
  if(kind==='station'){
    for(const z of [s-17,s+17])object('coach',road+side*16.3,z,1.806,5.702,{site});
    const canopy={s,w:Math.min(w*.605,21.75)};
    for(const u of [-15,-7.5,7.5,15]){
      object('pier',road+side*(11+d-3.87)+parcelOffset(canopy,u),s+u,.611,.612,{site});
    }
  }
  if(kind==='mall'||kind==='park')for(const sign of [-1,1])for(let i=0;i<3;i++){
    object('vendor',road+side*(kind==='park'?18:14),s+sign*(w-4.5-i*4.5),1.62,2.17,{site,i,sign});
  }
}
object('freight',-7.783,schools[0].s-3.351,1.035,1.845);
object('verge',-6.677,schools[0].s-3.512,.657,2.355);
gardenFurniture(object,bend);
export const localObjects=s=>bins.get(Math.floor(s/20))||[];
export const absent=(o,old)=>old&&(['stairs','stop','signal','board','hedge'].includes(o.kind)||Math.abs(o.s-bijin)<81&&(o.kind==='bankLamp'||o.kind==='bench'||o.kind==='willow'&&(o.a<42||o.s<bijin)));
function clear(a,s,old=false){
  if(old&&Math.abs(s-bijin)<47){
    if(Math.hypot(a-oldLamp.a,s-bijin-oldLamp.u)<.46)return false;
    for(const [x,z] of oldTrees)if(Math.hypot(a-x,s-bijin-z)<.571)return false;
  }
  for(const o of localObjects(s)){
    if(!absent(o,old)&&Math.abs(a-o.a)<o.r&&Math.abs(s-o.s)<o.w)return false;
  }
  return true;
}
const span={s:bijin,w:7};
export function inTown(a,s,old=false) {
  if(s<south)return false;
  if(Math.abs(s-gate.s+5.193)<.628&&castings.some(([u])=>Math.abs(a-gate.a-u)<.718))return false;
  if(Math.abs(s-gate.s+5.81)<.979&&Math.abs(Math.abs(a-gate.a)-9.051)<1.106)return false;
  if(s>=endStreet) {
    if(Math.abs(a+8.5)>16)return false;
    if(Math.abs(s-gate.s)<gate.z+.63&&!archways.some(([x,r])=>Math.abs(a-gate.a-x)<r-.41))return false;
    if(!gateLaneClear(a,s))return false;
    if(Math.abs(s+163)<4.63&&Math.abs(a+8.5)>15.69)return false;
    if(Math.abs(a+8.5)>10.4&&Math.abs(s+148)<4.4)return false;
    return true;
  }
  if(s>court){
    if(Math.abs(a-gate.a)>16.39)return false;
    if(Math.abs(a-gate.a)>14&&s> -194)return false;
    if(Math.abs(a-gate.a)>12.23&&s> -184)return false;
    return true;
  }
  if(s>bankEnd)return Math.abs(a)<10.54;
  if(a< -10.02||a>94.02){
    for(const t of avenueside){
      if(t.inner||Math.abs(t.s-s)>t.w||(a-t.road)*t.side<10.54)continue;
      const u=(t.s-s)*t.side;
      const d=(a-t.road-parcelOffset(t,s-t.s))*t.side;
      if(old&&t.form==='shop')return d<t.face-.54&&clear(a,s,true);
      return apron(t,d,u)&&clear(a,s,old);
    }
    const road=branchAt(a,s);
    if(road){
      const d=sideD(road,a);
      return cornerClear(road,d,s-sideS(road,d))&&clear(a,s,old);
    }
  }
  if(a>=10.54&&a<=25.024&&atRed(s))return redClear(a,red.s-s,parcelOffset(red,s-red.s))&&clear(a,s,old);
  if(a>=10.54&&a<24.96&&Math.abs(s-inn.s)<inn.w){
    const u=s-inn.s;
    return innWalk(a-parcelOffset(inn,u),u)&&clear(a,s,old);
  }
  // Use the same southern limit as the forecourt. The former 6 mm
  // discrepancy sometimes blocked the diagonal return to Youzhou Bridge.
  if(!old&&a>=10.046&&a<=24.96&&s-store.s>=store.south&&s<store.s+store.w&&(a>=10.54||s-store.s> -5.829&&s-store.s<.327)){
    const u=s-store.s;
    return storeWalk(a-parcelOffset(store,u),u)&&clear(a,s,old);
  }
  if(a>=10.54&&a<=lastStone+.6&&inLanding(s))return onLanding(a,s);
  if(a>=10.54&&a<=30.5){
    if(!old&&a<=25.024&&s>bijin+quayLo+.91&&s<bijin-6.48)
      return quayClear(a,s,s-bijin,worldX(a,s),quayParked)&&clear(a,s);
    if(!old&&a>24.4&&Math.abs(s-griddle.s)<4.33&&cafeWalk(a,s))return true;
    if(s>=bazaar.lo-.87&&s<=bazaar.hi+.48)return (old||s<bijin+8.93||s>bijin+12.31||a>22.32)&&a>21.23&&a<24.57;
    if(s>bazaar.hi+.48&&s<bazaar.hi+5.5)return a<29.8&&clear(a,s);
  }
  const recess=s>forecourt.lo+.97&&s<forecourt.hi-.97&&a<forecourt.wall-.851;
  if((recess||s>yard.lo+.67&&s<yard.hi-.71)&&a>=58.4&&a<=74){
    if(recess&&a>61.17&&Math.abs(Math.abs(s-(forecourt.lo+forecourt.hi)*.5)-8.324)<.784)return false;
    return old||!parked.some(([x,z,k])=>Math.abs(a-x)<(k===2||k===4?2.84:2.594)&&Math.abs(s-bijin-z)<1.395)&&clear(a,s);
  }
  if(a>94.25&&a<114.21&&Math.abs(s-spring.s)<3.16)return onSpring(a,s);
  if(!old&&a>90.12&&Math.abs(s-hotel.s)<hotel.w){
    const u=s-hotel.s,x=a-parcelOffset(hotel,u);
    if(a<90.85&&u>hotel.entry-5.91&&u<hotel.entry+6.41)return false;
    if(x>93.83&&u> -30.794&&u<23.261){
      return x<(Math.abs(u-hotel.entry)<1.237?96.699:95.48);
    }
    if(x>93.83&&u>24.275&&u<30.97){
      if(u>29.13)return x<100;
      if(u<26.71)return x<100;
      return x<118.92;
    }
  }
  if(!old&&a< -6.118&&a> -6.998){
    const u=s-schools[0].s;
    if(Math.abs(u-4.162)<1.664||u< -10.13&&u> -36.45)return false;
  }
  if(a< -9.37||a>east+9.37){
    for(const [i,t] of schools.entries()){
      const u=s-t.s;
      if(Math.abs(u)>=t.w||(a-t.road)*t.side<9.37)continue;
      return schoolClear(i,(a-t.road-parcelOffset(t,u))*t.side,u)&&clear(a,s);
    }
  }
  if(a< -9.53&&Math.abs(s-clinic.s)<clinic.w&&a<hospitalA(-13.97,s-clinic.s)){
    const u=s-clinic.s;
    return hospitalClear(hospitalA(0,u)-a,u)&&clear(a,s);
  }
  if(a< -26.97&&Math.abs(s+535)<36)return a> -27.512&&Math.abs(s+535)<32.416&&clear(a,s,old);
  for(const t of terminals){
    if(Math.abs(t.s-s)>=t.w-1.16||(a-t.road)*t.side<=10.54)continue;
    const offset=parcelOffset(t.canopy,s-t.s);
    const d=(a-t.road-offset)*t.side;
    const u=Math.abs(t.s-s);
    const inset=u>t.canopy.w+.31?1.519:0;
    return d<t.d+10.048+inset&&clear(a,s,old);
  }
  if(a< -10.54&&Math.abs(s+535)>32.416&&Math.abs(s+535)<36)return false;
  if(a< -6.1&&Math.abs(s-bijin)<plaza.w-.15){
    const u=s-bijin;
    return old?a> -57.92&&clear(a,s,true):inPlaza(parcelOffset(plaza,u)-a,u)&&clear(a,s);
  }
  if(a<=-16.38-westInset&&Math.abs(s-alley.s)<2.16)return a> -39.1-westInset;
  // The folded doors, tables and counter in tools/tea_room.py leave a
  // central aisle. Keep enough room at either end for a turn on touchscreens.
  if(a<=-16.38-westInset&&Math.abs(s-tea.s)<2.65){
    const depth=tea.a-a;
    return depth<4.46&&Math.abs(s-tea.s)<(depth<1.16?.616:.711);
  }
  if(a< -10&&Math.abs(s-alley.s)<alley.w){
    const u=Math.abs(s-alley.s),d=-a;
    if(d>=16.38+westInset||u>=41.51||!clear(a,s))return false;
    if(d>12.31&&d<51.62&&u>8.16)return false;
    if(Math.abs(d-51.23)<.46&&Math.abs(u-7.11)<.46)return false;
    if(Math.abs(d-13.42)<.413&&Math.abs(s-alley.s+5.11)<.413)return false;
    if(u>6.43&&Math.abs(d-(s>alley.s?32.64:26.64))<2.56)return false;
    if(d>=51.62&&u>17.96)return false;
    if(d>12.2&&d<53.4&&u>4.16&&u<5.14){
      const n=Math.round((d-18.7)/9.6);
      if(n>=0&&n<4&&Math.abs(d-18.7-9.6*n)<.55)return false;
    }
    return true;
  }
  if(a>=0&&a<=east&&byBridge(s,6.53)){
    if(!old&&Math.abs(s-bijin)>5.269&&Math.abs(s-bijin)<7&&a>29.989&&a<54.012){
      const x=a-river-parcelOffset(span,s-bijin);
      if(bridgePillars.some(u=>Math.hypot(x-u,Math.abs(s-bijin)-bridgeSide)<.697))return false;
    }
    return clear(a,s,old);
  }
  const road=a<river?0:east;
  let valid=Math.abs(a-road)<10.54||quays.some(q=>Math.abs(q-a)<2.48);
  if(!valid)valid=sites.some(b=>road===b.road&&Math.abs(b.s-s)<b.w-1.16&&
    (a-road)*b.side>10&&(a-road)*b.side<10.38+b.d);
  return valid&&clear(a,s,old);
}
export function townStep(x,s,dx,ds,old=false){
  // Resolve against the two local axes separately. On a curb this slides
  // parallel to the street. At a bridge mouth it never skips across the river.
  const a=x-bend(s),next=s+ds,b=x+dx-bend(next);
  if(inTown(b,next,old))return [x+dx,next];
  if(!old&&Math.abs(next-bijin)<postExtent){
    const column=columnAt(parcelOffset(plaza,next-bijin)-b,next-bijin);
    if(column){
      // A diagonal approach can block both street axes at once. Remove
      // only the inward component. The column is round in parcel space,
      // so transform its normal through the sheared frontage first.
      const [u,d]=column,depth=parcelOffset(plaza,s-bijin)-a-d;
      const nx=-depth,ns=s-bijin-u+plazaSlope*depth,n2=nx*nx+ns*ns;
      const dot=nx*dx+ns*ds;
      if(dot<0&&n2>1e-6){
        const tx=x+dx-dot*nx/n2,ts=s+ds-dot*ns/n2;
        if(inTown(tx-bend(ts),ts))return [tx,ts];
      }
    }
  }
  if(inTown(a,next,old))return [worldX(a,next),next];
  if(inTown(a+dx,s,old))return [x+dx,s];
  return [x,s];
}
export function pavement(a,s,old=false){
  if(!old&&a< -40&&a> -47&&s<bijin-8&&s>bijin-12){
    const u=s-bijin,d=parcelOffset(plaza,u)-a;
    if(d>northDoor.left&&d<northDoor.right){
      return .9+northDoor.rise*clamp((-u-northDoor.first)/northDoor.run+.5,0,northDoor.count);
    }
  }
  if(a< -10.022&&a> -39.83&&Math.abs(s-comfort.s)<comfort.w)return .918;
  if(a>10.54&&a<24.99&&s>store.s-17.655&&s<store.s+store.w){
    const u=s-store.s;
    if(insideStore(a-parcelOffset(store,u),u))return store.h;
    return .921;
  }
  if(a>11.734&&a<19.471&&Math.abs(s-inn.s)<9.436)return mix(.9,inn.floor,smooth(-.411,.028,s-inn.s-inn.z));
  if(a>10.516&&a<25.002&&atRed(s))return stageFloor(a-parcelOffset(red,s-red.s),red.s-s);
  if(a>95.114&&a<114.653&&Math.abs(s-spring.s)<3.5)return spring.level;
  if(!old&&a>24.8&&a<30.35&&Math.abs(s-griddle.s)<4.61){
    return .9+.086*smooth(24.891,25.312,a-parcelOffset(griddle,s-griddle.s));
  }
  if(a< -6.303||a>90.303){
    const road=branchAt(a,s);
    if(road)return sideFloor(road,a,s);
  }
  if(a>=10.54&&a<=lastStone+.62&&inLanding(s))return landingHeight(a,s);
  if(a>93.76&&Math.abs(s-hotel.s)<hotel.w){
    const u=s-hotel.s;
    if(u> -31.11&&u<23.74)return .9+.15425*clamp((a-parcelOffset(hotel,u)-94.337)/.362+.45,0,4);
  }
  if(a< -12||a>east+18){
    for(let i=1;i<schools.length;i++){
      const t=schools[i],u=s-t.s,r=schoolSteps[i];
      if(Math.abs(u)>r.half+.37)continue;
      const d=(a-t.road-parcelOffset(t,u))*t.side;
      if(d>r.start)return .9+r.rise*clamp((d-r.start)/r.tread+.35,0,r.n);
    }
  }
  if(a>58.4&&a<74.2&&s>yard.lo&&s<yard.hi)return .9;
  if(a< -17-westInset&&Math.abs(s-alley.s)<2.66)return alleyHeight(a);
  if(a< -6.1&&Math.abs(s-alley.s)<4.42)return mix(.77,.9,Math.max(smooth(3.57,4.1,Math.abs(s-alley.s)),smooth(48,51,-a)));
  if(s>=court)return s< -157?.918:.9;
  if(a< -6.1&&Math.abs(s-bijin)<4.42)return mix(.77,.9,smooth(3.57,4.1,Math.abs(s-bijin)));
  const curb=smooth(6.1,6.44,Math.min(Math.abs(a),Math.abs(a-east)));
  const bridge=nearestBridge(s),z=Math.abs(bridge.s-s),w=bridgeWidth(bridge.id);
  const corner=a>0&&a<east?smooth(w-.15,w+.32,z):1;
  return mix(.77,.9,curb*corner+(1-curb*corner)*smooth(court-4,court,s));
}
export const cityPose=(a,s,angle=0,pitch=.042,fov=65)=>({
  x:worldX(a,s),y:pavement(a,s)+1.58,s,yaw:facing(s)+angle,pitch,fov
});
export const teaDoor={...cityPose(tea.a+2.87,tea.s,-Math.PI/2-facing(tea.s),.064,66),town:true,name:tea.name};
export const bazaarDoor={...cityPose(bazaar.center,bijin+2.86,0,.119,63),town:true,name:'小商品街'};
// A long lens on the east bank, a few steps back from the water. The aim
// is relative to the bridge, so a change in the valley curve keeps the framing.
const memoryEye=cityPose(54.78,bijin-66.13),dx=worldX(32.32,bijin)-memoryEye.x;
export const memorySpot={...memoryEye,name:'碧津旧影',town:true,past:true,tele:true,
  yaw:Math.atan2(dx,66.13),pitch:Math.atan2(7.68-memoryEye.y,Math.hypot(dx,66.13)),fov:29.08};
// A separate viewpoint for the archival composition. The camera is above
// the edge of the water. It cannot be used to seed a walking trajectory.
export const printAspect=1080/807;
export const printView={name:'碧津旧照机位',town:true,past:true,album:true,
  x:worldX(52.894,bijin-63.5),s:bijin-63.5,y:5.071,yaw:-.13991,pitch:.03015,fov:31.21};
// The seasonal print is a camera over the channel, not a walking surface.
export const riverAspect=1080/796;
export const riverView={name:'雪后看桥',town:true,album:true,riverLens:true,frost:true,
  x:worldX(42.754,bijin-120),s:bijin-120,y:2.783,yaw:.4493,pitch:-.0857,fov:39.34};
export const riverReturn={...cityPose(54.61,riverView.s,-.22,.02,57),town:true};
// The front camera follows the 4:3 study photograph. The reverse is an
// authored view of the transition to the square. Both stand on paving.
export const gateAspect=4/3;
export const nearGate=s=>s>court&&s<gate.s+32;
export const gateViews={
  gate:{...cityPose(gate.a+2.37624,gate.s-21.38799,-.115159,.227507,35.8698),
    town:true,album:true,gateLens:'gate',name:'南门 · 城外对照',y:2.48,roll:.0194},
  'gate-back':{...cityPose(gate.a+.271,gate.s+27.387,Math.PI+.011,.207,32.715),
    town:true,album:true,gateLens:'gate-back',name:'南门 · 广场回望'}
};
// These viewpoints are shared by the guide, direct links and QA. Aim at
// the shop / school gate in world space so a change in bend never changes
// which side of the street the visitor sees.
function streetView(name,a,s,b,z,y,fov,deck){
  const p=cityPose(a,s),dx=worldX(b,z)-p.x,dz=z-s;
  if(deck){p.deck=deck;p.y=deckTop+1.58}
  return {...p,name,town:true,fov,yaw:Math.atan2(dx,dz),pitch:Math.atan2(y-p.y,Math.hypot(dx,dz))};
}
const stops=[
  streetView('新闻中心',9.172,-3267.91,15.614,-3276.487,4.371,58),
  streetView('人社服务大厅',8.43,-3269.089,-15,-3267.58,7.11,52),
  streetView('土家八千',93.092,-3242.12,96.37,-3246.861,2.434,56),
  streetView('供电营业厅',74.26,-3134.716,97.714,-3130.059,5.612,46),
  streetView('县法院',8.934,-3017.922,-20.661,-3024.79,10.142,51),
  streetView('伴山华府',74.441,-2992.078,104.428,-3001.83,5.486,58),
  streetView('红军广场',17.641,red.s-14.714,17.556,red.s,2.743,46),
  streetView('广场晨练',18.476,red.s-8.987,17.798,red.s-17.422,1.967,51),
  streetView('华淞宾馆',-10.164,-2837.126,-38.936,-2836.115,3.786,49),
  streetView('御锦湾酒店',16.494,inn.s-18.775,16.677,inn.s-3.34,10.503,73),
  streetView('民族小学天桥',2.861,-2805.58,-11.01,-2795.82,6.199,52,-2805.58),
  streetView('酉州花园',9.443,-2716.87,-14.09,-2719.867,5.91,56),
  streetView('盛世华典',74.71,-2705.928,98.12,-2697.39,5.817,56),
  streetView('县委党校',9.46,-2408.31,-14,-2399.125,6.41,54),
  streetView('阳光佳苑',74.481,-2385.188,100.33,-2383.622,6.591,58),
  streetView('城市便捷酒店',-7.876,-2038.923,-18.728,-2045.482,5.146,61),
  streetView('佳惠生活广场',-7.268,-2116.423,15.594,-2103.815,11.752,55),
  streetView('渝都百货',74.691,bijin+2.832,98.661,bijin+6.438,6.614,43),
  streetView('实验小学天桥',82.719,-1109,95.45,-1092,5.211,51,-1109),
  streetView('街心花园',-9.547,-556.88,-20.611,-539.128,2.711,58),
  streetView('树下棋局',-19.515,-552.181,-21.563,-551.173,1.888,56),
  streetView('花园健身角',-18.325,-519.264,-21.559,-515.833,2.037,54),
  streetView('县水利局',9.395,-818.236,-15.538,-821.466,6.826,52)
];
export const landmarks=[
  ['香樟路',-3293,9.34,.167,.091,57],['银杏路',-3105.45,55.53,-1.451,.133,58],
  ['红军路',-2955,-8.65,.24],['城南汽车站',-2902,9.24,-1.03,.14],
  ['民族小学',-2793.357,-9.001,-.263,.068,62],['玉柱路',-2715.86,-9.66,1.219,.094,44],
  ['塘湾桥',-2401,27.91,.25],['紫园广场',-2265.5,-8.71,-.78,.109,56],
  ['西山沟',alley.s-1.3,-8.5-westInset,-1.61,.177,66],['酉州桥',alley.s,41,-Math.PI/2-facing(alley.s),.102,54],
  ['亚伸广场',alley.s-2.16,9.18,-1.047,.22],['碧津广场',bijin+3.418,16.246,-1.665-facing(bijin+3.418),.1778,37.66],
  ['河街',bijin-43,29.63,.23,-.028,54],['碧津桥',bijin,16,1.54,.151,68],
  ['河街烙粉铺',griddle.s-.974,21.709,Math.PI/2-facing(griddle.s-.974)-.334,.023,62],
  ['县人民医院',-1391.98,9.88,-1.451,.402,70],
  ['雅浦泉',spring.s-.055,101.4,1.54955-facing(spring.s-.055),-.1051,32.43],
  ['实验小学',-1092.7,93.509,Math.PI/2-facing(-1092.7)-.051,.124,56],
  ['红卫桥',-1059,55.23,-.33,.018],['东风坝岔口',fork.s-16.802,80.671,Math.PI/2-facing(fork.s-16.802)-.743,.102,59],
  ['桃花源中学',-888.32,4.773,-Math.PI/2-facing(-888.32)+.241,.163,60],
  ['钟灵桥',-749.331,37.64,1.088,.122,56],['酉城河春色',-731.98,29.342,.014,.057,58],
  ['城北汽车站',-703,75.69,.88,.084],
  ['鲤鱼桥',-574.57,51.72,-.762,-.026,51],['河畔石阶',landing.s+landing.line,lastStone,-1.31-facing(landing.s+landing.line),.094,44],
  ['利斯卡尔',hotel.s+hotel.entry-.47,77.683,Math.PI/2-facing(hotel.s+hotel.entry-.47)-.026,.362,54],
  ['邮政局',-327,-8.92,.62,.142],['邮政桥',-259.797,48.32,-1.801,.075,54],
  ['酉州古城',-193.718,-8.017,-.023,.307,51.2]
].map(([name,s,a,angle,pitch,fov])=>({name,...cityPose(a,s,angle,pitch,fov),town:true})).concat(stops).sort((a,b)=>a.s-b.s);
export const firstTown=landmarks[0].s;
