import {rng} from '../dayou/mesh.js';
import {MAT,tint,leaves,line} from './mesh.js';
import {insert} from './kit.js';
import {pack} from './packaging.js';
import {tile} from './signs.js';
import {noticeUV} from './shop-art.js';

const fixtures={
  0:'stove',1:'icechest',2:'produce',6:'bookstand',8:'bookstand',10:'steamers',11:'produce',
  17:'stove',19:'washer',25:'smokehouse',27:'icechest',28:'bouquets',29:'washer',
  30:'beanplate',31:'oiltea',32:'ricebags',33:'beancurd'
};
const notices={25:11,29:7,30:8,31:10,33:9};
export function card(b,id,pos,w,h,side,page=false,gain=.314){
  b.use(MAT.shopSign+2,gain).face(pos,w,h,0xffffff,side,noticeUV(id),page);
  b.use();
}

// The glass and the hall columns bound the display area. All stands face
// the pavement, including the ones on the opposite bank looking west.
export function merchandise(b,at,side,width,record){
  if(!record)return;
  const {room,slot}=record;
  const seed=Math.floor(at(0,0)[2]*313+slot*73);
  const r=rng(4477+seed*199);
  const dir=r()>.5?side:-side;
  const off=dir*Math.min(width*.188,width*.5-1.612);
  const item=fixtures[room];
  if(item){
    const d=room===28?-.556:room===25?-.422:-.469;
    const scale=r(.941,1.018);
    insert(b,item,at(d,1.007,off),side,scale,false,r(.916,1.03));
    if(b.pots&&[10,30,31].includes(room)){
      const [x,y,s]=at(d,room===10?2.189:room===30?2.03:2.063,off+side*scale*(room===10?.281:.351));
      const {x:a,s:z,slope}=b.anchor;
      b.pots.push([x+a+(s-z)*slope,s,y,room===10?.691:.489,room===30?.154:.131,room===30?6:9]);
    }
    if(notices[room]!=null){
      const y=room===25?1.468:room===29?2.277:room===33?1.527:1.613;
      const z=room===29?Math.sign(off)*width*.116:room===25?off*.758:off;
      const x=room===29?-.012:room===25?-.184:room===33?-.165:-.151;
      b.use(MAT.timber).box(...at(x,y+.077,z),.029,.186,.653,0x523b27);
      card(b,notices[room],at(x+.016,y,z),.634,.15,side);
    }
    if([30,31,32,33].includes(room)){
      const z=-dir*.927;
      b.use(MAT.timber);
      b.box(...at(-.584,1.364,z),.592,.713,.853,0x6a3b25);
      b.box(...at(-.571,1.741,z),.637,.063,.91,0xbb8051);
      const labels=({30:[7,7,7,7],31:[6,6,8,8],32:[5,9,9,9],33:[7,5,7,5]})[room];
      for(let j=0;j<4;j++)pack(b,tile,...at(-.416,1.773,z+(j-1.5)*.179),labels[j],side);
      if(room===32)for(let j=0;j<5;j++)pack(b,tile,...at(-.317,1.773,z-.331+.113*j),0,side);
    }
  }else if(room===5){
    insert(b,'barber',at(.524,2.068,-side*(width*.5-.159)),side);
  }else if(room===18||room===23){
    const a=at(-.674,1.006,off),q=room===18?.95:.723;
    const [x,y,s]=a;
    b.use(MAT.metal);
    for(const k of [-1,1]){
      b.box(...at(-.674,y+.029,off+k*.423),.462,.058,.084,0x454746);
      b.post(x,s+.423*k,y+.058,1.497,.019,0x646362);
    }
    line(b,[x,y+1.541,s-.459],[x,y+1.541,s+.459],.02,0xb8b6ad);
    insert(b,'clothes',a,side,q,false,1,r(-.186,.172),slot%9);
  }else if([4,15,24,34].includes(room)){
    const z=-.921,[x,,s]=at(-.753,1,z);
    b.use(MAT.grain).turn(x,s,[[1,.17],[1.565,.293],[1.613,.27],[1.624,0]],0x905439,11);
    leaves(b,r,[x,1.769,s],.432,11,7,[.64,.871,.423]);
    if(room===34)for(let j=0;j<3;j++)pack(b,tile,...at(-1.06,1.704,width*.182+.112+j*.168),8,side);
  }else if([7,9,12,13,14,20,21,22].includes(room)){
    const hot=room===21;
    const dark=hot?0x57191d:0x444441;
    const cream=hot?0xd9bc81:0xcfd1c9;
    // Solid base with a projecting glazed top. Select the same stock as
    // the shop behind it, then add individual dividers or folded goods.
    const dd=-.903;
    b.use().box(...at(dd,1.374,off),.613,.748,1.411,dark);
    for(const y of [1.341,1.762,2.052])b.use(MAT.metal).box(...at(dd,y,off),.646,.047,1.464,cream);
    for(const k of [-1,1])b.box(...at(dd+.29,1.905,off+k*.706),.043,.277,.032,dark);
    b.use(MAT.glass,.043).panel(...at(dd+.285,1.784,off),1.391,.247,hot?0x785136:0x54656a,side);
    if(room===20||room===7||room===14){
      for(let j=0;j<4;j++){
        const c=room===20?[0xa9b3a8,0xe9dcc7,0xaf4049,0x4e6973][j]:room===7?0xd9d2c2:0xdecda3;
        b.use(room===20?MAT.cloth:MAT.grain).box(...at(dd,2.111+.067*j,off+.157),.392,.067,.618-j*.017,c);
      }
    }else for(let j=0;j<5;j++){
      b.use(MAT.lit,.364).panel(...at(dd+.29,1.812,off+(j-2)*.247),.124,.117,hot?0xe8c687:0xabb4a5,side);
    }
  }
}

// Retractable fabric has a slight catenary to the valance, a rolled edge,
// tension arms and a pair of actual hinges. Only some shops extend it.
export function canopy(b,at,side,width,record,back,c,seed){
  const room=record?.room;
  const food=[0,2,10,11,17,25,27,28,30,31,32,33].includes(room);
  const r=rng(312731+seed*716);
  const t=r();
  const reach=back?r(.781,1.153):r(1.126,1.743);
  const open=t<(food?.629:.211);
  const height=r(3.292,3.571);
  const kw=width-.222;
  const h=(x,y,z)=>at(x,y,(z-.5)*kw);
  const start=.262;
  const frame=0x514f48;
  if(!open){
    if(t>.684||room===21){
      // Rolled shutters over the head of the door, the weather strip left
      // hanging a few centimetres below its steel enclosure.
      b.use(MAT.metal).box(...at(.114,3.906),.433,.221,kw,0x645e55);
      b.use(MAT.shutter).panel(...at(.221,3.704),kw-.15,.138,0x9e9c92,side,.91,.051);
      b.use().box(...at(.238,3.71),.033,.037,kw-.122,0x524a43);
    }else if(t>.466){
      const deep=r(.488,.779),ink=room===5?0x735f55:0x63584b;
      b.use(MAT.metal).box(...at(deep*.582,3.94),deep,.102,width-.046,ink);
      for(const k of [-1,1])b.beam(at(.198,3.551,k*kw*.483),at(deep,3.915,k*kw*.483),.036,.041,frame);
    }
    return;
  }
  const drop=r(.153,.262),wavy=r()>.451;
  const low=tint(c,.763),edge=tint(c,1.123);
  const point=(u,v)=>h(start+u*(reach-start),3.963-(3.963-height)*u-.369*u*(1-u)-.043*v*(1-v),v);
  b.use(MAT.cloth);
  b.grid(5,4,(u,v)=>b.v(point(u,v),u*1.4,v*kw,edge));
  const n=Math.round(kw/.379)*(wavy?6:1);
  const tail=(u,v,i)=>h(reach+.026*v,height-.043*u*(1-u)-v*(drop+(wavy?.052*Math.sin(Math.PI*(i%6)/6):0)),u);
  b.grid(n,1,(u,v,i)=>b.v(tail(u,v,i),kw*u,v*drop,low));
  b.grid(n,1,(u,v,i)=>{
    const p=tail(u,1,i);p[0]-=side*.002;p[1]+=.013+.018*v;
    b.v(p,kw*u,v*.02,0xd4b786);
  });
  b.use(MAT.metal);
  b.box(...at(start,3.966),.217,.101,kw+.07,frame);
  b.box(...at(reach-.022,height-.04),.051,.055,kw+.057,0xb5afa6);
  for(const k of [0,1]){
    const a=h(start,3.089,k),q=h(reach-.019,height-.05,k);
    const mid=h((start+reach)*.5+.061,height-.341,k);
    b.beam(a,mid,.041,.036,frame);
    b.beam(mid,q,.041,.033,0xa29983);
    b.box(...mid,.068,.072,.062,frame);
    b.box(...a,.133,.183,.071,0x5f6564);
    for(let i=0;i<3;i++)b.beam(point(i/3,k),point((i+1)/3,k),.044,.048,frame);
  }
}

