import {destination,stopList} from './transit.js';

// The station panel, matrix display and small printed route diagram share the
// same atlas. The address at the road is the stop name used by the district.
export function transitArt(c,key,w,h){
  const fill=(x,y,a,b,color)=>{c.fillStyle=color;c.fillRect(x,y,a,b)};
  function label(s,x,y,width,sz,color,font='"Microsoft YaHei", sans-serif'){
    c.fillStyle=color;c.font='bold '+sz+'px '+font;
    c.fillText(s,x,y,width);
  }
  const pale='#f1f3df',ink='#114561',red='#b53325',navy='#113455';
  if(key.startsWith('石刻')){
    fill(0,0,w,h,'#c5beaf');
    for(const gap of [4,11]){
      c.strokeStyle=gap===4?'#958976':'#e2d8c6';
      c.lineWidth=gap===4?4:2;c.strokeRect(gap,gap,w-2*gap,h-2*gap);
    }
    const text=Array.from(key.slice(2)).join('　'),font='"STKaiti", "KaiTi", "SimSun", serif';
    label(text,w/2+3,71,w-90,91,'#efe5ce',font);
    label(text,w/2,67,w-90,91,'#70493e',font);
  }else if(key==='东风坝指路'){
    fill(0,0,w,h,'#0e517a');
    c.strokeStyle='#f3f0df';c.lineWidth=4;
    c.beginPath();c.roundRect(6,5,w-12,h-10,7);c.stroke();
    label('城北车站',122,46,187,42,pale);
    label('钟灵山大道西路',122,91,185,23,pale);
    label('东风坝',385,46,171,42,pale);
    label('钟灵山大道东路',388,91,181,23,pale);
    fill(246,31,9,75,pale);fill(253,59,33,9,pale);
    for(const [x,y,angle] of [[250,17,0],[302,63,Math.PI/2]]){
      c.save();c.translate(x,y);c.rotate(angle);
      c.fillStyle=pale;c.beginPath();c.moveTo(0,0);c.lineTo(-15,22);c.lineTo(15,22);c.closePath();c.fill();c.restore();
    }
  }else if(/^(10[12])(上行|下行)$/.test(key)){
    const line=Number(key.slice(0,3)),up=key.endsWith('上行');
    fill(0,0,w,h,'#130f13');
    label(line,93,63,145,85,'#ffb456','Arial');
    label(destination(line,up),335,68,295,59,'#ff6130');
    for(let x=0;x<w;x+=5)fill(x,0,1,h,'#230c1255');
    for(let y=0;y<h;y+=5)fill(0,y,w,1,'#170d1055');
  }else if(key.startsWith('站点')){
    const stop=stopList[+key.slice(2)],other=stopList[stop.index+stop.side];
    const next=other&&other.e===stop.e?other.name:'';
    fill(0,0,w,h,navy);
    fill(2,2,108,124,'#f4f0df');fill(15,62,81,3,ink);
    label(101,57,36,90,45,ink,'Arial');
    label(stop.both?'102':'公交',57,96,85,stop.both?44:32,ink);
    label(stop.name,308,54,335,69,pale);
    label(next?'下一站　'+next:'酉 阳 公 交',305,107,317,22,'#c0ddf1');
  }else if(key==='公交上'||key==='公交下'){
    const up=key==='公交上',list=stopList.filter(t=>t.e===up);
    if(!up)list.reverse();
    fill(0,0,w,h,'#e9e5d3');
    for(let j=0;j<2;j++){
      const color=j?red:ink,half=j*62;
      fill(9,half+4,69,50,color);
      label(101+j,44,half+31,62,29,pale,'Arial');
      fill(91,half+13,411,3,color);
      const names=j?list.filter(v=>v.both):list;
      names.forEach(({name},i)=>{
        const x=104+372*i/(names.length-1);
        c.fillStyle=ink;c.beginPath();c.arc(x,half+14,6,0,6.3);c.fill();
        label(name,x,half+34,Math.floor(372/(names.length-1))-5,13,color);
      });
      label('开往 '+destination(101+j,up),296,half+51,260,11,color);
    }
  }else if(key==='计时'){
    fill(0,0,w,h,'#08080a');
    for(let i=0;i<10;i++)label(i,(i+.5)*w*.1,h*.496,w*.082,99,'#fff','Consolas');
  }else if(key==='过街灯'){
    fill(0,0,w,h,'#080808');
    for(let k=0;k<2;k++){
      const x=k*128+64;
      c.fillStyle='#fff';c.beginPath();c.arc(x+k*7,23,10.7,0,6.29);c.fill();
      c.lineWidth=10;c.lineCap='round';c.strokeStyle='#fff';
      for(const j of [-1,1]){
        c.beginPath();c.moveTo(x+(k?2:j*7),40);c.lineTo(x+j*17,54);c.lineTo(x+j*(k?33:17),63);c.stroke();
        c.beginPath();c.moveTo(x+j*(k?0:8),71);c.lineTo(x+j*(k?18:8),88);c.lineTo(x+j*(k?28:8),108);c.stroke();
      }
      c.lineWidth=19;c.beginPath();c.moveTo(x+k*5,44);c.lineTo(x-k*5,72);c.stroke();
    }
    for(const [i,t] of [...'行人等候'].entries())label(t,288+i*62,65,55,68,'#fff');
  }else if(key==='公交车身'){
    fill(0,0,w,h,'#dedfd7');label('酉 阳 公 交',w/2,h*.53,465,85,ink);
  }else if(key.endsWith('车牌')){
    const yellow=key[0]==='黄',electric=key[0]==='绿',color=yellow||electric?'#18262a':'#eceade';
    fill(0,0,w,h,yellow?'#f0ae30':electric?'#80dfa1':'#174494');
    c.strokeStyle=color;c.lineWidth=4;c.strokeRect(5,6,w-10,h-12);
    label(yellow?'渝H·Y0102':electric?'渝H·D30128':'渝H·Y6119',w/2,69,w-31,95,color);
  }else if(key==='出租'){
    fill(0,0,w,h,'#173d4b');fill(0,12,158,h-24,'#efece5');
    label('TAXI',78,h*.533,133,69,'#286d78','Arial');
    label('出 租 车',332,h*.53,288,83,'#e9efd4');
  }else if(key==='酉州烧烤'){
    fill(0,0,w,h,'#eee9dd');fill(273,2,237,h,'#a4241c');
    fill(18,96,467,25,'#b4472c');
    label('酉 州',141,55,218,81,'#143548','KaiTi,serif');
    label('烧 烤',389,58,181,75,'#fff','KaiTi,serif');
    label('铁板串串   •   锡纸烤鱼    •    夜宵小吃',244,106,365,20,'#fff');
  }else if(key==='玉柱路口'){
    fill(0,0,w,h,'#104a80');fill(16,83,480,2,'#daebeb');
    label('玉 柱 路',256,47,310,64,'#fff');
    label('YU  ZHU  LU',256,101,290,23,'#fff');
    label('西',45,47,44,31,'#eee');label('东',465,47,44,31,'#eee');
  }else return false;
  return true;
}

