// Offline checks that also run in an unpacked git archive (no .git required).
import {readFileSync as read,readdirSync as ls,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {dirname,relative,resolve,sep} from 'node:path';
import assert from 'node:assert/strict';
import {decodeKit} from '../town/kit.js';
import {inlet,landing,stoneX,stoneZ} from '../town/landing.js';
import {springPoints,originalSpring} from './field-projection.mjs';
import {surveys} from '../town/surveys.js';
import {worldClips} from './world-shots.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const bytes=f=>read(resolve(root,f));
const str=f=>bytes(f).toString('utf8');
const listings=new Map();
let checked=0;
function projectFile(file,ref){
  const name=decodeURIComponent(ref.split(/[?#]/)[0]);
  if(!name||/^(https?:|mailto:|data:)/.test(name))return;
  const dest=resolve(root,dirname(file),name);
  const segments=relative(root,dest).split(sep);
  let dir=root;
  for(const part of segments){
    assert(part!=='..',file+' outside project: '+name);
    if(!listings.has(dir))listings.set(dir,new Set(ls(dir)));
    assert(listings.get(dir).has(part),file+' missing path or wrong case: '+name);
    dir=resolve(dir,part);
  }
  assert(statSync(dest).isFile(),dest);checked++;
}
const docs=['README.md','README.en.md','CREDITS.md','docs/development.md','docs/guide.md',
            'town/ART.md','town/MODELS.md','town/BIJIN.md','town/SOURCES.md'];
for(const doc of docs){
  for(const [,ref] of str(doc).matchAll(/\]\(([^)\n]+)\)/g))projectFile(doc,ref);
}
for(const folder of ['town','dayou','tools']){
  for(const name of ls(resolve(root,folder)).filter(n=>/\.(?:m?js|cjs)$/.test(n))){
    const f=folder+'/'+name;
    for(const [,ref] of str(f).matchAll(/(?:\bfrom\s*|\b(?:import|require)\s*\(\s*|\bimport\s*)['"](\.{1,2}\/[^'"]+\.[mc]?js)['"]/g)){
      // Playwright's page.evaluate imports resolve from the viewer document.
      const pageImport=name.endsWith('.cjs')&&/^\.\/(town|dayou|tools|vendor)\//.test(ref);
      projectFile(pageImport?'index.html':f,ref);
    }
  }
}
for(const file of ['index.html','films.html']){
  for(const [,ref] of str(file).matchAll(/(?:src|href)="([^"]+)"/g)){
    if(!ref.startsWith('./?'))projectFile(file,ref);
  }
}
for(const [,stem,poster] of str('films.html').matchAll(/\['(youyang-[a-z0-9]+)','([^']+)'/g)){
  projectFile('films.html','docs/'+poster);
  assert.equal(bytes(stem+'.mp4').toString('ascii',4,8),'ftyp');
}
assert.equal(str('films.html').match(/\['youyang-[a-z0-9]+','/g)?.length,4);
const manifest=JSON.parse(str('town/baked/surveys.json'));
assert.equal(surveys.length,77);
assert.equal(Object.keys(manifest.zones).length,surveys.length);
for(const [id,zone] of Object.entries(manifest.zones)){
  for(const suffix of ['.bin.gz','.lamps.gz']){
    const f=id+suffix,data=bytes('town/baked/'+f);
    assert.equal(createHash('sha256').update(data).digest('hex'),zone.files[f].sha256,f);
    assert.equal(data.byteLength,zone.files[f].bytes,f);
  }
}
const binary=gunzipSync(bytes('town/street.bin.gz'));
const kit=decodeKit(binary.buffer.slice(binary.byteOffset,binary.byteOffset+binary.byteLength));
assert.equal(kit.size,95);
assert(kit.has('riverkiosk'));
assert.equal(landing.count,26);assert.equal(landing.stones,13);
assert.equal(inlet.count,5);assert.equal(Math.round(inlet.count*inlet.rise*1000),770);
for(let i=0;i<landing.stones;i++)assert(Number.isFinite(stoneX(i)+stoneZ(i)));
const rms=pts=>Math.sqrt(pts.reduce((s,[,x,y,u,v])=>s+(x-u)**2+(y-v)**2,0)/pts.length);
const points=springPoints(),before=rms(springPoints(originalSpring,true)),now=rms(points);
assert.equal(points.length,28);assert(now<=4.27&&now<before);
for(const tall of [false,true]){
  const takes=worldClips(tall).filter(c=>['memory','mesh','built','winter','neon'].includes(c.id));
  assert.equal(takes.length,5);
  for(let i=0;i<120;i++){
    const values=takes.map(c=>c.at(i/119));
    for(const key of ['x','s','y','yaw','pitch','fov']){
      assert(Number.isFinite(values[0][key])&&values.every(v=>v[key]===values[0][key]));
    }
  }
}
console.log('PASS',checked,'local links and imports, 4 films, 95 components, 154 baked files, 2 camera tracks');
console.log('Spring projection (28 points):',before.toFixed(2),'->',now.toFixed(2),'px');
