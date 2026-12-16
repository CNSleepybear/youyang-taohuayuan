import {stopList,lineKey} from './transit.js';
import {localSign,districtUV} from './district-art.js';
import {packageRow} from './packaging.js';
import {transitArt} from './wayfinding.js';
import * as T from '../dayou/engine.js';
import {drawLetters,isPlacard,placard} from './lettering.js';
import {sites,crossings,avenues,beamBridge} from './plan.js';
import {MAT} from './mesh.js';
import {boardUV,sheetSize,tenant} from './merchants.js';

// Colour, secondary line and a choice of six photographed shop types. Fictional
// storefronts are intentionally kept separate from the named public buildings.
export const trades=[
  ['龚滩绿豆粉',0,0,'手工现烙  ·  牛肉粉  ·  杂酱面'],['桥头副食',1,1,'日用百货　粮油　冷饮'],
  ['桃源果行',2,2,'时令水果  ·  新鲜蔬菜'],['好邻居药房',3,3,'用心服务　关爱家人'],
  ['酉州茶馆',4,4,'宜居茶  ·  盖碗茶'],['巷口理发',5,5,'剪　烫　染　护'],
  ['土家油茶汤',0,4,'油香　糍粑　荞粑粑'],['转角便利店',1,3,'烟酒副食　生活用品'],
  ['山里鲜',2,6,'新鲜蔬果  ·  产地直供'],['同春堂',3,4,'中药饮片　参茸滋补'],
  ['摆手老火锅',4,0,'牛油锅底　现切黄牛肉'],['时光美发',5,7,'造型　护理　设计'],
  ['碗碗米豆腐',0,2,'麻辣洋芋  ·  凉面  ·  凉粉'],['武陵土特产',1,4,'花田贡米　酉州茶油'],
  ['阿婆菜铺',2,3,'青菜　豆腐　土鸡蛋'],['文具书店',1,1,'文具用品  ·  辅导资料'],
  ['酉水豆腐鱼',4,6,'家常菜　土家腊肉　酉阳麻鸭'],['酉城照相馆',5,5,'证件照　相片冲印'],
  ['一碗小面',0,0,'豌杂面  ·  抄手  ·  水饺'],['街坊超市',1,2,'米　面　粮　油'],
  ['家乡果蔬',2,7,'脐橙　蜜柚　猕猴桃'],['正街五金',1,1,'水暖器材　工具　电线'],
  ['酉州八大碗',4,4,'土家烧白  ·  魔芋鸭'],['钟多眼镜',5,3,'验光　配镜　维修'],
  ['三姐烧烤',0,6,'烤鱼  ·  铁板烧  ·  夜宵'],['粮油门市',1,5,'大米　面粉　菜油'],
  ['青石巷花店',2,7,'鲜花　盆景　绿植'],['小熊杂货铺',1,0,'糖果糕点　日用百货'],
  ['河街饭店',4,2,'柴火饭　油渣鲊海椒'],['老城修表',5,1,'钟表维修　换电池']
];
const palette=[
  ['#aa2820','#fff1c8'],['#124474','#fff9e8'],['#edb053','#471c11'],
  ['#106756','#fff9d9'],['#40241d','#fad8a2'],['#ded7c3','#263a42'],
  ['#662129','#ffe1a0'],['#20434d','#faf2dd'],['#173e60','#fffdf1']
  ,['#c7c8c1','#8d241f'],['#186190','#f3e4c9']
];
export const headlines={
  '城南汽车站':['酉阳汽车南站',9,'Youyang  South  bus  station'],
  '城北汽车站':['酉阳汽车北站',9,'Youyang  North  Bus  Station'],
  '民族小学':['酉阳县民族小学',4,'桃花源大道南路 74 号'],
  '桃花源中学':['桃花源中学',9,'TAOHUAYUAN   MIDDLE   SCHOOL'],
  '实验小学':['酉阳县实验小学',4,'红光巷 3 号'],
  '县人民医院':['酉阳县人民医院',3,'YOUYANG    PEOPLE’S    HOSPITAL'],
  '紫园广场':['紫园广场',7,'ZIYUAN    SQUARE'],
 '佳惠生活广场':['佳惠生活广场',0,'JIA HUI   PLAZA'],
  '亚伸广场':['亚伸广场',6,'YASHEN   PLAZA'],
  '碧津广场':['碧津广场',4,'BIJIN    SQUARE'],
  '街心花园':['街心花园',3,'J I E X I N    G A R D E N'],
  '邮政局':['中国邮政',3,'酉 阳 邮 政　　CHINA POST'],
  '西山沟':['西 山 沟',1,'XISHANGOU']
};
const special=[
  ['雅浦泉',8],['瓶贴',4],['袋贴',4],
  ['酉阳烙粉',0,'现烙绿豆粉　　牛肉粉　　肉丝炒粉'],['汤粉',5],['炒粉',5],
  ['河街成衣',4,'针织　衬衫　外套'],['布艺店',6,'床单　枕套　被面'],['日杂百货',1,'塑料日用　家居用品'],
  ['竹编山货',4,'米箩　簸箕　土特产'],['裁缝店',1,'制衣　改衣　扦裤脚'],
  ...crossings.filter(t=>beamBridge(t.id)).map(t=>['石刻'+t.name,9]),
  ['钟灵山大道东路',8],['东风坝指路',8],['河滨公园',4],['水暖五金',1,'水管　电线　五金零售'],['汽修门市',5,'补胎　洗车　保养'],
  ['名品',5,'寄 售   ·   回 收'],['酒店餐厅',4],['球室',5],['银行服务',3],['欢迎光临',0],
  ...[...'久龍酒店'].map(t=>['侧字'+t,9]),
  ['红光巷',8],['桃花源大道南路',8],['南路74',1],['红光3',1],
  ['冰品',0],['文具',1],['实验小学门牌',8],['课外阅读',3],['新华文具',0,'学生用品　打印复印'],
  ['晨光书屋',1,'图书　文具　美术用品'],['文印室',5,'打印　复印　装订'],
  ['正气卓越　责任担当',0],['健善达观　共荣成长',0],
  ['放学慢行',0],['校门前',0],['橱窗',10],['山墙',9],
  ['小食店',6,'抄手　小面　米粉'],['副食店',1,'饮料　冷饮　文具'],['早点',0,'豆浆　包子　馒头'],
  ['书报亭',3],['护学',8],
  ['汇升广场',6],['亚伸广场',4],['重庆银行',5,'BANK OF CHONGQING'],
  ['小商品街',8],['酉州路',8],['西山沟  ↑',8],['24h 自助银行',0],['佳惠超市',0],
  ['酉阳县汽车南站',10],['武鞍路',8],['钟灵山大道西路',8],['钟灵书院',4],
  ['酉州',4],['南门',4],['外 科 楼',0],['门 急 诊 楼',0],['酉阳医院',0],
  ['酉州烧烤',5],['鲜面铺',0],['小卖部',5],['蓝车牌',8],['绿车牌',8],['黄车牌',8],['出租',10],['急救车',9],['号牌急救',1],['麻辣洋芋',0],['4.5',5],
  ['酉州古城',4],['桃花源',4],['碧津桥',4],['桃花源广场',4],['河街',4],['红卫桥',4],
  ['候 车 厅',1,'WAITING HALL'],['售 票 处',1,'TICKETS'],['出 站 口',1,'EXIT'],
  ['门 诊',3,'OUTPATIENT'],['急 诊',0,'EMERGENCY'],['住 院 部',3,'INPATIENT'],
  ['供销合作社',5],['国营饭店',5],['新华书店',5],['百货门市部',5],['茶馆',5],
  ['南客运',7],['北客运',7],['酉 阳 公 交',3],['招 手 即 停',0],
  ['桃花源大道  ↑',8],['沿 河 步 道',3],['金水岸',7],['注意行人',0],
  ['世界上有两个桃花源',0],['一个在您心中　一个在重庆酉阳',0]
];
export const artKey=(name)=>'立面'+name;
const design=[];
for(const [shop,,ink,caption] of trades)design.push([shop,shop,ink,caption]);
for(const {name} of sites)design.push([artKey(name),...headlines[name]]);
for(const [name,ink,caption] of special)design.push([name,name,ink,caption]);
for(const label of [...crossings.map(c=>c.name),...avenues]){
  design.push(['路牌'+label,label,8,'']);
}
for(const name of ['增强防范','依法禁毒','预防诈骗','关爱学生','文明礼让','安全出行'])design.push(['过街'+name,name,0]);
for(const key of ['公交上','公交下','过街灯','计时','公交车身','玉柱路口',...stopList.map(t=>'站点'+t.index)]){
  design.push([key,key,8]);
}
for(const line of [101,102])for(const up of [false,true])design.push([lineKey(line,up),'',8]);
for(const label of ['绿水青山','美丽酉阳','共同守护','礼让行人'])design.push(['过街'+label,label,0]);
design.push(['文体店','文体店',6,'文具　球类　美术用品']);
export const signColumns=8;
const cols=signColumns,rows=32,W=512,H=128;
const index=new Map(design.map(([key],i)=>[key,i]));
function spaced(ctx,text,x,y,w,size,color,style='bold',family='"Microsoft YaHei","Noto Sans CJK SC",sans-serif'){
  if(!text)return;
  ctx.font=style+' '+size+'px '+family;
  ctx.fillStyle=color;
  ctx.fillText(text,x,y,w);
}
export function signAtlas(){
  if(design.length>cols*(rows-6))throw Error('街牌图集已满');
  const c=document.createElement('canvas');
  c.width=cols*W;c.height=rows*H;
  const ctx=c.getContext('2d');
  ctx.textAlign='center';ctx.textBaseline='middle';
  design.forEach(([key,label,k,caption],i)=>{
    ctx.save();ctx.translate(i%cols*W,Math.floor(i/cols)*H);
    const [bg,fg]=palette[k];
    ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
    const font=k===4||k===9?'"STKaiti","KaiTi",serif':undefined;
    if(key==='南客运'||key==='北客运'){
      ctx.fillStyle='#191e1f';ctx.fillRect(0,0,W,H);
      const stations=key==='南客运'?['秀山','李溪']:['黔江','彭水'];
      stations.forEach((to,j)=>{
        spaced(ctx,'酉 阳    ⇌    '+to[0]+' '+to[1],W/2,34+64*j,464,53,'#ffb255');
      });
      ctx.restore();return;
    }
    if(key==='瓶贴'||key==='袋贴'){
      packageRow(ctx,key==='瓶贴'?0:1);ctx.restore();return;
    }
    if(transitArt(ctx,key,W,H)){
      ctx.restore();
      return;
    }
    if(key.startsWith('侧字')){
      ctx.fillStyle='#999596';ctx.fillRect(0,0,W,H);
      ctx.save();ctx.scale(3.561,1);
      spaced(ctx,key.slice(2),72,65,133,106,'#ffdacf','bold','KaiTi');ctx.restore();
    }else if(key==='球室'){
      const bg=ctx.createLinearGradient(0,0,W,H);
      bg.addColorStop(0,'#5fa789');bg.addColorStop(.43,'#d1ebea');bg.addColorStop(1,'#ecb0b4');
      ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
      spaced(ctx,'198 台 球',304,57,343,86,'#b32148','900','KaiTi');
      spaced(ctx,'台 球　娱 乐　休 闲　　　　　5 F',290,108,378,28,'#49365e');
      for(let j=0;j<3;j++){
        ctx.fillStyle=['#235128','#275992','#252322'][j];
        ctx.beginPath();ctx.arc(41+j*25,78-j*18,27,0,6.284);ctx.fill();
        ctx.fillStyle='white';ctx.beginPath();ctx.arc(46+j*25,72-j*18,9,0,6.284);ctx.fill();
      }
    }else if(key==='欢迎光临'){
      spaced(ctx,'久龍·利斯卡尔酒店欢迎您',256,70,485,98,'#f4cb99','normal');
    }else if(key==='实验小学门牌'){
      ctx.strokeStyle=fg;ctx.lineWidth=4;ctx.strokeRect(7,5,W-14,H-10);
      spaced(ctx,'实验小学    →',256,68,478,86,fg);
    }else if(key==='南路74'||key==='红光3'){
      ctx.fillStyle='#1b4b8d';ctx.fillRect(0,0,W,H);
      ctx.strokeStyle='#e7e7d8';ctx.lineWidth=4;ctx.strokeRect(8,7,W-16,H-14);
      spaced(ctx,key==='南路74'?'桃花源大道南路':'红 光 巷',181,70,306,66,fg);
      spaced(ctx,key==='南路74'?'74':'3',416,67,129,107,fg);
    }else if(key==='冰品'){
      const grad=ctx.createLinearGradient(0,0,W,H);
      grad.addColorStop(0,'#98123b');grad.addColorStop(.65,'#de244a');grad.addColorStop(1,'#a00a32');
      ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
      spaced(ctx,'冰 凉 一 夏',177,59,265,63,'#fff7be','900','KaiTi');
      spaced(ctx,'雪  糕    ·    冰  淇  淋',175,104,264,21,'white');
      for(let i=0;i<3;i++){
        ctx.save();ctx.translate(395+51*(i-1),72);ctx.rotate((i-1)*.37);
        ctx.fillStyle='#cf9b62';ctx.fillRect(-5,18,10,38);
        ctx.fillStyle=['#f7e1ba','#532612','#ffbc3a'][i];
        ctx.beginPath();ctx.roundRect(-24,-52,48,83,16);ctx.fill();
        for(let j=0;j<4;j++){
          ctx.fillStyle=['#ddbc97','#8f6037','#df9535'][i];
          ctx.fillRect(-14+j*9,-32,3,43);
        }
        ctx.restore();
      }
    }else if(key==='护学'){
      ctx.strokeStyle=fg;ctx.lineWidth=4;ctx.strokeRect(7,5,W-14,H-10);
      spaced(ctx,'护 学 岗',256,68,476,97,fg);
    }else if(key==='校门前'||key==='放学慢行'){
      spaced(ctx,key==='校门前'?'学校门前　请勿停车':'前方学校　减速慢行',256,67,472,86,fg);
    }else if(key==='橱窗'||key==='山墙'){
      ctx.fillStyle=key==='橱窗'?'#165287':'#802718';ctx.fillRect(0,0,W,H);
      spaced(ctx,key==='橱窗'?'校 园 风 采':'钟 灵 书 院 旧 事',256,19,470,27,'#f5efbe');
      for(let k=0;k<5;k++){
        ctx.fillStyle='#eee9de';ctx.fillRect(7+k*101,36,92,86);
        ctx.fillStyle=['#275d4b','#3d688c','#427f75','#975a37','#493f58'][k];ctx.fillRect(12+k*101,40,82,29);
        for(let i=0;i<8;i++){
          ctx.fillStyle=i?'#7d7a69':'#9f2a15';
          ctx.fillRect(12+k*101,74+i*6,i===7?44:82,2);
        }
      }
    }else if(key.startsWith('过街')){
      const tint=ctx.createLinearGradient(0,0,0,H);
      const green=['绿水青山','美丽酉阳','共同守护'].includes(label);
      tint.addColorStop(0,green?'#075450':'#aa341e');tint.addColorStop(1,green?'#349057':'#dc8938');ctx.fillStyle=tint;ctx.fillRect(0,0,W,H);
      ctx.strokeStyle='#ffcf88';ctx.lineWidth=3;
      for(let j=0;j<4;j++){
        ctx.strokeRect(j*128+6,6,116,116);
        spaced(ctx,label[j],j*128+64,69,108,96,'#fff5d8');
      }
    }else if(key==='汤粉'||key==='炒粉'){
      const fried=key==='炒粉';
      ctx.fillStyle='#f1e3bd';ctx.fillRect(0,0,W,H);
      ctx.strokeStyle='#822412';ctx.lineWidth=4;ctx.strokeRect(9,7,W-18,H-14);
      ctx.fillStyle='#922d15';ctx.fillRect(9,9,108,H-18);
      spaced(ctx,fried?'炒':'汤',63,65,91,72,'#ffeab4');
      spaced(ctx,fried?'肉丝炒粉　｜　酸豇豆炒粉':'牛肉烙粉　｜　杂酱烙粉',307,69,358,39,'#592614');
    }else if(key==='急救车'){
      ctx.fillStyle='#e4e4de';ctx.fillRect(0,0,W,H);
      spaced(ctx,'120   医 疗 急 救',W/2,68,W-14,92,'#b22620');
    }else if(key==='号牌急救'){
      ctx.strokeStyle=fg;ctx.lineWidth=4;ctx.strokeRect(5,6,W-10,H-12);
      spaced(ctx,'渝H·YQ120',W/2,69,W-34,90,fg);
    }else if(key==='4.5'){
      ctx.fillStyle='#f8f5ed';ctx.fillRect(0,0,W,H);
      spaced(ctx,'4.5m',W/2,69,W-46,117,'#1e2021','900','Arial');
    }else if(k===8){
      ctx.strokeStyle=fg;ctx.lineWidth=4;ctx.beginPath();ctx.roundRect(8,8,W-16,H-16,13);ctx.stroke();
      spaced(ctx,label,W/2,H*.535,W-72,76,fg);
    }else{
      if(k===4||k===6){
        ctx.strokeStyle='#b99058';ctx.lineWidth=3;ctx.strokeRect(11,7,W-22,H-14);
        ctx.lineWidth=1;ctx.strokeRect(16,11,W-32,H-22);
      }
      const n=Array.from(label).length;
      const size=caption?70:94;
      const title=n<5?Array.from(label).join(' '):label;
      ctx.shadowColor='rgba(12,6,3,.42)';ctx.shadowBlur=3;ctx.shadowOffsetY=3;
      spaced(ctx,title,W/2,caption?49:67,W-60,size,fg,'bold',font);
      ctx.shadowColor='transparent';
      if(caption){
        spaced(ctx,caption,W/2,101,W-76,k===9?27:21,fg,k===9?'bold':'500');
        for(const side of [0,1]){
          ctx.fillStyle=fg;ctx.fillRect(27+side*(W-80),99,26,2);
        }
      }
    }
    const gl=ctx.createLinearGradient(0,0,0,H);
    gl.addColorStop(0,'rgba(0,0,0,.25)');gl.addColorStop(.2,'rgba(255,219,147,.055)');
    gl.addColorStop(1,'rgba(0,0,0,.1)');
    ctx.fillStyle=gl;ctx.fillRect(0,0,W,H);ctx.restore();
  });
  drawLetters(ctx);
  const tex=new T.CanvasTexture(c);tex.anisotropy=4;
  return tex;
}
export const signMat=name=>{
  const t=tenant(name);
  return t?MAT.shopSign+Math.floor(t.slot/sheetSize):localSign(name)?MAT.local:MAT.sign;
};
export function tile(key){
  const t=tenant(key);
  if(t)return boardUV(t);
  if(localSign(key))return districtUV(key);
  if(key.startsWith('班车')){
    const i=['秀山','李溪','黔江','彭水'].indexOf(key.slice(2));
    if(i<0)throw Error('未绘制班车 '+key);
    const [x,y,w]=tile(i<2?'南客运':'北客运');
    return [x,y+(i%2?0:.5/rows),w,.46/rows];
  }
  if(isPlacard(key))return placard(key,W*cols,H*rows);
  const i=index.get(key);
  if(i===undefined)throw Error('未绘制街牌 '+key);
  return [(i%cols+.008)/cols,1-(Math.floor(i/cols)+.976)/rows,.984/cols,.952/rows];
}
// A panel runs along the street. A page spans the street at fixed chainage.
export function sign(b,key,pos,w,h,side=1,page=false,intensity=.76){
  b.use(signMat(key),intensity).face(pos,w,h,0xffffff,side,tile(key),page);
  b.use();
}
