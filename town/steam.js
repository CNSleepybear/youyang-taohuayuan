import * as T from '../dayou/engine.js';
import {worldX,parcelOffset,griddle,breakfastTables} from './plan.js';

// Small overlapping vapour shells. Advection remains continuous when the
// camera goes around a table. The HDR alpha channel still holds scene depth.
export function vapour(uniforms){
  const geometry=new T.BufferGeometry();
  const base=[];
  function source(a,u,y,rise,radius,count){
    const s=griddle.s+u;
    const x=worldX(a+parcelOffset(griddle,u),s);
    base.push([x,s,y,rise,radius,count]);
  }
  source(25.821,3.594,2.033,.799,.194,12);
  source(25.779,1.534,2.453,.447,.067,8);
  for(const a of breakfastTables)for(const k of [-1,1])source(a+k*.214,-2.32-k*.17,1.84,.388,.063,7);

  // Quads share one upload across the street. All kettle locations come
  // from the actual stand meshes, including those made by the worker.
  const max=256,indices=[];
  const data=new T.InterleavedBuffer(new Float32Array(max*4*9),9);
  data.setUsage(T.DynamicDrawUsage);
  for(let i=0;i<max*4;i+=4)indices.push(i,i+1,i+2,i+2,i+3,i);
  geometry.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0));
  geometry.setAttribute('corner',new T.InterleavedBufferAttribute(data,3,3));
  geometry.setAttribute('plume',new T.InterleavedBufferAttribute(data,3,6));
  geometry.setIndex(indices);
  geometry.setDrawRange(0,0);
  const mat=new T.ShaderMaterial({
    glslVersion:T.GLSL3,uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    vertexShader:`
      uniform float time;
      in vec3 corner,plume;
      out vec2 st;out float density;out vec3 loc;
      void main(){
        float t=fract(corner.z+plume.z+time*.472);
        float phase=plume.z+time*2.4-4.3*t+corner.z*3.7;
        float speed=t*plume.x;
        float r=plume.y*(.849+1.146*t);
        vec3 centre=position+vec3((.164*cos(phase)+.108)*speed,speed,.084*speed*sin(phase*.94));
        vec4 view=modelViewMatrix*vec4(centre,1.);
        st=corner.xy;
        view.xy+=st*r*vec2(1.,1.38);
        loc=centre+transpose(mat3(viewMatrix))*vec3(st*r,.0);
        gl_Position=projectionMatrix*view;
        density=smoothstep(0.,.152,t)*(1.-smoothstep(.246,.974,t))*(1.-smoothstep(10.,28.,-view.z));
      }`,
    fragmentShader:`
      uniform highp sampler3D volume;
      uniform float time,cloudDay;
      in vec2 st;in vec3 loc;in float density;
      layout(location=0)out vec4 result;
      void main(){
        vec3 q=(loc+vec3(.0,-time*.319,.0))*.488;
        float v=.733*texture(volume,q).r+.267*texture(volume,q*2.514).r;
        float opacity=density*smoothstep(.314,.731,v)*max(.0,1.-dot(st,st));
        result=vec4(vec3(.792,.741,.657)*(.681+.421*cloudDay),opacity*.063);
      }`
  });
  const steam=new T.Mesh(geometry,mat);
  steam.name='酉阳 / 烙粉铺的水汽';
  steam.visible=false;steam.renderOrder=7;
  steam.frustumCulled=false;
  const last=[],next=[];
  steam.gather=(shown,pos)=>{
    next.length=0;
    const near=o=>Math.abs(o[1]-pos.s)<29&&Math.hypot(o[0]-pos.x,o[1]-pos.s)<29;
    for(const o of base)if(near(o))next.push(o);
    for(const g of shown)if(g.userData.pots)for(const o of g.userData.pots)if(near(o))next.push(o);
    if(last.length===next.length&&last.every((o,i)=>o===next[i]))return next.length>0;
    last.length=0;
    let n=0;
    for(const o of next){
      last.push(o);
      const [x,s,y,rise,radius,count]=o;
      const seed=Math.abs(Math.sin(s*.13+x*13.07))*6.31;
      for(let j=0;j<count&&n<max;j++,n++)for(let c=0;c<4;c++){
        data.array.set([x,y,-s,c===1||c===2?1:-1,c>1?1:-1,j/count,rise,radius,seed],(n*4+c)*9);
      }
    }
    geometry.setDrawRange(0,n*6);
    data.needsUpdate=true;
    return n>0;
  };
  return steam;
}

