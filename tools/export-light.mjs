// Extract exactly the static, near-detail meshes used by the player. Authoring
// sketches and proxy render meshes never take part in the visibility solution.
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {luminaires} from './emitters.mjs';
import {district} from '../town/town.js';
import {decodeKit} from '../town/kit.js';
import {pavement,bend,inTown,alley,bankEnd,westInset} from '../town/plan.js';
import {MAT,PAVE} from '../town/mesh.js';
import {surveys,gridSize,levels,floorSize} from '../town/surveys.js';

const root=new URL('../',import.meta.url);
const kit=decodeKit(gunzipSync(fs.readFileSync(new URL('town/street.bin.gz',root))).buffer);
const [id,output,lit]=process.argv.slice(2);
if(id==='--list'){
  console.log(JSON.stringify(surveys.map(q=>q.id)));
  process.exit(0);
}
const survey=surveys.find(p=>p.id===id);
if(!survey||!output)throw Error('node tools/export-light.mjs <'+surveys.map(x=>x.id).join('|')+'> <output.bin>');
const {a,s,w,d}=survey;
const lamps=lit?luminaires(survey):null;
const handle=fs.openSync(output,'w');
const header=Buffer.from(JSON.stringify({...survey,gridSize,levels,floorSize})+'\n');
fs.writeSync(handle,header);
const min=s-d/2-49,max=s+d/2+49;
const slopes=Float32Array.from({length:floorSize},(_,i)=>bend(s+d*((i+.5)/floorSize-.5)));
const ground=new Float32Array(floorSize*floorSize);
for(let j=0;j<floorSize;j++){
  const z=s+d*((j+.5)/floorSize-.5);
  for(let i=0;i<floorSize;i++){
    const x=a+w*((i+.5)/floorSize-.5);
    const river=x>30.5&&x<53.5&&z<bankEnd;
    ground[j*floorSize+i]=inTown(x,z)||(!river&&x>=-11.3&&x<=95.5)||
        (id==='spring'&&Math.abs(s-z)<3.22&&x<116)||
        (id==='cafe'&&x>20&&x<30.43)||
        (id==='hejie'&&(x>19.9&&x<25.5||x>58&&x<74.8))||
        (Math.abs(z-alley.s)<19&&x>=-18-westInset)||z>=-179||
        (id==='plaza'&&(x>-61.7&&Math.abs(s-z)<10.2||x>-18&&Math.abs(s-z)<37.9))?pavement(x,z):-100;
  }
}
fs.writeSync(handle,slopes);fs.writeSync(handle,ground);

let total=0;
for(let i=Math.floor(min/72);i<=Math.min(-3,Math.floor(max/72));i++){
  const scene=district(i,{kit},false,false);
  if(lamps)scene.userData.sources.forEach(lamps.include);
  for(const m of scene.children){
    if(m===scene.userData.glass)continue;
    const {attributes,index}=m.geometry;
    const floor=m===scene.userData.floor;
    const pos=attributes.position.array,inks=attributes.tint.array,details=attributes.detail.array;
    const triangles=index.array,indices=new Uint32Array(triangles.length);
    const palette=new Float32Array(triangles.length/3*2);
    let n=0;
    for(let j=0;j<triangles.length;j+=3){
      const t=triangles[j],k=t*3,h=triangles[j+1]*3,l=triangles[j+2]*3;
      const mat=details[k],strength=details[k+1];
      // Leaves are alpha tested in the live shadow pass. A solid quad in
      // Embree would give every tree an artificial opaque outer hull.
      if(floor?mat===PAVE.mark||mat===PAVE.tactile:mat===MAT.leaf||mat===MAT.pennant||mat===MAT.filament||strength<=-74)continue;
      if(Math.min(pos[k+1],pos[h+1],pos[l+1])>survey.high+30)continue;
      if(Math.max(details[k+2],details[h+2],details[l+2])<a-w/2-48||
         Math.min(details[k+2],details[h+2],details[l+2])>a+w/2+48||
         Math.max(pos[k+2],pos[h+2],pos[l+2])< -max||Math.min(pos[k+2],pos[h+2],pos[l+2])> -min)continue;
      indices[n]=t;indices[n+1]=h/3;indices[n+2]=l/3;
      let albedo=(inks[k]*.29+inks[k+1]*.6+inks[k+2]*.11)**2,emit=0;
      if(!floor){
        if(lamps)lamps.collect(mat,strength,pos,k,h,l,inks);
        if(mat===MAT.bay||mat===MAT.stock){
          albedo*=.26;emit=(strength%1)*.64;
        }else if(mat===MAT.mirror){
          albedo*=.44;emit=strength*.095;
        }else if([MAT.shop,MAT.plaza,MAT.showroom,MAT.inside,MAT.sundries,MAT.trade,
          MAT.tradeRoom,MAT.print,MAT.arcadeView,MAT.local,MAT.sign,MAT.arcade,MAT.shopSign,MAT.shopSign+1,MAT.shopSign+2].includes(mat)){
          albedo*=.3;emit=strength*.34;
        }else if(mat===MAT.lit||mat===MAT.shine||mat===31)emit=strength*albedo;
        else if(mat===MAT.glass||mat===MAT.curtain||mat===MAT.smokeGlass){albedo*=.52;emit=albedo*strength}
        else if(mat===MAT.flat){albedo*=.123;emit=[0,4,6,7,9,11].includes(Math.floor(strength))?.058:.016}
        else if(mat===1||mat===2)albedo*=.4;
      }
      const at=n/3*2;
      palette[at]=Math.min(albedo*.85,.58);palette[at+1]=Math.min(emit,2.25);
      n+=3;
    }
    if(!n)continue;
    fs.writeSync(handle,new Uint32Array([pos.length/3,n/3]));
    fs.writeSync(handle,pos);
    fs.writeSync(handle,indices.subarray(0,n));
    fs.writeSync(handle,palette.subarray(0,n/3*2));
    total+=n/3;
  }
}
fs.closeSync(handle);
if(lamps)fs.writeFileSync(lit,JSON.stringify(lamps.finish()));
console.log(id,total,'triangles for Embree');

