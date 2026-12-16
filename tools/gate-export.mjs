// Extend the town assembly by the separate Dayou square. These are
// original runtime batches too, centred on the same world origin.
import {Scene,BufferAttribute} from '../dayou/engine.js';
import {square} from '../dayou/square.js';
import {lampRows,gateX,gateS} from '../dayou/route.js';
import {Yard} from '../dayou/mesh.js';
import {MAT,PAVE} from '../town/mesh.js';
import assert from 'node:assert/strict';

export const gateCameras=[
  ['nanmen.front','城外仰望'],['nanmen.whole','门前远望'],['gate.flank','斜看三券'],
  ['gate.tablet','匾额与石栏'],['gate.cornice','檐下与木构'],['gate.creeper','墙面藤蔓'],
  ['nanmen.west','西券'],['nanmen.middle','中券'],['nanmen.east','东券'],
  ['nanmen.alley','穿门入街'],['foodLane.tea','油茶摊'],['nanmen.reverse','广场回望'],
  ['nanmen.backlit','入夜 · 广场回望'],['nanmen.lit','入夜 · 摊前'],
  ['nanmen.eaves','入夜 · 檐灯'],['nanmen.night','入夜 · 城外']
];

export function courtMeshes(write,report){
  report.courtLamps=[];
  for(const s of lampRows)for(const sign of [-1,1]){
    report.courtLamps.push([gateX+sign*10.71,s,4.856]);
  }
  report.courtLamps.push([gateX,gateS-3.73,6.371]);
  const scene=new Scene(),materials={
    square:[PAVE.court,'广场铺地'],limestone:[MAT.grain,'广场石作'],timber:[MAT.timber,'广场木构'],
    tiles:[MAT.roof,'广场青瓦'],wall:[MAT.wall,'端墙'],leaves:[MAT.leaf,'广场树冠'],
    bark:[MAT.bark,'广场树干'],plaque:[82,'桃花源匾额'],lit:[MAT.lit,'广场窗灯与灯笼']
  };
  square(new Yard(scene,{}));
  const names=new Set();
  for(const [i,mesh] of scene.children.entries()){
    const key=mesh.userData.kind;
    names.add(key);
    const [type,label]=materials[key];
    const area=mesh.name.split(':')[1],geometry=mesh.geometry;
    const n=geometry.attributes.position.count;
    const detail=new Float32Array(3*n);
    for(let j=0;j<n;j++){
      detail[j*3]=type;
      detail[j*3+1]=key==='lit'?.38:0;
    }
    geometry.setAttribute('detail',new BufferAttribute(detail,3));
    const item={id:label+' · '+area};
    write(geometry,{file:'square-'+i+'.bin',i:1,kind:key==='square'?1:0,old:false,
      ranges:[{object:i,kind:'square',item,first:0,last:geometry.index.count/3}]});
  }
  assert.deepEqual(names,new Set(Object.keys(materials)));
}
