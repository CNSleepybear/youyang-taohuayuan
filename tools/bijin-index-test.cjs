const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {release}=require('./bijin-pages.cjs');
const {title}=require('./bijin-index.cjs');
const folder=path.resolve(process.env.OUT||'stills','hub');

(async()=>{
  fs.mkdirSync(folder,{recursive:true});
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    for(const [width,height] of [[1440,900],[390,844],[844,390],[320,656],[1170,810],[568,320]]){
      const touch=width<1000,err=[];
      const page=await browser.newPage({viewport:{width,height},offline:true,hasTouch:touch,isMobile:touch});
      page.setDefaultTimeout(11000);
      page.on('console',m=>{if(m.type()==='error')err.push(m.text().slice(0,260))});
      page.on('request',r=>{if(/^https?:/.test(r.url()))err.push(r.url())});
      page.on('pageerror',e=>err.push(e.stack));
      await page.goto(pathToFileURL(path.join(release,title)).href);
      const data=await page.evaluate(async()=>{
        await Promise.all([...document.images].map(t=>t.decode()));
        const overflow=document.documentElement.scrollWidth>innerWidth;
        const stops=[...document.querySelectorAll('#route a')].map(t=>t.href);
        const cards=[...document.querySelectorAll('.case')].map(t=>decodeURIComponent(t.href));
        return {overflow,stops,cards};
      });
      assert(!data.overflow,'Overflow at '+width);
      assert.equal(data.stops.length,6);assert.equal(data.cards.length,4);
      assert(data.stops.every((url,i)=>url==='http://127.0.0.1:7197/?walk=bijin&stop='+(i+1)));
      assert.deepEqual(await page.locator('#lab [data-query]').evaluateAll(a=>a.map(q=>q.href.split('?')[1])),
        ['photo=1983','photo=winter','house=H04&side=lane']);
      assert.deepEqual(await page.locator('#nanmen [data-query]').evaluateAll(a=>a.map(q=>q.href)),
        ['walk=nanmen','walk=nanmen&quiet=1','photo=gate','photo=gate-back&weather=blue'].map(q=>'http://127.0.0.1:7197/?'+q));
      assert.deepEqual(await page.locator('#postal [data-query]').evaluateAll(a=>a.map(q=>q.href)),
        Array.from({length:7},(_,i)=>'http://127.0.0.1:7197/?walk=nanmen&stop='+(i+1)));
      assert.deepEqual(await page.locator('#westbank [data-query]').evaluateAll(a=>a.map(q=>q.href)),
        Array.from({length:5},(_,i)=>'http://127.0.0.1:7197/?walk=quay&stop='+(i+1)));
      assert.deepEqual(await page.locator('#quay .bar [data-query]').evaluateAll(a=>a.map(q=>q.href.split('?')[1])),
        ['walk=quay','walk=quay&quiet=1']);
      assert((await page.locator('#nanmen nav a').first().getAttribute('href')).includes('古城南门校对'));
      await page.screenshot({path:path.join(folder,'index'+width+'.jpg'),quality:93,fullPage:true});
      const toggle=page.locator('#overpasses summary');
      await toggle.click();
      const urls=await page.locator('#bridges a:visible').evaluateAll(a=>a.map(t=>t.href));
      assert.equal(new Set(urls).size,25);
      assert.equal(urls.filter(u=>new URL(u).searchParams.get('entry')).length,20);
      assert(urls.every(url=>new URL(url).searchParams.get('spot').endsWith('天桥')));
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await page.locator('#overpasses').screenshot({path:path.join(folder,'bridges'+width+'.jpg'),quality:93});
      await toggle.click();
      await page.locator('#port').fill('7187');
      assert.equal(await page.locator('#nanmen nav [data-query]').first().getAttribute('href'),'http://127.0.0.1:7187/?photo=gate');
      assert.equal(await page.locator('#postal [data-query]').last().getAttribute('href'),'http://127.0.0.1:7187/?walk=nanmen&stop=7');
      assert.equal(await page.locator('#westbank [data-query]').last().getAttribute('href'),'http://127.0.0.1:7187/?walk=quay&stop=5');
      assert((await page.locator('#bridges a').first().getAttribute('href')).startsWith('http://127.0.0.1:7187/'));
      assert.equal(await page.locator('.intro .go').getAttribute('href'),'http://127.0.0.1:7187/?walk=bijin');
      await page.locator('#port').fill('0');assert.equal(await page.locator('[data-query][href]').count(),0);
      await page.evaluate(()=>{document.querySelector('video').muted=true});
      const start=page.locator('.movie a');
      assert.equal(await start.count(),8);
      const act=touch?'tap':'click';
      for(const i of touch?[1,3,5,7]:[0,1,2,3,4,5,6,7]){
        const shortcut=touch&&(i===5?'#postal .watch':i===7?'#westbank .watch':null);
        await (shortcut?page.locator(shortcut):start.nth(i))[act]();
        await page.waitForFunction(()=>{
          const v=document.querySelector('video');return v.currentTime>.02&&v.videoWidth>0&&Number.isFinite(v.duration);
        });
        const state=await page.evaluate(()=>{
          const v=document.querySelector('video'),box=v.getBoundingClientRect();
          const dlg=document.querySelector('dialog');
          return {duration:v.duration,w:v.videoWidth,h:v.videoHeight,fits:box.width<=innerWidth&&box.height<=innerHeight
              &&dlg.scrollHeight<=dlg.clientHeight+1&&dlg.scrollWidth<=dlg.clientWidth+1};
        });
        assert(state.fits,'Player overflow at '+[i,width,height]);
        assert(Math.abs(state.duration-(i<2?36:i<4?147.87:i<6?146.43:139.77))<.13);
        assert.deepEqual([state.w,state.h],i===1?[1080,1920]:[3,5,7].includes(i)?[1280,720]:[1920,1080]);
        const nav=page.locator('#chapters'),buttons=nav.locator('button');
        assert.equal(await buttons.count(),i<2?0:i<4?6:i<6?7:5);
        if(i>=2){
          await page.locator('video').evaluate(v=>v.pause());
          const total=await buttons.count();
          for(const idx of [total-1,0,...Array.from({length:total-2},(_,j)=>j+1)]){
            await buttons.nth(idx)[act]();
            await page.waitForFunction(k=>{
              const v=document.querySelector('video');
              return !v.seeking&&v.readyState>=2&&v.paused&&Math.abs(v.currentTime-markers[k][1])<.04
                &&document.querySelectorAll('#chapters button')[k].hasAttribute('aria-current');
            },idx);
          }
          if(i>3)await page.screenshot({path:path.join(folder,'chapters-'+i+'-'+width+'.jpg'),quality:94});
        }
        await page.locator('#close')[act]();
        await page.waitForFunction(()=>!document.querySelector('video').getAttribute('src'));
      }
      assert.deepEqual(err,[]);
      console.log('PASS offline index, links and video playback',width,height);
      await page.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
