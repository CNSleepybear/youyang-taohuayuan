import * as T from '../dayou/engine.js';
import {cycle,walkStart,walkEnd,brakeAt} from './transit.js';
import {signColumns} from './signs.js';
import {rig} from './people.js';
import {streamedGLSL as irradianceGLSL,regionCount} from './probes.js';
import {showerField} from './shower.js';
import {contactGLSL} from './contact.js';
import {scanGLSL} from './scans.js';
import {daylight} from './sky.js';
import {bend,bijin,griddle,spring,beamBridge,fixtures,sites,crossings,flights,alley,tea,westInset} from './plan.js';

// A two-channel concept (warm bounce + ambient occlusion), stored as RGB
// irradiance and visibility. Eval once in map space, not per light per pixel.
// One texel per local metre. The cave keeps its own baked lighting solution.
function streetLight(){
  const w=237,h=3500;
  const data=new Uint8Array(w*h*4);
  for(let i=3;i<data.length;i+=4)data[i]=255;
  const add=(a,s,rx,ry,color,shade=0)=>{
    const cx=a+99,cy=s+3480;
    for(let y=Math.max(0,Math.floor(cy-ry));y<=Math.min(h-1,cy+ry);y++){
      for(let x=Math.max(0,Math.floor(cx-rx));x<=Math.min(w-1,cx+rx);x++){
        const d=((x-cx)/rx)**2+((y-cy)/ry)**2,k=Math.max(0,1-d)**2;
        const offset=4*(x+w*y);
        for(let q=0;q<3;q++)data[offset+q]=Math.min(255,data[offset+q]+k*color[q]);
        data[offset+3]*=1-k*shade;
      }
    }
  };
  for(const {kind,a,s,side} of fixtures){
    if(kind==='light')add(a-side*3,s,10,12,[172,113,51]);
    if(kind==='stop')add(a,s,3.4,6,[87,81,59],.53);
    if(kind==='bankLamp')add(a,s,6,8,[165,87,31]);
    if(kind==='tree'||kind==='willow')add(a,s,4.8,5.1,[0,0,0],.69);
    if(kind==='vendor')add(a,s,6.5,4,[208,91,32]);
    if(kind==='bench'||kind==='coach')add(a,s,kind==='bench'?1.4:2.88,kind==='bench'?2.3:9.8,[0,0,0],.85);
  }
  for(let s=-3384;s< -181;s+=5.9){
    for(const road of [0,84])for(const side of [-1,1]){
      if(road&&s> -224)continue;
      const block=sites.find(it=>it.road===road&&it.side===side&&Math.abs(it.s-s)<it.w);
      const k=Math.cos(112*s+road+side);
      add(road+side*(10.2+(block?.d||0)),s,5.9,5.1,k<-.45?[57,82,95]:[122,67,26],.16);
    }
  }
  for(const b of crossings){
    if(beamBridge(b.id)){
      if([8,2,9].includes(b.id))for(const a of [31.71,52.29])for(const k of [-1,1]){
        add(a,b.s+6.17*k,8.13,7.42,[136,102,61]);
      }
      continue;
    }
    for(const dir of [1,-1])for(let i=0;i<4;i++){
      add(30+8*i,b.s+dir*5.75,6,5.7,[107,65,21]);
    }
  }
  for(const a of [-16.6,-.4])add(a,-174,8.5,8,[235,91,26]);
  for(const side of [-1,1])for(let n=0;n<8;n++){
    add(-15-5*n,alley.s+side*7,4,6,[111,84,49]);
    add(-18-5*n,crossings[4].s+side*6,5,5,[108,76,56]);
  }
  for(const a of flights)add(1-a-westInset,alley.s,5,4,[218,103,38]);
  for(let j=0;j<24;j++){
    const s=bijin+10+j*4.9;
    add(20.73,s,4.88,4.61,[88,55,31]);
    add(25.13,s,4.648,4.17,j%3?[77,44,24]:[47,65,74]);
  }
  for(const u of [-2.375,1.878])for(const x of [26.691,29.024])add(x,griddle.s+u,3.18,3.096,[196,122,54]);
  add(-29.302,-2831.82,5.137,5.321,[159,127,93]);
  add(15.617,-2779.023,6.139,5.823,[149,108,52]);
  add(spring.a,spring.s,5.356,4.683,[71,52,32]);
  add(tea.a+.33,tea.s,3.54,3.05,[219,103,34]);
  // Last column encodes the road centre at 1 m intervals (16 bits, +/-64 m).
  // Facades and courts have straight edges, the bake follows the valley.
  // Recover the actual lighting coordinates independently of the material UV.
  for(let j=0;j<h;j++){
    const offset=Math.round(bend(j-3480)*512+32768),i=(w*j+w-1)*4;
    data[i]=offset>>8;data[i+1]=offset&255;
  }
  const map=new T.DataTexture(data,w,h);
  map.minFilter=map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

const vertex=`
#ifndef MOBILE_PROP
  uniform float time;
  uniform vec2 gardenDrive,liftY;
  #ifdef PENNANTS
    uniform highp sampler2D flags;
  #endif
#endif
in vec3 tint,detail;
out vec2 st;
out vec3 p,n,paint;
out vec2 loc;
flat out vec2 mat;
void main(){
  #ifdef MOBILE_PROP
  vec3 movingN=normal;
  p=(instanceMatrix*vec4(animate(position,movingN),1.)).xyz;
  n=mat3(instanceMatrix)*movingN;
  #else
  p=(modelMatrix*vec4(position,1.)).xyz;
  n=mat3(modelMatrix)*normal;
  #ifdef PENNANTS
  if(detail.x==80.){
    ivec2 size=textureSize(flags,0);
    size.y/=2;
    int id=int(detail.y+.5);
    float t=mod(24.*time+float(id/size.x)*2.73,float(size.y));
    ivec2 coord=ivec2(id%size.x,int(t));
    ivec2 row=ivec2(0,size.y);
    vec3 pose=texelFetch(flags,coord,0).xyz;
    vec3 face=texelFetch(flags,coord+row,0).xyz;
    coord.y=(coord.y+1)%size.y;
    p+=mix(pose,texelFetch(flags,coord,0).xyz,fract(t));
    n=mix(face,texelFetch(flags,coord+row,0).xyz,fract(t));
  }
  #endif
  if(detail.x==6.&&detail.y>8.5){
    float tip=detail.y<10.5?1.-uv.y:uv.y;
    float sway=.061*sin(.91*time+.21*p.x+.24*p.z)+.028*sin(2.62*time+p.y);
    p.xz+=vec2(.81,.37)*sway*tip*tip;
  }
  if(detail.y==-76.){
    // Escalator pitch 310 mm, rise 155 mm, corrected for the parcel slope.
    p+=vec3(.251962,.155,-.219203)*fract(time*1.36);
  }else if(detail.y<=-74.){
    p.y+=detail.y==-74.?liftY.x:liftY.y;
  }else if(detail.y<=-71.){
    bool disc=detail.y==-71.;
    float t=disc?gardenDrive.x:detail.y==-72.?gardenDrive.y:-gardenDrive.y;
    float a=sin(t),b=cos(t);
    mat2 m=mat2(b,a,-a,b);
    if(disc){p.xz+=m*uv-uv;n.xz=m*n.xz;}
    else {p.xy+=m*uv-uv;n.xy=m*n.xy;}
  }
  #endif
  paint=tint;
  mat=detail.y<=-74.?vec2(detail.x,detail.x==5.?1.417:.128):detail.y<=-71.?vec2(detail.x,0.):detail.xy;
  st=uv;
  loc=vec2(detail.z,-p.z);
  #ifdef MOBILE_PROP
    loc.x=p.x-offset;
  #endif
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;

const common=`
in vec2 st;
in vec3 p,n,paint;
in vec2 loc;
flat in vec2 mat;
uniform sampler2D lamps,concrete,pavingN;
uniform float time,mirror,torch,historyMix,plane,cloudDay,snowCover;
${daylight}
uniform vec3 look;
uniform highp sampler2DShadow cloudDepth0,cloudDepth1;
uniform mat4 cloudVP0,cloudVP1;
out vec4 result;
${irradianceGLSL}
${scanGLSL}
vec3 toLinear(vec3 c){return max(vec3(0.),c)*max(vec3(0.),c);}
vec2 surveyCoord(){
  vec2 code=texture(lamps,vec2(236.5/237.,(3480.5-p.z)/3500.)).rg;
  float centre=(dot(code,vec2(65280.,255.))-32768.)/512.;
  return vec2(p.x-centre,-p.z);
}
vec4 field(vec2 point){
  // This map also contains the current benches, trees and bus stops.
  // Both their baked contact shadows and pools of light disappear in 1983.
  if(historyMix>.5)return vec4(0.,0.,0.,1.);
  vec2 uv=(point+vec2(99.5,3480.5))/vec2(237.,3500.);
  return texture(lamps,vec2(min(uv.x,235.5/237.),uv.y));
}
float sq(float x){return x*x;}
// Daylight arriving through the two open sides of the covered crossing.
// Broad spill on the slab and the soffit shares the same footprint.
vec3 arcadeLight(vec3 N,float ao){
  vec2 q=loc+vec2(43.2,1690.);
  if(historyMix>.5||cloudDay<=.001||abs(q.x)>17.||abs(q.y)>13.3||p.y>5.83)return vec3(0.);
  float strip=(1.-smoothstep(9.4,17.,abs(q.x)))*(1.-smoothstep(8.82,13.3,abs(q.y)));
  float low=(1.-smoothstep(4.49,5.83,p.y))*smoothstep(.19,.89,p.y);
  float sky=.34+.95*smoothstep(-5.7,7.8,q.x);
  float gain=.61+.67*max(-N.y,0.)+.18*max(N.y,0.);
  return vec3(1.,.917,.804)*cloudDay*strip*low*gain*sky*(.43+.57*ao);
}
float cloud(highp sampler2DShadow depth,mat4 vp,vec3 N){
  vec2 stepPx=1./vec2(textureSize(depth,0));
  vec3 q=(vp*vec4(p+N*stepPx.x*107.,1.)).xyz*.5+.5;
  float reach=1.-smoothstep(.32,.488,max(abs(q.x-.5),abs(q.y-.5)));
  if(reach<=0.||q.z>=1.||q.z<=0.)return .76;
  q.z-=stepPx.x*.36;
  vec3 a=vec3(stepPx*vec2(1.12,.42),0.),b=vec3(-a.y,a.x,0.);
  float vis=(texture(depth,q+a)+texture(depth,q-a)+texture(depth,q+b)+texture(depth,q-b))*.25;
  return mix(.76,vis,reach);
}
vec2 clouds(vec3 N){
  return vec2(cloud(cloudDepth0,cloudVP0,N),cloud(cloudDepth1,cloudVP1,N));
}
vec3 flashlight(vec3 normal,vec3 v,float d){
  float f=pow(max(0.,dot(-v,look)),34.);
  return vec3(1.02,.86,.65)*torch*f*(.18+.82*max(.0,dot(normal,v)))*6.2/(1.+sq(.23*d));
}
vec3 haze(vec3 c,float d){
  // Fade into mist before the block leaves the visibility envelope. Close-up
  // fog and shafts are resolved in the original full-screen atmosphere pass.
  // In a view from above it is horizontal range that determines
  // district streaming. Do not mist out the street under the camera.
  float span=mix(d,length(p.xz-cameraPosition.xz),smoothstep(8.,36.,cameraPosition.y));
  float veil=smoothstep(59.+cloudDay*24.,181.,span);
  float clear=.415*smoothstep(48.,208.,span)+.585*smoothstep(112.,428.,span);
  veil=mix(clear,veil,historyMix);
  vec3 sky=mix(mix(vec3(.157,.204,.238),vec3(.49,.611,.724),cloudDay),vec3(.047,.074,.128),blueHour);
  if(snowCover>.5){
    sky=vec3(.631,.738,.81);
    veil=.078*smoothstep(63.,176.,span)+.922*smoothstep(129.,336.,span);
    c=mix(c,vec3(dot(c,vec3(.227,.686,.087))),.146)*vec3(.953,1.021,1.063);
  }
  return mix(c,sky,veil);
}
`;
const solid=common+`
uniform highp sampler2DArray facades;
uniform sampler2D signs,leaves,wood;
uniform sampler2D teaLight;
uniform vec2 teaOrigin;
uniform vec4 stepFeet[4];
// RGB square root encoded HDR in four octahedral maps. Use explicit mip
// levels on the fold. All four occupy the same array layer/sampler.
vec3 roomReflection(vec3 ray,int id,float roughness){
  vec3 f=ray/(abs(ray.x)+abs(ray.y)+abs(ray.z)+.00001);
  vec2 uv=f.xy;
  if(f.z<0.)uv=(1.-abs(uv.yx))*mix(vec2(-1.),vec2(1.),step(vec2(0.),uv));
  uv=(uv/2.026+.5)*.5+vec2(id%2==1?.5:.0,id<2?.5:.0);
  vec3 color=textureLod(facades,vec3(uv,12.),roughness).rgb;
  return color*color*4.*(.46+.54*cloudDay);
}
vec3 insideReflection(vec3 R,vec3 pos,vec3 radius,vec3 probe){
  vec3 dir=R+vec3(.00001);
  vec3 gap=(sign(dir)*radius-pos)/dir;
  return pos-probe+dir*min(gap.x,min(gap.y,gap.z));
}
// The opposite elevation and the mountain skyline share a virtual reflection
// plane. Vary its distance per material to keep the street moving in the glass.
vec3 glazing(vec3 N,vec3 v,float span){
  vec3 R=reflect(-v,N);
  vec3 q=p+R*span/max(.24,abs(dot(N,R)));
  float u=abs(N.x)>abs(N.z)?q.z:q.x;
  vec2 uv=vec2(u,q.y);
  float roof=14.+9.*fract(sin(floor(u/15.)*17.16)*75.3);
  vec3 skyline=valleySky(R,2.34);
  vec3 block=texture(facades,vec3(uv*vec2(.066,.082),0.),1.55).rgb;
  vec3 street=(1.+1.72*cloudDay-.48*blueHour)*(vec3(.013,.021,.022)+toLinear(block)*.27);
  return mix(street,skyline*vec3(.674,.736,.758),smoothstep(roof-1.,roof+1.,q.y));
}
float joint(vec2 grid,vec2 gap){
  vec2 fw=max(fwidth(grid),vec2(.0001));
  vec2 dist=abs(fract(grid+.5)-.5);
  vec2 lines=1.-smoothstep(gap-fw*.56,gap+fw*.56,dist);
  lines*=min(vec2(1.),gap*2./fw);
  return max(lines.x,lines.y);
}
void main(){
  if(mirror>.5 && p.y<plane-.021)discard;
  vec3 N=dot(n,n)>1.e-10?normalize(n):vec3(0.,1.,0.);
  if(!gl_FrontFacing)N=-N;
  vec3 v=cameraPosition-p;
  float d=length(v);
  v/=max(d,.0001);
  int k=int(mat.x+.01);
  #ifdef SHOP_WINDOW
    vec3 R=reflect(-v,N);
    vec2 xy=abs(N.x)>.62?vec2(loc.y,p.y):p.xy;
    vec2 grime=texture(concrete,xy*vec2(1.84,.352)).rg;
    float f=pow(clamp(1.-abs(dot(v,N)),0.,1.),4.);
    float edge=smoothstep(.457,.5,max(abs(st.x-.5),abs(st.y-.5)));
    float hazeLevel=pow(max(.0,.654-grime.y),2.)*.467;
    vec3 street=glazing(N,v,21.8)*vec3(.314,.389,.501);
    vec3 captured=roomReflection(R,2,1.396);
    vec3 trans=mix(street,captured,.459)+vec3(.062,.069,.081)*grime.x;
    float a=clamp(mat.y+f*.543+hazeLevel+.047*edge,.062,.727);
    result=vec4(haze(trans,d),a*(.709+.291*cloudDay));
    return;
  #elif defined(TRANSIT_GLASS)
    float grazing=pow(1.-abs(dot(N,v)),3.);
    vec3 reflection=glazing(N,v,14.)*vec3(.424,.58,.713);
    reflection+=roomReflection(reflect(-v,N),2,2.1)*.31;
    float dim=1.-smoothstep(.1,.9,cloudDay);
    vec3 glass=mix(vec3(.009,.022,.03),reflection,.324+.598*grazing);
    result=vec4(haze(glass,d),clamp(mat.y+grazing*.34-dim*.14,.19,.88));
    return;
  #else
  vec3 ink=paint,emission=vec3(0.);
  float shiny=.0;
  #if defined(FRONTAGE) || defined(ACTORS)
  #ifndef ACTORS
  if(k==81){
    float awake=(1.-cloudDay)*(.43+1.26*blueHour);
    emission=toLinear(ink)*mat.y*awake;
    ink*=.516;
    shiny=.376;
  }else if(k==78||k==79){
    ink*=texture(facades,vec3(st,k==78?21.:22.)).rgb;
    emission=toLinear(ink)*mat.y*(1.-.319*cloudDay);
    if(k==78)shiny=.221;
    else ink*=.624;
  }else if(k==75||k==80){
    vec2 uv=st*.731;
    if(k==80){
      float hem=min(min(st.x,1.-st.x),min(st.y,1.-st.y));
      ink*=.791+.25*smoothstep(.004,.019,hem);
      emission=toLinear(ink)*(.071+.38*cloudDay)*(.916-.773*abs(N.x));
      uv*=vec2(1.83,1.22);
    }
    Finish f=coat(uv,14.,false);
    float yarn=dot(f.color,vec3(.32,.56,.12));
    ink*=.743+.481*yarn;
    N=detailNormal(p,N,uv,f.relief*.377);
    shiny=.103*(1.-f.rough);
  }else if(k==71){
    vec2 q=abs(N.y)>.68?p.xz:abs(N.z)>.704?p.xy:vec2(loc.y,p.y);
    vec2 uv=q*vec2(.423,.651);
    Finish f=coat(uv,9.,false);
    float v0=dot(f.color,vec3(.229,.643,.128));
    ink*=.642+.417*v0+.186*f.color;
    N=detailNormal(p,N,uv,.127*f.relief);
    vec3 R=reflect(-v,N);
    emission=vec3(.079,.063,.043)*smoothstep(.294,.847,R.y)*(1.-f.rough*.624);
    shiny=.337;
  }else if(k==69||k==70){
    bool crossFace=abs(N.z)>abs(N.x);
    vec2 q=vec2(crossFace?loc.x:loc.y,p.y);
    // The two ceramic scans have different grout grids. Keep their courses
    // continuous. Break large-scale repetition with irregular rain wear.
    vec2 uv=k==70?q*.793:mat.y>.5?q*vec2(.36,.448):q.yx*vec2(.36,.446);
    Finish tile=coat(uv,k==70?13.:mat.y>.5?12.:11.,false);
    vec3 c=tile.color;
    if(k==69){
      float value=dot(c,vec3(.249,.627,.124));
      float grout=smoothstep(.41,.681,value);
      c=ink*(.489+1.38*value);
      c=mix(c,vec3(.762,.686,.648),grout*.82);
      if(mat.y<.5)c=ink*value*2.418;
    }else c*=ink*1.144;
    float streak=texture(concrete,q*vec2(.666,.061)).g;
    float stains=.49*streak+.51*texture(concrete,q*.47).r;
    float damp=1.-smoothstep(.637,1.73,p.y+.481*stains);
    ink=c*mix(.699,1.115,stains)*mix(vec3(1.),vec3(.511,.527,.424),damp);
    N=detailNormal(p,N,uv,tile.relief*(k==70?.557:.283));
    shiny=(k==70?.064:.489)*(1.-tile.rough);
  }else if(k==67){
    // Polished square floor in the hotel, honed aggregate in the joints.
    vec2 q=vec2(loc.x-15.62,loc.y+2777.6347);
    vec2 uv=q*.733;
    Finish f=coat(uv,1.,true);
    ink*=.571+f.color*vec3(.817,.896,1.011);
    ink*=1.-.339*joint(q/.621,vec2(.006));
    N=detailNormal(p,N,uv,f.relief*.152);
    vec3 R=reflect(-v,N);
    vec2 ceiling=q+vec2(R.x,-R.z)*3.323/max(.077,R.y);
    vec2 edge=abs(ceiling-vec2(0.,3.331));
    float lit=(1.-smoothstep(1.43,1.871,edge.x))*(1.-smoothstep(1.314,2.216,edge.y));
    emission=vec3(.141,.11,.042)*lit*(.713+.583*f.color.g);
    shiny=.182;
  }else if(k==68){
    vec3 R=reflect(-v,N);
    float F=pow(1.-clamp(abs(dot(v,N)),.0,1.),4.);
    vec2 pick=abs(N.x)>.7?vec2(loc.y,p.y):p.xy;
    vec2 warp=texture(concrete,pick*.071).rg;
    R.xy+=(warp-.5)*.037;
    float sky=smoothstep(.246,.851,R.y);
    vec3 image=glazing(N,v,18.77);
    emission=vec3(.157,.231,.253)*image*(.63+.326*F);
    emission+=vec3(.24,.315,.351)*sky*(.064+.952*cloudDay);
    emission+=vec3(.158,.163,.124)*mat.y*(1.-.86*cloudDay);
    ink*=.611+.451*warp.x;
    shiny=.129;
  }else if(k==66){
    // A real window reveal and steelwork surround this virtual room.
    // Intersect the eye ray with the nearer side, floor, ceiling or rear.
    // Project that hit onto the source lens, keeping 4px inside each cell.
    float id=floor(mat.y+.0001);
    float span=clamp(fract(mat.y)*20.,1.,9.);
    bool cloth=id==2.||id==3.||id==7.||id==10.;
    vec2 boxSize=vec2(span*.542+.022,1.216);
    vec2 o=vec2(span,1.949)*(st-.5);
    vec3 ray=vec3(N.x*v.z-N.z*v.x,-v.y,-max(.002,abs(dot(N,v))));
    float back=cloth?.068:1.681;
    vec2 wall=(boxSize-sign(ray.xy)*o)/max(abs(ray.xy),vec2(.0001));
    float travel=min(-back/ray.z,min(wall.x,wall.y));
    vec3 hit=vec3(o,0.)+ray*travel;
    vec2 tile=vec2(mod(id,3.),3.-floor(id/3.));
    vec2 local=.5+hit.xy/boxSize*(.498/(1.-(cloth?.04:.091)*hit.z));
    vec2 coord=(tile+clamp(local,vec2(.012,.021),vec2(.988,.979)))/vec2(3.,4.);
    vec3 room=texture(facades,vec3(coord,15.)).rgb;
    vec2 edgeDist=.5-abs(st-.5);
    float edge=min(edgeDist.x,edgeDist.y);
    float light=(id==0.||id==4.||id==6.||id==7.||id==9.||id==11.)?1.:0.;
    float brightness=.115+.081*light+(.478*light+.035)*(1.-cloudDay);
    brightness*=.39+.61*smoothstep(-.011,.088,edge);
    float angle=clamp(1.-abs(dot(N,v)),0.,1.);
    vec3 sky=glazing(N,v,23.)*.301+roomReflection(reflect(-v,N),2,2.28)*.261;
    vec3 mirrorInk=mix(vec3(.77,.874,.961),paint,.472);
    emission=toLinear(room)*brightness*(1.-.668*angle)*paint;
    emission+=sky*mirrorInk*(.17+.611*angle*angle);
    ink*=cloth?room*.553:room*.204;
    shiny=.315;
  }else if(k==1||k==2){
    vec3 wallColor=texture(facades,vec3(st,float(k-1))).rgb;
    ink*=wallColor*1.18;
    float warm=smoothstep(.046,.245,wallColor.r-wallColor.b)*smoothstep(.32,.82,wallColor.r);
    float pane=1.-smoothstep(.13,.42,wallColor.g);
    emission=vec3(.58,.268,.065)*(1.-.84*cloudDay)*warm*warm*smoothstep(.36,.72,wallColor.r);
    emission+=vec3(.023,.043,.055)*pane*(.22+.78*smoothstep(.12,.72,-v.y));
    float incidence=1.-abs(dot(N,v));
    emission+=glazing(N,v,21.)*pane*(.079+.32*incidence*incidence);
    shiny=.28*pane;
  }else if(k==76||k==77){
    float layer=floor(mat.y),gain=fract(mat.y)*2.;
    vec3 image=texture(facades,vec3(st,layer)).rgb;
    ink*=image;
    emission=toLinear(ink)*gain;
    if(k==77)ink*=.57;
    else{
      emission+=glazing(N,v,20.)*(.041+.203*pow(1.-abs(dot(N,v)),3.));
      shiny=.33;
    }
  }else if(k==3||k==34||k==50||k==64){
    vec3 interior=texture(facades,vec3(st,k==3?2.:k==50?9.:k==64?14.:4.)).rgb;
    ink*=interior;
    emission=toLinear(ink)*mat.y+glazing(N,v,20.)*(.048+.32*pow(1.-abs(dot(N,v)),3.));
    shiny=.34;
  }else if(k==33||k==51||k==65){
    ink*=texture(facades,vec3(st,k==51?9.:k==65?14.:2.)).rgb;
    emission=toLinear(ink)*mat.y;
    ink*=.57;
  }else
  #endif
  if(k==4||k==61||(k>=72&&k<=74)){
    float layer=k==61?13.:float(k-72)+18.;
    vec3 characters=k==4?texture(signs,st).rgb:texture(facades,vec3(st,layer)).rgb;
    ink*=characters;
    if(k>=72){
      vec2 q=abs(N.z)>.6?p.xy:vec2(loc.y,p.y);
      float rain=texture(concrete,q*vec2(.726,.236)).g;
      float streak=texture(concrete,q*vec2(2.185,.239)).b;
      float age=.5+.5*sin(mat.y*88.467);
      ink*=1.-age*(.133*rain+.203*streak)*(1.-.614*smoothstep(4.,4.778,p.y));
    }
    emission=mat.y*toLinear(ink)*vec3(1.,.89,.73)*(1.-.52*cloudDay);
  }else if(k==5){
    emission=ink*mat.y*(1.-.68*cloudDay);
    ink*=.4;
  }else
  #ifndef ACTORS
  if(k==6){
    if(snowCover>.5&&fract(mat.y)>.6)discard;
    bool riverside=mat.y>.5,blossom=mat.y>8.5;
    vec4 leaf=riverside?texture(facades,vec3(st,blossom?11.:8.)):texture(leaves,st);
    if(leaf.a<(blossom?.31:riverside?.357:.42))discard;
    vec3 foliage=mix(leaf.rgb,vec3(dot(leaf.rgb,vec3(.23,.62,.15))),.34);
    ink*=blossom?leaf.rgb*vec3(1.008,.982,.981):foliage*(riverside?vec3(1.039,1.123,1.069):vec3(.94,.84,.89));
    N=normalize(vec3(N.x*.4,.59,N.z*.4));
  }else
  #endif
  if(k==7){
    shiny=.72;
    float t=max(dot(N,v),0.);
    #ifndef ACTORS
    if(abs(loc.y+1690.)<6.673&&abs(loc.x-42.)<11.46&&p.y>7.98&&abs(N.y)<.34){
      // Register the room to the four or seven bays of each gallery, so
      // the uprights reveal a different view when walking along the bank.
      bool top=p.y>10.68,crossWall=abs(N.z)>.71;
      float span=crossWall?(top?2.66171:3.10343):(top?2.4715:2.987);
      float u=(crossWall?loc.x-42.:loc.y+1690.)/span+(crossWall?3.5:2.);
      float bay=floor(u)+(top?11.:0.)+(crossWall?0.:29.)+step(.1,N.z+N.x)*5.;
      float lit=fract(sin(bay*78.913+67.71)*107.13);
      vec3 ray=vec3(crossWall?-v.x:v.z,-v.y,-max(.001,abs(dot(N,v))));
      vec3 o=vec3((fract(u)-.5)*span,p.y-(top?12.801:8.917),0.);
      vec3 hit=insideReflection(ray,o,vec3(.501*span,1.442,3.17),vec3(0.));
      vec2 coord=hit.xy/vec2(1.46*span,3.13)+.5;
      float depth=smoothstep(.06,2.91,-hit.z);
      float curtains=step(.432,lit)*step(lit,.753);
      vec2 id=mix(mix(vec2(0.,1.),vec2(2.,0.),step(.36,lit)),vec2(1.,1.),curtains);
      vec2 texel=(id+clamp(coord,.019,.981))/vec2(3.,4.);
      vec3 wall=texture(facades,vec3(texel,15.)).rgb;
      float fixture=(1.-smoothstep(.043,.084,abs(hit.z+1.793)))*step(1.433,hit.y);
      vec3 tint=vec3(.076,.036,.014)+toLinear(wall)*vec3(1.87,1.195,.53);
      vec3 room=mix(vec3(.39,.204,.071)*(.46+.6*wall),tint,depth);
      room+=vec3(1.56,.783,.276)*fixture;
      emission+=room*(.024+smoothstep(.244,.452,lit)*(.72+.463*lit))*(.112+(1.-cloudDay)*(.531+.864*blueHour));
      emission+=roomReflection(reflect(-v,N),0,1.31)*(.107+.173*t);
      ink*=.687;
    }
    if(abs(loc.y+173.)<3.46&&abs(loc.x+8.5)<3.568&&p.y>13.468){
      emission+=vec3(.513,.145,.027)*(.791+.211*cos(loc.x*4.791))*(1.-cloudDay);
    }
    #endif
    emission+=mat.y*toLinear(ink)+glazing(N,v,17.)*(.155+.46*pow(1.-t,3.));
    if(loc.x>16.5&&loc.x<63.&&loc.y>-788.&&loc.y<-345.)
      emission+=roomReflection(reflect(-v,N),3,2.62)*(.061+.221*pow(1.-t,3.));
  }else
  #ifndef ACTORS
  if(k==8){
    vec2 uv=abs(N.x)>abs(N.z)?vec2(loc.y,p.y):p.xy;
    if(abs(N.y)>.76)uv=p.xz;
    uv*=.323;
    Finish f=coat(uv,2.,true);
    ink*=f.color*vec3(1.571,1.778,2.078);
    N=detailNormal(p,N,uv,f.relief*.47);
    shiny=.32*(1.-f.rough);
  }
  else if(k==9)ink*=texture(facades,vec3(st,24.)).rgb*1.61;
  else if(k==10){
    // Short contact falloff on the table, below the two ceramic feet and
    // the shared chopstick holder. Shelf occlusion is in the Blender bake.
    if(abs(p.y-1.723)<.094&&abs(loc.y+1650.)<.47&&loc.x>25.78&&loc.x<29.85){
      float a=loc.x-(loc.x>27.8?29.164:26.437);
      vec2 q=vec2(a,loc.y+1650.);
      vec2 bowl=vec2(.214,-.17);
      float r=min(length(q-bowl),length(q+bowl));
      float holder=length(vec2(abs(q.x)-.498,q.y));
      ink*=1.-.47*exp(-r*r*89.)-.416*exp(-holder*holder*156.);
    }
    vec2 uv=st.yx*.652;
    Finish f=coat(uv,4.,true);
    ink*=mix(texture(wood,st).rgb*1.62,f.color*vec3(2.14,2.32,2.53),.48);
    N=detailNormal(p,N,uv,f.relief*.71);
    shiny=.48*(1.-f.rough);
  }
  else
  #endif
  if(k==11){
    shiny=.86;
    ink*=.83+.36*texture(concrete,st*.54).r;
  }
  #endif
  #if defined(INTERIOR) || defined(ACTORS)
  #ifndef ACTORS
  if(k==63){
    vec2 xy=abs(N.x)>abs(N.z)?vec2(loc.y,p.y):p.xy;
    if(abs(N.y)>.71)xy=p.xz;
    vec2 uv=xy*vec2(.457,.737);
    Finish f=coat(uv,2.,false);
    vec2 scale=xy*vec2(4.14,17.18);
    scale.x+=.5*mod(floor(scale.y),2.);
    float mortar=joint(scale,vec2(.017,.089));
    float drip=texture(concrete,xy*vec2(.618,.138)).g;
    ink*=vec3(.72+.54*drip)*(f.color*.721+.551)*(1.-.42*mortar);
    N=detailNormal(p,N,uv,f.relief*.433);
    shiny=.18;
  }else if(k==62){
    // Recessed glazing. Follow the view ray to the closest wall or slab,
    // then sample concrete and the opposite street in reflection.
    vec3 ray=vec3(v.z*sign(N.x),-v.y,-max(.001,abs(dot(N,v))));
    vec3 o=vec3((st-.5)*vec2(4.28,3.23),0.);
    vec3 hit=insideReflection(ray,o,vec3(2.151,1.623,7.28),vec3(0.));
    float deep=smoothstep(-7.5,.0,hit.z);
    vec2 wall=abs(hit.y)>1.62?hit.xz:hit.zy;
    if(hit.z< -7.26)wall=hit.xy;
    float falloff=texture(concrete,wall*.417).g;
    vec3 inner=vec3(.009,.012,.013)*(.21+falloff)*(.184+deep);
    float atFloor=1.-smoothstep(-1.611,-1.54,hit.y);
    inner+=vec3(.007,.009,.008)*atFloor*deep;
    vec3 refl=reflect(-v,N);
    float edge=pow(max(0.,1.-abs(dot(N,v))),4.);
    float warm=smoothstep(.441,.801,mat.y);
    float blinds=1.-smoothstep(.17,.35,abs(hit.x+.56));
    ink*=.673+.317*deep;
    emission=(.291+.644*cloudDay)*inner;
    float storey=smoothstep(4.92,6.34,p.y);
    vec3 skyglass=glazing(N,v,21.);
    vec3 virtualRay=refl+vec3(.0,.019*max(.0,p.y-2.31),.0);
    vec3 scene=roomReflection(virtualRay,2,.824);
    emission+=skyglass*(.009+.026*edge);
    emission+=scene*(.066+.193*edge+.21*storey);
    emission+=vec3(.041,.083,.127)*storey*smoothstep(.34,.72,virtualRay.y)*cloudDay;
    emission*=.921+.093*falloff;
    emission+=warm*(.51+.49*blinds)*vec3(.34,.237,.14)*(.13+.87*(1.-cloudDay));
    shiny=.641;
  }else if(k==58){
    // Mineral runoff is vertical even on the side faces of the inscription.
    bool well=abs(loc.y+1362.)<3.25&&loc.x>101.;
    if(well){
      // Connected vertices at the incisions are shared with the bevels.
      // Recover the flat surface between the letters, not the averaged
      // normals spanning those long, narrow triangles.
      vec3 face=cross(dFdx(p),dFdy(p));
      if(dot(face,face)>1.e-17&&p.y>2.31)N=normalize(face);
    }
    vec2 xy=abs(N.y)>.71?p.xz:(abs(N.x)>.625?vec2(loc.y,p.y):p.xy);
    vec2 uv=xy.yx*vec2(.527,.621);
    Finish f=coat(uv,9.,false);
    vec3 pores=texture(concrete,xy*vec2(1.31,1.42)).rgb;
    float stripe=texture(concrete,xy*vec2(3.793,.234)).r;
    float old=(.394+.823*stripe)*(.459+.694*pores.r);
    float run=smoothstep(.621,.902,old);
    float splash=(1.-smoothstep(.872,1.291,p.y-.087*pores.g))*(.63+.27*stripe);
    float gray=dot(f.color,vec3(.25,.6,.15));
    float vein=1.-smoothstep(.526,.697,gray);
    if(well){
      // Hairline veins and tiny chisel blows in the limestone. In the
      // recesses the stippling stops at the polished edges of the motif.
      float front=107.73-loc.x,dx=abs(loc.y+1362.);
      float panel=abs(dx-.724),dy=abs(p.y-1.431);
      float chisel=(1.-smoothstep(.565,.614,panel))*(1.-smoothstep(.204,.243,dy))*
        (1.-smoothstep(.001,.006,abs(front-1.519)));
      float grit=texture(concrete,xy*vec2(2.77,2.261)).b;
      float chips=smoothstep(.366,.685,grit+.373*(pores.g-.5));
      float raw=texture(concrete,xy*vec2(2.194,.155)).g;
      float drip=smoothstep(.359,.673,.679*stripe+.648*raw+.286*pores.r-.247);
      float head=smoothstep(2.636,2.666,p.y);
      float dark=1.-smoothstep(1.041,1.21,p.y-.074*grit);
      float encrusted=smoothstep(.528,.752,.456*pores.r+.544*grit);
      ink*=vec3(.985,1.014,1.046)*(.586+.494*gray+.148*pores.r)*(.898+.161*chips);
      ink*=mix(vec3(1.),vec3(.537,.487,.396),drip*(1.-.68*head));
      ink*=1.-.119*vein;
      ink*=mix(vec3(1.),vec3(.541,.593,.452),splash*(1.-.61*dark));
      ink+=vec3(.247,.227,.194)*chisel*(.064+1.083*chips);
      ink+=vec3(.146,.106,.097)*dark*(.08+1.09*encrusted);
      ink*=mix(vec3(1.),vec3(.832,.814,.809),head);
      float rail=(1.-smoothstep(.054,.082,abs(p.y-1.921)))*smoothstep(1.4,1.492,front);
      ink*=1.+.25*rail;
      N=detailNormal(p,N,uv,.351*f.relief+(pores.gb-.5)*(.063+.194*chisel));
    }else{
      ink*=vec3(.989,1.013,1.04)*(.564+.538*gray+.143*pores.r)*(.994-.173*vein);
      ink*=mix(vec3(1.),vec3(.576,.494,.393),run);
      ink*=mix(vec3(1.),vec3(.417,.479,.314),splash);
      N=detailNormal(p,N,uv,f.relief*.573);
    }
    shiny=.186+.41*(1.-f.rough)+.227*splash;
  }else if(k==60){
    vec2 xy=abs(N.x)>.66?vec2(loc.y,p.y):p.xy;
    if(abs(N.y)>.71)xy=p.xz;
    vec2 uv=xy*vec2(.329,.398);
    Finish f=coat(uv,10.,true);
    float runoff=texture(concrete,xy*vec2(1.451,.316)).r;
    float edge=1.-smoothstep(.785,1.76,p.y-.361*runoff);
    ink*=vec3(1.162,1.203,1.281)*f.color*(.826+.263*runoff);
    ink*=mix(vec3(1.),vec3(.354,.394,.234),edge);
    if(abs(loc.y+1362.)<3.4&&loc.x>100.){
      float rill=texture(concrete,xy*vec2(3.87,.264)).g;
      float water=smoothstep(.449,.739,.496*rill+.711*runoff+.362*f.color.g-.234);
      float algae=water*smoothstep(1.823,2.84,p.y+.27*rill)*smoothstep(.34,.794,rill);
      ink*=vec3(1.16,1.127,1.096)*(.974+.123*rill);
      ink*=mix(vec3(1.),vec3(.403,.514,.289),algae);
    }
    N=detailNormal(p,N,uv,f.relief*.573);
    shiny=.274+.41*(1.-f.rough);
  }else if(k==59){
    vec2 xy=st-vec2(.146,.707);
    vec2 warp=texture(concrete,st*.72+time*vec2(.037,.014)).rg-.5;
    float r=length(xy+.001*warp);
    vec2 slope=warp*.037+normalize(xy+vec2(.000001))*.043*cos(r*63.-time*4.83)*exp(-r*3.2);
    N=normalize(vec3(slope.x,1.,slope.y));
    emission=glazing(N,v,5.)*.146;
    emission+=roomReflection(reflect(-v,N),3,3.42)*(.053+.337*pow(1.-max(.0,dot(v,N)),3.));
    shiny=.812;
  }else if(k==56){
    // The strip-lit hood, rear window and tables actually move in the pot.
    vec3 pos=vec3(loc.x-27.783,p.y-2.534,-1647.68-loc.y);
    vec3 R=reflect(-v,N);
    bool inside=all(lessThan(abs(pos),vec3(2.88,1.66,4.62)));
    vec3 local=inside?insideReflection(R,pos,vec3(2.867,1.641,4.589),vec3(-1.178,-.187,-1.28)):R;
    float rough=texture(concrete,vec2(st.x*1.4,p.y*13.)).r;
    vec3 kitchen=roomReflection(local,inside?0:2,2.5+rough*1.62);
    float lit=smoothstep(.2,.81,dot(ink,vec3(.32,.52,.16)));
    ink*=.52+.122*rough;
    emission+=kitchen*(.067+lit*.752)*(.484+rough);
    emission+=vec3(.67,.536,.329)*pow(max(dot(R,vec3(.361,.842,-.399)),.0),31.)*lit;
    shiny=.47;
  }
  else if(k==57){
    vec2 uv=vec2(loc.x,loc.y)*.537;
    Finish f=coat(uv,1.,true);
    ink*=.32+f.color*vec3(1.087,1.287,1.527);
    N=detailNormal(p,N,uv,f.relief*.31);
    ink*=1.-.46*joint(vec2(loc.x,loc.y)*2.5,vec2(.007));
    shiny=.47*(1.-f.rough);
  }
  else if(k==12){
    vec2 uv=abs(N.y)>.68?p.xz:abs(N.x)>abs(N.z)?vec2(loc.y,p.y):p.xy;
    uv*=.329;
    Finish f=coat(uv,1.,true);
    ink*=.365+f.color*vec3(1.254,1.383,1.624);
    N=detailNormal(p,N,uv,f.relief*.34);
    shiny=.37*(1.-f.rough);
  }
  else
  #endif
  if(k==13){
    if(abs(loc.y+1362.)<1.106&&abs(loc.x-107.51)<.049){
      vec2 uv=vec2(loc.y,p.y);
      float rust=texture(concrete,uv*vec2(1.757,2.122)).g;
      ink*=.728+.564*rust;
    }
    emission=toLinear(ink)*mat.y;
    if((abs(loc.y+173.)<5.166&&p.y>6.361)||(abs(loc.y+1690.)<6.89&&abs(loc.x-42.)<2.)){
      emission+=vec3(1.,.526,.223)*(1.-cloudDay)*(.653+1.813*blueHour);
    }
    shiny=.56;
  }else
  #ifndef ACTORS
  if(k==14){
    ink*=texture(facades,vec3(st,3.)).rgb;
    emission=mat.y*toLinear(ink)+glazing(N,v,28.)*.13;
    shiny=.19;
  }else if(k==15){
    vec2 xy=st+vec2(mod(floor(st.y),2.)*.5,.0);
    vec2 edge=abs(fract(xy)-.5);
    vec2 fw=fwidth(st);
    vec2 m=smoothstep(vec2(.481,.464)-fw,vec2(.504,.504)+fw,edge);
    float patina=fract(sin(dot(floor(xy),vec2(31.42,72.761)))*325.43);
    vec2 uv=st*vec2(.251,.139);
    Finish f=coat(uv,3.,true);
    ink*=mix(vec3(.5)+texture(concrete,uv*1.3).rgb*.68,
              f.color*vec3(2.24,2.38,2.56),.31)*(.898+.272*patina);
    ink*=1.-.5*max(m.x,m.y);
    N=detailNormal(p,N,uv,f.relief*.67);
    shiny=.37*(1.-f.rough);
  }else if(k==24||k==25||k==32){
    // Soot below the sill and run-off at its two drip edges. Noise changes
    // the length of a streak, never its starting position on the masonry.
    vec2 uv=vec2(loc.y,p.y);
    float x=abs(st.x),dx=abs(x-mat.y);
    vec2 stucco=uv*vec2(.274,.267);
    Finish cl=coat(stucco,2.,true);
    vec3 grit=cl.color*vec3(.803,.938,1.164);
    N=detailNormal(p,N,stucco,cl.relief*.282);
    float drip=texture(concrete,uv*vec2(3.43,.223)).r;
    float fall=max(0.,.222-st.y);
    float under=(1.-smoothstep(.188,.214,st.y))*(1.-smoothstep(mat.y,mat.y+.087,x));
    float stain=under*(.27*exp(-24.*fall)+.38*exp(-dx*38.-fall*5.)+.12);
    stain+=.072*exp(-abs(.493-x)*26.)+.093*smoothstep(.887,1.,st.y);
    stain*=clamp(.37+1.33*drip,.4,1.8);
    float tile=joint(uv*vec2(8.,6.),vec2(.024,.019));
    // Differential staining below a window. The scanned render and the
    // cracked cement share the same footprint, including the side jamb.
    float chipped=texture(scanBase,vec3(uv*.313,10.)).r;
    float patches=smoothstep(.38,.617,drip+.49*chipped-.308)*under;
    ink*=1.-.362*patches;
    if(k==25){
      vec2 unit=uv*vec2(4.2,13.5);
      unit.x+=.5*mod(floor(unit.y),2.);
      float side=smoothstep(mat.y-.01,mat.y+.012,x);
      ink*=mix(vec3(.89,.84,.77),vec3(.76,.519,.391),side);
      ink*=.49+.83*grit;
      ink*=1.-side*.28*joint(unit,vec2(.023,.041));
    }else{
      ink*=(k==32?.853+.28*grit:.526+.685*grit)*(1.-.29*tile);
      shiny=.16;
    }
    ink*=1.-stain*(k==32?.38:.96);
  }else if(k>=26&&k<=31){
    // Lamp energy on the wall and floor comes from Blender visibility rays.
    // Evaluate the falloff on movable-size furniture in tea room coordinates.
    vec3 q=vec3(loc.y-teaOrigin.y,teaOrigin.x-loc.x,p.y-.919);
    vec2 uv=abs(N.y)>.68?q.xy:abs(N.z)>.68?q.yz:q.xz;
    float lamp=0.;
    if(k==28||k==27&&abs(N.z)>.72){
      float layer=k==28?0.:(q.x<0.?1.:2.);
      vec2 coord=clamp(vec2(k==28?q.x/5.4+.5:q.z/3.2,(q.y+.2)/7.),.002,.998);
      lamp=texture(teaLight,vec2(coord.x,(coord.y+layer)/3.)).r*1.25;
    }else{
      vec3 normal=vec3(-N.z,-N.x,N.y);
      for(int i=0;i<5;i++){
        vec3 l=(i==4?vec3(0.,5.17,2.52):vec3(i%2==0?-1.49:1.49,i<2?1.36:3.78,2.31))-q;
        float d2=dot(l,l);
        l*=inversesqrt(max(.001,d2));
        lamp+=max(.0,dot(normal,l))*(.54+1.48*max(.0,l.z))/(1.+.66*d2);
        float spec=max(.0,dot(reflect(-v,N),vec3(-l.y,l.z,-l.x)));
        emission+=vec3(.58,.31,.12)*pow(spec,32.)*(k==29||k==30?.81:.29)/(1.+d2);
      }
    }
    if(k==26)ink*=.48+texture(wood,uv*vec2(.44,.91)).rgb*1.05;
    if(k==27)ink*=.41+texture(concrete,uv*.51).rgb*1.26;
    if(k==28){
      ink*=texture(concrete,uv*.46).rgb*1.83;
      ink*=1.-.47*joint(uv*vec2(1.6,2.12),vec2(.009));
      ink*=vec3(.776,.727,.745);
    }
    if(k==29||k==30){
      vec3 ray=reflect(-v,N);
      vec3 aim=insideReflection(ray,vec3(3.39-q.y,q.z-1.6,-q.x),vec3(3.63,1.638,2.75),vec3(.83,-.51,0.));
      emission+=roomReflection(aim,1,k==29?1.82:3.13)*(k==29?.224:.184);
      if(k==29)emission+=vec3(.094,.097,.109)*pow(max(0.,ray.x),7.);
    }
    if(k==31)emission+=mat.y*ink;
    float portal=1.-smoothstep(0.,4.6,q.y);
    vec3 light=vec3(.161,.098,.064)+vec3(1.47,.802,.37)*lamp+portal*vec3(.168,.205,.258);
    light+=vec3(.64,.685,.73)*cloudDay*(portal+.177);
    vec3 c=toLinear(ink)*(light+flashlight(N,v,d))+emission;
    result=vec4(haze(c,d),1./gl_FragCoord.w);
    return;
  }else if(k==42){
    vec3 back=texture(facades,vec3(st,7.)).rgb;
    vec3 plaster=texture(concrete,vec2(abs(N.z)>.7?p.x:p.z,p.y)*.153).rgb;
    ink*=back*(.995+.225*plaster);
    float glass=1.-smoothstep(.186,.32,back.g);
    emission=glazing(N,v,25.)*glass*(.034+.083*pow(1.-abs(dot(N,v)),2.));
    if(mat.y>.0)emission+=mat.y*vec3(.17,.093,.021)*glass*(1.-cloudDay*.82);
    shiny=.073;
  }else if(k==41){
    vec2 tile=vec2(mod(mat.y,3.),2.-floor(mat.y/3.));
    vec2 cloth=(tile+clamp(st,.026,.974))/3.;
    ink*=texture(facades,vec3(cloth,6.)).rgb;
    emission=toLinear(ink)*.139;
    shiny=.097;
  }else
  #endif
  if(k==40){
    vec3 lock=texture(facades,vec3(st,23.)).rgb;
    ink*=lock*1.074;
    // Broad anisotropic sheen across a bundle, not down the long axis.
    vec3 axis=cross(dFdx(p)*dFdy(st.y)-dFdy(p)*dFdx(st.y),N);
    vec3 T=axis*inversesqrt(max(1e-19,dot(axis,axis)));
    vec3 H=normalize(v+vec3(.203,.927,.371));
    float a=dot(H,T);
    float gloss=pow(max(0.,1.-a*a),18.)*(.3+.7*abs(dot(H,N)));
    emission=gloss*vec3(.014,.012,.013)*(.213+.787*cloudDay)*(.51+.84*lock.r);
    shiny=.081;
  }else if(k==38||k==39){
    vec3 textile=texture(facades,vec3(st,k==38?5.:6.)).rgb;
    if(k==38){
      vec2 portrait=fract(st*3.);
      float rim=smoothstep(.237,.296,abs(portrait.x-.503));
      vec2 cheek=vec2(.49+.254*(portrait.x-.5),.352+.039*portrait.y);
      vec3 colour=texture(facades,vec3((floor(st*3.)+cheek)/3.,5.)).rgb;
      textile=mix(textile,colour*vec3(.953,.944,.935),rim*.948);
    }
    ink*=textile;
    if(k==38){
      // A soft fill on skin and a small rough specular lobe.
      emission=toLinear(ink)*vec3(.136,.109,.085)*(.49+.51*cloudDay);
      shiny=.14;
    }else{
      shiny=.064;
    }
  }
  #endif
  #if defined(STREET) || defined(ACTORS)
  #ifndef ACTORS
  if(k==36){
    vec2 grain=vec2(p.x+p.z*.52,p.y)*vec2(.41,.93);
    ink*=vec3(1.26,1.19,1.075)*(.638+texture(wood,grain).rgb*.636);
    if(abs(loc.y+1690.)<6.48&&abs(loc.x-42.)<11.56&&p.y<5.39){
      vec2 uv=vec2(p.x-p.z*.579,p.y);
      float wear=texture(scanBase,vec3(uv*vec2(.624,.437),10.)).r;
      float rubbed=(.32+.68*smoothstep(.93,1.33,p.y))*(1.-smoothstep(1.51,2.96,p.y));
      ink=mix(ink,vec3(.636,.469,.313),rubbed*smoothstep(.428,.822,wear)*.472);
      ink*=.859+.241*wear;
    }
    if(abs(loc.y+173.)<5.09&&abs(loc.x+8.5)<10.638){
      vec2 uv=vec2(loc.x,p.y);
      vec3 wash=texture(scanBase,vec3(uv.yx*vec2(.561,.236),4.)).rgb;
      ink*=vec3(.653,.772,.923)+wash*vec3(.55,.384,.188);
      if(p.y<9.824){
        float fade=texture(scanBase,vec3(uv*vec2(.298,.39),10.)).g;
        ink=mix(ink,vec3(.64,.435,.327),.47*smoothstep(.4,.92,fade));
        ink*=.78+.435*wash.r;
      }
    }
    emission=toLinear(ink)*vec3(.223,.166,.11)*(.28+cloudDay);
    shiny=.31;
  }else if(k==37){
    emission=vec3(.379,.164,.053)*(1.-cloudDay*.917)+glazing(N,v,17.)*.083;
    shiny=.23;
  }else if(k==35){
    // One photometric sample per dressed stone. Select clean stone faces
    // between the bedding joints, then accumulate run-off from the coping.
    Finish f=coat(st,3.,false);
    vec2 flow=vec2(abs(N.x)>.7?loc.y:p.x,p.y);
    vec3 pore=texture(concrete,flow*vec2(.551,.198)).rgb;
    float rain=texture(concrete,flow*vec2(3.258,.096)).r;
    float runoff=(.14+.96*rain)*smoothstep(8.52,12.66,p.y)+.4*(1.-smoothstep(1.,2.56,p.y));
    float moss=clamp(runoff*(1.24-pore.g),0.,1.);
    ink*=mix(vec3(.54)+f.color*vec3(1.23,1.33,1.51),pore*1.38+.19,.36);
    ink*=mix(vec3(1.),vec3(.42,.486,.344),moss);
    if(mat.y>.5){
      // Repointed courses coexist with dark older stones. Water follows the
      // joints and rust starts at the two iron straps below the timber sign.
      vec2 uv=vec2(abs(N.x)>.74?loc.y:loc.x,p.y);
      float x=abs(loc.x+8.5);
      vec3 decay=texture(scanBase,vec3(uv*vec2(.392,.121),10.)).rgb;
      float pattern=texture(scanBase,vec3(uv*vec2(.67,.282),1.)).r;
      float patina=texture(scanBase,vec3(uv*vec2(.873,.041),10.)).r;
      float seep=clamp((.74-patina)*4.5+(.613-decay.g)*1.45+.26*(pore.r-.5),0.,1.);
      float fall=9.79-p.y;
      float course=fract((p.y-.85)*3.00334);
      float deposit=(1.-smoothstep(.01,.09,course))+.77*smoothstep(.891,1.,course);
      float strip=smoothstep(.17,.53,pattern+.53*(patina-.704));
      float under=1.-smoothstep(.05,.96,fall-.196*strip);
      float streaks=seep*(.48+.31*strip+.16*deposit);
      streaks*=mix(1.,.67,step(.0,uv.x+8.5))*(.79+under*.36);
      float wet=mix(.136,.59,streaks)+.19*under;
      float splash=1.-smoothstep(1.,1.55,p.y+.46*pattern-.25*pore.r);
      ink*=mix(vec3(1.187,1.182,1.157),vec3(.492,.49,.479),wet);
      ink*=mix(vec3(1.),vec3(.582,.647,.421),splash);
      ink*=1.-.13*deposit;
      ink*=.742+.396*decay.r;
      float runoff=8.259-p.y;
      float strap=exp(-pow(abs(x-1.95)*5.,2.));
      float rust=(.124+.93*seep+.531*strap)*exp(-max(.0,runoff)*2.94);
      rust*=step(.0,runoff)*(1.-smoothstep(2.515,2.71,x))*(1.-step(2.6,mat.y));
      ink*=mix(vec3(1.),vec3(.971,.466,.206),min(1.,rust));
      if(mat.y>1.5&&mat.y<2.5){
        float lime=smoothstep(.574,.737,decay.g+.23*pattern-.19+.13*pore.g);
        ink*=.414+pattern*.619+.217*lime;
      }
    }
    N=detailNormal(p,N,st,f.relief*.63);
    shiny=.32*(1.-f.rough);
  }else if(k==53){
    float edge=pow(1.-abs(dot(v,N)),4.);
    float latch=1.-smoothstep(.128,.324,mat.y);
    vec3 refl=glazing(N,v,16.32);
    vec2 uv=vec2(.015+fract((.5-loc.y-362.5)/4.181+.48)*.473,
      .019+clamp((p.y-1.31)/3.72,.008,.98)*.293);
    vec3 lobby=texture(facades,vec3(uv,3.)).rgb;
    emission=mix(mat.y*ink*.19,toLinear(lobby)*vec3(.651,.497,.303)*(.804-.467*cloudDay),latch);
    emission+=refl*(.018+.126*edge)*(.812-.571*latch);
    shiny=.34;
  }else if(k==52){
    // Bronze-framed blue/black glass has a distinct reflected sky line.
    vec3 R=reflect(-v,N);
    vec3 reflected=glazing(N,v,21.3);
    float F=.099+.558*pow(1.-abs(dot(v,N)),4.);
    vec3 sky=vec3(.072,.103,.158)*smoothstep(-.36,.83,R.y);
    vec3 opposite=p+R*(18.66/max(.28,abs(R.x)));
    float corner=smoothstep(-375.,-372.,-opposite.z);
    vec3 block=texture(facades,vec3(opposite.zy*.077,0.),1.).rgb;
    float occupied=1.-smoothstep(27.,29.,opposite.y);
    emission=toLinear(ink)*mat.y*(1.-.66*cloudDay);
    emission+=reflected*vec3(.261,.286,.36)*(.038+.375*F)*(1.-occupied*.726);
    emission+=sky*(.142+F)*(.418+.582*cloudDay);
    emission+=toLinear(block)*vec3(.104,.131,.184)*occupied*(.98-.63*corner);
    shiny=.51;
  }else if(k==49){
    // Longitudinal UVs run along the curved stem, through its first fork.
    vec2 uv=vec2(st.x,st.y-st.x);
    Finish bark=coat(uv,7.,false);
    float lime=1.-smoothstep(mat.y-.038,mat.y+.027,p.y+.055*bark.relief.x+.066*bark.color.r);
    vec3 raw=bark.color*vec3(2.19,2.26,2.389);
    vec3 limewash=vec3(.826,.818,.777)+bark.color*.501+.246*bark.relief.g;
    ink*=mix(raw,limewash,lime);
    N=detailNormal(p,N,uv,bark.relief*.736);
    shiny=.164*(1.-bark.rough);
  }else if(k==47){
    // The stop icon and the two changing digits share the phase clock
    // with vehicles. All four faces of the beacon use one atlas sampler.
    float mode=floor(mat.y/10.);
    float t=mod(time+mod(mat.y,10.)*7.,${cycle}.);
    bool walk=t>=${walkStart}.&&t<${walkEnd}.;
    bool run=t<${brakeAt}.;
    vec3 c=walk?vec3(.037,.904,.369):vec3(1.,.061,.016);
    float mask=1.;
    vec2 uv=st;
    if(mode<3.){
      float value=ceil((walk?${walkEnd}.:t<${walkStart}.?${walkStart}.:${cycle}.+${walkStart}.)-t);
      float digit=mode<1.?floor(value/10.):mod(value,10.);
      if(mode==2.){
        if(walk)uv.x+=.25/${signColumns}.;
      }else uv.x+=digit/${signColumns*10}.;
      mask=texture(signs,uv).r;
      if(mode<1.&&value<10.)mask=0.;
    }else if(mode==3.){
      c=vec3(1.,.448,.048);
      mask=texture(signs,st).r*(walk?.0:1.);
    }else{
      float lamp=run?6.:t<${brakeAt+2}.?5.:4.;
      c=lamp==6.?vec3(.031,.971,.321):lamp==5.?vec3(1.,.346,.052):vec3(.951,.021,.003);
      mask=lamp==mode?1.:0.;
    }
    emission=c*mask*2.73;
    ink=vec3(.056,.068,.061)+c*.46*mask;
    shiny=.184;
  }else
  #endif
  if(k==46){
    // The recessed surgical windows are behind smoked safety glazing.
    vec2 plane=abs(N.x)>abs(N.z)?vec2(loc.y,p.y):p.xy;
    vec2 grid=plane/vec2(1.04,1.83);
    float curtain=fract(sin(dot(floor(grid),vec2(2.94,7.46)))*523.34);
    ink*=.519+.54*curtain;
    emission=glazing(N,v,18.)*vec3(.177,.221,.285)*(.53+.34*curtain);
    emission*=1.-.58*joint(grid,vec2(.024));
    shiny=.36;
  }else
  #ifndef ACTORS
  if(k==45){
    // Aged bronze, warm polished highlights on the ridges and verdigris
    // breaking up the skirt hem. The face keeps its baked local occlusion.
    vec2 uv=p.xy*vec2(1.534,1.723)+p.z*vec2(.743,.557);
    vec3 oxide=texture(concrete,uv).rgb;
    vec3 pores=texture(scanBase,vec3(uv*2.42,1.)).rgb;
    float recess=1.-smoothstep(.237,.432,paint.r);
    float patina=smoothstep(.488,.711,.32*oxide.g+.53*pores.g+.204*recess-.047*N.y);
    ink*=.364+.294*oxide+.276*pores;
    ink=mix(ink,ink*vec3(.572,.861,.902),patina*.91);
    vec3 R=reflect(-v,N);
    emission=(.011+.027*cloudDay)*vec3(.911,.965,1.)*smoothstep(.053,.861,R.y);
    emission+=pow(max(0.,dot(R,normalize(vec3(.27,1.,.43)))),14.)*.111*vec3(1.,.932,.76);
    emission*=(1.-.74*recess)*(.641+.531*pores.r);
    shiny=.221+.371*oxide.b;
  }else if(k==44){
    vec2 uv=st*vec2(.231,.118);
    vec3 oxidation=texture(concrete,uv).rgb;
    float seam=st.y*4.91;
    float amount=1.-smoothstep(.21,.89,fwidth(seam));
    float groove=sin(6.283185*seam);
    ink*=.646+oxidation*.557+amount*(.15*groove-.063*groove*groove);
    N=detailNormal(p,N,st,vec2(0.,.193*amount*groove));
    shiny=.59;
  }else if(k==55){
    float u=1.-abs(mod(st.x,2.)-1.);
    vec3 forest=texture(facades,vec3(.014+.968*u,st.y,10.)).rgb;
    vec2 uv=vec2(p.z,p.y)*.091;
    Finish crag=coat(uv,6.,true);
    vec3 trees=mix(forest,vec3(dot(forest,vec3(.25,.64,.11))),.21)*vec3(1.23,1.16,1.21);
    float patches=smoothstep(.357,.743,texture(concrete,uv*.36).g-.182*abs(N.y));
    ink*=mix(trees,crag.color*vec3(1.423,1.341,1.348),patches*.274);
    N=detailNormal(p,N,uv,crag.relief*.576);
  }else if(k==54){
    // Limestone laid in courses down to the water. Use physically different
    // wetting for the dry tops, the dark risers and the splash zone.
    vec2 xy=abs(N.y)>.63?p.xz:abs(N.x)>.58?vec2(loc.y,p.y):p.xy;
    vec2 uv=xy*.489;
    Finish f=coat(uv,1.,true);
    vec3 grain=texture(concrete,xy*1.053).rgb;
    float stain=texture(concrete,xy*vec2(1.513,.091)).b;
    float high=1.-smoothstep(-3.42,-2.814,p.y-.267*grain.r);
    float moss=smoothstep(.397,.741,.63*grain.g+.37*stain);
    float damp=clamp(high+.35*moss,0.,1.);
    ink*=(.469+.697*f.color+.319*grain)*mix(1.52,.92,abs(N.y));
    ink*=mix(vec3(1.028,1.017,.97),vec3(.499,.515,.412),damp);
    N=detailNormal(p,N,uv,f.relief*.483);
    shiny=.167+.45*(1.-f.rough)*damp;
  }else if(k==43){
    if(mat.y>.5&&N.y>.281){
      // A shoe on the overpass must darken the individual tread below it,
      // without projecting onto the road five metres further down.
      for(int i=0;i<4;i++){
        vec4 foot=stepFeet[i];
        vec3 delta=p-foot.xyz;
        float dy=abs(delta.y);
        if(dy>.51)continue;
        float u=sin(foot.w),v=cos(foot.w);
        vec2 q=vec2(dot(delta.xz,vec2(v,u)),dot(delta.xz,vec2(u,-v)));
        vec2 ell=q/(vec2(.154,.263)+dy*.29);
        float k=clamp(1.-dot(ell,ell),0.,1.);
        float ambient=max(0.,1.-dot(q,q)*2.19-dy*1.98);
        ink*=1.-.57*k*k*(1.-smoothstep(.012,.159,dy))-.158*ambient*ambient;
      }
    }
    vec2 xy=abs(N.x)>abs(N.z)?vec2(loc.y,p.y):p.xy;
    if(abs(N.y)>.61)xy=p.xz;
    vec2 uv=xy*.405;
    Finish f=coat(uv,1.,false);
    vec3 fleck=texture(concrete,xy*vec2(1.472,1.369)).rgb;
    float rain=texture(concrete,xy*vec2(1.83,.088)).g;
    float moss=smoothstep(.35,.62,.67*rain+.33*fleck.g)*(1.-smoothstep(.86,1.82,p.y));
    ink*=mix(.514+.91*f.color,.65+.64*fleck,.413);
    ink*=mix(vec3(1.),vec3(.486,.511,.346),moss);
    N=detailNormal(p,N,uv,f.relief*.304);
    shiny=.246*(1.-f.rough);
  }else
  #endif
  if(k==22||k==23){
    float edge=pow(1.-abs(dot(N,v)),4.);
    vec3 R=reflect(-v,N);
    shiny=.309;
    emission=glazing(N,v,11.)*(.021+.136*edge);
    emission+=roomReflection(R,2,1.92)*(.079+.247*edge);
    emission+=vec3(.067,.087,.119)*pow(max(.0,R.y),2.)*(.45+.55*cloudDay);
    emission+=vec3(.174,.178,.177)*pow(max(0.,dot(R,vec3(.505,.802,.311))),139.);
    ink*=.911+.061*smoothstep(.02,.871,N.y);
  }
  #ifndef ACTORS
  else if(k>=16&&k<=21){
    vec2 xy=abs(N.x)>abs(N.z)?vec2(loc.y,p.y):p.xy;
    if(abs(N.y)>.76)xy=p.xz;
    vec3 dirt=texture(concrete,xy*vec2(.57,.143)).rgb;
    if(k==16 || k==18){
      float edge=k==16?joint(xy*vec2(9.,6.),vec2(.027)):0.;
      ink*=mix(.62+.79*dirt,.861+.31*dirt,step(17.,mat.x));
      ink*=1.-.36*edge;
      shiny=k==16?.22:.43;
    }else if(k==17){
      vec2 grid=xy/vec2(1.28,1.78);
      float shade=fract(sin(dot(floor(grid),vec2(2.94,7.46)))*523.34);
      ink*=.53+.45*shade;
      emission=glazing(N,v,34.)*vec3(.43,.59,.72)*(.63+.31*shade);
      emission+=toLinear(ink)*mat.y;
      emission*=1.-.58*joint(grid,vec2(.009));
      shiny=.64;
    }else if(k==19){
      if(mat.y>.5&&abs(N.y)<.7)xy=st;
      vec2 sheet=xy*vec2(.26,.24);
      Finish f=coat(sheet,2.,true);
      ink*=.624+.55*dirt+f.color*vec3(.142,.193,.242);
      float runoff=texture(concrete,xy*vec2(.81,.072)).g;
      float stain=.27*(1.-smoothstep(4.27,6.38,p.y))+.46*smoothstep(18.69,20.5,p.y);
      ink*=1.-stain*(.39+.612*runoff);
      if(mat.y>1.5){
        // Small, subtly irregular porcelain sheets on the convex drum.
        vec2 g=xy*vec2(1.448,1.743);
        float panel=texture(concrete,(floor(g)+.5)*.146).g;
        float chips=texture(scanBase,vec3(xy*.444,10.)).g;
        float grime=smoothstep(.536,.713,runoff*.74+.41*dirt.g+.37*chips-.182);
        float sill=exp(-abs(p.y-4.71)*3.38)+.46*exp(-abs(p.y-20.39)*1.78);
        if(mat.y>2.5)sill+=smoothstep(1.6,2.1,xy.x)*(1.-smoothstep(10.85,11.22,xy.x))*exp(-abs(p.y-9.48)*1.8);
        ink*=.869+.172*panel+.043*dirt.g+.084*chips;
        ink*=1.-(.42+.25*sill)*joint(g,vec2(.013,.016));
        ink*=1.-grime*(.115+.189*sill);
        ink*=1.-.154*sill;
      }else ink*=1.-.61*joint(xy*vec2(.867,1.374),vec2(.015));
      N=detailNormal(p,N,sheet,f.relief*.181);
      shiny=.28;
    }else if(k==20){
      float ribs=fract(p.y*10.8);
      ink*=.7+.62*dirt;
      ink*=1.-.33*(1.-smoothstep(.02,.31,ribs))+.13*smoothstep(.8,.98,ribs);
      shiny=.49;
    }else if(k==21){
      vec2 rip=xy*vec2(.186,.2);
      Finish f=coat(rip,6.,false);
      ink*=f.color*vec3(1.57,1.81,2.07)*(.76+.32*dirt);
      N=detailNormal(p,N,rip,f.relief*.68);
      // Persistent high-water line and irregular vertical run-off below
      // the pipe. Reflect the warmth of daylight from the opposite wall.
      float stream=texture(concrete,xy*vec2(2.161,.068)).b;
      float mark=p.y+(.49*dirt.g-.24)+.63*(f.color.g-.5);
      float high=1.-smoothstep(-2.664,-1.52,mark);
      float drip=texture(concrete,xy*vec2(.663,.034)).g;
      float leak=smoothstep(.531,.697,stream*.77+.956*drip-.316+.23*dirt.r)*smoothstep(-3.6,.49,mark);
      float scum=max(.38*high+.29*leak,1.-smoothstep(-3.38,-2.982,mark));
      ink*=mix(vec3(1.03,1.,.977),vec3(.38,.532,.293),scum);
      ink*=1.-.382*leak;
      ink*=1.+.223*(1.-high)*cloudDay;
      ink*=1.-.39*joint(xy*vec2(1.13,2.14),vec2(.012));
      if(abs(loc.y+1690.)<149.&&p.y<.72){
        // Long streaks under the coping and a narrow, irregular tide line.
        // Use world height to carry both across separate bank meshes.
        float run=texture(scanBase,vec3(xy*vec2(.558,.035),10.)).g;
        float streak=texture(scanBase,vec3(xy*vec2(1.341,.058),4.)).g;
        float rough=texture(concrete,xy*.653).r;
        float seep=smoothstep(.507,.766,.51*run+.27*streak+.22*rough);
        float dampWall=(1.-smoothstep(-3.219,-2.314,p.y+.393*(rough-.5)));
        float low=exp(-abs(p.y+3.152+.279*(run-.5)+.32*(rough-.5))*6.93);
        float band=1.-smoothstep(.13,.92,abs(p.y+1.117));
        vec2 masonry=vec2(loc.y,p.y);
        // A few neighbouring stone courses share one stain under a drain.
        // Keep the long runs in station space along the steepest bend.
        float plumes=texture(concrete,masonry*vec2(.168,.018)+vec2(.29,.71)).r;
        float vein=texture(concrete,masonry*vec2(1.195,.092)+vec2(.68,.12)).b;
        float leakBand=smoothstep(.676,.859,.45*plumes+.33*vein+.22*rough-.029*p.y);
        float trails=clamp(.41*seep+.263*dampWall+.343*low+.044*band+.319*leakBand,0.,1.);
        ink*=mix(vec3(1.173,1.135,1.04),vec3(.464,.505,.331),trails);
        ink*=(1.-.24*low-.179*leakBand)*1.12;
      }
    }
  }
  #endif
  #endif
  vec2 road=surveyCoord();
  vec4 gl=field(road);
  float up=clamp(N.y*.5+.5,.0,1.);
  vec2 light=clouds(N);
  float indirectWeight;
  vec3 electric;
  vec4 baked=lightmap(road,N,k==57,indirectWeight,electric);
  light.x=mix(light.x,min(baked.g,light.x+.15),indirectWeight*.63);
  float opening=.71+.29*smoothstep(0.,19.,p.y);
  vec3 skylight=mix(vec3(.073,.089,.104),vec3(.389,.475,.61),up*up);
  skylight+=vec3(.065,.079,.083)*smoothstep(1.3,11.,p.y);
  skylight*=.46+.247*light.x+.27*light.y;
  skylight+=vec3(.197,.169,.13)*max(.0,dot(N,vec3(.478,.823,.3)))*light.x;
  skylight+=vec3(.051,.062,.081)*max(.0,dot(N,vec3(-.40,.81,-.43)))*light.y;
  float shelter=mix(.47,1.,smoothstep(.77,3.2,p.y))*mix(gl.a,1.,smoothstep(1.,6.,p.y));
  float height=mix(.33,1.,smoothstep(-3.6,.8,p.y));
  if(k==21){
    // A vertical retaining wall sees the bright river and the opposite
    // bank well below street level, including the seams under the pipe.
    height=mix(.56,.96,smoothstep(-3.38,-.183,p.y));
    shelter=mix(.78,.97,gl.a);
  }
  if(k==54){
    // The reference level is the river, not the underside of the pavement.
    shelter=mix(.879,1.,gl.a);
    height=mix(.79,1.,smoothstep(-3.56,-2.797,p.y));
  }
  vec3 bulbs=gl.rgb*exp(-max(.0,p.y-3.)*.29)*(.39+.17*up);
  if(p.y<.8)bulbs*=.39;
  // Diffuse skylight, broad warm key and a cooler fill from the valley.
  vec3 day=mix(vec3(.24,.25,.253),vec3(1.29,1.414,1.553),up*up);
  day+=vec3(.077,.094,.113)*smoothstep(2.,16.,p.y);
  day*=.51+.287*light.x+.24*light.y;
  day+=vec3(.696,.637,.537)*max(.0,dot(N,vec3(.478,.823,.3)))*light.x;
  day+=vec3(.17,.188,.219)*max(.0,dot(N,vec3(-.4,.81,-.43)))*light.y;
  skylight=mix(skylight*opening,day,cloudDay);
  skylight*=mix(vec3(1.),vec3(.289,.39,.537),blueHour);
  float openAir=smoothstep(.012,.51,baked.r);
  float ao=clamp((baked.a-.21)*1.39,.22,1.);
  vec3 bounced=baked.b*vec3(.843,.726,.577)*(.44+cloudDay-.196*blueHour);
  vec3 occluded=(skylight*(.29+.774*openAir)+bounced)*ao;
  skylight=mix(skylight,occluded,indirectWeight);
  if(k==58){
    skylight+=vec3(.302,.344,.402)*(.489+.811*cloudDay);
    shelter=max(shelter,.918);
  }
  if(k==54)skylight+=vec3(.164,.166,.174)*cloudDay*(1.38-.849*up);
  vec3 radiance=(skylight*shelter+bulbs*(1.-.71*cloudDay+.312*blueHour))*height+flashlight(N,v,d);
  // Amber uplights on dark red joinery need the same white balance as
  // the concealed lamps, especially on the underside of the overhangs.
  if(abs(loc.y+173.)<5.181&&abs(loc.x+8.5)<10.969){
    float facade=smoothstep(9.04,10.317,p.y);
    float arch=1.-smoothstep(4.141,4.531,abs(loc.y+173.));
    electric*=mix(vec3(1.+.68*arch),vec3(2.541,5.48,5.732),facade);
  }
  radiance+=electric*(.7+.3*ao);
  radiance+=arcadeLight(N,ao);
  if(abs(loc.y+1362.)<3.16&&loc.x>102.&&loc.x<115.&&p.y<4.){
    // The tall wall and overhanging tree shade the left bank of the
    // spring. The short wall on the right faces the open sky.
    if(k==60&&loc.y< -1362.)radiance+=vec3(.599,.571,.526)*cloudDay*mix(.44,1.,ao);
    vec3 taskLight=vec3(105.341-loc.x,3.558-p.y,loc.y+1364.061);
    float sqr=dot(taskLight,taskLight);
    float hood=smoothstep(0.,.68,taskLight.y)*(1.-smoothstep(6.,23.,sqr));
    float falloff=(.29+1.08*max(0.,dot(N,taskLight)*inversesqrt(.002+sqr)))/(1.+.328*sqr);
    radiance+=vec3(1.,.572,.272)*hood*falloff*(1.-cloudDay)*mix(.46,1.,ao);
    if(k==58){
      float pale=smoothstep(.672,.856,paint.b);
      float plaque=smoothstep(2.636,2.666,p.y);
      float wash=mix(.67,1.,ao)*mix(.469*pale,.158,plaque);
      radiance+=vec3(.529,.537,.583)*cloudDay*wash;
    }
  }
  if(historyMix<.5 && abs(loc.y-(-1647.680))<4.57 && loc.x>25.03 && loc.x<30.39 && p.y<4.23){
    vec3 led=vec3(.0);
    for(int i=0;i<4;i++){
      vec3 dir=vec3((i%2==0?26.691:29.024)-loc.x,3.319-p.y,loc.y+1647.68+(i<2?2.375:-1.878));
      float lensq=dot(dir,dir);
      dir*=inversesqrt(max(.008,lensq));
      float lightAmt=.177+1.84*max(dot(N,dir),.0)*max(.112,dir.y);
      led+=vec3(1.,.749,.491)*lightAmt/(1.+.759*lensq);
    }
    radiance+=led*mix(1.,ao,indirectWeight);
    if(k==57)radiance*=.117+.811*mix(1.,pow(ao,1.818),indirectWeight);
  }
  if(abs(loc.x-18.61)<6.49&&abs(loc.y+2102.76)<7.018&&p.y<4.871){
    vec2 q=vec2(loc.x-19.322,loc.y+2102.319);
    vec2 hall=vec2(q.x+q.y,q.x-q.y)*.707107;
    float portal=(1.-smoothstep(3.58,3.92,abs(hall.y)))*smoothstep(-6.773,-5.73,hall.x);
    float lane=abs(hall.y)-1.621,dy=4.764-p.y;
    vec3 key=vec3(.286,.213,.194)+max(N.y,.0)*vec3(.314,.267,.223);
    key+=vec3(1.,.827,.654)*.74/(1.+lane*lane+.321*dy*dy);
    radiance+=key*portal*mix(1.,ao,indirectWeight);
  }
  if(abs(loc.x-15.62)<3.663 && abs(loc.y+2773.1347)<4.776 && p.y<5.242){
    // Downlight from the yellow fins and two spots above the relief.
    vec3 here=vec3(loc.x-15.62,p.y,loc.y+2777.6347);
    vec3 leds=vec3(.196,.186,.174);
    for(int i=0;i<6;i++){
      vec3 dir=vec3((i%2==0?1.:-1.)*(i<=3?1.26:1.88),i<=3?4.214:4.624,0.);
      dir.xy-=here.xy;
      dir.z=here.z-(i<2?2.1:i<4?4.779:8.252);
      float sq=dot(dir,dir);
      dir*=inversesqrt(max(.001,sq));
      leds+=vec3(1.,.874,.629)*(.144+1.581*max(dot(N,dir),.0)*max(.072,dir.y))/(1.+.52*sq);
    }
    radiance+=leds*mix(1.,ao,indirectWeight);
  }
  vec3 c=toLinear(ink)*radiance+emission;
  vec3 r=reflect(-v,N);
  c+=shiny*(.016+pow(1.-abs(dot(N,v)),3.)*.24)*vec3(.41,.63,.79)*smoothstep(-.26,.42,r.y);
  if(k==21)c+=toLinear(ink)*vec3(.059,.076,.057)*cloudDay;
  if(k==6)c+=toLinear(ink)*gl.rgb*.23;
  #ifndef ACTORS
  if(snowCover>.5){
    // Keep the deposition fixed on the three-dimensional surfaces, even
    // across district boundaries and in the reflected pass. Use the mesh
    // normal before adding the small ripples from the scanned normal maps.
    vec2 uv=p.xz+vec2(.626,-.371)*p.y;
    vec2 mottled=texture(concrete,uv*.148).rg;
    float flakes=texture(concrete,uv*.816).b;
    float top=n.y*inversesqrt(max(dot(n,n),.0001))*(gl_FrontFacing?1.:-1.);
    float grain=.581*mottled.r+.265*flakes+.154*mottled.g;
    float sky=mix(.471*(light.x+light.y),baked.r,indirectWeight*.758);
    float dust=smoothstep(.39,.786,top+.45*(grain-.469))*smoothstep(.067,.478,sky);
    if(k==6||k==55){
      // Patches catch first on the lit tops of real leaf sprays. Deep
      // foliage, branch gaps and the dark undersides remain visible.
      float face=dot(ink,vec3(.187,.702,.111));
      float branch=smoothstep(.248,.706,mottled.r+.211*(mottled.g-.5));
      float exposed=smoothstep(.832,4.9,p.y+.62*(grain-.5));
      dust=smoothstep(.396,.768,face+.58*(grain-.5)+.113*branch+.059*exposed);
      float canopy=smoothstep(.39,.74,texture(concrete,p.xz*.119+p.y*.041).g);
      dust*=(.161+.817*branch)*(.64+.36*canopy);
      c*=vec3(.587,.864,.734);
    }else if(k==43||k==49||k==9||k==11){
      dust=max(dust,smoothstep(.37,.816,top+.22*(grain-.47))*smoothstep(.045,.29,sky));
      if(k==49)dust=max(dust,smoothstep(-.114,.48,top+.317*(grain-.5))*smoothstep(1.19,2.746,p.y));
      // The round pipe and service line below the stone cap hold only
      // intermittent slush. Keep the blue paint visible around the bend.
      if(k==11&&mat.y>.5&&p.y<.881)dust*=.018+.12*smoothstep(.51,.73,grain);
      if(k==43&&p.y<1.309)dust*=.074+.26*smoothstep(.421,.734,grain);
    }
    if(k==7||k==38||k==39||k==40||k==81||p.y<.077)dust=0.;
    vec3 snow=vec3(.861,.949,1.021)*(.37+.78*sky+.201*grain)*(.56+.44*ao);
    c=mix(c,snow,dust);
  }
  #endif
  result=vec4(haze(c,k==55||k==6&&mat.y>4.5&&mat.y<8.5?d*.456:d),1./gl_FragCoord.w);
  #endif
}`;

const ground=common+`
${showerField}
uniform sampler2D reflection,riverN;
${contactGLSL}
uniform mat4 mirrorVP;
uniform highp sampler3D volume;
uniform float nearRiver;
float noise3(vec3 p){return texture(volume,p/64.).r;}
// Rounded edges in metres, fading to the mean surface beyond pixel scale.
float groove(float t,float width){
  float blur=max(.0001,fwidth(t));
  return (1.-smoothstep(width-.54*blur,width+.54*blur,abs(fract(t+.5)-.5)))*min(1.,2.*width/blur);
}
void main(){
  vec3 v=cameraPosition-p;
  float d=length(v);v/=max(.0001,d);
  vec2 road=surveyCoord();
  vec4 gl=field(road);
  int k=int(mat.x+.01);
  vec4 contact=streetContact(p);
  gl.a*=contact.a;
  gl.rgb+=contact.rgb;
  bool water=k==2;
  vec2 q=p.xz;
  vec2 uv=q*.237;
  vec2 grain=texture(pavingN,q*.25).xy-.5;
  float wet=noise3(vec3(q*.93,3.2))+.42*noise3(vec3(q*3.73,2.));
  vec2 wave=grain*.33;
  vec3 ink=paint;
  float pools=.0;
  float film=1.,breaks=0.;
  float rough=.69;
  float axis=abs(loc.x-(loc.x>42.?84.:.0));
  float gutter=1.-smoothstep(.04,.64,abs(axis-6.21));
  float tire=1.-smoothstep(.12,.47,abs(abs(mod(axis,4.18)-2.09)-.83));
  float gravel=texture(concrete,q*1.21).g;
  float low=noise3(vec3(q*vec2(.71,.34),8.1));
  float spray=noise3(vec3(q*4.73,1.5));
  float bed=.49*low+.239*noise3(vec3(q*1.83,6.87))+.125*spray+.146*gravel;
  float seam=0.;
  if(water){
    vec2 a=q*vec2(.33,.68);
    wave=(texture(riverN,a*.47+vec2(time*.018,time*.052)).xy-.5)*.62;
    wave+=vec2(noise3(vec3(a*6.,time*.25)),noise3(vec3(a*16.,time*.3)))-.5;
  }else if(k==0||k==4){
    Finish surf=coat(q*.192,0.,true);
    Finish smoothTar=coat(q*.277,8.,false);
    float fresh=smoothstep(.239,.676,texture(concrete,q*vec2(.071,.037)).g*.62+low*.38);
    fresh*=.922-.67*gutter;
    vec3 tar=mix(surf.color,smoothTar.color*vec3(.763,.849,.924),fresh);
    vec3 pavingColor=tar*vec3(.901,.93,1.026)*(.87+.238*gravel);
    grain=mix(surf.relief,smoothTar.relief*.964,fresh)*.54;
    rough=mix(surf.rough,smoothTar.rough,fresh);
    float road=1.-smoothstep(6.33,6.51,axis);
    float wear=tire*road;
    if(k==4){
      float chips=gravel*.64+.24*spray+.12*noise3(vec3(q*22.1,4.));
      float coverage=smoothstep(.287,.485,chips-.052*wear);
      ink=mix(pavingColor,ink*(.682+.78*tar),coverage);
    }else if(historyMix<.5)ink=pavingColor;
    else ink*=.44+tar*1.36;
    ink*=(.96+grain.x*.32)*(1.-.134*wear-.23*gutter);
    bed+=gutter*.164-.053*wear-.054*(1.-smoothstep(.2,1.46,axis));
    pools=smoothstep(.545,.61,bed);
    film=smoothstep(.22,.59,bed);
    breaks=.64;
  }else if(k==1){
    Finish cobbles=coat(q*.198,5.,false);
    float turn=.5-.5*cos(.753*q.x+.486*q.y);
    ink*=cobbles.color*vec3(2.38,2.71,3.11)*(.92+.14*turn);
    grain=cobbles.relief*.69;
    rough=cobbles.rough;
    film=smoothstep(.28,.65,bed);
    pools=smoothstep(.57,.653,bed);
    breaks=.73;
  }else{
    vec2 tile=k==7?vec2((loc.x+8.5)/1.042,loc.y/.54):vec2(axis*2.,loc.y*1.33333);
    tile.y+=mod(floor(tile.x),2.)*.5;
    float stones=noise3(vec3(floor(tile)+.5,10.5));
    seam=max(groove(tile.x,.009),groove(tile.y,.007));
    if(k==8){
      vec2 uv=q*.238;
      Finish f=coat(uv,1.,true);
      ink*=.649+f.color*vec3(.693,.744,.856);
      grain=f.relief*.47;
      rough=f.rough;
      seam=groove((loc.x+11.)/4.713,.0012);
      float side=smoothstep(3.55,5.66,abs(loc.y+2836.));
      ink*=(.938-.201*side+.059*spray)*(1.-.508*seam);
      breaks=.594;
      pools=smoothstep(.599,.69,bed+.054*side);
      film=smoothstep(.237,.77,bed);
    }else{
      if(k==7){
        tile=vec2((loc.x+8.5)/1.142,loc.y/.549);
        tile.x+=mod(floor(tile.y),2.)*.5;
        stones=noise3(vec3(floor(tile)+.5,4.5));
        seam=max(groove(tile.x,.006),groove(tile.y,.011));
        ink*=.84+.27*stones;
        if(abs(loc.y+1362.)<3.221&&loc.x>94.7){
          vec2 delta=abs(loc-vec2(107.73,-1362.));
          float fringe=max(delta.x,delta.y)-1.68;
          float water=1.-smoothstep(.17,1.58,fringe+.624*spray+.46*gravel-.532);
          float gutterFilm=smoothstep(1.645,2.744,delta.y+.375*low);
          float damp=max(water,gutterFilm)*smoothstep(99.,104.,loc.x);
          float patina=texture(concrete,q*vec2(.776,.681)).g;
          float spots=smoothstep(.565,.704,patina-.084*seam);
          ink*=mix(vec3(1.),vec3(.313,.304,.312)*(.604+.671*patina+.633*spots),damp);
          bed+=damp*(.084+.104*gravel);
        }
        if(abs(loc.y+173.)<15.){
          // Repaired areas around each of the three thresholds, stepped
          // bed joints and a visibly damp drip line at the two portals.
          vec2 uv=loc-vec2(-8.5,-173.);
          float t=abs(uv.y)-4.412;
          float inside=1.-smoothstep(-.268,.34,t+.165*gravel);
          float lip=1.-smoothstep(.143,.812,abs(t)+.26*spray);
          float foot=1.-smoothstep(1.96,4.91,t+.72*gravel);
          vec3 salt=texture(scanBase,vec3(q*.427,10.)).rgb;
          vec3 pitch=texture(scanBase,vec3(q*.164,0.)).rgb;
          float worn=smoothstep(.36,.74,salt.g+.21*pitch.r+.159*gravel-.28);
          ink*=mix(vec3(1.),vec3(.639,.67,.674)+worn*vec3(.305,.27,.228),
                   foot*(.836+.132*spray));
          ink*=1.-lip*(.57-.36*salt.g);
          ink*=mix(vec3(1.),vec3(.913,.849,.774),inside);
          bed+=foot*(.082+.174*lip);
        }
      }
      if(k==5)seam=groove(loc.y/.885,.008);
      if(k==6){
        float ridge=groove((axis-9.41)*13.52,.187);
        seam=groove(loc.y/.3,.018);
        ink*=.78+.38*ridge;
      }
      Finish slab=coat(q*.362,1.,true);
      ink*=mix(vec3(.924),slab.color*vec3(1.91,2.08,2.51),.61)*(.87+.218*stones)*(.88+.22*gravel)*(1.-.52*seam);
      grain=slab.relief*.39;
      rough=slab.rough;
      bed+=.064*(stones-.5)+.083*gutter;
      float dry=smoothstep(9.78,11.35,axis)*(1.-smoothstep(11.35,12.1,axis));
      film=(1.-.78*dry)*smoothstep(.24,.62,bed);
      pools=(1.-dry)*smoothstep(.559,.639,bed);
      breaks=.54+.7*seam;
    }
  }
  float drops=rainAmount;
  if(drops>0.&&d<21.){
    float height=roofAt(p.xz);
    drops*=mix(1.-smoothstep(.084,.54,height-p.y),1.,smoothstep(16.5,20.8,d));
  }
  if(!water){
    pools*=(1.-.953*cloudDay)*(1.-.756*(rainAmount-drops));film*=(1.-.773*cloudDay)*(1.-.336*(rainAmount-drops));
    film*=1.18-.284*rough;
    ink*=1.08-.274*film;
    wave=grain*breaks*(1.-.938*pools);
    wave+=vec2(spray-.5,gravel-.52)*(.079-.071*pools);
  }
  // Ripples grow at different phases on the river and on patches of asphalt.
  vec2 cell=floor(q*.98),dr=fract(q*.98)-.5;
  float phase=fract(time*1.45+noise3(vec3(cell,18.))*85.);
  float radius=length(dr)-phase*.45;
  wave+=.12*drops*normalize(dr+.0001)*cos(168.*radius)*exp(-380.*radius*radius)*(1.-phase)*(1.-smoothstep(3.,19.,d))*(water?1.:pools);
  vec4 clip=mirrorVP*vec4(p,1.);
  vec2 screen=clip.xy/clip.w*.5+.5;
  wave*=water?vec2(.013,.037):vec2(.096,.27)*(.34+.74*(1.-pools));
  wave*=mix(1.,.28,smoothstep(3.,61.,d));
  vec3 r=texture(reflection,clamp(screen+wave,.002,.998)).rgb;
  r+=texture(reflection,clamp(screen+wave*.51,.002,.998)).rgb;
  r+=texture(reflection,clamp(screen+wave*1.22,.002,.998)).rgb;
  r/=3.;
  float grazing=pow(clamp(1.-v.y,0.,1.),3.);
  vec3 c;
  if(water){
    float depth=mat.y>.5?min(loc.x-st.x,st.y-loc.x):11.5-abs(loc.x-42.);
    float shore=smoothstep(-.05,2.5,depth);
    vec3 jade=vec3(.021,.071,.059)+cloudDay*vec3(.047,.116,.076);
    float drift=texture(riverN,vec2(q.x*.027,q.y*.033+time*.011)).r;
    c=jade*(.652+.33*wet+.286*drift)*(1.-.489*blueHour);
    c=mix(c,r,nearRiver*(.29+.61*grazing)*(1.-smoothstep(86.,203.,d)));
    c*=.56+.44*shore;
    if(snowCover>.5){
      vec3 dark=vec3(.021,.065,.061)*(.739+.514*drift);
      c=mix(dark,r,.142+.797*grazing)*(.612+.388*shore);
    }
    if(historyMix>.5){
      // Mineral sediment in the high water diffuses reflections away
      // from the revetment. Retain a narrow dark band below the bridge.
      float exposed=smoothstep(.48,7.21,min(abs(loc.x-42.-11.5),abs(loc.x-42.+11.5)));
      float opening=smoothstep(6.75,11.32,abs(loc.y-(-1690.)));
      float bank=opening*(.13+.87*exposed);
      vec3 muddy=vec3(.349,.337,.291)*(.87+.26*grain.y+.27*spray);
      c=mix(c,muddy*(.68+1.639*bank),.522+.289*bank);
    }
  }else{
    vec2 sky=clouds(vec3(0.,1.,0.));
    float edge=mix(1.,.63,smoothstep(8.4,11.,abs(loc.x-(loc.x>42.?84.:0.))));
    vec3 illum=vec3(.246,.282,.344)*edge*(.45+.38*sky.x+.24*sky.y)+gl.rgb*.84+flashlight(vec3(.0,1.,.0),v,d);
    illum+=cloudDay*(vec3(1.51,1.56,1.61)*(.24+.61*sky.x+.24*sky.y)-gl.rgb*.73);
    float influence;
    vec3 electric;
    vec4 baked=lightmap(road,vec3(0.,1.,0.),true,influence,electric);
    float ao=clamp(baked.a*1.07,.141,1.);
    vec3 ambient=vec3(.26,.298,.371)*(.125+.886*baked.r);
    vec3 key=vec3(.269,.236,.192)*baked.g*(.55+.45*sky.x);
    vec3 indirect=vec3(.345,.29,.235)*baked.b;
    vec3 solar=mix(vec3(1.),vec3(.269,.363,.542),blueHour);
    illum=mix(illum,illum*solar+gl.rgb*.74,blueHour);
    vec3 irradiance=(ambient+key+indirect)*mix(1.,4.14,cloudDay)*solar+gl.rgb*(.71-.47*cloudDay+.196*blueHour);
    illum=mix(illum,irradiance*ao+flashlight(vec3(0.,1.,0.),v,d),influence);
    illum+=electric*(.74+.26*ao);
    illum+=arcadeLight(vec3(0.,1.,0.),ao);
    vec3 N=normalize(vec3(grain.x,1.,grain.y));
    vec3 sun=vec3(.478,.823,.3);
    float lightDir=max(0.,dot(N,sun));
    illum*=.61+.475*lightDir;
    c=toLinear(ink)*illum*gl.a;
    float gloss=1.-rough*.81;
    float shine=pow(max(0.,dot(N,normalize(sun+v))),mix(12.,102.,gloss));
    c+=.11*gloss*shine*sky.x*(.35+cloudDay)*mix(1.,ao,influence);
    c+=gl.rgb*.009;
    float mirrorWeight=(.024+.584*grazing)*(.086+.248*film+.666*pools)*(1.-.8*seam);
    mirrorWeight*=(1.-.49*gutter)*(1.-.657*cloudDay)*mix(1.,ao,influence);
    c=mix(c,r,mirrorWeight*(1.-nearRiver)*gl.a);
    c+=.012*gl.rgb*pools;
    if(snowCover>.5){
      // Thin slush on pedestrian edges. Keep the carriageway and the
      // covered passage clear underneath the bridge and awnings.
      float side=smoothstep(.42,.822,ambient.r+grain.y*.116+.32*sky.x);
      float depth=smoothstep(.305,.678,texture(pavingN,q*.119).g+grain.x*.402);
      float cover=(k==0||k==4)?.121:(k==1||k==3)?.688:.404;
      c=mix(c,vec3(.699,.792,.87)*(.58+.38*ao),side*depth*cover);
    }
  }
  result=vec4(haze(c,d),1./gl_FragCoord.w);
}`;
// The corridor continues well beyond the streamed streets. Keep some
// contrast at the join, letting the last row disappear into valley air.
const horizon=common+`
uniform highp sampler2DArray facades;
void main(){
  if(mirror>.5&&p.y<plane-.021)discard;
  vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
  float d=length(cameraPosition-p);
  int k=int(mat.x+.01);
  vec3 ink=paint;
  bool forest=k==55||k==6;
  if(k==1||k==2){
    ink*=texture(facades,vec3(st,float(k-1))).rgb*1.21;
  }else if(k==55){
    vec2 uv=1.-abs(mod(st,2.)-1.);
    ink*=texture(facades,vec3(uv,10.)).rgb*vec3(1.38,1.211,1.389);
  }else if(k==6){
    vec4 c=texture(facades,vec3(st,8.));
    if(c.a<.37)discard;
    ink*=c.rgb;
    N=vec3(0.,.794,.607);
  }
  float shade=.772+.19*N.y+.32*max(0.,dot(N,vec3(.58,.865,.36)));
  vec3 c=toLinear(ink)*shade*(.457+.553*smoothstep(.45,18.,p.y));
  c*=mix(vec3(.214,.273,.368),vec3(.97,.998,1.04),cloudDay);
  c*=mix(vec3(1.),vec3(.271,.327,.442),blueHour);
  // The ridge pass behind this geometry already includes a blue veil.
  // Retain forest contrast at grazing angles and windows on the last roof.
  vec3 distant=haze(c,forest?d*.389:d);
  if(snowCover>.5&&forest)distant=mix(distant,vec3(.453,.533,.578),.41);
  float keep=forest?0.:.41*smoothstep(155.,391.,d);
  vec3 base=vec3(.084,.134,.146)*(.275+.775*cloudDay);
  result=vec4(mix(distant,c*.757+base,keep),1./gl_FragCoord.w);
}`;
export function shaders(maps,g,reflection,signs,programs=streetPrograms()){
  const u=value=>({value});
  const uni={...g,gardenDrive:u(new T.Vector2()),liftY:u(new T.Vector2()),offset:u(0),signs:u(signs),lamps:u(streetLight()),reflection:u(reflection),mirrorVP:u(new T.Matrix4()),
    flags:u(maps.flags),skyLight:u(maps.skyLight),roadLight:u(maps.roadLight),
    lampLight:u(maps.skyLight),lampReady:u(new Float32Array(regionCount)),
    scanBase:u(maps.scanBase),scanNormal:u(maps.scanNormal),
    lightRect:u(Array.from({length:regionCount},()=>new T.Vector4())),
    lightSlice:u(Array.from({length:regionCount},()=>new T.Vector4())),
    teaLight:u(maps.teaLight),teaOrigin:u(new T.Vector2(tea.a,tea.s)),
    nearRiver:u(0),plane:u(.78),historyMix:u(0)};
  for(const id of ['facades','leaves','pavingN','wood','concrete','riverN','ridge'])uni[id]=u(maps[id]);
  Object.assign(programs.uni,uni);
  return programs;
}
export function streetPrograms(){
  const uni={};
  const mat=(f,vert=vertex)=>new T.ShaderMaterial({vertexShader:vert,fragmentShader:f,glslVersion:T.GLSL3,
    uniforms:uni,side:T.DoubleSide});
  const moving='uniform float offset;\n#define MOBILE_PROP\n'+rig+vertex;
  const panes=mat('#define TRANSIT_GLASS\n'+solid,moving);
  const windows=mat('#define SHOP_WINDOW\n'+solid);
  // Preserve view depth in the HDR buffer's alpha channel for the lens.
  for(const pane of [panes,windows])Object.assign(pane,{transparent:true,depthWrite:false,forceSinglePass:true,
    blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor});
  const building=[
    mat('#define FRONTAGE\n'+solid,'#define PENNANTS\n'+vertex),
    mat('#define INTERIOR\n'+solid),
    mat('#define STREET\n'+solid)
  ];
  return {uni,solid:building,wet:mat(ground),horizon:mat(horizon),prop:mat('#define ACTORS\n'+solid,moving),panes,windows};
}
