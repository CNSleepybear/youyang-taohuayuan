import {mix} from '../dayou/mesh.js';
import {MAT,tint} from './mesh.js';
import {sign} from './signs.js';
import {insert} from './kit.js';

const pale=0xc8c0b3,limestone=0xb7aa9a;

// Carved fan: narrow bands on the surface of the stone, not a painted box.
// Two thin bevel faces meet on each blade. The ends taper to zero depth.
function flower(b,at,inward,t,width){
  const offset=(along,y,depth)=>{
    const p=at(t+along/width,y);
    p[0]+=depth*inward;
    return p;
  };
  const stroke=(point,w,c,n=6)=>{
    for(let i=0;i<n;i++){
      const section=(j,k)=>{
        const f=j/n,v=point(f);
        const u=point(f+.014),x=u[0]-v[0],y=u[1]-v[1];
        const r=w*Math.sin(f*Math.PI)**.683/Math.hypot(x,y);
        return offset(v[0]+k*y*r,v[1]-k*x*r,k===0?.091:.074);
      };
      for(const side of [-1,1])b.use(MAT.coping).quad(section(i,0),section(i,side),
        section(i+1,side),section(i+1,0),side===1?c:0xa49785,.08,.05);
    }
  };
  for(const k of [-1,1]){
    stroke(f=>[k*(.003+f*.563),.383+.115*Math.sin(5.02*f)+.281*f],.018,0xd6c6b3,9);
    stroke(f=>[k*(.006+f*.349),.391-.097*f+.056*Math.sin(f*5.6)],.028,0xddd4be,8);
    stroke(f=>[k*(.007+.179*f),.396+.264*f+.029*Math.sin(6.48*f)],.029,0xd7c9b1,7);
  }
  stroke(f=>[.007*Math.sin(f*6.28),.383+.312*f],.043,0xe2d9c4);
  stroke(f=>[.014*Math.sin(f*3.97),.266+.148*f],.017,0xc3b5a4,4);
}

// Alternating pierced bays and floral panels observed along the river.
// Upright width and openings have a world-space rhythm irrespective of
// where a block boundary splits the parapet.
export function pierced(b,p,q,far=false,cross=null){
  const dist=Math.hypot(p[0]-q[0],p[2]-q[2]);
  if(dist<.004)return;
  const at=(u,h)=>[mix(p[0],q[0],u),p[1]+h,mix(p[2],q[2],u)];
  const slab=(l,h,y,w,d,color,bevel=0)=>b.use(MAT.coping).beam(at(l,y),at(h,y),w,d,color,undefined,bevel);
  const n=cross?11:Math.max(1,Math.round(dist/2.33)),step=dist/n;
  const direction=p[0]<42?-1:1;
  const shade=tint(limestone,.968+.031*Math.sin(.748*p[2]));
  slab(0,1,.082,.314,.168,0x979184);
  slab(0,1,1.016,.196,.158,pale,far?0:.018);
  for(let i=0;i<n;i++){
    const left=i/n,right=(i+1)/n,l=left+.113/dist,r=right-.113/dist;
    const mid=(i+.5)/n;
    if(step<.45){slab(left,right,.528,.151,.796,shade);continue}
    const position=at(mid,.38);
    const plaque=cross&&i===5;
    const solid=plaque||step<1.111||(cross?i%2===1:Math.floor(position[2]/2.506)%2===0);
    if(solid){
      slab(l,r,.484,plaque?.191:.144,.614,shade,far?0:.011);
      slab(l,r,.785,.178,.073,pale);
      if(!far){
        slab(l,r,.204,.179,.072,0xa99d8c);
        for(const u of [l,r])b.use(MAT.coping).beam(at(u,.17),at(u,.994),.139,.161,pale);
        if(plaque){
          for(const side of [-1,1]){
            const [a,y,s]=at(mid,.241);
            sign(b,'石刻'+cross.name,[a,y,s+side*.105],1.758,.481,-side,true,.127);
          }
        }else if(!cross&&step>1.8)flower(b,at,direction,mid,dist);
      }
    }else{
      const count=far?4:Math.max(3,Math.round(step/.293));
      for(let j=1;j<count;j++){
        const u=(i+j/count)/n;
        b.use(MAT.coping).beam(at(u,.136),at(u,.971),far?.121:.09,.112,shade);
      }
      if(!far)slab(l,r,.184,.184,.076,pale);
    }
    b.use(MAT.coping).beam(at(left,.038),at(left,1.181),.223,.229,pale,undefined,far?0:.014);
    if(!far){
      const [x,,s]=at(left,0);
      b.use(MAT.coping).turn(x,s,[[p[1]+1.146,.149],[p[1]+1.189,.147],
        [p[1]+1.216,.123],[p[1]+1.234,.012],[p[1]+1.234,0]],pale,8);
      b.use(MAT.coping).beam(at(left,.961),at(left,1.083),.243,.256,limestone);
    }
  }
}
export const springRail=s=>s> -1265||s< -2268;
export function flatBridge({b,far},cross,side){
  const {s,id}=cross,edge=s+side*7;
  pierced(b,[30.4,.9,edge],[53.6,.9,edge],far,cross);
  const tone=id===6||id===7?0x979991:0xb3a88f;
  b.use(MAT.waterStone).box(42,.161,edge-side*.09,23.43,1.193,.369,tone);
  b.use(MAT.coping).box(42,.794,edge+side*.012,23.44,.219,.469,0xada89f);
  b.use(MAT.metal).box(42,-.364,edge-side*.039,23.37,.245,.422,0x5c5e56);
  b.use(MAT.grain).box(42,-.563,edge-side*.116,23.239,.265,.392,0x72746c);
  if(!far){
    for(const k of [-1,1]){
      const x=42+k*11.609;
      b.use(MAT.coping).box(x,1.51,edge,.508,1.239,.491,pale);
      b.box(x,2.149,edge,.583,.111,.561,limestone);
      b.use(MAT.grain).box(x,1.054,edge,.582,.302,.569,0x9d988e);
    }
    b.use(MAT.metal).pole([30,.197,edge+side*.284],[54,.197,edge+side*.284],.057,.057,0x424c4c,7);
    for(let i=0;i<14;i++){
      b.use(MAT.metal).box(30.56+1.729*i,.126,edge+side*.244,.066,.181,.293,0x605c51);
    }
    if(id===8||id===2||id===9){
      for(const x of [31.71,52.29]){
        b.rigid(edge,1.1);
        insert(b,'scrolllamp',[x,.912,edge],1,1,false,.88,-Math.PI/2);
        b.rigid();
      }
    }
  }
  const radius=id===5?.658:.511;
  b.use(MAT.rail).post(42,edge-side*.271,-3.793,3.579,radius,0xaaa397,radius,12);
  b.use(MAT.coping).box(42,-.692,edge-side*.471,1.746,.471,1.883,0x999581);
  if(side===1){
    b.use(MAT.rail).box(42,-2.044,s,radius*1.951,3.476,13.603,0xb1ac9c);
    b.use(MAT.grain).box(42,-.681,s,1.764,.562,14.033,0x8d897b);
    for(const k of [-1,1]){
      b.use(MAT.grain).box(42+k*5.87,-.453,s,10.913,.301,11.126,0x48483e);
      if(!far)for(let i=-2;i<=2;i++){
        b.use(MAT.grain).box(42+5.77*k,-.661,s+i*2.431,11.129,.226,.359,0x635e54);
      }
    }
  }
}

