// Pixel regression against the actual half-float scene, before TAA and film
// grain. Keep camera, simulation, light and HDR exposure fixed in each pair.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const url='http://127.0.0.1:'+(process.env.PORT||7187)+'/';
const quality=process.env.QUALITY||'high';
const out=path.resolve(process.env.OUT||'stills');

(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:960,height:540},reducedMotion:'reduce'});
    await require('./offline.cjs')(page,url);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error'||/texture units|WebGL.*error/i.test(m.text()))errors.push(m.text().slice(0,720))});
    await page.goto(url+'?test&weather=rain&q='+quality);
    await page.waitForFunction(()=>window.ready,null,{timeout:60000});
    const report=await page.evaluate(async()=>{
      const T=await import('/dayou/engine.js'),{showerField}=await import('/town/shower.js');
      const {bijin,worldX,cityPose,tea,fixtures}=await import('/town/plan.js');
      const {drizzle:v}= (await import('/tools/street-views.js')).default;
      const {r,town,main,camera,options}=scene;
      const {rain,life,materials:{uni,wet}}=town;
      const report={quality:options.quality,pixels:{},depths:{},motion:{}};
      const draw=async p=>{
        await town.lights.ready(p);
        scene.t=2.76;scene.frame=0;
        scene.draw(p,0);
      };
      const read=()=>{
        const pixels=new Uint16Array(main.width*main.height*4);
        r.readRenderTargetPixels(main,0,0,main.width,main.height,pixels);
        return pixels;
      };
      function difference(a,b){
        let n=0;
        for(let i=0;i<a.length;i+=4)
          if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;
        return n;
      }
      const material=rain.mesh.material,vertex=material.vertexShader,fragment=wet.fragmentShader;
      // Disable a single contribution in a temporary shader variant.
      function sample(part){
        const test=part==='streaks'?'splash':part==='splash'?'!splash':'true';
        const shader=part==='all'?vertex:vertex.replace('if(splash){','if('+test+')fade=0.;if(splash){');
        const ground=part==='smooth'?fragment.replace('wave+=.12*drops*','wave+=.0*drops*'):fragment;
        if(material.vertexShader!==shader){material.vertexShader=shader;material.needsUpdate=true}
        if(wet.fragmentShader!==ground){wet.fragmentShader=ground;wet.needsUpdate=true}
        scene.drawWorld(camera,main,false);
        return read();
      }
      const poses={...v,under:{...cityPose(42,bijin,-1.47,-1.36,46),weather:'rain'}};
      for(const key of ['slate','column','paving','under','tea','stream','shop','kettle','crossing']){
        await draw(poses[key]);
        const base=sample('off');
        const px=report.pixels[key]={
          repeat:difference(base,sample('off')),
          streaks:difference(base,sample('streaks')),
          splashes:difference(base,sample('splash')),
          ripples:difference(base,sample('smooth')),
          total:difference(base,sample('all')),
          covers:rain.moving.covers
        };
        // No new frame or camera jitter is introduced here.
        const t=uni.time.value;
        const a=sample('all');uni.time.value=t+.05;
        const b=sample('all'),c=sample('off');
        uni.time.value=t;
        let changes=0,close=0;
        for(let i=0;i<a.length;i+=4){
          if(a[i+1]-base[i+1]!==b[i+1]-c[i+1])changes++;
          // Scene alpha contains view-space depth. Look only at the
          // nearest two metres, safely on the sheltered side of the eave.
          if(base[i+3]<16384&&base[i+3]>0&&base[i+1]!==a[i+1])close++;
        }
        px.timeChanges=changes;px.nearChanges=close;
      }
      // Query roofAt() itself at world positions. This checks the orientation
      // and the scissor rectangle of each tile as well as their composition.
      const size=81,step=.075;
      const target=new T.WebGLRenderTarget(size,size,{depthBuffer:false});
      const u={...uni,center:{value:new T.Vector2()}};
      const probe=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
        uniforms:u,glslVersion:T.GLSL3,
        vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader:showerField+
          'uniform vec2 center;out vec4 ink;void main(){'+
          'float y=roofAt(center+(gl_FragCoord.xy-40.5)*.075);'+
          'float h=clamp(floor((y+8.)*200.+.5),0.,65535.);'+
          'ink=vec4(floor(h/256.),mod(h,256.),0.,255.)/255.;}'
      }));
      probe.frustumCulled=false;
      const around=(a,s)=>{
        const pixels=new Uint8Array(size*size*4);
        u.center.value.set(worldX(a,s),-s);
        r.setRenderTarget(target);r.render(probe,camera);
        r.readRenderTargetPixels(target,0,0,size,size,pixels);
        r.setRenderTarget(null);
        const height=(x,z)=>{
          const k=4*((z+40)*size+(x+40));
          return Math.round(((pixels[k]*256+pixels[k+1])/200-8)*1000)/1000;
        };
        const summary=(distance,cut)=>{
          let min=Infinity,max=-Infinity,hit=0,count=0;
          for(let x=-40;x<=40;x++)for(let z=-40;z<=40;z++){
            if(Math.hypot(x,z)*step>distance)continue;
            const v=height(x,z);min=Math.min(min,v);max=Math.max(max,v);
            hit+=v>cut;count++;
          }
          return {center:height(0,0),min,max,covered:+(hit/count).toFixed(3)};
        };
        return summary;
      };
      const fix=fixtures.find(o=>o.kind==='tree'&&Math.abs(o.s-bijin)<115);
      const points=[['bridge',42,bijin,2],['water',42,bijin-20,1.6],
        ['tea',tea.a-2,tea.s,1.3],['entrance',-43.4,bijin-10.4,.68],
        ['canopy',fix.a,fix.s,1.6]];
      for(const [key,a,s,radius] of points){
        await draw({...cityPose(a,s),weather:'rain'});
        report.depths[key]=around(a,s)(radius,2.5);
      }
      const s=bijin-19.21,p={...cityPose(0,s),weather:'rain'};
      await draw(p);
      const start=rain.passes;
      function place(type,a){
        for(const m of life.models.values()){m.visible=false;m.count=0}
        if(type){
          const m=life.model(type,0,false,false,true);
          m.visible=true;life.put(m,a,type==='car'?.771:.89,s,0,1,1.12,0);
          m.instanceMatrix.needsUpdate=true;
        }
        rain.update(r,p,options.quality,true);
        return around(0,s)(1.21,1.48);
      }
      const motion=report.motion;
      motion.road=place(null);
      motion.umbrella=place('walker',0);
      motion.afterWalker=place('walker',5);
      motion.car=place('car',0);
      motion.afterCar=place('car',-5);
      motion.extraStatic=rain.passes-start;
      const original=uni.rainOrigin.value.clone();
      rain.update(r,{...p,s:s-2.12},options.quality,true);
      motion.near=uni.rainOrigin.value.distanceTo(original);
      rain.update(r,{...p,s:s-6.5},options.quality,true);
      motion.far=uni.rainOrigin.value.distanceTo(original);
      for(const weather of ['day','blue']){
        await draw({...p,weather});
        report[weather]={active:rain.active,amount:uni.rainAmount.value,delta:difference(sample('all'),sample('off'))};
      }
      report.gl=r.getContext().getError();
      return report;
    });
    const file=path.join(out,'rain-'+quality+'.json');
    fs.writeFileSync(file,JSON.stringify(report,null,2)+'\n');
    console.log(report.pixels,report.depths,report.motion);
    assert.deepEqual(errors,[]);
    assert.equal(report.gl,0);
    const {pixels,depths:d,motion:m}=report;
    for(const v of Object.values(pixels))assert.equal(v.repeat,0);
    for(const key of ['slate','stream','crossing']){
      const shot=pixels[key];
      assert(shot.streaks>100&&shot.splashes>0&&shot.timeChanges>50,key);
    }
    assert(pixels.stream.ripples>20&&pixels.slate.ripples>20,'Water and puddles');
    assert.equal(pixels.tea.total+pixels.tea.ripples,0,'Rain in the tea room');
    assert.equal(pixels.under.total+pixels.under.ripples,0,'Rain under the bridge roof');
    assert.equal(pixels.paving.nearChanges+pixels.paving.ripples,0,'Leak at the edge of the bridge');
    assert(pixels.paving.streaks>0,'Rain should still be visible outside the eaves');
    assert(d.bridge.min>4&&d.tea.min>3&&d.entrance.min>3,'Shelter');
    assert(d.water.max<0&&d.canopy.covered>.22,'Open river and tree');
    assert(m.road.max<1&&m.car.center>1.5&&m.umbrella.max>2.3,'Moving cover');
    assert(m.umbrella.covered>.095&&m.car.covered>.65);
    assert.deepEqual(m.road,m.afterWalker);assert.deepEqual(m.road,m.afterCar);
    assert(!m.extraStatic&&!m.near&&m.far>6,'Cached static tile');
    for(const w of ['day','blue'])assert.deepEqual(report[w],{active:false,amount:0,delta:0});
    console.log('PASS',file);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
