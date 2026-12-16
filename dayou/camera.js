// Five reductions, four reconstructions and the final full-resolution
// footprint in lens(). The weights sum to one so changing quality doesn't
// turn a whole bank of shop signs into a large field of white.
const dualKawase=`
vec3 spread(sampler2D source,vec2 pt){
  vec2 h=.64/vec2(textureSize(source,0));
  vec2 dx=vec2(h.x,0.),dy=vec2(0.,h.y);
  vec3 cardinal=texture(source,pt-2.*dx).rgb+texture(source,pt+2.*dx).rgb+
                texture(source,pt-2.*dy).rgb+texture(source,pt+2.*dy).rgb;
  vec3 diagonal=texture(source,pt-h).rgb+texture(source,pt+h).rgb+
                texture(source,pt+dx-dy).rgb+texture(source,pt-dx+dy).rgb;
  return (cardinal+2.*diagonal)/12.;
}
`;

export const glow=`
in vec2 uv;
uniform sampler2D src;
uniform float first,cloudDay;
out vec4 light;
vec3 sampleGlow(vec2 pt){
  vec3 radiance=texture(src,pt).rgb;
  // A saturated sub-pixel highlight must never poison the entire Kawase
  // chain, even on mobile GPUs with reduced fragment precision.
  // Keep the finite check under ANGLE/D3D's fast-math assumptions.
  const uvec3 exponent=uvec3(0x7f800000u);
  if(any(equal(floatBitsToUint(radiance)&exponent,exponent)))return vec3(.0);
  if(first<.5)return radiance;
  float peak=max(radiance.r,max(radiance.g,radiance.b));
  float cutoff=mix(.77,1.248,cloudDay);
  float knee=cutoff*.45;
  float soft=clamp(peak-cutoff+knee,0.,2.*knee);
  soft=soft*soft/(4.*knee);
  return radiance*max(soft,peak-cutoff)/(max(1.e-4,peak)*(1.+.044*peak));
}
void main(){
  vec2 d=.917/vec2(textureSize(src,0)),k=vec2(d.x,-d.y);
  vec3 corners=sampleGlow(uv+d)+sampleGlow(uv-d)+sampleGlow(uv+k)+sampleGlow(uv-k);
  light=vec4(sampleGlow(uv)*.5+corners*.125,1.);
}`;

export const upsample=dualKawase+`
in vec2 uv;
uniform sampler2D fine,coarse;
uniform float weight;
out vec4 light;
void main(){
  light=vec4(mix(texture(fine,uv).rgb,spread(coarse,uv),weight),1.);
}`;

export const lens=dualKawase+`
uniform sampler2D sceneColor,meter,glare,noiseMap;
uniform float ev,grain,fringe,distort,halo,time,sharpness,aspect;
uniform float memory;
in vec2 uv;
out vec4 color;
vec3 readScene(vec2 pos){return texture(sceneColor,pos).rgb;}
vec3 develop(vec3 v){
  // Narkowicz ACES fit with a subtle cool lift in the shadows.
  float lum=dot(v,vec3(.213,.715,.072));
  float shade=1.-smoothstep(.039,.42,lum);
  vec3 x=max(mix(v,vec3(lum),.039)*mix(vec3(1.,1.,1.02),vec3(.945,1.004,1.085),shade)-.002,vec3(0));
  vec3 fit=(2.51*x+.03)*x/((2.43*x+.59)*x+.14);
  return pow(min(vec3(1.),fit),vec3(.45455))+vec3(-.002,.001,.005)*shade;
}
void main(){
  vec2 xy=2.*uv-1.,scale=vec2(aspect,1.);
  float r=dot(xy*scale,xy*scale)/dot(scale,scale);
  vec2 p=uv+distort*.11*xy*(r-.86);
  vec2 dx=vec2(1./float(textureSize(sceneColor,0).x),0.);
  vec2 dy=vec2(0.,1./float(textureSize(sceneColor,0).y));
  vec3 core=readScene(p);
  vec3 surround=.25*(readScene(p+dx)+readScene(p-dx)+readScene(p+dy)+readScene(p-dy));
  vec2 split=xy*r*r*.18*min(fringe,dx.x*1.65);
  core.rb=vec2(readScene(p+split).r,readScene(p-split).b);
  vec3 detail=clamp((core-surround)*sharpness,-.17*core,.26*core);
  vec3 hazy=spread(glare,p);
  float exposure=exp2(ev)*texelFetch(meter,ivec2(0),0).r;
  vec3 rgb=develop((core+detail+halo*hazy)*exposure*(1.-.18*r-.082*r*r));
  // Independent dye layers share a strong luminance component. Change the
  // exposure at film speed, keeping the grain size consistent with frame height.
  vec2 film=gl_FragCoord.xy*min(1.,1232./float(textureSize(sceneColor,0).y));
  vec2 grainUV=(floor(film)+vec2(71,101)*mod(floor(time*24.),256.)+.5)/256.;
  vec4 n=texture(noiseMap,grainUV);
  float lum=dot(rgb,vec3(.21,.72,.07));
  float density=.24+.7*smoothstep(.03,.34,lum)-.78*smoothstep(.51,.996,lum);
  float coarser=texture(noiseMap,grainUV*.699).g-.5;
  rgb+=grain*density*(vec3(.726*(n.x-n.y)+.39*coarser)+.197*(n.bag-.5));
  if(memory>.5){
    float gray=dot(rgb,vec3(.256,.652,.092));
    gray=smoothstep(.008,.961,gray)*.956+.054+(n.x-n.y)*.064;
    rgb=mix(rgb,vec3(1.014,1.,.968)*gray,.95);
  }
  color=vec4(rgb*(1.-.047*r*r),1.);
}`;
