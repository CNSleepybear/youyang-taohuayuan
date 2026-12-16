import {clamp,smooth,rng} from '../dayou/mesh.js';
import {store,comfort,hallPosition} from './trading-plan.js';
import {inn,hostel} from './inn-plan.js';
import {red} from './hongjun-plan.js';
import {landing} from './landing.js';
import {parcelOffset,tea,griddle,spring,alley,bijin,bazaar,sites,fixtures,lateral,worldX} from './plan.js';

const sounds=['cup','pour','kettle','tiles','sill','spout','sparrows','fan','coach','tyres','dining','morning'];
const single=new Set(['cup','pour','coach','sparrows']);
const stalls=[[22.44,store.s-15.18],[store.x+2.522,store.s-5.522],[27.59,griddle.s-2.32],[-16,bijin-12],[-38.4,bijin+9.4],[25.3,bijin+13.8],[20.5,bijin+53.4],
  [25.28,bijin+96.6],[-35,alley.s+8.16],[-63,alley.s+6.3],[11.4,alley.s+21.2]];
const fans=[[-18.55,comfort.s+10.691],[-25.85,comfort.s+18.951],[12.03,store.s-2.316],[-18.617,hostel.s-5.084],[-25.117,hostel.s-5.084],[-41.527,hostel.s-.913],
  [14.209,inn.s-19.469],[inn.x+1.081,inn.s+inn.z+7.56],[25.684,griddle.s+2.195],[-16.75,bijin+18.3],[24.9,bijin+28.5],[20.36,bijin+74.3],[-44.5,bijin-9.4],
  [-22,alley.s-8.4],[11.23,alley.s+32.08],[58.88,bijin-31.7]];
for(const site of sites){
  if(site.kind==='station'||site.kind==='school')stalls.push([site.road+site.side*11.21,site.s-14.7]);
  if(site.kind==='clinic'||site.kind==='station')fans.push([site.road+site.side*(10.87+site.d),site.s+11.1]);
}
for(const o of fixtures)if(o.kind==='vendor')stalls.push([o.a,o.s]);
const trees=fixtures.filter(o=>o.kind==='tree'||o.kind==='willow').filter((_,i)=>i%3===0).map(o=>[o.a,o.s]);
trees.push([14.182,landing.s+11.03],[26.66,landing.s-16.32],[-20,-188],[-2,-196],[-52.3,alley.s+12.31],[-14,bijin-23.1],[25.3,bijin-17.12]);
const drains=[[spring.a+1.056,spring.s+.661],[41.93,landing.s-6.89],[30.81,landing.s+7.14],[29.93,bijin-16.1],[53.71,bijin+32.1],[29.88,bijin+90.4]];
for(const a of [29.98,54.01])for(let s=-3301.5;s< -215;s+=67.7)drains.push([a,s]);
const eaves=[[-19.52,comfort.s+12.66],[14.19,store.s-12.925],[landing.x+2.67,landing.s],[tea.a+.1,tea.s],[-25,alley.s-8.15],[-17,bijin+11.38],[-41,bijin-9.54],
  [36,bijin-5.61],[48,bijin+5.61],[-8.5,-178.44]];
for(let s=bazaar.lo+3;s<bazaar.hi;s+=12)eaves.push([25.19,s],[20.38,s+5.7]);
for(const a of [-10.4,10.4,25.1,58.8,73.3,94.7]){
  for(let s=-3322.3;s< -224;s+=19.85)eaves.push([a,s]);
}
const stations=fixtures.filter(o=>o.kind==='coach').map(o=>[o.a,o.s]);
const target=(p,value,t,s=.11)=>p.setTargetAtTime(value,t,s);
const move=(obj,x,y,z,t)=>{
  if(!obj.positionX)return obj.setPosition(x,y,z);
  for(const [p,n] of [[obj.positionX,x],[obj.positionY,y],[obj.positionZ,z]])target(p,n,t,.021);
};
function nearest(list,a,s){
  let q=null,d=Infinity;
  for(const item of list){
    if(Math.abs(item[1]-s)>44)continue;
    const mid=(item[0]-a)**2+(item[1]-s)**2;
    if(mid<d){q=item;d=mid}
  }
  return q;
}

// Stereo early reflections in metres, followed by a short decorrelated
// diffusion tail. One shared return per enclosure, independent of frame rate.
function space(ctx,out,paths,seconds,brightness){
  const entry=ctx.createGain(),los=ctx.createBiquadFilter(),node=ctx.createConvolver();
  entry.gain.value=0;
  los.frequency.value=brightness;los.type='lowpass';
  const impulse=ctx.createBuffer(2,Math.ceil(seconds*ctx.sampleRate),ctx.sampleRate);
  const r=rng(Math.round(seconds*83353));
  for(let ch=0;ch<2;ch++){
    const x=impulse.getChannelData(ch);
    for(let i=0;i<x.length;i++){
      const d=i/ctx.sampleRate;
      x[i]=r(-1,1)*Math.exp(-d/seconds*6.91)*smooth(.012,.048,d)*.031;
    }
    for(const [metres,gain,pan] of paths){
      const p=Math.round((metres+(ch?1:-1)*pan*.103)*ctx.sampleRate/343);
      x[p]+=gain*(1+(ch?1:-1)*pan*.38);
    }
  }
  node.normalize=false;node.buffer=impulse;
  entry.connect(los).connect(node).connect(out);
  return entry;
}
export function enclosure(p){
  const a=lateral(p),ds=Math.abs(p.s-bijin);
  const cafe=p.past?0:smooth(24.6,26.8,a)*smooth(30.9,29.8,a)*smooth(4.61,3.87,Math.abs(p.s-griddle.s));
  const x=a-inn.x-parcelOffset(inn,p.s-inn.s);
  const foyer=smooth(-1.18,1.024,p.s-inn.s-inn.z)*smooth(9.5,7.68,p.s-inn.s-inn.z)*smooth(3.76,3.38,Math.abs(x));
  const south=smooth(-10,-15.623,a)*smooth(5.676,4.492,Math.abs(p.s-hostel.s));
  const du=p.s-store.s;
  const [f,u]=hallPosition(a-parcelOffset(store,du),du);
  const hall=p.past?0:smooth(store.door-1.336,store.door+1.213,f)*smooth(5.198,2.994,Math.abs(u))*smooth(5.681,2.692,f);
  const court=smooth(-9.041,-15.082,a)*smooth(5.716,3.927,Math.abs(p.s-comfort.s-15.244));
  const awning=smooth(8.046,4.877,Math.abs(a+19.856))*smooth(2.292,.914,Math.abs(p.s-comfort.s-11.575));
  const room=Math.max(cafe,foyer,hall,smooth(1.29,-1.31,a-tea.a)*smooth(2.55,.99,Math.abs(p.s-tea.s)));
  const lane=smooth(4.7,1,Math.abs(a-bazaar.center))*smooth(bazaar.lo-1,bazaar.lo+6,p.s)*smooth(bazaar.hi+1,bazaar.hi-4,p.s);
  const well=smooth(94,103,a)*smooth(4.211,2.55,Math.abs(p.s-spring.s));
  const uphill=smooth(-43,-59,a)*smooth(10,2,Math.abs(p.s-alley.s));
  const arcade=smooth(-9,-19,a)*smooth(10,6,ds)*smooth(62,56,-a);
  const bridge=p.past?0:smooth(8,4.3,ds)*smooth(27,33,a)*smooth(57,51,a);
  const gate=smooth(6.38,3.89,Math.abs(p.s+173))*smooth(15,10,Math.abs(a+8.5));
  return {room,cafe,foyer,hall,lane:Math.max(lane,south,court,uphill,arcade,well)*(1-room),roof:Math.max(bridge,gate,awning)};
}

export class StreetAudio{
  constructor(ctx,master){
    this.ctx=ctx;this.master=master;this.nodes={};this.last=-Infinity;
    this.room=space(ctx,master,[[2.9,.66,.31],[4.6,.47,-.72],[6.4,.29,.72],[10.3,.19,-.47]],.52,5380);
    this.lane=space(ctx,master,[[5.2,.52,-.41],[7.5,.38,.85],[13.3,.35,.16],[22.8,.12,-.74]],.8,3400);
    this.roof=space(ctx,master,[[4.49,.59,.32],[9,.41,-.72],[14,.27,.86],[25,.22,-.45]],1.18,4090);
    this.send=ctx.createGain();
    for(const room of [this.room,this.lane,this.roof])this.send.connect(room);
    this.rand=rng(66134);
  }
  async load(loopBed){
    const ctx=this.ctx;
    await Promise.all(sounds.map(async name=>{
      const url=new URL('./audio/'+name+'.mp3',import.meta.url);
      const response=await fetch(url);
      if(!response.ok)throw Error('无法载入声音 '+name);
      const buffer=await ctx.decodeAudioData(await response.arrayBuffer());
      const input=single.has(name)||name==='morning'?ctx.createGain():loopBed(ctx,buffer);
      input.gain.value=0;
      const pan=ctx.createPanner();
      pan.panningModel=matchMedia('(pointer:coarse)').matches?'equalpower':'HRTF';
      pan.distanceModel='inverse';pan.rolloffFactor=.78;pan.refDistance=2.81;pan.maxDistance=50;
      input.connect(pan);pan.connect(this.master);pan.connect(this.send);
      this.nodes[name]={input,pan,buffer,next:0,active:false};
    }));
  }
  // Single events have independent clocks, so cups, pours and departures
  // never form a short fixed loop. Sleeping sources receive no position writes.
  locate(name,point,y,gain,reach,period){
    const n=this.nodes[name],{p,t}=this;
    const x=point&&worldX(...point);
    const d=point?Math.hypot(p.x-x,p.s-point[1],(p.y??2.48)-y):Infinity;
    if(!gain||d>=reach){
      if(n.active)target(n.input.gain,0,t,.079);
      n.active=false;
      return;
    }
    move(n.pan,x,y,-point[1],t);
    target(n.input.gain,gain*smooth(reach,reach*.54,d),t,.082);
    if(period){
      if(!n.active)n.next=Math.max(n.next,t+period[0]+this.rand(.07,.34));
      if(n.next<=t){
        const hit=this.ctx.createBufferSource();
        hit.buffer=n.buffer;hit.playbackRate.value=this.rand(.94,1.049);
        hit.connect(n.input);hit.start(t);
        n.next=t+this.rand(period[1],period[2]);
      }
    }
    n.active=true;
  }
  // A playback clock tied to the actual loudspeaker. Only run a source
  // near the square. A tab suspension or slow device can desynchronise
  // wall time and render time, in which case we fade into the correct bar.
  square(t,rain,clock){
    const n=this.nodes.morning;
    this.locate('morning',[21.063,red.s-9.609],1.267,rain?0:.292,31.49);
    if(!n.active||n.play&&Math.abs(t-n.start-clock)>.174){
      if(n.play){
        target(n.level.gain,0,t,.036);
        n.play.stop(t+.19);n.play=null;
      }
      if(!n.active)return;
    }
    if(n.play)return;
    const play=this.ctx.createBufferSource(),level=this.ctx.createGain();
    play.buffer=n.buffer;
    play.loop=true;
    play.loopEnd=Math.min(n.buffer.duration,20);
    play.connect(level).connect(n.input);
    level.gain.setValueAtTime(0,t);target(level.gain,1,t,.028);
    play.onended=()=>{play.disconnect();level.disconnect()};
    play.start(t,clock%play.loopEnd);
    n.start=t-clock;n.play=play;n.level=level;
  }
  update(p,t,vehicle,rain,env,clock=t){
    if(t-this.last<1/42)return;
    this.p=p;this.last=this.t=t;
    const {room,lane,roof}=env;
    const at=this.ctx.listener,yaw=p.yaw||0,pitch=p.pitch||0;
    const x=Math.sin(yaw),z=-Math.cos(yaw),u=Math.cos(pitch),v=Math.sin(pitch);
    move(at,p.x,p.y||2.48,-p.s,t);
    if(at.forwardX){
      const xyz=[x*u,v,z*u,-x*v,u,-z*v];
      ['forwardX','forwardY','forwardZ','upX','upY','upZ'].forEach((k,i)=>target(at[k],xyz[i],t,.019));
    }else at.setOrientation(x*u,v,z*u,-x*v,u,-z*v);
    target(this.room.gain,room*.382,t,.16);
    target(this.lane.gain,lane*.227,t,.22);
    target(this.roof.gain,roof*.286,t,.19);
    const a=lateral(p),s=p.s,out=(1-.84*room)*(1-.49*roof);
    const modern=p.past?0:1;
    this.square(t,rain,clock);
    const near=list=>nearest(list,a,s);
    const cooking=modern&&Math.abs(s-griddle.s)<14.5;
    const cup=cooking?[26.368,griddle.s-2.267]:[tea.a-1.612,tea.s-1.553];
    this.locate('cup',cup,1.758,cooking?.128:.265,9.7,[.42,5.9,12.7]);
    this.locate('pour',[tea.a-3.676,tea.s+1.553],1.944,.686,8.6,[1.52,13.4,25.3]);
    this.locate('kettle',cooking?[25.874,griddle.s+1.327]:[tea.a-5.37,tea.s-1.21],1.993,cooking?.049:.054,11.8);
    const overhang=near(eaves);
    this.locate('tiles',overhang,5.5,rain?.484*out:0,27);
    this.locate('sill',overhang&&[overhang[0]-.39,overhang[1]+2.17],3.61,rain?.113*out:0,15.6);
    const drain=near(drains),well=drain===drains[0];
    this.locate('spout',drain,well?1.077:p.past?-1.093:-2.63,(well?.131:rain?.339:.188)*out,well?9.281:26.4);
    this.locate('sparrows',near(trees),5.6,(rain?.014:.071)*out,22.5,[.21,13.1,27]);
    this.locate('fan',near(fans),env.foyer>.5?2.183:4.85,.113*modern*Math.max(out,.44*env.cafe,.38*(env.foyer||0),.417*(env.hall||0)),16.7);
    this.locate('coach',near(stations),1.91,.321*modern*out,44,[.66,16.4,32.1]);
    const car=vehicle&&[vehicle.dx+p.x-worldX(0,p.s+vehicle.ds),p.s+vehicle.ds];
    this.locate('tyres',car,1.035,vehicle?(.13+.094*rain)*clamp(vehicle.speed/6)*modern*out:0,22);
    this.locate('dining',near(stalls),2.11,.172*modern*Math.max(out,env.cafe,.829*(env.hall||0)),21.7);
  }
}

