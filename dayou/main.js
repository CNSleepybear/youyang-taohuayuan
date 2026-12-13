import {Pipeline} from './render.js';
import {track,confine,pathX,bank,floor,routeStart,routeEnd,shots} from './route.js';
import {clamp,mix,smooth} from './mesh.js';
import {Ambience} from './sound.js';

const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search),test=params.has('test');
const mobile=matchMedia('(pointer:coarse)').matches, reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const defaults={quality:mobile?'low':'high',ev:0,gi:true,torch:false,air:true,mist:1,fov:0,motion:!reduced};
const opts={...defaults},audio=new Ambience();
if(['low','high','ultra'].includes(params.get('q')))opts.quality=params.get('q');
const canvas=$('world'),body=document.body,keys=new Set();
const start=routeStart-6;
const axes={x:0,y:0};
let lastView, pipeline,ready=false,transitioning=false,mode='cover',index=2;
let pose={...shots[index]},distance=pose.s,speed=1,bob=0,t=0,drive=0;
let gazeX=0,gazeY=0,drag=null,stick=null,toastTimer,explicitHide=false,lastInteraction=0;
const now=()=>performance.now()/1000;
const icon=(btn,symbol)=>$(btn).querySelector('use').setAttribute('href','#'+symbol);
const pad=i=>String(i+1).padStart(2,'0');
function show(message,ms=2800) {
  const notice=$('notice');
  notice.textContent=message;
  notice.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>notice.classList.remove('show'),ms);
}
function wake(){
  lastInteraction=now();
  if(!explicitHide)body.classList.remove('quiet');
}
function closePanels(){
  $('panel').hidden=$('stops').hidden=true;
  $('station').setAttribute('aria-expanded','false');
}
function stopInput(){
  keys.clear();axes.x=axes.y=0;
  $('joystick').firstElementChild.style.transform='';
  stick=drag=null;
}
function selectSpot(i){
  index=i;
  $('current').textContent=pad(i);$('spot').textContent=shots[i].name;
  Array.from($('stops').children).forEach((b,k)=>b.classList.toggle('active',k===i));
}
function setMode(next){
  mode=next;
  body.dataset.mode=mode;
  explicitHide=false;
  $('joystick').hidden=mode!=='free'||!mobile;
  $('toggle').title=mode==='auto'?'暂停行走':'自动行走';
  $('toggle').setAttribute('aria-label',$('toggle').title);
  icon('toggle',mode==='auto'?'pause':'play');
  $('state').textContent=mode==='auto'?'循溪入洞':mode==='free'?'自由漫游':'已暂停';
  gazeX=gazeY=0;
  closePanels();wake();canvas.focus({preventScroll:true});
}
function transition(fn){
  if(!ready||transitioning)return;
  closePanels();stopInput();
  $('notice').classList.remove('show');
  if(reduced){fn();pipeline.first=true;return}
  transitioning=true;
  $('fade').classList.add('dark');
  setTimeout(()=>{
    fn();pipeline.first=true;
    requestAnimationFrame(()=>requestAnimationFrame(()=>{$('fade').classList.remove('dark');transitioning=false}));
  },340);
}
function jump(i,cover=mode==='cover'){
  transition(()=>{
    selectSpot((i+shots.length)%shots.length);
    pose={...shots[index]};distance=index===0?start:pose.overlook?routeEnd:pose.s;
    setMode(cover?'cover':'free');
    if(!cover)show(pose.overlook?'俯瞰美池 · 移动返回池边':shots[index].name,2100);
  });
}
function walk(){
  if(mode!=='free'){
    setMode('free');
    if(pose.overlook)show('拖动环顾 · 移动返回池边');
    else show(mobile?'左侧摇杆行走 · 右侧拖动环顾':'W A S D 行走　·　拖动环顾　·　空格自动行走',3800);
  }
}
function go(){
  transition(()=>{
    selectSpot(0);distance=start;pose={...shots[0]};
    setMode('auto');
    show(mobile?'拖动环顾 · 轻触暂停键停下':'拖动环顾　·　空格暂停　·　按 W 接管行走',3400);
  });
}
function toggleWalk(){
  if(pose.overlook)return jump(6,false);
  if(mode==='cover'||distance>=routeEnd-.01)return go();
  if(mode==='auto'){setMode('pause');return}
  setMode('auto');
}
function routeAt(d) {
  const a=shots[0],b=track(routeStart);
  if(d<routeStart){
    const f=smooth(start,routeStart,d);
    return {...a,x:mix(a.x,b.x,f),y:mix(a.y,b.y,f),yaw:mix(a.yaw,b.yaw,f)+.101*Math.sin(f*Math.PI),pitch:mix(a.pitch,b.pitch,f)};
  }
  return track(d);
}
function updateNavigation(){
  if(mode==='cover')return;
  const seek=$('seek');
  seek.value=distance;
  seek.style.setProperty('--progress',100*(distance-start)/(routeEnd-start)+'%');
  if(mode==='auto'||mode==='free'){
    let closest=0;
    shots.forEach((p,k)=>{if(!p.overlook&&Math.abs(p.s-distance)<Math.abs(distance-shots[closest].s))closest=k});
    if(pose.overlook)closest=shots.length-1;
    if(closest!==index)selectSpot(closest);
  }
}
function update(dt){
  t+=dt;
  const hit=code=>+keys.has(code);
  let moving=0;
  const panel=!$('panel').hidden||!$('stops').hidden;
  if(!transitioning&&!panel){
    if(mode==='auto'){
      const slow=.67+.33*smooth(0,10,Math.abs(distance-125));
      const delta=dt*speed*(distance<routeStart?1.17:2.72*slow);
      moving=delta/dt;
      distance=Math.min(routeEnd,distance+delta);
      const aim=routeAt(distance);
      const k=1-Math.exp(-dt*5.2);
      if(!drag&&now()-lastInteraction>1.6){
        gazeX*=Math.exp(-dt*1.47);
        gazeY*=Math.exp(-dt*1.47);
      }
      aim.yaw+=gazeX;aim.pitch+=gazeY;
      const da=aim.yaw-pose.yaw;
      aim.yaw=pose.yaw+Math.atan2(Math.sin(da),Math.cos(da));
      for(const key of ['s','x','y','fov','yaw','pitch'])pose[key]=mix(pose[key],aim[key],k);
      if(distance>=routeEnd){
        setMode('free');
        show('已抵达美池　·　可自由环顾或原路返回',4400);
      }
    }
    if(mode==='free'){
      pose.yaw+=(hit('ArrowRight')-hit('ArrowLeft'))*dt*1.17;
      pose.pitch=clamp(pose.pitch+(hit('ArrowUp')-hit('ArrowDown'))*dt,-1.36,1.43);
      const side=hit('KeyD')-hit('KeyA')+axes.x,forward=hit('KeyW')-hit('KeyS')-axes.y;
      const mag=Math.hypot(side,forward);
      if(mag>.01&&pose.overlook){jump(6,false);return}
      if(mag>.01){
        const vel=hit('ShiftLeft')||hit('ShiftRight')?4.94:2.21;
        const dx=dt*vel*(Math.sin(pose.yaw)*forward+Math.cos(pose.yaw)*side)/Math.max(1,mag);
        const ds=dt*vel*(Math.cos(pose.yaw)*forward-Math.sin(pose.yaw)*side)/Math.max(1,mag);
        const pp=pose.x,ss=pose.s;
        if(pose.s<=-39.35&&pose.x>bank(-39.35)-.31){
          pose.x=clamp(pose.x+dx-Math.max(ds,0),bank(-39.35)-.5,0);
          pose.s=clamp(pose.s+ds,routeStart,-39.35);
        }else{
          [pose.x,pose.s]=confine(pose.x+dx,pose.s+ds);
        }
        distance=pose.s;
        if(pose.s< -39.34)distance=start+6*clamp((shots[0].x-pose.x)/(shots[0].x-pathX(routeStart)));
        moving=Math.min(vel,Math.hypot(pose.x-pp,pose.s-ss)/dt);
        pose.y=mix(pose.y,floor(pose.s)+1.56,1-Math.exp(-dt*3.8));
        pose.fov=mix(pose.fov,63,1-Math.exp(-dt*2.6));
      }
    }
  }
  drive=mix(drive,clamp(moving/2),1-Math.exp(-dt*7));
  bob+=dt*Math.min(3.2,moving)*3.63;
  audio.update(pose.s,moving);
  updateNavigation();
  if(mode!=='cover'&&!drag&&!stick&&!panel&&!mobile&&now()-lastInteraction>3.45)body.classList.add('quiet');
  const camera={...pose};
  const walking=opts.motion?drive*(mode==='auto'?.38:1):0;
  camera.y+=.014*walking*Math.cos(bob*2);
  camera.x+=.019*walking*Math.sin(bob);
  camera.roll=.0024*walking*Math.sin(bob);
  if(mode==='cover'&&!reduced){
    camera.yaw+=.008*Math.sin(t*.215);
    camera.pitch+=.0035*Math.sin(t*.347);
    camera.y+=.015*Math.cos(t*.41);
  }
  if(innerWidth/innerHeight<.86&&mode==='cover')camera.yaw+=index===4?.151:index===3?.081:index===2?-.036:0;
  lastView=camera;
  pipeline.draw(camera,dt);
}
function torch(){
  opts.torch=!opts.torch;
  $('flash').setAttribute('aria-pressed',opts.torch);
  show(opts.torch?'已开启手电筒':'已关闭手电筒',1000);
}
async function sound(){
  try {
    let active=await audio.toggle();
    icon('sound',active?'soundOn':'soundOff');
    $('sound').setAttribute('aria-pressed',active);
    $('sound').title=active?'关闭环境声 (M)':'开启环境声 (M)';
    show(active?'已开启环境声':'已关闭环境声',1200);
  }catch{show('当前浏览器无法开启声音')}
}
function snapshot(){
  pipeline.draw(lastView||pose,0);
  canvas.toBlob(blob=>{
    if(!blob)return show('浏览器无法保存画面');
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);
    a.download='酉阳桃花源-'+shots[index].name+'-'+Date.now()+'.jpg';
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000);
    show('已保存 '+canvas.width+' × '+canvas.height+' 照片',1700);
  },'image/jpeg',.97);
}
function configure(){
  const fmt={ev:x=>(x>0?'+':'')+x.toFixed(1)+' EV',mist:x=>Math.round(x*100)+'%',fov:x=>(x>0?'+':'')+x+'°'};
  for(const key of ['quality','ev','mist','fov','gi','air','motion']){
    const el=$(key);
    if(el.type==='checkbox')el.checked=opts[key];else el.value=opts[key];
    const label=()=>{if(fmt[key])el.previousElementSibling.textContent=fmt[key](opts[key])};
    label();
    el.oninput=()=>{
      opts[key]=el.type==='checkbox'?el.checked:key==='quality'?el.value:+el.value;
      label();if(key==='quality')pipeline.resize();
    };
  }
  $('flash').setAttribute('aria-pressed',opts.torch);
}
function controls(){
  configure();
  $('start').onclick=go;
  $('home').onclick=()=>jump(2,true);
  $('explore').onclick=walk;
  $('toggle').onclick=toggleWalk;
  $('speed').onclick=()=>{
    speed=speed===1?1.5:speed===1.5?2:speed===2?.65:1;
    $('speed').textContent=speed+'×';canvas.focus();
  };
  $('seek').min=start;$('seek').max=routeEnd;
  $('seek').onchange=()=>canvas.focus();
  $('seek').oninput=e=>{
    distance=+e.target.value;
    pose=routeAt(distance);pipeline.first=true;
    if(mode!=='auto')setMode('free');
    wake();
  };
  $('prev').onclick=()=>jump(index-1);
  $('next').onclick=()=>jump(index+1);
  $('station').onclick=()=>{
    const open=$('stops').hidden;
    closePanels();
    $('stops').hidden=!open;
    $('station').setAttribute('aria-expanded',open);
  };
  for (const [i,p] of shots.entries()){
    const b=document.createElement('button');
    b.innerHTML='<small>'+pad(i)+'</small>'+p.name;
    b.onclick=()=>jump(i);
    $('stops').append(b);
  }
  $('photo').onclick=$('snap').onclick=snapshot;
  $('flash').onclick=torch;
  $('sound').onclick=sound;
  $('settings').onclick=()=>{
    const open=$('panel').hidden;
    closePanels();$('panel').hidden=!open;stopInput();
  };
  $('dismiss').onclick=()=>{closePanels();canvas.focus()};
  $('reset').onclick=()=>{Object.assign(opts,defaults);configure();pipeline.resize()};
  $('full').hidden=!document.fullscreenEnabled;
  $('full').onclick=async()=>{
    try {
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch{show('浏览器未允许全屏')}
  };
  document.addEventListener('fullscreenchange',()=>icon('full',document.fullscreenElement?'compress':'expand'));
  window.addEventListener('resize',()=>pipeline.resize());
  document.addEventListener('visibilitychange',()=>{stopInput();audio.mute(document.hidden);pipeline.first=true});
  window.addEventListener('blur',stopInput);
  window.addEventListener('pointermove',wake,{passive:true});
  document.addEventListener('pointerdown',e=>{
    wake();
    if(!e.target.closest('#panel,#settings,#station,#stops'))closePanels();
  });
  canvas.onpointerdown=e=>{
    if(drag||transitioning||e.button!==0)return;
    drag={x:e.clientX,y:e.clientY,id:e.pointerId};
    canvas.setPointerCapture(e.pointerId);
    canvas.focus();
  };
  canvas.onpointermove=e=>{
    if(e.pointerId!==drag?.id)return;
    const x=(e.clientX-drag.x)*2.13/innerHeight,y=(e.clientY-drag.y)*2.13/innerHeight;
    if(mode==='cover'&&Math.abs(x)+Math.abs(y)<.006)return;
    if(mode==='cover'||mode==='pause')walk();
    if(mode==='auto'){
      gazeX=clamp(gazeX-x,-2.96,2.96);gazeY=clamp(gazeY+y,-1.35,1.19);
    }else{
      pose.yaw-=x;pose.pitch=clamp(pose.pitch+y,-1.36,1.43);
    }
    drag.x=e.clientX;drag.y=e.clientY;
  };
  canvas.onlostpointercapture=()=>{drag=null;wake()};
  const joystick=$('joystick');
  joystick.onpointerdown=e=>{
    stick=e.pointerId;joystick.setPointerCapture(stick);joystick.onpointermove(e);
  };
  joystick.onpointermove=e=>{
    if(stick!==e.pointerId)return;
    const rect=joystick.getBoundingClientRect();
    const x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2;
    const r=Math.max(34,Math.hypot(x,y));
    axes.x=x/r;axes.y=y/r;
    joystick.firstElementChild.style.transform='translate('+axes.x*31+'px,'+axes.y*31+'px)';
  };
  joystick.onlostpointercapture=()=>{stick=null;axes.x=axes.y=0;joystick.firstElementChild.style.transform=''};
  document.addEventListener('keyup',e=>keys.delete(e.code));
  document.addEventListener('keydown',e=>{
    if(transitioning||e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.code==='Escape'){
      if(!$('panel').hidden||!$('stops').hidden){closePanels();canvas.focus();wake();return}
      if(explicitHide){explicitHide=false;wake();return}
      if(mode!=='cover')jump(2,true);
      return;
    }
    if(!$('panel').hidden||e.target.matches('select')||(e.target.matches('input')&&e.code.startsWith('Arrow')))return;
    if(e.code==='Enter'&&e.target.matches('button'))return;
    if(['KeyA','KeyD','KeyS','KeyW','ArrowUp','ArrowLeft','ArrowRight','ArrowDown','ShiftLeft','ShiftRight'].includes(e.code)){
      e.preventDefault();
      if(!e.repeat&&e.code!=='ShiftLeft'&&e.code!=='ShiftRight')walk();
      keys.add(e.code);return;
    }
    if(e.repeat)return;
    wake();
    switch(e.code){
      case 'Enter':if(mode==='cover')go();break;
      case 'Space':e.preventDefault();toggleWalk();break;
      case 'KeyF':torch();break;
      case 'KeyM':sound();break;
      case 'KeyP':snapshot();break;
      case 'KeyH':explicitHide=!explicitHide;body.classList.toggle('quiet',explicitHide);break;
      default: if(/^Digit[1-8]$/.test(e.code))jump(+e.key-1);
    }
  });
  selectSpot(index);
}
function fail(error){
  console.error(error);
  $('message').textContent=/context|WebGL|纹理|硬件加速/i.test(error.message) ? '此设备无法启动 3D，可直接观看短片' : '加载未完成，请重试或观看短片';
  $('loader').hidden=false;$('loader').style.opacity=1;$('loader').style.pointerEvents='auto';
  $('retry').hidden=false;
  $('retry').onclick=()=>location.reload();
}
async function boot(){
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();fail(Error('图形设备连接已中断，请重新载入。'))});
  pipeline=new Pipeline(canvas,opts);
  await pipeline.init((progress,message)=>{
    $('line').firstElementChild.style.width=100*progress+'%';
    $('message').textContent=message;
  });
  controls();
  update(.016);
  $('line').firstElementChild.style.width='100%';
  $('hud').hidden=false;ready=true;
  $('loader').style.opacity=0;$('loader').style.pointerEvents='none';
  setTimeout(()=>{if($('retry').hidden)$('loader').hidden=true},960);
  let last=now();
  function frame(){
    const next=now(),dt=clamp(next-last,.001,.083);
    last=next;
    if(!document.hidden)update(dt);
    requestAnimationFrame(frame);
  }
  if(test) {
    window.scene=pipeline;
    window.paint=(i,adj={})=>{
      pipeline.first=true;
      for(let j=0;j<12;j++)pipeline.draw({...shots[i],...adj},.016);
      return canvas.toDataURL('image/jpeg',.96);
    };
    window.ready=true;
  }else requestAnimationFrame(frame);
}
boot().catch(fail);
