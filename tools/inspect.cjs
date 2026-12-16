// node tools/inspect.cjs [--watch] [--pass=label] [gate river tea ...]
// OUT and PORT can point at existing local capture and preview directories.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),sharp=require('sharp');
const args=process.argv.slice(2),flag=name=>args.find(v=>v.startsWith('--'+name+'='))?.split('=').pop();
const root=path.resolve(__dirname,'..');
const url='http://127.0.0.1:'+(Number(process.env.PORT)||7187);
const dest=path.resolve(process.env.OUT||path.join(root,'stills/inspect'));
const width=Number(process.env.WIDTH)||1280,height=Math.round(width*.5625);
const thumb=448,th=Math.round(thumb*height/width);
const quality=process.env.QUALITY||'high',watch=args.includes('--watch');
const zones=args.filter(v=>!v.startsWith('--'));
const tag=flag('pass')||'inspect';
if(!/^[a-z0-9_-]+$/i.test(tag))throw Error('Invalid pass label');
const stamp=()=>new Date().toISOString().slice(0,23).replace(/[^0-9]/g,'');
async function inspect(browser){
  const start=Date.now(),errors=[];
  const dir=path.join(dest,tag+(watch?'-'+stamp():''));
  fs.mkdirSync(dir,{recursive:true});
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
  await require('./offline.cjs')(page,url);
  page.on('pageerror',e=>errors.push(e.stack));
  page.on('console',m=>{
    if(m.type()==='error'||m.text().includes('texture units while'))errors.push(m.text().slice(0,3000));
  });
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  try{
    const startupError=page.waitForEvent('pageerror',{timeout:61000}).then(e=>{throw e});
    await Promise.race([startupError,(async()=>{
      await page.goto(url+'/?test=1&q='+quality);
      await page.waitForFunction(()=>window.ready||document.querySelector('#retry:not([hidden])'),null,{timeout:60000});
    })()]).catch(e=>{throw new Error(errors.join('\n')||e.stack)});
    assert(await page.evaluate(()=>!!window.ready),errors.join('\n')||'Viewer not ready');
    const views=await page.evaluate(async()=> (await import('/tools/street-views.js')).default);
    const report={width,height,quality,zones:{}};
    for(const name of zones.length?zones:Object.keys(views)){
      const poses=views[name];
      assert(poses&&Object.keys(poses).length>=6,'Expected four views plus detail views for '+name);
      const list=report.zones[name]=[],layers=[];
      for(const [key,pose] of Object.entries(poses)){
        const [image,stats]=await page.evaluate(async ([aim,hdr])=>{
          await scene.town.lights.ready(aim);
          // Hold time, motion and the start positions of traffic constant
          // across invocations and when running a single zone in isolation.
          const life=scene.town.life,t=aim.clock??2.76;
          const state=()=>life.roads.map(r=>r.list.map(c=>({...c})));
          life.moments??=new Map([[0,state()]]);
          if(!life.moments.has(t)){
            const range=life.range;
            life.range=-100;
            for(let i=0;i<life.roads.length;i++)life.roads[i].list=life.moments.get(0)[i].map(c=>({...c}));
            for(let frame=0;frame<t*30;frame++)life.traffic({x:-9999,s:0},Math.min(1/30,t-frame/30),frame/30);
            life.moments.set(t,state());life.range=range;
          }
          for(let i=0;i<life.roads.length;i++)life.roads[i].list=life.moments.get(t)[i].map(c=>({...c}));
          scene.frame=0;
          scene.town.shade.centre=null;
          let data;
          if(aim.model){
            const base=life.pedestrians;
            const {a,s,id,yaw}=aim.model;
            life.pedestrians=function(){
              this.put(this.model('walker',id,false,true,true),a,.9,s,yaw,1,1.09,id*.032286);
            };
            try{ data=paint(0,{clock:2.76,...aim}) }
            finally{ life.pedestrians=base }
          }else data=paint(0,{clock:2.76,...aim});
          const gl=scene.r.getContext();
          scene.r.setRenderTarget(scene.main);
          const msaa=gl.getParameter(gl.SAMPLES);
          scene.r.setRenderTarget(null);
          if(hdr){
            // Read the resolved half-float texture. One invalid pixel may
            // otherwise turn into a dark spot after five filter levels.
            const t=scene.main,n=t.width*t.height*4;
            const pixels=new Uint16Array(n);
            scene.r.readRenderTargetPixels(t,0,0,t.width,t.height,pixels);
            let lit=0;
            for(let i=0;i<n;i+=4){
              if((pixels[i]&31744)===31744||(pixels[i+1]&31744)===31744||(pixels[i+2]&31744)===31744){
                throw Error('Non-finite HDR at '+((i/4)%t.width)+','+Math.floor(i/(4*t.width)));
              }
              lit|=pixels[i+1];
            }
            if(!lit)throw Error('Empty HDR texture');
          }
          const geo=scene.town.shown.map(g=>g.children.map(m=>m.geometry)).flat();
          return [data,{error:gl.getError(),lost:gl.isContextLost(),msaa,triangles:geo.reduce((n,g)=>n+g.index.count/3,0),
             mb:Math.round(geo.reduce((t,g)=>t+Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,0)+g.index.array.byteLength,0)/104857.6)/10}];
        },[pose,process.env.HDR_CHECK==='1']);
        assert.equal(stats.error,0,key);assert(!stats.lost);
        const file=name+'-'+key+'.jpg',buf=Buffer.from(image.split(',')[1],'base64');
        fs.writeFileSync(path.join(dir,file),buf);
        const small=await sharp(buf).resize(thumb,th).jpeg({quality:90}).toBuffer();
        const {channels}=await sharp(small).stats();
        assert(channels.some(c=>c.stdev>2),'Blank image '+file);
        const top=Math.floor(list.length/2)*(th+24),left=(list.length%2)*thumb;
        layers.push({input:small,top,left},{input:Buffer.from('<svg width="'+thumb+'" height="24"><text x="10" y="17" fill="#ece6cf" font-family="Arial" font-size="14">'+name+' / '+key+'</text></svg>'),top:top+th,left});
        list.push({key,file,pose,...stats});
        if(errors.length)throw Error(errors.join('\n'));
      }
      await sharp({create:{width:thumb*2,height:Math.ceil(list.length/2)*(th+24),channels:3,background:'#141916'}})
        .composite(layers).jpeg({quality:92}).toFile(path.join(dir,name+'.jpg'));
      console.log(name,list.length,'views, MSAA',list[0].msaa,'max',Math.max(...list.map(x=>x.triangles)),'triangles',Math.max(...list.map(x=>x.mb)),'MiB visible');
    }
    fs.writeFileSync(path.join(dir,'views.json'),JSON.stringify(report,null,2));
    fs.writeFileSync(path.join(dir,'index.html'),'<!doctype html><meta charset="utf-8"><title>'+tag+'</title><style>body{background:#171c1e;color:#ede8da;font:16px/1.55 system-ui;max-width:1500px;margin:2rem auto}section{display:grid;grid-template-columns:1fr 1fr;gap:1rem}figure{margin:0}img{width:100%}</style><h1>'+tag+'</h1>'+Object.entries(report.zones).map(([k,list])=>'<h2>'+k+'</h2><section>'+list.map(({file,key})=>'<figure><a href="'+file+'"><img src="'+file+'"></a><figcaption>'+key+'</figcaption></figure>').join('')+'</section>').join(''));
    console.log('PASS',dir,((Date.now()-start)/1000).toFixed(1)+'s');
  }finally{await page.close()}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--disable-background-timer-throttling']});
  try{
    if(!watch)return await inspect(browser);
    let active=false,dirty=false,timer;
    async function run(){
      if(active){dirty=true;return}
      active=true;
      do{
        dirty=false;
        try{await inspect(browser)}catch(e){console.error(e)}
      }while(dirty);
      active=false;
    }
    // Avoid watching the screenshot directory or reacting to partial writes.
    const changed=(_,file)=>{
      if(!file||!/\.(m?js|css|html|webp|png|gz|bin|wav|mp3)$/i.test(file))return;
      clearTimeout(timer);timer=setTimeout(run,1350);
    };
    const handles=['town','dayou'].map(folder=>fs.watch(path.join(root,folder),{recursive:true},changed));
    handles.push(fs.watch(path.join(root,'index.html'),changed),fs.watch(path.join(__dirname,'street-views.js'),changed));
    await run();await new Promise(done=>process.once('SIGINT',done));
    handles.forEach(h=>h.close());
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
