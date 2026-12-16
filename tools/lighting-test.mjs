// The same LightPool as the browser. Test loaded bytes, shader slot bounds,
// gaps, teleports and out-of-order delivery without constructing a GPU context.
import fs from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {Vector4} from '../dayou/engine.js';
import {LightPool,regionCount} from '../town/probes.js';
import {surveys,levels,floorSize,gridSize} from '../town/surveys.js';
import {cityPose,landmarks,lateral,south} from '../town/plan.js';
const folder=new URL('../town/',import.meta.url);
const unpack=async url=>gunzipSync(await fs.readFile(new URL(url,folder)));
const pool=new LightPool(unpack);
assert(pool.skyLight.image.depth<=256);
const planes=()=>({value:Array.from({length:regionCount},()=>new Vector4())});
const u={lightRect:planes(),lightSlice:planes(),lampLight:{value:null},lampReady:{value:new Float32Array(regionCount)}};
await pool.ready(cityPose(11,-1690));
assert.equal(pool.lampLoads.size,0);
assert.equal(pool.lampLight,null);
pool.weather='blue';
let segments=0,used=0;
for(let s=south;s< -167;s+=.5)for(const x of [-11,9.35,27.55,56.45,74.65,95]){
  const list=pool.pick(x,s);
  const all=list.filter(t=>t.q.continuous);
  assert(all.some(({q})=>Math.abs(q.s-s)<q.d*.5-9.3&&Math.abs(q.a-x)<q.w*.5-9.3),'Missing overlap at '+s);
  segments++;
}
const verify=async p=>{
  await pool.ready(p);
  const x=lateral(p);
  pool.draw(u,x,p.s,true);
  assert(pool.loaded.size<=10);
  assert(pool.lampLoads.size<=10);
  if(pool.lampLight)assert(pool.lampLight.image.depth<=256);
  if(p.s<=-91&&!p.past)for(const {q} of pool.pick(x,p.s)){
    assert(pool.loaded.has(q)&&pool.lampLoads.has(q),'Missing ready resource '+q.id);
    assert(pool.slots.includes(q)&&pool.lampSlots.includes(q),'Missing ready slot '+q.id);
  }
  for(const [i,q] of pool.slots.entries()){
    if(!q||!pool.visible.has(q))continue;
    const src=pool.loaded.get(q);
    const n=floorSize**2*4,m=gridSize**2*levels*4;
    for(const offset of [0,n/4,n*.5,n*.75,n-4]){
      assert.equal(pool.roadLight.image.data[i*n+offset],src[4+offset]);
    }
    for(const offset of [0,40,m/2,m-1])assert.equal(pool.skyLight.image.data[i*m+offset],src[4+n+offset]);
  }
  for(let i=0;i<regionCount;i++){
    const v=u.lightSlice.value[i];
    if(!v.w)continue;
    const q=pool.slots[v.z];
    assert.equal(pool.lampSlots[v.z],q);
    assert.equal(u.lampReady.value[i],1);
    const night=pool.lampLoads.get(q);
    const bytes=night.length-4;
    for(const off of [0,40,bytes/2,bytes-1])assert.equal(u.lampLight.value.image.data[v.z*bytes+off],night[4+off]);
    const rec=u.lightRect.value[i];
    assert.deepEqual(rec.toArray(),[q.a,q.s,1/q.w,1/q.d]);
    assert.equal(v.x,q.low);
    used++;
  }
};
for(const q of surveys)await verify(cityPose(q.a,q.s));
for(const v of landmarks)await verify(v);
let done;
const gate=new Promise(r=>done=r),real=pool.unpack;
pool.unpack=async url=>{if(url.includes('bank02.'))await gate;return real(url)};
const late=pool.ready(cityPose(-4,-2827));
await verify(cityPose(70,-572));
const shown=pool.slots.map(q=>q?.id);
done();
await late;
assert.deepEqual(shown,pool.slots.map(q=>q?.id));
pool.draw(u,0,-1690,false);
assert(u.lightSlice.value.every(v=>v.w===0));
assert(u.lampReady.value.every(v=>v===0));
console.log('PASS:',surveys.length,'bakes,',segments,'coverage samples,',used,'slot checks and a delayed response');

