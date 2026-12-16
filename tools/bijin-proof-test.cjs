const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
const {pageFile,dest}=require('./bijin-proof.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
  const {studies,rms}=await import('./bijin-projection.mjs');
  const {bankTraces}=await import('./bank-projection.mjs');
  const lines=bankTraces();
  const views=studies();
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    for(const [width,height] of [[1440,900],[390,844],[320,568],[844,390]]){
      const mobile=width<1000,faults=[];
      const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,
        offline:true,acceptDownloads:true});
      page.setDefaultTimeout(7800);
      page.on('pageerror',e=>faults.push(e.message));
      page.on('console',m=>{if(m.type()==='error')faults.push(m.text().slice(0,200))});
      page.on('request',req=>{if(!/^(file|blob):/.test(req.url()))faults.push(req.url())});
      await page.goto(pathToFileURL(pageFile).href);
      const click=selector=>page.locator(selector)[mobile?'tap':'click']();
      const screen=tag=>page.screenshot({path:path.join(dest,tag+'-'+width+'.jpg'),quality:92,fullPage:true});
      for(const [i,row] of views.entries()){
        await click('#tabs button:nth-child('+(i+1)+')');
        const info=await page.evaluate(async()=>{
          const el=id=>document.getElementById(id);
          await Promise.all([...document.images].map(t=>t.decode()));
          const w=el('stage').getBoundingClientRect();
          const nodes=[...document.querySelectorAll('#plot g')];
          return [el('missing').hidden,document.documentElement.scrollWidth<=innerWidth+1,nodes.length,
            w.width/w.height,parseFloat(el('rms').textContent),el('photo').naturalWidth,el('model').naturalWidth];
        });
        assert(info[0]&&info[1],JSON.stringify([width,row.key,info,faults]));
        assert.equal(info[2],row.anchors.length);
        assert(Math.abs(info[3]-row.width/row.height)<.001);
        assert.equal(info[4],+rms(row.anchors).toFixed(2));
        assert.deepEqual(info.slice(-2),[row.width,2160]);
        await click('#anchors button:last-child');
        assert((await page.locator('#focus').innerText()).includes(row.anchors.at(-1)[0]));
        await click('#next');
        assert((await page.locator('#focus').innerText()).includes(row.anchors[0][0]));
        await page.evaluate(()=>window.scrollTo(0,0));
        if(!mobile||i===1)await screen(row.key);
        for(const mode of ['ref','draw','mix','split']){
          await click('[data-mode="'+mode+'"]');
          assert.equal(await page.locator('#divider').isVisible(),mode==='split');
        }
        await click('#marks');
        assert(await page.locator('#plot').isHidden());
        const rect=await page.locator('#stage').boundingBox();
        if(mobile)await page.locator('#stage').tap({position:{x:rect.width*.69,y:rect.height*.46}});
        else{
          await page.mouse.move(rect.x+rect.width*.27,rect.y+rect.height*.5);await page.mouse.down();
          await page.mouse.move(rect.x+rect.width*.69,rect.y+rect.height*.55);await page.mouse.up();
        }
        assert(Math.abs(+await page.locator('#ratio').inputValue()-69)<2);
        await click('#marks');
        await page.locator('#memo').fill('校对 '+row.key);
        assert.equal(await page.locator('#lines').isVisible(),row.key==='winter');
        if(row.key==='winter'){
          for(const [j,trace] of lines.entries()){
            await click('#lines button:nth-child('+(j+2)+')');
            assert.equal(await page.locator('#anchors button').count(),trace.points.length);
            assert.equal(await page.locator('#title').innerText(),trace.name);
            assert.equal(+(await page.locator('#rms').innerText()),+trace.rms.toFixed(2));
            assert.equal(await page.locator('#plot .curve').count(),2);
            assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
            if(j===0){
              await screen('pipe');
              for(const mode of ['ref','draw','split']){
                await click('[data-mode="'+mode+'"]');
                assert.equal(await page.locator('#plot .curve').count(),mode==='split'?2:1);
              }
            }
            await click('#anchors button:last-child');
            await page.locator('#memo').fill('复核 '+trace.name);
          }
          await click('#lines button:first-child');
          assert.equal(await page.locator('#memo').inputValue(),'校对 winter');
          assert.equal(await page.locator('#plot .curve').count(),0);
        }
      }
      await page.keyboard.press('Tab');await page.locator('#prev').focus();
      await page.keyboard.press('1');await page.keyboard.press('ArrowRight');
      assert((await page.locator('#focus').innerText()).includes(views[0].anchors[1][0]));
      await click('#prev');assert.equal(await page.locator('#memo').inputValue(),'校对 plaza');
      const [dl]=await Promise.all([page.waitForEvent('download'),click('#download')]);
      const json=fs.readFileSync(await dl.path(),'utf8'),saved=JSON.parse(json);
      assert(!json.includes('data:')&&!json.includes('/refs/'));
      assert.equal(saved.frames.length,views.length);
      const savedLines=saved.frames.find(r=>r.key==='winter').traces;
      assert.equal(savedLines.flatMap(t=>t.points).length,40);
      for(const t of savedLines)assert.equal(t.points.at(-1).note,'复核 '+t.name);
      for(const [i,item] of saved.frames.entries()){
        assert.equal(item.points.length,views[i].anchors.length);
        assert.equal(item.points[0].note,'校对 '+views[i].key);
      }
      assert.deepEqual(faults,[]);
      await page.close();console.log('PASS',width,height,views.length,'views and',views.reduce((n,x)=>n+x.anchors.length,0),'correspondences, wipe, markers, notes and JSON');
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
