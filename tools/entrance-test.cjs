// Open all five decks and twenty stair approaches through the actual guide.
// Use keyboard events or the viewer's joystick, then let the long guide take over.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright');
const mobile=process.argv.includes('--mobile'),weather=mobile?'rain':'day';
const out=path.resolve(process.env.OUT||'stills',mobile?'entrances-touch':'entrances');
const url='http://127.0.0.1:'+(process.env.PORT||7187)+'/';
(async()=>{
  const {flyovers,deckPlan}=await import('../town/overpass-plan.js');
  const {stairDoors}=await import('../town/overpass.js');
  const errors=[],runs=[];
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist']});
  try{
    const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:720},
      reducedMotion:'reduce',hasTouch:mobile,isMobile:mobile});
    const cdp=mobile&&await page.context().newCDPSession(page);
    const press=async down=>{
      if(!mobile)return page.keyboard[down?'down':'up']('w');
      const {x,y,width,height}=await page.locator('#joystick').boundingBox();
      const p={x:x+width/2,y:y+height/2,id:1};
      const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
      if(down){
        await touch('touchStart',[p]);
        await touch('touchMove',[{...p,y:p.y-48}]);
      }else await touch('touchEnd',[]);
    };
    await require('./offline.cjs')(page,url);
    page.on('pageerror',e=>errors.push(e.stack));
    page.on('console',m=>{if(m.type()==='error'||/texture units|WebGL.*(error|INVALID_)/i.test(m.text()))errors.push(m.text().slice(0,420))});
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    const query=new URLSearchParams({test:1,q:mobile?'low':'high',weather,spot:'碧津广场天桥',entry:'sw'});
    await page.goto(url+'?'+query);
    await page.waitForFunction(()=>window.ready,null,{timeout:90000});
    const click=locator=>locator[mobile?'tap':'click']({timeout:6000});
    const shot=file=>page.screenshot({path:path.join(out,file+'.jpg'),quality:94});
    const render=()=>page.evaluate(async()=>{
      const p=tourState();
      await scene.town.lights.ready({...p,weather:scene.options.weather});
      simulate(.016);
      return {p,label:document.querySelector('#location').innerText};
    });
    const start=await render();
    assert.equal(start.p.mode,'free');
    assert.match(start.label,/碧津广场天桥.*西南口/);
    await shot('bijin');
    for(const [step,id] of [['prev',1],['prev',0],['prev',4],['next',0],['next',1],['next',2]]){
      await click(page.locator('#'+step));
      const {label}=await render();
      assert.equal(label,deckPlan(flyovers[id]).name+' · 西南口');
      assert.equal(await page.locator('#current').textContent(),'0'+(id+1));
    }
    for(const f of flyovers){
      const {name,id}=deckPlan(f);
      for(const entry of ['',...Object.keys(stairDoors)]){
        const key=(id+1)+(entry||'top');
        await click(page.locator('#station'));
        const input=page.locator('#placeQuery');
        await input.fill(name);
        const suffix=stairDoors[entry]||'桥面';
        const item=page.locator('#directPlaces button:visible').filter({hasText:suffix});
        if(mobile||entry)await click(item);
        else await page.keyboard.press('Enter');
        const {p,label}=await render();
        assert.equal(p.mode,'free',key);
        assert.equal(label,name+(entry?' · '+suffix:''),key+' location');
        assert.equal(p.deck,entry?undefined:f);
        assert.equal(await page.locator('#spot').textContent(),name);
        assert.equal(await page.locator('#current').textContent(),'0'+(id+1));
        assert.equal(await page.locator('#count').textContent(),'05');
        await shot(key);
        if(!entry){
          const photo=await page.evaluate(()=>{
            simulate(.016);
            return document.getElementById('world').toDataURL('image/jpeg',.96).split(',')[1];
          });
          fs.writeFileSync(path.join(out,key+'-view.jpg'),Buffer.from(photo,'base64'));
        }
        if(entry){
          await press(true);
          const top=await page.evaluate(async f=>{
            const {passable}=await import('/town/rejoin.js');
            const {lateral}=await import('/town/plan.js');
            for(let j=0;j<182;j++){
              const q=simulate(1/18);
              if(!passable(q))throw Error('Stair collision '+q.s);
              if(Math.abs(q.s-f)<.18)return {deck:q.deck,y:q.y,a:lateral(q),steps:j+1};
            }
            throw Error('Did not reach deck at '+f+' '+JSON.stringify(tourState()));
          },f);
          await press(false);
          assert(top.deck===f&&Math.abs(top.y-8.42)<.02,key+' landing');
        }
        await click(page.locator('#toggle'));
        const run=await page.evaluate(async f=>{
          const {passable}=await import('/town/rejoin.js');
          let departed=false,frames=0,wait=0,peak=0;
          const state=tourState();
          if(state.mode!=='auto')throw Error('Not following guide '+f);
          let q=state;
          while(frames<1000){
            const prev=q;q=simulate(1/15);frames++;
            const step=Math.hypot(q.x-prev.x,q.s-prev.s);
            if(step<1e-7)wait++;
            peak=Math.max(peak,step);
            if(!passable(q)||q.deck&&departed||step>.3)throw Error('Bad descent '+JSON.stringify(q));
            if(!q.deck){
              departed=true;
              if(!scene.town.life.clear(q.x,q.s))throw Error('Traffic contact '+q.s);
              if(q.s-f>23&&q.y<2.63)break;
            }
          }
          return {frames,wait,peak,s:q.s,routeId:state.routeId,gl:scene.r.getContext().getError(),departed};
        },f);
        assert(run.departed&&run.frames<1000&&run.gl===0,key+' descent '+JSON.stringify(run));
        assert.equal(await page.locator('#count').textContent(),'63');
        runs.push({key,label,...run});
        console.log(key,label,run.frames,run.wait,run.routeId);
        assert.deepEqual(errors,[]);
      }
    }
    fs.writeFileSync(path.join(out,'reports.json'),JSON.stringify({runs,weather,mobile,errors},null,2));
    console.log('PASS all five decks and 20 stair entrances, continuous ascent and return');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
