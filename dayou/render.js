import * as T from './engine.js';
import {Yard, rng} from './mesh.js';
import {buildCave,banks} from './terrain.js';
import {structures} from './buildings.js';
import {plant} from './garden.js';
import {axis,width} from './route.js';
import {vertex,surface} from './lighting.js';
import * as air from './air.js';
import {glow,lens} from './camera.js';

const V=T.Vector3,M=T.Matrix4;
const URLof=path=>new URL(path,import.meta.url);
const u=value=>({value});
const uniforms=obj=>Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,u(v)]));
const shader=(vertexShader,fragmentShader,values,defines={})=>new T.ShaderMaterial({
  vertexShader,fragmentShader,uniforms:values,defines,glslVersion:T.GLSL3,side:T.DoubleSide
});
const vp=c=>new M().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);
function rt(depthBuffer=false,w=1,h=1){
  return new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer});
}
function stamp(text,tablet=false){
  const c=document.createElement('canvas');
  c.width=1024;c.height=tablet?256:384;
  const ctx=c.getContext('2d');
  ctx.fillStyle=tablet?'#271d19':'#b9bbb2';
  ctx.fillRect(0,0,c.width,c.height);
  ctx.font=(tablet?200:274)+'px "MaShan","KaiTi",serif';
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle=tablet?'#e7cca0':'#67150f';
  Array.from(text).forEach((x,i)=>ctx.fillText(x,c.width*((i+.5)/text.length),c.height*.526));
  const tex=new T.Texture(c);tex.needsUpdate=true;
  return tex;
}
function textures() {
  const rand=rng(2706);
  const volume=new T.Data3DTexture(Uint8Array.from({length:64**3},()=>rand(0,256)),64,64,64);
  volume.format=T.RedFormat;
  volume.wrapS=volume.wrapT=volume.wrapR=T.RepeatWrapping;
  volume.minFilter=volume.magFilter=T.LinearFilter;
  volume.needsUpdate=true;
  const f=new Float32Array(1024*4);
  for(let i=0;i<1024;i++){
    const s=(i+.5)*390/1024-90;
    f[i*4]=axis(s); f[i*4+1]=width(s);
  }
  const stream=new T.DataTexture(f,1024,1,T.RGBAFormat,1015);
  stream.needsUpdate=true;
  const noise=new T.DataTexture(Uint8Array.from({length:256*256*4},()=>rand(0,256)),256,256);
  noise.wrapS=noise.wrapT=T.RepeatWrapping;
  noise.needsUpdate=true;
  return {volume,noise,stream,letters:stamp('桃花源'),library:stamp('太古藏书',true)};
}
async function loadBounce(){
  const response=await fetch(URLof('maps/bounce.bin.gz'));
  if(!response.ok)throw Error('无法读取大酉洞光照贴图');
  let bytes=new Uint8Array(await response.arrayBuffer());
  if(bytes[0]===31&&bytes[1]===139){
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    bytes=new Uint8Array(await new Response(stream).arrayBuffer());
  }
  if(bytes.length!==192*88*1024*2)throw Error('大酉洞光照贴图不完整');
  const field=new T.Data3DTexture(bytes,192,88,1024);
  field.format=T.RGFormat;
  field.magFilter=field.minFilter=T.LinearFilter;
  field.needsUpdate=true;
  return field;
}
async function assets(progress){
  const list={hills:'maps/ridge.webp',leaves:'maps/foliage.webp'};
  for(const [name,path] of Object.entries({karst:'maps/karst',strata:'maps/strata',moss:'maps/moss',stone:'maps/stone',paving:'maps/paving',river:'maps/river',wall:'maps/wall',straw:'maps/straw',plank:'maps/plank',wood:'maps/wood',bark:'maps/bark',dirt:'maps/dirt',iron:'maps/iron',concrete:'maps/concrete',tiles:'maps/tiles'})){
    list[name]=path+'.webp'; list[name+'N']=path+'-n.webp';
  }
  const maps={};
  let done=0;
  const bounce=loadBounce();
  const relief=fetch(URLof('maps/relief.bin')).then(r=>r.arrayBuffer());
  await Promise.all(Object.entries(list).map(async ([k,path])=>{
    const img=new Image();
    img.src=URLof(path);
    await img.decode();
    const tex=new T.Texture(img);
    tex.anisotropy=k==='leaves'?2:4;
    if(k!=='hills')tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.needsUpdate=true;
    maps[k]=tex;
    progress(.06+.34*(++done/Object.keys(list).length),'铺设岩层与水岸');
  }));
  await document.fonts.load('72px MaShan','桃花源').catch(()=>{});
  return {...maps,...textures(),bounce:await bounce,relief:new Uint8Array(await relief)};
}
function materials(maps,globals){
  const make=(tex,option='',extra='moss',bump=tex+'N')=>shader(vertex,surface,{
    ...globals,...uniforms({diffuse:maps[tex],bump:maps[bump],extra:maps[extra],extraN:maps[extra+'N'],moss:maps.moss,mossN:maps.mossN,letters:maps.letters})
  },Object.fromEntries(option.split(' ').filter(Boolean).map(m=>[m,1])));
  return {cliff:make('karst','ROCK CLIFF','strata'),stone:make('stone','ROCK'),
    soil:make('dirt','ROCK'),limestone:make('concrete'),paving:make('paving','PAVING'),
    wall:make('wall'),timber:make('wood','PLANK'),bark:make('bark'),straw:make('straw','STRAW'),
    iron:make('iron'),tiles:make('tiles','TILES'),leaves:make('leaves','LEAF'),
    reed:make('wood'),library:make('library','SIGN','moss','woodN'),plank:make('plank','PLANK')};
}
const yieldFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
export class Pipeline {
  constructor(canvas,options){
    const r=this.r=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false});
    if(!r.extensions.has('EXT_color_buffer_float'))throw Error('浏览器没有开启浮点渲染。请开启硬件加速并重新载入。');
    r.autoClear=false;
    r.debug.onShaderError=(gl,p,vs,fs)=>{
      const msg=gl.getShaderInfoLog(vs)+gl.getShaderInfoLog(fs)+gl.getProgramInfoLog(p);
      console.error(msg);
      this.error=Error('光照程序编译失败 '+msg.slice(0,190));
    };
    this.options=options;
    this.scene=new T.Scene();
    this.camera=new T.PerspectiveCamera(60,1,.045,475);
    this.other=new T.PerspectiveCamera();
    this.fullscreen=new T.Scene();
    this.screenCamera=new T.OrthographicCamera(-1,1,1,-1,0,2);
    this.flat=new T.Mesh(new T.PlaneGeometry(2,2));
    this.flat.frustumCulled=false;
    this.fullscreen.add(this.flat);
    this.main=rt(true);this.mirror=rt(true);this.atmos=rt();this.color=rt();
    this.bloom=Array.from({length:5},()=>rt());
    this.exposure=[rt(),rt()];
    this.history=[rt(),rt()];
    this.t=0;this.frame=0;
    this.first=true;
  }
  async init(progress){
    const maps=await assets(progress);
    const g=this.g=uniforms({time:0,volume:maps.volume,bounce:maps.bounce,stream:maps.stream,mirror:0,indirect:1,torch:0,look:new V(),
      southShadow:null,southVP:new M(),southDir:new V(),northShadow:null,northVP:new M(),northDir:new V(),
      sunShadow:null,sunVP:new M(),sunDir:new V(),invCamera:new M()});
    const mats=materials(maps,g),yard=new Yard(this.scene,mats);
    progress(.43,'雕刻大酉洞');await yieldFrame();
    buildCave(yard,maps.relief);
    progress(.54,'沿桃花溪铺设栈道');await yieldFrame();
    banks(yard);structures(yard);
    progress(.65,'栽植山林');await yieldFrame();
    plant(yard);
    progress(.74,'烘焙洞口天光');await yieldFrame();
    this.shadows(mats);
    const waterGeom=new T.PlaneGeometry(152,390);
    waterGeom.rotateX(-Math.PI/2);waterGeom.translate(0,0,-105);
    this.water=new T.Mesh(waterGeom,shader(air.waterVertex,air.water,{
      ...g,...uniforms({mirrorVP:new M(),reflection:this.mirror.texture,bed:maps.river,bedN:maps.riverN,ripples:1})
    }));
    this.water.renderOrder=-1;
    this.scene.add(this.water);
    this.scene.traverse(o=>{o.updateMatrix();o.matrixAutoUpdate=false});
    const pass=(frag,values,defines)=>{
      const mat=shader(air.quad.replace(/\buv\b/g,"screenUV"),frag.replace(/\buv\b/g,"screenUV"),{...g,...uniforms(values)},defines);
      mat.depthTest=mat.depthWrite=false;
      return mat;
    };
    this.sky=pass(air.sky,{hills:maps.hills,eyeS:0,eyeY:0});
    this.taa=pass(air.temporal,{src:this.color.texture,history:null,eye:this.camera.position,previousVP:new M(),valid:0});
    this.fog=pass(air.fog,{src:this.main.texture,eye:this.camera.position,mist:1,shafts:1},{STEPS:40});
    this.comp=pass(air.compose,{src:this.main.texture,vapor:this.atmos.texture,ao:1});
    this.meter=pass(air.meter,{src:this.color.texture,prev:null,adapt:1});
    this.blur=pass(glow,{src:null,first:1});
    this.lens=pass(lens,{sceneColor:this.color.texture,meter:null,noiseMap:maps.noise,grain:.016,distort:.042,fringe:.0012,halo:.132,
      ev:0,aspect:1,sharpness:.62,tick:0,
      ...Object.fromEntries(this.bloom.map((target,i)=>['bloom'+i,target.texture]))});
    progress(.9,'调整镜头与曝光');
    this.resize();
    await yieldFrame();
  }
  shadows(mats){
    const r=this.r;
    const depth=shader(vertex,'out vec4 col;void main(){col=vec4(1.);}',{});
    const leaf=shader(vertex,'in vec2 st;uniform sampler2D src;out vec4 col;void main(){ if(texture(src,st).a<.44)discard; col=vec4(1.);}',{src:mats.leaves.uniforms.diffuse});
    const all=this.scene.children.map(o=>o.material);
    this.scene.children.forEach(o=>{o.material=o.material===mats.leaves?leaf:depth});
    const compact=this.options.quality==='low'||this.r.capabilities.maxTextureSize<4096;
    const shade=(key,dir,at,w,h,resX,resY)=>{
      const d=new V(...dir).normalize();
      const c=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,1,530);
      if(key==='sun')c.up.set(0,0,-1);
      c.position.copy(new V(...at).addScaledVector(d,260));
      c.lookAt(...at);
      c.updateMatrixWorld();
      const x=compact?resX/2:resX,y=compact?resY/2:resY;
      const shadow=new T.WebGLRenderTarget(x,y);
      shadow.depthTexture=new T.DepthTexture(x,y,T.UnsignedIntType);
      shadow.depthTexture.compareFunction=515;
      shadow.depthTexture.minFilter=shadow.depthTexture.magFilter=T.LinearFilter;
      r.setRenderTarget(shadow);
      r.clear();r.render(this.scene,c);
      this.g[key+'Dir'].value=d;
      this.g[key+'VP'].value=vp(c);
      this.g[key+'Shadow'].value=shadow.depthTexture;
    };
    shade('south',[.092,.18,-1],[1,9,-143],57,58,2048,2048);
    shade('north',[-.12,.264,1],[0,10,-37],61,65,2048,2048);
    shade('sun',[.49,.92,-.16],[0,8,-105],108,361,2048,4096);
    this.scene.children.forEach((o,i)=>o.material=all[i]);
    depth.dispose();leaf.dispose();
    r.setRenderTarget(null);
  }
  resize(){
    const q=this.options.quality;
    const factor={low:.72,high:1,ultra:1.38}[q];
    const w=innerWidth,h=innerHeight;
    const px=Math.min(Math.min(1.8,devicePixelRatio)*factor,Math.sqrt(({low:1100000,high:3050000,ultra:6500000}[q])/(w*h)));
    const width=Math.round(w*px),height=Math.round(h*px);
    this.r.setSize(width,height,false);
    this.camera.aspect=w/h;
    this.camera.updateProjectionMatrix();
    const set=(target,scale)=>target.setSize(Math.ceil(width*scale),Math.ceil(height*scale));
    set(this.history[0],1);set(this.history[1],1);set(this.main,1);set(this.color,1);
    set(this.atmos,q==='low'?.32:.5);
    set(this.mirror,q==='low'?.4:q==='ultra'?.83:.61);
    this.bloom.forEach((b,i)=>set(b,1/(2<<i)));
    this.lens.uniforms.aspect.value=w/h;
    this.lens.uniforms.sharpness.value=q==='low'?.5:.86;
    const steps=q==='low'?20:q==='ultra'?56:40;
    if(this.fog.defines.STEPS!==steps){this.fog.defines.STEPS=steps;this.fog.needsUpdate=true}
    this.first=true;
  }
  pass(mat,target){
    this.flat.material=mat;
    this.r.setRenderTarget(target);
    this.r.render(this.fullscreen,this.screenCamera);
  }
  drawWorld(c,target,reflected){
    const r=this.r;
    c.updateMatrixWorld();
    this.water.visible=!reflected;
    this.g.mirror.value=reflected?1:0;
    this.g.invCamera.value.copy(c.matrixWorld).setPosition(0,0,0).multiply(c.projectionMatrixInverse);
    r.setRenderTarget(target);r.clear();
    this.pass(this.sky,target);
    r.render(this.scene,c);
  }
  draw(p,dt){
    const o=this.options,c=this.camera,r=this.r;
    this.t+=dt;this.sky.uniforms.eyeS.value=p.s;this.sky.uniforms.eyeY.value=p.y;
    const fov=p.fov+o.fov+Math.max(0,1.18-c.aspect)*19;
    if(c.fov!==fov){c.fov=fov;c.updateProjectionMatrix()}
    c.position.set(p.x,p.y,-p.s);
    c.rotation.set(p.pitch,-p.yaw,p.roll||0,'YXZ');
    c.getWorldDirection(this.g.look.value);
    this.g.indirect.value=+o.gi;
    this.g.torch.value=+o.torch;
    this.g.time.value=this.t;
    const rc=this.other;
    rc.copy(c);rc.updateProjectionMatrix();rc.position.y*=-1;
    rc.rotation.set(-p.pitch,-p.yaw,-(p.roll||0),'YXZ');
    this.drawWorld(rc,this.mirror,true);
    this.water.material.uniforms.mirrorVP.value=vp(rc);
    // Shift the primary ray by less than one pixel. The planar mirror uses
    // its own projection, shared by the projected texture lookup on the water.
    const idx=this.frame%8;
    c.projectionMatrix.elements[8]=([0,-.5,.5,-.75,.25,-.25,.75,-.875][idx])/this.main.width;
    c.projectionMatrix.elements[9]=([-.333,.333,-.778,-.111,.556,-.556,.111,.778][idx])/this.main.height;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    this.drawWorld(c,this.main,false);
    this.fog.uniforms.mist.value=o.mist;
    this.fog.uniforms.shafts.value=+o.air;
    this.pass(this.fog,this.atmos);
    this.comp.uniforms.ao.value=o.quality==='low'?.54:1;
    this.pass(this.comp,this.color);
    const temporal=this.taa.uniforms;
    temporal.history.value=this.history[0].texture;
    temporal.valid.value=this.first?0:1;
    this.pass(this.taa,this.history[1]);
    this.history.reverse();
    temporal.previousVP.value=vp(c);
    this.meter.uniforms.src.value=this.history[0].texture;
    this.meter.uniforms.prev.value=this.exposure[0].texture;
    this.meter.uniforms.adapt.value=this.first?1:1-Math.exp(-dt*2.42);
    this.pass(this.meter,this.exposure[1]);
    this.exposure.reverse();
    let src=this.history[0];
    for(const b of this.bloom) {
      this.blur.uniforms.src.value=src.texture;
      this.blur.uniforms.first.value=src===this.history[0]?1:0;
      this.pass(this.blur,b);
      src=b;
    }
    const l=this.lens.uniforms;
    l.meter.value=this.exposure[0].texture;
    l.sceneColor.value=this.history[0].texture;
    l.ev.value=o.ev-.085;l.tick.value=this.frame++;
    this.pass(this.lens,null);
    if(this.error)throw this.error;
    this.first=false;
  }
}
