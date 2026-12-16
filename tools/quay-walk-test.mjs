// The west stair, the deck, and the street below occupy the same map cells.
// Verify layer transitions, passing and control handoff separately.
import assert from 'node:assert/strict';
import {quayWalk as walk} from '../town/quay-walk.js';
import {deckPlan,deckHeight,top,rampBottom} from '../town/overpass-plan.js';
import {climb} from '../town/overpass.js';
import {moveOnPath} from '../dayou/route.js';
import {passable,reconnect} from '../town/rejoin.js';
import {nearestRoute,routes} from '../town/journey.js';
import {stairPaths,sampleStair} from '../town/stairwalk.js';
import {bijin,lateral,pavement,worldX} from '../town/plan.js';

assert.equal(walk.stops.length,5);
const deck=bijin-56,plan=deckPlan(deck);
const heading=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
const space=(a,b)=>Math.hypot(a.x-b.x,a.s-b.s,a.y-b.y);
const close=(a,b,e=.0001)=>assert(Math.abs(a-b)<e,String([a,b]));
for(const [i,stop] of walk.stops.entries()){
  const p=walk.view(stop.time);
  assert.equal(p.stage,i);assert.equal(!!p.deck,i===1);
  close(p.walked,stop.distance);
  close(p.y,i===1?top+1.58:2.48);
  assert(passable(p));
  assert.equal(heading(p.yaw,walk.view(stop.time+2.2).yaw),0);
}
const stairs=stairPaths().filter(t=>t.plan.s===deck);
assert.equal(stairs.length,2);
const actors=[];
for(const path of stairs){
  for(let t=0;t<path.period;t+=.036){
    const p=sampleStair(path,t);
    actors.push({x:worldX(p.a,p.s),s:p.s,y:p.y+1.58});
  }
}
const seen=new Set();
let minPassing=Infinity,passes=0,travel=0,frames=0,turn=0,peak=0,grade=0;
for(const hz of [12,30,60,120]){
  let on=0,off=0,p=walk.view(0),len=0;
  const total=Math.ceil(walk.duration*hz);
  for(let i=1;i<=total;i++){
    const t=Math.min(i/hz,walk.duration),q=walk.view(t);
    assert(passable(q),'Not passable at '+t);
    const a=lateral(q),d=Math.abs(q.s-deck);
    close(q.y-1.58,q.deck?deckHeight(q.s,q.deck):pavement(a,q.s));
    assert(q.walked>=p.walked);
    const step=space(q,p);
    len+=step;
    turn=Math.max(turn,heading(p.yaw,q.yaw)*hz);
    peak=Math.max(peak,step*hz);
    grade=Math.max(grade,Math.abs(p.y-q.y)*hz);
    if(q.deck&&!p.deck)on++;
    if(p.deck&&!q.deck)off++;
    if(q.deck){
      assert.equal(q.deck,deck);
      assert(d<=rampBottom);
      for(const f of plan.stages){
        if(!f.n||d>f.start||d<f.end)continue;
        const n=Math.min(f.n-1,Math.floor(f.n*(f.start-d)/(f.start-f.end)));
        seen.add([Math.sign(a),f.y0,n].join('/'));
      }
    }
    if(hz===60&&d<19&&Math.abs(a)<9.4){
      for(const c of actors){
        if(Math.abs(c.x-q.x)>1.6||Math.abs(c.s-q.s)>1.6)continue;
        minPassing=Math.min(minPassing,space(c,q));passes++;
      }
    }
    p=q;frames++;
  }
  close(len,walk.length,.04);
  travel=len;
  assert.equal(on,1);assert.equal(off,1);
}
assert.equal(seen.size,72);
assert(minPassing>.648&&passes>50000);
assert(grade<.54&&turn<1.04&&peak<1.51);
console.log('PASS',walk.name,{travel,duration:walk.duration,frames,treads:seen.size,turn,peak,grade,minPassing,passes});

// Reproduce the planar deltas with the same two collision handlers as
// free walking. In particular, do not set the deck flag in this replay.
let manual=0;
for(const hz of [24,60]){
  const p=walk.view(0);
  for(let i=1;i<=Math.ceil(walk.duration*hz);i++){
    const q=walk.view(i/hz),dx=q.x-p.x,ds=q.s-p.s;
    if(!climb(p,dx,ds))[p.x,p.s]=moveOnPath(p.x,p.s,dx,ds);
    assert.equal(p.deck,q.deck,'Layer transfer at '+i/hz);
    close(p.x,q.x,.00025);close(p.s,q.s,.00025);
    manual++;
  }
}
console.log('PASS manual movement',manual,'frames');

const sweep=process.argv.includes('--sweep');
let handoffs=0,stairsDown=0,checks=0;
for(let t=0;t<=walk.duration;t+=sweep?.219:1.27){
  const p=walk.view(t),r=routes[nearestRoute(p,'town')],link=reconnect(p,r);
  assert.notEqual(link,false,'No route from '+t);
  if(!link)continue;
  assert(link.length<52,'Unexpected detour at '+[t,link.length]);
  let descended=!p.deck;
  for(let d=0;d<link.length;d+=sweep?.018:.047){
    const q=link.view(d);
    assert(passable(q),'Blocked return from '+[t,d,lateral(q),q.s-bijin]);
    assert(!(descended&&q.deck),'Went back upstairs');
    if(!q.deck)descended=true;
    checks++;
  }
  const end=link.view(link.length);
  assert(descended&&!end.deck&&passable(end));
  handoffs++;if(p.deck)stairsDown++;
}
assert(handoffs>95&&stairsDown>32);
console.log('PASS return to long tour',{handoffs,stairsDown,checks});
