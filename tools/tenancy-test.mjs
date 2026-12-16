import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {blocks} from '../town/houses.js';
import {tenants,tenant,sheetSize,boardUV,assignShops} from '../town/merchants.js';
import {tile,trades,signMat} from '../town/signs.js';
import {noticeUV} from '../town/shop-art.js';
import {MAT,Blocks} from '../town/mesh.js';
import {decodeKit} from '../town/kit.js';
import {display,room} from '../town/shops.js';
import {merchandise} from '../town/shopping.js';
import {vapour} from '../town/steam.js';

const z=gunzipSync(fs.readFileSync(new URL('../town/street.bin.gz',import.meta.url)));
const kit=decodeKit(z.buffer.slice(z.byteOffset,z.byteOffset+z.byteLength));
const layout=lots=>assignShops(lots).map(({list,i,x,z,back})=>({slot:list[i].slot,x,z,back}));
const addresses=layout(blocks);
assert.deepEqual(layout([...blocks].reverse()),addresses);
assert.equal(new Set(addresses.map(t=>t.slot)).size,tenants.length);
const last=new Map();
let distance=1e6;
for(const {z,slot} of addresses){
  const d=z-(last.get(slot)??-10000);
  distance=Math.min(distance,d);
  assert(d>=118,'Neighbouring duplicates '+tenants[slot].name+' at '+z);
  last.set(slot,z);
}
const labels=new Set(trades.map(t=>t[0]));
const slots=new Set();
function checkUV(sheet,[u,v,w,h]){
  assert(u>0&&v>0&&u+w<1&&v+h<1);
  const x=Math.floor(u*4),y=Math.floor(v*19);
  assert.equal(x,Math.floor((u+w)*4));
  assert.equal(y,Math.floor((v+h)*19));
  const id=sheet*sheetSize+(18-y)*4+x;
  assert(!slots.has(id));
  slots.add(id);
}
for(const t of tenants){
  assert(!labels.has(t.name),'Unofficial shop overwrites a landmark');
  assert.equal(tenant(t.name),t);
  assert.deepEqual(tile(t.name),boardUV(t));
  const sheet=Math.floor(t.slot/sheetSize);
  assert.equal(signMat(t.name),MAT.shopSign+sheet);
  checkUV(sheet,boardUV(t));
}
for(let i=0;i<12;i++)checkUV(2,noticeUV(i));
assert.equal(slots.size,sheetSize*3);
const kinds=new Map(tenants.map(t=>[t.room,t]));
assert.equal(kinds.size,36);
let tests=0;
const sources=[];
for(const t of kinds.values())for(const side of [-1,1])for(const w of [4.2,7.56]){
  const b=new Blocks(),a=side*11.23,s=-1541.882;
  const at=(x,y,z=0)=>[a-side*x,y,s+z];
  b.rigid(s,8);
  b.pots=[];b.windows=new Blocks();b.kit=kit;
  const [du,dv,u,v]=display(b,t.name,t.shop,.72);
  const layer=Math.floor(b.extra);
  assert.equal(b.id,MAT.stock);
  room(b,at,side,w,t.shop,.72,t.name);
  assert(b.windows.pos.length>0);
  let painted=0;
  for(let i=0;i<b.detail.length;i+=3){
    if(b.detail[i]!==MAT.bay)continue;
    painted++;
    assert.equal(Math.floor(b.detail[i+1]),layer);
    const x=b.tex[i/3*2],y=b.tex[i/3*2+1];
    assert(x>=u&&x<=u+du&&y>=v&&y<=v+dv,t.name+' UV outside selected photograph');
  }
  assert(painted>=12);
  const before=b.pos.length;
  merchandise(b,at,side,w,t);
  assert.equal(b.pots.length,Number([10,30,31].includes(t.room)));
  sources.push(...b.pots);
  for(let i=before;i<b.pos.length;i+=3){
    const dz=-b.pos[i+2]-s;
    const d=(a+b.anchor.x+dz*b.anchor.slope-b.pos[i])*side;
    assert(Number.isFinite(d)&&Number.isFinite(dz));
    assert(d<=(t.room===5?.66:.35)&&d>=-1.72,t.name+' fixture extends across pavement');
    assert(Math.abs(dz)<w/2&&b.pos[i+1]>=1,t.name+' fixture crosses party wall or floor');
  }
  tests++;
}
const steam=vapour({});
const groups=[{userData:{pots:sources}}];
assert(steam.gather(groups,{s:sources[0][1],x:sources[0][0]}));
assert(steam.geometry.drawRange.count>0);
assert(!steam.gather(groups,{s:-2901,x:0}));
assert.equal(steam.geometry.drawRange.count,0);
console.log('PASS',addresses.length,'shop positions,',tenants.length,'names,',distance.toFixed(3),'m min. separation,',tests,'door and window layouts');

