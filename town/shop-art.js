import {tenants,capacities,sheetSize} from './merchants.js';

// A sign shop's catalogue. Grids and gutters are the same at all LODs.
// Rendering 3 small sheets keeps door panels in the existing sampler.
const paints=[
  [['a12b21','ffe5a3'],['8a201e','fff3df'],['b63b28','ffe3a4'],['efe3c8','982b27']],
  [['183754','f2e5c2'],['256097','fafbf5'],['1f4166','eff1e8'],['eee9dc','193b65']],
  [['e0a747','6c2c1a'],['f0c973','852622'],['a03423','fff3db'],['313530','f3d39a']],
  [['117559','f3ebca'],['135045','ffeedb'],['fbf9ed','237155'],['33615d','ead5a8']],
  [['4f3024','f4cd84'],['763022','eac584'],['342019','d3aa64'],['28352f','f6e6b8']],
  [['26292a','e3d7c2'],['ece2d6','402420'],['263b42','f9ead2'],['692d38','f2e1c2']]
];
const stamps=['面','福','鲜','药','家','剪','文','印','书','五','蒸','果','影','修','面','鱼','药','粉',
  '衣','电','棉','金','讯','童','麦','腊','鞋','茶','花','绣','粉','茶','米','豆','茶','表'];
const W=480,H=108;
const round=(c,x,y,r)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
function text(c,str,x,y,max,size,fg,font='Microsoft YaHei',weight=700){
  c.fillStyle=fg;c.font=weight+' '+size+'px "'+font+'","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  c.fillText(str,x,y,max);
}
function band(c,x,y,a,n,c1,c2){
  // A simple woven step border. Two interlocked lozenges per repeat.
  c.save();c.translate(x,y);c.scale(a,a);
  for(let i=0;i<n;i++){
    for(let j=-4;j<=4;j++){
      c.fillStyle=j%2?c1:c2;
      c.fillRect(i*24+j*2,Math.abs(j)*2,2,2);
      c.fillRect(i*24+j*2,-Math.abs(j)*2,2,2);
    }
    for(let j=0;j<3;j++)c.fillRect(i*24+10,j*4-4,2,2);
  }
  c.restore();
}
function paint(c,t){
  let {name,room,tone,sub,slot}=t;
  const i=slot%6;
  const [bg,fg]=paints[tone][(room+2*i+Math.floor(i/2))%4].map(x=>'#'+x);
  c.fillStyle=bg;c.fillRect(0,0,W,H);
  const calligraphy=tone===4||([0,2,4].includes(tone)&&i%3===1);
  const type=(room*3+i*7)%11,formal=room===3||room===16;
  const font=calligraphy?'KaiTi':(i===3&&tone===5||type===10)?'SimSun':i===2?'SimHei':'Microsoft YaHei';
  const nameplate=name.length===3||name.length===4&&type%3===1?Array.from(name).join(' '):name;
  const serif=font==='KaiTi'||font==='SimSun';
  const width=type===8?77:70;
  if(tone===4){
    c.fillStyle='#180c0724';
    for(let j=0;j<13;j++)c.fillRect(21+j*37,0,3,108);
    c.fillStyle='#fff4d514';
    for(let j=0;j<13;j++)c.fillRect(24+j*37,0,1.5,108);
  }
  const mark=(x,y,r,rev)=>{
    const ink=rev?fg:bg,base=rev?bg:fg;
    c.fillStyle=base;round(c,x,y,r);
    c.fillStyle=ink;round(c,x,y,r-3);
    c.fillStyle=base;round(c,x,y,r-5);
    if(formal){
      c.fillStyle=ink;c.fillRect(x-5,y-19,10,38);c.fillRect(x-19,y-5,38,10);
    }else text(c,stamps[room],x,y+2,r*1.32,r*1.41,ink,'KaiTi');
  };
  if(type===0||type===6||formal){
    c.fillStyle='#08070825';c.fillRect(0,78,W,30);
    if(type===0||formal)mark(58,45,30,false);
    text(c,nameplate,type===0||formal?276:240,47,type===0||formal?334:412,59,fg,font);
    text(c,sub,240,90,398,18,fg);
  }else if(type===2||type===4||type===10){
    c.strokeStyle=fg;c.lineWidth=type===2?3:2;c.strokeRect(14,9,452,90);
    if(type===4){
      c.lineWidth=1;c.strokeRect(18,13,444,82);
      for(const x of [22,458])for(const y of [17,91]){c.fillStyle=fg;round(c,x,y,3)}
    }
    c.shadowBlur=1;c.shadowOffsetY=4;c.shadowColor='#190f0b89';
    text(c,nameplate,240,59,411,serif?71:64,fg,font);
    c.shadowOffsetY=0;c.shadowBlur=0;
  }else if(type===5||type===9){
    c.fillStyle=fg;c.fillRect(0,0,104,108);
    mark(56,53,35,true);
    text(c,nameplate,284,45,328,59,fg,font);
    text(c,sub,282,86,319,18,fg,'Microsoft YaHei',400);
  }else if(type===1||type===7){
    band(c,14,12,.759,26,fg,fg);band(c,14,96,.759,26,fg,fg);
    text(c,nameplate,240,57,417,66,fg,serif?font:'SimHei');
  }else{
    const a=Math.min(368,84*name.length);
    c.shadowColor='#08060577';c.shadowOffsetY=3;
    for(const [k,ch] of [...name].entries()){
      const x=(type===8?202:240)+a*((k+.5)/name.length-.5);
      text(c,ch,x,56,a/name.length*.934,width,fg,font);
    }
    c.shadowOffsetY=0;
    if(type===8){
      c.fillStyle=fg;c.fillRect(397,23,3,62);
      const glyphs=sub.split(/[ 　]/).filter(Boolean)[0].slice(-2);
      for(const [i,key] of [...glyphs].entries())text(c,key,434,39+31*i,33,27,fg,'KaiTi');
    }
  }
  const sheen=c.createLinearGradient(0,0,0,108);
  sheen.addColorStop(0,'#09060780');sheen.addColorStop(.3,'#fff8df10');sheen.addColorStop(.78,'#e2c79f04');sheen.addColorStop(1,'#140d0c47');
  c.fillStyle=sheen;c.fillRect(0,0,W,H);
  for(const x of [13,467])for(const y of [11,97]){
    c.fillStyle='#16171899';round(c,x,y,2.2);c.fillStyle='#c4b7a498';round(c,x,y-1,1.3);
  }
}

export const noticeUV=(id)=>{
  if(id<8)return [((id%4)+.012)/4,(2-Math.floor(id/4)+.05)/19,.976/4,.9/19];
  return [((id-8)+.016)/4,.081/19,.968/4,.838/19];
};
function notices(c){
  const extras=[
    ['桃花源大道南路','157','#11476a'],['桃花源大道南段','86 附 96','#164e77'],
    ['前台服务','请按铃','#3d2c25'],['欢迎入住','御 锦 湾','#46322b'],
    ['车辆慢行','让行人先过','#b13727'],['雨天路滑','小心台阶','#a34a21'],
    ['暂停营业','有事外出','#292d2c'],['取衣凭条','请妥善保管','#354c49'],
    ['绿豆粉','手 工 现 烙','#a43f20'],['鲜豆花','每 日 现 磨','#262d27'],
    ['打油茶','现 做 现 泡','#386258'],['老腊肉','农 家 烟 熏','#97382b']
  ];
  for(const [j,[label,sub,bg]] of extras.entries()){
    c.save();c.translate(j%4*W,(16+Math.floor(j/4))*H);
    c.fillStyle=bg;c.fillRect(0,0,W,H);c.lineWidth=2;c.strokeStyle='#fff5db';c.strokeRect(14,10,452,88);
    if(j<2){
      text(c,label,158,56,254,36,'#fcfbf4');
      c.fillStyle='#fff';c.fillRect(299,23,2,62);
      text(c,sub,378,55,141,59,'#fcfbf4');
    }else{
      text(c,label,157,58,237,58,'#fee9c5','KaiTi');
      text(c,sub,369,59,143,28,'#f5e5cc');
    }
    c.restore();
  }
}
export function shopSigns(){
  const [cols,rows,count]=capacities;
  return Array.from({length:count},(_,sheet)=>{
    const image=document.createElement('canvas');
    image.width=W*cols;image.height=H*rows;
    const c=image.getContext('2d');
    c.textAlign='center';c.textBaseline='middle';
    for(let j=0;j<sheetSize;j++){
      const slot=sheet*sheetSize+j,t=tenants[slot];
      if(!t)break;
      c.save();c.translate(j%cols*W,Math.floor(j/cols)*H);
      paint(c,t);c.restore();
    }
    if(sheet===count-1)notices(c);
    return {image};
  });
}

