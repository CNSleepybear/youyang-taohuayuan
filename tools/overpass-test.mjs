// Check actual triangles as well as the independently generated walkable
// surface. All distances here are model metres, not surveyed clearances.
import assert from 'node:assert/strict';
import {Blocks} from '../town/mesh.js';
import {flyover} from '../town/footbridge.js';
import {flyovers,deckPlan,stairX,top,deckHeight} from '../town/overpass-plan.js';
import {cityPose,bend,pavement,worldX} from '../town/plan.js';
import {routes,nearestRoute} from '../town/journey.js';
import {passable,reconnect} from '../town/rejoin.js';
import {Life} from '../town/life.js';
import {sampleStair,stairPaths,stairPeople} from '../town/stairwalk.js';
import {trip,below,traverse} from './overpass-walk.js';

function triangles(f){
  const b=new Blocks(),bins=new Map();
  flyover({b,far:false},f);
  const {pos,indices}=b;
  const vertex=k=>[pos[k*3],pos[k*3+1],-pos[k*3+2]];
  const bin=(x,z)=>Math.floor(x)*128+Math.floor(z-f);
  for(let i=0;i<indices.length;i+=3){
    const t=indices.slice(i,i+3).map(vertex);
    const xx=t.map(v=>v[0]),zz=t.map(v=>v[2]);
    for(let x=Math.floor(Math.min(...xx));x<=Math.max(...xx);x++){
      for(let z=Math.floor(Math.min(...zz)-f);z<=Math.max(...zz)-f;z++){
        const k=x*128+z;
        if(!bins.has(k))bins.set(k,[]);
        bins.get(k).push(t);
      }
    }
  }
  // Intersect a vertical ray with rendered faces at this lateral station.
  return (a,s)=>{
    const x=worldX(a,s),hits=[];
    for(const [[x0,y0,z0],[x1,y1,z1],[x2,y2,z2]] of bins.get(bin(x,s))||[]){
      const ax=x1-x0,az=z1-z0,bx=x2-x0,bz=z2-z0;
      const den=ax*bz-bx*az;
      if(Math.abs(den)<1e-9)continue;
      const u=((x-x0)*bz-(s-z0)*bx)/den,v=((s-z0)*ax-(x-x0)*az)/den;
      if(u>=-1e-8&&v>=-1e-8&&u+v<=1.00000001)hits.push(y0+u*(y1-y0)+v*(y2-y0));
    }
    return hits;
  };
}

let treads=0,rests=0,overhead=0,returns=0,points=0,minClearance=Infinity;
const both=[-1,1];
for(const f of flyovers){
  const {name,road,edge,stages,limit}=deckPlan(f);
  const surface=triangles(f);
  for(let i=-28;i<=28;i++)for(let j=-10;j<=10;j++){
    const a=road+i*.2,s=f+j*edge/10,hit=surface(a,s);
    assert(hit.length,name+' missing deck');
    if(Math.abs(s-f)<limit)assert(Math.abs(Math.max(...hit)-top)<.011,name+' obstruction on deck '+[i,j]);
    const clearance=Math.min(...hit)-pavement(a,s);
    minClearance=Math.min(clearance,minClearance);
    assert(clearance>=4.5,name+' road clearance '+clearance);
    overhead++;
  }
  function join(a,d){
    const p={...cityPose(a,f+d),deck:f,y:deckHeight(f+d,f)+1.58};
    assert(passable(p));
    const route=routes[nearestRoute(p,'town')];
    const back=reconnect(p,route);
    const where=name+' return '+[a,d];
    assert(back&&back.length>1,where);
    let prev=back.view(0),left=false;
    for(let j=1;j<=Math.ceil(back.length/.047);j++){
      const sample=back.view(Math.min(j*.047,back.length));
      assert(passable(sample),where+' obstructed at '+[sample.x-bend(sample.s),sample.s]);
      assert(!left||!sample.deck,where+' returned upstairs');
      if(!sample.deck)left=true;
      assert(Math.hypot(prev.x-sample.x,prev.s-sample.s)<.06&&Math.abs(prev.y-sample.y)<.131,where+' discontinuity');
      prev=sample;points++;
    }
    assert(left,where);returns++;
  }
  for(const side of both)for(const dir of both){
    const a=road+stairX*side;
    for(const stage of stages){
      const {start,end,n,y0,y1}=stage;
      for(let i=0;i<(n||1);i++){
        const s=f+dir*(start-(i+.5)*(start-end)/(n||1)),y=n?y0+(y1-y0)*(i+1)/n:y1;
        for(const u of [-.426,0,.426]){
          const floor=Math.max(...surface(a+u,s));
          assert(Math.abs(floor-y)<.012,name+' tread at '+[a+u,s,y]+' actual '+floor);
        }
        if(n)treads++;else rests++;
      }
      join(a+.357*side,(start+end)*dir/2);
    }
    // Walk the deck near the guardrail and rejoin from both end landings.
    join(road+side*9.21,dir*(limit-.036));
    join(road+side*.11,dir*(limit-.034));
    for(let j=-63;j<=63;j++){
      const s=f+j*.25;
      const hit=surface(road+side*9.3,s);
      if(hit.length)assert(Math.min(...hit)-pavement(road+side*9.3,s)>2.2,name+' footpath');
    }
  }
}
assert.equal(treads,720);
console.log('PASS geometry',{treads,rests,overhead,minClearance,returns,points});

const life=new Life(null,{uni:{}});
life.put=life.model=()=>{};life.light={draw(){},stamp(){}};
life.range=44;life.detail=0;
let time=0;
function draw(p,dt){
  life.bodies.length=0;
  life.traffic(p,dt,time+=dt);
}
for(const [hz,offset] of [[12,-.318],[20,.327],[30,0],[60,-.173]]){
  let trips=0,under=0,frames=0,vehiclesBelow=0;
  for(const f of flyovers)for(const side of both)for(const dir of both){
    const paths=[...both.map(end=>trip(f,side,dir,end,offset)),below(f,side,dir)];
    for(const path of paths)for(const fast of [false,true]){
      const result=traverse(path,{life,draw,hz,fast});
      frames+=result.frames;vehiclesBelow+=result.vehiclesBelow;
      if(path.under)under++;else trips++;
    }
  }
  assert(vehiclesBelow>0);
  console.log('PASS',hz+' Hz',{trips,under,frames,vehiclesBelow});
}

// Follow the middle of each stair through head-on encounters. Vary gait
// and phase independently of the traffic runs along the sides above.
const visible=new Set(),paths=stairPaths();
let clock=0,near=0,closest=Infinity,passes=0;
const encounter=(p,dt)=>{
  const eye={a:p.x-bend(p.s),s:p.s,y:p.y};
  visible.clear();clock+=dt;
  stairPeople(clock,eye,45,(_,id)=>visible.add(id));
  for(const path of paths){
    if(Math.abs(p.s-path.plan.s)>21)continue;
    const q=sampleStair(path,clock);
    const d=Math.hypot(worldX(q.a,q.s)-p.x,q.s-p.s,q.y+1.58-p.y);
    if(d<1.1){
      near++;closest=Math.min(closest,d);
      assert(visible.has(path.id),path.plan.name+' missing walker at '+clock);
    }
  }
};
const pedestriansOnly={clear:()=>true};
for(const hz of [12,18,24,30,60])for(const fast of [false,true]){
  for(const f of flyovers)for(const side of both)for(const dir of both){
    for(const path of [trip(f,side,dir,1),trip(f,side,dir,-1),below(f,side,dir)]){
      traverse(path,{life:pedestriansOnly,draw:encounter,hz,fast});passes++;
    }
  }
}
assert(near>5000&&closest>.37);
console.log('PASS centre line',{passes,near,closest});
