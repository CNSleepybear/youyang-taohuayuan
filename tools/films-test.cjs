// Browser smoke test for all film choices, including portrait deep links.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {once}=require('node:events');
const path=require('node:path'),fs=require('node:fs');
const preview=require('./serve.cjs');
(async()=>{
  const dir=path.resolve(process.env.OUT||'stills','film-page');
  fs.mkdirSync(dir,{recursive:true});
  const server=preview();
  server.listen(0,'127.0.0.1');
  let browser;
  try {
    await once(server,'listening');
    const base='http://127.0.0.1:'+server.address().port+'/';
    browser=await chromium.launch({channel:'chrome',headless:true});
    const cases={wide:[36,1280],tall:[36,720],making:[50,720],river:[64,1280]};
    for(const [width,height] of [[1440,900],[390,844],[320,690]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:width<700});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
      await page.goto(base+'films.html');
      assert.equal(await page.locator('nav a[aria-current]').getAttribute('href'),width>660?'#wide':'#tall');
      for(const [id,[duration,pixels]] of Object.entries(cases)){
        await page.locator('nav a[href="#'+id+'"]').click();
        await page.waitForFunction(({id,pixels,duration})=>{
          const v=document.querySelector('video'),a=document.querySelector('nav a[aria-current]');
          return a.hash==='#'+id&&v.readyState>=1&&v.videoWidth===pixels&&Math.abs(v.duration-duration)<.1;
        },{id,pixels,duration});
        const go=await page.locator('#go').getAttribute('href');
        assert(go.startsWith('./?'));
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        await page.evaluate(async()=>{
          const v=document.querySelector('video');
          if(v.src!==document.querySelector('#direct').href)throw Error('Incorrect movie link');
          const img=new Image();img.src=v.poster;await img.decode();
          v.muted=true;await v.play();v.currentTime=v.duration-2;
        });
        await page.waitForFunction(()=>{const v=document.querySelector('video');return !v.seeking&&v.readyState>=2&&v.currentTime>v.duration-1.96});
        await page.evaluate(()=>document.querySelector('video').pause());
        if(width!==320)await page.screenshot({path:path.join(dir,id+'-'+width+'.jpg'),fullPage:true});
      }
      assert.deepEqual(errors,[]);
      await page.close();
      console.log('PASS film navigation, posters, playback, seek and width',width);
    }
  }finally{
    if(browser)await browser.close();
    server.close();server.closeAllConnections();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
