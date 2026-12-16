// Serve the extracted runtime from its own loopback server. All requests
// must resolve from that copy, including worker imports and on-demand files.
const assert=require('node:assert/strict');
const {once}=require('node:events'),fs=require('node:fs'),path=require('node:path');
const {createHash}=require('node:crypto');
const {chromium}=require('playwright'),sharp=require('sharp');
const root=path.resolve(process.argv[2]);
const info=JSON.parse(fs.readFileSync(path.join(root,'version.json'),'utf8'));
assert.equal(info.local,true);
const out=path.resolve(process.env.OUT||'stills','unpacked');
fs.mkdirSync(out,{recursive:true});
for(const [k,v] of Object.entries(info.files)){
  assert(!k.startsWith('.')&&!k.includes('..')&&!/^(stills|node_modules|tools\/(?!serve\.cjs))/.test(k));
  const file=fs.readFileSync(path.join(root,k));
  assert.equal(file.length,v.bytes);
  assert.equal(createHash('sha256').update(file).digest('hex'),v.sha256,k);
}
(async()=>{
  const server=require(path.join(root,'tools/serve.cjs'))();
  server.listen(0,'127.0.0.1');
  let browser;
  try{
    await once(server,'listening');
    const origin='http://127.0.0.1:'+server.address().port;
    browser=await chromium.launch({channel:'chrome',headless:true});
    const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
    const err=[],seen=new Set();
    page.on('request',req=>{if(!req.url().startsWith(origin+'/')&&!/^(blob|data):/.test(req.url()))err.push(req.url())});
    page.on('response',r=>{seen.add(new URL(r.url()).pathname);if(r.status()>=400)err.push(r.url())});
    page.on('console',m=>{if(m.type()==='error'||/WebGL.*error|texture units/i.test(m.text()))err.push(m.text().slice(0,280))});
    page.on('pageerror',e=>err.push(e.stack));
    async function open(name,query){
      await page.goto(origin+'/?'+query);
      await page.waitForFunction(()=>document.getElementById('loader').hidden,null,{timeout:85000});
      await page.screenshot({path:path.join(out,name+'.jpg'),quality:94});
      assert.deepEqual(err,[]);
    }
    await open('gallery','walk=bijin&stop=4&weather=rain');
    assert.equal(await page.locator('#spot').innerText(),'桥廊');
    assert.equal(await page.locator('#state').innerText(),'已暂停');
    assert(!seen.has('/dayou/maps/bounce.bin.gz'));
    await page.keyboard.press('t');
    await page.waitForFunction(()=>document.getElementById('then').getAttribute('aria-pressed')==='true');
    await page.keyboard.press('b');
    await page.waitForFunction(()=>document.body.classList.contains('album'));
    await page.screenshot({path:path.join(out,'old.jpg'),quality:93});
    await page.keyboard.press('3');
    await page.waitForFunction(()=>document.getElementById('loader').hidden&&!document.body.classList.contains('album')&&
      +document.getElementById('seek').value> -100,null,{timeout:60000});
    assert(seen.has('/dayou/maps/bounce.bin.gz'));
    await page.screenshot({path:path.join(out,'cave.jpg'),quality:93});
    await open('street','house=H04&side=lane');
    assert((await page.locator('#location').textContent()).includes('H04'));
    await page.keyboard.press('v');
    await page.waitForFunction(()=>document.getElementById('location').textContent.includes('临水面'));
    await page.keyboard.press('h');
    await page.waitForTimeout(900);
    await page.keyboard.press('h');
    await open('nanmen','walk=nanmen&stop=6&weather=blue');
    assert.equal(await page.locator('#spot').innerText(),'广场回望');
    assert.equal(await page.locator('#state').innerText(),'已暂停');
    await page.keyboard.press('Space');
    await page.waitForFunction(()=>document.getElementById('state').textContent==='南门漫步');
    await open('south','photo=gate');
    assert(await page.locator('body.album').isVisible());
    await page.keyboard.press('v');
    await page.waitForFunction(()=>document.getElementById('location').textContent.includes('回望'));
    await open('quay','walk=quay&stop=2');
    assert.equal(await page.locator('#spot').innerText(),'天桥上望碧津桥');
    assert.equal(await page.locator('#state').innerText(),'已暂停');
    await page.keyboard.press('Space');
    await page.waitForFunction(()=>document.getElementById('state').textContent==='天桥望河');
    await open('stairs','spot=碧津广场天桥&entry=sw');
    assert.equal(await page.locator('#spot').textContent(),'碧津广场天桥');
    assert.match(await page.locator('#location').textContent(),/西南口/);
    assert.equal(await page.locator('#count').textContent(),'05');
    await page.keyboard.down('w');
    await page.waitForFunction(()=>document.querySelector('#location').innerText.trim()==='碧津广场天桥');
    await page.keyboard.up('w');
    await page.keyboard.press('Space');
    await page.waitForFunction(()=>document.getElementById('count').textContent==='63');
    for(const [key,name] of [['steps','河畔石阶'],['spring','雅浦泉']]){
      await open(key,'photo='+key);
      assert.equal(await page.locator('#spot').textContent(),name);
      assert(await page.locator('body.album').isVisible());
      await page.keyboard.press('b');
      await page.waitForFunction(()=>!document.body.classList.contains('album'));
    }
    await open('today','photo=today');
    assert(await page.locator('body.album').count());
    assert(seen.has('/town/district-worker.js'));
    await open('snow','photo=winter&q=low');
    for(const [width,height] of [[320,568],[568,320],[390,844]]){
      await page.setViewportSize({width,height});
      await page.waitForFunction(w=>innerWidth===w,width);
      await page.waitForTimeout(410);
      const frame=await page.screenshot({path:path.join(out,'rotate-'+width+'.jpg'),quality:91});
      const mid=await sharp(frame).extract({left:Math.floor(width/2)-62,top:Math.floor(height/2)-33,width:124,height:66}).png().toBuffer();
      const stats=await sharp(mid).stats();
      assert(stats.channels[1].stdev>8,'Blank rotated frame at '+width);
    }
    await page.keyboard.press('b');
    await page.waitForFunction(()=>!document.body.classList.contains('album'));
    const movie=await page.evaluate(async()=>{
      const video=document.createElement('video');
      video.muted=true;video.src=document.querySelector('#loader a.watch').href;
      document.body.appendChild(video);
      await video.play();
      return [video.videoWidth,video.videoHeight,video.duration];
    });
    assert.deepEqual(movie.slice(0,2),[1280,720]);assert(Math.abs(movie[2]-64)<.1);
    assert(seen.has('/youyang-1216.mp4'));
    assert.deepEqual(err,[]);
    console.log('PASS checked',Object.keys(info.files).length,'files, production playback, old/new, cave and river street,',
      seen.size,'unique local request paths');
  }finally{
    if(browser)await browser.close();
    server.close();server.closeAllConnections();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
