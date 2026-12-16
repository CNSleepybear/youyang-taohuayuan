// Local 30 fps capture. The long take advances the real guide by one
// frame per sample, including traffic waits, with no cuts or time skips.
// Short films have a separate set of camera paths in bijin-cuts.js.
const {chromium}=require('playwright');
const {spawn,spawnSync}=require('node:child_process');
const {once}=require('node:events');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const arg=k=>process.argv.includes('--'+k);
const vertical=arg('vertical'),walk=!arg('short')&&!vertical,preview=arg('frames');
const gate=arg('gate'),quay=arg('quay'),route=gate?'nanmen':quay?'quay':'bijin';
assert(!(gate&&quay)&&(!(gate||quay)||walk),'Choose one continuous walk or a short film');
const name=gate||quay?route:walk?'walk':vertical?'vertical':'wide';
const out=path.resolve(process.env.OUT||'stills','film',name);
const release=path.resolve(process.env.RELEASE||path.join(__dirname,'../../发布素材'));
const filename='酉阳老城-'+(gate?'南门七站连续漫游':quay?'天桥望河五站连续漫游':'碧津'+(walk?'六站连续漫游':vertical?'竖屏短片':'横屏短片'))+'-1215.mp4';
const join=file=>path.join(out,file);
const fps=30,size=preview?1280:1920,width=vertical?size*9/16:size,height=vertical?size:size*9/16;
const ff=process.env.FFMPEG||'ffmpeg',rate=48000;
const url='http://127.0.0.1:7187/';
const source=join('silent.mp4'),audio=join('street.f32'),trace=join('journey.json');
process.env.LOCAL_ASSETS='1';

function command(args){
  const r=spawnSync(ff,['-hide_banner','-nostdin',...args],{windowsHide:true,encoding:'utf8',maxBuffer:8*1024*1024});
  if(r.error)throw r.error;
  if(r.status!==0)throw Error(r.stderr.slice(-2500));
  return r.stderr;
}
function encode(){
  const pipe=spawn(ff,['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),
    '-vcodec','mjpeg','-i','pipe:0','-an','-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709',
    '-c:v','libx264','-preset','fast','-pix_fmt','yuv420p','-crf','16','-threads','6','-g','60',
    '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',source],
    {stdio:['pipe','ignore','inherit'],windowsHide:true});
  const done=once(pipe,'exit');
  let failure;
  pipe.stdin.on('error',e=>{failure=e});
  return {
    async add(buf){
      if(failure)throw failure;
      if(!pipe.stdin.write(buf))await once(pipe.stdin,'drain');
    },
    async finish(){
      pipe.stdin.end();
      const [status]=await done;
      if(failure||status!==0)throw failure||Error('Encoder failed '+status);
    }
  };
}

// The sound scene is sampled from the camera AND actual nearest vehicle
// on the frame being encoded. Ambience uses HRTF, occlusion and room sends.
async function soundtrack(page,{samples,frames}){
  const length=await page.evaluate(async ({samples,frames,fps,rate,walk})=>{
    const {Ambience}=await import('./dayou/sound.js');
    const seconds=frames/fps,ctx=new OfflineAudioContext(2,Math.round(seconds*rate),rate);
    const env=new Ambience();
    await env.build(ctx);
    const master=env.master.gain;
    master.setValueAtTime(0,0);master.linearRampToValueAtTime(.7,.65);
    master.setValueAtTime(.7,seconds-1.3);master.linearRampToValueAtTime(0,seconds-.02);
    let seed=59143;
    const random=Math.random;
    try{
      Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
      for(const [i,item] of samples.entries()){
        const {p,frame,vehicle,clock}=item,t=frame/fps;
        env.region(p,t,vehicle,p.weather||'day',clock);
        if(!walk||!i)continue;
        const prev=samples[i-1];
        const delta=(frame-prev.frame)/fps,d=Math.hypot(p.x-prev.p.x,p.s-prev.p.s),speed=d/delta;
        if(speed<.08){env.travelled=0;continue}
        env.travelled+=d;
        const stride=.59+.112*speed;
        if(env.travelled>=stride){env.travelled%=stride;env.step(p.s,speed,t)}
      }
    }finally{Math.random=random}
    const mix=await ctx.startRendering();
    window.channels=[mix.getChannelData(0),mix.getChannelData(1)];
    return mix.length;
  },{samples,frames,fps,rate,walk});
  assert.equal(length,Math.round(frames*rate/fps));
  const fd=fs.openSync(audio,'w');
  let peak=0,energy=0,side=0;
  try{
    for(let start=0;start<length;start+=131072){
      const s=await page.evaluate(first=>{
        const [l,r]=channels,v=new Float32Array(Math.min(l.length-first,131072)*2);
        for(let i=0;i<v.length/2;i++){v[2*i]=l[first+i];v[2*i+1]=r[first+i]}
        const u=new Uint8Array(v.buffer);
        let binary='';
        for(let j=0;j<u.length;j+=16384)binary+=String.fromCharCode(...u.subarray(j,j+16384));
        return btoa(binary);
      },start);
      const data=Buffer.from(s,'base64');
      const v=new Float32Array(data.buffer,data.byteOffset,data.length/4);
      for(let i=0;i<v.length;i+=2){
        peak=Math.max(peak,Math.abs(v[i]),Math.abs(v[i+1]));
        energy+=v[i]**2+v[i+1]**2;side+=(v[i]-v[i+1])**2;
      }
      fs.writeSync(fd,data);
    }
  }finally{fs.closeSync(fd)}
  const rms=Math.sqrt(energy/(length*2)),stereo=Math.sqrt(side/length);
  assert(Number.isFinite(peak)&&rms>.001&&stereo>.00025,'Silent or invalid mix');
  const gain=Math.min(.83/peak,.085/rms);
  console.log('Stereo',length/rate,'seconds',{peak,rms,stereo,gain});
  return {peak,rms,stereo,gain};
}

async function record(page){
  const clips=walk?[]:(await import('./bijin-cuts.js')).shots(vertical);
  const journey=(await import('../town/'+route+'-walk.js'))[route+'Walk'];
  const running=walk?[{duration:journey.duration,label:journey.name}]:clips;
  let frames=0,contacts=0,wait=0,prev=null,peak=0,finished=false,timeline=0;
  const samples=[],cuts=[],chapters=[],begun=Date.now();
  const encoder=preview?null:encode();
  try{
    for(const [index,{duration,label,aim}] of running.entries()){
      const n=Math.round(duration*fps),start=frames;
      const stills=preview?[0,Math.floor(n/2),n-1]:null;
      cuts.push({frame:frames,label});
      for(let j=0;j<(stills?.length??(walk?n+fps*30:n));j++){
        const i=stills?.[j]??j;
        const target=walk?preview?journey.view(i/fps):null:aim(i/(n-1));
        const skipped=preview&&!walk&&j?Array.from({length:i-stills[j-1]-1},(_,k)=>aim((stills[j-1]+k+1)/(n-1))):[];
        const step=await page.evaluate(async ({aim,warm,preview,clock,fps,skipped})=>{
          const gl=scene.r.getContext();
          if(skipped.length){
            const life=scene.town.life,range=life.range;
            life.range=-100;
            for(const [i,p] of skipped.entries())if(!p.past)life.traffic(p,1/fps,clock-(skipped.length-i-1)/fps);
            life.range=range;
          }
          if(warm){
            const p=aim||tourState();
            await scene.town.lights.ready(p);
            scene.first=true;scene.town.shade.centre=null;scene.frame=0;
            if(preview)scene.t=clock;
            for(let i=0;i<8;i++)scene.draw(p,0);
          }
          if(aim)scene.draw(aim,1/fps);
          else simulate(1/fps);
          const p=aim||tourState(),life=scene.town.life;
          if(gl.getError()||gl.isContextLost())throw Error('WebGL frame failed');
          if(!p||![p.x,p.s,p.y,p.yaw,p.pitch].every(Number.isFinite))throw Error('Invalid camera');
          const img=document.getElementById('world').toDataURL('image/jpeg',.965).split(',')[1];
          return {p,vehicle:scene.town.nearestCar,clock:scene.t,hit:!p.deck&&!life.clear(p.x,p.s),img};
        },{aim:target,warm:!j||preview,preview,clock:.016+(timeline+i)/fps,fps,skipped});
        const {p,vehicle,clock,hit,img}=step;
        if(walk&&!preview){
          if(prev){
            peak=Math.max(peak,Math.hypot(p.x-prev.x,p.s-prev.s)*fps);
            if(prev.localTime===p.localTime)wait+=1/fps;
          }
          if(hit)contacts++;
          // Record arrival after any traffic wait or turn. Guide time and
          // video time need not agree when a vehicle has right of way.
          const stop=journey.stops[chapters.length];
          if(stop&&p.localTime!==null&&p.localTime>=stop.time){
            chapters.push({name:stop.name,frame:frames});
          }
          if(p.stage!==prev?.stage&&p.stage!==undefined)console.log('Stage',p.stage,frames,'frames');
          finished=p.localTime===null&&p.mode==='free';
          prev=p;
        }
        if(frames%3===0||!j)samples.push({frame:frames,p,vehicle,clock});
        const data=Buffer.from(img,'base64');
        if(preview||!j||i===Math.floor(n/2)||i===n-1||walk&&frames%150===0||finished){
          fs.writeFileSync(join((preview?'preview-':'frame-')+(preview?index+'-'+j:frames)+'.jpg'),data);
        }
        if(encoder)await encoder.add(data);
        frames++;
        if(frames%300===0)console.log(frames,'frames in',Math.round((Date.now()-begun)/1000),'s');
        if(finished)break;
      }
      console.log(label,frames-start,'frames');
      timeline+=n;
    }
  }finally{if(encoder)await encoder.finish()}
  if(walk&&!preview){
    assert(finished&&peak<1.65&&!contacts&&frames/fps>=journey.duration-.04,'Incomplete or interrupted walk');
    assert.equal(chapters.length,journey.stops.length);
    assert.equal(chapters[0].frame,0);
  }
  const result={frames,fps,width,height,seconds:frames/fps,wait,peak,contacts,cuts,chapters,samples};
  if(!preview)fs.writeFileSync(trace,JSON.stringify(result));
  return result;
}

function mux(result,mix){
  const dest=path.join(release,filename);
  fs.mkdirSync(release,{recursive:true});
  const meta=join('chapters.ffmeta'),chapters=result.chapters||[];
  if(chapters.length){
    const list=[';FFMETADATA1'];
    for(const [i,{name,frame}] of chapters.entries()){
      assert(!/[=;#\n\\]/.test(name));
      list.push('[CHAPTER]','TIMEBASE=1/'+fps,'START='+frame,
        'END='+(chapters[i+1]?.frame??result.frames),'title='+name);
    }
    fs.writeFileSync(meta,list.join('\n')+'\n');
  }
  command(['-y','-loglevel','error','-i',source,'-f','f32le','-ar',String(rate),'-ac','2','-i',audio,
    ...(chapters.length?['-f','ffmetadata','-i',meta,'-map_chapters','2']:[]),
    '-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','192k','-af','volume='+mix.gain,
    '-metadata','title='+filename.slice(0,-4),'-metadata','comment=酉阳老城本机 WebGL 实机画面，艺术化复原。环境声为创作混音。',
    '-movflags','+faststart',dest]);
  const check=command(['-xerror','-i',dest,'-af','volumedetect','-f','null','-']);
  const frames=Number([...check.matchAll(/frame=\s*(\d+)/g)].at(-1)?.[1]);
  const level=Number(check.match(/max_volume: ([-\d.]+)/)?.[1]);
  assert.equal(frames,result.frames,'Incomplete video');
  for(const chapter of chapters)assert(check.includes(chapter.name),'Missing chapter '+chapter.name);
  assert(check.includes(width+'x'+height)&&check.includes('48000 Hz, stereo')&&level<0&&level>-20,'Audio or video format');
  const {samples,...info}=result;
  fs.writeFileSync(join('verified.json'),JSON.stringify({...info,mix,level,filename,bytes:fs.statSync(dest).size},null,2));
  console.log('PASS decoded',frames,'frames',level,'dBFS',dest);
  if(!walk&&!vertical&&arg('web')){
    const clip=path.resolve(__dirname,'../bijin-1215.mp4');
    command(['-y','-loglevel','error','-i',dest,'-vf','scale=1280:720:flags=lanczos',
      '-c:v','libx264','-preset','medium','-threads','6','-pix_fmt','yuv420p','-crf','23',
      '-g','60','-c:a','copy','-movflags','+faststart',clip]);
    const check=command(['-xerror','-i',clip,'-af','volumedetect','-f','null','-']);
    assert.equal(Number([...check.matchAll(/frame=\s*(\d+)/g)].at(-1)?.[1]),result.frames);
    assert(check.includes('1280x720')&&check.includes('48000 Hz, stereo'));
    console.log('PASS local player fallback',clip,fs.statSync(clip).size);
  }
}
function compact(){
  assert(walk&&!preview,'--compact uses the completed 1080p continuous walk');
  const src=path.join(release,filename);
  const dst=src.replace(/-1215\.mp4$/,'-轻量版-1215.mp4');
  assert.notEqual(src,dst);
  const {frames,chapters}=JSON.parse(fs.readFileSync(join('verified.json'),'utf8'));
  command(['-y','-loglevel','error','-i',src,'-vf','scale=-2:720:flags=lanczos','-c:v','libx264',
    '-crf','20','-maxrate','5M','-bufsize','10M','-preset','medium','-pix_fmt','yuv420p',
    '-threads','5','-c:a','copy','-movflags','+faststart',dst]);
  const check=command(['-xerror','-i',dst,'-af','volumedetect','-f','null','-']);
  assert.equal(Number([...check.matchAll(/frame=\s*(\d+)/g)].at(-1)?.[1]),frames);
  assert(check.includes('1280x720')&&check.includes('48000 Hz, stereo'));
  for(const chapter of chapters||[])assert(check.includes(chapter.name),'Missing compact chapter '+chapter.name);
  fs.writeFileSync(join('compact.json'),JSON.stringify({frames,chapters,bytes:fs.statSync(dst).size,filename:path.basename(dst)},null,2));
  console.log('PASS decoded compact walk',frames,'frames',dst,fs.statSync(dst).size);
}
(async()=>{
  if(arg('compact'))return compact();
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--disable-background-timer-throttling']});
  let result,mix;
  try{
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'no-preference'});
    const errors=[];
    await require('./offline.cjs')(page,url);
    page.on('pageerror',e=>errors.push(e.stack));
    page.on('console',m=>{if(m.type()==='error'||/texture units|WebGL.*INVALID_/i.test(m.text()))errors.push(m.text().slice(0,400))});
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    await page.goto(url+'?test=1&walk='+route+'&q=high&quiet=1');
    await page.waitForFunction(()=>window.ready,null,{timeout:90000});
    assert(await page.evaluate(()=>tourState().mode==='auto'&&scene.r.domElement.width===innerWidth&&scene.r.domElement.height===innerHeight));
    assert.equal(await page.evaluate(()=>tourState().localId),route);
    result=arg('remix')?JSON.parse(fs.readFileSync(trace,'utf8')):await record(page);
    if(!preview)mix=await soundtrack(page,result);
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
  if(!preview)mux(result,mix);
})().catch(e=>{console.error(e);process.exitCode=1});
