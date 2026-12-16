import {add,mix,rng,TAU} from '../dayou/mesh.js';
import {trunk as sweepTrunk} from './trunk.js';
import {MAT,tint} from './mesh.js';

// Botanical cutouts are tied to the actual ends of branches. No camera-facing
// billboard trees. Each spray uses a different roll, azimuth and elevation.
export function spray(b,p,k,ang,w,h,c,sweep=0,tilt=0,distant=false,deciduous=false){
  const end=add(p,[Math.sin(ang)*sweep,h,-Math.cos(ang)*sweep]);
  const half=[w*.5*Math.cos(ang),tilt,w*.5*Math.sin(ang)];
  const u=(k%2)*.5+.007,v=k<2?.504:.005,du=.486,dv=.489;
  const shift=k===0?-.082:k===3?.141:.015;
  const L=add(p,half,-1+shift),R=add(p,half,1+shift);
  const P=add(end,half,-1),Q=add(end,half);
  b.use(MAT.leaf,k+1+(distant?4:0)+(deciduous?.625:0));
  if(k<2)b.quad(P,Q,R,L,tint(c,.87),du,dv,u,v,c);
  else b.quad(L,R,Q,P,tint(c,.671),du,dv,u,v,c);
}

// Station the crown above the footpath. A few long boughs reach the water,
// the shorter returns grow along the building line, below the balconies.
export function riversideTree(b,r,a,s,height,far,dir,kind,reachScale=1){
  const willow=kind===0,bank=kind===2,scale=height/8;
  const tone=willow?[.647,.695,.686]:[.938,1.055,.941];
  const wood=0x605247,base=[a,.887,s],dz=r(-.36,.36);
  const root=add(base,[.174*dir,.938,dz*.441]);
  const crook=add(root,[r(.018,.337)*dir,r(1.018,1.731),dz]);
  const growth=add(crook,[.673*dir,height*.193,dz*1.31]);
  const trunk=(p,q,w,h,t=wood,n=6)=>b.use(MAT.timber).pole(p,q,w*scale,h*scale,t,n);
  const foot=add(base,[dir*.047,.191,dz*.114]);
  sweepTrunk(b,[[base,.241*scale],[foot,.184*scale],[root,.159*scale],
    [crook,.145*scale],[growth,.084*scale]],far?7:14,far?6:16,base[1]+.876+.074*Math.cos(s),.914);
  if(!far)for(let i=0;i<5;i++){
    const t=i*TAU/5+s,k=Math.cos(t),v=Math.sin(t);
    sweepTrunk(b,[[add(base,[.464*k,-.021,.464*v]),.022],[add(base,[.245*k,.12,.245*v]),.061],
      [add(foot,[.092*k,.215,.092*v]),.059]],5,4,base[1]+.876,.79);
  }
  const phase=r(0,TAU),count=far?6:10;
  for(let i=0;i<count;i++){
    const angle=phase+i*2.39996,reach=r(.31,.51),high=i%4===0;
    const dx=dir*(high?.077:.214+Math.cos(angle)*reach);
    const dz=Math.sin(angle)*reach*(high?.42:1);
    const start=i%3?growth:crook;
    const u=dx*height;
    const tip=add(base,[u,height*(high?r(.857,1.011):r(.666,.872)),dz*height]);
    const mid=[mix(start[0],tip[0],.437),mix(start[1],tip[1],.658)+r(.14,.64),mix(start[2],tip[2],.41)];
    if(far){
      trunk(start,mid,.071,.046,0x645240);
      trunk(mid,tip,.047,.014,0x574c3b,5);
    }else sweepTrunk(b,[[start,.072*scale],[mid,.048*scale],[tip,.014*scale]],6,4,0,.849);
    if(!willow&&!far){
      const angle0=angle+s*.51;
      const tip2=add(mid,[.641*Math.cos(angle0),.236,.661*Math.sin(angle0)]);
      trunk(mid,tip2,.037,.016,0x564332,5);
      for(let j=0;j<4;j++)spray(b,tip2,2,angle0+2.287*j,1.326*scale,1.236*scale,[.601,.689,.557],.772,.267);
    }
    const n=far?3:4;
    for(let j=0;j<n;j++){
      const turn=angle+j*2.57;
      const end=add(tip,[Math.cos(turn)*r(.31,1.121),r(-.3,.59),Math.sin(turn)*r(.43,1.029)]);
      if(!far)trunk(tip,end,.021,.007,wood,4);
      const color=tint(tone,r(.62,1.15));
      const radius=(far?1.351:1)*scale;
      if(willow){
        const tail=Math.min(end[1]-(Math.abs(end[0]-42)<10.874?1.627:3.496),r(1.286,3.927)*radius);
        spray(b,end,j%3?0:1,turn,r(1.101,2.274)*radius,-Math.max(tail,.67),color,r(-.42,.42),r(-.142,.142));
        spray(b,end,0,turn+1.167,r(1.153,1.664)*radius,-tail*.836,color,.21);
        if(j%2===0)spray(b,tip,1,turn+2.11,1.663*radius,-r(.961,1.956)*radius,color,.7);
      }else{
        for(let k=0;k<4;k++){
          const head=turn+k*2.399;
          spray(b,end,2,head,r(1.28,2.114)*radius,r(.488,1.472)*radius,color,r(.35,1.44),r(-.48,.42));
        }
      }
    }
  }
  // The broad canopy on the west bank reaches beyond the coping. Lower
  // branches clear the walking strip before dipping towards the river.
  if(bank){
    const elbow=add(crook,[2.764*dir*reachScale,1.817,.434]);
    const limb=add(elbow,[2.213*dir*reachScale,.218,.399]);
    sweepTrunk(b,[[crook,.174],[elbow,.143],[limb,.093]],far?5:10,far?4:7,0,.936);
    for(let j=0;j<7;j++){
      const v=j/6,angle=(v-.5)*2.981;
      const dx=(2.814+1.28*Math.cos(j*3.331))*Math.cos(angle);
      const point=add(limb,[dir*dx*reachScale,1.187+1.64*Math.sin(5.187*j),Math.sin(angle)*4.11]);
      const stem=j%2?elbow:limb;
      const knee=add(stem,[(point[0]-stem[0])*.567,1.082,(point[2]-stem[2])*.595]);
      sweepTrunk(b,[[stem,.095],[knee,.071],[point,.021]],5,far?3:6,0,.812);
      for(let k=0;k<(far?3:7);k++){
        const roll=k*2.399+angle;
        const twig=add(point,[1.063*Math.cos(roll)*dir,r(-1.12,1.16),1.246*Math.sin(roll)]);
        if(!far)trunk(point,twig,.023,.008,wood,5);
        const tone=tint([.692,.843,.704],r(.67,1.206));
        for(let l=0;l<4;l++)spray(b,twig,2,roll+l*1.855,r(1.886,2.628),r(.728,1.937),
          tone,r(.506,1.22),r(-.39,.408),far);
      }
    }
    // Separate low evergreen limbs drape down the outer face of the
    // revetment. No branches hang at head height over the walking strip.
    const turn=add(limb,[dir*2.276*reachScale,-.034,.08]);
    const reach=add(turn,[dir*1.89*reachScale,-.483,-.217]);
    sweepTrunk(b,[[elbow,.124],[limb,.104],[turn,.077],[reach,.039]],5,far?4:7,0,.886);
    if(reachScale<1){
      // The lower, shaded leaves spill outside the stonework. Keep the
      // hanging tips over the water rather than over the track or seats.
      const fall=rng(Math.floor(-s*101));
      for(let i=0;i<7;i++){
        const az=i*2.39996;
        const fallEnd=[reach[0]+dir*fall(-.84,.496),fall(.102,2.084),s+Math.sin(az)*2.849];
        const knee=add(reach,[dir*fall(-.23,.92),fall(-1.783,-.974),1.994*Math.sin(az)]);
        trunk(reach,knee,.043,.027);
        trunk(knee,fallEnd,.027,.01);
        for(let j=0;j<(far?3:7);j++){
          const t=fall(.041,.953),d=az+2.28*j;
          const origin=fallEnd.map((v,k)=>mix(v,knee[k],t));
          const tip=add(origin,[fall(-.636,.791),fall(-.677,.119),fall(-.98,.98)]);
          if(!far)trunk(origin,tip,.016,.004);
          const c=tint([.443,.61,.406],fall(.683,1.116));
          spray(b,tip,2,d,1.734,fall(.651,1.372),c,.67,.176,far);
          spray(b,tip,2,d+1.97,1.341,fall(.39,1.068),c,-.459,.213,far);
        }
      }
    }
    for(let j=0;j<12;j++){
      const t=j*2.399;
      const tip=add(reach,[dir*(.942+1.72*Math.cos(t)),-1.828+.713*Math.sin(1.84*j),3.425*Math.sin(t)]);
      const arch=add(reach,[(tip[0]-reach[0])*.732,.683,(tip[2]-reach[2])*.524]);
      trunk(reach,arch,.049,.027);
      trunk(arch,tip,.029,.009);
      for(let i=0;i<(far?5:9);i++){
        const ang=2.2998*i+t,g=add(tip,[.732*Math.cos(ang),r(-.68,1.342),1.042*Math.sin(ang)]);
        if(!far)trunk(tip,g,.017,.005);
        const color=tint([.412,.648,.436],r(.64,1.089));
        spray(b,g,2,ang,2.321,r(.84,1.731),color,.93,.291,far);
        spray(b,g,2,ang+1.54,1.842,r(.716,1.532),color,-.781,-.116,far);
      }
    }
  }
  b.use();
}

