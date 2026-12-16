import {rng} from '../dayou/mesh.js';
import {MAT,PAVE,leaves,line} from './mesh.js';
import {insert} from './kit.js';
import {shadeTree,seat} from './props.js';
import {red,beds,benches} from './hongjun-plan.js';

const white=0xb4b0a2,rock=0x969082,gray=0x5d574e,blue=0x466885;
function stage(b,far){
  const {a,s,front,step,rise,half,flight,radius}=red;
  b.rigid(s,red.w);
  const level=.9+rise*4;
  const point=(x,d,y)=>[a+x,y,s-d];
  b.use(MAT.grain).box(...point(0,2.957,1.076),2*half-.086,level-.65,6.842,0x655e53);
  b.use(MAT.coping).box(...point(0,2.919,level-.043),half*2,.086,2*(front-2.919),0xaca69b);
  for(const k of [-1,1]){
    for(let i=0;i<4;i++){
      const d=front+step*(i+.5),y=level-rise*i;
      b.use(MAT.coping).box(...point(flight*k,d,y-rise*.58),2*radius,rise*1.16,step,rock);
      b.use(MAT.coping).box(...point(flight*k,d+.0064,y-.016),radius*2+.014,.032,step+.014,white);
      b.use().box(...point(flight*k,d+step*.365,y+.002),radius*2-.042,.004,.027,0x59534a);
      if(i<3)b.use(MAT.grain).box(...point(flight*k,d,.898+(3-i)*.5*rise),radius*2,(3-i)*rise+.015,step,gray);
    }
    for(let j=0;j<7;j++)b.use(MAT.grain).box(...point(k*(half-.041),-.231+(j+.5)*.927,1.21),.085,.919,.472,rock);
    if(!far)for(let i=0;i<6;i++)b.use().flat(...point(k*3.52,.714+.918*i,level+.003),6.98,.008,0x73675d);
  }
  for(let j=0;j<2;j++)for(let i=0;i<16;i++){
    const w=(half*2-.047)/16;
    b.use(MAT.coping).box(...point(w*(i-7.5),front-.061,.964+.247*j+.124),w-.007,.116,.244,
      [0x9e988b,0xaca598,0xb3ad9f,0xaba496][(i*11+j)%4]);
  }
  b.use(MAT.grain).box(...point(0,front-.12,.924),2*half,.221,.094,gray);
  const models=b.kit?.has('redwall');
  if(models){
    insert(b,'redwall',point(0,0,level),-1,1,false,1,-Math.PI/2);
    if(!far)insert(b,'frieze',point(0,0,level),-1,1,false,1,-Math.PI/2);
    insert(b,'squarelamp',point(0,-4.168,.91),-1);
  }else b.use(MAT.springStone).box(...point(0,0,level+1.146),13.329,2.297,.551,0xb47c70);
  // The dark display in the photograph rises behind the west end.
  {
    const x=-7.669;
    b.use(MAT.metal).post(a+x,s+1.276,1.071,3.834,.102,0xa7a498);
    b.use(MAT.metal).box(...point(x,-1.296,4.857),3.316,2.165,.279,0xa09e91);
    b.use(MAT.metal).box(...point(x,-1.14,4.857),3.209,2.046,.059,0x25252a);
  }
  b.rigid();
}
function speaker(b,far){
  const x=21.063,s=red.s-9.609;
  b.use(MAT.metal).box(x,1.269,s,.498,.688,.412,0x22252a);
  for(const j of [-1,1]){
    b.post(x+j*.125,s+.147,1.601,.349,.011,0xaaa7a1);
    b.disk(x+j*.196,.955,s+.173,.059,0x191a18,j,10,0);
  }
  b.box(x,1.946,s+.147,.269,.033,.045,0x212120);
  b.box(x,1.498,s-.209,.232,.089,.024,0x292826);
  if(far)return;
  b.use(MAT.lit,1.6).box(x,1.504,s-.226,.099,.021,.008,0xb45d2e);
  for(const [r,d,c] of [[.193,.211,0x655444],[.181,.214,0x171819],[.147,.217,0x303135],[.058,.22,0x242227]]){
    b.use(MAT.metal).disk(x,1.192,s-d,r,c,-1,22,2);
  }
  for(let i=-5;i<=5;i++){
    const h=.15*Math.sqrt(1-i*i/33);
    line(b,[x+i*.028,1.19-h,s-.225],[x+i*.028,1.19+h,s-.225],.003,0x393932,4);
  }
}
export function hongjun({b,wet,far}){
  const {lo,hi,a,s}=red;
  const r=rng(5813);
  // The river promenade and its red running path stay continuous.
  for(let start=lo;start<hi;start+=3.1){
    const z=Math.min(start+3.1,hi);
    wet.use(PAVE.track).quad([11.744,.897,start],[24.123,.897,start],[24.123,.897,z],[11.744,.897,z],0x968c82);
  }
  for(let i=0;i<6;i++){
    const z=s-11.46-i*5.062;
    b.use(MAT.grain).flat(a,.904,z,12.138,.049,0xab735f);
    b.flat(a,.903,z+.067,12.138,.052,0x777165);
    b.use(MAT.metal).disk(a,.91,z-.876,.056,0x4b453c,1,10,1);
  }
  for(const k of [-1,1]){
    b.use(MAT.grain).flat(a+k*4.816,.903,s-22.483,.058,30.857,0xa06f58);
    if(!far)for(let i=0;i<18;i++){
      const x=a+k*4.319;
      b.use(MAT.grain).flat(x,.907,s-8.372-i*1.683,.142,.143,0xc7bba2);
      b.use(MAT.grain).flat(x,.912,s-8.372-i*1.683,.078,.079,gray);
    }
  }
  stage(b,far);
  for(const [x,d,w] of beds){
    const z=s-d;
    b.use(MAT.coping).box(x,1.074,z,1.37,.342,w,rock);
    b.box(x,1.245,z,1.435,.091,w+.07,white);
    b.use(MAT.grain).box(x,1.294,z,1.246,.019,w-.156,0x514531);
    shadeTree(b,r,x,z,r(6.817,8.697),far,false,1.287,[.743,.79,.545]);
    for(let i=0;i<w/.51;i++){
      const at=[x+r(-.228,.228),1.512+r(-.035,.05),z-w*.44+i*.478];
      leaves(b,r,at,r(.46,.582),far?2:6,7,i%3?[.694,.931,.456]:[1.18,.419,.328]);
    }
  }
  for(const [x,d] of benches)seat(b,x,s-d,x<a?-1:1);
  b.use(MAT.grain).box(a,1.134,s+6.567,13.913,.544,11.272,0x948774);
  b.box(a,1.418,s+6.58,13.593,.055,10.96,0x534b34);
  for(let j=0;j<8;j++){
    const x=a+((j%4)-1.5)*3.417+(j>3?.042:0),z=s+2.998+5*(j>>2)+r(-.42,.44);
    shadeTree(b,r,x,z,r(10.189,13.291),far,false,1.41,[.621,.855,.549]);
    // Fill the gaps behind the letters. Keep the lower foliage out of the
    // narrow space where visitors inspect the stone carving at arm's length.
    leaves(b,r,[x,5.497,z+1.83],3.017,far?7:21,7,[.719,.964,.592]);
    leaves(b,r,[x,3.901,z+1.074],2.071,far?7:18,7,[.686,.91,.531]);
    leaves(b,r,[x,1.963,z-1.212],1.45,far?5:13,7,[.58,.792,.473]);
  }
  // Short return railings beside the stage frame the street openings.
  for(const side of [-1,1]){
    const x=a+side*7.103;
    for(let n=0;n<4;n++){
      const z=s-5.318+n*1.721;
      b.use(MAT.metal).post(x,z,.91,.876,.044,blue);
      if(n===3)continue;
      for(const h of [1.136,1.717])b.box(x,h,z+.854,.048,.035,1.689,0xc4c3bb);
      if(!far)for(let i=1;i<=12;i++)b.box(x,1.413,z+i*.132,.021,.563,.022,0xbcbcb4);
    }
  }
  speaker(b,far);
}

