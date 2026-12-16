// A trade schedule for one row, independent of lot width and LOD. These
// small shop names and inventories illustrate local trades, not a register.
import {rng,mix} from '../dayou/mesh.js';
import {insert} from './kit.js';
import {pack} from './packaging.js';
import {sign,tile} from './signs.js';
import {MAT,line,leaves,tint} from './mesh.js';

const wood=0x624530,post=0x514137,iron=0x565855;
const stores={
  // Shop name, interior atlas and cell, fittings, awning, blade sign.
  0:['正街五金',50,3,'pails',1,true],
  1:['文具书店',50,0,'books',0],
  3:['武陵土特产',3,1,'wicker',2],
  4:['裁缝店',34,5,'tailor',0],
  6:['阿婆菜铺',50,5,'produce',3,true],
  7:['小卖部',3,1,'chest',3],
  8:['老城修表',50,3,'closed',0],
  12:['河街成衣',34,0,'rack',4,true],
  13:['布艺店',34,2,'bolts',4],
  15:['土家油茶汤',50,4,'breakfast',5,true],
  18:['日杂百货',50,3,'pails',0],
  19:['晨光书屋',50,2,'books',2],
  21:['水暖五金',50,3,'closed',2],
  22:['巷口理发',3,5,'hair',0,true],
  24:['粮油门市',3,1,'goods',3],
  25:['青石巷花店',50,5,'leaf',0],
  26:['早点',50,4,'closed',0],
  27:['家纺',34,2,'bolts',1],
  28:['转角便利店',3,1,'chest',1],
  30:['碗碗米豆腐',50,4,'stove',4],
  31:['童装',34,5,'rack',0],
  33:['书报亭',50,0,'books',0],
  34:['小熊杂货铺',3,1,'goods',1,true],
  36:['竹编山货',3,2,'wicker',3],
  37:['鲜面铺',50,4,'stove',3]
};
const hues=[iron,0x396256,0x685345,0x843d23,0x3d5267,0x7c2a20];

function stocked(b,a,s,w,j,id,cell,warm){
  const span=w-.264,back=1.677+.379*Math.sin(j*3.99);
  const tileU=(cell%2)*.5+.01,tileV=(2-Math.floor(cell/2))/3+.011;
  b.use(id,warm);
  function map(x,y,f){
    const k=1/(1+.277*f);
    const u=tileU+.48*(.5+k*(x-.5));
    const v=tileV+.311*(.5+k*(y-.5));
    return b.v([a+f*back+.014,mix(1.051,3.486,y),s+(.5-x)*span],u,v,tint(0xf3e9d9,1-f*.096));
  }
  b.grid(1,1,(x,y)=>map(x,y,1));
  for(const k of [0,1]){
    b.grid(1,3,(x,t)=>map(x,k,t));
    b.grid(1,3,(y,t)=>map(k,y,t));
    b.use(MAT.grain).box(a+.871,2.174,s+(k-.5)*span,1.868,2.814,.104,0x928b7f);
    b.use(id,warm);
  }
}

function clothes(b,x,y,s,i){
  b.use(MAT.metal);
  const dark=0x4e5353;
  for(const k of [-1,1]){
    const z=s+k*.757;
    line(b,[x,y,z],[x,y+1.54,z],.021,iron,6);
    line(b,[x-.262,y+.034,z],[x+.264,y+.034,z],.022,dark);
    b.box(x,y+.069,z,.093,.109,.066,0x323531);
  }
  line(b,[x,y+1.54,s-.815],[x,y+1.54,s+.815],.017,0xc1bfb9,6);
  for(let j=0;j<11;j++){
    const z=s-.654+j*.129;
    insert(b,'clothes',[x,y,z],1,.884+.071*Math.sin(j*3.19),false,1,
      Math.PI*.5+.163*Math.cos(j*4.15),(i*3+j*7)%9);
  }
  line(b,[x,y+1.54,s-.516],[x-.373,y+1.54,s-.516],.015,0xc6ceca);
  insert(b,'clothes',[x-.342,y,s-.516],1,.933,false,1,.031,i===31?0:4);
}

function potted(b,x,y,s,i,n){
  const r=rng(553+i*311);
  for(let j=0;j<n;j++){
    const z=s+j*.394,a=x+r(-.099,.16);
    const h=r(.225,.389),w=r(.151,.193);
    b.use(MAT.grain).turn(a,z,[[y,.105],[y+h,w],[y+h+.03,w+.021],[y+h+.056,w+.021],[y+h+.059,.03]],
      j%2?0x855139:0x94664b,12);
    leaves(b,r,[a,y+h+.209,z],r(.52,.839),11,6,[.761,.978,.618]);
    if(i===25)for(let k=0;k<7;k++){
      const p=[a+r(-.133,.125),y+h+r(.264,.595),z+r(-.174,.187)];
      b.use().beam([a,y+h,z],p,.006,.009,0x5a7134);
      b.turn(p[0],p[2],[[p[1]-.051,.021],[p[1],.049],[p[1]+.038,.033],[p[1]+.038,.001]],
        [0xce6061,0xe8bd66,0xc49bd5,0xffe8c7][j%4],6);
    }
  }
}

function stock(b,a,s,w,j,kind){
  const side=(j%3===0||j%3===1)?1:-1;
  const u=(w/2-.724)*side;
  const loc=(d,t,h=1.058)=>[a+d,h,s+t];
  const put=(id,d,t,k=1,h=1.058)=>insert(b,id,loc(d,t,h),1,k);
  if(kind==='rack'||kind==='tailor'){
    clothes(b,a+.063,1.055,s+side*(w*.5-1.184),j);
    if(kind==='tailor')potted(b,a+.161,1.06,s-u,j,1);
  }
  if(kind==='pails'){
    put('pails',.144,u*.721,j===18?.88:1.041);
    for(let i=0;i<7;i++){
      const x=a+.162+(i%2)*.084,z=s-u*.72+i*.069;
      b.use(MAT.metal).post(x,z,1.064,1.147+i*.109,.036,i%2?0xb8c2c1:0xc1bdb2,.036,7);
      b.post(x,z,2.186+i*.109,.026,.04,0x8e9795,.04,7);
    }
    b.use().turn(a+.221,s-u*.72+.183,[[1.064,.23],[1.44,.251],[1.47,.263],[1.502,.249],[1.487,.205]],0x306485,12);
  }
  if(kind==='wicker'){
    const off=side*(w*.5-1.188);
    put('wicker',.104,off);
    for(const [k,key] of ['干椒','花田米','山核桃'].entries()){
      const z=s+off+(.553-k*.553),y=k===1?1.959:1.697;
      b.use(MAT.timber).post(a-.074,z,y-.334,.361,.011,wood,.011,5);
      sign(b,key,[a-.093,y-.079,z],.37,.138,1,false,.163);
    }
    b.use(MAT.timber).box(a+.398,1.351,s-off,.671,.587,1.167,0x79502c);
    for(const k of [-1,1])for(let m=-3;m<=3;m++){
      pack(b,tile,a+.324+k*.144,1.649,s-off+m*.145,k===1?6+(m+3)%3:m<=0?1:0);
    }
  }
  if(kind==='books'){
    put('bookstand',.133,u*.934);
    b.use(MAT.timber).box(...loc(.529,-u*.826,1.468),.7,.818,.834,wood);
    for(let i=0;i<6;i++)b.use().box(...loc(.398,-u*.826,1.908+i*.051),.362,.048,.468,[0x688e97,0xd88046,0xa4baa9,0xeee5bf][i%4]);
    sign(b,'文具',[a-.111,2.642,s+u*.934],.789,.296,1,false,.422);
  }
  if(kind==='leaf'||kind==='hair')potted(b,a+.22,1.06,s-w*.5+.634,j,kind==='leaf'?6:2);
  if(kind==='bolts'){
    const r=rng(1811+j);
    b.use(MAT.timber).box(a+.23,1.377,s+u*.477,.63,.628,1.911,wood);
    for(let k=0;k<4;k++)for(let i=0;i<6-(k%3);i++){
      const at=loc(.24+r(-.014,.015),u*.477+.455*(k-1.5),1.764+.134*i);
      const col=[0xcc7471,0xbcd0ce,0xf2dfbd,0x7f3846,0xf0adb2,0x61979c][Math.floor(r(0,6))];
      b.use(MAT.grain).box(...at,.588,.126,.432,col);
      b.use().box(...at,.601,.128,.099,0xe7d6be);
      b.use().box(...at,.602,.053,.428,col);
    }
  }
  if(kind==='chest'){
    put('icechest',.248,u*.68);
    sign(b,'冰品',loc(-.089,u*.68,1.251),1.019,.525,1,false,.397);
  }
  if(kind==='produce')put('produce',.218,u*.578,.882);
  if(kind==='stove'||kind==='breakfast')put('stove',.353,-.553*u,.847);
  if(kind==='breakfast'){
    put('bowls',.493,1.453,1,1.886);
    b.use(MAT.timber).box(a+.49,1.476,s+1.453,.876,.817,1.332,wood);
  }
  if(kind==='goods'||kind==='chest'){
    const z=s-u*.84;
    b.use(MAT.metal).box(a+.52,1.912,z,.502,1.711,.926,0x666861);
    for(let i=0;i<5;i++){
      const y=1.176+i*.316;
      b.use(MAT.metal).box(a+.179,y,z,.574,.027,.939,0xb9c6c0);
      b.box(a-.095,y+.013,z,.049,.048,.939,0x874437);
      const bottle=i<2||i===3&&j===24;
      const n=bottle?7:6;
      for(let k=0;k<n;k++){
        const d=(.919/n)*(k-(n-1)*.5);
        pack(b,tile,a+.011,y+.016,z+d,(bottle?0:5)+(j+2*i+Math.floor(.52*k))%5);
        if(!bottle&&k%3!==2)pack(b,tile,a+.211,y+.016,z+d,5+(i+k)%5);
      }
    }
  }
}

export function stall(b,a,s,w,j,far){
  const [title,atlas,cell,kind,hue,blade]=stores[j],open=kind!=='closed';
  const h=j%4===3?.803:.719,c=hues[hue];
  const warm=.584+.141*Math.sin(1.713*j);
  b.use(MAT.fascia).box(a+.826,.972,s,1.992,.166,w,0x766956);
  b.use(MAT.grain).box(a+.11,3.923,s,.616,.807,w-.021,0x343633);
  sign(b,title,[a-.218,3.915-h*.5,s],w-.191,h,1,false,open?.614:.223);
  for(const k of [-1,1]){
    b.use(MAT.grain).box(a+.112,2.369,s+k*(w*.5-.113),.417,2.692,.224,j%2?0x797671:0x756151);
  }
  if(!open){
    b.use(MAT.shutter).panel(a+.073,.924,s,w-.187,2.608,j===21?0x657983:0x73726b);
    if(!far)b.use(MAT.metal).box(a+.011,1.175,s,.153,.067,.226,0xb8b6ae);
  }else if(far){
    b.use(atlas,warm).panel(a+.157,1.034,s,w-.159,2.557,0xece6d8,1,.476,.311,(cell%2)*.5+.012,(2-Math.floor(cell/2))/3+.011);
  }else{
    stocked(b,a,s,w,j,atlas,cell,warm);
    stock(b,a,s,w,j,kind);
    for(const k of [-1,1])b.use(MAT.metal).box(a+.022,2.271,s+k*(w*.5-.224),.186,2.544,.069,iron);
    b.use(MAT.metal).box(a-.051,3.443,s,.227,.138,w-.107,iron);
    b.use(MAT.lit,1.068).box(a+.109,3.348,s,.069,.031,w*.68,j%3?0xffd7a1:0xe6eff2);
  }
  if(far)return;
  if(hue){
    const offset=.873+.194*Math.sin(j*1.12),half=.494*w;
    const v=(u,k)=>[a-offset*u,3.527-u*.343,s+half*k];
    b.use().quad(v(0,1),v(1,1),v(1,-1),v(0,-1),c);
    b.box(a-offset,3.069,s,.044,.231,w-.065,c);
    b.box(a-offset-.027,2.993,s,.009,.016,w-.071,0xd6ccb1);
    for(const k of [-1,1])line(b.use(MAT.metal),[a,2.853,s+half*k],v(1,k),.019,iron);
  }
  if(blade){
    const x=a-1.145,z=s-w*.5+.192;
    b.use(MAT.metal).box(a-.895,4.298,z,1.914,.079,.098,iron);
    b.box(x,3.899,z,1.481,.547,.123,post);
    for(const k of [-1,1])sign(b,title,[x,3.669,z-k*.076],1.438,.471,k,true,.557);
  }
}

