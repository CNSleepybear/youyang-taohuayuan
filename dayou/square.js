import {rng,tone,add,Y,Z,TAU} from './mesh.js';
import {bank,floor,gateX,gateS,plazaLevel,lampRows} from './route.js';
import {tree} from './garden.js';
import {pavilion} from './buildings.js';

// Street-side study, in local metres. The gateway, terraces and spacing of
// neighbouring buildings are interpretations, not surveyed site geometry.
const wood=[.51,.28,.19],dark=[.18,.15,.14],stone=[.8,.78,.71];
const gold=[1.55,.57,.13],paper=[2.5,.23,.042];
function lantern(yard,x,y,s,r=.32){
  const frame=yard.get('timber',s),silk=yard.get('lit',s);
  const p=t=>[x,y+r*t,s];
  frame.pole(p(1),p(2.18),.018,.018,dark);
  for(let j=-4;j<4;j++){
    const radius=k=>r*Math.sqrt(1-k*k/19);
    silk.pole(p(j*.26),p((j+1)*.26),radius(j),radius(j+1),tone(1.21-j*j*.039,paper),16);
  }
  for(const sign of [-1,1]){
    frame.pole(p(sign*1.02),p(sign*1.21),r*.55,r*.51,dark,12);
    silk.pole(p(sign*.95),p(sign*1.01),r*.57,r*.55,gold,12);
  }
  frame.pole(p(-1.2),p(-1.88),r*.047,r*.137,[1,.11,.04]);
}

// Curved tiled eaves with upswept hips, round ridge tiles and exposed rafters.
function roof(yard,x,y,s,w,d,rise,sideways=false){
  const tiles=yard.get('tiles',s),beams=yard.get('timber',s);
  const at=(u,h,v)=>sideways?[x+v,y+h,s+u]:[x+u,y+h,s+v];
  const lift=u=>.22*d*Math.pow(Math.abs(u/w),5);
  for(const sign of [-1,1]){
    const pt=(u,t)=>at(u*(1-.55*d*t/w),lift(u)*(1-t)+rise*(.3*t+.7*t*t),sign*d*(1-t));
    const n=Math.ceil(w*8);
    tiles.grid(n,6,(a,t)=>tiles.v(pt(w*(2*a-1),t),a*w*.91,t*d*.6,tone(1.02)));
    for(let i=0;i<n;i++){
      const u=w*(2*i/n-1),a=pt(u,0),b=pt(u+2*w/n,0);
      beams.beam(add(a,Y,-.08),add(b,Y,-.08),.18,.16,wood);
      tiles.pole(a,add(pt(u,.27),Y,.016),.046,.046,stone,5);
      tiles.pole(add(pt(u,.27),Y,.016),pt(u,.66),.046,.04,stone,5);
      tiles.pole(pt(u,.66),pt(u,1),.04,.04,stone,5);
      if(i%2===0)beams.beam(add(a,Y,-.11),add(pt(u,.66),Y,-.13),.1,.13,dark);
    }
    for(const edge of [-w,w]){
      for(let j=0;j<6;j++)tiles.pole(pt(edge,j/6),pt(edge,(j+1)/6),.117,.117,stone,8);
      tiles.pole(pt(edge,0),add(pt(edge,0),[0,.31,.17*sign]),.117,.04,stone);
    }
  }
  const e=w-.55*d;
  tiles.beam(at(-e,rise,0),at(e,rise,0),.29,.35,stone);
  for(const sign of [-1,1])tiles.pole(at(sign*(e-.52),rise,0),at(sign*(e+.16),rise+.46,0),.21,.08,stone);
}
function gateway(yard){
  const s=gateS,x=gateX;
  const b=yard.get('limestone',s),w=yard.get('timber',s);
  const pillar=(dx,y)=>[x+dx,y,s];
  for(const sign of [-1,1]){
    for(const offset of [3.96,8.65]){
      const dx=sign*offset,h=offset<6?9.35:6.84;
      b.beam(pillar(dx,.6),pillar(dx,h),.87,.91,stone,Z,.075);
      for(const [base,height,size] of [[.86,.31,1.61],[1.17,.67,1.32],[1.84,.14,1.48],[1.98,.19,1.13],[h-1.38,.21,1.21],[h-.47,.45,1.27]]){
        b.beam(pillar(dx,base),pillar(dx,base+height),size,size,tone(.82,stone),Z,.04);
      }
      for(const front of [-1,1]){
        b.beam([x+dx,1.07,s+front*1.47],[x+dx,3.15,s],.52,.47,tone(.7,stone),Y,.035);
        b.beam([x+dx,1.05,s],[x+dx,1.05,s+front*1.72],.85,.34,stone);
        b.pole([x+dx,1.25,s+front*1.39],[x+dx,1.99,s+front*1.39],.27,.15,stone);
      }
    }
    const mid=x+sign*6.31;
    b.beam(pillar(sign*3.8,5.53),pillar(sign*8.75,5.53),.82,1.46,stone);
    roof(yard,mid,6.68,s,3.63,1.55,1.12);
    lantern(yard,mid,4.01,s-.13,.42);
    for(let j=0;j<4;j++){
      const p=sign*3.96;
      w.beam(pillar(p-.42-.21*j,8.58+.19*j),pillar(p+.42+.21*j,8.58+.19*j),.84+j*.45,.17,wood);
    }
    lantern(yard,x+sign*2.94,5.34,s-.31,.45);
  }
  b.beam(pillar(-4,7.34),pillar(4,7.34),.83,2.23,stone);
  for(const y of [6.2,8.47,9.13])b.beam(pillar(-4.7,y),pillar(4.7,y),1.13,.23,stone,Y,.04);
  for(let j=-12;j<=12;j++)w.beam(pillar(j*.29,8.52),pillar(j*.29,9.18),.37,.11,wood);
  for(const dir of [-1,1]){
    const face=s+dir*.53;
    const pt=(u,y)=>[x-u*dir,y,face];
    yard.get('plaque',s).quad(pt(-2.8,6.52),pt(2.8,6.52),pt(2.8,8.17),pt(-2.8,8.17));
    for(const h of [6.51,8.18])w.beam(pt(-2.88,h),pt(2.88,h),.16,.13,gold);
    for(const v of [-2.82,2.82])w.beam(pt(v,6.51),pt(v,8.18),.14,.15,gold);
  }
  roof(yard,x,9.33,s,6.04,2.17,1.65);
}
function house(yard,x,s,floors,sideways,dir,rand){
  const b=yard.get('limestone',s),w=yard.get('timber',s),glass=yard.get('lit',s);
  const at=(u,y,v=0)=>sideways?[x+v*dir,y,s+u]:[x+u,y,s+v*dir];
  const h=1+3.45*floors;
  b.beam(at(-5.64,h*.5),at(5.64,h*.5),6.33,h,tone(rand(.67,1.15),stone));
  if(!sideways&&dir===-1){
    // Reverse view from the river. Timber frame, enclosed upper gallery.
    yard.get('wall',s).beam(at(-5.65,.73,-3.16),at(5.65,.73,-3.16),.43,2.18,stone);
    for(let k=-2;k<=2;k++)w.beam(at(2.73*k,1,-3.24),at(2.73*k,h,-3.24),.23,.22,wood);
    for(let j=0;j<floors;j++){
      const y=1+3.45*j;
      w.beam(at(-5.72,y+3.08,-3.31),at(5.72,y+3.08,-3.31),.74,.34,dark);
      for(let k=-2;k<2;k++){
        const pt=(u,v)=>at(2.73*k+u,y+v,-3.22);
        glass.quad(pt(.39,1.11),pt(2.32,1.11),pt(2.32,2.65),pt(.39,2.65),[.126,.064,.023]);
        for(let q=0;q<=6;q++)w.beam(pt(.39+.32*q,1.1),pt(.39+.32*q,2.66),.068,.078,wood);
        for(const v of [1.11,2.37,2.65])w.beam(pt(.32,v),pt(2.39,v),.09,.08,wood);
      }
    }
  }
  for(let i=-2;i<=2;i++)w.beam(at(i*2.75,.65,3.9),at(i*2.75,h,3.9),.24,.24,wood);
  for(let j=0;j<floors;j++){
    const y=1+j*3.45;
    for(let k=0;k<4;k++){
      const a=-5.45+k*2.74,l=j===0?.16:.89,r=rand()<.21?.016:rand(.045,.38);
      const p=(u,v)=>at(a+u,y+v,3.21);
      glass.quad(p(.2,l),p(2.5,l),p(2.5,2.87),p(.2,2.87),tone(r,[1.6,.77,.29]));
      for(let q=0;q<=6;q++)w.beam(p(.2+q*.38,l),p(.2+q*.38,2.89),.072,.058,dark);
      for(const dh of [l,2.27,2.54,2.88])w.beam(p(.16,dh),p(2.53,dh),.076,.07,dark);
      if(!j&&k%2===0){
        const pos=at(a+1.28,y+2.49,4.15);
        lantern(yard,...pos,.34);
      }
    }
    w.beam(at(-5.73,y+3.06,3.64),at(5.73,y+3.06,3.64),1.43,.35,wood);
    if(!j)continue;
    w.beam(at(-5.71,y+.98,4.12),at(5.71,y+.98,4.12),.11,.12,wood);
    for(let k=-25;k<=25;k++)w.beam(at(k*.222,y-.25,4.12),at(k*.222,y+1,4.12),.059,.059,dark);
  }
  roof(yard,x,h,s,6.55,4.87,2.23,sideways);
}

export function square(yard){
  const rand=rng(7023),x=gateX,level=plazaLevel;
  const ground=yard.get('square',gateS),stonework=yard.get('limestone',gateS);
  ground.quad([x-62,level,-179],[x+62,level,-179],[x+62,level,-90],[x-62,level,-90],tone(.93),31,22.25);
  stonework.beam([x-47,.03,-90.2],[x+47,.03,-90.2],.4,1.73,stone);
  gateway(yard);
  for(const sign of [-1,1]){
    for(let i=0;i<3;i++){
      house(yard,x+sign*(15.4+i*11.5),-91,2+i%2,false,-1,rand);
      house(yard,x+sign*25,-107-i*12,2+i%2,true,-sign,rand);
    }
    for(let i=0;i<5;i++){
      const s=lampRows[i],X=x+sign*17.6;
      const b=yard.get('limestone',s),w=yard.get('timber',s);
      b.beam([X,1.03,s-2.61],[X,1.03,s+2.61],2.5,.62,stone,Y,.06);
      tree(yard,rand,X,1.33,s,rand(6,10),i%2?2:3);
      for(let j=0;j<5;j++){
        const a=X-sign*(1.4+.106*j);
        w.beam([a,1.33,s-1.52],[a,1.33,s+1.52],.095,.13,wood);
      }
      for(const side of [-1,1])b.beam([X-sign*1.57,1,s+side],[X-sign*1.57,1.3,s+side],.47,.25,stone);
      const dx=x+sign*10.71;
      w.pole([dx,.87,s],[dx,5.71,s],.112,.083,dark);
      w.beam([dx-.83,5.61,s],[dx+.83,5.61,s],.13,.14,wood);
      for(const side of [-1,1])lantern(yard,dx+side*.58,4.96,s,.306);
    }
    pavilion(yard,x+sign*15,-148,level,6,3.7,true);
    for(let j=0;j<6;j++){
      const s=-87+j*5.15;
      const a=bank(s,sign)+sign*5.3;
      tree(yard,rand,a,.68,s,rand(5,7.68),j%3===1?0:3);
      tree(yard,rand,a+sign*5,1,s+1,rand(9,15),2);
      const px=bank(s,sign)+sign*3.97;
      stonework.beam([px,floor(s),s],[px,floor(s)+.68,s],.34,.34,stone);
      yard.get('lit',s).beam([px,1.52,s],[px,1.83,s],.26,.26,[2.4,1.2,.27]);
      stonework.beam([px,1.8,s],[px,1.91,s],.48,.48,stone);
    }
    for(let j=0;j<24;j++){
      tree(yard,rand,x+sign*rand(27,50),.3,rand(-165,-95),rand(9,21),2);
      tree(yard,rand,x+sign*rand(21,48),1,rand(-92,-76),rand(11,24),0);
    }
  }
  for(const dir of [-1,1]){
    for(let i=2;i<=3;i++)house(yard,x+dir*i*11.6,-163,2+(i%2===0?1:0),false,1,rand);
    for(let j=0;j<12;j++)tree(yard,rand,x+dir*rand(25,52),0,rand(-178,-164),rand(13,26),2);
  }
  yard.flush();
}
