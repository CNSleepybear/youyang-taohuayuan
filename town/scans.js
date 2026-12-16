import {layers} from './layers.js';

const files=['asphalt_02','concrete_floor_02','grey_plaster_03','large_sandstone_blocks',
  'weathered_peeling_timber','cobblestone_floor_09','old_stone_wall_02','bark_willow','asphalt_01','marble_rock_02','cracked_concrete_wall',
  'rectangular_facade_tiles','rectangular_facade_tiles_02','red_brick','rough_linen'];
export async function scans(compact){
  const load=async suffix=>{
    const images=await Promise.all(files.map(async name=>{
      const image=new Image();
      image.src=new URL('./textures/scans/'+name+suffix+'.webp',import.meta.url);
      await image.decode();
      return {image};
    }));
    return layers(images,compact?512:suffix?768:1024);
  };
  const [scanBase,scanNormal]=await Promise.all([load(''),load('-nr')]);
  return {scanBase,scanNormal};
}

export const scanGLSL=`
uniform highp sampler2DArray scanBase,scanNormal;
// The three corners of an equilateral lattice each supply a different
// translation. Reuse offsets and analytic gradients for both texture arrays.
// Integer hashes stay stable when walking, including at negative chainages.
vec2 jitter(ivec2 p){
  uvec2 h=uvec2(p)*uvec2(1597334677u,3812015801u);
  h^=h.yx>>uvec2(13,16);
  h*=uvec2(2246822519u,3266489917u);
  return vec2(h>>16)/65536.;
}
struct Finish{vec3 color;vec2 relief;float rough;};
Finish coat(vec2 uv,float layer,bool blend){
  vec2 dx=dFdx(uv),dy=dFdy(uv);
  vec3 rgb=vec3(0.),relief=vec3(0.);
  if(blend){
    vec2 point=mat2(1.,0.,-.5773503,1.154701)*uv*1.247;
    ivec2 cell=ivec2(floor(point));
    vec2 p=fract(point);
    bool flip=p.x+p.y>1.;
    if(flip)p=1.-p;
    vec3 weights=max(vec3(.0),vec3(1.-p.x-p.y,p));
    weights=weights*weights*(3.-2.*weights);
    weights/=max(.001,dot(weights,vec3(1.)));
    for(int i=0;i<3;i++){
      ivec2 id=i==0?ivec2(0):i==1?ivec2(1,0):ivec2(0,1);
      vec3 q=vec3(uv+jitter(cell+(flip?ivec2(1)-id:id)),layer);
      rgb+=textureGrad(scanBase,q,dx,dy).rgb*weights[i];
      relief+=textureGrad(scanNormal,q,dx,dy).rgb*weights[i];
    }
  }else{
    rgb=textureGrad(scanBase,vec3(uv,layer),dx,dy).rgb;
    relief=textureGrad(scanNormal,vec3(uv,layer),dx,dy).rgb;
  }
  return Finish(rgb,relief.xy*2.-1.,relief.z);
}
// Reconstruct a tangent frame without storing another vertex stream.
vec3 detailNormal(vec3 P,vec3 N,vec2 uv,vec2 xy){
  vec3 dx=dFdx(P),dy=dFdy(P);
  vec2 du=dFdx(uv),dv=dFdy(uv);
  vec3 a=cross(dy,N),b=cross(N,dx);
  vec3 T=a*du.x+b*dv.x,B=a*du.y+b*dv.y;
  float k=inversesqrt(max(1.e-18,max(dot(T,T),dot(B,B))));
  return normalize(N+k*(T*xy.x+B*xy.y));
}
`;

