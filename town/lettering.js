// Local shop lettering and small freestanding signs. These occupy the lower
// strip of the same mipmapped atlas as the general-purpose road signs.
// Values in this list are pixel bounds, with a 5px inset for filtering.
const placards={
  干椒:[3064,616,307,148],花田米:[3371,616,351,148],山核桃:[3722,616,366,148],
  车号0:[3064,0,512,154],车号1:[3576,0,512,154],车号2:[3064,154,512,154],
  车号3:[3576,154,512,154],车号4:[3064,308,512,154],车号5:[3576,308,512,154],
  出租门徽:[3064,462,670,154],载客标:[3734,462,354,154],
  故事里:[0,0,160,736],旺角网咖:[160,0,160,736],禁停:[320,0,300,436],
  换季:[620,0,400,436],京东家电:[1020,0,820,164],萝布仓储:[1840,0,840,164],
  北门入口:[1020,164,610,136],家纺:[1630,164,770,136],
  黄金:[1020,300,626,132],优选:[1646,300,754,132],
  数码:[320,436,532,140],净水:[852,436,412,140],
  交通:[1264,436,960,140],餐饮:[2224,436,820,140],
  童装:[320,576,580,158],内街:[900,576,830,158],
  边幅:[1730,576,920,158],影城:[2400,164,646,265],
  门店:[2680,0,374,164],北口:[2650,576,394,158]
};
const top=3328;
export function placard(key,W,H){
  const [x,y,w,h]=placards[key];
  return [(x+5)/W,1-(y+top+h-5)/H,(w-10)/W,(h-10)/H];
}
export const isPlacard=key=>Object.hasOwn(placards,key);
const white='#fff4de',yellow='#ffdb66',ruby='#ac191c';
// A narrow strip of 32 px individual enamel tiles shares the existing
// atlas. These store categories are illustrative.
const boards=['小吃美食休闲娱乐服装鞋包日用百货','音乐餐吧②楼','美食广场二楼','童装童鞋','品牌家纺',
  '眼镜配镜','休闲茶楼','时尚女装','折扣服饰','黄金首饰','足浴养生','美容美发','儿童乐园','生活超市','餐饮美食','换季清仓'];
export function letterUV(word,n){
  const idx=boards.indexOf(word);
  if(idx<0||n>=word.length)throw Error('未排版的楼层指示 '+word);
  const j=boards.slice(0,idx).join('').length+n;
  return [(32*j+2)/4096,2/4096,28/4096,28/4096];
}
function enamel(c){
  let x=0;
  for(const [i,word] of boards.entries()){
    const pale=i===0||i%3===0,dark=i===1||i===2,discount=word==='换季清仓';
    for(const t of word){
      c.fillStyle=discount?'#ffdb56':dark?'#292422':pale?'#ece3d5':'#983a27';
      c.fillRect(x,4064,32,32);
      c.fillStyle=discount?'#b0311b':dark?'#ffce62':pale?'#9f3118':'#f7d78c';
      c.font='bold 22px "Microsoft YaHei"';
      c.fillText(t,x+16,4081,24);
      x+=32;
    }
  }
  if(x>3040)throw Error('小招牌图集已满');
}
export function drawLetters(c){
  c.save();enamel(c);c.restore();
  for(const [key,[x,y,w,h]] of Object.entries(placards)){
    c.save();c.translate(x+.5*w,top+y+.5*h);
    const rect=(a,z,b,d,color)=>{c.fillStyle=color;c.fillRect(a,z,b,d)};
    const bg=(color)=>rect(-w/2,-h/2,w,h,color);
    const text=(label,a,z,size,width,color=white,font='"Microsoft YaHei","Noto Sans CJK SC",sans-serif')=>{
      c.font='bold '+size+'px '+font;
      c.fillStyle=color;
      c.fillText(label,a,z,width);
    };
    const border=(color,d=16,n=3)=>{
      c.strokeStyle=color;c.lineWidth=n;c.strokeRect(-w/2+d,-h/2+d,w-2*d,h-2*d);
    };
    const turnip=(a,z,r)=>{
      c.save();c.translate(a,z);c.scale(r,r);
      for(const k of [-1,0,1]){
        c.save();c.rotate(k*.77);c.fillStyle='#aac251';
        c.beginPath();c.ellipse(0,-.77,.194,.43,0,0,Math.PI*2);c.fill();c.restore();
      }
      c.fillStyle=white;c.beginPath();c.moveTo(0,-.5);
      c.bezierCurveTo(.96,-.58,.62,.6,0,1);c.bezierCurveTo(-.62,.6,-.96,-.58,0,-.5);c.fill();
      c.beginPath();c.arc(0,.018,.339,0,Math.PI*2);c.fillStyle='#fe6334';c.fill();c.restore();
    };
    if(key.startsWith('车号')){
      const i=Number(key.slice(-1)),ev=i===1||i===4;
      const ink=ev?'#102020':'#fdfdfc';
      const green=c.createLinearGradient(0,-79,0,79);
      green.addColorStop(0,'#eeeeea');green.addColorStop(1,'#4aba79');
      bg(ev?green:'#1349a1');border(ink,11,4);
      const nums=['TY628','D29018','Y3K56','YK819','F95120','M369Y'];
      text('渝H·'+nums[i],0,7,98,w-60,ink);
      c.restore();
      continue;
    }
    switch(key){
      case '出租门徽':
        bg('#e7e8e6');rect(-326,-70,652,8,'#376880');rect(-326,64,652,8,'#376880');
        text('酉 阳 出 租',0,-14,81,568,'#255677');
        text('Y O U Y A N G       T A X I',0,43,30,438,'#316b85');
        break;
      case '载客标':
        bg('#1e2727');text('有 客',0,5,97,291,'#ef4430');break;
      case '故事里':case '旺角网咖':{
        const cafe=key==='旺角网咖',ink=cafe?yellow:white;
        bg(cafe?'#13355d':'#922325');
        if(cafe)text('◆ ◆ ◆',0,-311,36,129,'#68a1af');
        else text('◉',0,-286,84,136,yellow);
        Array.from(key).forEach((t,i)=>text(t,0,i*(cafe?123:137)-(cafe?214:151),114,128,ink));
        text('3F',0,256,80,107,ink);rect(-49,312,98,3,ink);
        break;
      }
      case '禁停':
        bg('#9a1516');border(white,9,6);
        ['网格区域','严禁停车','违者拖移'].forEach((s,k)=>text(s,0,(k-1)*122+6,84,243));
        break;
      case '京东家电':
        bg('#a20f10');rect(241,-82,180,164,'#e4e1d6');text('京东家电',-68,4,117,506,'#ffffff');
        text('家电专卖店',323,0,37,142,'#393b41');text('JD',-321,5,81,111);
        break;
      case '萝布仓储':
        bg('#e73914');turnip(-335,4,55);text('萝 布 仓 储',0,2,107,543);
        text('服饰',319,31,42,101);
        break;
      case '北门入口':
        bg('#951713');text('北  门  入  口',0,6,94,556);
        break;
      case '干椒':case '花田米':case '山核桃':
        bg('#ffdf8c');border('#783313',12,3);
        text(key==='干椒'?'干辣椒':key,0,6,85,w-49,'#702610','KaiTi,serif');break;
      case '换季':
        bg('#bd1810');border('#ff4923',17,8);
        text('SALE',0,-154,46,201);text('换季大清仓',0,-63,89,343,yellow);
        text('29-69',0,55,116,359,yellow);text('秋装上新 · 全场特惠',0,163,32,344);
        break;
      case '家纺':
        bg('#a42a2e');text('老裁缝   家纺',-83,5,85,550);
        rect(224,-82,13,164,white);text('HOME',299,-20,34,110);text('TEXTILE',299,20,28,110);
        break;
      case '黄金':
        bg('#711612');text('金 银 首 饰',0,5,83,513,'#f7cd81','KaiTi,serif');border('#b68954');
        break;
      case '优选':
        bg('#38343c');text('P O L A R I S',0,5,72,608,'#fec881','Georgia,serif');
        break;
      case '数码':
        bg('#1746a0');text('手 机 数 码 城',0,3,78,464);
        break;
      case '净水':
        bg('#f1ebe3');text('生活电器',0,-11,69,349,'#1f488d');text('空调     洗衣机     净水',0,41,25,355,'#ad241e');
        break;
      case '交通':
        bg('#b72315');text('文明交通    你我同行',0,3,77,872);
        break;
      case '餐饮':
        bg('#25201f');text('美  食  广  场     2F  ↗',0,3,76,747,yellow);
        break;
      case '童装':
        bg('#eddbb0');text('光 比 象',0,-14,79,450,'#c17821');text('儿 童 生 活 馆',0,45,26,411,'#80442b');
        break;
      case '内街':
        bg('#273d42');text('碧津广场   ·   内街',0,3,77,735);
        break;
      case '边幅':
        bg('#982127');text('老裁缝   床上用品　婚庆套件　被芯',0,3,71,851);
        break;
      case '影城':
        bg('#403034');border('#754637',20,6);text('影  城',-71,-23,115,361,'#e9b77e','KaiTi,serif');
        text('C I N E M A',-67,67,36,266);text('4F',206,11,88,117);
        break;
      case '门店':case '北口':
        bg(ruby);text(key==='门店'?'家电专卖':'北门入口',0,1,75,w-47);break;
    }
    c.restore();
  }
}
