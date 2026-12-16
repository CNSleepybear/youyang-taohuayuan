// 1x endurance test. Requires real wall-clock time (around 20 min/route).
// The test harness supplies the same clamped rAF delta as dayou/main.js;
// no seeking, omitted render calls, or accelerated motion. This is an
// automated walk, not a human assessment or a physical mobile benchmark.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const mobile=process.argv.includes('--mobile');
const quality=process.env.QUALITY||(mobile?'low':'high');
const weather=process.argv.includes('--rain')?'rain':process.argv.includes('--blue')?'blue':'day';
const url='http://127.0.0.1:'+(process.env.PORT||7187)+'/';
const folder=path.resolve(process.env.OUT||'stills','1x-'+(mobile?'touch':'desk')+'-'+quality+'-'+weather);
const only=process.argv.find(s=>s.startsWith('--only='))?.slice(7).split(',');

(async()=>{
  const {routes}=await import('../town/journey.js');
  fs.mkdirSync(folder,{recursive:true});
  const browser=await chromium.launch({channel:'chrome',headless:true,args:[
    '--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--disable-background-timer-throttling',
    '--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'
  ]});
  const viewport=mobile?{width:390,height:844}:{width:1366,height:768};
  try{
    const page=await browser.newPage({viewport,deviceScaleFactor:mobile?2:1,
      hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'});
    const warnings=[];
    await require('./offline.cjs')(page,url);
    page.on('console',m=>{
      if(m.type()==='error'||/texture units|WebGL.*(error|INVALID_)|Context Lost/i.test(m.text()))warnings.push(m.text().slice(0,600));
    });
    page.on('pageerror',e=>warnings.push(e.stack));
    page.on('response',r=>{if(r.status()>=400)warnings.push(r.url())});
    await page.exposeFunction('recordPass',({id,station,photo,elapsed,frames,hits})=>{
      fs.writeFileSync(path.join(folder,id+'-'+station+'.jpg'),Buffer.from(photo,'base64'));
      console.log(new Date().toISOString(),id,station,elapsed.toFixed(2)+'s',frames,'frames',hits,'contacts');
    });
    await page.goto(url+'?test=1&stream=1&q='+quality+'&weather='+weather);
    await page.waitForFunction(()=>window.ready,null,{timeout:90000});
    const chosen=Object.keys(routes).filter(id=>!only||only.includes(id));
    assert(chosen.length&&(!only||only.length===chosen.length),'Unknown route');
    for(const id of chosen){
      const result=await page.evaluate(async id=>{
        const {routeEnd}=await import('/dayou/route.js');
        const {passable}=await import('/town/rejoin.js');
        const {routes}=await import('/town/journey.js');
        const {town,r}=scene,gl=r.getContext();
        const route=routes[id];
        document.getElementById('station').click();
        document.querySelectorAll('#routes button')[Object.keys(routes).indexOf(id)].click();
        const p0=tourState();
        if(p0.speed!==1||p0.mode!=='auto'||p0.routeId!==id||p0.distance!==route.start)throw Error('Unexpected starting pose');
        await town.lights.ready(p0);
        const begun=new Date().toISOString(),start=performance.now(),prefetch=town.prefetched;
        let last=start,p=p0,frames=0,lag=0,peak=0,stopped=0,wait=0,hits=0,bad=0,walked=0;
        let peakStep=0,slow=0,worst=0,simTime=0;
        const times=[],passages=[],incidents=[],hitches=[];
        const stations=[-3230,-2936,-2650,-2384,-2118,-1850,-1690,-1420,-1040,-744,-580,-400,-265,-173,-138,-41,72,128,184,213];
        while(p.mode==='auto'){
          await new Promise(requestAnimationFrame);
          const now=performance.now(),delta=(now-last)/1000,dt=Math.max(.001,Math.min(.083,delta));
          if(delta>.05){
            hitches.push({ms:Math.round(delta*1e4)/10,s:+p.s.toFixed(2),frame:frames,
              elapsed:+((now-start)/1000).toFixed(2),cache:town.cache.size,prefetched:town.prefetched-prefetch});
          }
          last=now;simTime+=dt;
          const q=simulate(dt);
          if(![q.x,q.s,q.y,q.distance,q.yaw,q.pitch].every(Number.isFinite)||q.distance+1e-6<p.distance)
            throw Error('Invalid pose at '+p.s);
          const step=Math.hypot(q.x-p.x,q.s-p.s);
          peakStep=Math.max(peakStep,step);
          walked+=step;
          if(q.distance===p.distance){lag+=dt;wait+=dt;stopped=Math.max(stopped,lag)}
          else lag=0;
          if(!passable(q)){bad++;if(incidents.length<20)incidents.push(['blocked',frames,q])}
          if(town.active&&!town.life.clear(q.x,q.s)){hits++;if(incidents.length<20)incidents.push(['car',frames,q])}
          if(step>.8&&incidents.length<20)incidents.push(['jump',frames,p,q]);
          if(lag>55||now-start>1900000||gl.isContextLost())throw Error('Stopped at '+JSON.stringify(q));
          times.push(delta*1e3);
          worst=Math.max(worst,delta);
          slow+=delta>.05;
          peak=Math.max(peak,town.cache.size);frames++;p=q;
          if(stations.length&&q.s>=stations[0]){
            const station=stations.shift(),elapsed=(now-start)/1e3;
            passages.push({station,elapsed,frames,x:q.x,s:q.s,cache:town.cache.size,hits,bad});
            const photo=document.getElementById('world').toDataURL('image/jpeg',.93).split(',')[1];
            await recordPass({id,station,photo,frames,elapsed,hits});
          }
        }
        const elapsed=(performance.now()-start)/1e3;
        times.sort((a,b)=>a-b);
        const pct=t=>+times[Math.floor(t*frames)].toFixed(3);
        return {id,name:route.name,begun,elapsed,simTime,frames,p50:pct(.50),p95:pct(.95),p99:pct(.99),
          slow,worst,stopped,wait,walked,peakStep,peak,hits,bad,incidents,
          hitches:hitches.sort((a,b)=>b.ms-a.ms).slice(0,50),
          prefetched:town.prefetched-prefetch,passages,
          finished:!stations.length&&p.distance===routeEnd&&p.mode==='free'&&!town.cache.size,
          gl:gl.getError()};
      },id);
      fs.writeFileSync(path.join(folder,id+'.json'),JSON.stringify({...result,viewport,mobile,weather,quality,warnings},null,2));
      console.log(result.name,{frames:result.frames,elapsed:result.elapsed,p95:result.p95,peakStep:result.peakStep,
        longestStop:result.stopped,wait:result.wait,hits:result.hits,blocked:result.bad,maxCache:result.peak});
      assert.deepEqual(warnings,[]);
      assert(result.finished&&result.elapsed>1190&&result.prefetched>0&&result.peak<=(mobile?9:13));
      assert.equal(result.hits+result.bad+result.gl,0);assert(result.peakStep<.8);
    }
    console.log('PASS continuous 1x '+chosen.join(' '));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
