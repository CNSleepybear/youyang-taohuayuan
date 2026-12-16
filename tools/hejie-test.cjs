// The calibration test reuses one of the model's own frames as a reference.
// Its corners are clicked at known offsets so both fit and restore are tested.
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {release,files}=require('./bijin-pages.cjs');
const dest=path.resolve(process.env.OUT||'stills','field');
const web='http://127.0.0.1:'+(process.env.PORT||7187)+'/';
async function review(browser,width,height){
  const touch=width<1000,errors=[];
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
    offline:true,acceptDownloads:true});
  page.setDefaultTimeout(7800);
  page.on('pageerror',e=>errors.push(e.stack));
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,280))});
  const el=id=>page.locator('#'+id);
  const click=selector=>page.locator(selector)[touch?'tap':'click']();
  const snap=name=>page.screenshot({path:path.join(dest,name+width+'.jpg'),fullPage:true,quality:92});
  const opened=async()=>{
    await page.evaluate(()=>document.querySelector('#scene').decode());
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Viewport overflow '+width);
  };
  await page.goto(pathToFileURL(path.join(release,files.hejie)).href);
  await opened();await snap('review');
  assert.equal(await page.locator('#lots button').count(),13);
  const images=new Set();
  for(const i of Array.from({length:13},(_,k)=>k+1)){
    await click('#lots button:nth-child('+i+')');
    for(const side of ['bank','lane']){
      await click('#'+side);await opened();
      const code='H'+String(i).padStart(2,'0');
      assert.equal(await el('code').textContent(),code);
      assert.equal(await el('live').getAttribute('href'),'http://127.0.0.1:7197/?house='+code+'&side='+side);
      const size=await el('scene').evaluate(im=>[im.naturalWidth,im.naturalHeight,im.src.slice(-964)]);
      assert.deepEqual(size.slice(0,2),[1920,1080]);images.add(size[2]);
    }
  }
  assert.equal(images.size,26);
  await click('#lots button:nth-child(4)');await click('#bank');
  await el('port').fill('7187');
  assert.equal(await el('live').getAttribute('href'),'http://127.0.0.1:7187/?house=H04&side=bank');
  const ref=await el('scene').evaluate(im=>im.src.split(',')[1]);
  const file={name:'local-only.webp',mimeType:'image/webp',buffer:Buffer.from(ref,'base64')};
  async function add(){
    await el('file').setInputFiles(file);
    await page.waitForFunction(()=>!document.querySelector('#mask').hidden);
    await el('photo').evaluate(im=>im.decode());
  }
  await add();
  await click('#align');
  await el('view').scrollIntoViewIfNeeded();
  const box=await el('view').boundingBox();
  for(const [x,y] of [[.21,.33],[.21,.33],[.71,.33],[.15,.29],[.65,.29]]){
    const point=[box.x+x*box.width,box.y+y*box.height];
    if(touch)await page.touchscreen.tap(...point);else await page.mouse.click(...point);
  }
  const aligned=async()=>{
    await page.waitForFunction(()=>document.getElementById('prompt').textContent.includes('已对齐'));
    const [a,b,x,y]=await el('photoBox').evaluate(e=>{
      const m=new DOMMatrix(getComputedStyle(e).transform),w=e.offsetWidth;
      return [m.a,m.b,m.e/w,m.f/w];
    });
    assert(Math.abs(a-1)<.025&&Math.abs(b)<.01&&Math.abs(x-.06)<.012&&Math.abs(y-.0225)<.012);
  };
  await aligned();
  await el('status').selectOption('revise');
  await el('floors').fill('4 层');await el('source').fill('=2+2');
  await el('notes').fill('<i>本地校对</i>,"示例"\n窗格');
  await click('#lane');assert.equal(await el('notes').inputValue(),'');
  assert(!await el('mask').isVisible());await el('status').selectOption('unsure');
  await click('#bank');await aligned();await snap('fit');
  assert.equal(await el('count').textContent(),'已标记 2 / 26');
  const download=async selector=>{
    const [d]=await Promise.all([page.waitForEvent('download'),click('#'+selector)]);
    return fs.readFileSync(await d.path(),'utf8');
  };
  const csv=await download('csv'),json=await download('save');
  assert(csv.includes("'=2+2")&&csv.includes('""示例""'));
  assert(!json.includes('data:image')&&!json.includes('blob:')&&!json.includes(file.name));
  const data=JSON.parse(json);assert.equal(data.entries.length,26);
  assert.equal(data.entries[6].fit.points.length,4);
  await page.reload();await opened();
  const read=raw=>el('read').setInputFiles({name:'local.json',mimeType:'application/json',buffer:Buffer.from(raw)});
  await read(json);
  await page.waitForFunction(()=>document.getElementById('notice').textContent.includes('已读入'));
  await click('#lots button:nth-child(4)');await add();await aligned();
  assert.equal(await el('notes').inputValue(),data.entries[6].notes);
  assert.equal(await page.locator('article i').count(),0);
  data.entries[6].fit.matrix[1]='invalid';await read(JSON.stringify(data));
  await page.waitForFunction(()=>document.getElementById('notice').textContent.includes('没有读入'));
  await aligned();await click('#align');await click('#align');
  await click('#reset');await click('#drop');assert(!await el('mask').isVisible());
  assert.deepEqual(errors,[]);await page.close();
  console.log('PASS',width,'26 rendered views, fit, import/export, no external requests');
}
async function viewer(browser){
  const page=await browser.newPage({viewport:{width:1168,height:657},reducedMotion:'reduce'});
  await require('./offline.cjs')(page,web);
  const {houseView}=await import('../town/hejie-plan.js');
  for(const [code,side] of [['H04','lane'],['H13','bank']]){
    await page.goto(web+'?test&house='+code+'&side='+side);
    await page.waitForFunction(()=>window.ready,null,{timeout:60000});
    const pose=await page.evaluate(()=>tourState()),view=houseView(code,side);
    for(const k of ['x','y','s','yaw','pitch','fov'])assert(Math.abs(pose[k]-view[k])<1e-6,k);
    assert.equal(pose.mode,'free');
    assert.equal(pose.house,code);assert.equal(pose.side,side);
    await page.keyboard.down('w');await page.evaluate(()=>simulate(.033));await page.keyboard.up('w');
    assert(!(await page.evaluate(()=>tourState().house)));
    await page.keyboard.press('Space');assert.equal(await page.evaluate(()=>tourState().mode),'auto');
  }
  await page.close();console.log('PASS tour deep links and guide return');
}
async function catalogue(browser,touch){
  const page=await browser.newPage({viewport:touch?{width:320,height:568}:{width:1366,height:768},
    reducedMotion:'reduce',isMobile:touch,hasTouch:touch,deviceScaleFactor:touch?2:1});
  page.setDefaultTimeout(7500);
  const faults=[];
  page.on('pageerror',e=>faults.push(e.stack));
  page.on('console',m=>{if(m.type()==='error'||/WebGL.*error|texture units/i.test(m.text()))faults.push(m.text().slice(0,260))});
  await require('./offline.cjs')(page,web);
  await page.goto(web+'?test&q='+(touch?'low':'high')+'&walk=bijin&stop=2',{timeout:60000});
  await page.waitForFunction(()=>window.ready,null,{timeout:60000});
  const {houseView,rowLots}=await import('../town/hejie-plan.js');
  const click=id=>page.locator('#'+id)[touch?'tap':'click']();
  const frame=()=>page.evaluate(()=>{
    simulate(.016);
    const get=id=>document.getElementById(id).textContent;
    const state=document.getElementById('state'),bounds=state.getBoundingClientRect();
    return {...tourState(),count:get('count'),number:get('current'),spot:get('spot'),gl:scene.r.getContext().getError(),
      wraps:bounds.height>parseFloat(getComputedStyle(state).fontSize)*1.7,
      overflow:document.getElementById('speed').getBoundingClientRect().right>innerWidth};
  });
  const check=async(i,side)=>{
    const p=await frame(),view=houseView(rowLots[i].code,side);
    for(const k of ['x','y','s','yaw','pitch','fov'])assert(Math.abs(p[k]-view[k])<1e-6,k+' in '+view.name);
    assert.equal(p.mode,'free');assert.equal(p.localTime,null);
    assert.equal(p.house,view.house);assert.equal(p.side,side);
    assert.equal(+p.number,i+1);assert.equal(+p.count,rowLots.length);assert.equal(p.gl,0);
    assert(p.spot.includes(side==='lane'?'内街':'临水面'));
    assert(!p.wraps&&!p.overflow,'Bad walk controls layout');
    assert(await page.locator('#houseSide').isVisible());
  };
  await click('station');await click('houseStart');
  for(let i=0;i<rowLots.length;i++){
    await check(i,'bank');
    if(i===3)await page.screenshot({path:path.join(dest,'bank-'+(touch?'touch':'desk')+'.jpg'),quality:93});
    if(touch)await click('houseSide');else await page.keyboard.press('v');
    await check(i,'lane');
    if(i===3)await page.screenshot({path:path.join(dest,'lane-'+(touch?'touch':'desk')+'.jpg'),quality:93});
    await click('next');
    await check((i+1)%rowLots.length,'lane');
    await click('houseSide');
  }
  await check(0,'bank');
  await click('prev');await check(12,'bank');
  await click('station');
  const input=page.locator('#placeQuery');
  await input.fill('h04内街');await input.press('Enter');await check(3,'lane');
  await page.keyboard.down('ArrowLeft');await frame();await page.keyboard.up('ArrowLeft');
  await page.keyboard.press('r');await check(3,'lane');
  await page.keyboard.press('Space');
  const walk=await frame();
  assert.equal(walk.mode,'auto');assert.equal(walk.house,undefined);assert.equal(+walk.count,63);
  assert(await page.locator('#houseSide').isHidden());
  await click('station');await click('winterStart');
  const p=await frame();assert(p.frost&&p.riverLens&&p.album&&+p.count===63);
  await click('reframe');const back=await frame();assert(!back.album&&back.s===p.s);
  await click('station');await click('houseStart');await check(0,'bank');
  await click('station');await click('bijinGuide');
  const start=await frame();assert(start.localWalk&&+start.count===6);
  assert.deepEqual(faults,[]);
  await page.close();
  console.log('PASS',touch?'touch':'desktop','13 x 2 real camera controls, wrap, search, winter, two guide returns');
}
(async()=>{
  fs.mkdirSync(dest,{recursive:true});
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    if(!process.argv.includes('--viewer'))for(const [w,h] of [[1440,900],[390,844],[844,390],[320,656]])await review(browser,w,h);
    await catalogue(browser,false);await catalogue(browser,true);
    await viewer(browser);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
