// Local visual check only. The linked source images stay in the study
// folder. Do not put the sheet, references or captions in the viewer ZIP.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),sharp=require('sharp');
const study=path.resolve(__dirname,'../../tools/youyang-study');
const title='酉阳老城-碧津实景对位-1215.html';
const pageFile=path.join(study,title);
const dest=path.resolve(process.env.OUT||path.join(study,'inspect/271-fit'),'axis');
const url='http://127.0.0.1:7187/';
const provenance=[
  'https://youyang.gov.cn/sy_236/yyyw/202609/t20260904_16031927.html',
  'https://www.sohu.com/a/586887220_121106884',
  'https://touch.travel.qunar.com/comment/10158935556',
  'https://www.cq.gov.cn/zwgk/zfxxgkml/zdlyxxgk/ggwh/wh/zxdt/202408/t20240826_13556401.html'
];
const labels={
  spring:['雅浦泉','2024 年刊载 · 重庆市政府',3,'先看三根望柱、碑帽和石座，再看两块浅浮雕。井栏和泉碑按正面照片估计。碑下被遮住的小字没有补写，井口、背墙、街巷方位和尺寸均有推演。'],
  plaza:['广场入口','2026 · 县政府报道',0,'先看弧墙外缘、竖招和黑屏，再核对连廊与旗台。侧墙进深和屏幕后架仍需其他角度。'],
  arcade:['内街北门','2026 · 县政府报道',0,'从近处告示牌看到北门三步台阶。吊牌文字、顶棚背面与衣架位置有推演，车辆和顾客不作对应。'],
  historic:['旧桥 · 抬高','1983 · 今昔图集',1,'高处看白房屋顶、双头灯和桥上人群。高水位按画面估算，桥后和山肩以外的街区无实测。'],
  walk:['旧桥 · 步行','1983 · 今昔图集',1,'与抬高视点共用同一张照片。沿岸走时右边栏杆更近，留意可见的屋顶和水面变化。'],
  winter:['沿河雪景','2022 年刊载 · 今昔图集',1,'桥楼用九个固定部位对位。另选两岸栏顶、管线和水际，可看四十处轮廓取样。屋顶与树木均有推演。雪景刊载日期不等于拍摄日期。'],
  gate:['古城南门','南门外侧 · 本地研究照',2,'从三券内缘看向木匾、檐角、栏柱和铜像。沿用项目登记的外侧照片出处。最右上角超出原图，未量取。里侧街巷和屋顶进深属推演。']
};
const relative=f=>path.relative(study,f).split(path.sep).map(encodeURIComponent).join('/');
async function render(rows){
  const errors=[];
  process.env.LOCAL_ASSETS='1';
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1565,height:1176},reducedMotion:'reduce'});
    page.on('pageerror',e=>errors.push(e.stack));
    page.on('console',m=>{if(m.type()==='error'||/texture units|WebGL.*error/i.test(m.text()))errors.push(m.text().slice(0,350))});
    await require('./offline.cjs')(page,url);
    await page.goto(url+'?test&q=ultra',{timeout:90000});
    await page.waitForFunction(()=>window.ready,null,{timeout:90000});
    for(const row of rows){
      const {jpeg,err,jitter,w,h,gl}=await page.evaluate(async({width,height,camera,anchors})=>{
        const aim={...camera,town:true,album:true,clock:2.76,weather:camera.past?'rain':'day'};
        scene.resize(width/height);
        await scene.town.lights.ready(aim);
        scene.frame=0;scene.town.shade.centre=null;
        const jpeg=paint(0,aim).split(',')[1];
        const c=scene.camera,canvas=scene.r.domElement;
        c.updateMatrixWorld();
        // The final temporal sample is shifted by a fraction of one
        // framebuffer pixel. Compare the centre of the projection, and
        // independently check the last of paint()'s twelve TAA samples.
        // The same framebuffer shift spans more pixels on a larger photo.
        const [jx,jy]=c.projectionMatrix.elements.slice(8,10);
        if(Math.abs(jx*scene.main.width+.75)>1e-6||Math.abs(jy*scene.main.height+.111)>1e-6)
          throw Error('Unexpected temporal sample');
        const jitter=.5*Math.hypot(jx*width,jy*height);
        const err=Math.max(...anchors.map(([name,x,y,u,v,world])=>{
          const p=c.position.clone().fromArray(world).project(c);
          if(!(p.z>-1&&p.z<1))throw Error('Clipped anchor '+name);
          return Math.hypot((p.x+jx+1)*width*.5-u,(1-p.y-jy)*height*.5-v);
        }));
        return {jpeg,err,jitter,w:canvas.width,h:canvas.height,gl:scene.r.getContext().getError()};
      },row);
      assert(err<.001&&jitter*w/row.width<.38&&gl===0,'Unexpected WebGL projection '+row.key+' '+err+' jitter '+jitter+' gl '+gl);
      assert.equal(w,2160);assert.equal(h,Math.round(2160*row.height/row.width));
      fs.writeFileSync(path.join(dest,row.key+'.jpg'),Buffer.from(jpeg,'base64'));
      console.log(row.key,w,h,'px',row.anchors.length,'anchors, centre residual',err.toExponential(3),'jitter',jitter.toFixed(3));
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
async function build(){
  const {studies,rms}=await import('./bijin-projection.mjs');
  const {bankTraces}=await import('./bank-projection.mjs');
  const rows=studies();
  fs.mkdirSync(dest,{recursive:true});
  const frames=process.argv.find(q=>q.startsWith('--frames='));
  if(frames){
    const keys=frames.slice(9).split(',');
    const selected=rows.filter(q=>keys.includes(q.key));
    assert.equal(selected.length,keys.length,'Unknown photo key');
    return render(selected);
  }
  if(!process.argv.includes('--layout'))await render(rows);
  const photos=[];
  for(const {key,camera,width,height,file,anchors} of rows){
    const ref=path.join(study,'refs',file),frame=path.join(dest,key+'.jpg');
    const a=await sharp(ref).metadata(),b=await sharp(frame).metadata();
    assert.deepEqual([a.width,a.height],[width,height]);
    // Non-integer native aspect ratios are rounded to framebuffer pixels.
    assert(Math.abs(b.height-b.width*height/width)<.81);
    const [name,period,i,detail]=labels[key];
    photos.push({key,name,period,detail,source:provenance[i],width,height,ref:relative(ref),frame:relative(frame),
      camera,rms:rms(anchors),traces:key==='winter'?bankTraces():undefined,
      points:anchors.map(([name,x,y,u,v])=>({name,x,y,u,v,d:Math.hypot(x-u,y-v)}))});
  }
  const template=fs.readFileSync(path.join(__dirname,'bijin-proof.html'),'utf8');
  const html=template.replace('@@PHOTOS@@',()=>JSON.stringify(photos).replaceAll('<','\\u003c'));
  assert(!html.includes('data:image/'),'Keep the reference files separate');
  fs.writeFileSync(pageFile,html);
  console.log('PASS',pageFile,Buffer.byteLength(html));
}
module.exports={pageFile,dest};
if(require.main===module)build().catch(e=>{console.error(e);process.exitCode=1});
