import * as T from '../dayou/engine.js';

// Occlusion of two patches of bright cloud. Store static architecture, tree
// cutouts and awnings only. Actors still receive shadows as they move.
// Centre advances on a texel grid, so mortar lines don't crawl on a slow pan.
const size=96,half=size/2;
const directions=[[.58,1,.365],[-.49,1,-.527]];
export class SkyOcclusion {
  constructor(materials){
    this.u=materials.uni;
    this.depth=new T.ShaderMaterial({
      side:T.DoubleSide,glslVersion:T.GLSL3,colorWrite:false,
      uniforms:{leaves:this.u.leaves,facades:this.u.facades},
      vertexShader:`
        in vec3 detail;
        out vec2 foliage;
        flat out float clipLeaf;
        void main(){
          foliage=uv;
          clipLeaf=detail.x==6.&&detail.y>.5?(detail.y>8.5?-9.:-6.):detail.x;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        uniform sampler2D leaves;
        uniform highp sampler2DArray facades;
        in vec2 foliage;
        flat in float clipLeaf;
        out vec4 outColor;
        void main(){
          if(clipLeaf==80.||clipLeaf==81.)discard;
          if(clipLeaf==6.&&texture(leaves,foliage).a<.42)discard;
          if(clipLeaf==-9.&&texture(facades,vec3(foliage,11.)).a<.31)discard;
          if(clipLeaf==-6.&&texture(facades,vec3(foliage,8.)).a<.357)discard;
          outColor=vec4(0.);
        }`
    });
    this.views=directions.map((axis,i)=>{
      const camera=new T.OrthographicCamera(-half,half,half,-half,1,194);
      const dir=new T.Vector3(...axis).normalize();
      camera.up.set(0,0,-1);
      camera.position.copy(dir);
      camera.lookAt(0,0,0);
      camera.layers.set(1);
      const vp=new T.Matrix4();
      this.u['cloudVP'+i]={value:vp};
      this.u['cloudDepth'+i]={value:null};
      return {camera,dir,vp};
    });
  }
  update(renderer,town,p,quality){
    if(!town.active){this.centre=null;return}
    const res=quality==='low'?768:quality==='ultra'?2048:1536;
    const past=this.u.historyMix.value;
    if(this.centre&&this.res===res&&this.past===past&&
        Math.hypot(this.centre.x-p.x,this.centre.z+p.s)<11)return;
    const at=this.centre=new T.Vector3(p.x,7,-p.s);
    this.past=past;this.res=res;
    const oldTarget=renderer.getRenderTarget(),world=town.world;
    const original=world.overrideMaterial;
    world.overrideMaterial=this.depth;
    try{
      for(const [i,view] of this.views.entries()){
        const {dir,camera,vp}=view;
        if(view.target?.width!==res){
          view.target?.dispose();
          const target=view.target=new T.WebGLRenderTarget(res,res);
          const tex=target.depthTexture=new T.DepthTexture(res,res,T.UnsignedIntType);
          tex.compareFunction=T.LessEqualCompare;
          tex.minFilter=tex.magFilter=T.LinearFilter;
          this.u['cloudDepth'+i].value=tex;
        }
        const plane=at.clone().applyQuaternion(camera.quaternion.clone().invert());
        plane.x=Math.round(plane.x*res/size)*size/res;
        plane.y=Math.round(plane.y*res/size)*size/res;
        camera.position.copy(plane.applyQuaternion(camera.quaternion)).addScaledVector(dir,99);
        camera.updateMatrixWorld();
        vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
        renderer.setRenderTarget(view.target);
        renderer.clear();
        renderer.render(world,camera);
      }
    }finally{
      world.overrideMaterial=original;
      renderer.setRenderTarget(oldTarget);
    }
  }
}
