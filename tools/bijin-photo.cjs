// Verify the real viewer, including its saved photo, before exporting the
// two eras. No original photographs are used or needed for this capture.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),sharp=require('sharp');
const {embed,save}=require('./bijin-pages.cjs');
const root='http://127.0.0.1:'+(process.env.PORT||7187)+'/';
const dest=path.resolve(process.env.OUT||'stills','prints');
const album=process.argv.includes('--album');
const ratio=1080/807;
const label=[
  ['碧津桥 · 旧照机位','从河街东岸向北看，白房的三扇斜窗、两座山墙与双头灯是旧照里的线索。楼层、山肩与高水位按画面估算。'],
  ['河街 · 西岸屋群','转向西岸，比较临水的白房、院墙、树木与今天的步道。照片没拍到的背面、窗格和街巷由场景补足。'],
  ['碧津桥 · 从西向东','看撑伞过桥的行人和后来建起的桥楼。这是从模型补拍的方向，旧桥宽度、铺装和人群均为推演。']
];
async function capture(page){
  const photos=await page.evaluate(async()=>{
    const {printView}=await import('/town/plan.js');
    const {memory}= (await import('/tools/street-views.js')).default;
    const poses=[printView,memory.across,memory.bridge],photos=[];
    for(const [i,p] of poses.entries()){
      const item={...p,album:true,clock:2.76,weather:i===2?'rain':'day'};
      for(const past of [true,false]){
        const aim={...item,past};
        await scene.town.lights.ready(aim);
        scene.frame=0;scene.town.shade.centre=null;
        const jpeg=paint(0,aim);
        if(scene.r.getContext().getError()!==0)throw Error('Invalid print '+i);
        photos.push(jpeg.split(',')[1]);
      }
    }
    return photos;
  });
  const pairs=[];
  for(const [i,[name,caption]] of label.entries()){
    const [left,right]=photos.slice(2*i,2*i+2).map((s,k)=>{
      const file=path.join(dest,'view'+(i+1)+(k?'-today':'-1983')+'.jpg');
      fs.writeFileSync(file,Buffer.from(s,'base64'));
      return file;
    });
    for(const f of [left,right]){
      const info=await sharp(f).metadata();
      assert.deepEqual([info.width,info.height],[2160,1614]);
      const {channels:[{stdev}]}=await sharp(f).stats();
      assert(stdev>20,'Blank photo');
    }
    const [old,now,thumb]=await Promise.all([embed(left,2160),embed(right,2160),embed(right,258,80)]);
    pairs.push({name,caption,old,now,thumb});
  }
  const season=await page.evaluate(async()=>{
    const {riverView,riverAspect}=await import('/town/plan.js');
    scene.resize(riverAspect);
    const p={...riverView,clock:2.76};
    await scene.town.lights.ready(p);
    return [false,true].map(frost=>{
      scene.frame=0;scene.town.shade.centre=null;
      const jpeg=paint(0,{...p,frost});
      if(scene.r.getContext().getError()!==0)throw Error('Invalid winter frame');
      return jpeg.split(',')[1];
    });
  });
  const [summer,winter]=await Promise.all(season.map(async(s,i)=>{
    const file=path.join(dest,'view4-'+(i?'winter':'summer')+'.jpg');
    fs.writeFileSync(file,Buffer.from(s,'base64'));
    const info=await sharp(file).metadata();
    assert.deepEqual([info.width,info.height],[2160,1592]);
    return file;
  }));
  const [old,now,thumb]=await Promise.all([embed(summer,2160),embed(winter,2160),embed(winter,258,80)]);
  pairs.push({name:'沿河远望 · 雪后',caption:'桥楼偏左，右岸的石栏与低横管向近处延伸。取景参考雪景照片，河弯、积雪和远处房屋仍有推演。',
    old,now,thumb,season:true});
  save('album',pairs,{
    region:'碧津今昔',kind:'同机位　·　桥与河街的今昔和季节',
    left:'1983　推演',right:'今日　推演',before:'1983',after:'今日',
    footer:'两侧均为三维复原。前三组比较今昔，最后一组对照绿叶和雪后。'
  });
}

async function verify(browser,mobile,year){
  const seasonal=['winter','summer'].includes(year);
  const viewport=mobile?seasonal?{width:320,height:568}:{width:390,height:844}:{width:1440,height:900};
  const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1,
    reducedMotion:'reduce',acceptDownloads:true});
  const failures=[];
  page.on('pageerror',e=>failures.push(e.stack));
  page.on('console',m=>{if(m.type()==='error'||/texture units|WebGL.*error/i.test(m.text()))failures.push(m.text().slice(0,400))});
  page.on('response',r=>{if(r.status()>=400)failures.push(r.url())});
  await require('./offline.cjs')(page,root);
  const id=(mobile?'touch':'desk')+(seasonal?'-'+year:'');
  const act=async key=>{
    if(!mobile)await page.mouse.move(21,20+key.length);
    await page.locator('#'+key)[mobile?'tap':'click']({timeout:9500});
  };
  const frame=async()=>{
    const state=await page.evaluate(async()=>{
      const {inTown,lateral}=await import('/town/plan.js');
      simulate(.016);
      const p=tourState(),c=scene.camera,im=scene.r.domElement;
      return {...p,width:im.width,height:im.height,room:inTown(lateral(p),p.s,p.past),
        aspect:c.aspect,vfov:c.fov,err:scene.r.getContext().getError(),
        clipped:['then','reframe','lensChange','station','next'].filter(id=>{
          const r=document.getElementById(id).getBoundingClientRect();
          return r.left<0||r.top<0||r.right>innerWidth+.5||r.bottom>innerHeight+.5;
        })};
    });
    assert.deepEqual(state.clipped,[]);assert.equal(state.err,0);
    if(state.album){
      assert.equal(state.mode,'free');
      const r=state.riverLens?1080/796:ratio;
      assert(Math.abs(state.aspect-r)<1e-6);
      assert(Math.abs(state.width/state.height-r)<.004);
      assert(Math.abs(Math.tan(state.vfov*Math.PI/360)*state.aspect-
        Math.tan(state.fov*Math.PI/360)*16/9)<1e-6);
    }else{
      const {width,height}=page.viewportSize();
      assert(Math.abs(state.aspect-width/height)<1e-6&&state.room,'Did not restore walkable aspect and position');
    }
    return state;
  };
  const shot=async key=>{
    const file=path.join(dest,id+'-'+key+'.jpg');
    await page.screenshot({path:file,quality:93});
    const {width,height}=await sharp(file).metadata();
    const mid=await sharp(file).extract({left:Math.floor(width*.29),top:Math.floor(height*.41),
      width:Math.floor(width*.42),height:Math.floor(height*.19)}).raw().toBuffer({resolveWithObject:true});
    const stats=await sharp(mid.data,{raw:mid.info}).stats();
    assert(stats.channels[1].stdev>8,'Empty centre in '+file);
  };
  const rotate=async size=>{
    await page.setViewportSize(size);
    // Tests manually advance WebGL. Let the queued resize event clear
    // the old drawing buffer before simulating the first rotated frame.
    await page.waitForFunction(({width,height})=>innerWidth===width&&innerHeight===height,size);
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    await frame();
  };
  await page.goto(root+'?test&photo='+year+(mobile?'&q=low':'&q=high'));
  await page.waitForFunction(()=>window.ready,null,{timeout:75000});
  await page.waitForTimeout(1020);
  const a=await frame();
  if(seasonal){
    assert(a.album&&a.riverLens&&a.frost===(year==='winter'));
    await shot('entry');
    assert(await page.locator('#then').isVisible());
    if(mobile){
      await rotate({width:568,height:320});await shot('landscape');
    }else{
      await page.mouse.move(490,310);await page.mouse.down();await page.mouse.move(624,332);await page.mouse.up();
      assert(Math.abs((await frame()).yaw-a.yaw)>.04);
      await page.keyboard.press('r');
      const reset=await frame();
      assert.equal(reset.yaw,a.yaw);assert.equal(reset.pitch,a.pitch);
    }
    for(const k of [0,1]){
      const state=await frame();
      assert.equal(state.frost,k?!a.frost:a.frost);
      for(const key of ['x','y','s','yaw','pitch','fov'])assert.equal(state[key],a[key]);
      if(!mobile){
        const [dl]=await Promise.all([page.waitForEvent('download'),page.keyboard.press('p')]);
        assert(dl.suggestedFilename().includes(state.frost?'碧津桥-沿河雪景':'碧津桥-绿叶时节'));
        const {width,height}=await sharp(await dl.path()).metadata();
        assert.deepEqual([width,height],[state.width,state.height]);
      }
      if(!k){
        if(mobile)await act('then');else await page.keyboard.press('t');
        assert(await page.locator('#then').isVisible());
      }
    }
    if(mobile)await act('reframe');else await page.keyboard.press('b');
    const back=await frame();
    const shore=await page.evaluate(async()=>(await import('/town/plan.js')).riverReturn);
    assert(!back.album&&!back.past&&!back.frost&&!back.riverLens&&back.room);
    assert.equal(back.s,shore.s);assert.equal(back.x,shore.x);
    await page.keyboard.press('Space');
    const resumed=await frame();
    assert.equal(resumed.mode,'auto');
    assert(Math.hypot(back.s-resumed.s,back.x-resumed.x)<.1);
    assert.deepEqual(failures,[]);
    console.log('PASS',id,'season direct entry, toggle, walkable shore and continuous resume');
    await page.close();
    return;
  }
  assert(a.album&&a.past===(year==='1983'));
  await shot('entry');
  await act('then');const b=await frame();
  for(const k of ['x','y','s','yaw','pitch','fov'])assert.equal(b[k],a[k]);
  assert.equal(b.past,!a.past);await shot('other');
  if(!mobile){
    const [dl]=await Promise.all([page.waitForEvent('download'),page.keyboard.press('p')]);
    assert(dl.suggestedFilename().includes('碧津桥-旧照机位'));
    const info=await sharp(await dl.path()).metadata();
    assert.deepEqual([info.width,info.height],[b.width,b.height]);
    await page.mouse.move(500,320);await page.mouse.down();await page.mouse.move(633,334);await page.mouse.up();
    const turn=await frame();assert(Math.abs(turn.yaw-a.yaw)>.04);
    await page.keyboard.press('r');assert.equal((await frame()).yaw,a.yaw);
  }else{
    await rotate({width:844,height:390});await shot('landscape');
    await rotate(viewport);await shot('portrait');
  }
  await act('reframe');const c=await frame();
  assert(!c.album&&c.past===b.past&&c.y<3);
  if(!c.past){await act('then');await frame()}
  await act('reframe');assert((await frame()).album);
  await page.keyboard.down('w');await frame();await page.keyboard.up('w');
  const d=await frame();assert(!d.album&&d.past);
  await page.keyboard.press('b');assert((await frame()).album);
  await page.keyboard.press('Escape');assert(!(await frame()).album);
  await act('reframe');await frame();await act('next');assert(!(await frame()).album);
  await act('station');await act('memory');const bank=await frame();
  assert(bank.past&&!bank.album);
  await act('reframe');await frame();
  await act('then');await frame();await act('reframe');
  const e=await frame();
  assert(e.room&&!e.album&&!e.past&&e.x===bank.x&&e.s===bank.s);
  await page.keyboard.press('b');await frame();await act('lensChange');
  const snow=await frame();assert(snow.album&&snow.riverLens&&snow.frost);
  await shot('snow');
  await act('then');const green=await frame();
  assert(!green.frost&&green.riverLens);
  for(const k of ['x','y','s','yaw','pitch','fov'])assert.equal(green[k],snow[k]);
  await page.keyboard.press('v');const archive=await frame();assert(archive.album&&archive.past);
  await act('reframe');await frame();
  if(!mobile&&album){
    // Ultra renders at 1.38 times the CSS width. The fixed print frame
    // determines the vertical extent and discards the extra fraction.
    await page.setViewportSize({width:1565,height:1170});
    await page.waitForFunction(()=>innerWidth===1565);
    await page.evaluate(()=>{
      const sel=document.querySelector('#quality');sel.value='ultra';sel.dispatchEvent(new Event('input'));
    });
    await page.keyboard.press('b');await frame();await capture(page);
  }
  assert.deepEqual(failures,[]);
  console.log('PASS',id,'same transform, aspect, era, exit, turn, movement, map and walkable resume');
  await page.close();
}
(async()=>{
  fs.mkdirSync(dest,{recursive:true});
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    await verify(browser,false,'winter');await verify(browser,true,'summer');
    await verify(browser,false,'1983');await verify(browser,true,'today');
  }
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
