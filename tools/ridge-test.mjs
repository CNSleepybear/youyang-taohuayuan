// Project through the actual indexed foliage and limestone at both portals.
// Assume even transparent leaves are opaque. This also tests the root and
// branch geometry behind the front edge of every cluster.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {Scene,MeshBasicMaterial,DoubleSide,Raycaster,Vector3} from '../dayou/engine.js';
import {Yard} from '../dayou/mesh.js';
import {buildCave} from '../dayou/terrain.js';
import {hillside} from '../dayou/garden.js';

const scene=new Scene(),mat=new MeshBasicMaterial({side:DoubleSide});
const yard=new Yard(scene,{cliff:mat,bark:mat,leaves:mat});
const ledges=buildCave(yard,readFileSync(new URL('../dayou/maps/relief.bin',import.meta.url)));
const rock=scene.children.length;
hillside(yard,ledges);
const trees=scene.children.slice(rock);
const vertices=trees.map(o=>o.geometry.attributes.position);
const faces=trees.reduce((n,o)=>n+o.geometry.index.count/3,0);
assert(faces>0 && faces<60000,'Watch the number of added foliage triangles');
const roots=[0,0],crowns=[0,0];
for(const g of vertices){
  for(let i=0;i<g.count;i++){
    const x=g.getX(i),y=g.getY(i),s=-g.getZ(i);
    assert(Number.isFinite(x+y+s)&&y>4,'Keep all ridge growth off the walking route');
    if(y>33)crowns[Number(s>90)]++;
  }
}
for(const v of ledges)roots[Number(v.s>90)]++;
assert(roots.every(n=>n>500)&&crowns.every(n=>n>50));
const ray=new Raycaster(),eye=new Vector3(-2.76,2.55,41.2);
let min=Infinity,max=-Infinity,count=0;
for(let j=0;j<5;j++)for(let i=0;i<13;i++){
  const x=15.75+7.7*(i/12-.5),y=22.75+2.87*(j/4-.5);
  ray.set(eye,new Vector3(x-eye.x,y-eye.y,-38).normalize());
  const hit=ray.intersectObject(scene,true)[0];
  assert.equal(hit?.object.userData.kind,'cliff','Occlusion at '+[i,j]);
  min=Math.min(min,hit.point.z);
  max=Math.max(max,hit.point.z);
  count++;
}
assert(min>-5 && max<13,'Inscription must fit on the projected rock face');
console.log({roots,crowns,faces,count,min,max});
