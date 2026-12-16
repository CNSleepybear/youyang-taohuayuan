// Open the actual file URLs in clean desktop and touch contexts, offline.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {files,release}=require('./bijin-pages.cjs');
const dest=path.resolve(process.env.OUT||'stills','pages');
fs.mkdirSync(dest,{recursive:true});
async function check(browser,w,h){
  const touch=w<1000;
  const ctx=await browser.newContext({viewport:{width:w,height:h},isMobile:touch,hasTouch:touch,offline:true,acceptDownloads:true});
  try{
    const page=await ctx.newPage(),err=[];
    page.setDefaultTimeout(8500);
    page.on('request',r=>{if(/^https?:/.test(r.url()))err.push('request '+r.url())});
    page.on('pageerror',e=>err.push(e.message));
    page.on('console',m=>{if(m.type()==='error')err.push(m.text().slice(0,240))});
    const prepare=async id=>{
      await page.goto(pathToFileURL(path.resolve(release,files[id])).href);
      assert.deepEqual(err,[]);
    };
    async function visible(key){
      const overflow=await page.evaluate(async()=>{
        await Promise.all([...document.images].filter(img=>img.src).map(img=>img.decode()));
        return document.documentElement.scrollWidth>innerWidth;
      });
      assert(!overflow,key+' wider than viewport');
      await page.screenshot({path:path.join(dest,key+w+'.jpg'),quality:92,fullPage:key!=='result'});
    }
    const click=s=>page.locator(s)[touch?'tap':'click']();
    const checks=[['compare',16]];
    if(process.argv.includes('--cycles'))checks.push(['cycles',20]);
    if(process.argv.includes('--album'))checks.push(['album',4]);
    if(process.argv.includes('--gate'))checks.push(['gate',16],['portalcycles',16]);
    for(const [id,n] of checks){
      await prepare(id);
      await visible(id);
      assert.equal(await page.locator('#strip button').count(),n);
      assert.equal(await page.locator('#right').innerText(),({compare:(process.env.REVIEW_DATE?process.env.REVIEW_DATE.slice(0,2)+'.'+process.env.REVIEW_DATE.slice(2):'12.15')+'　调整后',cycles:'Cycles 渲染',album:'今日　推演',gate:'南门调整后',portalcycles:'Cycles 渲染'})[id]);
      for(let i=0;i<n;i++){
        await click('#next');
        await page.evaluate(async()=>Promise.all(['now','old'].map(id=>document.getElementById(id).decode())));
        assert.equal(await page.locator('#num').innerText(),String((i+1)%n+1).padStart(2,'0'));
      }
      await click('#prev');await page.keyboard.press('ArrowRight');
      assert.equal(await page.locator('#num').innerText(),'01');
      for(const n of [0,100,50]){
        await click('[data-p="'+n+'"]');
        assert.equal(await page.locator('#wipe').inputValue(),String(n));
      }
      const box=await page.locator('#wipe').boundingBox();
      const x=box.x+.77*box.width,y=box.y+.48*box.height;
      if(touch)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
      assert(Math.abs(Number(await page.locator('#wipe').inputValue())-77)<2);
      await click('#expand');
      assert(await page.locator('body.large').isVisible());
      const fit=await page.locator('#frame').boundingBox();
      assert(Math.abs(fit.width/fit.height-(id==='album'?1080/807:16/9))<.002);
      await page.keyboard.press('Escape');
      await click('#strip button:nth-child('+Math.min(n,15)+')');
      assert.equal(await page.locator('#num').innerText(),String(Math.min(n,15)).padStart(2,'0'));
      if(id!=='album')assert((await page.locator('#title').innerText()).includes(['gate','portalcycles'].includes(id)?'檐':'1983'));
      else{
        assert.equal(await page.locator('#right').innerText(),'雪后　推演');
        await click('#expand');
        const winter=await page.locator('#frame').boundingBox();
        assert(Math.abs(winter.width/winter.height-1080/796)<.002);
        await page.keyboard.press('Escape');
        await visible('season');
      }
    }
    await prepare('review');
    await visible('review');
    await click('#enlarge');assert(await page.locator('#zoom').isVisible());await click('#zoom button');
    await click('#next');
    assert.equal(await page.locator('#counter').innerText(),'01 / 06');
    for(let i=0;i<6;i++){
      assert(!/碧津|渝都|河街|东岸/.test(await page.locator('body').innerText()),'Premature reveal');
      if(i===0){await click('#unknown');continue}
      await page.locator('#guess').fill(i===1?'=2+3':'街口'+i);
      await click('.level:nth-child(2) input');
      await page.locator('#cues').fill('试填,"引号"\n<em>布局</em>');
      await page.locator('#era').fill('上世纪');
      await click('#next');
    }
    await visible('result');
    assert.equal(await page.locator('article').count(),6);
    assert.equal(await page.locator('em').count(),0);
    assert.equal(await page.locator('article textarea').count(),6);
    await page.locator('article textarea').first().fill('补记桥宽');
    for(const ext of ['csv','json']){
      const [dl]=await Promise.all([page.waitForEvent('download'),click('#'+ext)]);
      const text=fs.readFileSync(await dl.path(),'utf8');
      assert(text.includes('补记桥宽'));
      if(ext==='csv')assert(text.includes("'=2+3")&&text.includes('""引号""'));
      else{
        const list=JSON.parse(text).answers;
        assert.equal(new Set(list.map(r=>r.key)).size,6);
        assert.equal(list[0].confidence,'认不出');assert.equal(list[1].guess,'=2+3');
        assert.equal(list[2].confidence,'有点像');assert.equal(list[5].period,'上世纪');
      }
    }
    await click('#again');await click('#cancel');
    assert(await page.locator('#done').isVisible());
    await click('#again');await click('#restart');
    assert.equal(await page.locator('#counter').innerText(),'01 / 06');
    assert.equal(await page.locator('article').count(),0);
    assert.equal(await page.locator('#guess').inputValue(),'');
    assert.deepEqual(err,[]);
    console.log('PASS',w,h,checks.reduce((t,[,n])=>t+n,0),'pairs, 6 blind trials, full view, keyboard/tap, local CSV/JSON and reset');
  }finally{await ctx.close()}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{for(const [w,h] of [[1440,900],[390,844],[844,390],[320,656]])await check(browser,w,h)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
