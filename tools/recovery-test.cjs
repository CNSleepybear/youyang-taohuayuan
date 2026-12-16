// Offline Chrome fault injection. The normal page uses progressive loading.
// The other camera scripts opt into eager loading for synchronous captures.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const url='http://127.0.0.1:'+(process.env.PORT||7187)+'/';
const mobile=process.argv.includes('--mobile'),q=mobile?'low':'high';
const out=path.resolve(process.env.OUT||'stills','recovery-'+q);

(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
  try{
    const portrait={width:390,height:844},landscape={width:1056,height:594};
    const page=await browser.newPage({viewport:mobile?portrait:landscape,hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'});
    await require('./offline.cjs')(page,url);
    const faults=[],files=[];
    page.on('pageerror',e=>faults.push(e.stack));
    page.on('console',m=>{
      if(process.env.TRACE&&m.type()!=='debug')console.log(m.type(),m.text().slice(0,420));
      if(m.type()==='error'&&!m.text().includes('net::ERR_FAILED')||/too many active|texture units|WebGL.*(error|INVALID_)/i.test(m.text()))faults.push(m.text().slice(0,500));
    });
    page.on('response',r=>{if(r.status()>=400)faults.push(r.url())});
    page.on('request',r=>files.push(new URL(r.url()).pathname));
    const open=async extra=>{
      await page.goto(url+'?test=1&stream=1&q='+q+extra);
      await page.waitForFunction(()=>window.ready||!document.getElementById('retry').hidden,null,{timeout:60000});
      assert(await page.evaluate(()=>!!window.ready),faults.join(' '));
    };
    const click=async id=>page.locator('#'+id)[mobile?'tap':'click']({timeout:10000});
    const frame=()=>page.evaluate(()=>simulate(1/60));
    const snapshot=async name=>{
      const data=await page.evaluate(async()=>{
        const p=tourState();
        await scene.town.lights.ready(p);
        scene.frame=0;scene.town.shade.centre=null;
        const image=paint(0,{...p,clock:3.31});
        const e=scene.r.getContext().getError();
        if(e)throw Error('WebGL error '+e+' at '+p.s);
        return image.split(',')[1];
      });
      const jpg=Buffer.from(data,'base64');
      fs.writeFileSync(path.join(out,name+'.jpg'),jpg);
      const pixels=await sharp(jpg).resize(256,144,{fit:'fill'}).raw().toBuffer();
      assert(pixels.some(n=>n>65)&&pixels.some(n=>n<50),'Blank frame '+name);
      return pixels;
    };
    const difference=(a,b)=>a.reduce((sum,n,i)=>sum+Math.abs(n-b[i]),0)/a.length;
    async function restore(name){
      const before=await snapshot(name+'-before');
      const view=await page.evaluate(()=>{
        const ext=scene.r.getContext().getExtension('WEBGL_lose_context');
        if(!ext)throw Error('Context loss simulation unsupported');
        window.resumeGPU=()=>ext.restoreContext();
        ext.loseContext();
        return tourState();
      });
      await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('恢复画面'));
      await frame();
      assert.deepEqual(await page.evaluate(()=>tourState()),view);
      if(mobile)await page.setViewportSize(landscape);
      await page.evaluate(()=>window.resumeGPU());
      await page.waitForFunction(()=>document.querySelector('#loader').style.opacity==='0'||!document.querySelector('#retry').hidden,null,{timeout:25000});
      assert(await page.locator('#retry').isHidden(),faults.join(' '));
      if(mobile)await page.setViewportSize(portrait);
      await page.waitForFunction(()=>Math.abs(scene.camera.aspect-innerWidth/innerHeight)<.001);
      assert.deepEqual(await page.evaluate(()=>tourState()),view);
      const after=await snapshot(name+'-after');
      const mae=difference(before,after);
      console.log('Restored',name,'mean pixel change',mae.toFixed(3));
      assert(mae<1.7,'Unexpected colour or geometry change after restore');
    }
    let drop=true;
    await page.route('**/dayou/maps/karst-n.webp',route=>drop?route.abort('failed'):route.fallback());
    const count=file=>files.filter(p=>p.endsWith('/'+file)).length;
    await open('&walk=bijin&quiet=1&weather=rain');
    assert(!await page.evaluate(()=>scene.caveReady));
    for(const file of ['bounce.bin.gz','karst-n.webp','wall.webp','stone.webp','paving.webp'])
      assert.equal(count('dayou/maps/'+file),0,'Cave request in town '+file);
    await restore('street');
    console.log('PASS: no cave textures on arrival, pose retained after device loss');
    await page.keyboard.press('h');
    await page.keyboard.press('3');await frame();
    await page.waitForFunction(()=>!document.getElementById('retry').hidden);
    assert.equal(count('karst-n.webp'),1);
    assert.equal(await page.locator('#retry').innerText(),'重试加载');
    await click('returnTown');await frame();
    assert.equal((await page.evaluate(()=>tourState())).mode,'cover');
    await page.keyboard.press('3');await frame();
    await page.waitForFunction(()=>!document.getElementById('retry').hidden);
    drop=false;
    await click('retry');
    await page.waitForFunction(()=>scene.caveReady&&document.querySelector('#loader').style.opacity==='0');
    assert.equal(count('karst-n.webp'),3);
    assert.equal(count('bounce.bin.gz'),1);
    assert.equal(count('strata-n.webp'),1);
    await frame();
    console.log('PASS: failed request, return to town, retry only the missing map');
    await page.keyboard.press('5');await frame();
    await restore('cave');
    const loaded=await snapshot('jump');
    await open('&spot='+encodeURIComponent('大酉洞天')+'&weather=rain');
    assert(await page.evaluate(()=>scene.caveReady));
    const direct=await snapshot('direct');
    const mae=difference(loaded,direct);
    console.log('Jump vs direct',mae.toFixed(3));
    assert(mae<1.7,'Deferred cave differs from direct load');
    await open('');
    await page.evaluate(async()=>{
      const seek=document.getElementById('seek'),{routes}=await import('/town/journey.js');
      seek.value=routes.town.project({x:9,s:-545});seek.dispatchEvent(new Event('input'));simulate(1/60);
    });
    await page.waitForFunction(()=>scene.caveReady);
    assert((await frame()).s< -340);
    assert.deepEqual(faults,[]);
    console.log('PASS: direct cave, jump and prefetch from the approach');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
