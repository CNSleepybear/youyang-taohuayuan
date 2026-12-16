// Indexed Blender meshes. One decoded copy per scene, no additional draw calls.
// Vertices are packed in tools/build_street.py in local, Z-up metres.
export function decodeKit(buffer) {
  const view=new DataView(buffer),decoder=new TextDecoder(),kit=new Map();
  const label=(at,size)=>decoder.decode(new Uint8Array(buffer,at,size)).split('\0')[0];
  if(label(0,4)!=='YY01')throw Error('街景模型版本不匹配');
  let at=4;
  while(at<buffer.byteLength){
    const id=label(at,12),n=view.getUint32(at+12,true),m=view.getUint32(at+16,true);
    at+=20;
    const verts=new Float32Array(n*8);
    for(let j=0;j<n;j++,at+=12){
      const i=j*8;
      for(let k=0;k<3;k++){
        verts[i+k]=view.getInt16(at+k*2,true)*.002;
        verts[i+k+5]=view.getUint8(at+8+k)/255;
      }
      verts[i+3]=view.getUint8(at+6);
      verts[i+4]=view.getUint8(at+7)*.02;
    }
    const indices=new Uint16Array(buffer,at,m);
    if(!id||kit.has(id)||m%3||indices.some(index=>index>=n))throw Error('街景模型损坏 '+id);
    at+=m*2;
    kit.set(id,{verts,indices});
  }
  return kit;
}

// X on the drawing runs to the viewer's right, -Y projects out from the wall.
// Rotate 90 degrees for side streets. Use the parcel's chord for every vertex.
export function insert(b,id,[x,y,s],side,width=1,across=false,tint=1,angle=0,paint=null,height=1,depth=1){
  const {verts:v,indices}=typeof id==='string'?b.kit.get(id):id;
  const base=b.pos.length/3;
  const anchor=b.anchor;
  const sin=Math.sin(angle),cos=Math.cos(angle);
  for(let i=0;i<v.length;i+=8){
    const d=v[i+1]*depth;
    const u=(v[i]*width*cos-d*sin)*side,h=(v[i]*width*sin+d*cos)*side;
    const a=x+(across?-u:h),z=s+(across?h:-u);
    b.pos.push(a+anchor.x+(z-anchor.s)*anchor.slope,y+v[i+2]*height,-z);
    const garment=v[i+3]===41;
    b.detail.push(v[i+3],garment?paint??0:v[i+4],a);
    if(paint&&v[i+3]===22)b.tint.push(v[i+5]*paint[0],v[i+6]*paint[1],v[i+7]*paint[2]);
    else b.tint.push(v[i+5]*tint,v[i+6]*tint,v[i+7]*tint);
    if(garment)b.tex.push(v[i]*1.55+.5,(v[i+2]-.528)*1.083);
    else if(v[i+3]===9)b.tex.push(v[i]*.361,v[i+1]*.361);
    else b.tex.push(v[i]*.37,v[i+2]*.37);
  }
  for(let i=0;i<indices.length;i++)b.indices.push(base+indices[i]);
}
