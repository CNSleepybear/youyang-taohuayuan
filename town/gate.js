import {add,mix,rng} from '../dayou/mesh.js';
import {gate,archways,castings,court} from './plan.js';
import {topOf,parapets,pavilions,gateBoard,hanging} from './gate-plan.js';
import {MAT,PAVE,line,tint,leaves} from './mesh.js';
import {spray,riversideTree} from './canopy.js';
import {insert} from './kit.js';
import {gateLights} from './night.js';
import {gateLane} from './gate-lane.js';
import {lantern,shadeTree} from './props.js';

const {s,a,z:half,top}=gate;
const at=(u,v,h)=>[a+u,h,s+v];
const ash=0xa7a496,weather=0x575648;
const put=(b,id,x,d,y,side=-1,w=1,h=1,l=1)=>
  insert(b,id,at(x,d,y),-1,w,false,1,side*Math.PI/2,null,h,l);
function facing(b,p,q,r,t,color,rand,ring=false){
  // One of several stone faces in the sandstone scan, avoiding the copings.
  const x=rand(.011,.784),y=rand(.325,.634);
  b.use(MAT.ashlar,ring?2:1).quad(p,q,r,t,color,rand(.137,.197),rand(.056,.105),x,y);
}
function archRadius([x,r,y],h,rim=0){
  return Math.sqrt(Math.max(0,(r+rim)**2-Math.max(0,h-y)**2));
}
function courses(b,dir,far,rand){
  const rows=27,h=(top-.85)/rows,v=half*dir;
  // Mortar and dressed stone follow the intrados, including the fractional
  // blocks at the crown of each arch. Joints break every other course.
  for(let row=0;row<rows;row++){
    const left=-11.615-(row%2)*.531;
    const y=.85+row*h,high=y+h;
    // Keep the bedding at the crown from forming a triangular projection
    // into the opening. Subdivide the arc here and trim the corner stones
    // to the larger, outer curve of the voussoirs.
    const split=Array.from({length:13},(_,i)=>y+h*i/12);
    for(let strip=0;strip<4;strip++){
      const lowSide=(k,rim)=>strip===0?-topOf(k):archways[strip-1][0]+archRadius(archways[strip-1],k,rim);
      const hiSide=(k,rim)=>strip===3?topOf(k):archways[strip][0]-archRadius(archways[strip],k,rim);
      for(let j=1;j<split.length;j++){
        const l=split[j-1],t=split[j];
        b.use(MAT.grain).quad(at(lowSide(l),v,l),at(hiSide(l),v,l),at(hiSide(t),v,t),at(lowSide(t),v,t),0x3f3e39);
      }
      let x=left;
      while(x<hiSide(high)){
        const end=x+rand(.787,1.129);
        if(end>lowSide(high)+.028){
          const relief=rand(.019,.042);
          const l=y+.012,t=high-.012;
          const from=h=>Math.max(lowSide(h,.203),x+.01),to=h=>Math.min(hiSide(h,.203),end-.01);
          const x1=from(l),x2=to(l),x3=from(t),x4=to(t);
          if(x4-x3>.004){
            const d=v+dir*relief;
            let base=l;
            if(x1>=x2){
              let a=l,c=t;
              for(let q=0;q<9;q++){
                const m=(a+c)*.5;
                if(from(m)>to(m))a=m;else c=m;
              }
              base=c;
            }
            const x0=from(base),xN=to(base);
            const p=at(x0,d,base),q=at(xN,d,base),r=at(x4,d,t),u=at(x3,d,t);
            const ink=tint(0xa8a8a2,rand(.897,1.077));
            facing(b,p,q,r,u,ink,rand);
            if(!far){
              b.use(MAT.grain).quad(p,u,at(x3,v,t),at(x0,v,base),0x77796f);
              b.quad(p,q,at(xN,v,base),at(x0,v,base),0x7a786d);
              b.quad(u,r,at(x4,v,t),at(x3,v,t),0x858272);
              b.quad(q,r,at(x4,v,t),at(xN,v,base),0x77796f);
            }
          }
        }
        x=end;
      }
    }
  }
}
function marbleLamp(b,x,y,z,dir){
  const p=at(x,z,y);
  b.use(MAT.metal).pole(p,add(p,[0,0,.087*dir]),.069,.057,0x594e41,8);
  b.use(MAT.filament,9.6).pole(add(p,[0,0,.087*dir]),add(p,[0,0,.149*dir]),.046,.041,0xffb558,8);
  b.disk(...add(p,[0,0,.149*dir]),.041,0xffb558,dir,8,2);
}
function archivolt(b,dir,[x,r,base],far,rand){
  const n=x===0?27:19;
  const point=(t,depth,add=0)=>at(x-(r+add)*Math.cos(Math.PI*t),depth,base+(r+add)*Math.sin(Math.PI*t));
  const v=dir*half,front=v+dir*.182,sideWidth=x===0?.449:.294;
  const palette=()=>tint(0x756f64,rand(.701,1.15));
  for(let i=0;i<n;i++){
    const u=(i+.01)/n,e=(i+.991)/n;
    const width=sideWidth+.023*(i===(n-1)/2);
    facing(b,point(u,front),point(e,front),point(e,front,width),point(u,front,width),palette(),rand,true);
    b.use(MAT.grain).quad(point(u,front,width),point(e,front,width),point(e,v,width),point(u,v,width),weather);
    b.quad(point(u,front),point(e,front),point(e,v),point(u,v),0x696559);
    if(!far&&i%2===1){
      const [x0,y]=point((i+.5)/n,front,width*.5);
      marbleLamp(b,x0-a,y,front,dir);
    }
    if(dir>0){
      const l=i/n,h=(i+1)/n;
      b.use(MAT.grain).quad(point(l,v),point(h,v),point(h,-half),point(l,-half),tint(0x928e83,rand(.91,1.02)),.16,1.38);
    }
  }
  for(const sign of [-1,1]){
    const edge=x+sign*r,xc=edge+sign*sideWidth*.5;
    const n=Math.round((base-.85)/.426),step=(base-.85)/n;
    for(let i=0;i<n;i++){
      const y=.85+i*step;
      b.use(MAT.ashlar,2).box(...at(xc,v+dir*.083,y+step*.5),sideWidth,step-.02,.198,palette());
      if(dir>0){
        b.use(MAT.grain).panel(a+edge,y,s,2*half,step,weather,sign);
        for(let j=0;j<9;j++){
          const d1=-half+Math.max(0,(j-(i%2)*.5)*half/4),d2=Math.min(half,d1+(j===0&&i%2?.5:1)*half/4);
          if(d2>d1+.01)b.use(MAT.ashlar,3).panel(a+edge-.026*sign,y+.011,s+(d1+d2)/2,d2-d1-.019,step-.019,
            tint(0x83857f,rand(.849,1.051)),sign,.341,.168,rand(),rand());
        }
      }
    }
    if(!far){
      const count=Math.round((base-.85)/.616);
      for(let i=0;i<count;i++)marbleLamp(b,xc,.85+(i+.5)*(base-.85)/count,front-.016*dir,dir);
    }
    b.use(MAT.grain).box(...at(xc,v+dir*.112,base-.04),sideWidth+.088,.258,.1,0x928a76);
    if(dir<0&&!far){
      const beam=(z,y)=>at(edge-.098*sign,z,y);
      b.use(MAT.metal);
      for(let j=0;j<2;j++)line(b,beam(-half+.26,base-.143-j*.066),beam(half-.32,base-.143-j*.066),.026,0x454344,6);
      for(const t of [-3.42,-1.6,.18,1.91,3.63])b.box(...beam(t,base-.204),.181,.159,.049,0x625c51);
    }
  }
  if(dir>0){
    const ceiling=base+r;
    for(const sign of [-1,1]){
      const d=sign*(half-1.104);
      // Two recessed, hooded lamps per tunnel. Mounts overlap the vault.
      b.use(MAT.metal).box(...at(x,d,ceiling-.036),.262,.131,.594,0x504a41);
      b.box(...at(x,d,ceiling-.108),.288,.078,.648,0x35302a);
      b.use(MAT.lit,1.043).box(...at(x,d,ceiling-.148),.212,.034,.554,0xffe4b2);
    }
  }
}
// The west creeper starts beside the left arch. On the other side a
// longer runner climbs out of the joints and spreads over the coping.
// Attach small pairs of leaves at each node in the measured silhouette.
function creepers(b,dir,far,r){
  const node=(u,h,z,angle,size,growth)=>{
    const c=Math.cos(angle),d=Math.sin(angle),w=size*r(.39,.6);
    const sway=r(-.16,.16)*size;
    const p=at(u,z,h),q=add(p,[c*size,r(.89,1.09)*d*size,dir*r(-.024,.11)]);
    const edge=[-d*w,c*w,sway],color=tint(0xc5dc8a,r(.761,1.26)*growth);
    b.use(MAT.leaf,3).quad(add(p,edge,-1),add(p,edge),add(q,edge,.97),add(q,edge,-.97),
      tint(color,.667),.486,.489,.007,.005,color);
  };
  function branch(points,width,shade=1,density=1,recess=false){
    let prev;
    const n=points.length;
    for(let i=1;i<n;i++){
      const [x,y]=points[i-1],[X,Y]=points[i],a=Math.atan2(Y-y,X-x);
      const count=Math.ceil(Math.hypot(X-x,Y-y)*(far?4.6:12.3)*density);
      for(let j=i>1?1:0;j<=count;j++){
        const t=j/count,tip=(i-1+t)/(n-1),bend=Math.sin(t*Math.PI);
        const raw=mix(x,X,t)+bend*r(-.053,.053),h=mix(y,Y,t)+bend*r(-.067,.067);
        const keep=Math.min(6.61,topOf(h)-.54);
        const u=recess||Math.abs(raw)<=keep?raw:Math.sign(raw)*(keep+(Math.abs(raw)-keep)/4*(topOf(h)-keep-.049));
        const z=dir*((recess?gate.returnZ:half)+(h>top-(recess?.536:.185)?.26:.118)+r(.004,.038));
        const p=at(u,z,h);
        if(prev&&!far)b.use(MAT.timber).pole(prev,p,width*(1-.66*tip),width*(1-.67*tip),0x57402a,4);
        for(const side of [-1,1]){
          if(r()<.08+tip*.117)continue;
          const size=(far?.325:.257)*r(.48,1.21)*(1.31-.56*tip)*(width/.014)**.28;
          node(u,h,z,a+side*r(.25,1.44),size,shade*(.749+.44*tip));
        }
        prev=p;
      }
    }
  }
  branch([[-9.17,9.822],[-7.44,9.85],[-6.6,10.3],[-5.28,9.78],[-4.44,9.61],[-2.972,9.84],[-1.23,9.656]],.019);
  branch([[8.827,9.941],[6.91,9.76],[5.711,9.73],[5.18,10.27],[4.18,9.97],[2.092,9.943],[.94,9.58]],.016);
  for(const [x,y,h] of [[-8.19,9.91,1.03],[-6.38,10.13,1.59],[-5.26,10.63,2.2],[-3.437,9.85,1.33],[-1.69,9.734,.669],
    [.417,9.887,.72],[3.31,9.934,1.025],[4.534,9.884,2.431],[5.483,10.466,1.217],[7.618,9.657,1.005]]){
    branch([[x,y],[x+r(-.125,.176),y-.41*h],[x+r(-.183,.116),y-h]],r(.008,.019),r(.71,1.16));
  }
  if(dir>0)return;
  branch([[-10.11,1.105],[-9.94,3.17],[-10.02,4.33],[-9.554,4.899],[-9.264,5.62],[-9.497,7.551]],.024,.75);
  branch([[-9.994,4.352],[-8.967,4.207],[-8.114,4.315],[-7.53,4.342],[-7.136,4.718]],.022,.826);
  branch([[-8.079,4.29],[-8.396,5.219],[-8.201,6.04]],.013);
  branch([[-9.95,3.12],[-8.31,3.286],[-7.871,3.091]],.012);
  branch([[10.275,1.231],[10.11,3.62],[9.798,4.277],[9.146,5.258],[8.942,6.52],[8.331,7.632],[8.101,8.67],[7.464,9.733]],.032);
  branch([[9.994,3.546],[8.616,3.563],[7.547,3.242],[7.269,3.11]],.017);
  branch([[9.76,4.275],[8.514,4.63],[8.103,4.17]],.012);
  branch([[9.25,5.251],[8.489,5.445],[7.591,5.312],[6.585,5.004]],.018);
  branch([[9.022,6.045],[8.547,5.945],[7.509,6.062],[6.714,5.752],[5.411,5.608]],.016,1.148);
  branch([[9.097,5.348],[10.194,5.551],[10.443,6.871],[10.217,7.541]],.017);
  branch([[10.272,6.81],[9.188,6.618],[8.169,6.941],[7.069,6.852],[6.496,6.627]],.018,.883);
  branch([[8.334,7.718],[7.761,7.632],[6.526,7.458],[5.068,7.462]],.015,1.032);
  branch([[8.131,8.689],[8.922,8.094],[9.714,8.284],[10.338,8.132]],.014);
  branch([[8.21,8.487],[8.739,9.453],[9.901,9.345],[10.433,9.986]],.02);
  branch([[8.209,8.296],[7.336,8.444],[6.726,8.38]],.014);
  branch([[10.97,1.38],[10.267,3.916],[10.364,5.382],[9.583,6.924],[9.093,8.201],[9.934,9.751]],.035,.93,1,true);
  branch([[10.316,5.443],[9.782,5.724],[9.19,5.569],[8.447,5.948]],.019,.98,1,true);
  branch([[9.683,6.739],[10.179,7.372],[10.725,8.211]],.016,.88,1,true);
  branch([[-10.693,2.372],[-10.416,4.753],[-9.467,5.973],[-9.353,7.62],[-8.616,8.981]],.029,.78,1.23,true);
  branch([[-9.351,7.521],[-10.346,8.494],[-10.526,9.692]],.023,.74,1,true);
}
function parapet(b,dir,far){
  for(const {start,end,bays,z,base,h,w} of parapets){
    const v=dir*z,span=end-start,mid=(start+end)*.5;
    b.use(MAT.grain).box(...at(mid,v,base-.045),span+.262,.187,.431,ash);
    if(far){
      b.box(...at(mid,v,base+.589*h),span,.978*h,.259,0x969689);
      continue;
    }
    for(let i=0;i<bays;i++)put(b,'cloudrail',start+(i+.5)*w,v,base,dir,w/2.7,h);
    const x=dir>0?start:end;
    // The relief comes with one post only. Cap the open end of each run.
    b.use(MAT.grain).box(...at(x,v,base+.724*h),.237,1.383*h,.371,ash);
    b.turn(a+x,s+v,[[1.281,.154],[1.402,.166],[1.58,.141],[1.644,.083]]
      .map(([y,r])=>[base+y*h,r]),0xbdb9ab,8);
  }
  put(b,'youzhouword',0,dir*(half+gateBoard.offset),gateBoard.height,dir);
  for(const x of [-1.946,1.946]){
    b.use(MAT.metal).box(...at(x,dir*(half+.071),gateBoard.height+.604),.078,.144,.21,0x534940);
    b.box(...at(x,dir*(half+.068),gateBoard.height-.42),.147,.121,.187,0x58463c);
  }
}
function tower(b,far,cut){
  const v=-half+gateBoard.inset,h=gateBoard.name;
  put(b,'nanmen',0,v,h);
  put(b,'nanmen',0,v+.096,h,1);
  for(const dx of [-.368,.368]){
    const [,r,base]=archways[1],y=base+Math.sqrt(r*r-dx*dx);
    line(b.use(MAT.metal),at(dx,v+.048,h+.219),at(dx,v+.048,y+.024),.014,0x403b33,6);
    b.box(...at(dx,v+.048,y-.016),.089,.082,.141,0x4b4231);
  }
  cut?.('南门匾与吊杆');
  for(const t of pavilions){
    const name=t.x?(t.x<0?'西楼':'东楼'):'正楼';
    for(const [i,part] of [t,...t.roofs].entries()){
      put(b,part.id,t.x,t.d,top,-1,part.width,t.height,t.depth);
      cut?.(name+' · '+['木构','下檐','屋顶'][i]);
    }
  }
  for(const [i,{x,d,y,r,hook}] of hanging.entries()){
    lantern(b,a+x,y,s+d,r);
    const low=y+1.72*r;
    b.use(MAT.metal).post(a+x,s+d,low,hook+.031-low,.016,0x61432c);
    if(!far)b.box(...at(x,d,hook-.013),.124,.086,.092,0x7f4c2c);
    cut?.('檐灯 · '+String(i+1).padStart(2,'0'));
  }
}
function shoulder(b,dir,far){
  // The end bays turn back from the battered central wall. Close the
  // reveals and the two changes in coping height on both elevations.
  const x=y=>dir*topOf(y);
  const hi=top-.362,lo=.85;
  for(const k of [-1,1]){
    const front=k*half,back=k*gate.returnZ;
    b.use(MAT.grain).quad(at(x(lo),front,lo),at(x(lo),back,lo),at(x(top),back,top),at(x(top),front,top),0x84867e);
    const inner=dir*7.65,outer=dir*gate.wing;
    b.use(MAT.block).page(a+(inner+outer)*.5,lo,s+back,Math.abs(outer-inner),hi-lo,
      0x9c9b91,-k,4,23);
    if(!far){
      for(let i=0;i<25;i++){
        const y=lo+i*(hi-lo)/25;
        const p=at(x(y),front,y),q=at(x(y),back,y);
        line(b.use(MAT.grain),p,q,.014,0x555952,4);
      }
    }
    b.use(MAT.grain).box(...at(dir*7.677,(front+back)*.5,top-.043),.317,.194,half-gate.returnZ+.081,ash);
    b.box(...at(dir*7.677,(front+back)*.5,top+.456),.201,.902,half-gate.returnZ,0x99988c);
    b.box(...at(dir*7.677,(front+back)*.5,top+.931),.288,.132,half-gate.returnZ+.143,ash);
  }
  b.use(MAT.grain).box(...at(dir*9.042,0,hi-.142),3.539,.281,gate.returnZ*2+.02,0x85857b);
  // A low stone platform carries the two timber supports at the return.
  b.box(...at(dir*8.812,0,hi+.177),3.66,.364,5.183,0x8e8a7b);
}
function topiary(b,r,u,v,size,far){
  const x=a+u,z=s+v;
  b.use(MAT.grain);
  b.box(x,1.18,z,1.293,.443,1.212,0x655d4b);
  b.box(x,1.436,z,1.369,.127,1.317,0x6a5e4c);
  b.box(x,1.51,z,1.127,.073,1.038,0x393629);
  for(const k of [-1,1])b.box(x+k*.487,.969,z,.209,.176,1.082,0x504638);
  let origin=at(u,v,1.497);
  for(let i=0;i<6;i++){
    const pivot=add(origin,[size*r(-.12,.102),size*r(.119,.18),size*r(-.091,.113)]);
    b.use(MAT.timber).pole(origin,pivot,(.041-.004*i)*size,(.037-.004*i)*size,0x594737,8);
    for(let j=0;j<2;j++){
      const angle=i*2.399+j*2.97,span=size*(.48-.071*i);
      const tip=add(pivot,[span*Math.cos(angle),size*.103,span*Math.sin(angle)]);
      b.use(MAT.timber).pole(pivot,tip,.038,.02,0x534331,6);
      const l=size*(.281-.025*i);
      for(let t=0;t<(far?3:10);t++){
        const u=t*2.39996,dx=r(.1,.52)*l;
        const base=add(tip,[Math.cos(u)*dx,r(-.056,.03),Math.sin(u)*dx]);
        b.use(MAT.timber).pole(tip,base,.021,.017,0x544330,5);
        spray(b,base,3,u,r(.49,.93)*l,l*r(.211,.46),tint(0xa2bc82,r(.79,1.13)),r(.11,.25));
      }
    }
    origin=pivot;
  }
}
function wing(b,r,dir,far){
  // The walk from the avenue turns into a paved forecourt. On the west are
  // low projecting timber shops. A planted slope bounds the other side.
  if(dir<0){
    for(const [v,d] of [[-12.09,13.8],[-25.94,13.83],[-37.79,9.75]]){
      const x=a-18.36,z=s+v,high=5.81+(d<10?3.18:0);
      b.use(MAT.timber).box(x-4.52,high/2+.36,z,8.84,high-.65,d,0x5a402d);
      const bays=Math.round(d/2.31),w=d/bays;
      for(let i=0;i<bays;i++){
        const dz=z-d/2+(i+.5)*w;
        b.use(MAT.timber).box(x,2.816,dz-w/2,.27,3.83,.233,0x563421);
        b.box(x+.035,1.313,dz,.187,.736,w-.27,0x956344);
        b.use(MAT.glass,.112).panel(x+.011,1.701,dz,w-.23,1.821,0x243734,-1);
        for(const h of [1.66,2.967,3.577,4.24])b.use(MAT.timber).box(x+.131,h,dz,.136,.086,w,0x915732);
        if(!far)for(let j=-4;j<=4;j++)b.box(x+.104,2.557,dz+j*w/10,.073,1.84,.041,0x834120);
        if(i%2===0){
          lantern(b,x+1.079,3.552,dz-w/2,.313);
          b.use(MAT.metal).post(x+1.079,dz-w/2,4.089,.318,.014,0x674934);
        }
        b.use(MAT.timber).box(x+.47,4.43,dz-w/2,2.84,.167,.161,0x643523);
        if(i%2===1)b.post(x+1.35,dz+w/2,.93,3.516,.118,0x704329);
      }
      for(const sign of [-1,1]){
        const p=x-4.27;
        b.use(MAT.roof).quad([p+sign*6.76,high-.82,z-d/2],[p+sign*6.76,high-.82,z+d/2],
          [p,high+2,z+d/2],[p,high+2,z-d/2],0x53564c,d*.521,3.1);
        b.use(MAT.timber).box(p+sign*6.67,high-.898,z,.24,.226,d,0x443022);
        b.box(p,high+2,z,.37,.29,d,weather);
      }
      b.use(MAT.roof).quad([x+2.43,4.576,z-d/2],[x+2.43,4.576,z+d/2],[x-.1,5.46,z+d/2],[x-.1,5.46,z-d/2],0x434744,d*.394,1.31);
      b.use(MAT.timber).box(x+2.46,4.552,z,.169,.246,d,0x522e22);
      for(let i=0;i<2;i++)b.use(MAT.grain).box(x+.91,.946+i*.12,z,2.691-i*.645,.145,d,0x78756b);
    }
  }else{
    for(const [u,z,h] of [[28,-12,7.36],[25,-28,6.52],[27,-43,6.26]]){
      b.use(MAT.wall).box(...at(u,z,h/2),17,h,17,0x645e48);
      b.use(MAT.grain).box(...at(u-9.28,z,1.26),1,.734,17,ash);
      b.box(...at(u-9.28,z,1.649),1.048,.118,17,0xb0a697);
      for(let i=0;i<14;i++){
        const p=at(u-r(6.81,9.13),z+r(-7.9,7.9),1.745);
        const size=r(.94,2.387);
        leaves(b,r,p,size,far?4:11,7,[.73,.87,.413]);
        if(i%2===1)shadeTree(b,r,p[0]-.38,p[2],r(6.9,12.4),far);
      }
    }
    for(let i=0;i<6;i++){
      const p=at(14.758+r(.03,1.13),-4.96-i*1.429,1.34);
      leaves(b,r,p,r(1.35,2.19),9,7,[.66,.798,.42]);
    }
  }
  // Tapered shoulders and crenellated return wall.
  b.use(MAT.grain).box(...at(dir*23.7,0,4.718),25.92,9.42,gate.returnZ*2-.054,0x928f81);
  for(const k of [-1,1]){
    for(let j=0;j<9;j++){
      b.box(...at(dir*(11.928+2.39*j),k*2.54,9.837),1.269,.932,1.371,0x96938a);
      b.box(...at(dir*(11.928+2.39*j),k*2.54,10.376),1.39,.126,1.479,ash);
    }
    b.box(...at(dir*23.71,k*2.64,9.362),25.91,.317,1.371,0x77756a);
    b.use(MAT.block).page(a+dir*23.731,.91,s+k*gate.returnZ,25.93,8.317,0x908879,-k,27,25);
    b.use(MAT.grain);
  }
  for(let k=0;k<7;k++){
    const u=dir*(16.57+r(1.5,12.63)),v=r(-9,-4);
    shadeTree(b,r,a+u,s+v,r(7,12.4),far);
  }
  if(dir<0)for(const [x,v,h] of [[-14.84,-4.66,14.17],[-15.741,-7.516,12.63],[-12.978,-4.16,9.562]]){
    // The crown frames the western end of the parapet. The low, long
    // branches of the riverbank variety would reach the central tunnel.
    riversideTree(b,rng(19477+Math.round(x*101)),a+x,s+v,h,far,-1,1);
  }
  topiary(b,rng(3540+dir),dir*9.051,-5.81,dir>0?2.716:2.412,far);
}
export function oldGate({b,wet,far,mark}){
  // The optional authoring callback records face ranges in the original
  // shared batches. It never changes the runtime geometry or draw count.
  const cut=mark?name=>mark('gate',name):null;
  const rand=rng(1981172);
  b.rigid(s,half);
  // The near end of the existing square is exactly level .9. Continue it
  // through the arches, with an unbroken paved surface and no covered road.
  for(let i=court;i< -157;i+=2){
    const end=Math.min(-157,i+2);
    wet.use(PAVE.court).flat(a,.918,(i+end)*.5,85,end-i,0x9c9a8f);
    for(const u of [-13.424,13.424]){
      wet.use(PAVE.court).flat(a+u,.923,(i+end)*.5,.32,end-i,0x605e54);
    }
  }
  cut?.('门前场地');
  for(const dir of [-1,1]){
    const face=dir<0?'城外 · ':'城内 · ';
    courses(b,dir,far,rand);
    cut?.(face+'砌石');
    for(const arch of archways){
      archivolt(b,dir,arch,far,rand);
      cut?.(face+(arch[0]<0?'西券':arch[0]>0?'东券':'中券'));
    }
    parapet(b,dir,far);
    cut?.(face+'石栏与匾');
    shoulder(b,dir,far);
    cut?.(face+'侧墙');
    creepers(b,dir,far,rand);
    cut?.(face+'藤蔓');
    wing(b,rand,dir,far);
    cut?.(dir<0?'西侧街角与树木':'东侧山坡与树木');
  }
  b.use(MAT.grain).box(...at(0,0,top-.151),gate.edge*2,.298,half*2-.028,0x767368);
  cut?.('楼台');
  if(!far)for(const [u,type,theta] of castings){
    insert(b,'bronze'+type,at(u,-5.193,.929),-1,1.04,false,1,-Math.PI*.5+theta,null,1.067,1.04);
  }
  cut?.('门前群像');
  tower(b,far,cut);
  gateLane(b,wet,far,cut);
  if(!far)gateLights(b);
  cut?.('夜景灯具');
  b.rigid();
}

