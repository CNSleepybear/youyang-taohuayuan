import * as T from '../dayou/engine.js';
import {surveys,gridSize,levels,floorSize} from './surveys.js';
import {lateral} from './plan.js';

const footprint=floorSize**2*4,volume=gridSize**2*levels*4;
const closeCount=3,wideCount=2;
export const regionCount=closeCount+wideCount;
const poolSize=regionCount;
const lampLevels=26,lampLayers=9+lampLevels,lampVolume=gridSize**2*lampLayers*4;
function stack(n,layers){
  const data=new Uint8Array(n*n*4*layers);
  const t=new T.DataArrayTexture(data,n,n,layers);
  t.magFilter=t.minFilter=T.LinearFilter;
  t.needsUpdate=true;
  return t;
}

// Keep original bytes until needed by the GPU. A speculative jump may still
// be in flight when a different stop is selected. Only draw() assigns slots,
// never a network completion, so stale responses cannot replace a visible tile.
export class LightPool {
  roadLight=stack(floorSize,poolSize);
  skyLight=stack(gridSize,levels*poolSize);
  // Delay the extra 210-layer GPU allocation until a wet or blue-hour visit.
  lampLight=null;
  lampLoads=new Map();
  lampPending=new Map();
  lampRetries=new Map();
  lampSlots=Array(poolSize).fill(null);
  loaded=new Map();
  pending=new Map();
  retries=new Map();
  slots=Array(poolSize).fill(null);
  arrival=new Set();
  visible=new Set();
  constructor(unpack,weather='day'){this.unpack=unpack;this.weather=weather}
  trim(cache){
    // A five-tile jump can have no common ground with the five in view.
    // Never evict an early response while its last neighbour is arriving.
    if(cache.size<=regionCount*2)return;
    for(const q of cache.keys()){
      if(!this.visible.has(q)&&!this.arrival.has(q)){
        cache.delete(q);
        if(cache.size<=regionCount*2)break;
      }
    }
  }
  async request(q){
    if(this.loaded.has(q))return;
    if(this.pending.has(q))return this.pending.get(q);
    const data=this.unpack('../town/baked/'+q.id+'.bin.gz').then(bytes=>{
      if(bytes.length!==4+footprint+volume||String.fromCharCode(...bytes.subarray(0,4))!=='YYB1'){
        throw Error('光照贴图不完整 '+q.id);
      }
      this.loaded.set(q,bytes);
      this.retries.delete(q);
      this.trim(this.loaded);
    }).finally(()=>this.pending.delete(q));
    this.pending.set(q,data);
    return data;
  }
  async requestLamp(q){
    if(this.lampLoads.has(q))return;
    if(this.lampPending.has(q))return this.lampPending.get(q);
    const data=this.unpack('../town/baked/'+q.id+'.lamps.gz').then(bytes=>{
      if(bytes.length!==4+lampVolume||String.fromCharCode(...bytes.subarray(0,4))!=='YYN1'){
        throw Error('灯光贴图不完整 '+q.id);
      }
      this.lampLoads.set(q,bytes);
      this.lampRetries.delete(q);
      this.trim(this.lampLoads);
    }).finally(()=>this.lampPending.delete(q));
    this.lampPending.set(q,data);
    return data;
  }
  pick(x,s){
    const local=[],wide=[];
    for(const q of surveys){
      const dx=Math.max(0,Math.abs(q.a-x)-q.w*.5),ds=Math.max(0,Math.abs(q.s-s)-q.d*.5);
      const dist=Math.hypot(dx,ds);
      if(dist>72)continue;
      const score=dist+.035*Math.hypot(q.a-x,q.s-s);
      (q.continuous?wide:local).push({q,dist,score});
    }
    const byDistance=(a,b)=>a.score-b.score;
    local.sort(byDistance);wide.sort(byDistance);
    return local.slice(0,closeCount).concat(wide.slice(0,wideCount));
  }
  async ready(p,weather=p?.weather||this.weather){
    if(!p||p.s> -91||p.past)return;
    const list=this.pick(lateral(p),p.s);
    this.arrival=new Set(list.map(item=>item.q));
    const jobs=list.map(({q})=>this.request(q));
    if(weather!=='day')for(const {q} of list)jobs.push(this.requestLamp(q));
    await Promise.all(jobs);
  }
  warm(p){
    this.ready(p).catch(()=>{}); // draw() retries and reports a failed fetch
  }
  assign(q,list){
    const existing=this.slots.indexOf(q);
    if(existing!==-1)return existing;
    const idx=this.slots.findIndex(o=>!o||!list.some(v=>v.q===o));
    if(idx<0)return -1;
    const bytes=this.loaded.get(q);
    if(!bytes)return -1;
    this.slots[idx]=q;
    const floor=this.roadLight,sky=this.skyLight;
    floor.image.data.set(bytes.subarray(4,4+footprint),idx*footprint);
    sky.image.data.set(bytes.subarray(4+footprint),idx*volume);
    floor.addLayerUpdate(idx);
    for(let i=0;i<levels;i++)sky.addLayerUpdate(idx*levels+i);
    floor.needsUpdate=sky.needsUpdate=true;
    return idx;
  }
  draw(u,x,s,enabled){
    for(const plane of u.lightSlice.value)plane.w=0;
    u.lampReady.value.fill(0);
    this.visible.clear();
    if(!enabled)return;
    const list=this.pick(x,s);
    for(const {q} of list)this.visible.add(q);
    const night=this.weather!=='day';
    let focal=0,other=closeCount;
    for(const {q,dist} of list){
      if(night&&!this.lampLoads.has(q)&&!this.lampPending.has(q)&&(this.lampRetries.get(q)||0)<performance.now()){
        this.requestLamp(q).catch(error=>{
          this.lampRetries.set(q,performance.now()+20000);
          console.warn('暂用基础灯光',error.message);
        });
      }
      if(!this.loaded.has(q)){
        if(!this.pending.has(q)&&(this.retries.get(q)||0)<performance.now()){
          this.request(q).catch(error=>{
            this.retries.set(q,performance.now()+20000);
            console.warn('暂用实时光照',error.message);
          });
        }
        continue;
      }
      const idx=this.assign(q,list);
      if(idx<0)continue;
      const i=q.continuous?other++:focal++;
      u.lightRect.value[i].set(q.a,q.s,1/q.w,1/q.d);
      u.lightSlice.value[i].set(q.low,1/(q.high-q.low),idx,Math.min(1,(72-dist)/37));
      if(night&&this.lampLoads.has(q)){
        if(this.lampSlots[idx]!==q){
          const stackTex=this.lampLight??=stack(gridSize,lampLayers*poolSize);
          stackTex.image.data.set(this.lampLoads.get(q).subarray(4),idx*lampVolume);
          for(let a=0;a<lampLayers;a++)stackTex.addLayerUpdate(idx*lampLayers+a);
          stackTex.needsUpdate=true;
          this.lampSlots[idx]=q;
        }
        u.lampLight.value=this.lampLight;
        u.lampReady.value[i]=1;
      }
    }
  }
}

export async function streamLights(unpack,p,weather){
  const lights=new LightPool(unpack,weather);
  await lights.ready(p);
  return {lights,roadLight:lights.roadLight,skyLight:lights.skyLight};
}

// Two linearly filtered slices make a trilinear probe. The two volume
// atlases have 150 and 175 layers, below WebGL 2's 256 minimum.
export const streamedGLSL=`
uniform vec4 lightRect[${regionCount}],lightSlice[${regionCount}];
uniform highp sampler2DArray skyLight,roadLight,lampLight;
uniform float lampReady[${regionCount}];
vec3 lightingAt(vec2 xy,vec3 dir,vec4 height,bool ground,bool fine){
  vec4 lamps;
  if(ground){
    // Three by three pages, one overlapping texel on all four sides.
    vec2 page=clamp((xy+.5)*3.,vec2(0.),vec2(2.999999));
    vec2 cell=floor(page);
    lamps=texture(lampLight,vec3((fract(page)*126.+1.)/128.,height.z*${lampLayers}.+cell.x+cell.y*3.));
  }else{
    vec3 offset=vec3(dir.x,-dir.z,dir.y)/vec3(${gridSize}.,${gridSize}.,${lampLevels}.);
    vec3 at=vec3(xy+.5,(p.y-height.x)*height.y)+offset*(fine?.729:.643);
    float z=clamp(at.z*${lampLevels}.-.5,0.,${lampLevels-2}.99999);
    float layer=height.z*${lampLayers}.+9.+floor(z);
    lamps=mix(texture(lampLight,vec3(at.xy,layer)),texture(lampLight,vec3(at.xy,layer+1.)),fract(z));
  }
  return lamps.rgb*lamps.rgb*4.*(ground?1.:clamp(.874+.65*dir.y*(2.*lamps.a-1.),.235,1.41));
}
vec4 lightmap(vec2 point,vec3 dir,bool ground,out float influence,out vec3 electric){
  float localWeight=0.,wideWeight=0.;
  vec4 fine=vec4(0.),coarse=vec4(0.);
  vec3 lampsNear=vec3(0.),lampsWide=vec3(0.);
  for(int i=0;i<${regionCount};i++){
    if(i>=${closeCount}&&localWeight>=.999)break;
    vec4 height=lightSlice[i];
    if(height.w<=0.)continue;
    vec4 region=lightRect[i];
    vec2 xy=(point-region.xy)*region.zw;
    vec2 margin=(.5-abs(xy))/region.zw;
    float weight=height.w*smoothstep(.21,i<${closeCount}?5.8:9.3,min(margin.x,margin.y));
    // Compact indoor probes resolve contact over a few centimetres. Blend
    // the edge into the wider street field over two metres, including in Y.
    if(region.z>.033){
      weight=height.w*smoothstep(.15,2.63,min(margin.x,margin.y))*10.;
    }
    if(weight<=0.)continue;
    vec4 probe;
    if(ground){
      probe=texture(roadLight,vec3(xy+.5,height.z));
    }else{
      vec3 offset=vec3(dir.x,-dir.z,dir.y)/vec3(${gridSize}.,${gridSize}.,${levels}.);
      vec3 sampleAt=vec3(xy+.5,(p.y-height.x)*height.y)+offset*(i<${closeCount}?1.42:1.11);
      weight*=1.-smoothstep(.826,.985,sampleAt.z);
      weight*=smoothstep(-.055,.025,sampleAt.z);
      float z=clamp(sampleAt.z*${levels}.-.5,0.,${levels-2}.99999);
      float layer=floor(z)+height.z*${levels}.;
      vec4 lo=texture(skyLight,vec3(sampleAt.xy,layer));
      vec4 hi=texture(skyLight,vec3(sampleAt.xy,layer+1.));
      probe=mix(lo,hi,fract(z));
    }
    if(lampReady[i]>.5&&cloudDay<.999){
      vec3 watts=lightingAt(xy,dir,height,ground,i<${closeCount});
      if(i<${closeCount})lampsNear+=weight*watts;else lampsWide+=weight*watts;
    }
    if(i<${closeCount}){fine+=weight*probe;localWeight+=weight;}
    else{coarse+=weight*probe;wideWeight+=weight;}
  }
  float rest=1.-min(localWeight,1.);
  float fill=min(wideWeight,1.)*rest;
  influence=min(localWeight,1.)+fill;
  electric=(lampsNear/max(localWeight,1.)+lampsWide*fill/max(wideWeight,.0001))*(1.-cloudDay)*(.69+.645*blueHour);
  vec4 answer=(fine/max(localWeight,1.)+coarse*fill/max(wideWeight,.0001))/max(influence,.0001);
  answer.b=answer.b*answer.b/1.39;
  return answer;
}`;

