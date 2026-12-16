// Render full-bleed camera plates; cached per cut for re-editing.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const flag=k=>process.argv.includes('--'+k);
const names=process.argv.slice(2).filter(n=>!n.startsWith('--'));
const portrait=flag('portrait'),draft=flag('draft'),size=draft?640:1920;
const width=portrait?size*9/16:size,height=portrait?size:size*9/16;
const url='http://127.0.0.1:7187/';
const out=path.resolve(process.env.OUT||'stills',draft?'draft':'plates',portrait?'tall':'wide');
process.env.LOCAL_ASSETS='1';
(async()=>{
  const {cuts,fps}=await import('./ormes-shots.js'),{city,process:making}=cuts(portrait);
  const tracks=flag('world')?(await import('./world-shots.js')).worldClips(portrait):[...city,...(portrait?making:[])];
  const list=tracks.filter(c=>!names.length||names.includes(c.id));
  assert(list.length);
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--disable-background-timer-throttling']});
  try{
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
    const errors=[];
    await require('./offline.cjs')(page,url);
    page.on('pageerror',e=>errors.push(e.stack));
    page.on('console',m=>{if(m.type()==='error'||/texture units|WebGL.*INVALID_/i.test(m.text()))errors.push(m.text().slice(0,300))});
    await page.goto(url+'?test=1&q=high&quiet=1');
    await page.waitForFunction(()=>window.ready,null,{timeout:110000});
    await page.evaluate(async()=>{
      await scene.loadCave();
      if(scene.r.domElement.width!==innerWidth||scene.r.domElement.height!==innerHeight)throw Error('Resolution mismatch');
      const life=scene.town.life;
      window.originCars=life.roads.map(road=>road.list.map(c=>({...c})));
      // Only used for the matching architectural line pass in the short.
      const T=await import('/dayou/engine.js');
      const base=new T.MeshBasicMaterial({color:0x061720,side:T.DoubleSide,polygonOffset:true,polygonOffsetUnits:3,polygonOffsetFactor:1});
      const wire=new T.ShaderMaterial({
        wireframe:true,side:T.DoubleSide,
        vertexShader:'varying float d;void main(){vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}',
        fragmentShader:'varying float d;void main(){float a=1.-smoothstep(24.,81.,d);gl_FragColor=vec4(mix(vec3(.026,.081,.12),vec3(.59,.96,.92),a),1.);}'
      });
      window.lines=()=>{
        const {r,camera,town:{world}}=scene,auto=r.autoClear,old=r.getClearColor(new T.Color()),alpha=r.getClearAlpha();
        r.setRenderTarget(null);r.autoClear=false;r.setClearColor(0x061720);r.clear();
        world.overrideMaterial=base;r.render(world,camera);
        world.overrideMaterial=wire;r.render(world,camera);
        world.overrideMaterial=null;r.setClearColor(old,alpha);r.autoClear=auto;
      };
    });
    let start=Date.now(),count=0;
    for(const clip of list){
      const n=clip.len*fps,folder=path.join(out,clip.id);
      const file=i=>path.join(folder,i+'.jpg');
      fs.mkdirSync(folder,{recursive:true});
      if(!draft&&!flag('redo')&&Array.from({length:n},(_,i)=>fs.existsSync(file(i))).every(Boolean))continue;
      for(const j of draft?[0,Math.floor(n/2),n-1]:Array.from({length:n},(_,i)=>i)){
        const buf=await page.evaluate(async ({aim,reset,clock,fps})=>{
          const r=scene.r;
          if(reset){
            const life=scene.town.life;
            for(const [i,road] of life.roads.entries())road.list=originCars[i].map(c=>({...c}));
            scene.t=clock;scene.first=true;scene.frame=0;scene.town.shade.centre=null;
            await scene.town.lights.ready(aim);
            for(let i=0;i<7;i++)scene.draw(aim,0);
          }
          scene.draw(aim,1/fps);
          if(aim.lines)window.lines();
          const gl=r.getContext();
          if(gl.getError()||gl.isContextLost())throw Error('Lost WebGL');
          return r.domElement.toDataURL('image/jpeg',.98).split(',')[1];
        },{aim:clip.at(j/(n-1)),reset:!j||draft,clock:2.76+j/fps,fps});
        const data=Buffer.from(buf,'base64');
        assert(data.length>4000,clip.id+' blank frame '+j);
        fs.writeFileSync(file(j),data);count++;
        assert.deepEqual(errors,[]);
      }
      console.log(clip.id,count,Math.round((Date.now()-start)/1000)+'s');
    }
    console.log('PASS',out);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
