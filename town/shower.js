import * as T from '../dayou/engine.js';
import {rng} from '../dayou/mesh.js';
import {rig} from './people.js';

// A top-down pass in metres. It sees the real tiled eaves, the bridge's
// superstructure, trees and awnings, and the water below the embankment.
// Use the same height for streaks, their short rebounds, and puddle ripples.
// Stack a 42 m moving tile over the 56 m static tile. Both keep the same
// texel pitch, and the road shader needs just one depth sampler on mobile.
const width=56,movingWidth=42,top=120,fall=128;
export const showerField=`
uniform highp sampler2D rainDepth;
uniform vec2 rainOrigin,rainMotion;
uniform float rainAmount;
float roofAt(vec2 p){
  vec2 uv=(p-rainOrigin)*vec2(1.,-1.)/${width}.+.5;
  vec2 mv=(p-rainMotion)*vec2(1.,-1.)/${movingWidth}.+.5;
  float depth=textureLod(rainDepth,uv*vec2(1.,4./7.),0.).r;
  if(max(abs(mv.x-.5),abs(mv.y-.5))<.5){
    vec2 at=mv*vec2(.75,3./7.)+vec2(0.,4./7.);
    depth=min(depth,textureLod(rainDepth,at,0.).r);
  }
  return ${top-1}.-depth*${fall}.;
}
`;
// Share the model vertex buffers and the live skeleton shader. A compact
// instance list rejects traffic outside the rain radius before drawing.
class MovingCover{
  constructor(town,u){
    this.town=town;
    this.world=new T.Scene();
    this.models=new Map();
    this.camera=new T.OrthographicCamera(-21,21,21,-21,1,fall+1);
    this.camera.up.set(0,0,-1);
    this.camera.position.set(0,top,0);
    this.camera.lookAt(0,0,0);
    this.material=new T.ShaderMaterial({
      side:T.DoubleSide,glslVersion:T.GLSL3,colorWrite:false,
      uniforms:{time:u.time,gardenDrive:u.gardenDrive},
      vertexShader:rig+`
        void main(){
          vec3 n=vec3(0.,1.,0.);
          vec3 p=(instanceMatrix*vec4(animate(position,n),1.)).xyz;
          gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        }`,
      fragmentShader:'out vec4 outColor;void main(){outColor=vec4(0.);}'
    });
  }
  meshFor(src){
    if(this.models.has(src))return this.models.get(src);
    const {start,count}=src.userData.rainCover,g=new T.BufferGeometry();
    g.setIndex(src.geometry.index);
    for(const key of ['position','limb'])g.setAttribute(key,src.geometry.attributes[key]);
    g.setDrawRange(start,count);
    const obj=new T.InstancedMesh(g,this.material,src.instanceMatrix.count);
    obj.instanceMatrix.setUsage(T.DynamicDrawUsage);
    obj.frustumCulled=false;obj.matrixAutoUpdate=false;
    this.world.add(obj);this.models.set(src,obj);
    return obj;
  }
  draw(renderer,center){
    const {camera,world}=this;
    camera.position.set(center.x,top,center.y);
    camera.updateMatrixWorld();
    this.covers=0;
    for(const obj of this.models.values())obj.visible=false;
    for(const src of this.town.life.models.values()){
      const cover=src.userData.rainCover;
      if(!src.visible||!cover||!src.count)continue;
      const mat=src.instanceMatrix.array,limit=movingWidth*.5+cover.reach;
      let obj=null;
      for(let j=0;j<src.count;j++){
        const k=j*16;
        if(Math.abs(mat[k+12]-center.x)>limit||Math.abs(mat[k+14]-center.y)>limit)continue;
        if(!obj){obj=this.meshFor(src);obj.count=0;obj.visible=true}
        obj.instanceMatrix.array.set(mat.subarray(k,k+16),obj.count++*16);
      }
      if(obj){obj.instanceMatrix.needsUpdate=true;this.covers+=obj.count}
    }
    renderer.clear();
    if(this.covers)renderer.render(world,camera);
  }
}
function drops(uni){
  const g=new T.InstancedBufferGeometry();
  const n=18248,random=rng(66490);
  g.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));
  g.setIndex([0,1,2,2,3,0]);
  const seeds=new Float32Array(n*4);
  for(let i=0;i<n*4;i++)seeds[i]=random();
  g.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4));
  const mat=new T.ShaderMaterial({
    glslVersion:T.GLSL3,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,uniforms:uni,
    vertexShader:showerField+`
      uniform float time,historyMix;
      uniform sampler2D lamps;
      in vec4 seed;
      out vec2 uvDrop;
      flat out vec4 scatter;
      void main(){
        // Continuous world positions through a camera move. Only wrap
        // outside the visible circle so the drops never pan with the eye.
        float size=seed.w;
        float speed=4.97+size*4.21;
        float span=15.7;
        float t=time*speed;
        float cycle=floor((t+seed.z*span)/span);
        vec2 jitter=fract(cycle*vec2(.414213,.618034)+seed.xy*12.49);
        vec2 xz=seed.xy*40.+1.906*jitter;
        xz+=40.*floor((cameraPosition.xz-xz+20.)/40.);
        float wind=sin(time*.576+xz.y*.0061);
        vec2 drift=vec2(.572+.174*wind,.107-.19*wind);
        float dy=mod(seed.z*span+t,span);
        float level=9.8-dy;
        float y=level+span*floor((cameraPosition.y+5.9-level)/span);
        vec2 at=xz-drift*(y-1.)/speed;
        float roof=roofAt(at);
        float lift=y-roof;
        bool splash=lift<0.;
        float reach=length(at-cameraPosition.xz);
        float f=position.y;
        vec3 p=vec3(at.x,y,at.y);
        float fade=rainAmount*(1.-smoothstep(13.,19.4,reach))*smoothstep(.41,1.93,reach);
        fade*=1.-smoothstep(4.63,5.9,y-cameraPosition.y);
        float w=(.00154+.00167*size);
        vec3 side=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x);
        // The head of the streak just reached a surface. Project two
        // phases of a splash in the same plane, without hovering on steps.
        if(splash){
          float t0=-lift/(.107*speed);
          float hand=seed.z>.5?1.:-1.;
          float t1=clamp(t0+.23*f,0.,1.);
          p.y=roof+.006+.151*(.48+.54*size)*t1*(1.-t1);
          p.xz+=drift*lift/speed;
          p+=side*(hand*t1*(.039+.037*size));
          fade*=1.84*(1.-smoothstep(.231,.96,t0))*(1.-smoothstep(6.,12.,reach));
          w*=1.23;
        }else{
          float len=speed*(.0176+size*.0093);
          p+=vec3(-drift.x/speed,1.,-drift.y/speed)*(len*f);
        }
        float rad=max(w,reach*.000921);
        vec4 view=viewMatrix*vec4(p,1.);
        view.x+=position.x*rad;
        vec2 code=textureLod(lamps,vec2(236.5/237.,(3480.5-p.z)/3500.),0.).rg;
        float centre=(dot(code,vec2(65280.,255.))-32768.)/512.;
        vec2 lightUV=(vec2(p.x-centre,-p.z)+vec2(99.5,3480.5))/vec2(237.,3500.);
        vec3 glow=textureLod(lamps,lightUV,0.).rgb*(1.-historyMix);
        vec3 tint=vec3(.387,.512,.71)+vec3(.813,.74,.572)*glow;
        float extinction=fade*min(1.,w/rad)*(.088+.226*size);
        scatter=vec4(tint,extinction);
        uvDrop=position.xy;
        gl_Position=extinction>.00067?projectionMatrix*view:vec4(3.,3.,3.,1.);
      }`,
    fragmentShader:`
      in vec2 uvDrop;
      flat in vec4 scatter;
      out vec4 frag;
      void main(){
        float a=(1.-smoothstep(.013,.993,abs(uvDrop.x)))*smoothstep(.0,.151,uvDrop.y);
        a*=1.-smoothstep(.174,1.,uvDrop.y);
        frag=vec4(scatter.rgb,scatter.a*a);
      }`
  });
  const mesh=new T.Mesh(g,mat);
  mesh.name='酉阳 / 檐前雨脚';
  mesh.frustumCulled=false;
  mesh.renderOrder=9;
  mesh.visible=false;
  return mesh;
}

export class Shower{
  constructor(town){
    const u=this.u=town.materials.uni;
    this.depth=town.shade.depth;
    this.world=town.world;
    u.rainOrigin={value:new T.Vector2()};
    u.rainMotion={value:new T.Vector2()};
    u.rainAmount={value:0};
    u.rainDepth={value:null};
    this.mesh=drops(u);
    this.world.add(this.mesh);
    this.moving=new MovingCover(town,u);
    const camera=this.camera=new T.OrthographicCamera(-width/2,width/2,width/2,-width/2,1,fall+1);
    camera.up.set(0,0,-1);
    camera.position.set(0,top,0);
    camera.lookAt(0,0,0);
    camera.layers.set(2);
    this.enabled=true;
    this.passes=0;
  }
  update(renderer,p,quality,rain){
    const {u,mesh,world,camera}=this;
    mesh.visible=false;
    const weight=Math.max(0,Math.min(1,(-p.s-140)*.041));
    this.active=rain&&this.enabled&&weight>0;
    u.rainAmount.value=this.active?weight*weight*(3-2*weight):0;
    if(!this.active)return;
    const compact=quality==='low';
    mesh.geometry.instanceCount=compact?8104:quality==='ultra'?18248:14744;
    const res=compact?384:quality==='ultra'?896:672;
    const old=+!!p.past;
    const refresh=this.target?.width!==res||old!==this.past||Math.hypot(camera.position.x-p.x,camera.position.z+p.s)>=5;
    const tile=res*movingWidth/width;
    if(this.target?.width!==res){
      this.target?.dispose();
      const target=this.target=new T.WebGLRenderTarget(res,res+tile);
      target.scissorTest=true;
      const tex=target.depthTexture=new T.DepthTexture(res,res+tile,T.UnsignedIntType);
      tex.magFilter=tex.minFilter=T.NearestFilter;
      u.rainDepth.value=tex;
    }
    const snap=x=>Math.round(res*x/width)*width/res;
    const target=this.target;
    u.rainMotion.value.set(snap(p.x),snap(-p.s));
    const original=world.overrideMaterial,prev=renderer.getRenderTarget();
    try{
      if(refresh){
        camera.position.set(snap(p.x),top,snap(-p.s));
        camera.updateMatrixWorld();
        u.rainOrigin.value.set(camera.position.x,camera.position.z);
        target.viewport.set(0,0,res,res);target.scissor.copy(target.viewport);
        world.overrideMaterial=this.depth;
        renderer.setRenderTarget(target);
        renderer.clear();
        renderer.render(world,camera);
        this.past=old;
        this.passes++;
      }
      target.viewport.set(0,res,tile,tile);target.scissor.copy(target.viewport);
      renderer.setRenderTarget(target);
      this.moving.draw(renderer,u.rainMotion.value);
    }finally{
      world.overrideMaterial=original;
      renderer.setRenderTarget(prev);
    }
  }
}
