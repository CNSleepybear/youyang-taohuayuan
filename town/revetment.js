// The panelled coping, narrow ledge and pipe hangers follow the 2022
// low view along the river. Keep the approach clear at each bridge mouth.
import {mix} from '../dayou/mesh.js';
import {MAT,tint} from './mesh.js';
import {bijin} from './plan.js';
import {serviceLine} from './bank-plan.js';

const cap=0xcdc5b1,granite=0xb1ac99,pipe=0x65828b;
export function coping(b,p,q,far){
  const length=Math.hypot(q[0]-p[0],q[2]-p[2]);
  if(length<.002)return;
  const at=(t,y)=>[mix(p[0],q[0],t),p[1]+y,mix(p[2],q[2],t)];
  const stone=(from,to,w,h,tone,trim=0)=>b.use(MAT.coping).beam(from,to,w,h,tone,undefined,trim);
  if(far){
    stone(at(0,.53),at(1,.53),.17,.828,granite);
    stone(at(0,1.023),at(1,1.023),.26,.119,cap);
    return;
  }
  stone(at(0,.131),at(1,.131),.321,.262,0x9d9684,.022);
  const n=Math.max(1,Math.round(length/2.41));
  const step=length/n;
  for(let i=0;i<n;i++){
    const t=i/n,u=(i+1)/n,l=t+.149/length,r=u-.149/length;
    const shade=.96+.038*Math.sin(p[2]*6.232+i*7.171);
    if(step<.664){
      stone(at(t,.567),at(u,.567),.147,.766,granite);
      stone(at(t,.951),at(u,.951),.204,.142,cap);
      continue;
    }
    stone(at(l,.535),at(r,.535),.093,.483,tint(granite,shade),.023);
    stone(at(t,.298),at(u,.298),.159,.081,granite,.013);
    stone(at(l,.764),at(r,.764),.151,.07,cap,.015);
    // A narrow light gap below the handrail, recessed on both faces.
    for(const k of [l,r])stone(at(k,.587),at(k,.91),.146,.119,granite,.011);
    stone(at(t,.97),at(u,.97),.204,.166,tint(cap,shade),.024);
    stone(at(t,.061),at(t,1.112),.25,.25,tint(granite,shade),.02);
    stone(at(t,.18),at(t,.322),.294,.292,granite,.019);
    stone(at(t,1.082),at(t,1.181),.293,.293,cap,.019);
    const [a,y,s]=at(t,1.178);
    b.use(MAT.coping).turn(a,s,[[y,.139],[y+.035,.146],[y+.11,.134],[y+.147,.091],[y+.157,.012],[y+.157,0]],tint(cap,shade),10);
  }
}

export function utility(b,a,dir,l,h,far,end=a){
  const [y0,x0]=serviceLine(l,dir),[y1,x1]=serviceLine(h,dir);
  const fixed=(z,y,x)=>[mix(a,end,(z-l)/(h-l))-dir*x,y,z];
  const point=(z,y=-.022,x=.26)=>{
    if(y0===-.022&&y1===-.022)return fixed(z,y,x);
    const u=(z-l)/(h-l);
    // The back plates remain flush against the stone. Extend the bracket
    // towards the pipe without moving its bolts out of the wall.
    return fixed(z,y+.022+mix(y0,y1,u),x+(x>.08?mix(x0,x1,u)-.26:0));
  };
  b.use(MAT.coping).beam(fixed(l,.684,.031),fixed(h,.684,.031),.263,.388,0xad9f85);
  // Pipe and slender service line. Couplings and brackets are stationed
  // independently of district cuts, which can be only a few cm apart.
  const local=Math.abs((l+h)*.5-bijin)<135;
  const finish=local?(dir>0?0x5a949a:0x607e85):pipe;
  const raised=y0>0||y1>0;
  b.use(MAT.metal,raised?1:0).pole(point(l),point(h),.099,.099,finish,far?5:10);
  if(far)return;
  b.pole(point(l,.198,.19),point(h,.198,.19),.03,.03,0x474940,5);
  if(raised)for(let i=Math.ceil(l/.54);i*.54<h;i++){
    if(i%3===0)continue;
    const z=i*.54;
    b.beam(point(z,-.129,.075),point(z,-.129,.466),.038,.032,0x628b8d);
    b.beam(point(z,-.289,.021),point(z,-.143,.312),.03,.026,0x3f5857);
  }
  for(let i=Math.ceil(l/1.62);i*1.62<h;i++){
    const z=i*1.62;
    b.beam(point(z,-.136,.013),point(z,-.136,.421),.057,.049,pipe);
    b.beam(point(z,-.363,.029),point(z,-.142,.31),.039,.035,0x405955);
    b.beam(point(z,-.422,.015),point(z,.237,.015),.063,.081,0x384848);
    const width=i%4?.023:.082,col=i%4?0x485856:0x809092;
    b.pole(point(z-width),point(z+width),.114,.114,col,8);
    if(!(i%4))for(const side of [-1,1]){
      b.pole(point(z+side*.066),point(z+side*.079),.124,.124,0x3c4d4b,10);
    }
    if(local&&i%7===0){
      // Rusted collar and a downward-facing outlet, fixed across zone cuts.
      const neck=point(z,-.163,.299),tip=point(z,-.567,.479);
      b.pole(point(z,-.051,.276),neck,.071,.059,0x62584a,8);
      b.pole(neck,tip,.058,.058,0x79604e,8);
      b.pole(tip,point(z,-.632,.508),.066,.067,0x5d554c,8);
      b.pole(point(z,-.632,.508),point(z,-.638,.511),.049,.048,0x302f27,7);
    }
  }
}

