import {MAT} from './mesh.js';
import {tenant} from './merchants.js';

// Six atlases in one GPU array. Store the slice and half the lamp power in
// one attribute. The far facade and deep shop both use the same photo cell.
const layer=[2,9,14,4,16,17];
const source=(t,glow)=>layer[Math.floor(t.room/6)]+glow*.5;

// Keep the displayed trade independent from the layout and fixture style.
// This way the shop text, oblique interior and far elevation always agree.
const editions={
  文体店:0,新华文具:0,文印室:1,晨光书屋:2,文具书店:0,课外阅读:2,书报亭:2,新华书店:2,
  水暖五金:3,汽修门市:3,正街五金:3,老城修表:3,早点:4,土家油茶汤:4,碗碗米豆腐:4,鲜面铺:4,
  桃源果行:5,阿婆菜铺:5,山里鲜:5,晒图:1,包子铺:4,油茶馆:4,生鲜行:5
};
const streetTrades={照相:0,酉城照相馆:0,自行车行:1,鲜面坊:2,酸汤鱼:3,酉水豆腐鱼:3,
  城南药房:4,同春堂:4,米粉店:5,一碗小面:5};
export const neighbourhood=name=>streetTrades[name];
export const edition=name=>editions[name]??neighbourhood(name);
export function display(b,name,cell,light){
  const t=tenant(name);
  if(t){
    const cell=t.room%6;
    b.use(MAT.stock,source(t,light));
    return [.481,.308,cell%2*.5+.009,(2-Math.floor(cell/2))/3+.013];
  }
  const special=edition(name);
  const id=special??cell;
  b.use(neighbourhood(name)!=null?MAT.trade:special==null?MAT.shop:MAT.sundries,light);
  return [.481,.308,(id%2)*.5+.009,(2-Math.floor(id/2))/3+.013];
}

// Reproject one shop atlas cell on the rear, floor, ceiling and two returns.
// Five independent surfaces preserve an open doorway on a grazing view.
// The apron outside the door stays aligned with all its neighbours.
export function room(b,at,side,width,id,warm,name){
  const span=width-.45,depth=[2.71,2.17,2.03,2.49,3.29,2.43][id];
  const record=tenant(name);
  const cell=record?record.room%6:edition(name)??id;
  const left=(cell%2)*.5+.009,bottom=(2-Math.floor(cell/2))/3+.013;
  const hot=record?[0,4,10,15,17,21,24,25,27,28,30,31,32,33,34].includes(record.room):id%2===0;
  const ink=hot?0xffefd7:0xe7f4ff;
  function vertex(x,y,t){
    const k=1/(1+.77*t);
    const pos=at(-depth*t,1.006+2.941*y,-side*span*(x-.5));
    const u=left+.482*(.5+(x-.5)*k);
    const v=bottom+.309*(.51+(y-.51)*k);
    const a=1-.17*t;
    return b.v(pos,u,v,[a,a,a]);
  }
  if(record){
    const base=1.003,h=2.968;
    const offset=(x,u,y)=>at(-depth*u,base+h*y,-side*span*(x-.5));
    const wall=b.use(MAT.bay,source(record,warm*.91));
    // Real floor, ceiling and vertical returns. Share the same UV at each
    // corner. Projecting a photographed floor up the side wall bends tiles.
    const u0=left+.083,u1=left+.403,v=bottom+.046,dv=.245;
    wall.quad(offset(0,1,0),offset(1,1,0),offset(1,1,1),offset(0,1,1),0xc7c5c0,u1-u0,dv,u0,v,0xede9e1);
    wall.quad(offset(0,0,0),offset(0,1,0),offset(0,1,1),offset(0,0,1),0xa7a096,.082,dv,left+.001,v,0xd1cbbf);
    wall.quad(offset(1,1,0),offset(1,0,0),offset(1,0,1),offset(1,1,1),0xa7a096,.076,dv,u1,v,0xd1cbbf);
    const lightFloor=record.room%4===1||!hot;
    for(const k of [0,1]){
      const mid=offset(.5,.5,k);
      b.use(k?MAT.cladding:MAT.polished).flat(...mid,depth,span,k?0x9e9b91:lightFloor?0xaaa49a:0x7d6e62);
    }
  }else{
    b.use(neighbourhood(name)!=null?MAT.tradeRoom:edition(name)==null?MAT.showroom:MAT.inside,warm*.93);
    b.grid(1,1,(x,y)=>vertex(x,y,1));
    for(const k of [0,1]){
      b.grid(3,1,(t,y)=>vertex(k,y,t));
      b.grid(1,3,(x,t)=>vertex(x,k,t));
    }
  }
  b.use(MAT.grain).box(...at(.121,.948),.46,.114,width,0xa69c8d);
  b.use(MAT.metal).box(...at(.011,1.016),.142,.022,span,0x9a9682);
  // Slatted shelf returns and the lip of the counter cross in front of
  // the projected interior, as do the frames, produce and soup pots.
  for(const k of [-1,1]){
    const dz=k*(span/2-.14);
    const shelf=hot?0x805136:0xafb4a8;
    const shelves=!record||[1,2,3,6,8,9,11,12,13,14,16,20,22,24,25,26,28,32,35].includes(record.room);
    if(shelves)for(let i=0;i<(hot?2:4);i++){
      const y=1.34+i*(hot?.54:.417);
      b.use(MAT.metal).box(...at(-depth*.51,y,dz),depth*.89,.038,.272,shelf);
      if(record){
        const row=hot?.122:.094;
        b.use(MAT.bay,source(record,warm*.72)).page(...at(-depth*.517,y+.019,dz-k*.126),depth*.847,hot?.384:.328,
          0xc5bdb2,-k,.127,row,left+(k>0?.015:.326),bottom+.04+i*.049);
      }
    }
    if(shelves)b.use(MAT.metal).box(...at(-.193,2.325,dz),.063,2.61,.056,hot?0x663822:0xb6bdb6);
    if(record&&b.windows){
      const panels=b.windows;panels.anchor=b.anchor;
      const half=(id===0||id===2||id===4)?.357:.213;
      const clear=(span+.45)*half;
      const length=span*.5-clear;
      if(length>.031)panels.use(MAT.glass,.136).panel(...at(-.017,1.027,(clear+length*.5)*k),length,2.917,0xabb8b8,side);
      if(!hot||[21,24,27].includes(record.room)){
        panels.use(MAT.glass,.108).panel(...at(-.024,1.027,clear*.5*k),clear-.025,2.917,0xb3bfd1,side);
        b.use(MAT.metal).box(...at(-.028,2.49,.016*k),.066,2.921,.031,0x454c51);
        b.use(MAT.metal).box(...at(.012,2.16,.142*k),.035,.677,.035,0xc0bbb7);
        for(const y of [1.871,2.421])b.box(...at(-.006,y,.142*k),.07,.025,.029,0x92958d);
        b.use().box(...at(.015,2.043,clear*.51*k),.01,.048,clear-.09,hot?0x8c3030:0x723538);
      }
    }
    if(!hot){
      const z=k*span*.366;
      b.use(MAT.metal);
      b.box(...at(-.01,1.159,z),.109,.238,span*.229,0x606871);
      b.box(...at(-.013,2.09,z),.086,.051,span*.228,0x932923);
      b.use(MAT.lit,.84).box(...at(-1.31,3.867,k*.91),1.72,.041,.123,ink);
    }else{
      const x=at(-1.03,0,k*span*.29);
      b.use(MAT.metal).post(x[0],x[2],3.49,.47,.014,0x252221);
      b.use(MAT.timber).turn(x[0],x[2],[[3.343,.25],[3.494,.088],[3.532,.069]],0x864425,10);
      b.use(MAT.lit,2.62).turn(x[0],x[2],[[3.223,.01],[3.258,.069],[3.36,.083],[3.402,.031]],0xffb757,8);
    }
  }
  if((id===4||id===5)&&(!record||[4,5,15,26,34,35].includes(record.room))){
    const x=width*.182,c=hot?0x854423:0x363839;
    b.use().box(...at(-1.21,1.668,x),.78,.071,1.24,c);
    for(const k of [-1,1])b.box(...at(-1.21,1.326,x+k*.47),.581,.65,.083,c);
    b.use(MAT.metal).box(...at(-1.18,1.796,x-.239),.19,.189,.219,0xc3c9bb);
  }
  if((id===1||id===3)&&edition(name)==null&&(!record||[3,16].includes(record.room))){
    // Free-standing display island, below the level of the eye.
    const x=width*.19;
    b.use().box(...at(-1.06,1.383,x),.714,.746,1.49,0x918579);
    for(const k of [0,1]){
      const y=1.735+k*.364;
      b.use(MAT.metal).box(...at(-1.06,y,x),.722,.069,1.536,0xc5bcac);
      b.use(MAT.lit,.57).box(...at(-.689,y,x),.021,.044,1.484,0xffda95);
      const row=bottom+(k===0?.221:.141);
      if(record)b.use(MAT.bay,source(record,warm*.74));
      else b.use(MAT.showroom,warm);
      b.panel(...at(-.742,y+.036,x),1.44,.272,0xfffbf1,side,.147,.043,left+.032,row);
      for(const dir of [-1,1])b.page(...at(-1.049,y+.036,x+dir*.715),.644,.272,0xfffcf4,-dir,.118,.043,left+.123,row);
      b.use().flat(...at(-1.05,y+.31,x),.644,1.44,0x80705b);
    }
  }
}
