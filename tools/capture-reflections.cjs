// Render four *static* HDR probes with the actual district materials. No
// postprocessing, players or cars. Projection and RGB encoding in town/light.js.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),sharp=require('sharp');
const url='http://127.0.0.1:'+(Number(process.env.PORT)||7187);
const width=452,size=760;
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
  try{
    const errors=[];
    const page=await browser.newPage({viewport:{width,height:width},reducedMotion:'reduce'});
    await require('./offline.cjs')(page,url);
    page.on('pageerror',e=>errors.push(e.stack));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1600))});
    await page.goto(url+'/?test=1&q=high');
    await page.waitForFunction(()=>window.ready||document.querySelector('#retry:not([hidden])'),null,{timeout:60000});
    assert(await page.evaluate(()=>!!window.ready),errors.join('\n')||'Viewer not ready');
    const images=[];
    for(let id=0;id<4;id++){
      const result=await page.evaluate(async({width,size,id})=>{
        const {tea,griddle,bijin,worldX}=await import('/town/plan.js');
        const [a,s,y]=[[26.605,griddle.s+1.28,2.347],[tea.a-2.56,tea.s,2.006],
          [3.98,bijin-34.258,2.07],[27.434,-719.58,2.723]][id];
        const aim={x:worldX(a,s),y,s,town:true,past:false,weather:'day',roll:0};
        await scene.town.lights.ready(aim);
        scene.frame=0;
        scene.town.life.update=()=>{};
        for(const obj of scene.town.life.models.values())obj.visible=false;
        const {r,main}=scene;
        if(main.samples){main.dispose();main.samples=0}
        scene.t=2.76;
        const gl=r.getContext(),faces=[];
        for(const [yaw,pitch] of [[0,0],[1.571,0],[3.14159,0],[-1.571,0],[0,1.570796],[0,-1.570796]]){
          scene.draw({...aim,pitch,yaw,fov:90-scene.options.fov-.18*19},0);
          const face=new Float32Array(width*width*4);
          r.setRenderTarget(main);
          gl.readPixels(0,0,width,width,gl.RGBA,gl.FLOAT,face);
          r.setRenderTarget(null);
          if(gl.getError())throw Error('HDR framebuffer read failed');
          faces.push(face);
        }
        const target=document.createElement('canvas');
        target.width=target.height=size;
        const ctx=target.getContext('2d'),img=ctx.createImageData(size,size);
        const sign=x=>x<0?-1:1;
        for(let j=0;j<size;j++)for(let i=0;i<size;i++){
          const u=((i+.5)/size-.5)*2.026,v=(.5-(j+.5)/size)*2.026;
          const z=1-Math.abs(u)-Math.abs(v);
          const x=z<0?sign(u)*(1-Math.abs(v)):u,y=z<0?sign(v)*(1-Math.abs(u)):v;
          const d=Math.max(Math.abs(x),Math.abs(y),Math.abs(z));
          let f=0,l=x,h=y;
          if(d===Math.abs(z)){
            if(z>0){l=-x;f=2}
          }else if(d===Math.abs(x)){
            f=x>0?1:3;l=sign(x)*z;
          }else{
            f=y>0?4:5;h=sign(y)*z;
          }
          const pixel=q=>Math.max(0,Math.min(width-1,Math.floor((.5+.5*q/d)*width)));
          const at=4*(j*size+i),k=4*(pixel(l)+pixel(h)*width);
          for(let c=0;c<3;c++)img.data[at+c]=Math.round(Math.sqrt(Math.max(0,faces[f][k+c]))*127.5);
          img.data[at+3]=255;
        }
        ctx.putImageData(img,0,0);
        return target.toDataURL();
      },{width,size,id});
      assert.deepEqual(errors,[]);
      const input=Buffer.from(result.split(',')[1],'base64');
      const {channels}=await sharp(input).stats();
      console.log('probe',id,channels[0].mean,channels[1].max);
      assert(channels[0].stdev>3&&channels[1].max>60);
      images.push({input,top:size*(id>>1),left:size*(id&1)});
    }
    await sharp({create:{width:size*2,height:size*2,channels:3,background:'#1a1917'}})
      .composite(images).webp({quality:95,smartSubsample:true}).toFile(path.resolve(__dirname,'../town/textures/reflections.webp'));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

