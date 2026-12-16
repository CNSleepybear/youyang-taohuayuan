import {contactGLSL} from '../town/contact.js';
// All radiance upstream of the camera pass is linear.
export const vertex = `
in vec3 tint;
out vec2 st;
out vec3 world,N,albedo;
uniform float time;
void main() {
  vec3 p=position;
  #ifdef LEAF
    p.x+=.035*sin(p.z*1.4+time*1.23)*sin(p.y*.77+time*.47);
    p.z+=.022*cos(p.x*.96+time*1.1);
  #endif
  st=uv;
  N=normal;
  world=p;
  albedo=tint;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;

export const shadows=`
uniform highp sampler2DShadow southShadow,northShadow,sunShadow;
uniform mat4 southVP,northVP,sunVP;
uniform vec3 southDir,northDir,sunDir;
// Portal lights represent skylight through an opening. Limit the footprint
// to the opening, with the same falloff for fog and illuminated surfaces.
// Sunlight instead continues beyond the close shadow map.
float shadowWeight(vec3 q,float outside){
  vec2 edge=abs(q.xy-.5);
  float side=outside>.5?smoothstep(.003,.085,.5-max(edge.x,edge.y)):
                        1.-smoothstep(.195,.495,length(edge));
  return side*smoothstep(0.,.032,min(q.z,1.-q.z));
}
float visibility(highp sampler2DShadow tex,mat4 vp,vec3 p,float outside){
  vec3 q=(vp*vec4(p,1.)).xyz*.5+.5;
  if(max(abs(q.x-.5),abs(q.y-.5))>.499 || q.z<0.||q.z>1.)return outside;
  return mix(outside,texture(tex,q),shadowWeight(q,outside));
}
float pcf(highp sampler2DShadow tex,mat4 vp,vec3 p,float radius,float outside){
  vec3 q=(vp*vec4(p,1.)).xyz*.5+.5;
  if(max(abs(q.x-.5),abs(q.y-.5))>.497 || q.z<0.||q.z>1.)return outside;
  vec2 px=radius/vec2(textureSize(tex,0));
  float light=.25*(texture(tex,q+vec3(px*vec2(.93,.32),0.))+texture(tex,q+vec3(px*vec2(-.32,.93),0.))+
     texture(tex,q-vec3(px*vec2(.93,.32),0.))+texture(tex,q-vec3(px*vec2(-.32,.93),0.)));
  return mix(outside,light,shadowWeight(q,outside));
}
`;
export const common=`
uniform highp sampler3D volume,bounce;
vec2 probe(vec3 p){
  vec3 pos=(vec3(p.xy,-p.z)+vec3(24.,1.,43.))/vec3(48.,22.,256.);
  vec3 w=1.-smoothstep(vec3(.428),vec3(.5),abs(pos-.5));
  return mix(vec2(.84,.15),texture(bounce,pos).rg,w.x*w.y*w.z);
}
uniform float time;
float sat(float v){return clamp(v,0.,1.);}
float sq(float a){return a*a;}
float lum(vec3 v){return dot(v,vec3(.2126,.7152,.0722));}
float turb(vec3 p){return texture(volume,p/32.).r;}
float daylight(float s){return 1.-smoothstep(-9.,17.,s)+smoothstep(161.,194.,s);}
`;
export const surface=common+shadows+`
in vec2 st;
in vec3 world,N,albedo;
uniform sampler2D diffuse,bump,extra,extraN,moss,mossN,letters,seal;
uniform float mirror,indirect,torch,cloudDay,blueHour;
uniform vec3 look;
#ifdef SQUARE
${contactGLSL}
uniform mat4 mirrorVP;
uniform sampler2D reflection;
uniform float wetPlane;
#endif
out vec4 result;
vec3 perturb(vec3 n, vec3 p, vec2 uv,vec3 b,float strength){
  vec3 dx=dFdx(p),dy=dFdy(p);
  vec2 ux=dFdx(uv),uy=dFdy(uv);
  vec3 a=cross(dy,n),c=cross(n,dx);
  vec3 u=a*ux.x+c*uy.x,v=a*ux.y+c*uy.y;
  float inv=inversesqrt(max(1.e-12,max(dot(u,u),dot(v,v))));
  return normalize(n+(u*b.x+v*b.y)*strength*inv*sign(dot(dx,a)));
}
vec4 tri(sampler2D tex,vec3 pos,vec3 weights){
  return texture(tex,pos.zy)*weights.x+texture(tex,pos.xz)*weights.y+texture(tex,pos.xy)*weights.z;
}
vec4 triN(sampler2D tex,vec3 pos,vec3 wt,vec3 n){
  vec4 a=texture(tex,pos.zy),b=texture(tex,pos.xz),c=texture(tex,pos.xy);
  vec3 d=(a.zyx-vec3(a.b,.5,.5))*wt.x+(b.xzy-vec3(.5,b.b,.5))*wt.y+(c.xyz-vec3(.5,.5,c.b))*wt.z;
  return vec4(d-n*dot(d,n),dot(vec3(a.a,b.a,c.a),wt));
}
vec3 lantern(vec3 p,vec3 n,vec3 v,vec3 offset,float power){
  vec3 delta=offset-p;
  float d2=dot(delta,delta);
  vec3 l=normalize(delta);
  float a=sat(dot(l,n));
  float spec=pow(sat(dot(n,normalize(l+v))),26.);
  return vec3(1.,.444,.122)*power/(1.+d2)*(a*.85+spec*.8+.125);
}
void main(){
  if(mirror>.5 && world.y<(mirror>1.5?.895:-.008))discard;
  vec3 p=world;
  float s=-p.z,dist=length(cameraPosition-p),exterior=daylight(s);
  vec3 eye=(cameraPosition-p)/max(.0001,dist),ng=normalize(N);
  if(dot(eye,ng)<0.) ng=-ng;
  vec3 n=ng,color=albedo;
  float wet=.35,occl=1.,spec=.8;
  #ifdef ROCK
  {
    vec3 wt=pow(abs(ng),vec3(4.));
    wt/=dot(wt,vec3(1.));
    float waterline=1.-smoothstep(.05,1.22,p.y);
    float grime=turb(p*vec3(.42,.18,.43));
    float bands=turb(vec3(p.x*.32,p.y*.63+p.z*.19,p.z*.21));
    vec3 uv=p;
    uv.y+=.11*p.x+.077*p.z+.28*bands;
    uv.z+=.19*p.y;
    #ifdef CLIFF
      vec3 large=uv/10.7;
      vec3 small=uv/3.36;
      vec3 stone=tri(diffuse,large,wt).rgb;
      vec3 layers=tri(extra,uv/16.3,wt).rgb;
      vec4 d=triN(bump,large,wt,ng);
      vec4 e=triN(extraN,uv/16.3,wt,ng);
      float bed=smoothstep(.28,.75,bands);
      vec3 base=mix(stone,layers,bed);
      float mask=smoothstep(.49,.82,grime+.14*ng.y+.19*exterior);
      float minerals=turb(p*vec3(1.5,.15,1.5));
      vec3 patina=tri(moss,small,wt).rgb;
      vec4 detail=triN(mossN,small,wt,ng);
      n=normalize(ng+mix(d.xyz,e.xyz,bed)*3.04+detail.xyz*1.31);
      occl=mix(d.a,e.a,bed)*mix(1.,detail.a,.53);
      vec3 stoneColor=mix(vec3(lum(base)),base,.39)*vec3(.697,.696,.678);
      stoneColor*=mix(.63,1.24,minerals)*(.69+.66*grime);
      stoneColor*=mix(vec3(.96,.91,.85),vec3(1.07,1.12,1.17),smoothstep(.28,.73,minerals));
      vec3 rock=mix(stoneColor*mix(.63,1.27,lum(patina)*1.31),patina*vec3(.63,.72,.54),mask*.84);
      color*=pow(max(vec3(.01),rock),vec3(2.16));
      occl*=mix(.73,1.,grime);
      wet=.18+.58*smoothstep(.38,.69,minerals)+.21*mask;
      // The inscription follows the rock, projected from the opposite shore.
      vec2 face=vec2(-2.76,2.55)+(p.xy-vec2(-2.76,2.55))*38./max(13.,41.2-p.z);
      vec2 ink=(face-vec2(15.75,22.75))/vec2(7.7,2.87)+.5;
      if(s<5.&&s>-13.&&min(ink.x,ink.y)>0.&&max(ink.x,ink.y)<1.){
        vec4 txt=texture(letters,ink);
        color=mix(color,txt.rgb*txt.rgb*mix(occl,1.,.45),txt.a*.93);
      }
    #else
      vec3 uv1=uv*.67;
      vec3 a=tri(diffuse,uv1,wt).rgb;
      vec4 d=triN(bump,uv1,wt,ng),e=triN(extraN,uv*.34,wt,ng);
      n=normalize(ng+d.xyz*1.41+e.xyz*1.34);
      vec3 soaked=tri(extra,uv*.34,wt).rgb;
      vec3 rock=mix(a,soaked,smoothstep(.31,.7,grime+.13*ng.y-.15*waterline));
      color*=pow(rock,vec3(2.15))*(.74+.4*grime)*vec3(.98,1.,1.04);
      occl=d.a*e.a;
      wet=.27+waterline*.5+.22*grime;
    #endif
    color*=1.-waterline*.46;
  }
  #else
    vec4 tex=texture(diffuse,st);
    #ifdef LEAF
      if(tex.a<.29) discard;
      color*=pow(tex.rgb,vec3(2.18))*vec3(.32,.398,.43);
      if(albedo.r>2.7*albedo.g && p.z>50.){
        float petals=smoothstep(.27,.63,tex.g+.3*(turb(p*8.)-.5));
        color=mix(vec3(.028,.061,.025),vec3(1.,.29,.36)*(.6+tex.g),petals);
      }
      n=normalize(vec3(ng.x*.53,.66+ng.y*.52,ng.z*.55));
      wet=.15; spec=.14;
    #else
      vec4 nm=texture(bump,st);
      n=perturb(ng,p,st,nm.rgb*2.-1.,1.05);
      color*=pow(tex.rgb,vec3(2.21));
      #ifdef TILES
        color=vec3(lum(color))*vec3(.39,.415,.44);
      #endif
      #ifdef PLANK
        color*=1.37-.33*turb(p*.96);
        wet=.18+.41*turb(p*2.19);
      #endif
      #ifdef PAVING
        wet=.45+.25*turb(p*1.4); spec=.61;
        color*=.595+.19*turb(p*.87);
        occl*=smoothstep(.06,.49,lum(tex.rgb))*.39+.61;
      #endif
      #ifdef STRAW
        spec=.061;
      #endif
      #ifdef SIGN
        color=tex.rgb*tex.rgb;
      #endif
    #endif
  #endif
  vec2 local=probe(p+ng*.34);
  vec2 farLight=probe(p+ng*.83);
  float room=mix(local.x,farLight.x,.35);
  float aperture=.5*(local.y+farLight.y);
  float contact=mix(.26,1.09,smoothstep(.26,.88,room));
  float edge=min(1.,max(0.,p.y*.86+.18));
  float sky=sat(n.y*.54+.57);
  float exitFalloff=1./(1.+sq(max(0.,180.-s)/25.));
  float entryFalloff=1./(1.+sq(max(0.,s)/28.));
  vec3 pp=p+ng*.046;
  float sun=pcf(sunShadow,sunVP,p+ng*.073+sunDir*.035,1.23,1.)*smoothstep(.01,.46,exterior);
  float e=pcf(southShadow,southVP,pp+southDir*.044,1.21,0.)*exitFalloff*(1.-smoothstep(182.,201.,s));
  float a=pcf(northShadow,northVP,pp+northDir*.044,1.21,0.)*entryFalloff*smoothstep(-22.,-1.,s);
  vec3 diffuseLight=vec3(.066,.062,.056)*(.39+.79*sky);
  vec3 indirectLight=vec3(.48,.56,.64)*exitFalloff*(.28+.72*sat(dot(n,southDir)))
                    +vec3(.47,.52,.58)*entryFalloff*(.38+.62*sat(dot(n,northDir)));
  indirectLight+=vec3(.012,.022,.024)*(1.-sky)+vec3(.028,.028,.024)*sky;
  indirectLight+=exterior*vec3(.285,.384,.425)*(.38+.69*sky);
  indirectLight+=vec3(.61,.83,.94)*aperture*(1.-exterior);
  diffuseLight+=indirect*indirectLight;
  vec3 portal=normalize(vec3(4.8-p.x,10.5-p.y,-182.-p.z));
  float trans=exitFalloff*(1.-smoothstep(178.,190.,s));
  float openLight=pow(sat(dot(n,portal)),1.38);
  diffuseLight+=vec3(1.61,1.82,2.05)*openLight*trans*(.32+.68*sky);
  diffuseLight+=vec3(.58,.56,.45)*entryFalloff*sat(dot(n,normalize(vec3(-p.x,12.-p.y,-p.z))))*(.29+.71*sky);
  #ifdef ROCK
    // Side light skims the limestone shelves beyond the last bend.
    float lightPool=smoothstep(139.,161.,s)*(1.-smoothstep(169.,185.,s))*smoothstep(4.,10.,p.x);
    float grazing=sat(dot(n,normalize(vec3(-.73,.44,-.72))));
    diffuseLight+=vec3(2.43,2.94,3.28)*pow(grazing,1.6)*lightPool*(.15+.91*turb(p*.71));
  #endif
  diffuseLight*=contact;
  float unshadowed=.055;
  #ifdef LEAF
    unshadowed=.158;
    diffuseLight*=.93;
  #endif
  vec3 sunRGB=vec3(2.43,2.17,1.67)*sun;
  vec3 backRGB=vec3(2.74,3.28,3.48)*e;
  vec3 frontRGB=vec3(1.56,1.34,1.03)*a;
  diffuseLight+=sunRGB*(sat(dot(n,sunDir))+unshadowed)+backRGB*(sat(dot(n,southDir))+unshadowed)+frontRGB*(sat(dot(n,northDir))+unshadowed);
  #ifdef LEAF
    diffuseLight*=.42+.53*smoothstep(.8,9.,p.y)+.19*turb(p*.84);
    diffuseLight+=vec3(.68,.79,.29)*sun*pow(sat(dot(-eye,sunDir)),3.);
  #endif
  vec3 rim=normalize(vec3(.18,.41,s>90.?-1.:1.));
  float power=mix(11.,93.,wet), fres=.027+.145*pow(1.-sat(dot(n,eye)),4.);
  float glint=pow(sat(dot(n,normalize(eye+rim))),power);
  vec3 luster=glint*(exitFalloff+entryFalloff)*vec3(.61,.74,.8);
  luster+=vec3(1.7,1.95,2.1)*trans*pow(sat(dot(n,normalize(eye+portal))),power);
  luster+=sunRGB*pow(sat(dot(n,normalize(eye+sunDir))),power);
  luster+=backRGB*pow(sat(dot(n,normalize(eye+southDir))),power);
  luster+=frontRGB*pow(sat(dot(n,normalize(eye+northDir))),power);
  vec3 fire=lantern(p,n,eye,vec3(-11.9,5.35,-111.5),17.)+
            lantern(p,n,eye,vec3(7.,3.4,-46.5),12.)+
            lantern(p,n,eye,vec3(-5.8,8.,-84.),10.)+
            lantern(p,n,eye,vec3(-5.57,2.25,-157.4),2.1);
  if(torch>.0) fire+=vec3(1.,.87,.7)*torch*sat(dot(eye,n))*smoothstep(.72,.992,dot(-eye,look))*58./(dist*dist+3.);
  vec3 c=color*(diffuseLight+fire*(.49+.51*contact))+luster*wet*spec*fres*(.37+power*.035);
  float twilight=smoothstep(46.,98.,p.z);
  // Both sets of paving are visible through the gate. Carry the town's
  // weather over the square, fading it out on the approach to the cave.
  float outside=smoothstep(71.,102.,p.z);
  float squareDay=outside*cloudDay,squareBlue=outside*blueHour;
  vec3 twilightTint=mix(vec3(.32,.39,.49),vec3(.294,.367,.512),squareBlue);
  c*=mix(vec3(1.),mix(twilightTint,vec3(.984,1.,1.023),squareDay),twilight);
  if(p.z>89.&&p.z<99.){
    vec3 nearby=vec3(-10.+sign(p.x+10.)*2.94,5.34,94.31);
    c+=color*lantern(p,n,eye,nearby,4.8);
  }
  #ifdef SQUARE
    vec2 q=p.xz+vec2(10.,-94.);
    c=mix(c,vec3(lum(c))*vec3(1.05,1.,.93),.63*squareDay);
    float radius=length(q+vec2(0.,-23.));
    float band=abs(abs(q.x)-3.76);
    float trim=min(abs(radius-8.),abs(radius-8.7));
    c*=1.-.68*(1.-smoothstep(.13,.16,min(trim,band)));
    float pattern=abs(fract(atan(q.y-23.,q.x)*16.553)-.5);
    c*=1.-.42*step(abs(radius-8.35),.33)*step(pattern,abs(radius-8.35));
    vec3 lamp=vec3(sign(q.x)*10.71-10.,4.98,102.+9.5*clamp(floor((p.z-102.)/9.5+.5),0.,4.));
    c+=color*lantern(p,n,eye,lamp,12.)*(1.-.83*squareDay);
    if(wetPlane>.5){
      vec4 reflected=mirrorVP*vec4(p,1.);
      float moisture=turb(p*.81)+.46*turb(p*3.32)+.13*turb(p*16.);
      float puddle=smoothstep(.61,.87,moisture)*(1.-.954*squareDay-.374*squareBlue);
      vec2 coords=reflected.xy/reflected.w*.5+.5;
      vec2 ripples=(n.xz*.013+.003*(turb(p*7.)-.5))*(1.5-puddle);
      vec3 glass=texture(reflection,clamp(coords+ripples,.001,.999)).rgb;
      float sheen=(.12+.88*pow(1.-sat(eye.y),3.))*(.1+.57*puddle);
      c=mix(c*(1.-.43*puddle),glass,sheen*(1.-.652*squareDay));
    }
    c*=streetContact(p).a;
  #endif
  #ifdef LIT
    c=albedo*(.43+.77*tex.r)*(.85+.15*turb(p*5.))*(1.-.56*squareDay);
  #endif
  #ifdef EMBLEM
    c=tex.rgb*tex.rgb*vec3(1.26,1.04,.76);
  #endif
  c*=mix(.47,1.,edge)*pow(occl,1.73)*mix(.78,1.,contact);
  #ifdef PLANK
    // Silvering and cool, grazing light along the open side of the gallery.
    float grey=smoothstep(124.,132.,s)*(1.-smoothstep(170.,179.,s));
    float glancing=.34+.66*max(n.x,0.);
    c=mix(c,mix(vec3(lum(c)),c,.56)*vec3(.91,.95,1.02),.72);
    c+=grey*.011*color;
      c+=grey*glancing*color*vec3(.144,.214,.279)*smoothstep(-5.,-.4,p.x);
  #endif
  if(mirror>.5){
    c=mix(c,vec3(.122,.18,.23),1.-exp(-dist*.0053));
  }
  result=vec4(c,gl_FragCoord.w>0.?1./gl_FragCoord.w:500.);
}`;
