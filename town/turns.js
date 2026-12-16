// Local cars use the lane closest to the river. At opposite ends of a
// district they take two one-way bridges in the published directions.
// A single distance variable runs over both straights and four tangential
// arcs. There is no cut or respawn at either end of a bridge.
import {bend,crossings,east,facing,south,postalLane} from './plan.js';
import {walkStart,redPhase,brakeAt,phases} from './transit.js';
import {TAU} from '../dayou/mesh.js';

const wrap=(x,n)=>x-Math.floor(x/n)*n;
export const flowPhase=id=>phases.includes(id)?0:id===4?16:id===10?11:5;
export const crossingPhase=(time,id,delay=0)=>redPhase(time-flowPhase(id)-delay,id);

// On the river footpaths the pedestrian opening follows the flow of traffic
// across the bridge. On the main street it follows the actual countdown.
export function walkDelay(id,k){
  if(k!==2&&k!==3)return 0;
  const forward=crossings[id].dir>0;
  return (k===2)===forward?4:8;
}

function addStops(stops,entry,turn,run,r,id,offset){
  const start=entry+turn;
  const exit=start+run;
  const positive=crossings[id].dir>0;
  const first=27.82,second=56.33;
  const middle=a=>start+(positive?a:east-a)-offset-r;
  const edge=id===8?postalLane(offset):2.29;
  stops.push(
    {id,d:entry-(14.96-r+edge),delay:0,clear:25.9},
    {id,d:middle(first)-4.57,delay:walkDelay(id,2),clear:9.8},
    {id,d:middle(second)-4.57,delay:walkDelay(id,3),clear:9.8},
    {id,d:exit-4.74,delay:0,clear:turn+19-r+edge}
  );
}

// The outside and centre lanes turn over the Postal Bridge as before. Its
// westbound carriageway also has to yield to pedestrians at both banks.
export function postalStops(offset,total){
  const r=10-offset*.6,turn=r*Math.PI*.5,run=east-offset*2-r*2;
  const list=[];
  addStops(list,total-turn*2-run,turn,run,r,8,offset);
  return list;
}
export function circuit(lower,upper){
  const offset=3.84,opp=east-offset;
  const r=upper===8?10-offset*.6:8.342;
  const bottom=lower<0?south-54+offset*.69:crossings[lower].s-2.29;
  const top=crossings[upper].s+(upper===8?postalLane(offset):2.29);
  const run=opp-offset-r*2,down=top-bottom-r*2,turn=r*Math.PI/2;
  const half=down+turn*2+run,total=half*2;
  function point(distance){
    const d=wrap(distance,total),back=d>=half;
    let t=d%half,x,s,angle=0;
    if(t<down){x=offset;s=top-r-t}
    else if((t-=down)<turn){
      angle=t/r;
      x=offset+r-r*Math.cos(angle);s=bottom+r-r*Math.sin(angle);
    }else if((t-=turn)<run){
      angle=Math.PI*.5;
      x=offset+r+t;s=bottom;
    }else{
      const phi=(t-run)/r;
      angle=Math.PI*.5+phi;
      x=opp-r+r*Math.sin(phi);s=bottom+r-r*Math.cos(phi);
    }
    const a=back?east-x:x;
    if(back)s=top+bottom-s;
    // dy/ds on the graded centreline matters when turning at a bend.
    const theta=(back?TAU:Math.PI)-angle;
    const cos=Math.cos(theta);
    const yaw=Math.atan2(Math.sin(theta)+Math.tan(facing(s))*cos,cos);
    return {a,s,x:a+bend(s),yaw};
  }
  const stops=[];
  if(lower>=0)addStops(stops,down,turn,run,r,lower,offset);
  addStops(stops,down+half,turn,run,r,upper,offset);
  return {offset,lower,upper,local:true,point,stops,down,half,turn,run,total};
}

export function districtTraffic(){
  const result=[];
  for(const [lo,hi,n,rate] of [[-1,10,4,6.99],[9,0,6,7.36],[1,2,8,7.86],[3,4,10,8.1],[5,6,8,7.72],[7,8,8,7.46]]){
    const lane=circuit(lo,hi);
    const {total,run,turn}=lane;
    const list=[];
    for(let i=0;i<n;i++){
      const jitter=Math.sin(i*39.172+hi*.78)*6.01;
      let d=total*(i+.73)/n+jitter;
      let model=[0,3,5,1,0,2,1,3,4,5][(i+hi)%10];
      if(hi===4&&i===n-1){d=total-17.11;model=0}
      if(hi===4&&i===n-2){d=total-turn-run*.5-18.51;model=1}
      if(hi===6&&i===n-1){d=total-turn-run*.5;model=0}
      if(hi===2&&i===0){d=lane.down+turn+run*.463-16.8;model=3}
      list.push({d:wrap(d,total),v:0,model});
    }
    result.push({...lane,rate,list});
  }
  return result;
}

// Advance to a red signal only when there is room beyond the zebra. The
// stopping line is measured from the car centre, in lane arc length.
export function turnSpeed(lane,car,time,gap){
  let limit=Infinity;
  for(const stop of lane.stops){
    const bias=car.model>=6?2.53:0;
    const z=wrap(stop.d-car.d-bias+.12,lane.total)-.12;
    if(z>31)continue;
    if(z>=0&&z<18&&gap<z+stop.clear+bias*2)limit=Math.min(limit,z*.76);
    const phase=crossingPhase(time,stop.id,stop.delay);
    if(phase<brakeAt||phase<walkStart&&z<car.v*.72)continue;
    limit=Math.min(limit,Math.max(0,z)*.69);
  }
  return limit;
}

export function alignAtStart(lane){
  for(const car of lane.list){
    for(const stop of lane.stops){
      const phase=crossingPhase(0,stop.id,stop.delay);
      if(phase<brakeAt)continue;
      const bias=car.model>=6?2.53:0;
      const over=wrap(car.d-stop.d+bias,lane.total);
      if(over<stop.clear+2*bias)car.d=wrap(car.d-over,lane.total);
    }
  }
  lane.list.sort((a,b)=>a.d-b.d);
}

