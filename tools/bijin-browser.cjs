// Exercise the actual viewer and short walk controls, followed by a continuous
// walk. --realtime integrates one animation frame at a time at 1x.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const url='http://127.0.0.1:'+(process.env.PORT||7187)+'/';
const realtime=process.argv.includes('--realtime'),touch=process.argv.includes('--mobile');
const weather=process.argv.includes('--rain')?'rain':process.argv.includes('--blue')?'blue':'day';
const gate=process.argv.includes('--gate'),quay=process.argv.includes('--quay'),key=gate?'nanmen':quay?'quay':'bijin';
const out=path.resolve(process.env.OUT||'stills',key+'-'+(touch?'touch':'desktop')+'-'+weather+(realtime?'-1x':''));

(async()=>{
  const route=(await import('../town/'+key+'-walk.js'))[key+'Walk'];
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--disable-background-timer-throttling']});
  try{
    const viewport=touch?{width:390,height:844}:{width:1366,height:768};
    const page=await browser.newPage({viewport,hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
    await require('./offline.cjs')(page,url);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.stack));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    page.on('console',m=>{if(m.type()==='error'||/texture units|WebGL.*error/i.test(m.text()))errors.push(m.text().slice(0,500))});
    const click=async id=>{
      // The desktop controls intentionally fade after 3.45 s of inactivity.
      // A visitor wakes them with the pointer before pressing a button.
      if(!touch)await page.mouse.move(11,20+id.length);
      return page.locator('#'+id)[touch?'tap':'click']({timeout:12000});
    };
    const shot=name=>page.screenshot({path:path.join(out,name+'.jpg'),quality:94});
    const state=()=>page.evaluate(()=>tourState());
    const draw=()=>page.evaluate(()=>simulate(1/60));
    await page.goto(url+'?test&weather='+weather);
    await page.waitForFunction(()=>window.ready,null,{timeout:60000});
    await page.waitForTimeout(1030);
    await shot('home');
    await click('bijinStart');
    await draw();
    if(gate||quay){
      assert.equal((await state()).localId,'bijin');
      await click('station');await click(key+'Guide');await draw();
    }
    assert.equal((await state()).localId,key);
    console.log('Start',await page.evaluate(()=>[document.body.className,tourState().localTime]));
    assert.equal((await state()).mode,'auto');
    await click('toggle');const stop=await state();
    assert.equal(stop.mode,'pause');
    await draw();assert.equal((await state()).localTime,stop.localTime);
    if(!touch){
      await page.mouse.move(564,330);await page.mouse.down();await page.mouse.move(672,323);await page.mouse.up();
      const look=await draw();
      assert.equal(look.mode,'pause');
      assert(Math.abs(look.yaw-stop.yaw)>.22);
      await click('toggle');
      const back=await draw();
      assert.equal(back.mode,'auto');assert(Math.abs(back.yaw-look.yaw)<.009);
      await click('toggle');
    }
    await click('next');await draw();
    assert.equal((await state()).stage,1);
    if(quay){
      const bridge=await state();
      assert(bridge.deck&&bridge.y>8);
      await shot('deck');
    }
    await click('prev');await draw();
    assert.equal((await state()).stage,0);
    await click('station');
    assert.equal(await page.locator('#'+key+'Guide').getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('#line-'+key).getAttribute('class'),'rail on');
    assert.equal(await page.locator('.shortWalk[aria-pressed=true]').count(),1);
    await page.locator('#placeQuery').fill(gate?'七站':quay?'五站':'六站');
    await page.locator('#placeQuery').press('Enter');
    await draw();
    assert.equal((await state()).mode,'auto');
    await page.evaluate(time=>{
      const seek=document.getElementById('seek');
      seek.value=time;seek.dispatchEvent(new Event('input'));
    },quay?11.25:route.stops[3].time+.25);
    await draw();assert.equal((await state()).stage,quay?0:3);
    assert.equal((await state()).localId,key);
    await shot('column');
    await page.keyboard.down('w');await draw();await page.keyboard.up('w');
    assert.equal((await state()).mode,'free');
    assert.equal((await state()).localTime,null);
    if(quay){
      const stair=await state();
      assert(stair.deck&&stair.y>3.12&&stair.y<8.42);
      assert(await page.evaluate(async()=> (await import('./town/rejoin.js')).passable(tourState())));
    }
    assert.equal(await page.locator('#count').innerText(),'63');
    await click('toggle');await draw();
    assert.equal((await state()).mode,'auto');
    if(quay){
      const down=await page.evaluate(async()=>{
        const {passable}=await import('./town/rejoin.js');
        let p=tourState(),steps=0,dy=0;
        while(p.deck&&steps++<660){
          simulate(1/25);
          const q=tourState();
          if(!passable(q))throw Error('Left stair on guided return');
          dy=Math.max(dy,Math.abs(q.y-p.y));p=q;
        }
        // The camera eases from the final riser towards street level.
        for(let i=0;i<15;i++){
          simulate(1/25);
          const q=tourState();
          if(q.deck||!passable(q))throw Error('Missed the bottom landing');
          dy=Math.max(dy,Math.abs(q.y-p.y));p=q;
        }
        return {steps,dy,deck:p.deck,y:p.y};
      });
      assert(down.steps>12&&!down.deck&&down.dy<.115&&down.y<2.57,JSON.stringify(down));
    }
    await click('station');await click('bijinGuide');await draw();
    await click('then');await draw();
    assert((await state()).past);
    assert.equal((await state()).localTime,null);
    await click('then');await draw();
    assert(!(await state()).past);
    await page.emulateMedia({reducedMotion:'no-preference'});
    console.log('PASS: controls, directory, seeking, 1983 and takeover');
    await page.goto(url+'?test&walk='+key+'&stop=4&weather='+weather);
    await page.waitForFunction(()=>window.ready,null,{timeout:60000});
    const direct=await state();
    assert.equal(direct.mode,'pause');assert.equal(direct.stage,3);
    assert.equal(direct.localTime,route.stops[3].time);
    await draw();assert.equal((await state()).localTime,direct.localTime);
    await page.keyboard.press('Space');await draw();assert.equal((await state()).mode,'auto');
    console.log('PASS: paused direct link at',route.stops[3].name,'and resume from same stop');
    await page.goto(url+'?test&walk='+key+'&quiet=1&weather='+weather);
    await page.waitForFunction(()=>window.ready,null,{timeout:60000});
    await page.waitForTimeout(1180);
    assert.equal((await state()).mode,'auto');
    assert(await page.evaluate(()=>document.body.classList.contains('quiet')));
    await page.keyboard.press('g');
    assert(await page.locator('#stops').isVisible());
    assert(!(await page.evaluate(()=>document.body.classList.contains('quiet'))));
    await page.keyboard.press('Escape');
    await page.keyboard.press('h');
    assert(await page.evaluate(()=>document.body.classList.contains('quiet')));
    await page.evaluate(()=>scene.town.lights.ready(tourState()));
    const report=await page.evaluate(async ({realtime,duration,stops})=>{
      const {passable}=await import('./town/rejoin.js');
      const start=performance.now();
      let last=start,p=tourState(),frames=0,wait=0,hits=0,peak=0,turn=0,maxDt=0;
      const visits=[],times=[];
      const shots=[];
      while(p.localTime!==null){
        if(realtime||frames%5===0)await new Promise(requestAnimationFrame);
        const now=performance.now(),dt=realtime?Math.max(.001,Math.min(.083,(now-last)/1000)):1/15;
        last=now;
        if(realtime&&frames>0)times.push(dt*1000);
        simulate(dt);
        const q=tourState();
        frames++;maxDt=Math.max(maxDt,dt);
        if(!passable(q))throw Error('Position blocked at '+p.localTime);
        if(!q.deck&&!scene.town.life.clear(q.x,q.s))hits++;
        if(q.localTime===p.localTime)wait+=dt;
        turn=Math.max(turn,Math.abs(Math.atan2(Math.sin(q.yaw-p.yaw),Math.cos(q.yaw-p.yaw)))/dt);
        peak=Math.max(peak,Math.hypot(q.s-p.s,q.x-p.x)/dt);
        if(q.stage!==undefined&&visits.length<=q.stage&&q.localTime>=stops[q.stage]){
          visits.push(q.stage);
          shots.push(document.getElementById('world').toDataURL('image/jpeg',.97).split(',')[1]);
        }
        if(wait>18||frames>85000||now-start>370000)throw Error('Walk stalled at '+JSON.stringify(q));
        p=q;
      }
      times.sort((a,b)=>a-b);
      return {frames,visits,mode:p.mode,peak,turn,hits,wait,maxDt,duration,elapsed:(performance.now()-start)/1000,
        p50:times[Math.floor(times.length*.5)],p95:times[Math.floor(times.length*.95)],shots};
    },{realtime,duration:route.duration,stops:route.stops.map(s=>s.time)});
    for(const [i,buf] of report.shots.entries()){
      fs.writeFileSync(path.join(out,'stop'+(i+1)+'.jpg'),Buffer.from(buf,'base64'));
    }
    delete report.shots;
    await page.keyboard.press('h');
    await draw();await shot('back');
    assert.equal((await state()).mode,'free');
    assert(!(await page.evaluate(()=>document.body.classList.contains('quiet'))));
    await click('toggle');await draw();
    assert.equal((await state()).mode,'auto');
    assert.equal((await state()).localTime,null);
    fs.writeFileSync(path.join(out,'walk.json'),JSON.stringify({...report,errors,viewport,weather,touch,realtime},null,2));
    console.log(report);
    assert.deepEqual(report.visits,route.stops.map((_,i)=>i));
    assert.equal(report.hits,0);
    assert(report.peak<1.64&&report.turn<1.11);
    if(realtime)assert(report.elapsed>=route.duration-.1);
    assert.deepEqual(errors,[]);
    console.log('PASS',route.stops.length,'views, pause, skip, search, year, walking, traffic, takeover and long-route return');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
