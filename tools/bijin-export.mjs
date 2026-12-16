// Export the near-detail static scene before worker compression. Named
// ranges let the editor move real buildings, including transparent panes.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {decodeKit} from '../town/kit.js';
import {district} from '../town/town.js';
import {bijin,bend,waterY,gate} from '../town/plan.js';
import {gateCameras,courtMeshes} from './gate-export.mjs';
import {count,frames,decodeWind} from '../town/pennants.js';
import {MAT,PAVE} from '../town/mesh.js';
import shots from './street-views.js';
import {freezeLife} from './bijin-figures.mjs';

const require=createRequire(import.meta.url);
const root=fileURLToPath(new URL('../',import.meta.url));
const output=path.resolve(process.env.OUT||'stills','assembly');
fs.mkdirSync(output,{recursive:true});
const data=name=>gunzipSync(fs.readFileSync(path.join(root,'town',name)));
const bytes=data('street.bin.gz');
const kit=decodeKit(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length));
const wind=decodeWind(data('flags.bin.gz'));
const south=process.argv.includes('--gate');
const periods=south?[false]:[false,true];
const centre=south?bend(gate.s)+gate.a:bend(bijin),station=south?gate.s:bijin;
const report={centre,station,waterY,MAT,PAVE,groups:[],shots:[]};
if(south)report.site='gate';
for(const [key,name] of south?gateCameras:[
  ['stroll.stop6','东岸回望'],['market.approach','广场正面'],['stroll.stop1','广场内街'],
  ['stroll.stop2','广场入口'],['stroll.stop3','桥西口'],['stroll.stop4','桥廊'],
  ['stroll.stop5','东桥头'],['hejie.river','河街临水面'],['river.gallery','桥楼正面'],
  ['bijin.foot','桥腹'],['market.northDoor','北门入口'],['bijin.ledge','沿河步道'],
  ['quayWalk.stop1','天桥西南口'],['quayWalk.stop2','天桥上望碧津桥'],['quayWalk.stop3','树下步道'],
  ['quayWalk.stop4','隔街望广场'],['quayWalk.stop5','河岸桥楼'],
  ['memory.edge','旧影回望'],['memory.across','旧影西岸'],['hejie.old','旧影北侧街屋']
]){
  const [zone,id]=key.split('.'),p=shots[zone][id];
  assert(p?.town&&p.fov>0,key);
  report.shots.push({key,...p,name});
}
function freeze(attributes){
  const pos=attributes.position.array,detail=attributes.detail.array;
  for(let j=0;j<pos.length;j+=3){
    if(detail[j]!==MAT.pennant)continue;
    const id=Math.round(detail[j+1]);
    const at=((24*2.76+Math.floor(id/count)*2.73)%frames),u=Math.floor(at);
    for(let k=0;k<3;k++){
      const i=(id%count)*4+k;
      const a=wind[u*count*4+i],b=wind[((u+1)%frames)*count*4+i];
      pos[j+k]+=a+(b-a)*(at-u);
    }
  }
}
function write(geo,meta){
  const {attributes,index}=geo;
  const n=attributes.position.count,m=index.count/3;
  assert.equal(meta.ranges.at(-1).last,m);
  const fd=fs.openSync(path.join(output,meta.file),'w');
  try{
    for(const key of ['position','uv','tint','detail']){
      const a=attributes[key].array;
      assert(a instanceof Float32Array&&a.every(Number.isFinite),key);
      fs.writeSync(fd,a);
    }
    fs.writeSync(fd,new Uint32Array(index.array));
  }finally{fs.closeSync(fd)}
  report.groups.push({...meta,n,m});
  geo.dispose();
}
for(const old of periods)for(let i=south?-6:-26;i<=(south?-3:-19);i++){
  const far=south?i< -4:i< -25||i> -22;
  let seen=[0,0,0];
  const ranges=[[],[],[]];
  let object=0;
  const record=(kind,source,ends)=>{
    const item={};
    if(typeof source==='object'){
      for(const key of ['i','lo','hi','stories','name','s','kind','a','form','front','back','wide','floors','road','side','inner']){
        if(source[key]!=null)item[key]=source[key];
      }
    }else item.id=source;
    if(old&&kind==='parcel'&&source.form==='shop')item.name='东岸旧屋';
    for(let j=0;j<3;j++)if(ends[j]>seen[j]){
      assert.equal((ends[j]-seen[j])%3,0);
      ranges[j].push({object,kind,item,first:seen[j]/3,last:ends[j]/3});
    }
    object++;seen=ends;
  };
  const source=district(i,{kit},far,old,far?null:record);
  if(south&&i===-3)report.lights=source.userData.sources;
  for(const mesh of source.children){
    const kind=mesh===source.userData.floor?1:mesh===source.userData.glass?2:0;
    const {attributes,index}=mesh.geometry;
    const n=attributes.position.count,m=index.count/3;
    const name=(old?'past':'now')+i+'-'+kind+'.bin';
    if(far)ranges[kind].push({object:0,kind:'distance',item:{id:i},first:0,last:m});
    if(!kind)freeze(attributes);
    write(mesh.geometry,{file:name,i,old,kind,ranges:ranges[kind]});
  }
}
const sum=(old,key)=>report.groups.filter(a=>old===a.old).reduce((v,a)=>v+a[key],0);
if(south){
  courtMeshes(write,report);
  const parts=report.groups.flatMap(m=>m.ranges.filter(r=>r.kind==='gate'));
  assert.equal(new Set(parts.map(r=>r.item.id)).size,60);
  assert(report.lights.length>100);
  console.log('gate',sum(false,'m'),'triangles',parts.length,'batches',report.lights.length,'lights');
}else for(const old of periods){
  const pieces=report.groups.filter(a=>a.old===old).flatMap(a=>a.ranges);
  for(const [kind,count] of [['bay',14],['treewell',7],['overpass',10]]){
    const found=pieces.filter(r=>r.kind===kind);
    assert.equal(new Set(found.map(r=>r.item.id)).size,old?0:count,kind);
  }
  const lots=report.groups.filter(a=>a.old===old&&a.kind===0).flatMap(a=>a.ranges.filter(r=>r.kind==='row'));
  assert.equal(new Set(lots.map(x=>x.item.i)).size,13);
  console.log(old?'past':'now',sum(old,'n'),'vertices',sum(old,'m'),'triangles',lots.length,'river lots');
}
// Rasterize the same original sign layouts that are rendered at startup.
// Keep their native resolution and alpha. No reference photos are used.
if(!process.argv.includes('--geometry')){
  const url='http://127.0.0.1:7187/';
  const {chromium}=require('playwright');
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
  try{
    process.env.LOCAL_ASSETS='1';
    const page=await browser.newPage();
    await require('./offline.cjs')(page,url);
    await page.context().route(url+'export.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="zh-CN"><meta charset="utf-8"></html>'}));
    await page.goto(url+'export.html');
    const images=await page.evaluate(async south=>{
      const {districtArt}=await import('/town/district-art.js');
      const {shopSigns}=await import('/town/shop-art.js');
      const {signAtlas}=await import('/town/signs.js');
      const {shopArt}=await import('/town/trading-art.js');
      const texture=async name=>{
        const image=new Image();
        image.src='/town/textures/'+name+'.webp';await image.decode();return {image};
      };
      const list=[signAtlas(),districtArt(),...shopSigns(),shopArt(await texture('arcade'),await texture('poster'))];
      if(south){
        const {stamp}=await import('/dayou/render.js');
        list.push(stamp('桃花源',true));
      }
      window.maps=list.map(t=>t.image);
      return maps.map(c=>[c.width,c.height]);
    },south);
    const names=['signs','district','store0','store1','store2','print'];
    if(south)names.push('plaque');
    assert.equal(images.length,names.length);
    for(const [i,name] of names.entries()){
      const png=await page.evaluate(i=>maps[i].toDataURL('image/png').split(',')[1],i);
      fs.writeFileSync(path.join(output,name+'.png'),Buffer.from(png,'base64'));
      console.log(name,images[i]);
    }
    for(const old of periods)report.groups.push(await freezeLife(page,old,report.shots,output,south));
  }finally{await browser.close()}
}
fs.writeFileSync(path.join(output,'scene.json'),JSON.stringify(report,null,2));
console.log('PASS',output);
