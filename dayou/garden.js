import {rng, TAU, tone, add, scale, unit, Y, X, Z, PI, smooth} from './mesh.js';
import {bank,wall,floor,axis,bridge} from './route.js';

const {sin,cos}=Math;
// UV rectangles for the procedural foliage atlas, bottom origin.
const foliage=[
  [.009,.67,.218,.326],[.24,.669,.381,.329],[.628,.669,.366,.329],
  [.005,.507,.486,.15],[.506,.504,.488,.158],[.006,.342,.487,.149],
  [.51,.34,.48,.153],[.006,.174,.451,.155],[.468,.174,.53,.155],
  [.005,.004,.448,.167],[.487,.004,.504,.166]
];
function sprig(b,p,w,h,k,angle,lean,color) {
  const [u,v,du,dv]=foliage[k];
  const a=cos(angle),s=sin(angle),t=[w*a*.5,0,w*s*.5],q=add(p,[-s*lean,h,a*lean]);
  b.quad(add(p,t,-1),add(p,t),add(q,t),add(q,t,-1),tone(.61,color),du,dv,u,v,color);
}
function crown(b,rand,p,r,c,count) {
  for(let i=0;i<count;i++) {
    const k=rand()<.58?7:8,a=rand(0,TAU),f=rand(.12,.77)*r;
    const q=add(p,[f*cos(a),r*rand(-.61,.39),f*sin(a)]);
    const w=r*rand(.66,1.26),h=w*rand(.51,.81);
    sprig(b,q,w,h,k,a+rand(-1.4,1.4),rand(-r*.68,r*.68),tone(rand(.77,1.22),c));
  }
}
export function tree(yard,rand,x,y,s,size,species) {
  const b=yard.get('leaves',s),wood=yard.get('bark',s);
  const c=species===1?[1.67,1.11,.56]:species===2?[.39,.62,.56]:species===3?[2.8,.56,.9]:[.68,.88,.69];
  const base=[x,y-.5,s],a=rand(-.16,.16),bent=add(base,[a*size*.3,size*.32,0]);
  const center=add(bent,[a*size,.32*size,rand(-.09,.09)*size]);
  wood.pole(base,bent,size*.027,size*.019,tone(.73),8);
  wood.pole(bent,center,size*.02,size*.009,tone(.69),8);
  for(let i=0;i<10;i++) {
    const angle=i*2.4+s,z=i/10,d=(.345-.198*z)*size*rand(.56,1.14);
    const p=add(bent,[a*size*z,.30*size*z,0]);
    const v=[d*cos(angle),(.19+.046*z)*size,d*sin(angle)];
    const k=add(add(p,v,.63),Y,-.05*size);
    const q=add(p,v);
    wood.pole(p,k,size*.009,size*.005,tone(.69),5);
    wood.pole(k,q,.005*size,size*.002,tone(.62),5);
    crown(b,rand,q,rand(.105,.203)*size,tone(.52+z*.55,c),9);
  }
}
function reed(yard,rand,x,s,n,h) {
  const b=yard.get('reed',s);
  for(let i=0;i<n;i++){
    const a=rand(0,TAU),r=rand(.12,.82);
    const p=[x+rand(-.22,.22),.02,s+rand(-.22,.22)];
    const q=add(p,[r*cos(a),h*rand(.52,1.08),r*sin(a)]);
    b.pole(p,q,.014,.009,[.21,.33,.09],4);
    for(let k=0;k<10;k++){
      const rot=TAU*k/10+a,t=rand(.18,.49);
      const dx=t*cos(rot),dz=t*sin(rot);
      const tip=add(q,[dx,rand(-.11,.19),dz]),half=add(q,[dx*.53,.09,dz*.53]);
      const e=[-.024*sin(rot),.014,.024*cos(rot)];
      b.quad(q,add(half,e),tip,add(half,e,-1),[.18,.32,.086],.12,.24,0,0,[.56,.76,.19]);
    }
  }
}
export function hillside(yard,ledges){
  const rand=rng(1171);
  for(const {x,y,s,trees,crest,vine} of ledges){
    // Orient each cluster across the valley, with two different branches.
    // Looking steeply up a receding slope used to expose edge-on crowns.
    const axis=Math.atan((s<90?-3-x:6-x)/(s<90?s+44:s-215));
    if(vine){
      const r=rand(.81,2.91),b=yard.get('leaves',s);
      const c=tone(rand(.59,1.13),[.64,.83,.49]);
      const a=axis+rand(-.43,.43),lean=vine*rand(.48,1.42);
      sprig(b,[x-sin(a)*lean,y-r,s+cos(a)*lean],1.22*r,r,9,a,-lean,c);
      const edge=smooth(23,39,y);
      const angle=axis+rand(-.57,.57)*(1.-.72*edge);
      sprig(b,[x,y-.14,s],(1.53-.62*edge)*r,(.84+.49*edge)*r,edge>.61?0:1,
        angle,vine*rand(.13,.76)*(1.-.6*edge),tone(.73,c));
      continue;
    }
    const h=rand(2.2,5.9)*(.73+.56*trees)*(crest?.78:1);
    const leafy=rand()<.47;
    const tint=tone(rand(.65,1.28),leafy?[.44,.72,.51]:[.49,.7,.64]);
    const b=yard.get('leaves',s);
    const angle=rand(-.72,.72);
    const p=[x,y-h*.239,s];
    const w=h*rand(.79,1.27);
    sprig(b,p,w,h,leafy?1:0,axis+angle,rand(-.16,.16)*h,tint);
    if(!crest && rand()<.64){
      sprig(b,p,w*.89,h*.84,1,axis-angle*.89,rand(-.19,.19)*h,tone(.87,tint));
    }
    if(!crest && rand()<.006)tree(yard,rand,x,y,s,h*1.59,leafy?0:2);
  }
  yard.flush();
}
export function plant(yard,ledges){
  hillside(yard,ledges);
  const rand=rng(41491);
  const hedge=(x,y,s,r,amount=12)=>crown(yard.get('leaves',s),rand,[x,y,s],r,[.56,.76,.66],amount);
  for(const side of [-1,1]){
    for(let s=-59;s<275;s+=.64) {
      const b=yard.get('leaves',s);
      const inside=s>7&&s<169;
      const x=bank(s,side),y=floor(s);
      const d=inside?rand(4.29,5.25):rand(5.4,8.1);
      if(!inside&&rand()<.82) hedge(x+side*d,y+.55,s,rand(.79,2.74));
      if(!inside||rand()<.115){
        for(let i=0;i<5;i++){
          const p=[x+side*rand(3.92,5.3),y-.18,s+rand(-.72,.72)];
          const r=rand(.37,.89);
          sprig(b,p,r*1.41,r,rand()<.5?6:3,rand(0,TAU),rand(-.3,.3),[.38,.46,.39]);
        }
      }
      if(!bridge(s,side)&&(!inside||rand()<.13)){
        const p=[x+side*.12,y-.15,s];
        for(let i=0;i<3;i++)sprig(b,p,rand(.53,.96),rand(.16,.55),6,rand(0,TAU),rand(-.16,.16),[.42,.51,.41]);
      }
      if(!inside&&rand()<.41) tree(yard,rand,x+side*rand(8.2,16.9),y,s,rand(4.2,s>172&&s<206?6.5:11.6),rand()<.14?1:2);
    }
    for(const end of [0,180]){
      const d=end===0?-1:1;
      for(let i=0;i<165;i++){
        const s=end+d*rand(-3,21);
        const x=wall(s,side)+side*rand(-2.4,4);
        const y=rand(2.1,end===0?14:10);
        hedge(x,y,s,rand(.82,3.45),14);
      }
      for(let i=0;i<50;i++){
        const s=end-d*rand(0,25);
        const b=yard.get('leaves',s);
        const p=[wall(s,side)-side*rand(.36,1.55),rand(1.65,10.7),s];
        const r=rand(.7,2.45);
        sprig(b,p,r*.72,r,9,PI/2+rand(-.5,.5),.23,[.35,.35,.32]);
      }
    }
    yard.flush();
  }
  for(const [x,y,s,h,c] of [[-7.9,.69,-9,16,2],[9,.67,-10,10,0],[-3.1,1,189,6.3,0],[15.4,.75,188,7.5,2],[18,1,198,6,1],[-5,1,197,8,2],[9.5,.61,239,10.1,1],[4,.61,240.6,7.72,2],[20,.6,228,10.8,1],[-7,.82,251,12.2,0]])tree(yard,rand,x,y,s,h,c);
  for(let s=112;s<126;s+=.27)for(let i=0;i<6;i++){
    const p=[wall(s,-1)+6.1-i*.59-2.52*smooth(120,127,s),.9+(i+1)*.56,s];
    sprig(yard.get('leaves',s),add(p,Y,-.28),rand(.68,1.26),rand(.42,.69),9,PI/2,rand(-.28,.28),[.37,.41,.26]);
  }
  for(let i=0;i<105;i++){
    const front=i<40,s=front?rand(-76,-55):rand(260,283);
    let x=rand(-64,71);
    if(front&&Math.abs(x)<24)x+=x<0?-26:26;
    if(!front&&Math.abs(x-10)<17)continue;
    tree(yard,rand,x,rand(.5,6),s,rand(7,21),rand()<.12?1:0);
    hedge(x,2,s,rand(3.1,6.2),21);
  }
  for(const side of [-1,1]) {
    for(let i=0;i<106;i++) {
      const s=rand(-31,-4);
      const x=bank(s,side)+side*rand(7.3,11.8);
      hedge(x,rand(1.3,3.8),s,rand(1.15,3.88),21);
      if(i<21) tree(yard,rand,x+side*1.2,.5,s,rand(4,10.8),2);
    }
    for(let i=0;i<80;i++){
      const s=rand(179,187),x=wall(s,side)+side*rand(-2,2);
      hedge(x,rand(1,5),s,rand(.64,1.89));
    }
  }
  // Layered forest behind Meichi. Even from the high overlook the far
  // woodland has parallax and covers the foot of the distant mountain range.
  const far=rng(715);
  for(let layer=0;layer<6;layer++){
    const b=yard.get('leaves',270+layer*6);
    for(let i=0;i<92;i++){
      const x=far(-129,136),h=far(7,13.1),k=far()<.21?2:1;
      const s=269+layer*7+far(-6,6)-.19*Math.abs(x);
      const p=[x,layer*1.92-.86+far(-2.,1.7)+smooth(24,61,Math.abs(x))*layer,s];
      sprig(b,p,h*far(.61,.93),h,k,far(-.45,.45),far(-2,2),tone(far(.62,1.29),[.47,.74,.69]));
    }
  }
  for(const sign of [-1,1]){
    for(let i=0;i<402;i++){
      const h=far(9,18),r=far(44,84),s=far(168,276);
      const b=yard.get('leaves',s);
      const p=[sign*r,far(-2,4)+(r-44)*.32,s];
      sprig(b,p,h*far(.6,.88),h,far()<.12?2:1,PI/2+far(-.64,.64),far(-1,1),[.44,.79,.71]);
    }
  }
  for(let i=0;i<32;i++){
    const a=TAU*i/32;
    hedge(6.4+6.23*cos(a),.6,237+4.7*sin(a),far(.55,1.6),17);
  }
  for(const s of [-30,-26,-19,-10,184,188,193,198,205,210,215,225,240]){
    for(const d of [-1,1])reed(yard,rand,bank(s,d)-.49*d,s,rand(9,19),rand(1,2.36));
  }
  reed(yard,rand,-9.51,216.73,15,3.05);
  reed(yard,rand,-9.31,216.2,9,2.21);
  reed(yard,rand,-6.11,214.27,16,3.08);
  yard.flush();
}
