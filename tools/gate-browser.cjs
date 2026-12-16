// Check the gate and field compositions, their actual WebGL matrices, and the
// transition back to the viewer's own saved walking position.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),sharp=require('sharp');
const root='http://127.0.0.1:7187/';
const field=process.argv.includes('--field');
const dest=path.resolve(process.env.OUT||'stills',field?'field':'gate');

async function test(browser,mobile,entry,weather){
  const dimensions=mobile?{width:360,height:780}:{width:1440,height:900};
  const page=await browser.newPage({viewport:dimensions,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1,
    reducedMotion:'reduce',acceptDownloads:true});
  const tag=(mobile?'touch':'desk')+'-'+weather+(field?'-'+entry:'');
  const errors=[];
  try{
    page.on('pageerror',e=>errors.push(e.stack));
    page.on('console',m=>{if(m.type()==='error'||/texture units|WebGL.*error/i.test(m.text()))errors.push(m.text().slice(0,500))});
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    await require('./offline.cjs')(page,root);
    await page.goto(root+'?test&photo='+entry+'&weather='+weather+(mobile?'&q=low':'&q=high'));
    await page.waitForFunction(()=>window.ready||!document.getElementById('retry').hidden,null,{timeout:90000});
    assert(await page.evaluate(()=>!!window.ready),errors.join('\n')||'Viewer did not start');
    const press=async (key,id)=>mobile?await page.locator('#'+id).tap({timeout:3500}):await page.keyboard.press(key);
    async function frame(lens,shot){
      const current=await page.evaluate(async()=>{
        const {gateViews,inTown,lateral}=await import('/town/plan.js');
        const {fieldViews}=await import('/town/field-views.js');
        const p=tourState(),nominal=fieldViews[p.fieldLens]||gateViews[p.gateLens];
        await scene.town.lights.ready(p);
        scene.t=3.182;
        simulate(.016);
        const camera=scene.camera,canvas=scene.r.domElement;
        const rect=id=>document.getElementById(id).getBoundingClientRect();
        const ui=['reframe','then','lensChange','station','next','location'].map(id=>{
          const {x,y,width,height}=rect(id);return {id,x,y,width,height};
        }).filter(r=>r.width>0&&r.height>0);
        const clipped=ui.filter(r=>r.x<-.5||r.y<-.5||r.x+r.width>innerWidth+.5||r.y+r.height>innerHeight+.5);
        const overlap=ui.flatMap((r,i)=>ui.slice(i+1).filter(t=>Math.min(r.x+r.width,t.x+t.width)-Math.max(r.x,t.x)>1&&
          Math.min(r.y+r.height,t.y+t.height)-Math.max(r.y,t.y)>1).map(t=>[r.id,t.id]));
        if(p.gateLens&&document.getElementById('spot').textContent!=='酉州古城')throw Error('Wrong gate index');
        if(p.fieldLens&&document.getElementById('spot').textContent!==nominal.stop)throw Error('Wrong photo stop');
        if(p.fieldLens&&document.getElementById('location').lastElementChild.textContent!==nominal.name)throw Error('Wrong caption');
        return {p:tourState(),nominal,room:inTown(lateral(p),p.s),ratio:camera.aspect,
          frame:innerWidth/innerHeight,buffer:canvas.width/canvas.height,vfov:camera.fov,roll:camera.rotation.z,
          err:scene.r.getContext().getError(),clipped,overlap,ui:ui.map(t=>t.id)};
      });
      const {p,nominal,ratio,frame,buffer,vfov,roll,room,err,clipped,overlap,ui}=current;
      assert.deepEqual(errors,[]);assert.equal(err,0);
      assert.equal(field?p.fieldLens:p.gateLens,lens);assert.equal(p.mode,'free');
      if(!lens||!field)assert(room);
      assert(!p.past&&!p.riverLens);
      assert.equal(!!p.album,!!lens);
      assert.deepEqual(clipped,[],JSON.stringify(clipped));assert.deepEqual(overlap,[],JSON.stringify(overlap));
      assert(ui.includes('reframe')&&!ui.includes('then')&&ui.includes('lensChange')===(!field&&!!lens),ui.join(','));
      if(lens){
        assert(Math.abs(ratio-(nominal.aspect||4/3))<1e-6&&Math.abs(buffer-ratio)<.009);
        assert(Math.abs(Math.tan(vfov*Math.PI/360)*ratio-Math.tan(nominal.fov*Math.PI/360)*16/9)<1e-6);
        assert.equal(roll,nominal.roll||0);
        for(const key of ['x','y','s','yaw','pitch'])assert.equal(p[key],nominal[key],key);
      }else assert(Math.abs(ratio-frame)<1e-6&&roll===0);
      if(shot){
        if(field&&lens&&shot==='start'){
          const plate=await page.evaluate(()=>{
            for(let i=0;i<9;i++)scene.draw(tourState(),0);
            return scene.r.domElement.toDataURL('image/jpeg',.99).split(',')[1];
          });
          fs.writeFileSync(path.join(dest,tag+'-clean.jpg'),Buffer.from(plate,'base64'));
        }
        const file=path.join(dest,tag+'-'+shot+'.jpg');
        await page.screenshot({path:file,quality:93});
        const im=sharp(file),{width,height}=await im.metadata();
        const mid=await im.extract({left:Math.floor(width*.25),top:Math.floor(height*.415),
          width:Math.floor(width*.5),height:Math.floor(height*.17)}).png().toBuffer();
        const stats=await sharp(mid).stats();
        assert(stats.channels[1].stdev>8,'Blank view '+file);
      }
      return p;
    }
    async function size(width,height){
      await page.setViewportSize({width,height});
      await page.waitForFunction(({width,height})=>innerWidth===width&&innerHeight===height,{width,height});
      await page.evaluate(()=>new Promise(next=>requestAnimationFrame(()=>requestAnimationFrame(next))));
    }
    await page.waitForTimeout(510);
    const original=await frame(entry,'start');
    const other=entry==='gate'?'gate-back':'gate';
    if(mobile){await size(780,360);await frame(entry,'landscape')}
    else{
      await page.mouse.move(510,477);await page.mouse.down();await page.mouse.move(698,497);await page.mouse.up();
      assert(Math.abs(await page.evaluate(()=>simulate(.08).yaw)-original.yaw)>.06);
      await page.keyboard.press('r');await frame(entry);
      await page.keyboard.press('t');await frame(entry);
    }
    if(field){
      if(!mobile){
        await page.keyboard.press('v');await frame(entry);
        const [photo]=await Promise.all([page.waitForEvent('download'),page.keyboard.press('p')]);
        assert(photo.suggestedFilename().includes(original.name),photo.suggestedFilename());
        const image=await sharp(await photo.path()).metadata();
        assert(Math.abs(image.width/image.height-original.aspect)<.005);
      }else{
        await size(320,568);await frame(entry,'small');
      }
      await press('b','reframe');
      const first=await frame(undefined,'return');
      const start=await page.evaluate(async p=>(await import('/town/field-views.js')).fieldReturn(p),original);
      for(const key of ['x','s','yaw','pitch'])assert.equal(first[key],start[key]);
      if(!mobile){
        await page.keyboard.down('w');
        await page.evaluate(()=>{for(let i=0;i<23;i++)simulate(1/60)});
        await page.keyboard.up('w');
      }
      const back=await frame();
      if(!mobile)assert(Math.hypot(first.s-back.s,first.x-back.x)>.27);
      await press('b','reframe');await frame(entry,'again');
      if(mobile)await press('b','reframe');else await page.keyboard.press('Escape');
      const last=await frame();
      for(const key of ['x','s','yaw','pitch'])assert.equal(last[key],back[key],'Return '+key);
      if(!mobile){
        await press('b','reframe');await frame(entry);
        await page.keyboard.down('w');await page.evaluate(()=>simulate(.016));
        await page.keyboard.up('w');await frame();
      }
      assert.deepEqual(errors,[]);
      console.log('PASS',tag,'aspect, framing, controls, return');
      return;
    }
    await press('v','lensChange');await frame(other,'reverse');
    assert(!await page.locator('#notice').evaluate(el=>el.classList.contains('show')),'View obscured by message');
    if(mobile){await size(320,568);await frame(other,'small')}
    await press('b','reframe');const first=await frame();
    assert.equal(first.x,(await page.evaluate(async k=>(await import('/town/plan.js')).gateViews[k].x,other)));
    if(!mobile){
      await page.keyboard.down('w');
      await page.evaluate(()=>{for(let i=0;i<29;i++)simulate(1/60)});
      await page.keyboard.up('w');
    }
    const back=await frame();
    await press('b','reframe');await frame(other);
    await press('v','lensChange');await frame(entry);
    if(mobile)await press('b','reframe');else await page.keyboard.press('Escape');
    const last=await frame(undefined,'return');
    for(const k of ['x','s','yaw','pitch'])assert.equal(last[k],back[k],'Return '+k);
    if(!mobile)assert(Math.hypot(first.s-back.s,first.x-back.x)>.31);
    assert.deepEqual(errors,[]);
    console.log('PASS',tag,entry,'reverse, return, lens, controls');
  }finally{await page.close()}
}
(async()=>{
  fs.mkdirSync(dest,{recursive:true});
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
  try{
    const jobs=field?Object.keys((await import('../town/field-views.js')).fieldViews).flatMap(k=>
      [[false,k,'day'],[true,k,'blue'],[true,k,'rain']]):
      [[false,'gate','day'],[true,'gate-back','blue'],[true,'gate','rain'],[false,'gate-back','blue']];
    for(const [mobile,lens,weather] of jobs)
      await test(browser,mobile,lens,weather);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
