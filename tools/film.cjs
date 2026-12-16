// Optional, deterministic offline capture of the real-time renderer.
// Requires Playwright and an FFmpeg build with H.264 and AAC, not needed at runtime.
const {chromium}=require('playwright');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const fs=require('node:fs'),path=require('node:path');
const out=process.env.OUT||'stills', preview=process.argv.includes('--frames');
const vertical=process.argv.includes("--vertical");
const fps=24, long=preview?768:1920, short=long*9/16;
const width=vertical?short:long, height=vertical?long:short;
const travel=[
  [4.5, f=>({x:-3.5+2*f,s:-41.1,y:2.26+.22*f,yaw:.074-.049*f,pitch:.135+.017*f,fov:57-5*f})],
  [4.0, (f,{track})=>({...track(-21+9.3*f),fov:57,pitch:.121+.041*f})],
  [4.5, (f,{track})=>({...track(-.8+10.7*f),yaw:-.125+.175*f,pitch:.065-.051*f,fov:58})],
  [4.0, (f,{track})=>({...track(50+11*f),yaw:.123-.089*f,pitch:.078,fov:61-5*f})],
  [5.0, (f,{bank})=>({x:bank(91+8.2*f)-.63,s:91+8.2*f,y:2.03+.22*f,yaw:-.15+.189*f,pitch:.112-.083*f,fov:54-3*f})],
  [6.0, f=>({x:-1.39+.4*f,s:124.36+1.53*f,y:2.12+.076*f,yaw:-.135+.053*f,pitch:.034-.022*f,fov:51-3*f})],
  [4.0, (f,{track})=>({...track(150+11*f),pitch:.02,yaw:.48-.228*f,fov:58})],
  [5.0, (f,{track})=>({...track(175+13.2*f),pitch:.035+.068*f,yaw:.129+.044*f,fov:58})],
  [4.0, f=>({x:-10.43+.42*f,s:212.4+.4*f,y:2.35+.24*f,yaw:.45+.189*f,pitch:.066,fov:53})],
  [5.0, f=>({x:11.5+3.1*f,s:187+1.64*f,y:15.1+5.2*f,yaw:-.105-.065*f,pitch:-.116-.084*f,fov:61+5*f})]
];
// Open on the water and take the viewer back to the entrance.
const original=[[3.5,5],[3,0],[2.5,1],[3,2],[3,3],[3.5,4],[3,6],[3.5,7],[3,8],[4,9]].map(([duration,i])=>{
  const aim=(f,route)=>{
    const p=travel[i][1](f,route);
    if(vertical){
      p.yaw+=[.125,0,.036,0,.072,.121,-.17,.035,.011,0][i];
      if(i===5)p.pitch+=.027;
      p.fov+=[8,6,1,0,0,1,0,0,5,9][i];
    }
    return p;
  };
  return [duration,aim];
});
const approach=process.argv.includes('--approach');
// Travel at the speed of a walker. Each cut supplies both camera and sound.
const shots=approach?[
  [4,(f,{track})=>({...track(-135+7.2*f),fov:57,pitch:.055})],
  [3.5,(f,{track})=>({...track(-118+6.3*f),fov:56,pitch:.124})],
  [4,(f,{track})=>({...track(-96+7.2*f),pitch:.07-.039*f})],
  [3.5,(f,{track})=>({...track(-81+6.3*f),yaw:.09+.08*f})],
  [3,(f,{track})=>({...track(-44+5.4*f),yaw:.32,pitch:.135})],
  [3.5,(f,{track})=>({...track(67+6.3*f),pitch:.105})],
  [3,travel[5][1]],
  [3,(f,{track})=>({...track(149+5.4*f),yaw:.38,pitch:.058})],
  [4,(f,{track})=>({...track(179+7.2*f),yaw:.102,pitch:.08})],
  [3.5,travel[8][1]]
]:original;
(async()=>{
  const route=await import('../dayou/route.js');
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
  let child;
  try{
    const page=await browser.newPage({viewport:{width,height}});
    await require('./offline.cjs')(page,'http://127.0.0.1:'+(Number(process.env.PORT)||7187));
    page.on('pageerror',e=>console.log('Error',e.message));
    await page.goto('http://127.0.0.1:'+(Number(process.env.PORT)||7187)+'/?test&q=high');
    await page.waitForFunction(()=>window.ready);
    const length=shots.reduce((sum,pair)=>sum+pair[0],0);
    let done;
    if(!preview){
      const pcm=path.join(out,'sound.f32');
      // Use exactly the same source graph as the interactive sound button.
      const sequence=shots.map(([seconds,fn])=>Array.from({length:seconds*10},(_,i)=>fn(i/(seconds*10),route))).flat();
      const sound=await page.evaluate(async ({duration,sequence})=>{
        const {Ambience}=await import('./dayou/sound.js');
        const env=new Ambience(),ctx=new OfflineAudioContext(2,duration*44100,44100);
        await env.build(ctx);
        env.master.gain.setValueAtTime(0,0);env.master.gain.linearRampToValueAtTime(.7,1.2);
        env.master.gain.setValueAtTime(.7,duration-1.35);env.master.gain.linearRampToValueAtTime(0,duration);
        let travelled=0;
        for(const [i,p] of sequence.entries()){
          const t=i/10;
          env.region(p,t);
          const d=i?Math.hypot(p.x-sequence[i-1].x,p.s-sequence[i-1].s):0;
          if(d>.45){travelled=0;continue}
          travelled+=d;
          if(travelled>.79){env.step(p.s,d*10,t);travelled-=.79}
        }
        const mix=await ctx.startRendering();
        window.l=mix.getChannelData(0);window.r=mix.getChannelData(1);
        return mix.length;
      },{duration:length,sequence});
      const fd=fs.openSync(pcm,'w');
      for(let start=0;start<sound;start+=65536){
        const values=await page.evaluate(a=>{
          const samples=new Float32Array(Math.min(65536,l.length-a)*2);
          for(let j=0;j<samples.length/2;j++){samples[2*j]=l[a+j];samples[2*j+1]=r[a+j]}
          let binary='';const u=new Uint8Array(samples.buffer);
          for(let k=0;k<u.length;k+=16384)binary+=String.fromCharCode(...u.subarray(k,k+16384));
          return btoa(binary);
        },start);
        fs.writeSync(fd,Buffer.from(values,'base64'));
      }
      fs.closeSync(fd);
      child=spawn(process.env.FFMPEG||'ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-f','f32le','-ar','44100','-ac','2','-i',pcm,
        '-vf','fade=t=in:d=0.14,fade=t=out:st='+(length-1.23)+':d=1.23','-c:v','libx264','-preset','fast','-pix_fmt','yuv420p','-crf','17','-threads','6','-c:a','aac','-b:a','160k','-movflags','+faststart',path.resolve(out,approach?'youyang-approach.mp4':'dayou.mp4')],{stdio:['pipe','inherit','inherit'],windowsHide:true});
      done=once(child,'exit');
    }
    for(const [i,[len,fn]] of shots.entries()){
      const n=len*fps;
      for(const j of preview?[0,n-1]:Array.from({length:n},(_,k)=>k)){
        let f=j/(n-1);
        const aim=fn(f,route);
        const data=await page.evaluate(({aim,reset,fps})=>{
          const canvas=document.querySelector('canvas');
          if(reset){
            scene.first=true;
            for(let t=0;t<7;t++)scene.draw(aim,1/120);
          }
          scene.draw(aim,1/fps);
          return canvas.toDataURL('image/jpeg',.96).split(',')[1];
        },{aim,reset:j===0||preview,fps});
        const buffer=Buffer.from(data,'base64');
        if(preview)fs.writeFileSync(path.join(out,'cut'+(2*i+(j===0?0:1))+'.jpg'),buffer);
        else if(!child.stdin.write(buffer))await once(child.stdin,'drain');
      }
      console.log('shot',i+1,len);
    }
    if(child){child.stdin.end();const [code]=await done;if(code)throw Error('ffmpeg '+code)}
  }finally{await browser.close();if(child&&!child.stdin.writableEnded)child.stdin.end()}
})().catch(e=>{console.error(e);process.exitCode=1})
