import {common,shadows} from './lighting.js';
import {daylight} from '../town/sky.js';

export const quad=`out vec2 uv;
void main(){uv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.);}`;

export const sky=`
uniform mat4 invCamera;
uniform sampler2D hills,ridge;
uniform highp sampler2DArray facades;
uniform highp sampler3D valley;
uniform float eyeS,eyeY,cloudDay,across,oldPhoto,snowCover;
${daylight}
in vec2 uv;
out vec4 result;
void main(){
  vec4 f=invCamera*vec4(uv*2.-1.,1.,1.);
  vec3 r=normalize(f.xyz);
  float distanceScale=mix(1.98,1.087,smoothstep(126.,204.,eyeS));
  float latitude=atan(r.y,length(r.xz));
  latitude+=smoothstep(6.,19.,eyeY)*.093;
  float longitude=atan(r.x,-r.z);
  vec2 t=vec2(.516+.353*sin(longitude-.24),.464+latitude*distanceScale+.005);

  vec3 img=pow(texture(hills,vec2(t.x,clamp((t.y-.466)/.534,.001,.999))).rgb,vec3(2.2));
  vec3 horizon=vec3(.34,.56,.71);
  vec3 c=mix(img*vec3(.82,1.31,1.54),horizon,.022);
  c+=vec3(.21,.64,.83)*smoothstep(.32,.63,img.g);
  c=mix(c,mix(vec3(.53,1.13,1.47),vec3(.37,.81,1.4),smoothstep(.41,1.,r.y)),smoothstep(.93,1.01,t.y));
  c=mix(c,horizon,1.-smoothstep(.32,.5,t.y));
  c*=vec3(.74,.91,.976);
  c=mix(c,c*vec3(.53,.57,.78)+vec3(.26,.125,.05)*exp(-abs(r.y-.11)*6.),smoothstep(46.,98.,-eyeS));
  float town=smoothstep(113.,176.,-eyeS);
  if(town>0.){
    // Read a smooth angular horizon for this point in the valley. Each
    // component is the result of a separate elevation sweep (tools/valley.py).
    vec3 observer=vec3(.5+longitude*.159154943,(.5+63.*clamp((eyeS+3410.)/3265.,0.,1.))/64.,
                       .5+across*(.4/151.));
    vec4 horizons=texture(valley,observer);
    vec3 angle=horizons.rgb*.80;
    float alt=atan(r.y,length(r.xz));
    angle-=max(eyeY-2.48,0.)/vec3(max(217.,1000.*horizons.a),1600.,3770.);
    float az=.5+.494*sin(longitude+.213);
    vec3 sky=valleySky(r,.16);
    vec3 veil=mix(mix(vec3(.157,.204,.238),vec3(.49,.611,.724),cloudDay),vec3(.047,.074,.128),blueHour);
    sky=mix(sky,vec3(1.41,1.45,1.47)+sky*.42,oldPhoto);
    vec3 forest=texture(ridge,vec2(az,clamp(.135+alt*.61,.012,.304))).rgb;
    vec3 cliff=texture(ridge,vec2(.5+.483*sin(longitude+.41),clamp(.331+(alt-angle.x)*.64,.01,.339))).rgb;
    float canopy=(dot(forest,vec3(.17,.65,.18))-.246);
    float detail=(dot(cliff,vec3(.21,.71,.08))-.291);
    // The elevation grid gives the contour, while the forest atlas
    // supplies crown-sized variation below and along the skyline. Fold UVs
    // at integer boundaries so both ends of the bearing circle meet.
    float horizontal=longitude*1.90985932;
    vec2 tile=vec2(horizontal,1.964*alt+.727);
    vec2 twig=vec2(horizontal*4.+.246,.611+8.2*alt);
    vec3 stand=texture(facades,vec3(1.-abs(mod(tile,2.)-1.),10.)).rgb;
    vec3 tree=texture(facades,vec3(1.-abs(mod(twig,2.)-1.),10.)).rgb;
    float leaves=dot(tree,vec3(.25,.66,.09))-.349;
    float slope=dot(stand,vec3(.25,.66,.09))-.349;
    angle+=vec3(.024*detail+.058*slope+.022*leaves,.031*canopy+.024*slope,.012*canopy+.008*leaves);
    if(oldPhoto>.5){
      // Foreground silhouette read from the west edge of the 1983 print.
      // The inferred shoulder is independent of the modern terrain survey.
      float a=longitude+.538+.00052*(eyeS+1754.);
      float shoulder=.296*exp(-a*a*10.96)+.009*leaves+.014*slope;
      angle.x=max(angle.x,shoulder);
    }
    vec3 farColor=mix(veil,sky,.26)+canopy*.281+slope*.137+leaves*.051;
    vec3 midColor=mix(veil,mix(vec3(.073,.134,.158),vec3(.134,.272,.27),cloudDay),.664)+canopy*.269+slope*.214+leaves*.137;
    vec3 nearColor=mix(vec3(.017,.067,.079),vec3(.086,.174,.148),cloudDay);
    nearColor+=vec3(.29,.45,.42)*detail+vec3(.23,.27,.16)*canopy;
    nearColor+=vec3(.437,.519,.334)*(slope+.531*leaves)*(.36+.64*cloudDay);
    nearColor=mix(max(nearColor,vec3(.019)),veil,.083+.219*horizons.a);
    if(oldPhoto>.5){
      float sepia=.269+.29*slope+.154*canopy+.052*leaves+.076*detail;
      float fog=smoothstep(-.488,-.291,longitude)+.086*(1.-smoothstep(.164,.356,alt));
      nearColor=mix(vec3(sepia),sky,clamp(fog*.814,.0,1.));
    }
    vec3 top=smoothstep(vec3(-.002),vec3(.0015),angle-alt);
    vec3 night=mix(vec3(1.),vec3(.241,.303,.389),blueHour);
    nearColor*=night;
    midColor*=night;
    farColor=mix(farColor,mix(veil,sky,.166)+.067*canopy+.022*slope,blueHour);
    if(oldPhoto>.5){
      midColor=mix(midColor,sky,.714);
      farColor=mix(farColor,sky,.783);
    }
    sky=mix(sky,farColor,top.z);
    sky=mix(sky,midColor,top.y);
    sky=mix(sky,nearColor,top.x);
    sky=mix(veil+vec3(.33)*oldPhoto,sky,smoothstep(-.033,.107,alt));
    // Overcast daylight after a snowfall. Keep the contour in the haze
    // and carry this sky through the real planar river reflection as well.
    if(snowCover>.5){
      float mist=smoothstep(-.018,.147,alt);
      sky=mix(sky*vec3(.76,.82,.85)+vec3(.31,.39,.442),
        vec3(1.937,2.04,2.15)+sky*.29,mist*(1.-.54*top.x));
    }
    c=mix(c,sky,town);
  }
  result=vec4(c,410.);
}`;

export const waterVertex=`out vec3 p;
void main(){
  p=position;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
export const water=common+`
in vec3 p;
uniform mat4 mirrorVP;
uniform sampler2D reflection,bed,bedN,stream;
uniform float ripples;
out vec4 result;
void main(){
  vec2 flow=texture(stream,vec2((90.-p.z)/390.,.5)).rg;
  float edge=flow.y-abs(p.x-flow.x);
  if(edge< -4.9)discard;
  float s=-p.z,outside=daylight(s);
  vec3 v=cameraPosition-p;
  float d=length(v);
  v/=d;
  vec2 q=p.xz*vec2(.69,.97);
  float t=time*.19;
  vec2 wave=vec2(turb(vec3(q*3.78+vec2(t,-t),t)),turb(vec3(q*vec2(5.6,11.2)-vec2(t,t*3.),t+9.)))-.5;
  vec2 broad=vec2(turb(vec3(q*1.76,t)),turb(vec3(q-.93*t,t*1.8+6.)))-.5;
  vec2 wind=wave+.58*broad;
  vec2 cell=floor(q*.43);
  vec2 rings=fract(q*.43)-.5;
  float phase=fract(3.71*t+turb(vec3(cell*7.,3.))*61.);
  wind+=.16*normalize(rings+.0001)*cos(133.*(length(rings)-phase*.36))*exp(-88.*sq(length(rings)-phase*.36))*(1.-phase);
  vec3 normal=normalize(vec3(.058*wind.x,1.,.052*wind.y));
  vec4 reflected=mirrorVP*vec4(p,1.);
  vec2 coords=reflected.xy/reflected.w*.5+.5;
  float w=ripples*mix(.96,.28,smoothstep(6.,72.,d));
  vec2 offs=wind*vec2(.008,.024)*w;
  vec3 reflectionColor=texture(reflection,clamp(coords+offs,.002,.998)).rgb;
  reflectionColor=mix(reflectionColor,texture(reflection,clamp(coords+offs*.73,.002,.998)).rgb,.32);
  reflectionColor/=1.+max(0.,dot(reflectionColor,vec3(.3,.54,.16))-.225)*(.86+.68*(1.-outside));
  float incidence=max(0.,dot(v,normal));
  float fres=.14+.82*pow(1.-incidence,3.75);
  vec2 gravelUV=(p.xz-v.xz*.59+wind*.064)*.475;
  vec3 gravel=pow(texture(bed,gravelUV).rgb,vec3(2.2));
  vec3 gravelN=texture(bedN,gravelUV).rgb*2.-1.;
  float depth=mix(.24,1.12,smoothstep(0.,1.6,edge))+outside*.55;
  float lift=.51+.38*turb(vec3(p.xz*1.5,0.));
  vec3 lagoon=mix(vec3(.012,.047,.059),vec3(.031,.186,.118),outside);
  vec3 ground=gravel*vec3(.38,.54,.57)*(.81+gravelN.y*.61);
  vec3 base=mix(lagoon,ground,.74*exp(-.68*depth/max(.12,incidence)))*lift;
  vec3 c=mix(base,reflectionColor,fres);
  vec3 light=normalize(vec3(.49,.92,-.16));
  c+=vec3(2.,1.64,1.23)*pow(max(0.,dot(reflect(-v,normal),light)),780.)*outside;
  c*=mix(.39,1.,smoothstep(-.2,.81,edge));
  result=vec4(c,1./gl_FragCoord.w);
}`;

// Integrate extinction and in-scattering only up to the first visible surface.
// Rays near the water take denser samples. Low fog follows the moving stream.
export const fog=common+shadows+`
in vec2 uv;
uniform sampler2D src,stream;
uniform mat4 invCamera;
uniform vec3 eye;
uniform float mist,shafts,cloudDay,blueHour,snowCover;
out vec4 result;
float phase(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){
  float depth=texture(src,uv).a;
  vec4 farP=invCamera*vec4(uv*2.-1.,1.,1.);
  vec3 ray=farP.xyz;
  float len=min(depth*length(ray),126.);
  ray=normalize(ray);
  if(eye.z>=183.){
    float z=min(179.,length(farP.xyz)*depth);
    float haze=.00358*z*(.42+.58*mist);
    float vapor=turb(eye*.037+ray*min(z,89.)*.042+vec3(time*.021,0.,0.));
    haze+=.039*mist*vapor*smoothstep(10.,40.,z);
    haze*=1.-.736*smoothstep(382.,408.,depth);
    haze*=1.-.662*snowCover;
    vec3 tint=mix(vec3(.145,.178,.22),vec3(.247,.291,.333),max(.0,ray.y));
    tint*=mix(vec3(1.),vec3(3.15,3.43,3.42),cloudDay);
    tint=mix(tint,tint*vec3(.226,.314,.446),blueHour);
    float tr=exp(-haze*(1.-.63*cloudDay-.37*blueHour));
    result=vec4(tint*(1.-tr),tr);
    return;
  }
  float z=phase(gl_FragCoord.xy+fract(time*19.47)*155.),tr=1.;
  vec3 acc=vec3(0.);
  float endLook=pow(max(0.,dot(ray,southDir)),5.);
  float startLook=pow(max(0.,dot(ray,northDir)),6.);
  float toward=pow(max(0.,dot(ray,sunDir)),3.);
  float outdoor=daylight(-eye.z);
  float stepLen=len/float(STEPS);
  float prev=0.;
  for(int i=0;i<STEPS;i++){
    float a=float(i+1)/float(STEPS);
    float next=len*(a*.24+.76*a*a);
    float dt=next-prev;
    float t=prev+z*dt;
    prev=next;
    vec3 p=eye+ray*t;
    float s=-p.z;
    float open=daylight(s);
    float e=1./(1.+sq(max(0.,180.-s)/36.));
    float f=1./(1.+sq(max(0.,s)/31.));
    float low=0.;
    float swirl=turb(p*.51+vec3(.07,0.,-.086)*time);
    if(p.y<3.2){
      vec2 route=texture(stream,vec2((90.+s)/390.,.5)).rg;
      float edge=route.y-abs(p.x-route.x);
      if(edge>-3.5){
        vec3 w=p*vec3(.79,1.26,.66)+vec3(.14,-.057,.21)*time;
        float detail=turb(w*1.88+swirl*2.3)+.56*turb(w*4.3-time*.086)+.28*turb(w*9.+time*.17);
        float cloud=smoothstep(.48,1.62,detail*.79+.61*swirl);
        float h=p.y-.24-(swirl-.5)*1.33-(cloud-.5)*1.27;
        low=exp(-sq(h*1.42))*cloud*cloud*smoothstep(-1.4,1.2,edge)*mist;
        low*=mix(.162,.137,open)*(.92+.52*smoothstep(114.,139.,s))*(1.04+.27*sin(.39*s)+.45*swirl);
      }
    }
    float density=.00118+.00122*open+low+.004*smoothstep(55.,115.,p.z);
    float extinction=exp(-density*dt);
    vec3 haze=mix(vec3(.066,.093,.112),vec3(.184,.31,.39),open);
    haze+=vec3(.063,.106,.139)*(endLook*e+startLook*f);
    vec3 waterFog=mix(vec3(.16,.286,.37)*(1.+.38*(e+f)),vec3(.273,.382,.36),open);
    vec2 b=probe(p);
    haze*=.76+.76*b.y;
    waterFog*=.70+.28*b.x+.51*b.y;
    vec3 air=mix(haze,waterFog,low/density);
    acc+=tr*(1.-extinction)*air;
    float beam=visibility(southShadow,southVP,p,0.)*e*(1.-smoothstep(176.,197.,s));
    float front=visibility(northShadow,northVP,p,0.)*f*smoothstep(-20.,1.,s);
    float field=visibility(sunShadow,sunVP,p,1.)*open;
    vec3 flux=vec3(.00138,.00237,.00312)*beam*(.2+endLook*.83)+
      vec3(.00168,.00186,.00215)*front*(.36+startLook)+vec3(.00174,.00156,.00109)*field*(.22+toward);
    flux+=vec3(.046,.017,.004)*exp(-.31*dot(p-vec3(-10.,5.35,-112.5),p-vec3(-10.,5.35,-112.5)));
    acc+=tr*flux*dt*shafts*(.23+swirl)*(.3+.84*b.x);
    tr*=extinction;
  }
  result=vec4(acc,tr);
}`;

export const compose=`
in vec2 uv;
uniform sampler2D src,vapor;
uniform mat4 invCamera;
uniform float ao;
out vec4 result;
vec3 positionAt(vec2 u,float z){return (invCamera*vec4(u*2.-1.,1.,1.)).xyz*z;}
// Eye depth shares a half-float channel with the HDR colour buffer. A
// one-pixel forward difference would see false steps across a polished
// bonnet. Use both sides of a wider baseline unless it crosses an edge.
vec3 tangentAt(vec2 stepUv,vec3 p,float z){
  float a=texture(src,uv-stepUv).a;
  float b=texture(src,uv+stepUv).a;
  vec3 left=p-positionAt(uv-stepUv,a);
  vec3 right=positionAt(uv+stepUv,b)-p;
  float jump=abs(2.*z-a-b);
  if(jump<.0029*z+.0029)return left+right;
  return abs(z-a)<abs(z-b)?left:right;
}
void main(){
  vec4 center=texture(src,uv);
  vec2 px=1./vec2(textureSize(src,0));
  vec3 p=positionAt(uv,center.a);
  float occ=0.;
  if(center.a<65. && ao>.0) {
    vec3 dx=tangentAt(vec2(px.x*2.72,0.),p,center.a),dy=tangentAt(vec2(0.,px.y*2.72),p,center.a);
    vec3 n=normalize(cross(dx,dy));
    vec2 dir=vec2(.836,.548);
    float phase=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    dir=vec2(cos(phase*6.283),sin(phase*6.283));
    float scale=min(82.,.46/(px.y*center.a));
    for(int j=0;j<10;j++){
      vec2 pos=uv+px*dir*(1.7+scale*(float(j)+phase)*.1);
      vec3 d=positionAt(pos,texture(src,pos).a)-p;
      float len=length(d);
      occ+=max(0.,(dot(n,d)-.009)/max(.01,len)-.054)*max(0.,1.-len*.96);
      dir=mat2(-.737,.676,-.676,-.737)*dir;
    }
    occ=clamp(occ*.223,0.,.73)*ao;
  }
  vec2 fd=1./vec2(textureSize(vapor,0));
  vec4 v=texture(vapor,uv)*.38;
  float sum=.38;
  for(int i=0;i<4;i++){
    vec2 st=uv+vec2(i==0?1.:i==1?-1.:0.,i==2?1.:i==3?-1.:0.)*fd;
    float w=.155/(1.+abs(texture(src,st).a-center.a)*.46);
    v+=texture(vapor,st)*w;
    sum+=w;
  }
  v/=sum;
  result=vec4(center.rgb*(1.-occ)*v.a+v.rgb,center.a);
}`;

export const meter=`
in vec2 uv;
uniform sampler2D src,prev;
uniform float adapt;
out vec4 result;
void main(){
  float total=0.;
  for(int j=0;j<8;j++)for(int i=0;i<13;i++){
    vec2 st=(vec2(i,j)+.5)/vec2(13.,8.);
    vec3 c=texture(src,st).rgb;
    total+=log(.009+dot(c,vec3(.2126,.7152,.0722)));
  }
  float value=clamp(.91*pow(.079/exp(total/104.),.44),.53,1.64);
  float previous=texture(prev,uv).x;
  result=vec4(mix(previous,value,adapt),0.,value,1.);
}`;

// Subpixel camera jitter, motion reprojection and neighborhood clipping in HDR.
// W in the geometry pass is eye-space depth, so no second depth texture is needed.
export const temporal=`
uniform sampler2D src,history;
uniform mat4 invCamera,previousVP;
uniform vec3 eye;
uniform float valid;
in vec2 uv;
out vec4 result;
void main(){
  vec4 current=texture(src,uv);
  vec3 P=eye+(invCamera*vec4(uv*2.-1.,1.,1.)).xyz*current.a;
  vec4 prev=previousVP*vec4(P,1.);
  vec2 sampleUV=prev.xy/prev.w*.5+.5;
  if(valid<.5||prev.w<.01||max(abs(sampleUV.x-.5),abs(sampleUV.y-.5))>.4999){
    result=current;return;
  }
  vec4 h=texture(history,sampleUV);
  vec2 pixel=1./vec2(textureSize(src,0));
  vec3 lo=current.rgb,hi=lo;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    vec3 c=textureLod(src,uv+vec2(i,j)*pixel,0.).rgb;
    lo=min(lo,c);hi=max(hi,c);
  }
  vec3 limit=.057*(hi-lo)+.001;
  // Compensate for bilinear history filtering without sharpening new edges.
  vec3 filtered=(texture(history,sampleUV+vec2(pixel.x,0.)).rgb+
                 texture(history,sampleUV-vec2(pixel.x,0.)).rgb+
                 texture(history,sampleUV+vec2(0.,pixel.y)).rgb+
                 texture(history,sampleUV-vec2(0.,pixel.y)).rgb)*.25;
  vec3 past=clamp(h.rgb+.32*(h.rgb-filtered),lo-limit,hi+limit);
  float displacement=length((uv-sampleUV)/pixel);
  float uncovered=smoothstep(.024,.32,abs(h.a-prev.w)/max(.02,current.a));
  float weight=mix(.683,.438,smoothstep(0.,16.,displacement))*mix(1.,.52,uncovered);
  result=vec4(mix(current.rgb,past,weight),current.a);
}`;
