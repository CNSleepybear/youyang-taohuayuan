// node tools/walk-test.mjs — no browser or downloaded dependencies required.
import assert from 'node:assert/strict';
import {limits,routeStart,routeEnd,track,moveOnPath,shots,gateX} from '../dayou/route.js';
import {Walker} from '../dayou/walk.js';

for(let i=routeStart*10;i<=routeEnd*10;i++){
  const p=track(i/10),[a,b]=limits(p.s);
  assert(p.x>=a && p.x<=b,'Outside walking area at '+p.s);
  const prev=track((i-1)/10);
  assert(Math.hypot(p.x-prev.x,p.y-prev.y)<.16 && Math.abs(p.yaw-prev.yaw)<.05,'Camera discontinuity at '+p.s);
}
for(const fps of [12,30,60,120]){
  const p={...shots[0]},control=new Walker(p);
  const dt=1/fps;
  for(let i=0;i<fps;i++)control.step(p,dt,0,1,false);
  assert(Math.abs((p.s-routeStart)-1.6133)<.001);
  const s=p.s;
  for(let i=0;i<fps;i++)control.step(p,dt,0,0,false);
  assert(p.s-s<.08,'Coasting after releasing W');
  assert.equal(p.fov,shots[0].fov);
  for(let i=0;i<fps*140&&p.s<routeEnd;i++){
    const d=control.step(p,dt,0,1,true);
    assert(d<=3.621*dt,'Position jumped at '+p.s);
  }
  assert.equal(p.s,routeEnd,'Stopped before pond at '+p.s);
  control.look(Math.PI/2,-.38);
  for(let i=0;i<fps;i++)control.step(p,dt,0,0,false);
  assert(Math.abs(p.yaw-Math.PI/2)<.001&&p.pitch>.37);
  const yaw=p.yaw;
  control.step(p,dt,1,0,false);
  assert(Math.abs(p.yaw-yaw)<.0001);
}
const [x,s]=moveOnPath(gateX+11,-98,0,1.7);
assert.equal(x,gateX+11);
assert(s<=-97,'Walked through the building');
console.log('PASS: route clearance, gaze, collision, release and full traversal at 12, 30, 60 and 120 Hz');

const {routes,nearestRoute}=await import('../town/journey.js');
const {landmarks}=await import('../town/plan.js');
const {passable,reconnect}=await import('../town/rejoin.js');
for(const route of Object.values(routes)){
  for(let d=route.start;d<routeStart;d+=.08){
    assert(passable(route.view(d)),route.name+' 不能通行 '+d);
  }
}
for(const pose of landmarks){
  assert(passable(pose),pose.name);
  const join=reconnect(pose,routes[nearestRoute(pose,'town')]);
  assert.notEqual(join,false,pose.name+' 找不到接续路线');
  if(join)for(let d=0;d<join.length;d+=.08)assert(passable(join.view(d)),pose.name+' 接续路线碰撞');
}
console.log('PASS: 4 town routes, '+landmarks.length+' street views and return to guided walk');

const {alley,cityPose,facing,flights,lateral,steps,rise,westInset}=await import('../town/plan.js');
for(const fps of [12,60]){
  const p=cityPose(-15-westInset,alley.s,-Math.PI/2-facing(alley.s)),walker=new Walker(p);
  const advance=(sec,dir)=>{
    for(let i=0;i<sec*fps;i++){
      walker.step(p,1/fps,0,dir,true);
      assert(passable(p));
    }
  };
  advance(8,1);
  assert(lateral(p)<-38.7-westInset&&lateral(p)>-39.1-westInset);
  assert(Math.abs(p.y-(.9+1.58+flights.length*steps*rise))<.01);
  const join=reconnect(p,routes.avenue);
  assert(join);
  for(let d=0;d<join.length;d+=.11)assert(passable(join.view(d)));
  advance(8,-1);
  assert(lateral(p)>-12-westInset&&Math.abs(p.y-2.48)<.01);
}
console.log('PASS: uphill and downhill, top landing, return to avenue');

const {tea,teaDoor,inTown,griddle,spring,breakfastTables}=await import('../town/plan.js');
for(const fps of [12,60]){
  const p={...teaDoor},walker=new Walker(p);
  for(const dir of [1,-1]){
    for(let frame=0;frame<fps*2.4;frame++){
      walker.step(p,1/fps,0,dir,true);
      assert(passable(p)&&Math.abs(p.y-2.48)<.01);
    }
    if(dir===1){
      assert(tea.a-lateral(p)>4.15&&tea.a-lateral(p)<4.46);
      for(const k of [-1,1])assert(!inTown(tea.a-1.7,tea.s+k*1.5));
      const join=reconnect(p,routes.avenue);
      assert(join);
      for(let d=0;d<join.length;d+=.06)assert(passable(join.view(d)));
    }else assert(lateral(p)>-13.9-westInset);
  }
}
console.log('PASS: tea room doorway, table and counter clearance, return to avenue');

const {bijin,bazaar,bazaarDoor,memorySpot,parked}=await import('../town/plan.js');
function verifyReturn(p,maxLength){
  const label='('+lateral(p).toFixed(2)+', '+(p.s-bijin).toFixed(2)+')';
  assert(passable(p),'Blocked starting point '+label);
  const route=routes[nearestRoute(p,'town')],r=reconnect(p,route);
  assert.notEqual(r,false,'Disconnected '+label);
  if(!r)return;
  assert(r.length<maxLength,'Excessive detour '+r.length+' '+label);
  for(let d=0;d<=r.length;d+=.025)assert(passable(r.view(d)),'Clipped when returning from '+label+' at '+d);
}
verifyReturn(bazaarDoor,36);
verifyReturn({...cityPose(54.78,bijin-56.18),past:true},64);
// The wider shot starts ten metres farther along the same quay.
verifyReturn(memorySpot,74);
// Both sides of the fence must be reachable. Check the return past the
// back stone and the narrow gap between the washing slab and the corner.
for(const side of [-1,1]){
  for(let a=94.336;a<112.821;a+=.024){
    const u=side*(a>105.26?2.067:.61);
    assert(inTown(a,spring.s+u),'Blocked well lane '+a);
  }
  for(let u=-2.06;u<2.06;u+=.026)assert(inTown(spring.a+side*2.468,spring.s+u));
}
assert(!inTown(spring.a,spring.s),'Inside Yapu spring');
for(const [t,starts] of [[spring,[[94.87,.01],[96.74,-1.98],[103.77,.57],[105.76,2.112],
  [107.37,-2.027],[107.37,2.057],[110.17,.114],[110.64,-1.795],[112.26,1.859]]],
  [griddle,[[27.64,-3.78],[27.73,-1.447],[29.71,.155],[26.64,.098]]]])for(const [a,u] of starts){
    const p=cityPose(a,t.s+u);
    assert(passable(p));
    const walk=reconnect(p,routes[nearestRoute(p,'town')]);
    assert(walk,'Cannot reach the guide '+a+' / '+u);
    for(let d=0;d<walk.length;d+=.018)assert(passable(walk.view(d)),'Clipping at '+a+' / '+u+' / '+d);
}
console.log('PASS: two sides of Yapu spring, cafe, kitchen threshold and 13 guide returns');
for(let d=22.7;d<29.71;d+=.025){
  for(const ds of [-.41,0,.251])assert(inTown(d,griddle.s+ds),'Stopped at the cafe door '+d);
  if(d>25)assert(!inTown(d,griddle.s,true),'Café still accessible in 1983');
}
for(let s=griddle.s-4;s<griddle.s;s+=.027)assert(inTown(27.727,s),'Blocked table aisle');
for(const a of breakfastTables)assert(!inTown(a,griddle.s-2.32),'Walking through a table');
assert(!inTown(25.4,griddle.s+1.41),'Walking through the griddle');
for(let z=6.12;z<131.61;z+=.034)assert(inTown(bazaar.center,bijin+z),'小商品街 '+z);
for(let z=7;z<=129;z+=6)verifyReturn(cityPose(bazaar.center,bijin+z),z<=25?48:88);
for(const [x,z] of parked)assert(!inTown(x,bijin+z),'Inside a parked vehicle');
for(const [x,z] of [[28.5,129],[56.2,23],[66.24,61.09],[63.66,27.1],[64.21,35.28],[-40.05,-6.14],[-38.23,5],[-57,-2]]){
  verifyReturn(cityPose(x,bijin+z),76);
}
const {galleryPosts}=await import('../town/plan.js');
for(const [u,d] of galleryPosts){
  assert(!inTown(-d,bijin+u),'Inside a gallery support');
  assert(inTown(-d,bijin+u-Math.sign(u)*.92),'Cannot pass beside support');
}
for(const d of [16,27,36,53])assert(!inTown(-d,bijin+.46),'Inside a median');
for(const d of [21,32,46])assert(inTown(-d,bijin+.46),'No gap in median');
console.log('PASS: both market entrances, parking court, crossings, median gaps and 1983 viewpoint');
const {flyovers,worldX}=await import('../town/plan.js');
const {deckRoad,deckPlan}=await import('../town/overpass-plan.js');
const {climb,deckHeight,stairX,rampBottom,onDeck}=await import('../town/overpass.js');
for(const f of flyovers)for(const side of [-1,1])for(const dir of [-1,1]){
  const road=deckRoad(f);
  const p=cityPose(road+side*stairX,f+dir*(rampBottom+.03));
  assert(passable(p),'Stair access at '+f);
  for(const t of deckPlan(f).stages)if(!t.n){
    assert.equal(deckHeight(f+dir*(t.start-.21),f),deckHeight(f+dir*(t.end+.21),f),'sloped platform');
  }
  function move(a,z){
    a+=road;
    const s=f+z;
    assert(climb(p,worldX(a,s)-p.x,s-p.s),'could not use stair');
    p.y=deckHeight(s,f)+1.58;
    assert(passable(p));
    assert(Math.abs(p.s-s)<.002&&Math.abs(lateral(p)-a)<.002,'blocked stair or landing');
  }
  for(let i=0;i<=65;i++)move(side*stairX,dir*(15.57-i*15.57/65));
  assert(p.deck===f&&Math.abs(p.y-8.42)<1e-3);
  for(let i=1;i<=69;i++){
    move(side*stairX*(1-2*i/69),0);
    if(i===36){
      const join=reconnect(p,road?routes.east:routes.avenue);
      assert(join,'no way off deck '+f);
      for(let d=0;d<join.length;d+=.035)assert(passable(join.view(d)),'guide crosses stair rail');
    }
  }
  for(let i=1;i<=65;i++)move(-side*stairX,-dir*i*15.68/65);
  assert(!p.deck&&Math.abs(p.y-2.48)<.001);
}
const historic={...cityPose(stairX,bijin-56-rampBottom-.17),past:true};
assert(!climb(historic,0,.4));
const yesteryear=new Walker(historic);
for(let i=0;i<120;i++)yesteryear.step(historic,1/30,0,1,true);
assert(!historic.deck&&historic.s>bijin-62);
for(const [x,z] of [[stairX,-56],[62.17,23.19],[-27,.46]]){
  assert(!inTown(x,bijin+z)&&inTown(x,bijin+z,true));
  verifyReturn({...cityPose(x,bijin+z),past:true},71);
}
console.log('PASS: '+(4*flyovers.length)+' stairs, cross-deck walk, return and 1983 ground clearance');
const {gate,archways,castings,clinic,clinicVans,hospitalA}=await import('../town/plan.js');
for(const [u] of castings)assert(!inTown(gate.a+u,gate.s-5.19),'Inside a casting');
for(const [u,r] of archways){
  for(let z=-8;z<8;z+=.033)assert(passable(cityPose(gate.a+u,gate.s+z)),'Blocked arch '+u);
  assert(!inTown(gate.a+u-r,gate.s));
  assert(!inTown(gate.a+u+r,gate.s));
}
for(let d=-9.37;d<22.55;d+=.042)assert(inTown(hospitalA(d,0),clinic.s),'Blocked clinic approach '+d);
for(const [x,u] of clinicVans)assert(!inTown(hospitalA(-x,u),clinic.s+u));
for(const [d,u] of [[34.55,.21],[21.11,-8.02],[22.4,17.98],[2.26,6.11],[-3.39,11.12],[-7.31,-6.57]]){
  verifyReturn(cityPose(hospitalA(d,u),clinic.s+u),96);
}
console.log('PASS: three arches, bronze plinths, clinic entrance, garden and vehicle clearance');
const {schools,schoolA,schoolSteps}=await import('../town/plan.js');
for(const [i,t] of schools.entries()){
  const end=[14.36,29.71,20.21][i],step=schoolSteps[i];
  const spot=(d,u)=>cityPose(schoolA(t,d,u),t.s+u);
  for(const u of [-1.92,0,1.92]){
    let prev=spot(9.27,u);
    for(let d=9.29;d<end;d+=.038){
      const p=spot(d,u);
      assert(passable(p),t.name+' blocked '+d);
      assert(p.y>=prev.y-.01&&p.y-prev.y<.075,t.name+' discontinuous tread');
      prev=p;
    }
    assert(Math.abs(prev.y-2.48-(step?step.n*step.rise:0))<.002);
    assert(!passable(spot(end+.74,u)),t.name+' gate');
    assert(!passable(spot(end-1,t.w-3)),t.name+' wall');
    verifyReturn(prev,98);
  }
}
console.log('PASS: three school entrances, nine continuous approaches and guide returns');
const {hotel,parcelOffset,orderedCrossings,plaza}=await import('../town/plan.js');
const {northDoor,doorSill,innerView}=await import('../town/bijin-plan.js');
const innerPoint=(u,d)=>cityPose(parcelOffset(plaza,u)-d,bijin+u);
const doorD=(northDoor.left+northDoor.right)/2;
let height=.77;
for(let i=0;i<=142;i++){
  const p=innerPoint(2.9-i*.1,doorD);
  assert(passable(p),'Blocked inner crossing or step at '+(p.s-bijin));
  assert(p.y>=height+1.58-1e-6&&p.y-height-1.58<.046,'Discontinuity on shop steps');
  height=p.y-1.58;
}
assert(Math.abs(height-doorSill)<1e-6);
assert(!passable(innerPoint(-11.8,doorD)));
assert(!passable(innerPoint(-9.76,northDoor.left+.28)));
for(const p of [innerPoint(-11.18,doorD),innerPoint(-8.84,doorD),cityPose(innerView.a,bijin+innerView.u)])verifyReturn(p,82);
console.log('PASS: inner crossing, three risers, recessed door, shop walls and three returns');
for(const [d,u,level] of [[96.59,hotel.entry,4],[95.31,hotel.entry-6.71,3],[117.24,28.16,0]]){
  const p=cityPose(d+parcelOffset(hotel,u),hotel.s+u);
  assert(Math.abs(p.y-2.48-.15425*level)<.037,'hotel steps');
  verifyReturn(p,75);
}
for(const k of [-1,1])for(const c of orderedCrossings){
  // The covered bridge columns stand at +/- 5.974 m on the walkways.
  const centre=c.s===bijin?5.02:5.58;
  for(let a=9.26;a<74.71;a+=.042)assert(inTown(a,c.s+centre*k),'blocked '+c.name);
}
for(const side of [-1,1]){
  for(const u of [-11.049,-6.737,-2.268,2.268,6.737,11.049]){
    assert(!inTown(42+u,bijin+side*5.974),'inside a gallery post');
    assert(inTown(42+u,bijin+side*5.974,true),'missing in 1983');
  }
  for(const u of [-8.7,-4.432,0,4.432,8.7]){
    for(let d=4.77;d<6.48;d+=.02)assert(inTown(42+u,bijin+side*d),'cannot approach the river rail');
    verifyReturn(cityPose(42+u,bijin+side*6.477),39);
  }
}
assert.equal(orderedCrossings[0].dir,0);
assert.equal(orderedCrossings.filter(c=>c.dir!==0&&c.name!=='邮政桥').length,9);
console.log('PASS: hotel approaches, ten gallery openings, both footways of all eleven crossings');
const {stairPaths,sampleStair}=await import('../town/stairwalk.js');
function treadAt(plan,s){
  const d=Math.abs(s-plan.s);
  let floor=.9;
  for(const {start,end,n,y0,y1} of plan.stages){
    if(d>start)break;
    if(d<=end){floor=y1;continue}
    return n?y0+Math.ceil(n*(start-d)/(start-end))*(y1-y0)/n:y0;
  }
  return floor;
}
for(const path of stairPaths()){
  let prev;
  for(let t=0;t<path.period;t+=.01){
    const p=sampleStair(path,t);
    if(prev)assert(Math.abs(p.y-prev.y)<.011&&Math.hypot(p.a-prev.a,p.s-prev.s)<.012);
    assert(onDeck(p.a,p.s,path.plan.s)||inTown(p.a,p.s),'left the stair');
    for(const side of [-1,1]){
      const foot=side>0?p.right:p.left;
      assert(Math.hypot(.752-foot.y,foot.z)<.752,'overextended leg');
      for(const x of [.032,.091,.15])for(const z of [-.088,.172]){
        const s=p.s+p.scale*(Math.cos(p.yaw)*(z-foot.z)-side*x*Math.sin(p.yaw));
        assert(p.y+foot.y*p.scale>=treadAt(path.plan,s)-.001,'shoe through tread '+path.plan.name);
      }
    }
    prev=p;
  }
}
console.log('PASS: ten pedestrian cycles at 100 Hz including both soles and both turns');
const {red,benches,beds}=await import('../town/hongjun-plan.js');
const {rehearsal,danceFoot}=await import('../town/dance.js');
const redPose=(x,d)=>cityPose(x+parcelOffset(red,-d),red.s-d);
for(const point of [redPose(red.a,1.12),redPose(red.a,4.54),redPose(23,1.28),
  redPose(12.28,1.82),redPose(17.172,5.861)])verifyReturn(point,49);
for(const k of [-1,1]){
  let prev=redPose(red.a+k*red.flight,9.8);
  for(let d=9.8;d>1;d-=.04){
    const q=redPose(red.a+k*red.flight,d);
    assert(passable(q)&&Math.abs(q.y-prev.y)<.018,'stage discontinuity');
    prev=q;
  }
  assert(Math.abs(prev.y-3.108)<.005);
}
assert(!passable(redPose(red.a,6.458))&&!passable(redPose(red.a,.66)),'crossed the stage edge');
for(const [a,d] of [...benches,...beds,[21.063,9.609]])assert(!inTown(a,red.s-d),'crossed park furniture');
for(const [a,d] of rehearsal)assert(inTown(a,red.s-d),'dancer outside plaza');
for(let u=0;u<8;u+=.017)for(const side of [-1,1]){
  const foot=danceFoot(u,side),next=danceFoot(u+.017,side);
  if(foot.weight>.99)assert(Math.hypot(foot.x-next.x,foot.z-next.z)<.003,'sliding shoe');
}
console.log('PASS: Hongjun Square, paired stairs, dance contacts and five podium returns');
const {terminals,fixtures}=await import('../town/plan.js');
for(const [x,z] of [[-19.721,-20.186],[-21.309,-18.629],[-23.391,-17.585],
    [-23.314,-15.753],[-21.571,-14.226],[-18.851,-10.438],[-17.761,9.283],[-21.55,21.073],
    [-23.455,21.317],[-23.577,24.433],[-19.502,18.321],[-17.728,21.44]]){
  verifyReturn(cityPose(x,-535+z),58);
}
console.log('PASS: 12 garden returns around tables, planters and exercise machines');
const {springWalk,passengers}=await import('../town/travellers.js');
for(const {a,s,kind} of fixtures){
  if(kind==='coach'||kind==='pier')assert(!inTown(a,s),'walked through '+kind);
}
for(const t of terminals){
  for(let i=0;i<1001;i++){
    const waiting=[];
    passengers(t,i/25,(a,s,angle,id,pose)=>{
      assert(inTown(a,s),'passenger outside '+t.name);
      const pair=[[a,s]];
      if(pose==='travel'||pose==='wait')pair.push([a+.376*Math.cos(angle)+.034*Math.sin(angle),s-.376*Math.sin(angle)+.034*Math.cos(angle)]);
      for(const [x,z] of pair){
        assert(inTown(x,z),'bag outside '+t.name);
        for(const [b,u] of waiting)assert(Math.hypot(x-b,z-u)>.539,'passengers overlap '+t.name);
      }
      waiting.push(...pair);
    });
  }
  for(const u of [-21,-13,-8.841,-4,.93,6.1,9.351,14,21]){
    const x=t.road+t.side*(t.d+9.62)+parcelOffset(t.canopy,u);
    verifyReturn(cityPose(x,t.s+u),62);
  }
}
springWalk((x,s)=>assert(inTown(x,s),'off the promenade'));
console.log('PASS: 18 terminal returns, eight columns, passengers and luggage, photo stops');
const {avenueside}=await import('../town/avenue-plan.js');
let courts=0;
for(const t of avenueside){
  const at=(d,u)=>cityPose(t.road+t.side*d+parcelOffset(t,-u*t.side),t.s-u*t.side);
  const check=(d,u)=>{
    const p=at(d,u);
    verifyReturn(p,84);courts++;
  };
  if(t.form==='comfort'){
    for(const [d,u] of [[11.111,-15.519],[11.507,1.334],[12.213,10.31],[18.47,14.019],
      [27.535,15.727],[36.432,17.183],[22.717,11.456]])check(d,u);
    for(const d of [14.317,18.496,22.755,26.638])assert(!passable(at(d,12.621)),'pot on the lane');
    assert(!passable(at(15.217,9.431)),'inside the glass return');
  }
  if(t.form==='estate'){
    const c=t.name==='酉州花园'?-1.79:0;
    for(const d of [-1.38,.65,3.09])check(t.face+d,c+1.52);
    assert(!passable(at(t.face+3,c-.17)),t.name+' gatehouse');
  }
  if(t.form==='terrace'){
    for(const u of [-28.01,-17.5,-.613,16.74,29.47])check(16.27,u);
    for(const u of [-23,11.1,17.55,24.11])assert(!passable(at(13.031,u)),'through the planting bed');
  }
  if(t.form==='public'){
    const center=({法院:0,供电:3.916,水利:0,党校:-2.311,人社:1.534})[t.name];
    for(const u of [-3.187,0,3.187])check(t.face-5.462,center+u);
  }
  if(t.form==='shop'){
    for(const u of [-9.496,-7.743,-6.07])check(t.face+1.034,u);
    assert(!passable(at(t.face-.26,.8)),t.name+' window');
  }
}
console.log('PASS: '+courts+' shops, estate gates and public forecourt returns');

const {inn,hostel,arches,carParks}=await import('../town/inn-plan.js');
const estatePose=(t,x,u)=>cityPose(x+parcelOffset(t,u),t.s+u);
const {entryPoint,store,liftStops,liftHeight}=await import('../town/trading-plan.js');
for(let mm=-20;mm<=20;mm++)for(const a of [12,13.52,14.89,16.57]){
  assert(passable(cityPose(a,store.s+store.south+mm*.001)),'Seam between shopping centre and crossing');
}
for(let i=0;i<11;i++)assert(Math.abs(liftStops[Math.min(i,10-i)]-liftHeight(i*5.8,0))<1e-6);
for(let f=-13.25;f<2.71;f+=.033)assert(passable(estatePose(store,...entryPoint(f,0))),'mall aisle blocked '+f);
for(const f of [2.09,-1.78,-4.26,-6.12,-7.198,-9.13])verifyReturn(estatePose(store,...entryPoint(f,0)),61);
for(const k of [-1,1]){
  for(const f of [store.door,-2.1,-.346])assert(!passable(estatePose(store,...entryPoint(f,k*1.718))));
  verifyReturn(estatePose(store,...entryPoint(-4.27,k*2.485)),67);
}
for(const [t,x,u] of carParks)assert(!passable(estatePose(t,x,u)),'parked car in lane');
for(const [x,u] of arches)assert(!passable(estatePose(inn,x,u)),'bollard on hotel forecourt');
for(const u of [-17.163,-11.23,inn.z-1,inn.z+.03,inn.z+1.172,inn.z+6.378]){
  verifyReturn(estatePose(inn,inn.x,u),72);
}
for(const x of [-10.791,-18.356,-24.69,-32.81,-34.688])verifyReturn(estatePose(hostel,x,-.654),78);
for(const k of [-1,1])for(const y of [2.19,4.936]){
  assert(!passable(estatePose(inn,inn.x+k*2.163,inn.z+y)),'hotel column');
}
for(const u of [-.05,.06]){
  assert(passable(estatePose(inn,inn.x,inn.z+u)),'sliding door');
  assert(!passable(estatePose(inn,inn.x+1.62,inn.z+u)),'sliding door side panel');
}
console.log('PASS: hotel entrance, desk and lane, 11 returns and 21 obstructions');

const {landing:t,lookoutPath,stoneX,stoneY,stoneZ,platform,low,inlet,inletLevel,cheek}=await import('../town/landing.js');
for(let s=t.lo;s<t.hi;s+=.025)for(const x of [-.69,0,.78]){
  assert(inTown(lookoutPath(s)+x,s),'Riverside flower bed at '+s);
}
for(let a=9.33;a<30;a+=.02){
  assert(inTown(a,t.s),'Kiosk entrance or steps blocked at '+a);
  assert(inTown(a,stoneZ(0)),'Downriver flight blocked at '+a);
}
for(let i=0;i<t.count;i++){
  const p=cityPose(t.top+t.tread*(i+.6),t.s);
  assert(Math.abs(p.y-1.58-(.9-t.rise*(i+1)))<.004,'Riser mismatch '+i);
}
assert(Math.abs(cityPose(platform+.17,t.s).y-1.58-low)<.01);
for(let i=0;i<inlet.count;i++){
  const x=inlet.top+(i+.6)*inlet.tread,z=t.s+t.line;
  const p=cityPose(x,z);
  assert(Math.abs(p.y-1.58-low+inlet.rise*(i+1))<.005,'Inset riser '+i);
  for(const dir of [-1,1])assert(!inTown(x,z+dir*inlet.half),'Exposed jamb '+i);
  verifyReturn(p,48);
}
assert(Math.abs(cityPose(t.toe,t.s+t.line).y-1.58-inletLevel)<.001);
for(let x=t.top+.06;x<29.8;x+=.08){
  const edge=t.s+cheek(x);
  assert(inTown(x,edge-.71)&&!inTown(x,edge)&&inTown(x,edge+.71),'Splayed bank '+x);
}
verifyReturn(cityPose(28.51,t.s+cheek(28.51)-.83),48);
for(let i=0;i<t.stones;i++){
  const p=cityPose(stoneX(i),stoneZ(i));
  assert(Math.abs(p.y-1.58-stoneY(i))<.004,'Footstep height '+i);
  assert(!inTown(stoneX(i),stoneZ(i)+.82));
  verifyReturn(p,48);
}
for(const u of [-8.22,1.41,10.367])verifyReturn(cityPose(29.58,t.s+u),42);
assert(!inTown(stoneX(t.stones),stoneZ(t.stones)),'Cannot walk into the channel');
console.log('PASS: riverside promenade, kiosk, 26 + 5 risers, 13 exposed stones and returns');

const {branches,sideA,sideS,sideY,fork,corners}=await import('../town/branch-plan.js');
for(const t of branches){
  for(const k of [0,-1,1]){
    const walk=d=>cityPose(sideA(t,d),sideS(t,d)+k*(t.lane+.855));
    for(let d=6.63;d<t.end;d+=.047){
      const p=walk(d);
      assert(passable(p),'Blocked spur '+t.id+' at '+d);
      assert(Math.abs(p.y-sideY(t,d)-1.58-(k?.13:0))<.002,'Floating above spur '+t.id);
    }
    for(const d of [14.6,28.19,t.end-.21])verifyReturn(walk(d),t.end+35);
  }
  assert(!inTown(sideA(t,t.end+.4),sideS(t,t.end+.4)),'Road beyond extent '+t.id);
}
for(const [d,u] of corners)assert(!inTown(sideA(fork,d),sideS(fork,d)+u),'Dongfengba fixture');
console.log('PASS: five side roads, three grades per approach and 45 guide returns');


