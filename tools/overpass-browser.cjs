// Each trip is continuous. Reset between approaches, never between stairs.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright'),sharp=require('sharp');
const mobile=process.argv.includes('--mobile'),weather=process.argv.includes('--rain')?'rain':'day';
const out=path.resolve(process.env.OUT||'stills','bridges-'+(mobile?'touch':'desk')+'-'+weather);
const url='http://127.0.0.1:'+(Number(process.env.PORT)||7187)+'/';
const viewport=mobile?{width:390,height:844}:{width:1024,height:576};
(async()=>{
  const {flyovers}=await import('../town/overpass-plan.js');
  const {trip,below}=await import('./overpass-walk.js');
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist']});
  try{
    const page=await browser.newPage({viewport,reducedMotion:'reduce',isMobile:mobile,hasTouch:mobile});
    const errors=[],runs=[],sections=[];
    await require('./offline.cjs')(page,url);
    page.on('pageerror',e=>errors.push(e.stack));
    page.on('console',m=>{if(m.type()==='error'||/texture units|WebGL.*(error|INVALID_)/i.test(m.text()))errors.push(m.text().slice(0,640))});
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    await page.goto(url+'?test=1&q='+(mobile?'low':'high')+'&weather='+weather);
    await page.waitForFunction(()=>window.ready,null,{timeout:90000});
    const label={entry:'起步',up:'上楼',landing:'转上桥面',span:'跨街',turn:'转向楼梯',down:'下楼',exit:'回到地面',below:'桥下入口',under:'桥下步道'};
    for(const f of flyovers)for(const side of [-1,1])for(const dir of [-1,1]){
      const paths=[trip(f,side,dir,dir),trip(f,side,dir,-dir),below(f,side,dir)];
      for(const course of paths){
        const {key,name}=course;
        const {result,pictures}=await page.evaluate(async({course,weather})=>{
          const {traverse}=await import('/tools/overpass-walk.js');
          const {town,r}=scene,gl=r.getContext(),pictures=[];
          const draw=(p,dt)=>scene.draw(p,dt);
          const capture=(p,frame)=>{
            if(gl.getError()||gl.isContextLost())throw Error(course.key+' WebGL');
            pictures.push({a:p.x,s:p.s,y:p.y,frame,image:r.domElement.toDataURL('image/jpeg',.942).split(',')[1]});
          };
          await town.lights.ready({...course.points[0],weather});
          scene.first=true;
          const result=traverse(course,{life:town.life,hz:18,draw,capture});
          return {result,pictures};
        },{course,weather});
        assert.deepEqual(errors,[]);
        const layers=[],tiles=[],w=mobile?180:384,h=Math.round(w*viewport.height/viewport.width);
        const columns=pictures.length===4?(mobile?4:2):mobile?7:3;
        for(const [i,p] of pictures.entries()){
          const data=Buffer.from(p.image,'base64'),src=key+'-'+p.frame+'.jpg';
          delete p.image;
          fs.writeFileSync(path.join(out,src),data);
          const thumb=await sharp(data).resize(w,h).toBuffer();
          assert((await sharp(thumb).stats()).channels.some(c=>c.stdev>3),src);
          layers.push({input:thumb,left:i%columns*w,top:Math.floor(i/columns)*h});
          tiles.push('<figure><a href="'+src+'"><img loading="lazy" src="'+src+'"></a><figcaption>'+label[p.frame]+'　'+p.y.toFixed(2)+' m</figcaption></figure>');
        }
        await sharp({create:{width:w*columns,height:h*Math.ceil(pictures.length/columns),channels:3,background:'#182829'}})
          .composite(layers).jpeg({quality:91}).toFile(path.join(out,key+'.jpg'));
        runs.push({...result,name,pictures});
        const first=(side<0?'西':'东')+(dir<0?'南':'北'),last=course.under?(side<0?'西':'东'):(side<0?'东':'西');
        const north=course.under?dir<0:course.points.at(-1).s>f;
        const heading=first+' → '+last+(north?'北':'南');
        sections.push('<h2>'+name+' · '+heading+' · '+(course.under?'桥下步道':'过街')+'</h2><section>'+tiles.join('')+'</section>');
        console.log(name,key,result.frames,result.vehiclesBelow);
      }
    }
    const report={weather,viewport,mobile,runs,errors};
    fs.writeFileSync(path.join(out,'trips.json'),JSON.stringify(report,null,2));
    const summary='五座天桥 · '+(mobile?'触控模拟':'桌面')+' · '+(weather==='rain'?'雨暮':'晴天');
    fs.writeFileSync(path.join(out,'index.html'),'<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+summary+'</title>'+
      '<style>body{max-width:1300px;margin:auto;padding:24px;background:#152328;color:#fff6de;font:15px/1.6 system-ui}section{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(100%,'+(mobile?155:340)+'px),1fr))}h2{margin-top:2em;font-size:18px}figure{margin:0}img{width:100%}figcaption{color:#dbc6a4}</style><h1>'+summary+'</h1>'+
      '<p>按模型道路方向标记东西南北。标注数值为模型里的视点高度。每次起步至终点连续使用步行输入，每秒模拟 18 帧。</p>'+sections.join('')+'</html>');
    assert.deepEqual(errors,[]);
    assert.equal(runs.length,60);
    const sum=k=>runs.reduce((s,r)=>s+r[k],0);
    console.log('PASS',sum('frames'),'frames',sum('vehiclesBelow'),'over cars',sum('distance').toFixed(2),'m');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
