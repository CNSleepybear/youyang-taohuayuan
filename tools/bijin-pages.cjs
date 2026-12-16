// Assemble the two self-contained review pages and a contact print.
// Source frames are rendered by bijin-stills.cjs, with no photo assets.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const dir=path.resolve(process.env.OUT||'stills','pairs');
const release=path.resolve(process.env.RELEASE||path.join(root,'../发布素材'));
const files={compare:'酉阳老城-碧津同机位对照-1215.html',review:'老城街景辨认-1215.html',
  cycles:'酉阳老城-碧津双引擎对照-1215.html',
  album:'酉阳老城-碧津今昔叠照-1215.html',
  hejie:'酉阳老城-河街逐栋校对-1215.html',
  gate:'酉阳老城-古城南门校对-1215.html',portal:'酉阳老城-古城南门-1215.jpg',
  portalcycles:'酉阳老城-南门双引擎对照-1215.html',
  print:'酉阳老城-碧津六站实机-1215.jpg',cover:'酉阳老城-碧津桥无字封面-1215.jpg'};
const stamp=process.env.REVIEW_DATE;
if(stamp){
  if(!/^\d{4}$/.test(stamp))throw Error('Use MMDD for REVIEW_DATE');
  for(const k of ['compare','review','album','print','cover'])files[k]=files[k].replace('1215',stamp);
}
const notes={
  'quayWalk.stop1':['天桥西南口','从西侧上桥。看三段楼梯、两个歇脚平台和桥梁下的投影。'],
  'quayWalk.stop2':['天桥上望碧津桥','站在桥面中线上看桥楼。天桥与碧津桥的间距按街景推演。'],
  'quayWalk.stop3':['树下步道','从两组树池之间望向西桥头。对照树冠、坐凳和斜向车位。'],
  'quayWalk.stop4':['隔街望广场','从河边反看广场弧墙、双灯和旗台。车位与车型均为场景布置。'],
  'quayWalk.stop5':['河岸桥楼','在石栏旁看桥楼，比较檐口、额枋和西岸花台的遮挡。'],
  'stroll.stop1':['碧津广场内街','从斜对面看北门入口。对照斑马线、门前的三步台阶和店内退进的距离。'],
  'stroll.stop2':['碧津广场入口','在路口回头。对照两侧转角、黑屏的比例、连廊和旗杆在视野里的位置。'],
  'stroll.stop3':['碧津桥西口','从西侧人行道望向东岸。看木楼与廊檐之间的空隙，还有人行道如何绕过第一根柱子。'],
  'stroll.stop4':['碧津桥廊下','在两根廊柱之间向上游看。检查梁底、石柱础和对岸临河店铺。桥灯位置仍属推演。'],
  'stroll.stop5':['东桥头 · 渝都百货','看路口到商铺的退距和上层住宅。保留这一站作对照，店招和橱窗细节仍待实拍。'],
  'stroll.stop6':['河街 · 东岸回望','沿东岸南行后回头。比较两层挑檐、桥身开口、岸边树冠及水面以上的墙高。'],
  'market.approach':['广场正面','用弧墙边缘、旗台、双灯、门头和屏幕四角对位。量取的是画面相对位置，未做现场测量。'],
  'market.northDoor':['内街 · 北门入口','门面向内退让，三步台阶接进门厅。原图没有照到的室内按服装店推演。'],
  'river.gallery':['桥楼正面','从河道中线看桥楼。检查屋脊、外挑的檐口、红柱与桥下横管的层次。'],
  'bijin.foot':['桥腹与水线','低处仰看桥身，观察桥腹两侧的斜面、中央支撑、横管和湿痕。水位为场景估计。'],
  'hejie.river':['河街 · 临水一面','从对岸观察木窗、阳台、排水管与墙根。单栋房屋的屋顶和室内布局仍需核实。'],
  'bijin.ledge':['沿河步道','沿步道看向碧津桥，检查亲水一面的树影、栏杆和桥面投影。'],
  'hejie.old':['1983 · 北侧街屋','从旧桥旁看北侧房屋，核对屋檐边线和墙面阴影。背街进深和窗后布置按照片外观推演。'],
  'river.winter':['沿河远望','用两岸的树冠、管线和石驳岸检查远处桥楼的尺度。这里保留了创作中的绿叶季节。'],
  'bijin.rain':['雨暮 · 从桥下看','保持相同的天气和动画时刻。看灯光、檐下遮雨、河面和梁底暗部。'],
  'bijin.blue':['蓝调 · 两层挑檐','从河面向北看桥楼。对比檐口剪影与窗后的光。夜间色温与亮度按氛围推演。'],
  'memory.edge':['1983 · 回望旧桥','两张均为历史场景复原。看旧桥、双头灯、白房通风窗和两座山墙的相对位置。'],
  'memory.across':['1983 · 西岸屋群','从东岸看旧屋。旧影只重建了桥头一带，照片以外的结构、衣着及街巷均有推演。']
};
const versionLabels={
  region:'碧津一带',kind:'街景校对　·　同机位，两个本机版本',
  left:'12.14　调整前',right:(stamp?stamp.slice(0,2)+'.'+stamp.slice(2):'12.15')+'　调整后',before:'调整前',after:'调整后',
  footer:'两版均为 WebGL 实机画面，含艺术化推演。人员和车流可能不同。'
};
function save(id,data,labels=versionLabels){
  const view=id==='review'?'bijin-review':id==='hejie'?'hejie-review':'bijin-compare';
  const template=fs.readFileSync(path.join(__dirname,view+'.html'),'utf8');
  const page=template.replaceAll('2026-12-15',stamp?'2026-'+stamp.slice(0,2)+'-'+stamp.slice(2):'2026-12-15').replaceAll('2026.12.15',stamp?'2026.'+stamp.slice(0,2)+'.'+stamp.slice(2):'2026.12.15').replace(/\{\{(\w+)\}\}/g,(_,key)=>{
    if(key==='count')return data.length;
    if(key==='format')return id==='album'?'print':'wide';
    if(!labels[key])throw new Error('Missing page label '+key);
    return labels[key];
  }).replace('/*FRAMES*/',()=>JSON.stringify(data).replaceAll('<','\\u003c'));
  fs.mkdirSync(release,{recursive:true});
  fs.writeFileSync(path.join(release,files[id]),page);
  console.log(files[id],Math.round(Buffer.byteLength(page)/104857.6)/10,'MiB');
}
async function embed(src,width=1920,quality=91){
  const b=await sharp(src).resize({width}).webp({quality,effort:4}).toBuffer();
  return 'data:image/webp;base64,'+b.toString('base64');
}
module.exports={files,release,notes,save,embed};
async function main(){
  const {poses}=JSON.parse(fs.readFileSync(path.join(dir,'poses.json'),'utf8'));
  fs.mkdirSync(release,{recursive:true});
  const src=(kind,key)=>path.join(dir,kind+'-'+key+'.jpg');
  const web=(kind,key,...opts)=>embed(src(kind,key),...opts);
  const pairs=[],questions=[];
  for(const [i,{key}] of poses.entries()){
    const [name,caption]=notes[key];
    const [old,now,thumb]=await Promise.all([web('before',key),web('after',key),web('after',key,248,80)]);
    pairs.push({key,name,caption,old,now,thumb});
    if(i<6)questions.push({name,key,photo:await web('blind',key),original:await web('after',key,1280,85)});
  }
  save('compare',pairs);
  save('review',questions);
  fs.copyFileSync(src('after','bijin.blue'),path.join(release,files.cover));
  await sharp(src('after','bijin.blue')).resize(1600).webp({quality:86,effort:5}).toFile(path.join(root,'bijin-1215.webp'));
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1800,height:1850}});
    await page.context().setOffline(true);
    const frames=pairs.slice(0,6).map((item,i)=>
      '<figure><img src="'+item.now+'"><figcaption><i>0'+(i+1)+'</i>'+item.name+'</figcaption></figure>').join('');
    await page.setContent('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>'+
      '*{margin:0;box-sizing:border-box}body{background:#12241f;color:#f7eedb;font-family:"Microsoft YaHei",sans-serif}'+
      'main{padding:59px 68px 44px}header,footer{display:flex;justify-content:space-between;align-items:baseline}'+
      'header{margin-bottom:31px}h1{font:600 56px SimSun,serif;letter-spacing:.12em}header span{font-size:24px;color:#d9b77a;letter-spacing:.12em}'+
      'section{display:grid;grid-template-columns:1fr 1fr;gap:17px 24px}img{width:100%;display:block}'+
      'figcaption{font-size:26px;letter-spacing:.09em;padding:16px 0 12px}i{color:#d9b77a;font:italic 28px Georgia;margin-right:21px}'+
      'footer{border-top:1px solid #445c50;margin-top:19px;padding-top:21px;font-size:21px;letter-spacing:.08em;color:#c6cdbf}</style>'+
      '<main><header><h1>酉阳老城 · 碧津六站</h1><span>从广场内街到河街东岸</span></header><section>'+frames+
      '</section><footer><span>本机漫游画面　 /　 艺术化复原</span><span>2026.'+(stamp?stamp.slice(0,2)+'.'+stamp.slice(2):'12.15')+'　　WebGL</span></footer></main></html>');
    await page.evaluate(()=>Promise.all([...document.images].map(im=>im.decode())));
    await page.locator('main').screenshot({path:path.join(release,files.print),quality:95});
    console.log(files.print,files.cover);
  }finally{await browser.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
