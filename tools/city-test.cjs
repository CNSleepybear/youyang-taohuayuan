// Run against tools/serve.cjs with Playwright and local Chrome installed.
// Drive the actual guide in fixed simulation steps, including every frame's draw.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url='http://127.0.0.1:'+(Number(process.env.PORT)||7187)+'/';
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
  try{
    const errors=[];
    const mobile=process.argv.includes('--mobile');
    const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:800,height:450},
      hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'});
    await require('./offline.cjs')(page,url);
    page.on('pageerror',e=>errors.push(e.stack));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    await page.goto(url+'?test&q='+(process.env.QUALITY||(mobile?'low':'high')));
    await page.waitForFunction(()=>window.ready,null,{timeout:60000});
    await page.keyboard.press('t');
    assert(await page.evaluate(()=>simulate(.05).past));
    await page.keyboard.press('t');
    assert(!await page.evaluate(()=>simulate(.05).past));
    if(mobile){
      await page.locator('#explore').tap();
      const box=await page.locator('#joystick').boundingBox();
      const cdp=await page.context().newCDPSession(page);
      const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
      const left={id:1,x:box.x+box.width/2,y:box.y+box.height/2};
      const right={id:2,x:249,y:380};
      const before=await page.evaluate(()=>tourState());
      await touch('touchStart',[left]);
      await touch('touchStart',[left,right]);
      await touch('touchMove',[{...left,y:left.y-39},{...right,x:right.x+49}]);
      const after=await page.evaluate(()=>{for(let i=0;i<12;i++)simulate(1/30);return tourState()});
      await touch('touchEnd',[]);
      assert(Math.abs(after.yaw-before.yaw)>.14&&Math.hypot(after.x-before.x,after.s-before.s)>.25);
      console.log('PASS: simultaneous joystick and look touch input');
    }
    await page.locator('#station').click();
    await page.locator('#teaStart').click();
    assert.equal(await page.evaluate(()=>tourState().name),'酉州茶馆');
    for(const key of ['w','s']){
      await page.keyboard.down(key);
      const distance=await page.evaluate(async()=>{
        const {lateral,tea}=await import('/town/plan.js');
        for(let j=0;j<60;j++)simulate(1/12);
        return tea.a-lateral(tourState());
      });
      await page.keyboard.up(key);
      assert(key==='w'?distance>4.19&&distance<4.46:distance< -3.9);
    }
    console.log('PASS: tea room from map to counter and back out');
    for(let index=0;index<4;index++){
      const result=await page.evaluate(async id=>{
        const {routeEnd}=await import('/dayou/route.js');
        const {routes}=await import('/town/journey.js');
        const route=Object.values(routes)[id],town=scene.town;
        const before=town.prefetched;
        document.getElementById('station').click();
        document.querySelectorAll('#routes button')[id].click();
        for(let i=0;i<6&&tourState().speed!==8;i++)document.getElementById('speed').click();
        let peak=0,maxStep=0,last=route.start,frames=0,hits=0;
        const start=performance.now();
        while(tourState().mode==='auto'&&frames<3100){
          const p=simulate(1/12);
          if(!town.life.clear(p.x,p.s))hits++;
          if(![p.x,p.y,p.s,p.yaw,p.distance].every(Number.isFinite)||p.distance<last)throw Error('bad pose at '+last);
          maxStep=Math.max(maxStep,p.distance-last);
          last=p.distance;
          peak=Math.max(peak,town.cache.size);
          frames++;
          // Yield the event loop for module workers, asset uploads and disposal.
          if(frames%8===0)await new Promise(resolve=>setTimeout(resolve,0));
        }
        return {name:route.name,frames,peak,maxStep,hits,stop:last,seconds:(performance.now()-start)/1000,
          prefetched:town.prefetched-before,finished:last===routeEnd&&town.cache.size===0&&tourState().mode==='free',
          webgl:scene.r.getContext().getError()};
      },index);
      console.log(result);
      assert.equal(result.hits,0);
      assert(result.finished&&result.frames>1500&&result.maxStep<2.1);
      assert(result.peak<=(mobile?9:13)&&result.prefetched>0);
      assert.equal(result.webgl,0);
      assert.deepEqual(errors,[]);
    }
    console.log('PASS: all four guided walks through to the pond');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
