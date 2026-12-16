import * as T from './engine.js';
import {shopArt} from '../town/trading-art.js';
import {shopSigns} from '../town/shop-art.js';
import {districtArt} from '../town/district-art.js';
import {Yard, rng} from './mesh.js';
import {buildCave,banks} from './terrain.js';
import {structures} from './buildings.js';
import {plant} from './garden.js';
import {square} from './square.js';
import {axis,width} from './route.js';
import {vertex,surface} from './lighting.js';
import * as air from './air.js';
import {glow,upsample,lens} from './camera.js';
import {lateral,river} from '../town/plan.js';
import {Town} from '../town/town.js';
import {streetPrograms} from '../town/light.js';
import {layers} from '../town/layers.js';
import {scans} from '../town/scans.js';
import {count as flagNodes,frames as flagFrames,decodeWind} from '../town/pennants.js';
import {streamLights} from '../town/probes.js';
import {decodeKit} from '../town/kit.js';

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
export function stamp(text,tablet=false){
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
async function compressed(path){
  const response=await fetch(URLof(path));
  if(!response.ok)throw Error('无法读取 '+path);
  let bytes=new Uint8Array(await response.arrayBuffer());
  if(bytes[0]===31&&bytes[1]===139){
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    bytes=new Uint8Array(await new Response(stream).arrayBuffer());
  }
  return bytes;
}
async function loadBounce(){
  const bytes=await compressed('maps/bounce.bin.gz');
  if(bytes.length!==192*88*1024*2)throw Error('大酉洞光照贴图不完整');
  const field=new T.Data3DTexture(bytes,192,88,1024);
  field.format=T.RGFormat;
  field.magFilter=field.minFilter=T.LinearFilter;
  field.needsUpdate=true;
  return field;
}
// The old town uses only one of the river maps and a few shared materials.
// Defer the rest until the visitor approaches the cave or jumps to it.
const caveMaps=new Set(['karst','strata','moss','straw','plank','bark','dirt','iron','stone','wall']
  .flatMap(key=>[key,key+'N']).concat(['river','paving','woodN','concreteN','tilesN']));
async function decodeImage(tex,path){
  const img=new Image();
  img.src=URLof(path);
  await img.decode();
  tex.image=img;
  tex.needsUpdate=true;
}
async function decodeLater(tex,path){
  // A decoded <img> can be evicted before its first use. Uploading those
  // images then decodes the WebPs synchronously on the rendering thread.
  // Keep an oriented bitmap so context recovery can also reuse its pixels.
  if(!globalThis.createImageBitmap)return decodeImage(tex,path);
  const response=await fetch(URLof(path));
  if(!response.ok)throw Error('无法读取 '+path);
  const blob=await response.blob();
  try{
    tex.image=await createImageBitmap(blob,{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'});
    tex.flipY=false;
  }catch{
    const url=URL.createObjectURL(blob);
    try{return await decodeImage(tex,url)}
    finally{URL.revokeObjectURL(url)}
  }
  tex.needsUpdate=true;
}
async function stageImages(pending){
  // Don't start 25 simultaneous requests at the crossing. A failed map
  // stays empty, but the rest can finish and won't be decoded on retry.
  let failure;
  async function next(){
    while(pending.length){
      const [tex,path]=pending.shift();
      try{await decodeLater(tex,path)}
      catch(error){failure??=error}
    }
  }
  await Promise.all([next(),next(),next()]);
  if(failure)throw failure;
}
async function assets(progress,compact,start,weather,defer){
  const list={hills:'maps/ridge.webp',leaves:'maps/foliage.webp'};
  for(const sky of ['day','rain','blue'])list[sky]='../town/textures/scans/sky-'+sky+'.webp';
  for(const asset of ['residential','balconies','shops','ridge','arcades','plaza','faces','coats','hejie','branches','sundries','upland','blossom','reflections','neighbourhood','home','small','local','arcade','poster','hair'])list[asset]='../town/textures/'+asset+'.webp';
  for(const [name,path] of Object.entries({karst:'maps/karst',strata:'maps/strata',moss:'maps/moss',stone:'maps/stone',paving:'maps/paving',river:'maps/river',wall:'maps/wall',straw:'maps/straw',plank:'maps/plank',wood:'maps/wood',bark:'maps/bark',dirt:'maps/dirt',iron:'maps/iron',concrete:'maps/concrete',tiles:'maps/tiles'})){
    list[name]=path+'.webp'; list[name+'N']=path+'-n.webp';
  }
  const maps={},later=[];
  let done=0;
  const data=Promise.all([defer?null:loadBounce(),compressed('../town/street.bin.gz'),compressed('../town/tea-light.bin.gz'),
    streamLights(compressed,start,weather),scans(compact),compressed('../town/valley.bin.gz'),compressed('../town/flags.bin.gz')]);
  const relief=fetch(URLof('maps/relief.bin')).then(r=>r.arrayBuffer());
  await Promise.all(Object.entries(list).map(async ([k,path])=>{
    const tex=maps[k]=new T.Texture();
    tex.anisotropy=k==='leaves'?2:4;
    if(k!=='hills')tex.wrapS=tex.wrapT=T.RepeatWrapping;
    if(['day','rain','blue'].includes(k))tex.wrapT=T.ClampToEdgeWrapping;
    if(defer&&caveMaps.has(k)){later.push([tex,path]);return}
    await decodeImage(tex,path);
    progress(.06+.34*(++done/(Object.keys(list).length-later.length)),defer?'铺设老城街道与水岸':'铺设岩层与水岸');
  }));
  await document.fonts.load('72px MaShan','桃花源').catch(()=>{});
  const faces=['residential','balconies','shops','arcades','plaza','faces','coats','hejie','branches','sundries','upland','blossom','reflections'];
  // Reserve texture unit 15 for the flags in the vertex program. The
  // original roof tile is also used by the cave and stays available there.
  maps.facades=layers([...faces.map(key=>maps[key]),districtArt(),maps.neighbourhood,maps.home,maps.small,maps.local,...shopSigns(),shopArt(maps.arcade,maps.poster),maps.arcade,maps.hair,maps.tiles],compact?936:1254);
  for(const key of [...faces,'neighbourhood','home','small','local','arcade','poster','hair'])delete maps[key];
  const [bounce,street,light,irradiance,surfaces,profiles,wind]=await data;
  maps.flags=new T.DataTexture(decodeWind(wind),flagNodes,flagFrames*2,T.RGBAFormat,T.FloatType);
  maps.flags.needsUpdate=true;
  if(profiles.length!==768*64*5*4)throw Error('山谷高程剖面不完整');
  const valley=maps.valley=new T.Data3DTexture(profiles,768,64,5);
  valley.minFilter=valley.magFilter=T.LinearFilter;
  valley.wrapS=T.RepeatWrapping;
  valley.needsUpdate=true;
  Object.assign(maps,irradiance,surfaces);
  if(light.length!==320*960)throw Error('茶馆光照贴图不完整');
  const teaLight=new T.DataTexture(light,320,960,T.RedFormat);
  teaLight.minFilter=teaLight.magFilter=T.LinearFilter;
  teaLight.needsUpdate=true;
  return {...maps,...textures(),plaque:stamp('桃花源',true),bounce,teaLight,later,kit:decodeKit(street.buffer),relief:new Uint8Array(await relief)};
}
function materials(maps,globals){
  const make=(tex,option='',extra='moss',bump=tex+'N')=>shader(vertex,surface,{
    ...globals,...uniforms({diffuse:maps[tex],bump:maps[bump],extra:maps[extra],extraN:maps[extra+'N'],moss:maps.moss,mossN:maps.mossN,letters:maps.letters})
  },Object.fromEntries(option.split(' ').filter(Boolean).map(m=>[m,1])));
  return {cliff:make('karst','ROCK CLIFF','strata'),stone:make('stone','ROCK'),
    soil:make('dirt','ROCK'),limestone:make('concrete'),paving:make('paving','PAVING'),
    wall:make('wall'),timber:make('wood','PLANK'),bark:make('bark'),straw:make('straw','STRAW'),
    iron:make('iron'),tiles:make('tiles','TILES'),leaves:make('leaves','LEAF'),
    reed:make('wood'),library:make('library','SIGN','moss','woodN'),plank:make('plank','PLANK'),
    plaque:make('plaque','SIGN EMBLEM','moss','woodN'),lit:make('concrete','LIT'),
    square:make('paving','PAVING SQUARE')};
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
    // The canvas receives a single fullscreen triangle. Multisample the
    // actual HDR geometry target, with the highest shared colour/depth count.
    const gl=r.getContext();
    const counts=type=>Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,type,gl.SAMPLES)||[]);
    const available=counts(gl.RGBA16F),depth=counts(gl.DEPTH_COMPONENT24);
    this.sampleLimit=[4,2].find(n=>available.includes(n)&&depth.includes(n))||0;
    this.main.resolveDepthBuffer=false;
    this.glare=Array.from({length:4},()=>rt());
    this.bloom=Array.from({length:5},()=>rt());
    this.exposure=[rt(),rt()];
    this.history=[rt(),rt()];
    this.t=0;this.frame=0;
    this.first=true;
  }
  async init(progress,start,stream=true){
    const defer=stream&&start.s< -640;
    const loading=assets(progress,this.options.quality==='low',start,this.options.weather,defer);
    // Submit the terrain, actors and shop materials to ANGLE while the
    // photo layers decode. Match the final target and the instancing flag.
    const programs=streetPrograms();
    const models=new T.Scene(),plane=this.flat.geometry;
    for(const m of [...programs.solid,programs.wet,programs.horizon,programs.windows])models.add(new T.Mesh(plane,m));
    for(const m of [programs.prop,programs.panes])models.add(new T.InstancedMesh(plane,m,1));
    this.r.setRenderTarget(this.main);
    this.r.compile(models,this.camera);
    this.r.setRenderTarget(null);
    const maps=await loading;
    this.later=maps.later;
    this.caveReady=!defer;
    this.skies={day:maps.day,rain:maps.rain,blue:maps.blue};
    const g=this.g=uniforms({time:0,cloudDay:0,blueHour:0,snowCover:0,skyTurn:0,dome:maps.day,volume:maps.volume,bounce:maps.bounce,stream:maps.stream,mirror:0,indirect:1,torch:0,look:new V(),
      southShadow:null,southVP:new M(),southDir:new V(),northShadow:null,northVP:new M(),northDir:new V(),
      sunShadow:null,sunVP:new M(),sunDir:new V(),invCamera:new M()});
    this.town=new Town(maps,g,this.mirror.texture,programs);
    this.town.warm(start,this.options.quality);
    const mats=this.terrain=materials(maps,g),yard=new Yard(this.scene,mats);
    progress(.43,'雕刻大酉洞');await yieldFrame();
    const ledges=buildCave(yard,maps.relief);
    progress(.54,'沿桃花溪铺设栈道');await yieldFrame();
    banks(yard);structures(yard);
    progress(.65,'栽植山林');await yieldFrame();
    plant(yard,ledges);
    square(yard);
    progress(.74,'烘焙洞口天光');await yieldFrame();
    this.shadows(mats);
    const waterGeom=new T.PlaneGeometry(152,390);
    waterGeom.rotateX(-Math.PI/2);waterGeom.translate(0,0,-105);
    this.water=new T.Mesh(waterGeom,shader(air.waterVertex,air.water,{
      ...g,...uniforms({mirrorVP:new M(),reflection:this.mirror.texture,bed:maps.river,bedN:maps.riverN,ripples:1})
    }));
    this.water.renderOrder=-1;
    this.scene.add(this.water);
    // One representative per material is sufficient. These are the real
    // meshes and HDR targets, including the square and reflected water.
    this.caveSurfaces=[...new Map(this.scene.children.map(mesh=>[mesh.material,mesh])).values()];
    // Some shared town textures may not have been drawn yet on this route.
    this.caveImages=[...caveMaps,'letters','plaque','library','tiles','wood',
      'concrete','pavingN','riverN','leaves','stream'].map(k=>maps[k]);
    this.prepareApproach();
    this.square=this.scene.children.find(o=>o.userData.kind==='square');
    Object.assign(mats.square.uniforms,uniforms({reflection:this.mirror.texture,mirrorVP:new M(),wetPlane:0}));
    for(const key of ['movingLights','shoes','patchX','patchS','shoeOrigin']){
      mats.square.uniforms[key]=this.town.materials.uni[key];
    }
    this.scene.traverse(o=>{o.updateMatrix();o.matrixAutoUpdate=false});
    progress(.83,'点亮酉阳老城');
    const pass=(frag,values,defines)=>{
      const mat=shader(air.quad.replace(/\buv\b/g,"screenUV"),frag.replace(/\buv\b/g,"screenUV"),{...g,...uniforms(values)},defines);
      mat.depthTest=mat.depthWrite=false;
      return mat;
    };
    this.sky=pass(air.sky,{hills:maps.hills,ridge:maps.ridge,facades:maps.facades,valley:maps.valley,eyeS:0,eyeY:0,across:0,oldPhoto:0});
    this.taa=pass(air.temporal,{src:this.color.texture,history:null,eye:this.camera.position,previousVP:new M(),valid:0});
    this.fog=pass(air.fog,{src:this.main.texture,eye:this.camera.position,mist:1,shafts:1},{STEPS:40});
    this.comp=pass(air.compose,{src:this.main.texture,vapor:this.atmos.texture,ao:1});
    this.meter=pass(air.meter,{src:this.color.texture,prev:null,adapt:1});
    this.blur=pass(glow,{src:null,first:1});
    this.reconstruct=pass(upsample,{fine:null,coarse:null,weight:0});
    this.lens=pass(lens,{sceneColor:this.color.texture,meter:null,noiseMap:maps.noise,grain:.018,distort:.042,fringe:.0012,halo:.192,
      ev:0,aspect:1,sharpness:.62,memory:0,
      glare:this.glare[0].texture});
    progress(.9,'调整镜头与曝光');
    this.resize();
    await yieldFrame();
  }
  loadCave(){
    if(this.caveReady)return Promise.resolve();
    if(!this.loadingCave){
      // Keep all successful decodes on retry. Shadows are built at startup
      // from actual geometry and the shared leaf atlas, without these maps.
      const jobs=[stageImages(this.later.filter(([tex])=>!tex.image))];
      if(!this.g.bounce.value)jobs.push(loadBounce().then(t=>this.g.bounce.value=t));
      this.loadingCave=Promise.allSettled(jobs).then(results=>{
        const error=results.find(q=>q.status==='rejected');
        if(error)throw error.reason;
        this.later.length=0;
        this.caveReady=this.first=true;
      }).finally(()=>{this.loadingCave=null});
    }
    return this.loadingCave;
  }
  prepareApproach(){
    this.approach={mesh:0,image:0,done:false};
  }
  warmApproach(s){
    const work=this.approach;
    if(work.done||s<=-640)return;
    // A direct jump is already using those materials. Only the northbound
    // approach has time to stage GPU work before the first view at -335.
    if(s> -335){work.done=true;return}
    const r=this.r;
    if(work.mesh<this.caveSurfaces.length){
      if(this.frame%4)return;
      const target=r.getRenderTarget();
      r.setRenderTarget(this.main);
      try{r.compile(this.caveSurfaces[work.mesh++],this.camera,this.scene)}
      finally{r.setRenderTarget(target)}
      return;
    }
    if(!this.caveReady||this.frame%2)return;
    if(work.image<this.caveImages.length)r.initTexture(this.caveImages[work.image++]);
    else{
      r.initTexture(this.g.bounce.value);
      work.done=true;
    }
  }
  shadows(mats){
    const r=this.r;
    this.shadowMaps=[];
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
      this.shadowMaps.push(shadow);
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
    shade('sun',[.49,.92,-.16],[0,8,-63],136,468,2048,4096);
    this.scene.children.forEach((o,i)=>o.material=all[i]);
    depth.dispose();leaf.dispose();
    r.setRenderTarget(null);
  }
  releaseContext(){
    // Detach the old renderer's disposal callbacks *while it is lost*.
    // Otherwise the next resize or district eviction attempts to delete
    // buffers and vertex arrays belonging to the previous WebGL context.
    // Three keeps the CPU-side geometry, uniforms and texture sources.
    const {shade,rain}=this.town;
    const resources=new Set([this.main,this.mirror,this.color,this.atmos,
      ...this.glare,...this.bloom,...this.exposure,...this.history,...this.shadowMaps,
      ...shade.views.map(v=>v.target),rain.target]);
    const mats=new Set([this.sky,this.taa,this.fog,this.comp,this.meter,this.blur,
      this.reconstruct,this.lens,shade.depth,rain.moving.material]);
    for(const scene of [this.scene,this.town.world,this.fullscreen,rain.moving.world])scene.traverse(o=>{
      if(o.isInstancedMesh)resources.add(o);
      if(o.geometry)resources.add(o.geometry);
      if(Array.isArray(o.material))o.material.forEach(m=>mats.add(m));
      else if(o.material)mats.add(o.material);
    });
    for(const mat of mats){
      resources.add(mat);
      for(const {value} of Object.values(mat.uniforms||{})){
        if(value?.isTexture&&!value.isRenderTargetTexture)resources.add(value);
      }
    }
    for(const item of resources)item?.dispose();
  }
  restore(){
    // Three restores the WebGL state and re-uploads retained buffers. Passes
    // whose pixels only lived on the GPU must be generated again as well.
    this.r.autoClear=false;
    this.prepareApproach();
    this.resize();
    this.town.shade.centre=null;
    this.town.rain.past=undefined;
    const {lights}=this.town;
    for(const texture of [lights.skyLight,lights.roadLight,lights.lampLight]){
      if(!texture)continue;
      texture.clearLayerUpdates();texture.needsUpdate=true;
    }
    this.water.visible=false;
    this.square.visible=true;
    this.shadows(this.terrain);
    this.water.visible=true;
    this.first=true;
  }
  resize(aspect=this.frameAspect||0){
    this.frameAspect=aspect;
    const q=this.options.quality;
    const factor={low:.72,high:1,ultra:1.38}[q];
    const w=aspect?Math.min(innerWidth,innerHeight*aspect):innerWidth,h=aspect?w/aspect:innerHeight;
    const px=Math.min(Math.min(1.8,devicePixelRatio)*factor,Math.sqrt(({low:1100000,high:3050000,ultra:6500000}[q])/(w*h)));
    const width=Math.round(w*px),height=Math.round(h*px);
    const samples=q==='low'?0:this.sampleLimit;
    if(samples!==this.main.samples){
      this.main.dispose();
      this.main.samples=samples;
    }
    this.r.setSize(width,height,false);
    this.camera.aspect=w/h;
    this.camera.updateProjectionMatrix();
    const set=(target,scale)=>target.setSize(Math.ceil(width*scale),Math.ceil(height*scale));
    set(this.history[0],1);set(this.history[1],1);set(this.main,1);set(this.color,1);
    set(this.atmos,q==='low'?.32:.5);
    set(this.mirror,q==='low'?.4:q==='ultra'?.83:.61);
    this.glare.forEach((b,i)=>set(b,1/(2<<i)));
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
    this.square.visible=!reflected;
    this.g.mirror.value=reflected?(this.square.material.uniforms.wetPlane.value?2:1):0;
    this.g.invCamera.value.copy(c.matrixWorld).setPosition(0,0,0).multiply(c.projectionMatrixInverse);
    r.setRenderTarget(target);r.clear();
    this.pass(this.sky,target);
    if(this.sky.uniforms.eyeS.value> -335)r.render(this.scene,c);
    this.town.draw(r,c,reflected);
  }
  draw(p,dt){
    const o=this.options,c=this.camera,r=this.r;
    this.t+=dt;this.sky.uniforms.eyeS.value=p.s;this.sky.uniforms.eyeY.value=p.y;
    this.sky.uniforms.across.value=lateral(p)-river;
    this.sky.uniforms.oldPhoto.value=+!!p.past;
    // Keep the original print's horizontal framing. A bookmarked print
    // should compare identically in landscape and in a tall phone window.
    const fov=p.album?Math.atan(Math.tan(p.fov*Math.PI/360)*16/9/c.aspect)*360/Math.PI:
      p.fov+o.fov+Math.max(0,1.18-c.aspect)*19;
    // Preserve depth precision on shop lettering and shallow window returns.
    // The cave still needs the original near plane at the tight passages.
    const near=p.s< -180?.19:.045;
    if(c.fov!==fov||c.near!==near){c.fov=fov;c.near=near;c.updateProjectionMatrix()}
    c.position.set(p.x,p.y,-p.s);
    c.rotation.set(p.pitch,-p.yaw,p.roll||0,'YXZ');
    c.getWorldDirection(this.g.look.value);
    this.g.indirect.value=+o.gi;
    this.g.torch.value=+o.torch;
    this.g.time.value=this.t;
    const blend=Math.max(0,Math.min(1,(-p.s-76)/69));
    const weather=p.past?'rain':p.riverLens?'day':p.weather||o.weather;
    const snow=this.g.snowCover.value=+!!(p.riverLens&&p.frost&&!p.past);
    this.town.lights.weather=weather;
    const weight=blend*blend*(3-2*blend);
    const day=this.g.cloudDay.value=weather==='day'?weight:0;
    const blue=this.g.blueHour.value=weather==='blue'?weight:0;
    this.g.dome.value=this.skies[weather]||this.skies.day;
    this.g.skyTurn.value=(weather==='day'?.54238:weather==='blue'?.8422:.1281)+.0037*Math.sin(this.t*.021);
    const rc=this.other;
    const riverMirror=this.town.prepare(p,o.quality,dt);
    this.town.shade.update(r,this.town,p,o.quality);
    this.town.rain.update(r,p,o.quality,weather==='rain');
    const floorMirror=p.s< -91;
    const square=this.square.material.uniforms;
    square.wetPlane.value=+floorMirror;
    rc.copy(c);rc.updateProjectionMatrix();
    const level=riverMirror||floorMirror?this.town.materials.uni.plane.value:0;
    rc.position.y=2*level-c.position.y;
    rc.rotation.set(-p.pitch,-p.yaw,-(p.roll||0),'YXZ');
    this.drawWorld(rc,this.mirror,true);
    this.water.material.uniforms.mirrorVP.value=vp(rc);
    square.mirrorVP.value=vp(rc);
    this.town.materials.uni.mirrorVP.value.copy(square.mirrorVP.value);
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
    const last=o.quality==='low'?2:4;
    for(let j=0;j<=last;j++){
      const b=this.bloom[j];
      this.blur.uniforms.src.value=src.texture;
      this.blur.uniforms.first.value=src===this.history[0]?1:0;
      this.pass(this.blur,b);
      src=b;
    }
    for(let i=last-1;i>=0;i--){
      const up=this.reconstruct.uniforms;
      up.coarse.value=src.texture;
      up.fine.value=this.bloom[i].texture;
      up.weight.value=[.75,.704,.62,.45][i];
      this.pass(this.reconstruct,this.glare[i]);
      src=this.glare[i];
    }
    const l=this.lens.uniforms;
    l.memory.value=this.town.materials.uni.historyMix.value;
    l.meter.value=this.exposure[0].texture;
    l.sceneColor.value=this.history[0].texture;
    l.ev.value=o.ev-.085+day*.68+l.memory.value*.846-blue*.34+snow*.29;this.frame++;
    this.pass(this.lens,null);
    this.warmApproach(p.s);
    if(this.error)throw this.error;
    this.first=false;
  }
}
