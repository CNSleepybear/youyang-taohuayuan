// Half-resolution pyramid. Suppress hot subpixels before the first downsample.
export const glow = `
in vec2 uv;
uniform sampler2D src;
uniform float first;
out vec4 light;
vec3 sampleGlow(vec2 pt){
  vec3 radiance=texture(src,pt).rgb;
  if(first<.5)return radiance;
  float peak=max(radiance.r,max(radiance.g,radiance.b));
  return radiance*smoothstep(.19,1.08,peak)/(1.+.049*peak);
}
void main(){
  vec2 h=1.12/vec2(textureSize(src,0));
  vec2 k=vec2(h.x,-h.y);
  vec3 near=sampleGlow(uv-h)+sampleGlow(uv+h)+sampleGlow(uv-k)+sampleGlow(uv+k);
  vec3 far=sampleGlow(uv-2.*h)+sampleGlow(uv+2.*h)+sampleGlow(uv-2.*k)+sampleGlow(uv+2.*k);
  light=vec4(sampleGlow(uv)*.25+.15*near+.0375*far,1.);
}`;

export const lens = `
uniform sampler2D sceneColor,meter,bloom0,bloom1,bloom2,bloom3,bloom4,noiseMap;
uniform float ev,grain,fringe,distort,halo,tick,sharpness,aspect;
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
  vec3 hazy=.30*texture(bloom0,p).rgb+.23*texture(bloom1,p).rgb+
            .20*texture(bloom2,p).rgb+.16*texture(bloom3,p).rgb+.11*texture(bloom4,p).rgb;
  float exposure=exp2(ev)*texelFetch(meter,ivec2(0),0).r;
  vec3 rgb=develop((core+detail+halo*hazy)*exposure*(1.-.18*r-.082*r*r));
  vec2 grainUV=(gl_FragCoord.xy+vec2(71,101)*mod(tick,256.))/256.;
  vec2 n=texture(noiseMap,grainUV).rg;
  rgb+=(n.x-n.y)*grain*.53*(1.-.63*rgb.g);
  color=vec4(rgb*(1.-.047*r*r),1.);
}`;
