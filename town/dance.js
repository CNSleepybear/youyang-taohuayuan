// A short, original morning square-dance phrase. The lifted hand follows
// the advancing foot on the SAME side. Advance R/L, return R/L, repeat
// with a paired swing. Timing is shared with the planted-foot contact pass.
import {smooth} from '../dayou/mesh.js';

export const beat=1.6;
export const rehearsal=[
  // Across, depth from wall, facing, wardrobe, scale, timing offset (beats).
  [16.136,11.997,3.056,11,.986,1.054],
  [13.736,16.66,.335,4,.961,.024],
  [16.663,16.41,-.065,2,.947,-.047],
  [19.572,16.834,-.159,7,.968,.054],
  [21.657,16.487,-.253,10,1.011,.126],
  [14.868,19.665,.268,0,1.012,-.058],
  [17.718,19.917,.051,5,1.026,-.085],
  [20.597,19.648,-.171,12,.978,.003],
  [13.482,22.576,.247,17,.995,.132],
  [16.115,22.189,.195,16,.973,.077],
  [18.851,22.617,-.06,1,1.058,-.054],
  [21.597,22.112,-.234,11,.931,-.111]
];
export function danceFoot(t,side){
  const b=(t+(side<0?3:0)+8)%4;
  const stride=smooth(0,1,smooth(.083,.856,b)-smooth(2.083,2.856,b));
  const air=Math.sin(Math.PI*stride);
  return {x:side*(.134+.078*stride),z:.044+.232*stride,weight:1-.934*air};
}

export const phrase=`
float advance(float t){
  t=mod(t,4.);
  return smoothstep(0.,1.,smoothstep(.083,.856,t)-smoothstep(2.083,2.856,t));
}
void squareDance(inout vec3 p,inout vec3 n,float side,float joint){
  float t=time*${beat}+instanceMatrix[2].w;
  float angle=t*3.14159265;
  float r=advance(t),l=advance(t-1.);
  float beatSide=-cos(angle);
  float doubleSwing=smoothstep(2.87,4.17,mod(t,8.))*(1.-smoothstep(6.7,8.,mod(t,8.)));
  float plant=cos(2.*angle+.41);
  float twist=sin(angle-.839);
  float forward=.112*(r+l);
  float shift=.067*beatSide+.053*(r-l);
  float drop=-.093-.029*plant-.0088*sin(4.*angle);
  if(joint==2.||joint==3.||joint==6.){
    float stepTo=side>0.?r:l;
    float air=sin(stepTo*3.14159265);
    vec2 ankle=vec2(.095+.089*air,-.232*stepTo);
    vec2 hip=vec2(.847+drop,-forward);
    vec2 d=hip-ankle;
    float xToe=side*(.043+.078*stepTo);
    float span=clamp(length(d)+.25*pow(abs(xToe-shift),2.),.35,.7519);
    float theta=atan(d.y,d.x)+acos(clamp((.397*.397+span*span-.355*.355)/(.794*span),-1.,1.));
    vec2 knee=hip+turn2(vec2(-.397,0.),theta);
    float heel=atan(knee.y-ankle.y,knee.x-ankle.x);
    float k=smoothstep(.104,.82,p.y);
    if(joint==6.){
      bendAt(p.yz,n.yz,vec2(.095,0.),air*.215*sign(sin(.5*angle)));
      p.yz+=ankle-vec2(.095,0.);
      p.y=max(.004,p.y);
      k=0.;
    }else if(joint==3.){
      bendAt(p.yz,n.yz,vec2(.45,0.),heel);
      p.yz+=knee-vec2(.45,0.);
    }else{
      bendAt(p.yz,n.yz,vec2(.847,0.),theta);
      p.yz+=hip-vec2(.847,0.);
    }
    p.x+=mix(xToe,shift,k);
    return;
  }
  if(joint==4.){
    float weight=instanceMatrix[0].w;
    float swing=mix(.346+side*.941*beatSide,.545+.748*beatSide,doubleSwing)*weight;
    float spread=.215+.168*twist*side+.191*doubleSwing;
    bendAt(p.xy,n.xy,vec2(side*.163,1.284),side*spread);
    bendAt(p.yz,n.yz,vec2(1.276,0.),swing+.047*plant);
  }
  if(joint==5.)bendAt(p.xz,n.xz,vec2(0.,-.014),-.164*twist);
  float upper=smoothstep(.822,1.18,p.y);
  float lean=.062*twist+.026*beatSide;
  bendAt(p.xz,n.xz,vec2(0.),(.108*twist+.119*beatSide)*upper);
  bendAt(p.xy,n.xy,vec2(0.,.89),-lean);
  bendAt(p.yz,n.yz,vec2(.857,0.),-.087-.037*plant);
  p+=vec3(shift,drop,-forward);
}
`;

