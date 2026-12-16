import {mix} from '../dayou/mesh.js';
import {MAT,line} from './mesh.js';
import {stairX,deckPlan,top} from './overpass-plan.js';
import {tile,sign} from './signs.js';

const rail=0xbfc1b9,step=0xbebcaf,steel=0x59635f;
function railing(b,at,n,far){
  b.use(MAT.metal);
  for(const h of far?[1.132]:[.161,.946,1.135]){
    const r=h>1?.041:.026;
    line(b,at(0,h),at(1,h),r,h>1?rail:steel,far?4:7);
  }
  for(let i=0;i<=n;i++){
    const t=i/n;
    b.beam(at(t,.0),at(t,1.133),.065,.066,steel);
    if(!far){
      b.beam(at(t,.014),at(t,.068),.127,.133,0x737a74);
      if(i<n)for(let j=1;j<=7;j++){
        const v=(i+j/8)/n;
        b.beam(at(v,.157),at(v,.941),.024,.031,rail);
      }
    }
  }
}
function flight(b,plan,side,dir,far,structure){
  const {s:z,road,r,stages}=plan,a=road+side*stairX;
  // Three flights and two rests (two flights at the narrow school). The
  // treads, supports and railings use exactly the same breakpoints as the
  // walker's smoothed rise. The non-slip nosing stays on the top of the step.
  for(const stage of stages){
    const {start,end,y0,y1,n}=stage;
    const at=(t,h=0,x=0)=>[a+x,mix(y0,y1,t)+h,z+dir*mix(start,end,t)];
    b.use(MAT.metal).beam(at(0,-.171),at(1,-.171),2*r,.251,structure);
    for(const k of [-1,1]){
      const x=k*r;
      b.use(MAT.metal).beam(at(0,-.111,x),at(1,-.111,x),.078,.369,structure);
      railing(b,(t,h)=>at(t,h,x),n?Math.ceil(n/3):1,far);
      if(!far){
        for(let i=0;i<=(n||3);i+=2){
          const [u,h,s]=at(i/(n||3),-.117,x+.042*k);
          b.disk(u,h,s,.024,0x5b6868,k,7);
        }
        line(b,at(0,.761,x-.078*k),at(1,.761,x-.078*k),.024,rail,6);
      }
    }
    if(n){
      if(far)continue;
      const tread=(start-end)/n,rise=(y1-y0)/n;
      for(let i=0;i<n;i++){
        const t=(i+.5)/n;
        b.use(MAT.coping,1).box(...at(t,-.023),r*2-.068,rise+.046,tread+.002,step);
        // Wrap the non-slip strip down the front edge. Only the return
        // is visible on the upper flights when seen from street level.
        const lip=.049,centre=t-.5/n+(lip*.5-.004)/(start-end);
        b.use(MAT.metal).box(...at(centre,rise*.5-.008),r*2-.118,.028,lip,i===0?0xbd8f4c:0x777a72);
      }
    }else{
      b.use(MAT.coping,1).box(...at(.5,-.064),2*r-.051,.128,start-end,0xb7b5a7);
      const s=at(.5)[2],h=y0-.312;
      b.use(MAT.fascia).box(a,(h+.77)*.5,s,.828,h-.77,.846,0xaba9a3);
      b.use(MAT.grain).box(a,h-.172,s,1.511,.31,1.151,0xc4bdb2);
      b.box(a,1.066,s,1.041,.379,1.047,0x777573);
    }
  }
}

function maintenance(b,plan,side,dir){
  const a=plan.road+side*stairX,z=plan.s;
  const p=(u,h,w=0)=>[a+side*w,h,z+dir*u];
  // A small stucco cupboard between the top landing and its first pier.
  b.use(MAT.porcelain).box(...p(3.201,2.32),1.462,2.914,4.706,0xc8c6ba);
  b.use(MAT.grain).box(...p(3.194,1.07),1.491,.423,4.743,0x655e55);
  b.use(MAT.grain).box(...p(3.205,3.761),1.597,.131,4.811,0x827a71);
  const metal=0x496577;
  b.use(MAT.metal).box(...p(2.372,2.026,.76),.066,2.27,1.234,metal);
  b.use(MAT.shutter).box(...p(2.372,2.034,.809),.036,2.166,1.102,0x80969f);
  b.use(MAT.metal).box(...p(1.972,1.986,.85),.052,.133,.064,steel);
  b.box(...p(4.282,2.466,.773),.077,1.091,1.542,0x625b55);
  b.use(MAT.glass).box(...p(4.282,2.466,.815),.031,.983,1.463,0x728081);
  for(let i=-3;i<=3;i++)b.use(MAT.metal).box(...p(4.282+i*.214,2.466,.86),.043,1.031,.02,0xaaa69c);
}

const message=[
  ['增强防范','依法禁毒','预防诈骗'],
  ['关爱学生','文明礼让','安全出行'],
  ['绿水青山','美丽酉阳','共同守护'],
  ['礼让行人','文明礼让','安全出行']
];

export function flyover({b,far,mark},z){
  const plan=deckPlan(z),{id,edge,road,r}=plan,end=9.798,gap=stairX-r;
  const structure=[0x7c8b9e,0x768984,0x748d94,0x889397,0x838885][id];
  b.use(MAT.coping,1).box(road,top-.088,z,end*2,.176,edge*2,0xc1bfb6);
  b.use(MAT.metal).box(road,top-.394,z,end*2,.461,edge*2-.108,structure);
  b.box(road,top-.646,z,end*2-.061,.094,edge*2+.071,0x788a85);
  mark?.('overpass','主梁与桥面');
  for(const side of [-1,1]){
    const a=road+stairX*side;
    b.use(MAT.fascia).box(a,3.458,z,1.081,5.281,1.594,0xa4a19b);
    b.use(MAT.grain).box(a,5.934,z,1.424,.318,2.204,0xc1bbaa);
    b.box(a,1.053,z,1.218,.371,1.837,0x6f6962);
    railing(b,(t,h)=>[road+side*end,top+h,z+mix(-edge,edge,t)],3,far);
    mark?.('overpass',side<0?'西墩与端栏':'东墩与端栏');
    for(const dir of [-1,1]){
      flight(b,plan,side,dir,far,structure);
      if(!far&&dir===side&&(id===0||id===1))maintenance(b,plan,side,dir);
      railing(b,(t,h)=>[road+side*mix(stairX+r,end,t),top+h,z+edge*dir],2,far);
      mark?.('overpass',(side<0?'西':'东')+(dir<0?'南':'北')+'口梯段');
    }
  }
  for(const dir of [-1,1]){
    const s=z+dir*edge;
    // Stop at each landing. The previous continuous rail blocked the top
    // tread even though the walkable layer already had an opening here.
    railing(b,(t,h)=>[road+mix(-gap,gap,t),top+h,s],12,far);
    if(far)continue;
    b.use(MAT.metal);
    for(let i=-7;i<=7;i++){
      const x=road+i*1.33;
      b.box(x,top-.394,s-dir*.019,.061,.475,.097,0x819597);
      for(const dy of [.141,.594])b.disk(x,top-dy,s+dir*.031,.018,0x6f5842,dir,6,2);
    }
    for(let i=0;i<3;i++){
      const key=message[([[1,0],[3,2],[0,1],[1,3],[2,0]])[id][+(dir>0)]][i];
      const uv=tile('过街'+key),center=(i-1)*3.842;
      for(let j=0;j<4;j++){
        const x=road-dir*(center+(j-1.5)*.823);
        b.use(MAT.metal).box(x,top+.549,s+dir*.039,.804,.732,.052,0x884b29);
        b.use(MAT.sign,.186).face([x,top+.213,s+dir*.069],.756,.673,0xffffff,-dir,
          [uv[0]+j*uv[2]*.25,uv[1],uv[2]*.25,uv[3]],true);
      }
    }
    const h=5.756;
    b.use(MAT.metal).box(road,6.167,s+dir*.061,.119,.49,.086,steel);
    b.pole([road,h,s],[road,h,s+dir*.154],.469,.469,0x6a6050,28);
    b.use(MAT.metal).disk(road,h,s,.469,0x898172,-dir,28,2);
    b.use().disk(road,h,s+dir*.16,.468,0xa32c1e,dir,28,2);
    b.disk(road,h,s+dir*.181,.377,0xe8dfcb,dir,28,2);
    sign(b,'4.5',[road,h-.137,s+dir*.193],.55,.274,-dir,true,.046);
    mark?.('overpass',dir<0?'南栏与标牌':'北栏与标牌');
  }
  if(!far)for(let i=-8;i<=8;i++){
    b.use().flat(road+i*1.046,top+.005,z,.563,.106,0x427a95);
  }
  mark?.('overpass','分道线');
}

