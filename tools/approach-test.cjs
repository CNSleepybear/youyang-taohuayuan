// Measure the first use of the square/cave materials in a fresh browser.
// This is a focused transition test. Only pace.cjs measures the full route.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const mobile=process.argv.includes('--mobile'),before=process.env.BEFORE;
const speed=process.argv.includes('--normal')?1:8;
const dest=path.resolve(process.env.OUT||'stills');
const localhost=process.argv.includes('--http');
const id=(before?'before':'after')+'-'+(mobile?'touch':'desktop')+'-'+speed+'x';
const trace=process.argv.includes('--trace');

(async()=>{
  fs.mkdirSync(dest,{recursive:true});
  const browser=await chromium.launch({channel:'chrome',headless:true,args:[
    '--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
  const server=localhost&&require('./serve.cjs')();
  try{
    if(server){
      server.listen(0,'127.0.0.1');
      await require('node:events').once(server,'listening');
    }
    const url='http://127.0.0.1:'+(server?server.address().port:process.env.PORT||7187)+'/';
    const errors=[];
    const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},
      reducedMotion:'reduce',isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1});
    if(!server)await require('./offline.cjs')(page,url);
    if(before){
      for(const f of ['main.js','render.js']){
        await page.route('**/dayou/'+f,r=>r.fulfill({path:path.join(before,f),contentType:'text/javascript'}));
      }
    }
    page.on('pageerror',e=>errors.push(e.stack));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    page.on('console',m=>{if(m.type()==='error'||/texture units|WebGL.*error/i.test(m.text()))errors.push(m.text().slice(0,440))});
    await page.goto(url+'?test&stream=1&route=river'+(mobile?'&q=low&weather=rain':'&q=high'));
    await page.waitForFunction(()=>window.ready,null,{timeout:75000});
    const summary=await page.evaluate(async({speed,trace})=>{
      const {r}=scene,gl=r.getContext();
      if(scene.caveReady)throw Error('Cave should be deferred at the bridge');
      const probe=new Uint8Array(4),samples=[],slow=[];
      let at=0,uploads=0;
      const methods=['linkProgram','getProgramParameter','getActiveUniform','getUniformLocation','bindVertexArray',
        'texImage2D','texStorage2D','texSubImage2D','texSubImage3D','generateMipmap','drawElements'];
      if(trace)for(const name of methods){
        const fn=gl[name];
        gl[name]=function(...args){
          const t=performance.now(),v=fn.apply(this,args),ms=performance.now()-t;
          if(ms>6||name==='linkProgram')slow.push({name,ms:+ms.toFixed(2),s:at});
          return v;
        };
      }
      const init=r.initTexture;
      r.initTexture=function(...args){
        const time=performance.now();uploads++;
        const result=init.apply(r,args),ms=performance.now()-time;
        if(ms>5)slow.push({name:'initTexture',ms:+ms.toFixed(2),s:at});
        return result;
      };
      const click=k=>document.getElementById(k).click();
      click('start');
      for(let i=0;i<5&&tourState().speed<speed;i++)click('speed');
      // Seek takes arc length, while streaming keys use the town's s axis.
      const {river}=(await import('/town/journey.js')).routes;
      let lo=river.start,hi=0;
      for(let i=0;i<24;i++){
        const mid=(lo+hi)*.5;
        if(river.view(mid).s< -660)lo=mid;else hi=mid;
      }
      const seek=document.getElementById('seek');seek.value=lo;seek.dispatchEvent(new Event('input'));
      const initial=tourState();
      if(initial.speed!==speed||initial.routeId!=='river'||Math.abs(initial.s+660)>.2||initial.mode!=='auto')
        throw Error('Wrong initial position '+JSON.stringify(initial));
      await scene.town.lights.ready(initial);
      let p=initial;
      for(let i=0;i<9;i++)p=simulate(.016);
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,probe);
      const started=performance.now();
      const programCount=()=>r.info.programs.length;
      let last=started,prev=p.s,transition=null,readyAt=null,warmAt=null,linked=0;
      while(p.s< -312){
        await new Promise(requestAnimationFrame);
        const now=performance.now(),delta=now-last;
        if(now-started>230000)throw Error('Stalled at '+p.s);
        last=now;
        const n=programCount(),begin=performance.now();
        at=+p.s.toFixed(2);
        p=simulate(Math.min(.083,Math.max(.001,delta/1000)));
        const cpu=performance.now()-begin;
        if(cpu>20)slow.push({name:'simulate',s:at,ms:+cpu.toFixed(2)});
        if(scene.caveReady&&readyAt===null)readyAt=at;
        if(scene.approach?.done&&warmAt===null)warmAt=at;
        const created=programCount()-n;
        if(prev<=-335&&p.s> -335){
          const time=performance.now();
          gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,probe);
          transition={s:p.s,frame:samples.length,cpu:+cpu.toFixed(2),
            fenced:+(performance.now()-begin).toFixed(2),gpuWait:+(performance.now()-time).toFixed(2),created};
        }
        if(p.s> -335)linked+=Math.max(0,created);
        samples.push({s:at,frame:samples.length,ms:+delta.toFixed(2),cpu:+cpu.toFixed(2),created,uploads});
        prev=p.s;
      }
      const elapsed=(performance.now()-started)/1000;
      const worst=[...samples].sort((a,b)=>b.ms-a.ms);
      const seam=samples.filter(q=>Math.abs(q.s+335)<5);
      const frameMs=Math.max(...seam.map(e=>e.ms));
      return {speed,elapsed,readyAt,warmAt,linked,uploads,transition,frameMs,frames:samples.length,
        p95:worst[Math.floor(worst.length*.05)].ms,worst:worst.slice(0,12),
        slow,gl:gl.getError(),contextLost:gl.isContextLost()};
    },{speed,trace});
    if(!trace)delete summary.slow;
    fs.writeFileSync(path.join(dest,id+'.json'),JSON.stringify({...summary,localhost,errors},null,2));
    const {transition,warmAt,p95,worst,frameMs,uploads,readyAt,linked}=summary;
    console.log(id,{transition,readyAt,warmAt,p95,worst:worst.slice(0,3),frameMs,uploads,linked});
    assert.deepEqual(errors,[]);assert(!summary.contextLost&&!summary.gl);
    assert(transition&&readyAt!==null&&readyAt< -340);
    if(!before){
      assert(warmAt!==null&&warmAt< -340&&uploads>=23,'Did not upload the deferred textures along the approach');
      assert.equal(transition.created,0,'New shader compiled at first draw');
    }
  }finally{await browser.close();if(server)server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
