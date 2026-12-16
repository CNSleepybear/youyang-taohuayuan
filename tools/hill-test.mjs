// Exclude distant terrain and skyline proxies from actual eye-level rooms.
// A collision test alone misses a hillside poking through a floor.
import assert from 'node:assert/strict';
import * as T from '../dayou/engine.js';
import {Horizon} from '../town/horizon.js';
import {landmarks,cityPose,tea,alley,westInset,bijin} from '../town/plan.js';
import views from './street-views.js';

const town={world:new T.Scene(),materials:{horizon:new T.MeshBasicMaterial({side:T.DoubleSide})},shown:[]};
const h=new Horizon(town);
const camera=new T.PerspectiveCamera(52,16/9,.03,145);
const ray=new T.Raycaster();
let count=0;
function clear(p,length){
  town.shown.length=0;
  h.show(p.s,134);
  town.world.updateMatrixWorld(true);
  camera.fov=p.fov;
  camera.position.set(p.x,p.y,-p.s);
  camera.rotation.set(p.pitch,-p.yaw,0,'YXZ');
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  ray.far=length;
  for(let j=-3;j<=3;j++)for(let k=-2;k<=2;k++){
    ray.setFromCamera(new T.Vector2(j/3,k/2),camera);
    const a=ray.intersectObjects(town.shown)[0];
    if(a)assert.fail([p.name||'Street',p.s,p.x,j,k,a.object.parent.name,a.distance].join(' '));
    count++;
  }
}
for(const zone of ['tea','west'])for(const [name,p] of Object.entries(views[zone]))clear({...p,name},8.3);
for(const p of landmarks)clear(p,8);
for(let i=0;i<=42;i++){
  const p=cityPose(-17-westInset-.517*i,alley.s,-Math.PI/2,-.14);
  clear(p,6.3);
  for(const sign of [-1,1])clear(cityPose(tea.a-i*.102,tea.s+sign*.26,-Math.PI/2,-.23),5.7);
}
for(let i=0;i<=57;i++)clear(cityPose(-8-i*.91,bijin,-Math.PI/2,-.28),6.3);
console.log('PASS:',count,'sight lines, including floor and table height');
