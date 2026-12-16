const {chromium}=require('playwright'),fs=require('node:fs');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--disable-background-timer-throttling']});
try{
const width=Number(process.env.WIDTH)||1152,height=Number(process.env.HEIGHT)||Math.round(width*.5625);
const page=await browser.newPage({viewport:{width,height}});
const errors=[];
await require('./offline.cjs')(page,'http://127.0.0.1:'+(Number(process.env.PORT)||7187));
page.on('pageerror',e=>{errors.push(e.stack);console.log('ERROR',e.stack)});
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());console.log(m.type(),m.text().slice(0,1600))});
page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
page.on('requestfailed',x=>console.log(x.url()));
await page.goto('http://127.0.0.1:'+(Number(process.env.PORT)||7187)+'/?test=1&q='+(process.env.QUALITY||'high'));
console.log(await page.evaluate(()=>{const gl=document.querySelector('canvas').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}));
await page.waitForFunction(()=>window.ready,null,{timeout:60000});
console.log(await page.evaluate(()=>[scene.scene.children.length,scene.r.info.memory,performance.now()]));
// Opt into the full guide without renumbering the older cave-only film cues.
const guide=process.argv[2]==='--guide';
const steps=process.argv.slice(guide?3:2);
const city=guide?await page.evaluate(async()=> (await import('/town/plan.js')).landmarks):[];
for(const arg of steps.length?steps:Array.from({length:city.length+10},(_,i)=>String(i))){
const arg2=arg.split('~');
const id=Number(arg2[0]),pose={...city[id],...JSON.parse(arg2[1]||'{}')};
if(!Number.isInteger(id)||id<0||id>=city.length+10)throw Error('取景点编号超出范围');
const data=await page.evaluate(async([i,extra,options])=>{Object.assign(scene.options,options);if(extra.s)await scene.town.lights.ready(extra);return paint(i,extra)},[Math.max(0,id-city.length),pose,JSON.parse(arg2[2]||'{}')]);
fs.writeFileSync((process.env.OUT||'stills')+'/'+(process.env.PREFIX||'view')+arg2[0]+'.jpg',Buffer.from(data.split(',')[1],'base64'));
console.log(arg2[0],Date.now(),data.length);
}
if(await page.evaluate(()=>scene.r.getContext().getError()))errors.push('WebGL error');
if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
