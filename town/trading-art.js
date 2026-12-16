// All words and graphics on this sheet are typeset locally. A separate set
// of photographic interiors supplies the meal, bedroom and arcade cutouts.
import {MAT} from './mesh.js';

const rect={
  铺标:[0,0,622,92],彩妆:[630,0,162,92],试用:[800,0,192,37],补水:[800,44,58,48],玫瑰:[865,44,58,48],山茶:[930,44,62,48],
  双梯:[0,100,474,82],运动:[482,100,510,82],
  乐玩客:[0,190,689,86],健身:[697,190,295,86],
  竞技:[0,284,211,416],彩格:[219,284,180,155],咖啡:[407,284,160,155],K派:[575,284,417,155],
  指示:[219,447,326,121],清影:[553,447,439,54],二楼:[553,508,439,60],
  太平鸟:[219,576,322,124],红底:[549,576,443,67],数码厅:[549,650,209,50],到达:[766,650,226,50],
  旅店:[0,708,638,284],欢迎:[646,708,168,284],餐牌:[822,708,170,284]
};
export function printUV(id){
  const [x,y,w,h]=rect[id];
  return [(x+2)/1000,1-(y+h-2)/1000,(w-4)/1000,(h-4)/1000];
}
export function print(b,id,pos,w,h,side=1,page=false,gain=.81){
  b.use(MAT.print,gain).face(pos,w,h,0xffffff,side,printUV(id),page);
}
export function windowUV(i){
  return [i%2*.5+.006,(2-Math.floor(i/2))/3+.007,.488,.319];
}
export function image(b,i,pos,w,h,side=1,page=false,gain=.74){
  b.use(MAT.arcadeView,gain).face(pos,w,h,0xffffff,side,windowUV(i),page);
}
export function shopArt(view,poster){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=2000;
  const c=canvas.getContext('2d');
  c.scale(2,2);
  c.textAlign='center';
  c.textBaseline='middle';
  const fill=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  const label=(word,x,y,size,w,color='#fff',font='"Microsoft YaHei"')=>{
    c.fillStyle=color;
    c.font='bold '+size+'px '+font+',sans-serif';
    c.fillText(word,x,y,w);
  };
  const area=(name,bg,fn)=>{
    const [x,y,w,h]=rect[name];c.save();c.translate(x,y);
    c.beginPath();c.rect(0,0,w,h);c.clip();fill(0,0,w,h,bg);fn(w,h);
    c.restore();
  };
  const pic=(i,x,y,w,h)=>{
    const [u,v,du,dv]=windowUV(i),im=view.image;
    const a=im.naturalWidth||im.width,b=im.naturalHeight||im.height;
    c.drawImage(im,u*a,(1-v-dv)*b,du*a,dv*b,x,y,w,h);
  };
  const dots=(x,y,r,color)=>{
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  };
  const light='#f7f8ed',red='#c4181f';
  area('铺标',red,(w,h)=>{
    label('乡村基',116,47,61,174,light,'KaiTi');
    label('川味现炒更下饭',412,47,44,375,light);
    fill(0,h-6,w,4,'#e0a844');
  });
  area('彩妆','#d58c95',(w,h)=>{
    fill(0,0,84,h,'#974558');
    label('春日礼遇',42,39,19,75,'#fff7d6','KaiTi');
    label('SPRING',42,62,11,63);
    for(let i=0;i<3;i++){
      const x=90+i*23,y=22+Math.abs(1-i)*13;
      dots(x+10,51,21,'#f5d6d3');
      fill(x+5,y-12,9,19,'#b08d69');
      fill(x,y,18,72-y,'#da9394');
      fill(x+1,y+11,16,13,light);
      fill(x+3,y+17,12,2,'#ad7768');
    }
  });
  area('试用','#743134',()=>label('护肤体验区',95,19,21,136,'#fff0dc'));
  for(const [i,n] of ['补水','玫瑰','山茶'].entries()){
    area(n,['#eee4cb','#e5c3ae','#eee1cd'][i],(w,h)=>{
      dots(w*.5,10,5,'#af7a56');
      label(n,w*.5,24,15,46,'#6c3c39','KaiTi');
      fill(11,35,w-22,2,'#ab5b5d');
    });
  }
  area('双梯','#262531',()=>{
    fill(4,4,67,73,red);label('尚客优',38,32,20,62);label('Hotels',38,55,14,63);
    label('尚 客 优 酒 店',241,44,54,312);
    fill(405,9,57,61,red);label('5F',434,43,37,54);
  });
  area('运动','#edb416',()=>{
    fill(247,0,263,86,'#533256');
    label('酉曼巴体育',120,38,40,204,light);
    label('曼巴音乐西餐厅',372,38,29,222,light);
    for(const k of [-1,1])fill(240+k*128,64,107,3,light);
  });
  area('乐玩客','#221426',(w,h)=>{
    const cols=['#ff2622','#ffe429','#37e567','#53ccfa','#6c77ee','#f42eab'];
    const g=c.createLinearGradient(0,0,w,0);
    cols.forEach((q,j)=>g.addColorStop(j/5,q));
    c.shadowBlur=8;c.shadowColor='#ee2274';
    for(let j=0;j<110;j++)for(const y of [6,79])dots(4+j*6.23,y,2.2,cols[Math.floor(j/19)]);
    c.shadowBlur=0;
    label('乐 玩 客 潮 玩 城',316,43,62,517,g);
    label('3F',626,46,34,63);
  });
  area('健身','#322b2f',()=>label('迈 动 健 身  5F',147,44,48,268,light));
  area('竞技','#272635',()=>{
    const g=c.createLinearGradient(0,0,0,415);
    g.addColorStop(0,'#181528');g.addColorStop(.49,'#812b20');g.addColorStop(1,'#293138');
    fill(0,0,215,416,g);
    for(let i=0;i<21;i++)fill(10+(i*169)%156,27+(i*7)%121,27,2,i%2?'#ffbf6e':'#ec572c');
    for(const [i,ch] of [...'曼巴西餐厅'].entries())label(ch,44+i*28,57+i*18,47,53,'#ffd47a','KaiTi');
    label('音乐 · 西餐 · 咖啡',106,196,18,192,light);
    label('YOUMANBA',106,252,31,189,'#fabd55');
    label('全民健身中心',106,281,23,187,light);
    const a='#689874';
    fill(21,305,169,90,a);
    c.strokeStyle='#dde7db';c.lineWidth=1.8;
    c.strokeRect(28,311,155,79);c.strokeRect(28,329,23,41);c.strokeRect(160,329,23,41);
    c.strokeRect(105,311,1,79);
    c.beginPath();c.arc(105,350,13,0,Math.PI*2);c.stroke();
  });
  area('彩格','#46393e',()=>{
    for(let j=0;j<9;j++)fill(27+j%3*45,14+Math.floor(j/3)*44,34,34,
      ['#ed49a9','#5087bb','#94e12a','#18bcef','#ae142b','#67dbdf','#cfef31','#eadfe4','#fd9455'][j]);
    label('CUBE',88,74,11,36);
  });
  area('咖啡','#27356e',()=>{
    dots(79,85,43,'#fbf9ee');dots(96,68,42,'#27356e');
    c.strokeStyle='#fefbf5';c.lineWidth=7;c.beginPath();
    for(const k of [-1,1]){
      c.moveTo(80,76);c.lineTo(80+k*27,40);c.lineTo(80+k*46,31);
      c.moveTo(80+k*27,40);c.lineTo(80+k*29,19);
    }
    c.stroke();dots(84,73,16,'#fbf9ee');
  });
  area('K派','#232023',()=>{
    label('K　派',188,59,98,321,red);
    for(let i=0;i<4;i++)dots(73+i*59,128,15,['#429ecf','#ed4591','#dfad29','#188672'][i]);
    label('4 F',343,123,41,76,'#edcc6a');
  });
  area('指示','#16283a',()=>label('桃花源大道中路   136',163,62,51,295,light));
  area('清影','#19293e',()=>{
    dots(27,27,17,'#237a9f');dots(27,27,11,'#77cddf');
    for(const [j,n] of [...'清影艺术培训中心→'].entries()){
      c.save();c.translate(69+j*43,27);c.rotate(-Math.PI/2);
      label(n,0,1,35,39,'#e9f8ff');
      c.restore();
    }
  });
  area('二楼','#203343',()=>label('城市便捷酒店    |    2 F',219,31,38,399,'#93ffe7'));
  area('太平鸟','#422c72',()=>{
    label('PEACEBIRD',161,42,46,296,light,'Georgia');
    label('太 平 鸟 男 装',161,93,26,252,light);
  });
  area('红底','#a72e23',()=>{
    label('欢迎光临',219,34,42,338,'#ffffe9','KaiTi');
  });
  area('数码厅','#63564f',()=>{
    label('HUAWEI',104,27,38,194,'#dbd6cb','Arial');
  });
  area('到达','#362d29',()=>{
    label('↖  2F   |   生活超市  ↑',113,26,22,204,'#f6e7c4');
  });
  area('旅店','#eeede7',()=>{
    const titles=['五星大床','现代淋浴','自助洗衣','自助餐厅','极速 WIFI','自助商务'];
    for(let j=0;j<6;j++){
      const a=(j%3)*164,h=Math.floor(j/3)*142,flip=j>=3;
      fill(a+(flip?82:0),h,82,142,j%2?'#c49323':'#126685');
      const source=poster.image,W=(source.naturalWidth||source.width)/3,H=(source.naturalHeight||source.height)/2;
      c.drawImage(source,W*(j%3)+4,H*Math.floor(j/3)+4,W-8,H-8,a+(flip?0:82),h,82,142);
      label(titles[j],a+(flip?123:41),h+74,15,73,light);
    }
    for(let j=0;j<2;j++){
      const y=j*119+25;
      fill(519,y,76,16,'#27506b');
      label(j?'前台服务':'客房信息',557,y+9,12,64);
      const lines=j?['城市便捷酒店','酉阳桃花源店','桃花源大道中路','一三六号　六幢','请往右侧入口 →']:['二楼　前台','客房　双床房','公共休闲区','行李寄存','无线网络'];
      for(const [i,s] of lines.entries())label(s,562,y+27+i*13,10,115,'#464649');
    }
  });
  area('欢迎','#194884',()=>{
    const g=c.createLinearGradient(0,0,0,284);
    g.addColorStop(0,'#161526');g.addColorStop(.484,'#9ea3ad');g.addColorStop(1,'#173971');
    fill(0,0,168,284,g);
    label('城市便捷酒店',84,32,13,149);
    label('City Comfort Inn',84,49,8,122);
    c.save();c.beginPath();c.arc(84,139,68,0,2*Math.PI);c.clip();
    pic(4,-16,71,204,136);c.restore();
    label('欢 迎  您',84,239,25,143);
  });
  area('餐牌','#f3bd57',()=>{
    label('川 味 现 炒',86,34,27,152,'#8a211d','KaiTi');
    pic(5,2,68,166,126);
    label('辣椒炒肉',86,226,32,142,'#6b2618');
    label('家 常 味 道',86,263,14,142,'#ae2516');
  });
  return {image:canvas};
}

