// node tools/speed-test.cjs baseline [--mobile]. No screenshot encoding inside
// measured frames. Fence each group with one pixel read to include GPU time.
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const port=Number(process.env.PORT)||7187;
const mobile=process.argv.includes('--mobile'),q=process.env.QUALITY||(mobile?'low':'high');
const name=(process.argv[2]||'trial').replace(/[^a-z0-9_-]/gi,'');
const group=Number(process.env.GROUP)||10,n=Number(process.env.BLOCKS)||12;
const width=mobile?390:Number(process.env.WIDTH)||1600,height=mobile?844:Math.round(width*9/16);
const out=path.resolve(process.env.OUT||'stills/inspect');fs.mkdirSync(out,{recursive:true});
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
  const report={viewport:[width,height],quality:q,mobile,group,n};
  const errors=[];
  try{
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:mobile?2:1,
      isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
    await require('./offline.cjs')(page,'http://127.0.0.1:'+port);
    page.on('pageerror',e=>errors.push(e.stack));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,640))});
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    await page.addInitScript((trace)=>{
      const slow=window._gl=[];
      if(trace){
        const proto=WebGL2RenderingContext.prototype;
        const label=new WeakMap(),attached=new WeakMap();
        for(const key of Object.getOwnPropertyNames(proto)){
          const fn=Object.getOwnPropertyDescriptor(proto,key).value;
          if(typeof fn!=='function'||key==='constructor')continue;
          proto[key]=function(...args){
            if(window.ready)return fn.apply(this,args);
            if(key==='shaderSource'){
              const src=args[1];
              const match=src.match(/#define (PENNANTS|ACTORS|TRANSIT_GLASS|SHOP_WINDOW|MOBILE_PROP)\b/);
              label.set(args[0],(match?.[1]||src.match(/#define SHADER_NAME (\S+)/)?.[1]||'')+'/'+src.length);
            }
            if(key==='attachShader')attached.set(args[0],(attached.get(args[0])||'')+' '+label.get(args[1]));
            const start=performance.now(),v=fn.apply(this,args),elapsed=performance.now()-start;
            if(elapsed>12||key==='linkProgram')slow.push([key,Math.round(start),Math.round(elapsed),attached.get(args[0])||'']);
            return v;
          };
        }
      }
      const phases=window._steps=[],busy=window._busy=[];
      new MutationObserver(()=>{
        const message=document.getElementById('message')?.textContent;
        if(message&&message!==phases.at(-1)?.[0])phases.push([message,Math.round(performance.now())]);
      }).observe(document,{subtree:true,childList:true,characterData:true});
      if(PerformanceObserver.supportedEntryTypes.includes('longtask'))
        new PerformanceObserver(list=>{
          for(const t of list.getEntries())if(t.duration>=80)busy.push([Math.round(t.startTime),Math.round(t.duration)]);
        }).observe({type:'longtask',buffered:true});
    },process.argv.includes('--trace'));
    const url=new URL('http://127.0.0.1:'+port+'/?test=1&stream=1&q='+q);
    if(process.env.SPOT)url.searchParams.set('spot',process.env.SPOT);
    await page.goto(url.href);
    await page.waitForFunction(()=>window.ready||!document.querySelector('#retry').hidden,null,{timeout:90000});
    assert(await page.evaluate(()=>!!window.ready),errors.join('\n'));
    report.ready=await page.evaluate(()=>{
      const gl=scene.r.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info'),res=performance.getEntriesByType('resource');
      const bytes=f=>+(res.reduce((sum,r)=>sum+(f(r)?r.encodedBodySize:0),0)/1048576).toFixed(2);
      return {ms:Math.round(performance.now()),mb:bytes(()=>true),lightMB:bytes(r=>r.name.includes('/baked/')),
        gpu:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
        size:[scene.main.width,scene.main.height],msaa:scene.main.samples,
        gl:window._gl,phases:window._steps,busy:window._busy,
        last:res.filter(r=>r.encodedBodySize>100000).sort((a,b)=>b.responseEnd-a.responseEnd).slice(0,5)
          .map(r=>[r.name.split('/').pop(),Math.round(r.startTime),Math.round(r.responseEnd),Math.round(r.encodedBodySize/1024)])};
    });
    console.log(report.ready);
    report.shots=[];
    for(const [zone,key] of process.argv.includes('--startup')?[]:[['market','approach'],['trees','grove'],['yuzu','over'],['hejie','lane'],['clinic','court'],['drizzle','crossing'],['stroll','stop3']]){
      const item=await page.evaluate(async({zone,key,group,n,warm})=>{
        const pts=(await import('/tools/street-views.js')).default;
        const p=pts[zone][key],r=scene.r,gl=r.getContext();
        if(!p)throw Error(zone+' '+key);
        const out=new Uint8Array(4);
        function fence(){gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,out)}
        const prior=scene.town.prefetched;
        if(warm){
          scene.town.warm(p,scene.options.quality);
          await new Promise(resolve=>setTimeout(resolve,340));
        }
        const t0=performance.now();
        if(scene.town.lights)await scene.town.lights.ready(p);
        scene.draw(p,1/60);fence();
        const jump=Math.round(performance.now()-t0);
        for(let j=0;j<9;j++)scene.draw(p,1/60);
        fence();
        const times=[],cpu=[];
        const info=r.info;info.autoReset=false;
        let calls=0,tri=0;
        for(let block=0;block<n;block++){
          await new Promise(requestAnimationFrame);
          const start=performance.now();
          for(let j=0;j<group;j++){
            info.reset();
            const frame=block*group+j;
            scene.draw({...p,yaw:p.yaw+.12*Math.sin(frame*.024),s:p.s+frame*.017},1/60);
            calls+=info.render.calls;tri+=info.render.triangles;
          }
          cpu.push((performance.now()-start)/group);
          fence();times.push((performance.now()-start)/group);
        }
        info.autoReset=true;
        if(gl.isContextLost()||gl.getError())throw Error('WebGL failed');
        const count=n*group;
        const stat=(a,f)=>+a.sort((x,y)=>x-y)[Math.min(n-1,Math.floor(n*f))].toFixed(2);
        const avg=times.reduce((a,b)=>a+b,0)/n;
        const memory=groups=>{
          let b=0;
          for(const group of groups)for(const {geometry:g} of group.children){
            b+=g.index.array.byteLength;
            for(const a of Object.values(g.attributes))b+=a.array.byteLength;
          }
          return +(b/1048576).toFixed(2);
        };
        return {key:zone+'/'+key,jump,prefetch:scene.town.prefetched-prior,mean:+avg.toFixed(2),median:stat(times,.5),p90:stat(times,.9),cpuMedian:stat(cpu,.5),
          fps:Math.round(1000/avg),calls:Math.round(calls/count),tri:Math.round(tri/count),
          visibleMiB:memory(scene.town.shown),cachedMiB:memory(scene.town.cache.values()),
          heap:Math.round((performance.memory?.usedJSHeapSize||0)/1048576),geo:info.memory.geometries,textures:info.memory.textures};
      },{zone,key,group,n,warm:process.argv.includes('--warm')});
      console.log(item.key,item.mean+'ms',item.fps+'fps',item.p90+'ms P90',item.jump+'ms jump',item.calls+' draws',item.tri+' tri');
      report.shots.push(item);
    }
    fs.writeFileSync(path.join(out,'speed-'+name+'-'+q+'.json'),JSON.stringify({...report,errors},null,2));
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

