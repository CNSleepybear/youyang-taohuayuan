// Local landmarks are a separate sheet. A small image-array layer leaves the
// original 4096px signs, route boards and departure times at their full size.
import {drawBoard} from './board-art.js';
const brass=['#3a302d','#f6d693'],publicStone=['#dedbd3','#7f291f'];
const list=[
  ['土家八千',...brass,'钟南大道 1 号'],
  ['新闻中心','#284460','#e1e9e8','酉　阳'],
  ['人社',...publicStone,'','酉阳县人力资源和社会保障局'],
  ['人社服务','#174876','#ffffff','就业　 社保　 人才','人社服务大厅'],
  ['南路292','#073863','#ecebdd','桃花源大道南路','292'],
  ['供电','#f6f3ec','#006d61','用电咨询　　业务办理','供电营业厅'],
  ['法院',...publicStone,'','酉阳土家族苗族自治县人民法院'],
  ['服务中心','#204269','#f8f1e6','','诉讼服务中心'],
  ['伴山华府',...brass,'翠屏山大道南路'],
  ['盛世华典','#483637','#eed298','玉 柱 路'],
  ['酉州花园','#3b4240','#ffe4ab','玉 柱 路'],
  ['党校',...publicStone,'','中共酉阳自治县委党校'],
  ['阳光佳苑','#6e4130','#ffe6b9'],
  ['渝都百货','#892127','#fff4e7','服饰　 鞋帽　 针织　 箱包'],
  ['渝都入口','#692527','#ffdeb1','','商场入口'],
  ['幼儿园','#589186','#fff1cc','','翠屏山幼儿园'],
  ['水利','#294558','#e5f4fb','','酉阳自治县水利局'],
  ['便民超市','#c74230','#fff8d8','烟酒副食　粮油　日用品'],
  ['坝坝面','#f3b932','#551f17','牛肉面　肥肠面　酸辣粉'],
  ['米粉店','#b2331d','#ffe8c7','牛肉　杂酱　肉丝','早上好米粉'],
  ['酸汤鱼','#753120','#fde6a4','豆花　米豆腐　家常菜','酉水酸汤鱼'],
  ['鲜面坊','#bd7830','#fff8e3','手工面　饺皮　抄手皮'],
  ['理发','#293434','#d9d6c9','剪 发　染 烫','街坊理发'],
  ['生鲜行','#2f7849','#fffab8','蔬菜　时令鲜果'],
  ['小家电','#1466a1','#fcfdf5','家电销售　维修　配件','南城电器'],
  ['霓裳','#893939','#fff2c6','棉织　家居　床品','四季棉纺'],
  ['晒图','#eee8d6','#a32522','广告制作　图文装订','文印晒图'],
  ['包子铺','#33312b','#f1cf8c','现 蒸　现 卖','老面包子'],
  ['城南药房','#146852','#f3f5e7','药品　健康用品'],
  ['照相','#f9f4eb','#26607b','照相　冲印　影像制作','南城照相馆'],
  ['油茶馆','#82302b','#ffe2a6','油茶汤　糍粑　荞粑粑','油茶人家'],
  ['自行车行','#2f444a','#f2e6c6','自行车　电动车　维修','骑行车行'],
  ['公告','#225372','#eff5f9','公 示 栏','便民服务'],
  ['办事指引','#196997','#fdfcef','业务咨询 ｜ 办事指南'],
  ['人行入口','#31544d','#f8f3de','出入请慢行','人行入口'],
  ['公交候车','#1a586d','#edf1e4','请按序候车','酉阳公交']
];
const ids=new Map(list.map(([key],i)=>[key,i])),cols=3,rows=16,w=512,h=128;
export const localSign=name=>ids.has(name);
export function districtUV(name){
  const i=ids.get(name);
  return [(i%cols+.012)/cols,1-(Math.floor(i/cols)+.958)/rows,.976/cols,.916/rows];
}
export function districtArt(){
  if(ids.size!==list.length||ids.size>cols*(rows-4))throw Error('检查地名牌图集');
  const image=document.createElement('canvas');
  image.width=w*cols;image.height=h*rows;
  const c=image.getContext('2d');
  c.textAlign='center';c.textBaseline='middle';
  function line(txt,y,size,color,family='Microsoft YaHei',weight=700){
    c.font=weight+' '+size+'px "'+family+'","Noto Sans CJK SC",sans-serif';
    c.fillStyle=color;c.fillText(txt,256,y,w-43);
  }
  for(const [i,[key,bg,fg,sub,caption]] of list.entries()){
    const label=caption||key;
    c.save();c.translate(i%cols*w,Math.floor(i/cols)*h);
    c.fillStyle=bg;c.fillRect(0,0,w,h);
    const formal=bg===publicStone[0],residence=[0,8,9,10,12].includes(i);
    if(residence||formal||key==='南路292'){
      c.strokeStyle=fg;c.lineWidth=formal?2:3;c.strokeRect(13,9,486,110);
    }
    if(key==='南路292'){
      line(sub,33,34,fg);line('292',86,67,fg,'Arial');
    }else{
      if(residence||i===13||i===30){
        c.shadowOffsetY=3;c.shadowColor='#151410';c.shadowBlur=3;
      }
      const text=label.length===4?Array.from(label).join(' '):label;
      const font=formal?'SimSun':(residence||[20,27,30].includes(i))?'KaiTi':'Microsoft YaHei';
      line(text,sub?50:68,formal?61:sub?76:89,fg,font);
      c.shadowBlur=0;c.shadowOffsetY=0;
      if(sub)line(sub,99,23,fg,'Microsoft YaHei',500);
    }
    const gloss=c.createLinearGradient(0,0,0,128);
    gloss.addColorStop(0,'#1b120e55');gloss.addColorStop(.28,'#f5d3af0a');gloss.addColorStop(1,'#29180925');
    c.fillStyle=gloss;c.fillRect(0,0,w,h);c.restore();
  }
  drawBoard(c);
  return {image};
}

