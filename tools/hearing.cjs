// Real browser decoder, panners, listener, convolution and offline rendering.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url='http://127.0.0.1:'+(Number(process.env.PORT)||7187);
const mobile=process.argv.includes('--mobile');
const out=path.resolve(process.env.OUT||'stills');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
  try{
    const errors=[];
    const page=await browser.newPage({viewport:{width:646,height:399},reducedMotion:'reduce',isMobile:mobile,hasTouch:mobile});
    await require('./offline.cjs')(page,url);
    page.on('pageerror',e=>errors.push(e.stack));
    page.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
    page.on('response',r=>{if(!r.ok()&&r.status()!==304)errors.push(r.url())});
    await page.goto(url+'/?test&q=low');
    await page.waitForFunction(()=>window.ready,null,{timeout:45000});
    await page.keyboard.press('m');
    await page.waitForFunction(()=>window.ambience.active);
    await page.evaluate(()=>simulate(.046));
    await page.keyboard.press('m');
    await page.waitForFunction(()=>!window.ambience.active);
    for(const part of ['localize','square','mall','stroll']){
      const data=await page.evaluate(async part=>{
        const {Ambience}=await import('./dayou/sound.js');
        const {cityPose,tea,bijin,alley}=await import('./town/plan.js');
        const {red}=await import('./town/hongjun-plan.js');
        const {store,entryPoint,comfort}=await import('./town/trading-plan.js');
        const {parcelOffset}=await import('./town/plan.js');
        const approach=[],rigid=(t,x,u)=>cityPose(x+parcelOffset(t,u),t.s+u);
        const env=new Ambience(),duration=part==='localize'?6:part==='square'?12:part==='mall'?26:28,rate=32000;
        const ctx=new OfflineAudioContext(2,duration*rate,rate);
        await env.build(ctx);
        const level=env.master.gain,nodes=env.space.nodes;
        level.setValueAtTime(0,0);level.linearRampToValueAtTime(.7,.34);
        level.setValueAtTime(.7,duration-.55);level.linearRampToValueAtTime(0,duration-.04);
        let history,wet,dry;
        if(part!=='stroll'&&part!=='mall'){
          for(const [name,n] of Object.entries(nodes))if(name!==(part==='square'?'morning':'kettle'))n.pan.disconnect();
          env.space.send.disconnect();
          for(const n of [env.traffic,env.market,env.park,env.river])n.disconnect();
        }
        const loud=()=>Object.keys(nodes).filter(k=>nodes[k].active);
        for(let i=0;i<duration*20;i++){
          const t=i/20;let pose,rain=false;
          if(part==='localize'){
            pose=cityPose(tea.a-(t<4?2.31:-12.3),tea.s);
            pose.yaw=t<2?0:Math.PI;
          }else if(part==='square'){
            const s=red.s-9.609;
            pose=cityPose(t>=6&&t<8?60:17.592,s-.071);
            pose.yaw=t<2?0:Math.PI;
            rain=t>=4&&t<6;
          }else if(part==='mall'){
            rain=true;
            if(t<14){
              pose=rigid(store,...entryPoint(1.432-Math.abs(7-t)*1.645,0));
              pose.yaw=.813+(t>7?Math.PI:0);
            }else{
              const d=20.37-Math.abs(20-t)*1.708;
              const u=14.816-Math.max(0,d-18.635)*1.374;
              pose=rigid(comfort,-d,u);
              pose.yaw=t<19.08?-1.52:t<20.7?3.067:1.41;
            }
          }else if(t<10){
            pose=cityPose(tea.a+2.2-Math.min(t,4.4)*1.242,tea.s);
            pose.yaw=-1.574+.4*Math.sin(t*1.15);
          }else if(t<16){
            pose=cityPose(22.87,bijin+10+(t-10)*1.64);rain=t>13;
          }else if(t<22){
            pose=cityPose(31+(t-16)*1.68,bijin-3.89,1.4);rain=true;
          }else{
            pose={...cityPose(32+(t-22)*1.21,bijin-3.3,1.53),past:true};
          }
          env.region(pose,t,null,rain?'rain':'day',t+(part==='square'&&t>=10?.96:0));
          if(part==='mall'){
            if(i%20===0)approach.push({...env.enclosure,live:loud()});
            if(i%10===0)env.step(pose.s,1.62,t);
          }
          if(part==='stroll'&&(t<4||t>10)&&i%10===0)env.step(pose.s,1.67,t);
          if(i===240)dry=loud();if(i===300)wet=loud();if(i===472)history=loud();
        }
        const pcm=await ctx.startRendering();
        let peak=0;
        const stats=[];
        const tracks=[pcm.getChannelData(0),pcm.getChannelData(1)];
        for(let i=0;i<duration;i++){
          stats.push(tracks.map(ch=>{
            let v=0;
            for(let j=rate*i;j<rate*(i+1);j++){v+=ch[j]**2;peak=Math.max(peak,Math.abs(ch[j]))}
            return Number((10*Math.log10(v/rate+1e-14)).toFixed(2));
          }));
        }
        window.hearing=tracks;
        return {rate,duration,approach,numbers:Object.keys(nodes).length,model:nodes.kettle.pan.panningModel,peak,stats,dry,wet,history};
      },part);
      assert.equal(data.numbers,12);
      assert(data.peak>0&&data.peak<.99,'clipping or silence');
      console.log(part,data.model,'peak',data.peak.toFixed(3),data.stats.filter((_,i)=>part==='localize'||i%4===1));
      if(part==='localize'){
        const [left,right,,back]=data.stats;
        assert(right[0]>right[1]+1&&back[1]>back[0]+1,'head turn');
        assert(data.stats[5][1]<-65,'distance falloff');
      }else{
        if(part==='square'){
          const loud=i=>Math.max(...data.stats[i]);
          assert(data.stats[1][1]>data.stats[1][0]+1&&data.stats[3][0]>data.stats[3][1]+1,'speaker direction');
          assert(loud(5)<-62&&loud(7)<-62&&loud(9)>-50&&loud(11)>-52,'speaker rain, distance, restart or resync');
        }else{
        if(part==='mall'){
          const e=data.approach;
          assert(e[1].room<.04&&e[6].room>.97&&e[13].room<.04,'mall acoustic portal');
          assert(e[6].live.includes('dining')&&e[6].live.includes('fan'),'interior sound sources');
          assert(e[14].lane<.11&&e[18].lane>.9&&e[20].roof>.9&&e[24].roof<.1,'lane and soffit');
          assert(e[20].live.includes('tiles'),'canopy rain');
        }else{
        assert(data.wet.includes('tiles')&&!data.dry.includes('tiles'));
        for(const name of ['tyres','fan','coach','dining'])assert(!data.history.includes(name));
        }
        }
        fs.mkdirSync(out,{recursive:true});
        const file=path.join(out,(part==='stroll'?'hearing':part)+(mobile?'-touch':'')+'.s16');
        const stream=fs.openSync(file,'w');
        try{
          for(let start=0;start<data.duration*data.rate;start+=32768){
            const buf=await page.evaluate(index=>{
              const [l,r]=hearing;
              const a=new Int16Array(Math.min(32768,l.length-index)*2);
              for(let i=0;i<a.length/2;i++){a[2*i]=l[i+index]*32766;a[2*i+1]=r[i+index]*32766}
              const bytes=new Uint8Array(a.buffer);
              let binary='';
              for(let j=0;j<bytes.length;j+=8192)binary+=String.fromCharCode(...bytes.subarray(j,j+8192));
              return btoa(binary);
            },start);
            fs.writeSync(stream,Buffer.from(buf,'base64'));
          }
        }finally{fs.closeSync(stream)}
      }
    }
    assert.deepEqual(errors,[]);console.log('PASS: mute, source direction, distance, era, weather, shopping hall, hotel canopy, headroom');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

