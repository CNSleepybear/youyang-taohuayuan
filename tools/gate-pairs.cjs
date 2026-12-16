// Keep the two WebGL builds in separate contexts. The same camera, clock,
// raster size and weather are used on both sides of the slider.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {capture}=require('./bijin-stills.cjs');
const {files,release,save,embed}=require('./bijin-pages.cjs');
const dest=path.resolve(process.env.OUT||'stills','pairs');
const root=path.resolve(__dirname,'..');
const oldRoot=path.resolve(process.env.BEFORE_GATE||path.join(root,'../tools/youyang-study/atelier/20261215-before-gate'));
const notes={
  'nanmen.front':['酉州古城 · 南门','从城外望向三座门楼。对照主楼与两翼的高差、栏杆的长度和三个券洞的轮廓。'],
  'nanmen.whole':['南门外 · 远望','退到街面远处。看树冠和两边的屋檐遮住了多少城墙，屋脊如何从背景里显出来。'],
  'gate.flank':['城外 · 斜看三券','绕到一侧看门洞。留意城墙转角、两侧退台、石柱头和檐口的进深。'],
  'gate.cornice':['上层 · 三座木楼','看屋檐的层次、瓦线和木柱。前脸参考旧游记照片，背面和屋内属推演。'],
  'gate.tablet':['石壁题字','靠近中央门洞。看字面与石缝、边框、栏杆的位置关系。'],
  'gate.creeper':['石墙与藤蔓','右侧近看石墙。比较藤蔓下垂范围，枝叶应避开通行净空。'],
  'nanmen.west':['西券 · 进城','从西边小券向广场看，查看券壁、树枝和步行路线。'],
  'nanmen.middle':['中券 · 穿行','从门外看向门内街。留意拱顶、灯具与中轴线上行人的尺度。'],
  'nanmen.east':['东券 · 出洞','看右侧门洞出口的店铺退距，以及从檐下走向广场的明暗变化。'],
  'nanmen.alley':['门里 · 两侧街铺','跨过门槛回到街上。两侧木楼和路边摊位按场景需要布置，店面与摊位均待实拍核实。'],
  'foodLane.tea':['街沿 · 油茶摊','从行人高度看桌沿、杯盏和炉灶。摊位、人物与陈设均为创作。'],
  'nanmen.reverse':['门内 · 从广场回望','在广场边缘回看三券。比较门洞内外、店屋侧墙和两翼檐角。背立面尚缺实拍。'],
  'nanmen.rain':['雨暮 · 门洞边缘','从券洞往广场看。对照伞沿与墙面、门槛处的倒影和雨幕。'],
  'nanmen.lit':['入夜 · 门内小街','入夜后从门内望向广场。铺面照明和摊前的暖光按氛围推演。'],
  'nanmen.eaves':['夜色 · 檐下灯笼','看屋面剪影、檐下阴影和灯笼的悬挂位置。夜间色温、布灯待现场核实。'],
  'nanmen.night':['蓝调 · 南门全景','回到第一张的位置，观察三座门楼、栏杆和券洞的照明层次。']
};
(async()=>{
  const {default:views}=await import('./street-views.js');
  const poses=Object.keys(notes).map(key=>{
    const [zone,name]=key.split('.'),pose=views[zone][name];
    assert(pose?.town,key);
    return {key,pose};
  });
  const record=path.join(dest,'gate-poses.json');
  const json=JSON.stringify({width:1920,height:1080,poses},null,2);
  if(!process.argv.includes('--pages')){
    fs.mkdirSync(dest,{recursive:true});
    const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
    try{
      await capture(browser,oldRoot,'before',poses);
      await capture(browser,root,'after',poses);
      fs.writeFileSync(record,json);
    }finally{await browser.close()}
  }else assert.equal(fs.readFileSync(record,'utf8'),json,'Camera list changed, recapture first');
  const src=(kind,key)=>path.join(dest,kind+'-'+key+'.jpg');
  const pairs=[];
  for(const [key,[name,caption]] of Object.entries(notes)){
    const [old,now,thumb]=await Promise.all([embed(src('before',key)),embed(src('after',key)),embed(src('after',key),248,80)]);
    assert.notEqual(old,now,key);
    pairs.push({key,name,caption,old,now,thumb});
  }
  save('gate',pairs,{region:'古城南门',kind:'街景校对　·　同机位，两个本机版本',
    left:'南门调整前',right:'南门调整后',before:'调整前',after:'调整后',
    footer:'两版均为 WebGL 实机画面。门内街铺、照明与人流含艺术化推演。'});
  fs.copyFileSync(src('after','nanmen.night'),path.join(release,files.portal));
})().catch(e=>{console.error(e);process.exitCode=1});
