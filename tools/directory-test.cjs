// Search, alternate names, keyboard/IME and the actual route sheet, through
// the same controls a visitor uses. LOCAL_ASSETS=1 needs no running server.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const url='http://127.0.0.1:'+(process.env.PORT||7187)+'/';
const out=path.resolve(process.env.OUT||'stills','directory');

(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
  try{
    for(const touch of [false,true]){
      const page=await browser.newPage({viewport:{width:touch?390:1400,height:touch?844:900},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'});
      await require('./offline.cjs')(page,url);
      const errors=[];
      page.on('pageerror',e=>errors.push(String(e)));
      page.on('response',r=>{if(!r.ok()&&r.status()!==304)errors.push(r.url())});
      await page.goto(url+'?test&q=low');
      await page.waitForFunction(()=>window.ready,null,{timeout:60000});
      const click=async id=>page.locator('#'+id)[touch?'tap':'click']({timeout:4800});
      const shot=n=>page.screenshot({path:path.join(out,n+'.jpg'),quality:93});
      const panel=page.locator('#stops');
      const input=page.locator('#placeQuery');
      const visible=page.locator('#places button:visible');
      const all=await page.locator('#places button').count();
      assert(all>54);
      const windows=touch?[['phone',390,844],['small',340,676],['mini',320,568],
        ...[361,366,367,375,414,444,445,460,461,540,541,552,553,590,591,634,635,680,681,751,752].map(w=>['phone'+w,w,844]),
        ['short',568,320],['wide',844,390]]:[['desk',1400,900],['compact',1024,661]];
      for(const [name,width,height] of windows){
        await page.setViewportSize({width,height});
        await page.waitForTimeout(160);
        await click('station');
        await panel.waitFor({state:'visible'});
        await shot(name);
        const checkHeader=async()=>{
          const issues=await page.evaluate(()=>{
            const el=document.querySelector('.atlasTitle'),box=el.getBoundingClientRect();
            const gaps=[];
            let right=box.left;
            for(const b of el.children){
              const r=b.getBoundingClientRect();
              if(!r.width)continue;
              if(r.height>49)gaps.push([b.id||b.innerText,'wrapped',r.height]);
              if(r.left<right-.5||r.right>box.right+.5||b.scrollWidth>b.clientWidth+1)gaps.push([b.id||b.innerText,r.left,r.right,box.right]);
              if(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.closest('button')!==b&&b.matches('button'))gaps.push(b.id+' not hittable');
              right=r.right;
            }
            return gaps;
          });
          assert.deepEqual(issues,[],name+' guide header '+JSON.stringify(issues));
        };
        await checkHeader();
        const [overflow,labels,position]=await page.evaluate(()=>{
          const p=document.querySelector('#places');
          const pad=document.querySelector('#stops').getBoundingClientRect();
          const n=[...p.querySelectorAll('button')].filter(v=>v.scrollWidth>v.clientWidth+1).map(v=>v.textContent);
          for(const b of document.querySelectorAll('.atlasFoot button')){
            const r=b.getBoundingClientRect();
            if(r.left<pad.left||r.right>pad.right||r.bottom>pad.bottom||b.scrollWidth>b.clientWidth+2)n.push(b.id);
          }
          return [p.scrollWidth-p.clientWidth,n,[pad.left,pad.top,innerWidth-pad.right,innerHeight-pad.bottom]];
        });
        assert(overflow<2&&labels.length===0,'directory width '+name+' '+labels);
        assert(position.every(f=>f>=-.5),'panel outside viewport '+position);
        await click('enlargeGuide');
        await shot(name+'-map');
        await checkHeader();
        assert.equal(await page.locator('#enlargeGuide').getAttribute('aria-label'),'地点列表');
        assert.equal(await visible.count(),0);
        const clashes=await page.evaluate(()=>{
          const texts=[...document.querySelectorAll('#sketch text')].map(t=>[t.textContent,t.getBBox()]);
          const collisions=[];
          for(const [i,[s,a]] of texts.entries()){
            if(a.x<-.2||a.x+a.width>312.2||a.y<-.2||a.y+a.height>501.2)collisions.push(s+' outside diagram');
            for(const [t,b] of texts.slice(i+1)){
              if(Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)>1&&
                Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)>1.5)collisions.push([s,t]);
            }
          }
          return collisions;
        });
        assert.deepEqual(clashes,[],name+' crowded map');
        console.log(name,all,'stops, no label conflicts');
        await page.keyboard.press('Escape');
        assert(await input.isVisible());
        await input.focus();
        await page.keyboard.type('g');
        assert(await panel.isVisible());
        await input.fill('城市');
        assert.match(await visible.first().innerText(),/城市便捷/);
        await input.fill('雅蒲泉');
        assert.match(await visible.first().innerText(),/雅浦泉/);
        for(const [query,title] of [['七站','南门漫步'],['六站','碧津漫步'],['五站','天桥望河']]){
          await input.fill(query);
          assert.equal(await page.locator('#directPlaces button:visible').count(),1);
          assert.equal(await page.locator('#directPlaces button:visible').innerText(),title);
        }
        await input.fill('GY');await page.keyboard.press('g');
        assert(await panel.isVisible());
        await input.fill('jhshgc');
        assert.match(await visible.first().innerText(),/佳惠/);
        await input.fill('佳惠');
        await shot(name+'-search');
        await input.fill('没有这个地方');
        assert(await page.locator('#emptyPlaces').isVisible());
        await click('clearPlace');
        assert.equal(await visible.count(),all);
        await input.fill('０３');
        assert.equal(await visible.count(),1);
        await page.keyboard.press('Escape');
        assert(await panel.isVisible());
        await input.fill('xspj');
        assert.match(await page.locator('#directPlaces').innerText(),/小商品街/);
        await input.fill('雪景');
        assert.match(await page.locator('#directPlaces').innerText(),/沿河雪景/);
        await input.fill('Ｈ０４');
        assert.equal(await page.locator('#directPlaces button:visible').count(),2);
        await input.fill('河街 h4 内街');
        assert.equal(await page.locator('#directPlaces').innerText(),'河街 H04 · 内街');
        await input.fill('H14');
        assert(await page.locator('#emptyPlaces').isVisible());
        const links=page.locator('#directPlaces button:visible');
        await input.fill('天桥望河');
        assert.deepEqual(await links.allTextContents(),['天桥望河']);
        await input.fill('天桥');
        assert.equal(await links.count(),5);
        assert.equal(await visible.count(),0);
        await input.fill('碧津天桥');
        assert.equal(await links.count(),5);
        assert(await page.locator('#directPlaces').evaluate(p=>p.scrollHeight<=p.clientHeight+1),name+' clipped bridge list');
        assert.deepEqual(await links.evaluateAll(items=>items.filter(item=>item.scrollWidth>item.clientWidth+1)
          .map(item=>item.textContent)),[]);
        await shot(name+'-bridge');
        await input.fill('阳光嘉苑天桥东北口');
        assert.deepEqual(await links.allTextContents(),['阳光佳苑天桥 · 东北口']);
        await input.fill('民小人行天桥');
        assert.equal(await links.count(),5);
        await click('closeGuide');
        assert(await panel.isHidden());
      }
      await click('station');
      assert.equal(await visible.count(),all);
      await input.fill('佳惠');
      await input.evaluate(el=>el.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',bubbles:true,isComposing:true})));
      assert(await panel.isVisible(),'IME composition selected a result');
      await page.keyboard.press('Enter');
      await page.waitForFunction(()=>document.querySelector('#stops').hidden&&document.querySelector('#spot').textContent==='佳惠生活广场',null,{timeout:7000});
      await page.waitForTimeout(800);
      await click('station');
      await click('enlargeGuide');
      await page.locator('#sketch [aria-label="碧津广场"]').click();
      await page.waitForFunction(()=>document.querySelector('#spot').textContent==='碧津广场',null,{timeout:7000});
      assert.deepEqual(errors,[]);
      await page.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

