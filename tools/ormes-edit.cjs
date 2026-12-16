// Composite motion graphics over the cached in-engine footage, then mux
// the authored score and sound effects. No remote files or HTTP server.
const {chromium}=require('playwright');
const {spawn,spawnSync}=require('node:child_process');
const {once}=require('node:events');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const out=path.resolve(process.env.OUT||'stills');
const dest=path.resolve(process.env.RELEASE||path.join(__dirname,'../../发布素材'));
const ff=process.env.FFMPEG||'ffmpeg',flags=process.argv.slice(2);
const uri='http://127.0.0.1:7187/';
const titles={ai:'酉阳老城-AI还原-这五级台阶',tall:'酉阳老城-沿着酉城河-竖屏',wide:'酉阳老城-沿着酉城河-横屏'};
const preview=flags.includes('--test'),remix=flags.includes('--mix');
const src=c=>path.join(out,c+'-cut.mp4');
const file=(c,ext)=>path.join(dest,titles[c]+'-1216.'+ext);
function run(args){
  const p=spawnSync(ff,['-nostdin','-hide_banner',...args],{encoding:'utf8',windowsHide:true,maxBuffer:4<<20});
  if(p.error)throw p.error;
  if(p.status)throw Error(p.stderr.slice(-1600));
  return p.stderr;
}
function mux(c){
  const outFile=file(c,'mp4'),making=c==='ai';
  const sound=path.join(out,(making?'ai':'city')+'-master.wav');
  const title=titles[c].replaceAll('-',' · ');
  run(['-y','-i',src(c),'-i',sound,'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','256k',
    '-metadata','title='+title,'-metadata','comment=酉阳老城 WebGL 本机画面。AI 辅助创作，艺术化复原。原创配乐与环境混音。',
    '-movflags','+faststart',outFile]);
  const log=run(['-xerror','-i',outFile,'-af','ebur128=peak=true','-f','null','-']);
  fs.writeFileSync(path.join(out,c+'-decode.txt'),log);
  const frames=Number([...log.matchAll(/frame=\s*(\d+)/g)].at(-1)?.[1]);
  const level=Number([...log.matchAll(/I:\s+(-?[.\d]+) LUFS/g)].at(-1)?.[1]);
  const peak=Number(log.match(/Peak:\s+(-?[.\d]+) dBFS/)?.[1]);
  const size=c==='wide'?'1920x1080':'1080x1920';
  console.log(outFile,{frames,size,level,peak,bytes:fs.statSync(outFile).size});
  assert(log.includes(size)&&log.includes('48000 Hz, stereo')&&frames===(making?1500:1920));
  assert(level>-22&&level<-9&&peak<0);
}
function web(){
  const target=path.resolve(__dirname,'../youyang-1216.mp4');
  run(['-y','-i',file('wide','mp4'),'-vf','scale=1280:720:flags=lanczos','-c:v','libx264',
    '-threads','6','-preset','medium','-crf','23','-pix_fmt','yuv420p','-c:a','copy',
    '-g','60','-movflags','+faststart',target]);
  const log=run(['-xerror','-i',target,'-f','null','-']);
  assert(log.includes('1280x720')&&log.includes('48000 Hz, stereo'));
  assert.equal(Number([...log.matchAll(/frame=\s*(\d+)/g)].at(-1)?.[1]),1920);
  console.log('PASS web 64 s',fs.statSync(target).size);
}
async function edit(c){
  const tall=c!=='wide',making=c==='ai';
  const {cuts,fps}=await import('./ormes-shots.js');
  const items=cuts(tall)[making?'process':'city'],frames=[];
  for(const item of items){
    if(making&&item.id==='feet')while(frames.length<32*fps)frames.push(null);
    for(let i=0;i<fps*item.len;i++)frames.push(item.id+'/'+i+'.jpg');
  }
  assert.equal(frames.length,(making?50:64)*fps);
  const w=tall?1080:1920,h=tall?1920:1080,dir=path.join(out,'proof',c);
  fs.mkdirSync(dir,{recursive:true});fs.mkdirSync(dest,{recursive:true});
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
  let child,done;
  try{
    const page=await browser.newPage({viewport:{width:w,height:h}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.stack));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.context().setOffline(true);
    await page.route('**/*',async route=>{
      const url=route.request().url();
      if(!url.startsWith(uri))return route.abort();
      const req=url.slice(uri.length);
      if(!req)return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><link rel="icon" href="data:,">'});
      let p;
      if(/^frames\/[a-z]+\/\d+\.jpg$/.test(req))p=path.join(out,'plates',tall?'tall':'wide',req.slice(7));
      else if(req==='spring-frame')p=path.join(out,'field','desk-day-spring-clean.jpg');
      else if(/^(vendor|tools|dayou|town)\/[a-zA-Z0-9_./-]+$/.test(req)&&!req.includes('..'))p=path.resolve(__dirname,'..',req);
      else return route.abort();
      if(!fs.existsSync(p))throw Error('No plate '+p);
      return route.fulfill({path:p,contentType:p.endsWith('.js')?'text/javascript':p.endsWith('.jpg')?'image/jpeg':undefined});
    });
    await page.goto(uri);
    await page.evaluate(async args=>{window.renderCut=await (await import('/tools/ormes-titles.js')).create(...args)},[w,h,making]);
    const frame=async(arg)=>Buffer.from(await page.evaluate(arg=>window.renderCut(arg),arg),'base64');
    const cover=await frame({plate:making?'reverse/60.jpg':'today/51.jpg',t:1,cover:true});
    fs.writeFileSync(file(c,'jpg'),cover);
    const test=making?[.8,4.2,6.9,7.5,8.4,10.4,12.35,13.78,15.47,16.31,18.7,20.71,22.63,24.37,25.69,27.62,28.93,30.02,31.47,32.58,34.85,36.95,37.83,39.3,41.77,44.4,47.99,48.88]:
      [1.63,5.52,9.26,11.8,13.72,16.87,18.78,21.03,22.62,24.97,26.85,28.61,30.85,33.33,36.82,39.29,42.18,44.93,46.94,50.67,54.72,57.43,61.84];
    if(!preview){
      child=spawn(ff,['-nostdin','-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0','-an',
        '-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,eq=saturation=1.045:contrast=1.018:gamma=1.035',
        '-c:v','libx264','-pix_fmt','yuv420p','-preset','fast','-g','60','-crf','16','-threads','6','-colorspace','bt709',
        '-color_primaries','bt709','-color_trc','bt709',src(c)],{windowsHide:true,stdio:['pipe','ignore','inherit']});
      done=once(child,'exit');child.stdin.on('error',e=>errors.push(e.message));
    }
    const start=Date.now();
    for(const i of preview?test.map(t=>Math.floor(t*fps)):frames.keys()){
      const pic=await frame({plate:frames[i],t:i/fps,preview});
      if(preview)fs.writeFileSync(path.join(dir,i+'.jpg'),pic);
      else if(!child.stdin.write(pic))await once(child.stdin,'drain');
      assert.deepEqual(errors,[]);
      if(!preview&&i%300===0)console.log(c,i,Math.round((Date.now()-start)/1e3)+'s');
    }
    if(child){child.stdin.end();assert.equal((await done)[0],0)}
    console.log('PASS',c,preview?'proof':'cut');
  }finally{await browser.close();if(child&&!child.stdin.writableEnded)child.stdin.end()}
}
(async()=>{
  if(flags.includes('--web'))return web();
  const selected=Object.keys(titles).filter(c=>flags.includes(c));
  for(const c of selected.length?selected:Object.keys(titles)){
    if(remix)mux(c);
    else await edit(c);
  }
})().catch(e=>{console.error(e);process.exitCode=1});

