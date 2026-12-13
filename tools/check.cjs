const {chromium}=require('playwright'),fs=require('node:fs');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--disable-background-timer-throttling']});
try{
const width=Number(process.env.WIDTH)||1152,height=Number(process.env.HEIGHT)||Math.round(width*.5625);
const page=await browser.newPage({viewport:{width,height}});
page.on('pageerror',e=>console.log('ERROR',e.stack));
page.on('console',m=>console.log(m.type(),m.text().slice(0,1600)));
page.on('requestfailed',x=>console.log(x.url()));
await page.goto('http://127.0.0.1:'+(Number(process.env.PORT)||7187)+'/?test=1&q='+(process.env.QUALITY||'high'));
console.log(await page.evaluate(()=>{const gl=document.querySelector('canvas').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}));
await page.waitForFunction(()=>window.ready,null,{timeout:60000});
console.log(await page.evaluate(()=>[scene.scene.children.length,scene.r.info.memory,performance.now()]));
const steps=process.argv.slice(2);
for(const arg of steps.length?steps:['0','1','2','3','4','5','6','7']){
const arg2=arg.split('~');
const data=await page.evaluate(([i,extra,options])=>{Object.assign(scene.options,options);return paint(i,extra)},[Number(arg2[0]),JSON.parse(arg2[1]||'{}'),JSON.parse(arg2[2]||'{}')]);
fs.writeFileSync((process.env.OUT||'stills')+'/'+(process.env.PREFIX||'view')+arg2[0]+'.jpg',Buffer.from(data.split(',')[1],'base64'));
console.log(arg2[0],Date.now(),data.length);
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
