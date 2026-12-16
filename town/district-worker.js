import {district} from './town.js';

let kit;
self.onmessage=({data})=>{
  if(data.kit){kit=data.kit;return}
  const {i,far}=data;
  const group=district(i,{kit,solid:[],wet:null,windows:null},far,!!data.past);
  const transfer=[];
  const parts=group.children.map(obj=>{
    const g=obj.geometry,s=g.boundingSphere;
    const attributes={};
    for(const [name,attr] of Object.entries(g.attributes)){
      attributes[name]=attr.array;
      transfer.push(attr.array.buffer);
    }
    transfer.push(g.index.array.buffer);
    return {attributes,groups:g.groups,indices:g.index.array,sphere:[...s.center.toArray(),s.radius],floor:group.userData.floor===obj,glass:group.userData.glass===obj};
  });
  self.postMessage({...data,parts,pots:group.userData.pots},transfer);
};
