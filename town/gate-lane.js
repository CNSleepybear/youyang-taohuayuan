// The arcade behind the gate is deliberately short. Leave all three
// portals in line with an open path and keep the square visible ahead.
import {rng} from '../dayou/mesh.js';
import {gate,gateShops,gateStands,teaStation} from './gate-plan.js';
import {MAT,PAVE,line,tint} from './mesh.js';
import {insert} from './kit.js';
import {lantern,shadeTree} from './props.js';
import {spray} from './canopy.js';
import {sign} from './signs.js';
import {source} from './night.js';

const at=(x,d,h)=>[gate.a+x,h,gate.s+d];
const timber=0x6e3a24,rail=0x91482e,stain=0x3f251c,ash=0x898479;
const tray=(b,id,p,side=-1,w=1)=>insert(b,id,p,-1,w,false,1,side*Math.PI/2);
const honey=[1,.496,.161];

// The unattended oiltea kit includes a resting ladle. This stall has a
// working cook. Select only its metal shaft and high wooden handle, keeping
// both pot grips, the worktop and all six bowls in place. Never mutate the
// packed part shared by other shops. See breakfast() in tools/retail.py.
export function staffedTea(kit){
  const part=kit.get('oiltea'),v=part.verts.slice(),tri=part.indices;
  const keep=[];
  for(let j=0;j<tri.length;j+=3){
    const i=8*tri[j],x=v[i],z=v[i+2],k=v[i+3];
    if(x>-.26&&x<.2&&z>1.01&&(k===MAT.timber||k===MAT.metal&&(x<-.08||z>1.2)))continue;
    keep.push(tri[j],tri[j+1],tri[j+2]);
  }
  // Fill the flared wok to the sweep of the animated ladle.
  for(let i=0;i<v.length;i+=8){
    if(v[i+3]!==MAT.paint||v[i+2]<1.02||v[i+2]>1.06||v[i]>-.08)continue;
    v[i]=teaStation.x+(v[i]-teaStation.x)*1.082;
    v[i+1]*=1.082;
    v[i+2]+=teaStation.fill-teaStation.base-1.05;
  }
  return {verts:v,indices:new Uint16Array(keep)};
}

function fabricStand(b,t,far){
  const {x,d,w,l,id,cloth}=t;
  const frame=0x815136;
  const p=(u,v,h)=>at(x+u,d+v,h);
  const post=w-.084,leg=l-.117,cap=3.312,high=cap+.547;
  const width=w+.43,depth=l+.314;
  for(const side of [-1,1]){
    b.use(MAT.timber);
    for(const k of [-1,1]){
      const u=k*post,v=side*leg;
      b.box(...p(u,v,(cap+.9)/2),.091,cap-.9,.091,frame);
      b.box(...p(u,v,1.016),.128,.222,.128,stain);
      if(!far)line(b,p(u,v,cap-.38),p(u-.345*k,v,cap),.043,rail,5);
    }
    b.box(...p(0,side*leg,cap-.013),2*width-.051,.122,.114,frame);
    b.box(...p(side*post,0,cap-.043),.093,.118,2*depth-.045,frame);
    line(b,p(0,side*leg,high-.051),p(0,side*leg,cap),.046,frame,6);
    const fabric=(u,v,h)=>p(u*width,v*depth,high-(high-cap)*Math.abs(u)-.061*Math.sin(Math.PI*Math.abs(u))+h);
    b.use(MAT.cloth);
    for(let i=0;i<5;i++){
      const u=side*i/5,next=side*(i+1)/5;
      b.quad(fabric(u,-1,0),fabric(next,-1,0),fabric(next,1,0),fabric(u,1,0),tint(cloth,.97+.044*(i%2)),.3,2.7);
    }
    for(let i=0;i<12;i++){
      const v=i/6-1;
      b.quad(fabric(side,v,0),fabric(side,v,-.19),fabric(side,v+1/6,-.19),fabric(side,v+1/6,0),cloth,.21,.19);
      b.quad(fabric(side,v,-.16),fabric(side,v,-.177),fabric(side,v+1/6,-.177),fabric(side,v+1/6,-.16),0xd2b889);
    }
    b.quad(p(-width,side*depth,cap),p(width,side*depth,cap),
      p(width,side*depth,cap-.21),p(-width,side*depth,cap-.21),cloth,2.788,.21);
    for(const k of [-1,1])for(let j=0;j<5;j++){
      const u=k*j/5,v=k*(j+1)/5;
      b.quad(p(u*width,side*depth,cap),fabric(u,side,0),fabric(v,side,0),p(v*width,side*depth,cap),cloth,.25,.47);
    }
    b.use(MAT.timber).box(...p(0,side*leg,1.34),post*2,.861,.064,timber);
    b.box(...p(0,side*leg,1.776),post*2+.089,.072,.122,rail);
    b.use(MAT.cloth).page(...p(0,side*(leg+.046),1.018),post*2-.032,.64,cloth,-side);
    if(!far)for(let j=-4;j<=4;j++){
      const u=j*.181,v=side*(leg+.052);
      b.use(MAT.cloth).quad(p(u-.079,v,1.38),p(u,v,1.497),p(u+.079,v,1.38),p(u,v,1.267),0xcdad76);
      b.quad(p(u-.043,v+.002*side,1.38),p(u,v+.002*side,1.461),p(u+.043,v+.002*side,1.38),p(u,v+.002*side,1.303),cloth);
    }
  }
  b.use(MAT.timber).box(...p(0,0,high-.075),.102,.092,depth*2-.055,frame);
  b.box(...p(0,-leg,3.073),1.471,.451,.096,stain);
  sign(b,id==='oiltea'?'土家油茶汤':'早点',p(0,-leg-.054,2.887),1.392,.373,1,true,.371);
  // A work light carried by the cross bar, shielded by the front board.
  b.use(MAT.metal).box(...p(0,-leg+.117,3.191),.744,.137,.21,0x604336);
  b.use(MAT.lit,1.18).box(...p(0,-leg+.133,3.105),.627,.042,.147,0xffcd73);
  if(!far){
    const kettle=id==='oiltea';
    tray(b,kettle?staffedTea(b.kit):id,p(0,teaStation.d,teaStation.base));
    b.use(MAT.timber).box(...p(0,.765,1.281),1.713,.742,.392,timber);
    b.box(...p(0,.765,1.684),1.78,.083,.429,frame);
    if(id==='oiltea')tray(b,'bowls',p(.027,.752,1.722),1,.879);
    else insert(b,'wicker',p(0,.756,1.722),-1,.852,false,1,Math.PI/2,null,.753,.86);
    // Keep the small animated plume at the surface of the actual vessel.
    const u=kettle?teaStation.x:-.281;
    const [a,y,s]=p(u,teaStation.d,kettle?teaStation.fill+.01:2.227);
    b.pots.push([a+b.anchor.x,s,y,kettle?.564:.473,kettle?.122:.153,9]);
    source(b,p(0,-leg+.17,2.965),4.17,honey,4.086,[0,-1,.32],.462,.193);
  }
}

function streetShop(b,t,far,r){
  const {x,d,w,l,h}=t,side=Math.sign(x),p=(u,v,y)=>at(x+u,d+v,y);
  const tall=h>6;
  const beam=(u,v,y,du,dv,dy,ink=timber)=>b.use(MAT.timber).box(...p(u,v,y),du,dy,dv,ink);
  b.use(MAT.grain).box(...p(0,0,1.112),2*w,.391,2*l,ash);
  b.use(MAT.roughcast).box(...p(0,0,(1.258+h)*.5),w*2-.367,h-1.258,l*2-.376,tall?0xc3ad91:0xddd0aa);
  for(const k of [-1,1]){
    for(const y of [1.33,3.714,4.324,h-.057]){
      beam(0,k*(l-.134),y,2*w-.03,.222,.181);
      beam(k*(w-.134),0,y,.222,2*l-.03,.181);
    }
    for(let j=0;j<=4;j++){
      const u=(w-.122)*(j*.5-1),v=k*(l-.123);
      beam(u,v,(h+1.282)*.5,.208,.202,h-1.258,j===2?rail:timber);
      if(!j)continue;
      const n=(w-.122)/2-.18,c=u-(w-.122)*.25;
      for(const [y,dy] of tall?[[1.383,2.368],[4.803,1.882]]:[[1.391,2.299]]){
        b.use(MAT.glass,r(.037,.195)).page(...p(c,k*(l-.14),y),n,dy,0x2b251f,-k);
        const strips=far?4:9;
        for(let i=1;i<strips;i++)beam(c+(i/strips-.5)*n,k*(l-.091),y+dy/2,.037,.077,dy,0x874323);
        for(const f of [.04,.618,.707,.934])beam(c,k*(l-.071),y+dy*f,n,.091,.074,rail);
        if(!far&&y<2){
          for(let j=0;j<5;j++)beam(c+(j-2)*n/5,k*(l-.072),y+.391,n/5-.012,.08,.777,tint(timber,r(.841,1.174)));
        }
      }
    }
    // Three turned bays facing the lane.
    const u=k*(w-.122),n=(2*l-.244)/3;
    for(let j=0;j<=3;j++){
      const v=-l+.122+j*n;
      if(j&&j<3)beam(u,v,(h+1.282)*.5,.208,.191,h-1.247,rail);
      if(!j)continue;
      for(const [y,dy] of tall?[[1.372,2.326],[4.859,1.771]]:[[1.393,2.255]]){
        b.use(MAT.glass,r(.064,.175)).panel(...p(u,v-n/2,y),n-.165,dy,0x2b2928,-k);
        const panes=far?4:10;
        for(let i=1;i<panes;i++)beam(k*(w-.061),v-n*i/panes,y+dy*.5,.057,.039,dy,timber);
        for(const f of [.038,.651,.933])beam(k*(w-.074),v-n/2,y+dy*f,.088,n-.174,.069,rail);
        if(y<2)beam(k*(w-.063),v-n/2,1.758,.095,n-.196,.802,0x72462a);
      }
    }
    const eave=l+.566,span=w+.645,edge=h-.176,ridge=h+1.492;
    const lip=(u,y=0)=>p(u,k*eave,edge+y);
    b.use(MAT.roof).quad(lip(-span),lip(span),p(span,0,ridge),p(-span,0,ridge),0x42433e,span,3.2);
    beam(0,k*eave,edge-.081,2*span,.148,.166,stain);
    if(!far)for(let j=-23;j<=23;j++){
      const u=span*j/23;
      line(b.use(MAT.grain),lip(u),p(u,0,ridge),.052,r()>.65?0x545452:0x484b46,6);
      if(j%3===0)line(b.use(MAT.timber),lip(u,-.115),p(u,0,ridge-.129),.087,timber,6);
    }
    for(const u of [-w+.137,w-.137]){
      b.use(MAT.timber).quad(p(u,0,ridge-.009),p(u,k*l,h+.079),p(u,k*l,h-.093),p(u,0,h-.092),stain);
      line(b,p(u,k*eave,edge-.12),p(u,0,ridge-.127),.133,rail,6);
    }
  }
  beam(0,0,h+1.543,2*w+1.465,.28,.175,stain);
  // Cross-braced rain canopy above the display. The street stays clear
  // of its supports below head height.
  const wall=-side*(w-.11),lip=-side*(w+1.339),len=l-.013;
  b.use(MAT.roof).quad(p(wall,-len,4.391),p(wall,len,4.391),p(lip,len,3.779),p(lip,-len,3.779),0x434842,3.95,1.12);
  beam(lip,0,3.724,.151,l*2+.127,.167,stain);
  for(let i=-3;i<=3;i++){
    const v=i*len/3;
    line(b.use(MAT.timber),p(wall,v,4.301),p(lip,v,3.668),.075,timber,6);
    if(i%2===0)continue;
    beam((wall+lip)/2,v,3.679,1.547,.111,.117,rail);
    line(b,p(wall,v,3.104),p(lip+.47*side,v,3.68),.064,timber,6);
  }
  for(const k of [-1,1]){
    const v=k*len;
    lantern(b,gate.a+x+lip,3.211,gate.s+d+v,.252);
    b.use(MAT.metal).post(gate.a+x+lip,gate.s+d+v,3.643,.091,.018,stain);
    if(!far)source(b,p(lip,v,3.035),2.117,honey,3.847);
  }
  beam(lip+side*.073,0,3.419,.142,2.771,.529,stain);
  sign(b,tall?'武陵土特产':'布艺店',p(lip-side*.012,0,3.19),2.673,.451,side,false,.318);
  if(!far){
    const u=-side*(w-.016);
    if(tall){
      const vase=p(u-side*.079,.943,.919);
      insert(b,'whitepot',vase,side);
      b.use(MAT.grain).disk(vase[0],1.956,vase[2],.204,0x312519,1,12,1);
      const leaf=rng(218);
      for(let i=0;i<24;i++){
        const t=i*2.4,h=leaf(.23,.72),v=leaf(.083,.348);
        const tip=[vase[0]+v*Math.cos(t),1.89+h,vase[2]+v*Math.sin(t)];
        line(b.use(MAT.timber),[vase[0],1.87,vase[2]],tip,.012,0x465037,5);
        spray(b,tip,3,t,.24,.097,tint(0x86a657,leaf(.68,1.19)),.172);
      }
      insert(b,'bouquets',p(u,-1.074,.918),side,1,false,1,0,null,1,.76);
    }else{
      for(let j=0;j<10;j++){
        const z=-1.87+j*.411,drop=r(1.237,1.716),ink=[0x33495e,0x944d39,0x917a5a,0x465e54][j%4];
        b.use(MAT.cloth).box(...p(u-side*.093,z,2.93-drop*.5),.046,drop,.389,ink);
        for(const h of [.197,.289])b.box(...p(u-side*.118,z,2.93-drop+h),.009,.029,.389,0xd7ba7c);
      }
      beam(u-side*.082,0,2.948,.072,4.296,.081);
      for(const k of [-1,1])beam(u,k*2.091,2.93,.282,.065,.082);
    }
  }
}

function returnWall(b,side){
  // Exposed end wall of the existing three-storey house on the square.
  const x=side*(23.2-5.64),mid=10;
  for(let j=-1;j<=1;j++){
    const z=mid+j*2.852;
    b.use(MAT.timber).box(...at(x-side*.057,z,6.137),.166,10.462,.179,timber);
  }
  for(let y of [1.028,4.323,7.774,11.175]){
    b.use(MAT.timber).box(...at(x-side*.061,mid,y),.224,.166,6.334,stain);
    if(y>10)continue;
    for(const k of [-1,1]){
      const z=mid+k*1.418;
      b.use(MAT.glass,.068).panel(...at(x-side*.05,z,y+1.135),1.667,1.419,0x293135,side);
      for(const v of [1.111,2.236,2.56])b.use(MAT.timber).box(...at(x-side*.103,z,y+v),.108,.085,1.747,timber);
      for(let j=-4;j<=4;j++)b.box(...at(x-side*.092,z+j*.202,y+1.83),.08,1.44,.052,rail);
    }
  }
}
export function gateLane(b,wet,far,cut){
  const paint=rng(71259);
  for(const k of [-1,1]){
    returnWall(b,k);
    // Enclose the far corners of the square outside the walking lanes.
    const r=rng(43381+6*k);
    for(const [x,d,h] of [[17.587,18.181,6.881],[22.341,20.725,9.81],[26.47,16.94,8.76]]){
      const p=at(k*x,d,1.143);
      b.use(MAT.grain).box(...p,1.549,.581,1.712,ash);
      b.box(...at(k*x,d,1.437),1.632,.122,1.804,0xb0a896);
      b.box(...at(k*x,d,1.51),1.354,.059,1.493,0x504636);
      shadeTree(b,r,p[0],p[2],h,far,false,1.52);
    }
  }
  cut?.('广场 · 墙角与花坛');
  for(const t of gateShops){
    streetShop(b,t,far,paint);
    cut?.(t.x<0?'广场 · 特产铺':'广场 · 布艺店');
  }
  for(const t of gateStands){
    fabricStand(b,t,far);
    cut?.(t.id==='oiltea'?'广场 · 油茶摊':'广场 · 早点摊');
  }
  // A continuous dark inlay meets the two existing bands in the square.
  for(const k of [-1,1])wet.use(PAVE.court).flat(gate.a+k*3.76,.9225,gate.s+10.896,.294,10.208,0x726c60);
  for(const [d,width,tone] of [[15.477,.324,0x7b776c],[15.783,.248,0x514f46],[15.955,.089,0x706d62]]){
    wet.use(PAVE.court).flat(gate.a,.924,gate.s+d,34.39,width,tone);
  }
  for(let i=-27;i<=27;i++){
    const x=i*.594;
    b.use(MAT.metal).box(...at(x,15.783,.922),.582,.014,.201,0x4c4941);
    if(!far)for(let j=-3;j<=3;j++)b.box(...at(x+j*.077,15.783,.931),.04,.006,.153,0x201f1a);
  }
  cut?.('广场 · 石带与沟盖');
}
