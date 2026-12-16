// Art direction for the unnamed shops only. Each tenancy points to a
// specific rear wall and one of six physical arrangements near the door.
// Neither the labels nor the allocation are intended as a business register.
const boards=[
  // House colour, furniture, service line, six signboards.
  [0,0,'豌杂面　抄手　肥肠面','田氏小面 老味道抄手 麦香面庄 手擀面馆 三孃臊子面 两口子面馆'],
  [1,1,'副食　冷饮　日用品','惠友副食 家和便利 小街百货 春兰副食 四季便利 祥和小卖部'],
  [2,2,'时令鲜果　蔬菜','柑橘人家 青禾果蔬 鲜果园 美美果行 自家菜园 果然甜'],
  [3,3,'医药零售','华康药房 安民药店 健民药房 福安药房 永康药店 平价大药房'],
  [4,4,'土家腊肉　合渣　家常菜','土家三大碗 吊脚楼家常菜 老院子饭馆 柴火灶 米香饭庄 农家小炒'],
  [5,5,'剪发　造型　烫染','金剪子 小冉理发 春霞发屋 丝艺造型 老张理发 美丝美发'],
  [1,1,'文体用品　学生用具','学友文具 一枝笔 智慧文体 书香文具 晴天文具 学生天地'],
  [1,1,'复印　装订　印刷','立新图文 快捷文印 华兴办公 朝阳快印 红点图文 晨曦印务'],
  [5,1,'图书　教辅　报刊','山城书屋 知行书店 桃花书屋 晨读书店 三味书社 文海书店'],
  [1,1,'水电配件　装修辅料','老李五金 电工器材 万家水暖 工具门市 恒达五金 永兴建材'],
  [2,0,'包子　花卷　馒头','高家包子 早点铺 热馒头 蒸笼香 手工包点 二两生煎'],
  [2,2,'本地菜　鲜水果','小刘果行 翠园蔬菜 小兰果铺 丰收菜场 鲜果篮 每日鲜蔬'],
  [5,5,'证件照　冲印　摄影','春光照相 影像馆 老街相馆 青春照相馆 山水摄影 光影照相'],
  [1,1,'维修保养　轮胎　配件','两轮车行 骑行之家 便民修车 老周车行 远行单车 自行车门市'],
  [2,1,'湿面　饺皮　抄手皮','老面坊 鲜切面条 诚信面坊 生面加工 细面铺 新桥鲜面'],
  [0,4,'鲜鱼　老坛酸菜','酸菜鱼庄 酉水人家 乌江鲜鱼 石锅鱼馆 苗家酸汤鱼 老坛鱼馆'],
  [3,3,'药品　日常护理','康乐药房 明德药房 本草堂 春晖药店 安心药房 天和药店'],
  [2,0,'牛肉　牛杂　肥肠','一品牛肉粉 赵家米粉 杨记牛杂 老汤粉馆 宜味粉面 酉城臊子粉'],
  [5,5,'当季新款　服饰配件','秋水衣橱 云裳女装 依人服饰 杏子小铺 素衣坊 四季衣舍'],
  [1,1,'家用电器　安装维修','民生家电 诚信电器 视听电器 新时代电器 顺达家电 永安电器'],
  [0,5,'床单　被套　棉被','花田家纺 满堂红床品 软棉坊 暖心家纺 棉麻布艺 如意床品'],
  [4,5,'金银首饰　来料加工','银饰工坊 金玉首饰 祥瑞银楼 苗家银饰 金匠铺 老街金银'],
  [1,5,'配件　维修　贴膜','东升通讯 智慧数码 宏达手机 手机维修 阳光通讯 便民数码'],
  [5,5,'童装　童鞋','小山雀 童年衣橱 小果子童装 小贝壳 小桃子童装 山里娃'],
  [2,4,'当日烘焙　蛋糕　面包','麦田烘焙 小麦蛋糕房 甜甜糕点 老式面包 桃酥铺 香麦园'],
  [4,1,'香肠　腊肉　干货','熏香腊味 山乡腊货 土家烟熏坊 灶头腊味 老家土货 坡上人家'],
  [1,5,'配钥匙　补鞋　换拉链','老王修鞋 巧手修补 便民锁具 皮鞋护理 小何鞋铺 修鞋配匙'],
  [2,4,'鲜奶茶　果饮　凉粉','桃子冰室 半杯奶茶 叶子茶饮 果茶铺 冰粉小铺 柚子茶'],
  [3,2,'花束　盆栽　绿植','小满花艺 山野花店 绿叶花房 兰亭花木 芳草花坊 枝上花开'],
  [5,5,'水洗　熨烫　修改衣服','巧嫂洗衣 洁净干洗 红霞裁缝 洗衣改衣 一针一线 玲玲缝纫'],
  [0,0,'现烙现切　牛肉　杂酱','手工绿豆粉 石磨绿豆粉 龚滩老粉 糊辣壳绿豆粉 烙粉人家 老街绿豆粉'],
  [4,0,'油茶汤　荞粑　阴米','幺妹油茶 一碗油茶 老灶油茶汤 早安油茶 酉阳油茶 汤香油茶馆'],
  [2,1,'花田贡米　茶油　杂粮','丰年粮油 米袋子 便民粮店 谷香米行 土特产门市 兴农粮油'],
  [5,0,'豆花　豆干　菜豆腐','清泉豆腐 石磨豆花 张记豆腐 豆香坊 传统豆制品 土家菜豆腐'],
  [4,4,'宜居茶　盖碗茶　棋牌','山水茶楼 邻里茶室 竹影茶馆 歇脚茶社 一盅茶 清风茶楼'],
  [1,5,'换电池　眼镜　钟表','明亮眼镜 修表铺 老钟表店 正点钟表 光明眼镜 钟表眼镜']
];
export const tenants=boards.flatMap(([tone,shop,sub,labels],room)=>
  labels.split(' ').map((name,i)=>({name,sub,tone,shop,room,slot:room*6+i})));
const names=new Map(tenants.map(t=>[t.name,t]));
export const tenant=name=>names.get(name);
export const archive=tenants.length;
export const capacities=[4,19,3];
if(archive!==216||names.size!==archive)throw Error('重复铺名或牌匾缺格');
export const closedAt=(z,back)=>hash(Math.floor(z*1721))%100<(back?19:10);
export const slots=(w,back)=>Math.max(1,Math.round(w/(back?6.05:5.31)));
export const sheetSize=capacities[0]*capacities[1];
export const boardUV=({slot})=>{
  const [cols,rows]=capacities,within=slot%sheetSize;
  return [(within%cols+.011)/cols,1-(Math.floor(within/cols)+.956)/rows,.978/cols,.912/rows];
};
const hash=i=>{
  i=Math.imul(i^(i>>>16),0x45d9f3b);
  i=Math.imul(i^(i>>>16),0x45d9f3b);
  return (i^(i>>>16))>>>0;
};
const home=[1,2,9,11,13,14,19,25,26,29,32,33];
const morning=[0,4,10,14,15,17,27,30,31,33];
const service=[1,2,3,5,7,9,10,12,16,19,22,24,29,32,35];
const busy=[5,8,12,15,18,20,21,22,23,24,27,28,34,35];
// Start with the shop type most likely on this run of street. The score
// also accounts for what has just passed on the other side of the avenue.
function district(s,x,back){
  if(back||x>24&&x<61)return s< -2340?home:morning;
  if(Math.min(Math.abs(s+2782),Math.abs(s+1092),Math.abs(s+886))<83)
    return [6,6,7,8,8,10,12,14,23,24,27];
  if(Math.abs(s+1391)<84)return [3,3,5,7,10,12,16,16,17,24,28,35];
  if(Math.min(Math.abs(s+681),Math.abs(s+2885))<92)return [0,1,7,10,17,22,25,26,30,31,32];
  if(s< -2400)return home;
  if(s> -547)return busy;
  if(Math.abs(s+1690)<213||Math.abs(s+2118)<144)return busy;
  return service;
}

// Lay the facing rows out in one pass, independent of LOD, camera motion
// and the order in which the web worker receives requests for districts.
export function assignShops(blocks){
  const lots=[];
  for(const t of blocks){
    if(t.form||t.wing)continue;
    const row=(key,n,at)=>{
      const list=t[key]=[];
      for(let i=0;i<n;i++){
        const [x,z]=at(i);
        lots.push({list,i,x,z,back:key==='riverShops',id:hash(t.seed*19+i*737+key.charCodeAt(0)*329)});
      }
    };
    for(const back of t.inner?[false,true]:[false]){
      const n=slots(t.wide,back);
      row(back?'riverShops':'doorShops',n,i=>[back?t.back:t.front,t.s+t.wide*((i+.5)/n-.5)]);
    }
    for(const k of t.ends)row(k<0?'lowShops':'highShops',2,i=>[
      (t.front+t.back)*.5+(i-.5)*(Math.abs(t.front-t.back)-.54)*.5,t.s+k*t.wide/2]);
  }
  lots.sort((a,b)=>a.z-b.z||a.x-b.x);
  const last=new Float64Array(archive).fill(-10000);
  const seen=new Map();
  for(const {list,i,x,z,back,id} of lots){
    const pref=district(z,x,back);
    let best=-Infinity,idx=0;
    const side=x<0?0:x<17?1:x<42?2:x<67?3:x<84?4:5;
    if(!seen.has(side))seen.set(side,{
      rooms:new Float64Array(36).fill(-10000),styles:new Float64Array(6).fill(-10000),
      colours:new Float64Array(6).fill(-10000)
    });
    const {rooms,styles,colours}=seen.get(side);
    for(let c=0;c<archive;c++){
      const {room,shop,tone}=tenants[c];
      const dz=z-last[c];
      const f=hash(c*311+id)/4294967296;
      let score=18+f*6+Math.min(2,dz/171);
      if(pref.includes(room))score+=4.1;
      if(z-rooms[room]<34)score-=9;
      if(z-styles[shop]<6.9)score-=5;
      if(z-colours[tone]<6.3)score-=2.7;
      if(dz<118)score-=22;
      if(score>best){idx=c;best=score}
    }
    const t=list[i]=tenants[idx];
    last[idx]=z;rooms[t.room]=z;styles[t.shop]=z;colours[t.tone]=z;
  }
  return lots;
}

