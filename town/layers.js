import * as T from '../dayou/engine.js';

// Array layers avoid sampler exhaustion on 16-unit WebGL 2 devices.
// Only the temporary canvas is CPU readable. WebGL cannot unpack flipY
// on an array of bytes, so flip in canvas space and keep material UVs.
export function layers(images,size){
  const c=document.createElement('canvas');
  c.width=c.height=size;
  const ctx=c.getContext('2d',{willReadFrequently:true});
  const pixels=new Uint8Array(4*size*size*images.length);
  ctx.translate(0,size);ctx.scale(1,-1);
  for(const [i,map] of images.entries()){
    ctx.clearRect(0,0,size,size);
    ctx.drawImage(map.image,0,0,size,size);
    pixels.set(ctx.getImageData(0,0,size,size).data,i*4*size*size);
  }
  const tex=new T.DataArrayTexture(pixels,size,size,images.length);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.generateMipmaps=true;
  tex.minFilter=T.LinearMipmapLinearFilter;
  tex.magFilter=T.LinearFilter;
  tex.anisotropy=4;
  tex.needsUpdate=true;
  return tex;
}

