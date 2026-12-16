import * as T from '../dayou/engine.js';
import {Blocks} from './mesh.js';
import {shaders} from './light.js';
import {signAtlas} from './signs.js';
import {branches} from './branch-plan.js';
import {junction} from './junctions.js';
import {landing,inLanding} from './landing.js';
import {waterSteps} from './water-steps.js';
import {liscal} from './liscal.js';
import {fixtures,crossings,hotel,sites,flyovers,bijin,spring,lateral,south,court} from './plan.js';
import {streets,crossingRoad} from './streets.js';
import {fixture,flyover} from './props.js';
import {blocks,building,backdrop} from './houses.js';
import {civic} from './civic.js';
import {banks} from './hejie.js';
import {bankPlants} from './bijin-bank.js';
import {red} from './hongjun-plan.js';
import {hongjun} from './hongjun.js';
import {market} from './market.js';
import {oldGate,bridgeHouse} from './landmarks.js';
import {liftHeight} from './trading-plan.js';
import {vapour} from './steam.js';
import {fountain} from './spring.js';
import {Life} from './life.js';
import {Horizon} from './horizon.js';
import {SkyOcclusion} from './skylight.js';
import {Shower} from './shower.js';

const span=72;
const radius=compact=>compact?134:183;
const nearby=compact=>compact?38:64;
// The long lens sees through the gallery between the roof and the river.
// Keep that single block in detail for both seasonal views.
const distant=(p,i,detail)=>distance(p.s,i)>detail&&!(p.riverLens&&i===Math.floor(bijin/span));
const historical=p=>!!p.past&&Math.abs(p.s-bijin)<140;
const valid=i=>i*span<=-164&&(i+1)*span>=south-62;
const distance=(s,i)=>Math.abs(s-span*(i+.5))-span*.5;
const address=(i,far,old)=>[i,far,old].join('/');
function emptyDistrict(lo,far,old){
  const root=new T.Group();
  root.name='酉阳 / '+lo+(far?' 远景':' 街景')+(old?' 1983':'');
  root.matrixAutoUpdate=false;
  return root;
}
function attach(root,obj,floor,glass=false){
  obj.matrixAutoUpdate=false;
  obj.name=root.name+(floor?' 地面':glass?' 店铺玻璃':' 建筑');
  if(floor)root.userData.floor=obj;
  else if(glass)root.userData.glass=obj;
  else obj.layers.enable(1);
  if(!glass)obj.layers.enable(2);
  root.add(obj);
}
// Keep vertex buffers shared. Sort only triangle indices, stably, into the
// three opaque programs in light.js. Never sort windows, the ground, or
// source meshes for the authoring/lighting tools.
export function finishGroup(k){
  if(k<=11||k===33||k===34||k===50||k===51||k===61||k>=64)return 0;
  if(k<=15||k>=24&&k<=32||k>=38&&k<=42||k>=56&&k<=63)return 1;
  return 2;
}
function partition(g){
  const src=g.index.array,detail=g.attributes.detail.array;
  const counts=[0,0,0],keys=new Uint8Array(src.length/3);
  for(let t=0,i=0;i<src.length;i+=3,t++){
    const k=finishGroup(Math.floor(detail[3*src[i+2]]+.01));
    keys[t]=k;counts[k]+=3;
  }
  const starts=[0,counts[0],counts[0]+counts[1]];
  for(let k=0;k<3;k++)if(counts[k])g.addGroup(starts[k],counts[k],k);
  const dst=new src.constructor(src.length);
  for(let t=0,i=0;i<src.length;i+=3,t++){
    const k=keys[t],at=starts[k];
    dst[at]=src[i];dst[at+1]=src[i+1];dst[at+2]=src[i+2];
    starts[k]+=3;
  }
  g.setIndex(new T.BufferAttribute(dst,1));
}
// World coordinates, atlas UVs and animated material codes stay at f32.
// Normals fit signed normalized 16-bit values and paint can exceed 1, so
// use half floats for paint. Save 12 bytes per vertex in worker transfers,
// the district cache and the corresponding GPU buffers.
function packAttributes(g){
  const n=g.attributes.normal.array,c=g.attributes.tint.array;
  const normal=new Int16Array(n.length);
  for(let i=0;i<n.length;i++)normal[i]=Math.round(n[i]*32767);
  const paint=new T.Float16BufferAttribute(c.length,3);
  if(typeof Float16Array!=='undefined')new Float16Array(paint.array.buffer).set(c);
  else for(let i=0;i<c.length;i++)paint.array[i]=T.DataUtils.toHalfFloat(c[i]);
  g.setAttribute('normal',new T.BufferAttribute(normal,3,true));
  g.setAttribute('tint',paint);
}
export function district(i,materials,far,old,record=null){
  const lo=i*span,hi=lo+span;
  const inside=s=>s>=lo&&s<hi;
  const b=new Blocks(),wet=new Blocks(),part={b,wet,lo,hi,far,old};
  b.kit=materials.kit;
  b.pots=[];
  b.windows=new Blocks();
  // Optional authoring boundaries before material sorting. The viewer
  // still submits a shared buffer, the offline editor can select a single
  // facade together with its paving and window glass.
  const mark=record?(group,item)=>record(group,item,[b.indices.length,wet.indices.length,b.windows.indices.length]):null;
  if(mark)part.mark=mark;
  streets(part);
  mark?.('ground',i);
  banks(part);
  mark?.('bank',i);
  bankPlants(part);
  mark?.('bankplants',i);
  for(const o of crossings)if(inside(o.s)){
    crossingRoad(part,o);
    mark?.('deck',o);
  }
  for(const t of blocks)if(inside(t.s)){
    b.rigid(t.s,t.wide/2);building(part,t);b.rigid();
    mark?.('parcel',t);
  }
  for(const t of sites)if(inside(t.s)){
    (t.kind==='market'&&!old?market:civic)(part,t);
    mark?.('place',t);
  }
  for(const f of fixtures)if(inside(f.s)){
    fixture(part,f);
    mark?.('fixture',f);
  }
  if(!old)for(const s of flyovers)if(inside(s))flyover(part,s);
  for(const t of branches)if(inside(t.s))junction(part,t);
  if(inside(red.s))hongjun(part);
  if(inside(landing.s))waterSteps(part);
  if(inside(spring.s))fountain(part);
  if(inside(hotel.s))liscal(part);
  mark?.('extra',i);
  if(inside(bijin))bridgeHouse(part);
  if(inside(-173))oldGate(part);
  mark?.('landmark',i);
  backdrop(part);
  mark?.('horizon',i);
  const root=emptyDistrict(lo,far,old);
  root.userData.pots=b.pots;
  root.userData.sources=b.sources||[];
  for(const [batch,mat] of [[b,materials.solid],[wet,materials.wet]]){
    if(!batch.indices.length)continue;
    const mesh=batch.finish(mat);
    if(batch===b&&Array.isArray(mat))partition(mesh.geometry);
    attach(root,mesh,batch===wet);
  }
  if(b.windows.indices.length)attach(root,b.windows.finish(materials.windows),false,true);
  if(Array.isArray(materials.solid))for(const mesh of root.children)packAttributes(mesh.geometry);
  return root;
}
export class Town {
  constructor(maps,globals,reflection,programs){
    this.world=new T.Scene();
    this.lights=maps.lights;
    this.materials=shaders(maps,globals,reflection,signAtlas(),programs);
    this.materials.kit=maps.kit;
    this.steam=vapour(this.materials.uni);
    this.world.add(this.steam);
    this.shade=new SkyOcclusion(this.materials);
    this.rain=new Shower(this);
    this.life=new Life(this.world,this.materials);
    this.cache=new Map();
    this.shown=[];
    this.horizon=new Horizon(this);
    this.active=false;
    this.wanted=new Set();
    this.prefetched=0;
    this.builders=[];
    this.staging=new Map();
    this.queue=[];
    // Keep transferred CPU buffers outside the visible GPU cache during
    // a fade. A later click invalidates the list, never the current view.
    if(typeof Worker!=='undefined'){
      try{
        this.addBuilder();
      }catch{/* worker-less embedding keeps the identical synchronous path */}
    }
  }
  addBuilder(){
    const worker=new Worker(new URL('./district-worker.js',import.meta.url),{type:'module'});
    const state={worker,key:null};
    worker.onmessage=e=>{
      state.key=null;
      const data=e.data;
      if(!this.cache.has(data.key)){
        if(this.destination?.has(data.key))this.staging.set(data.key,data);
        else if(this.wanted.has(data.key))this.receive(data);
      }
      this.dispatch();
    };
    worker.onerror=()=>{
      worker.terminate();
      this.builders=this.builders.filter(s=>s!==state);
      this.dispatch();
    };
    worker.postMessage({kit:this.materials.kit});
    this.builders.push(state);
  }
  dispatch(){
    for(const state of this.builders){
      if(state.key)continue;
      while(this.queue.length){
        const task=this.queue.shift(),key=task.key;
        if(this.cache.has(key)||this.staging.has(key)||this.builders.some(b=>b.key===key))continue;
        if(!this.destination?.has(key)&&!this.wanted.has(key))continue;
        state.key=key;
        state.worker.postMessage(task);
        break;
      }
    }
  }
  cancelWarm(){
    this.staging.clear();
    this.queue=[];
    this.destination=null;
  }
  warm(p,quality){
    this.lights.warm(p);
    this.cancelWarm();
    if(!this.builders.length||!p||p.s>=-61)return;
    const compact=quality==='low',range=radius(compact),detail=nearby(compact);
    if(!compact&&this.builders.length===1&&navigator.hardwareConcurrency>=6){
      try{this.addBuilder()}catch{/* a single worker can prepare the entire view */}
    }
    const past=historical(p);
    this.target={s:p.s,past,until:performance.now()+1700};
    const destination=this.destination=new Set();
    for(let i=Math.floor((p.s-range)/span);i<=Math.floor((p.s+range)/span);i++){
      if(!valid(i))continue;
      const far=distant(p,i,detail),key=address(i,far,past);
      destination.add(key);
      if(!this.cache.has(key))this.queue.push({key,i,far,past});
    }
    this.queue.sort((a,b)=>distance(p.s,a.i)-distance(p.s,b.i));
    this.dispatch();
  }
  receive({key,i,far,past,parts,pots}){
    const group=emptyDistrict(i*span,far,!!past);
    group.userData.pots=pots;
    for(const {floor,glass,attributes,indices,sphere,groups} of parts){
      const geometry=new T.BufferGeometry();
      geometry.setIndex(new T.BufferAttribute(indices,1));
      geometry.groups=groups;
      for(const [name,array] of Object.entries(attributes)){
        const attribute=name==='tint'?new T.Float16BufferAttribute(array,3):
          new T.BufferAttribute(array,name==='uv'?2:3,name==='normal');
        geometry.setAttribute(name,attribute);
      }
      geometry.boundingSphere=new T.Sphere(new T.Vector3(...sphere),sphere[3]);
      attach(group,new T.Mesh(geometry,floor?this.materials.wet:glass?this.materials.windows:this.materials.solid),floor,glass);
    }
    group.visible=false;
    this.world.add(group);
    this.cache.set(key,group);
    this.prefetched++;
    return group;
  }
  anticipate(s,range,detail){
    let task=null;
    for(let i=Math.floor((s-range-17)/span);i<=Math.floor((s+range+17)/span);i++){
      if(!valid(i))continue;
      const d=distance(s,i);
      if(d<=range&&Math.abs(d-detail)>17)continue;
      const far=d>range||d<=detail,key=address(i,far,false);
      this.wanted.add(key);
      if(!this.cache.has(key))task={i,far,key};
    }
    if(task&&!this.destination&&this.builders.some(b=>!b.key)){
      this.queue=[task];
      this.dispatch();
    }
  }
  prepare(p,quality,dt){
    this.active=p.s< -61;
    const uni=this.materials.uni;
    const a=lateral(p);
    const overWater=this.active&&a>(inLanding(p.s)?10.56:19)&&a<65&&p.s< -209;
    uni.nearRiver.value=Number(overWater);
    // Raise the mirror with the paving before reaching the gate, so its
    // reflection does not jump when the camera passes the south threshold.
    const curb=Math.min(1,Math.max(0,(p.s-court+4)/4));
    uni.plane.value=overWater?(p.past?-1.42:-3.35):.77+.13*curb*curb*(3-2*curb);
    for(const o of this.shown)o.visible=false;
    this.shown.length=0;
    const past=historical(p);
    uni.historyMix.value=+past;
    this.lights.draw(uni,a,p.s,!past&&this.active&&uni.indirect.value>0);
    uni.offset.value=p.x-a;
    if(Math.abs(p.s+2094)<252)uni.liftY.value.set(liftHeight(uni.time.value,0),liftHeight(uni.time.value,4.32));
    if(this.active)this.life.update(p,uni.time.value,dt,past,quality);
    this.nearestCar=this.active?this.life.nearest:null;
    const compact=quality==='low',range=radius(compact),detail=nearby(compact);
    this.wanted.clear();
    if(this.active){
      for(let i=Math.floor((p.s-range)/span);i<=Math.floor((p.s+range)/span);i++){
        if(!valid(i))continue;
        const far=distant(p,i,detail);
        const key=address(i,far,past);
        let group=this.cache.get(key);
        if(!group&&this.staging.has(key)){
          group=this.receive(this.staging.get(key));
          this.staging.delete(key);
        }
        if(!group){
          group=district(i,this.materials,far,past);
          this.world.add(group);
        }else this.cache.delete(key);
        this.cache.set(key,group);
        group.visible=true;
        this.shown.push(group);
      }
    }
    this.steaming=this.active&&!past&&this.steam.gather(this.shown,p);
    if(this.active&&!past)this.horizon.show(p.s,range);
    if(this.destination&&(performance.now()>this.target.until||
        Math.abs(this.target.s-p.s)<1&&past===this.target.past)){
      this.cancelWarm();
    }
    if(this.active&&!past&&this.builders.length)this.anticipate(p.s,range,detail);
    const capacity=this.active?(compact?9:13):p.s< -35?4:0;
    while(this.cache.size>capacity){
      const key=Array.from(this.cache.keys()).find(k=>!this.wanted.has(k)&&!this.cache.get(k).visible);
      if(!key)break;
      const part=this.cache.get(key);
      this.cache.delete(key);
      this.world.remove(part);
      for(const obj of part.children)obj.geometry.dispose();
    }
    return overWater;
  }
  draw(r,c,reflected){
    if(!this.active)return;
    for(const o of this.shown)if(o.userData.floor)o.userData.floor.visible=!reflected;
    this.steam.visible=this.steaming&&!reflected;
    this.rain.mesh.visible=this.rain.active&&!reflected;
    r.render(this.world,c);
    this.steam.visible=false;
    this.rain.mesh.visible=false;
  }
}
