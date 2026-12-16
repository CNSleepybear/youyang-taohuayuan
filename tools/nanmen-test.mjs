// Real journey interpolation and vehicle simulation. No GPU required.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {nanmenWalk as walk} from '../town/nanmen-walk.js';
import {routes} from '../town/journey.js';
import {passable,reconnect} from '../town/rejoin.js';
import {gate,worldX,lateral} from '../town/plan.js';
import {Life} from '../town/life.js';
import {district} from '../town/town.js';
import {PAVE} from '../town/mesh.js';
import {decodeKit} from '../town/kit.js';
import {track,routeStart,moveOnPath} from '../dayou/route.js';

// Read the actual 13 road markings from the wet batch, independently of
// route control points. Test the player centre for the entire paved crossing.
const packed=gunzipSync(readFileSync(new URL('../town/street.bin.gz',import.meta.url)));
const kit=decodeKit(packed.buffer.slice(packed.byteOffset,packed.byteOffset+packed.length));
const {position,detail}=district(-4,{kit},false,false).userData.floor.geometry.attributes;
const stripes=[];
for(let i=0;i<position.count;i++){
  const s=-position.getZ(i),a=lateral({x:position.getX(i),s});
  if(detail.getX(i)!==PAVE.mark||Math.abs(a)>5.8||s< -258||s> -254)continue;
  stripes.push(s);
}
assert.equal(stripes.length,13*4);
const edges=[Math.min(...stripes),Math.max(...stripes)];
const mid=(edges[0]+edges[1])*.5;
assert(Math.abs(edges[1]-edges[0]-2.65)<.002);
function crossing(name,at,from,to){
  let first=Infinity,last=-Infinity,worst=0;
  for(let t=from;t<to;t+=.01){
    const p=at(t),a=lateral(p);
    if(Math.abs(a)>6.1)continue;
    first=Math.min(a,first);last=Math.max(a,last);
    worst=Math.max(worst,Math.abs(p.s-mid));
  }
  assert(first< -6&&last>6&&worst<.04,name+' crossing '+[first,last,worst]);
}
crossing(walk.name,walk.view,0,walk.stops[2].time);
for(const [i,s] of walk.stops.entries()){
  const p=walk.view(s.time);
  assert.equal(p.stage,i);
  assert(Math.abs(p.walked-s.distance)<.001);
  assert(Math.abs(p.pitch-s.look[1])<.001);
  assert(Math.abs(Math.sin(p.yaw-s.look[0]))<.001);
  const link=reconnect(p,routes.east);
  assert.notEqual(link,false,s.name);
}
let topSpeed=0,topTurn=0,topPitch=0;
for(let i=1;i<=walk.duration*120;i++){
  const p=walk.view((i-1)/120),q=walk.view(i/120);
  const x=q.x-p.x,s=q.s-p.s;
  assert(passable(q),'Blocked at '+i);
  const [u,v]=moveOnPath(p.x,p.s,x,s);
  assert(Math.hypot(u-q.x,v-q.s)<.001,'Contact at '+i);
  const speed=Math.hypot(x,s)*120,turn=Math.abs(Math.atan2(Math.sin(q.yaw-p.yaw),Math.cos(q.yaw-p.yaw)))*120;
  topSpeed=Math.max(topSpeed,speed);topTurn=Math.max(topTurn,turn);
  topPitch=Math.max(topPitch,Math.abs(p.pitch-q.pitch)*120);
  if(Math.abs(q.s-gate.s)<gate.z)assert(Math.abs(lateral(q)-gate.a)<.001);
  if(q.stage===5)assert(q.walked<=walk.length+.001);
}
assert(topSpeed<1.625&&topTurn<1.03&&topPitch<.21,JSON.stringify({topSpeed,topTurn,topPitch}));
const end=walk.view(walk.duration),connection=track(routeStart);
assert(Math.hypot(end.x-connection.x,end.s-connection.s)<.01);
console.log('Seven stops',walk.length.toFixed(2),'m',walk.duration.toFixed(3),'s',topSpeed,topTurn,topPitch);
for(const [id,route] of Object.entries(routes)){
  crossing(id,route.view,-285,-231);
  let prev;
  for(let i=-2360;i<=-1380;i++){
    const z=i/10,d=route.project({x:worldX(gate.a,z),s:z});
    const p=route.view(d);
    if(prev)assert(Math.abs(p.pitch-prev.pitch)<.003,id+' pitch discontinuity at '+z);
    if(z>=-207&&z<=-190){
      // Roof at the front, feet at the portal. Allow for the nearest wing.
      assert(p.pitch+Math.PI*p.fov/360>Math.atan2(16.92-p.y,gate.s-2-z)+.01);
      assert(p.pitch-Math.PI*p.fov/360<Math.atan2(.9-p.y,gate.s-4.32-z)-.025);
    }
    if(z>=-177&&z<=-170)assert(p.pitch<.06);
    prev=p;
  }
}
console.log('PASS 4 approaches, central passage, seven reconnects and plaza endpoint');
const rounds=+(process.env.ROUNDS||1);
let trips=0,frames=0,longest=0,stops=0;
for(let seed=0;seed<rounds;seed++){
  const hz=[12,20,30,60,15][seed%5],dt=1/hz;
  const life=new Life(null,{uni:{}});
  life.put=life.model=()=>{};life.light={draw(){},stamp(){}};
  life.range=65;life.detail=0;
  let t=0;
  for(let j=0;j<seed*hz*9.72;j++)life.traffic({x:0,s:0},dt,t+=dt);
  for(const speed of [1,1.5,2,4,8,.65]){
    let clock=0,wait=0,p=walk.view(0);
    life.bodies.length=0;
    while(clock<walk.duration){
      const next=Math.min(walk.duration,clock+dt*speed),q=walk.view(next);
      if(life.guideClear(p,q)){p=q;clock=next;wait=0}
      else{
        if(!wait)stops++;
        wait+=dt;
        assert(wait<45,'Stalled '+[seed,hz,speed,t,lateral(p),p.s]);
      }
      longest=Math.max(longest,wait);
      life.bodies.length=0;
      life.traffic(p,dt,t+=dt);
      assert(life.clear(p.x,p.s),'Overlap '+[seed,hz,speed,t,lateral(p),p.s]);
      frames++;
    }
    trips++;
  }
}
console.log('PASS',trips,'trips',frames,'traffic frames',stops,'waits, longest',longest.toFixed(3),'seconds');
