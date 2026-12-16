// Chromium integration test, run against tools/serve.cjs on port 7187.
const {chromium}=require('playwright');
const {strict:assert}=require('node:assert');
const fs=require('node:fs');
const path=require('node:path');
const out=process.env.OUT || 'stills';
const url='http://127.0.0.1:'+(Number(process.env.PORT)||7187)+'/';
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--disable-background-timer-throttling']});
  try {
    const mobile=process.argv.includes('--mobile'),survey=process.argv.includes('--survey');
    const viewport=mobile?{width:390,height:844}:survey?{width:640,height:360}:{width:1440,height:900};
    let errors=[];
    const page=await browser.newPage({viewport,isMobile:mobile,deviceScaleFactor:mobile?2:1,hasTouch:mobile});
    page.on('console',m=>{if(m.type()!=='debug')console.log(m.text().slice(0,400));if(m.type()==='error')errors.push(m.text())});
    await require('./offline.cjs')(page,url);
    page.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack)});
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    const wait=ms=>page.waitForTimeout(ms);
    const screenshot=async n=>page.screenshot({path:path.join(out,(mobile?'m-':'')+n+'.jpg'),quality:95});
    const click=id=>page.locator('#'+id).click({timeout:6000});
    const mode=()=>page.evaluate(()=>document.body.dataset.mode);
    await page.goto(url+(survey?'?test':''));
    await page.waitForSelector('#hud:not([hidden])',{timeout:33000});
    console.log('ready',await page.evaluate(()=>performance.now()));
    if(survey){
      const {track}=await import('../dayou/route.js');
      const distances=process.argv.slice(3).map(Number);
      for(const d of distances.length?distances:Array.from({length:65},(_,i)=>-41+i*4)){
        const img=await page.evaluate(aim=>{
          scene.first=true;scene.draw(aim,.016);scene.draw(aim,.016);
          return document.querySelector('canvas').toDataURL('image/jpeg',.88);
        },track(d));
        fs.writeFileSync(path.join(out,'path'+d+'.jpg'),Buffer.from(img.split(',')[1],'base64'));
      }
      assert.deepEqual(errors,[]);
      return;
    }
    await wait(1400);
    await screenshot('cover');
    console.log('FPS',await page.evaluate(async()=>{const t=performance.now();for(let j=0;j<50;j++)await new Promise(requestAnimationFrame);return 50000/(performance.now()-t)}));
    await click('settings');
    await screenshot('panel');
    await click('gi');await click('air');await click('reset');await click('dismiss');
    const count=await page.locator('#places button').count();
    if(!mobile){
      await page.keyboard.press('0');await wait(950);
      assert.equal(await page.locator('#current').innerText(),String(count));
      await click('explore');await page.keyboard.press('w',{delay:145});await wait(1000);
      assert.equal(await page.locator('#current').innerText(),String(count-1));
      await click('home');await wait(870);
    }
    assert.equal(await page.locator('#spot').textContent(),'河街');
    for(const place of ['碧津桥','渝都百货','碧津广场']){
      await click('next');
      await page.waitForFunction(name=>document.getElementById('spot').textContent===name&&
        !document.getElementById('fade').classList.contains('dark'),place,{timeout:7000});
    }
    await click('station');
    const places=page.locator('#places button');
    const {landmarks}=await import('../town/plan.js');
    const {shots}=await import('../dayou/route.js');
    assert.equal(await places.count(),landmarks.length+shots.length);
    assert(landmarks.length>=47);
    await screenshot('guide');
    await places.filter({hasText:'桃花溪'}).click();await wait(1000);
    assert.equal(await mode(),'free');
    if(mobile){
      await screenshot('stick');
      assert(await page.isVisible('#joystick'));
      const box=await page.locator('#joystick').boundingBox();
      await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();
      await page.mouse.move(box.x+box.width/2,box.y+8);await wait(650);await page.mouse.up();
    }else{
      await page.keyboard.down('w');await wait(680);await page.keyboard.up('w');
    }
    console.log('moved',await page.inputValue('#seek'));assert(Number(await page.inputValue('#seek'))>125);
    await click('flash');await page.waitForSelector('#sound[aria-pressed="true"]');
    assert.equal(await page.getAttribute('#sound','aria-pressed'),'true');
    await screenshot('walk');
    await click('sound');await click('flash');
    if(!mobile){
      const download=page.waitForEvent('download',{timeout:8000});
      await click('photo');console.log((await download).suggestedFilename());
    }
    await click('home');await wait(890);await click('start');await wait(1600);
    assert.equal(await mode(),'auto');
    await click('toggle');await wait(300);
    assert.equal(await mode(),'pause');
    await screenshot('intro');
    let old=await page.inputValue('#seek');await wait(370);assert.equal(await page.inputValue('#seek'),old);
    await click('toggle');await wait(620);assert(Number(await page.inputValue('#seek'))>Number(old));
    await click('speed');
    await page.locator('#seek').evaluate(el=>{el.value=211.5;el.dispatchEvent(new Event('input'))});
    await wait(1540);assert.equal(await mode(),'free');await screenshot('end');
    if(!mobile){
      await page.keyboard.press('Escape');await wait(1000);
      await page.keyboard.press('Space');await wait(1000);
      assert.equal(await mode(),'auto');
      await page.keyboard.press('Space');await wait(200);
      assert.equal(await mode(),'pause');
      await page.keyboard.press('h');assert(await page.evaluate(()=>document.body.classList.contains('quiet')));
      await page.keyboard.press('h');await page.keyboard.press('Escape');
      await wait(880);
      assert.equal(await mode(),'cover');
    }
    assert.deepEqual(errors,[]);
    console.log('PASS');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
