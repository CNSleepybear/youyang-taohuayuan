import {rng,TAU,add,mix} from '../dayou/mesh.js';
import {MAT,tint} from './mesh.js';
import {trunk} from './trunk.js';

// The paired lamps, flat deck and alternate stone panels come from the
// riverside views in SOURCES. Spring is most visible by Zhongling and at
// the entrance to the north market. Preserve the willow grove at Bijin.
export function flowering(a,s){
  return s> -764&&s< -612&&(a<42||s< -702||s> -668)||
    a>42&&s> -573&&s< -523||a<42&&s> -329&&s< -275||
    a<42&&s> -1071&&s< -985||a>42&&s> -2469&&s< -2391||
    a>42&&s> -3248&&s< -3128;
}
const pivots=[.562,.531,.531,.358];

// The four cuts have different point-of-attachment coordinates. Bow each
// spray in object space with a light twist towards the end of its stem.
// These are fixed to the wood and never swivel to face the camera.
function spray(b,p,k,angle,w,h,color,reach,tilt,far){
  const down=k<2,sin=Math.sin(angle),cos=Math.cos(angle);
  const u0=(k%2)*.5+.0066,v0=down?.993:.008;
  const n=far?1:2;
  b.use(MAT.leaf,9+k).grid(n,n,(u,v)=>{
    const across=(u-pivots[k])*w;
    const dist=reach*(v*.649+.351*v*v)+across*across*.163+across*v*.16;
    const position=add(p,[across*cos+dist*sin,h*v+across*tilt-.064*Math.sin(v*3.142),across*sin-dist*cos]);
    b.v(position,u0+u*.4871,v0+v*(down?-.4866:.483),tint(color,down?.739+.332*v:.737+.306*v));
  });
}
function crown(b,p,r,size,far,warm){
  const a=r(0,TAU),ratio=warm?[1.155,.881,.877]:[1.093,.978,.953];
  for(let j=0;j<(far?3:5);j++){
    const angle=a+j*2.39996;
    const factor=size*(far?1.172:1);
    const c=tint(ratio,r(.799,1.051));
    const k=j<2?(warm&&j===1?1:0):2;
    let dist=r(.76,1.131)*factor;
    // Keep the drooping branch itself above head height on the promenade.
    if(k<2)dist=-Math.min(dist,p[1]-2.951);
    spray(b,p,k,angle,r(1.091,1.713)*factor,dist,c,r(.32,1.113)*size,r(-.26,.26),far);
  }
}
export function cherry(b,a,s,far,dir){
  const r=rng(171+Math.floor((s+3700)*101+a*93));
  const scale=r(.88,1.138),offset=r(-.41,.41);
  const base=[a,.977,s],foot=[a-.017*dir,1.43,s+.037],elbow=[a+dir*.18,2.331,s+offset];
  const fork=[a+.441*dir,3.189,s+.146],top=[a+.218*dir,4.429*scale,s+.006];
  trunk(b,[[base,.26],[foot,.179],[elbow,.141],[fork,.12],[top,.082]],far?7:13,far?6:15,1.664,.809);
  const variant=r()>.5;
  for(let i=0;i<(far?7:10);i++){
    const angle=i*2.39996+s*.328;
    const length=r(1.812,3.419)*scale;
    const x=(Math.sin(angle)*.851+.296)*dir*length,z=Math.cos(angle)*length;
    const y=i%3===1?r(5.193,6.523)*scale:r(4.037,5.233);
    const root=i%3===1?top:fork;
    const middle=add(root,[x*.462,(y-root[1])*.416+.36,z*.376]);
    const end=add(root,[x,y-root[1]+.161,z]);
    if(far)b.use(MAT.timber).pole(root,end,.086,.018,0x4b372a,5);
    else trunk(b,[[root,.098],[middle,.071],[add(end,[-x*.181,.111,-z*.223]),.049],[end,.021]],7,8,0,.708);
    const detail=rng(872258+i*1357+Math.round(a+s)*3);
    for(let j=0;j<(far?2:4);j++){
      const az=angle+2.4*j;
      const off=detail(.589,1.121);
      const tip=add(end,[Math.cos(az)*off,detail(-.36,1.117),Math.sin(az)*off]);
      if(!far)b.use(MAT.timber).pole(end,tip,.034,.012,0x4f3728,5);
      crown(b,tip,detail,far?1.42:detail(.91,1.327),far,variant||j===2);
      if(!far&&j!==1){
        const end2=add(tip,[detail(-.394,.414),detail(-.737,-.121),detail(-.59,.641)]);
        b.use(MAT.timber).pole(tip,end2,.011,.006,0x4c3529,4);
        for(let k=0;k<3;k++){
          const h=detail(.216,.397);
          spray(b,end2,3,az+k*2.16,h*1.134,h,[1.15,.974,.926],.237,detail(-.17,.17),false);
        }
      }
    }
  }
  if(!far){
    // A few young shoots borne on older, low branches sit at close-focus range.
    for(let j=0;j<3;j++){
      const side=j===1?-1:1;
      const q=[a+dir*(1.961+.369*j),3.41+j*.267,s+side*(1.932-.369*j)];
      const tip=add(q,[dir*.62,-.443,side*.132]);
      trunk(b,[[elbow,.063],[add(elbow,[.975*dir,.729,side*1.141]),.037],[q,.021],[tip,.007]],6,9,0,.702);
      for(let i=0;i<8;i++){
        const m=i/9;
        const x=q.map((v,k)=>mix(v,tip[k],m));
        const f=i===3?.441:r(.128,.319);
        spray(b,x,3,i*2.4,f*1.166,f,[1.07,.943,.947],.18,r(-.537,.546),false);
      }
    }
    for(let i=0;i<61;i++){
      const x=a+dir*r(.17,3.673),z=s+r(-2.177,2.771);
      const y=x>26.61&&x<28.56||x>55.44&&x<57.44?.912:.906;
      const t=r(0,TAU),w=r(.009,.024),p=[x,y,z],side=[Math.cos(t)*w,0,Math.sin(t)*w];
      const q=[x-side[2],y+.006,z+side[0]];
      b.use().quad(add(p,side,-.43),p,add(q,side,.281),add(q,side,-.716),tint(0xf1bebe,r(.721,.994)));
    }
  }
  b.use();
}

