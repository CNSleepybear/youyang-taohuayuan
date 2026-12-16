// Three isolated browser sessions. The old and new renderers receive the
// same world poses, time and aspect ratio. No research photos are copied.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const older=path.resolve(process.env.BEFORE||path.join(root,'../tools/youyang-study/atelier/20261215-before'));
const dest=path.resolve(process.env.OUT||'stills','pairs');
const width=1920,height=1080;
const url='http://127.0.0.1:7187/';
const keys=['stroll.stop1','stroll.stop2','stroll.stop3','stroll.stop4','stroll.stop5','stroll.stop6',
  'market.approach','market.northDoor','river.gallery','bijin.foot','hejie.river','river.winter',
  'bijin.rain','bijin.blue','memory.edge','memory.across'];
process.env.LOCAL_ASSETS='1';

function blindText(){
  // Obscure only canvas lettering while the game's real sign atlases
  // are being produced. No annotations or location clues in the overlay.
  // The production viewer and the two comparison sets are unmodified.
  window.hiddenLabels=0;
  const proto=CanvasRenderingContext2D.prototype;
  for(const method of ['fillText','strokeText']){
    const write=proto[method];
    proto[method]=function(str,...args){
      if(!/[A-Za-z\u3400-\u9fff]/u.test(String(str)))return write.call(this,str,...args);
      window.hiddenLabels++;
      const [x,y,maxWidth]=args;
      const size=parseFloat(this.font.match(/([.\d]+)px/)?.[1])||16;
      const width=Math.min(this.measureText(str).width,maxWidth||Infinity);
      const left=x-(this.textAlign==='center'?width/2:['right','end'].includes(this.textAlign)?width:0);
      const top=y-(this.textBaseline==='middle'?0:this.textBaseline==='top'?-size*.5:size*.36);
      this.save();
      this.shadowColor='transparent';
      this.globalAlpha*=.34;
      // Retain the mass and colour of the sign without legible letters.
      this.fillRect(left,top-size*.123,width,size*.246);
      this.restore();
    };
  }
}

async function capture(browser,folder,kind,poses){
  const errors=[],page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
  try{
    if(kind==='blind')await page.addInitScript(blindText);
    await require('./offline.cjs')(page,url,folder);
    if(kind==='blind'){
      // These three signs are extruded Blender characters, not atlas text.
      // Omit their instances in this context, including background builders.
      const source=fs.readFileSync(path.join(folder,'town/kit.js'),'utf8');
      const hook='const {verts:v,indices}=';
      assert(source.includes(hook),'Recheck mesh lettering');
      const body=source.replace(hook,"if(['bridgename','yudutitle','tailor'].includes(id))return;\n  "+hook);
      await page.context().route(url+'town/kit.js',route=>route.fulfill({contentType:'text/javascript',body}));
    }
    page.on('pageerror',e=>errors.push(e.stack));
    page.on('console',m=>{if(m.type()==='error'||/texture units|WebGL.*(INVALID_|error)/i.test(m.text()))errors.push(m.text().slice(0,400))});
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    await page.goto(url+'?test=1&q=high');
    await page.waitForFunction(()=>window.ready||!document.getElementById('retry').hidden,null,{timeout:90000});
    assert(await page.evaluate(()=>!!window.ready),errors.join('\n')||'Viewer did not start');
    if(kind==='blind'){
      const n=await page.evaluate(()=>window.hiddenLabels);
      assert(n>50,'Missing text masks');
      console.log(n,'atlas labels masked');
    }
    for(const {key,pose} of poses){
      const image=await page.evaluate(async p=>{
        await scene.town.lights.ready(p);
        const life=scene.town.life,clock=p.clock??2.76;
        life.startingLanes??=life.roads.map(r=>r.list.map(c=>({...c})));
        life.roads.forEach((r,i)=>r.list=life.startingLanes[i].map(c=>({...c})));
        const range=life.range;
        life.range=-100;
        for(let i=0;i<clock*30;i++)life.traffic({x:-9999,s:0},Math.min(1/30,clock-i/30),i/30);
        life.range=range;
        scene.frame=0;
        scene.town.shade.centre=null;
        const data=paint(0,{clock,...p}),gl=scene.r.getContext();
        if(gl.getError()||gl.isContextLost())throw Error('WebGL failed');
        if(gl.drawingBufferWidth!==innerWidth||gl.drawingBufferHeight!==innerHeight)throw Error('Unexpected drawing scale');
        return data.split(',')[1];
      },pose);
      assert(!errors.length,errors.join('\n'));
      fs.writeFileSync(path.join(dest,kind+'-'+key+'.jpg'),Buffer.from(image,'base64'));
    }
    console.log(kind,poses.length,'ready');
  }finally{await page.close()}
}
module.exports={capture};
if(require.main===module)(async()=>{
  const {default:views}=await import('./street-views.js');
  const poses=keys.map(key=>{
    const [zone,name]=key.split('.'),pose=views[zone][name];
    assert(pose?.town,key);
    return {key,pose};
  });
  fs.mkdirSync(dest,{recursive:true});
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
  try{
    if(!process.argv.includes('--blind-only')){
      if(!process.argv.includes('--skip-before'))await capture(browser,older,'before',poses);
      await capture(browser,root,'after',poses);
    }
    await capture(browser,root,'blind',poses.slice(0,6));
    fs.writeFileSync(path.join(dest,'poses.json'),JSON.stringify({width,height,poses},null,2));
    console.log('PASS',dest);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
