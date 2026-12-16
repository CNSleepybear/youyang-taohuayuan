import * as T from '../dayou/engine.js';
import {rng,TAU} from '../dayou/mesh.js';
import {Blocks,line,tint} from './mesh.js';

import {phrase} from './dance.js';
import {dress} from './tailor.js';

// Local models look down the positive station axis. The two-bone leg swing
// and counter-rotating shoulders are evaluated on the GPU in both views.
export class MovingModel extends Blocks {
  local=true;joint=0;stride=0;phase=0;skin=[];
  v(...args){
    this.skin.push(this.joint,this.stride,this.phase);
    return super.v(...args);
  }
  finish(mat){
    const mesh=super.finish(mat);
    mesh.geometry.setAttribute('limb',new T.BufferAttribute(new Float32Array(this.skin),3));
    mesh.geometry.boundingSphere.radius+=.66;
    this.skin=null;
    return mesh;
  }
}
const paper=[0xc9c4b4,0x776c59,0xf4ebd4,0x4a4e53,0xe4dcc9];
const umbrellas=[0x983f2b,0x324860,0xa68472,0x304d4c,0x4c545b,0xc2a389,0x774050,0x954434];
const pick=(r,list)=>list[Math.floor(r(0,list.length))];
function canopy(b,r,x,y,z,color){
  const shade=0x332c27,radius=r(.541,.727);
  const pt=(i,t)=>{
    const w=radius*t,a=i*TAU/12;
    return [x+Math.sin(a)*w,y+.23*(1-t*t)-.035*t,z+Math.cos(a)*w];
  };
  for(let j=0;j<12;j++){
    b.use().grid(2,3,(u,v)=>{
      const p=pt(j+u,v);
      p[1]+=Math.sin(Math.PI*u)*v*.031;
      b.v(p,u,v,tint(color,.88+.1*Math.sin(j)+.08*u));
    });
    line(b,pt(j,0),pt(j,.57),.006,shade,3);
    line(b,pt(j,.57),pt(j,1),.007,shade,3);
  }
  b.post(x,z,y-.77,1.06,.013,shade,.013,5);
  b.post(x,z,y-.783,.128,.027,shade,.027,5);
  b.post(x,z,y+.23,.053,.022,shade,.011,5);
}
export function pedestrian(b,id,old=false,staticPose=false,dry=false,near=true){
  const r=rng(id*1867+7);
  const rain=old?id%5!==0:!dry&&(id%4===0||id%7===2);
  b.stride=staticPose==='twist'?-3:staticPose==='stairs'?-2:staticPose==='dance'?-1:staticPose&&staticPose!=='travel'?0:1;
  b.phase=r(0,TAU);
  dress(b,id,old,staticPose,rain,near,r,hand=>{
    const start=b.indices.length;
    canopy(b,r,hand[0],hand[1]+.696,hand[2],old?pick(r,paper):pick(r,umbrellas));
    b.rainCover={start,count:b.indices.length-start,reach:1.3};
  });
}
// A seated figure for a 43 cm timber bench. Knees and shoulders pivot
// separately. Keep the head and upper torso on the idle breathing track.
export function seated(b,id,near,diner=false,chess=false){
  pedestrian(b,id,false,chess?'chess':diner?'dining':'sit',true,near);
  const lean=chess?.233:id%2?.129:.052;
  const turn=(y,d,t)=>[y*Math.cos(t)-d*Math.sin(t),y*Math.sin(t)+d*Math.cos(t)];
  for(let i=0;i<b.pos.length;i+=3){
    const j=Math.abs(b.skin[i]),side=Math.sign(b.skin[i]);
    let x=b.pos[i],y=b.pos[i+1],z=-b.pos[i+2];
    if(j===2){
      [y,z]=turn(y-.848,z,-1.535);
      y+=.476+(chess?.037*(1-Math.min(1,z/.397)):0);
      x+=side*z*.064;
    }else if(j===3||j===6){
      z+=.399+side*.037*(1-Math.min(1,y/.46));
      x+=side*.025;
    }else{
      if(j===4){
        const arm=Math.min(1,Math.max(0,(1.249-y)/.236));
        const fore=Math.min(1,Math.max(0,(1.073-y)/.223));
        z+=arm*.147+fore*.117;
        x-=side*fore*.115;
        y+=fore*.221;
      }
      [y,z]=turn(y-.848,z,lean);y+=chess?.513:.476;
    }
    b.pos[i]=x;b.pos[i+1]=y;b.pos[i+2]=-z;
    if(j===5&&(diner||chess))b.skin[i]=12;
    else if(j!==1&&j!==5&&j!==9&&j!==16)b.skin[i]=0;
  }
}
// Walk on a fixed world-space footprint. Instance row four (unused for
// affine xyz) stores speed in m/s, inverse height and a phase offset.
// Solve both bones from heel position. Hands and shoulders counter-rotate.
export const rig=`
in vec3 limb;
uniform float time;
uniform vec2 gardenDrive;
vec2 turn2(vec2 p,float theta){
  float s=sin(theta),c=cos(theta);
  return mat2(c,s,-s,c)*p;
}
void bendAt(inout vec2 p,inout vec2 n,vec2 joint,float theta){
  p=joint+turn2(p-joint,theta);
  n=turn2(n,theta);
}
${phrase}
vec3 animate(vec3 pos,inout vec3 normalOut){
  float part=abs(limb.x),side=sign(limb.x);
  if(part<.5)return pos;
  if(limb.y< -2.75){
    float waist=gardenDrive.x;
    float k=1.-smoothstep(.765,1.237,pos.y);
    k*=1.-smoothstep(.106,.37,-pos.z)*smoothstep(.72,.98,pos.y);
    bendAt(pos.xz,normalOut.xz,vec2(.0,-.026),waist*k);
    pos.y-=.009*abs(waist)*smoothstep(.123,.83,pos.y)*k;
    return pos;
  }
  bool steps=limb.y< -1.75;
  if(!steps&&limb.y<-.75&&part<6.5){
    squareDance(pos,normalOut,side,part);
    return pos;
  }
  if(part==7.){
    float t=instanceMatrix[0].w;
    pos.x+=.089*smoothstep(.0,.291,t);
    pos.z-=side*.553*smoothstep(.179,1.,t);
    return pos;
  }
  if(part==8.){
    bendAt(pos.yz,normalOut.yz,vec2(limb.z,limb.y),-instanceMatrix[2].w/limb.z);
    return pos;
  }
  vec2 rightFoot=vec2(instanceMatrix[0].w,instanceMatrix[1].w);
  vec2 leftFoot=vec2(instanceMatrix[2].w,instanceMatrix[3].w);
  float seed=limb.z+(steps?0.:instanceMatrix[2].w);
  bool walk=limb.y>.01;
  float breathe=sin(time*1.741+seed*2.);
  float sway=sin(time*.763+seed);
  if(part==9.){
    // Keep both tips together when lifting the chopsticks. The inner
    // sleeve tapers into the moving elbow without opening the shoulder.
    float take=smoothstep(.13,.922,cos(time*1.07+seed*3.));
    float reach=smoothstep(.101,.232,-pos.z);
    bendAt(pos.yz,normalOut.yz,vec2(.755,-.21),(.042+1.207*take)*reach);
    bendAt(pos.xz,normalOut.xz,vec2(.219,-.21),-.176*take*reach);
    return pos;
  }
  if(part==10.){
    float t=time*1.984+seed;
    float reach=smoothstep(.055,.331,-pos.z);
    bendAt(pos.xz,normalOut.xz,vec2(.211,-.169),.271*sin(t)*reach);
    bendAt(pos.yz,normalOut.yz,vec2(1.084,-.158),(.033+.027*cos(t))*reach);
    return pos;
  }
  if(part==11.||part==12.){
    float h=part==11.?1.345:1.012;
    bendAt(pos.xz,normalOut.xz,vec2(.0,-.047),.099*sway-.04);
    bendAt(pos.yz,normalOut.yz,vec2(h,-.029),(part==11.?-.344:-.193)+.058*breathe);
  }
  float c=walk?fract(time*instanceMatrix[0].w*instanceMatrix[1].w/1.201+seed):0.;
  float turn=6.283185*c;
  float shoulder=steps?clamp((leftFoot.y-rightFoot.y)*1.73,-.94,.94):walk?cos(turn):sway*.17;
  float roll=walk?sin(turn)*.021:.012+.008*sway;
  float drop=walk?-.069*(.5+.5*cos(2.*turn)):0.;
  if(part==2.||part==3.||part==6.){
    float u=fract(c+(side<0.?.5:0.));
    float air=clamp((u-.5)*2.,0.,1.);
    float arc=sin(air*3.141593);
    float z=walk?(u<.5?(u-.25)*1.201:.30025*cos(air*3.141593)+.054*sin(air*6.2831853)):side*.047;
    float y=walk?.115*arc*arc+.034*arc:0.;
    if(steps){
      vec2 target=side>0.?rightFoot:leftFoot;
      y=target.x;z=target.y;
    }
    vec2 hip=vec2(.847+drop,0.);
    vec2 ankle=vec2(.095+y,z);
    vec2 d=hip-ankle;
    float dist=clamp(length(d),.32,.75199);
    float tilt=atan(d.y,d.x);
    float upper=tilt+acos(clamp((.397*.397+dist*dist-.355*.355)/(.794*dist),-1.,1.));
    vec2 knee=hip+turn2(vec2(-.397,0.),upper);
    float lower=atan(knee.y-z,knee.x-ankle.x);
    if(part==6.){
      float pitch=walk?arc*(.31-.71*cos(air*3.14159)):.0;
      bendAt(pos.yz,normalOut.yz,vec2(.095,0.),pitch);
      pos.yz+=vec2(y,z);
      if(!steps)pos.y=max(.003,pos.y);
    }else if(part==3.){
      bendAt(pos.yz,normalOut.yz,vec2(.45,0.),lower);
      pos.yz+=knee-vec2(.45,0.);
    }else{
      bendAt(pos.yz,normalOut.yz,vec2(.847,0.),upper);
      pos.y+=drop;
    }
    pos.x+=roll*smoothstep(.086,.805,pos.y);
    return pos;
  }
  if(part==15.){
    // Hands follow the inner edge of each circular handle, in mirror arcs.
    float t=gardenDrive.y;
    float k=smoothstep(.035,.364,-pos.z);
    pos.x+=side*(.315-.315*cos(t))*k;
    pos.y+=.315*sin(t)*k;
    return pos;
  }
  if(part==17.){
    float wave=.5+.5*sin(17.62*time+side*1.66)*cos(5.314*time+seed);
    float rest=smoothstep(.127,.84,sin(time*.713));
    float f=smoothstep(.103,.382,-pos.z);
    pos.x+=f*(.04*sin(time*1.865+side*.772)+side*rest*.036);
    pos.y+=f*(-.005+.014*wave+.013*rest);
    return pos;
  }
  if(part==18.){
    float greet=smoothstep(.221,.814,sin(time*.713));
    bendAt(pos.xz,normalOut.xz,vec2(.0,-.011),mix(.487,.06,greet)+sway*.042);
    bendAt(pos.yz,normalOut.yz,vec2(1.36,-.011),mix(-.197,-.018,greet)+.027*breathe);
  }
  if(part==16.){
    // Look over the board. The forearm moves inwards for a moment.
    float t=cos(.606*time+seed*2.);
    float reach=smoothstep(.14,.967,t)*max(.0,side);
    float k=smoothstep(.18,.434,-pos.z);
    pos.y+=k*(.031+.052*sin(3.14159*reach)-.009*reach);
    pos.z-=.119*reach*k;
    pos.x-=.062*reach*k;
    return pos;
  }
  if(part==13.){
    // Taper the moving shoulder to a fixed wrist on the wheeled handle.
    float h=smoothstep(.929,1.27,pos.y);
    pos.y+=drop*h;
    pos.x+=roll*h;
    return pos;
  }
  if(part==14.){
    // Two hands frame the blossom above the horizon.
    float a=.5+.5*sin(time*.721+seed);
    float h=smoothstep(.012,.396,-pos.z);
    bendAt(pos.yz,normalOut.yz,vec2(1.277,0.),(.137+.238*a)*h);
    bendAt(pos.xz,normalOut.xz,vec2(.0,.0),(.102*sway)*h);
  }
  if(part==4.){
    bendAt(pos.yz,normalOut.yz,vec2(1.278,0.),-side*shoulder*.277+.033);
    bendAt(pos.xy,normalOut.xy,vec2(side*.178,1.297),side*(.017+.02*sway));
  }
  if(steps){
    float h=clamp((leftFoot.x+rightFoot.x)*1.55,.0,.47);
    bendAt(pos.yz,normalOut.yz,vec2(.835,.0),-.076-.257*h);
    if(part==5.)bendAt(pos.yz,normalOut.yz,vec2(1.37,0.),-.113);
  }
  if(part==5.){
    bendAt(pos.xz,normalOut.xz,vec2(0.,-.017),.101*sway+.09*sin(seed)+.046*shoulder);
    bendAt(pos.yz,normalOut.yz,vec2(1.362,-.013),-.034+.039*breathe+.024*shoulder);
  }
  bendAt(pos.xz,normalOut.xz,vec2(0.),shoulder*.078);
  bendAt(pos.xy,normalOut.xy,vec2(0.,.93),-.61*roll);
  pos.x+=roll;
  pos.y+=drop+.0045*breathe*smoothstep(.864,1.36,pos.y);
  return pos;
}
`;

