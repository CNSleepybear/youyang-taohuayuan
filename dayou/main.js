import {Pipeline} from './render.js';
import {track,routeStart,routeEnd,shots,ground} from './route.js';
import {landmarks,pastZone,bijin,alley,teaDoor,bazaarDoor,memorySpot,printView,printAspect,
  riverView,riverAspect,riverReturn,gate,gateAspect,gateViews,nearGate,inTown,lateral} from '../town/plan.js';
import {fieldViews,fieldIndex,fieldNearby,fieldReturn} from '../town/field-views.js';
import {routes,nearestRoute,nearestLandmark,cityHeading,guideStep} from '../town/journey.js';
import {bijinWalk} from '../town/bijin-walk.js';
import {nanmenWalk} from '../town/nanmen-walk.js';
import {quayWalk} from '../town/quay-walk.js';
import {houseView,rowLots} from '../town/hejie-plan.js';
import {overpassView,stairDoor} from '../town/overpass.js';
import {deckPlan,flyovers} from '../town/overpass-plan.js';
import {Guide,locationName} from '../town/guide.js';
import {reconnect} from '../town/rejoin.js';
import {Walker} from './walk.js';
import {clamp,mix,smooth} from './mesh.js';
import {Ambience} from './sound.js';

const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search),test=params.has('test');
const mobile=matchMedia('(pointer:coarse)').matches, reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const defaults={weather:'day',quality:mobile?'low':'high',ev:0,gi:true,torch:false,air:true,mist:1,fov:0,motion:false,sensitivity:1,volume:70};
const opts={...defaults},audio=new Ambience();
if(['rain','blue'].includes(params.get('weather')))opts.weather=params.get('weather');
if(['low','high','ultra'].includes(params.get('q')))opts.quality=params.get('q');
const canvas=$('world'),body=document.body,keys=new Set();
const squareIndex=landmarks.length,points=landmarks.concat(shots),homeIndex=landmarks.findIndex(p=>p.name==='河街');
let routeId=Object.hasOwn(routes,params.get('route'))?params.get('route'):'town';
const rail=()=>routes[routeId];
const overpass=overpassView(params.get('spot'),params.get('entry'));
const deepLink=overpass||[teaDoor,bazaarDoor,memorySpot].find(p=>p.name===params.get('spot'));
const requested=points.findIndex(p=>p.name===(deepLink===teaDoor?alley.name:deepLink===bazaarDoor?'碧津桥':params.get('spot')));
const where=p=>p.overlook?routeEnd:rail().project(p);
let guide,link=null;
const axes={x:0,y:0};
let lastView, pipeline,ready=false,transitioning=false,mode='cover',index=overpass?nearestLandmark(overpass):requested<0?homeIndex:requested;
let pose={...(deepLink||points[index])},distance=where(pose),speed=1,bob=0,t=0,drive=0;
const requestedWalk=[bijinWalk,nanmenWalk,quayWalk].find(w=>w.id===params.get('walk'));
let localRoute=requestedWalk||bijinWalk;
const localStop=/^[1-9]$/.test(params.get('stop'))?localRoute.stops[+params.get('stop')-1]:null;
let localTime=requestedWalk&&params.get('year')!=='1983'?(localStop?.time??0):null;
if(localTime!==null){
  pose=localRoute.view(localTime);index=nearestLandmark(pose);distance=where(pose);
}
if(!overpass&&params.get('year')==='1983'&&pastZone(pose.s)){
  if(index===homeIndex)pose={...memorySpot};
  pose.past=true;distance=where(pose);
}
let printReturn=null;
const house=houseView(params.get('house'),params.get('side'));
if(house){
  localTime=null;pose=house;index=nearestLandmark(pose);distance=where(pose);
}
if(['1983','today'].includes(params.get('photo'))){
  localTime=null;index=homeIndex;
  pose={...printView,past:params.get('photo')==='1983'};distance=where(pose);
}
if(['winter','summer'].includes(params.get('photo'))){
  localTime=null;index=homeIndex;
  pose={...riverView,frost:params.get('photo')==='winter'};distance=where(pose);
}
const gateIndex=landmarks.findIndex(p=>p.name==='酉州古城');
if(Object.hasOwn(gateViews,params.get('photo'))){
  localTime=null;index=gateIndex;
  pose={...gateViews[params.get('photo')]};distance=where(pose);
}
if(Object.hasOwn(fieldViews,params.get('photo'))){
  localTime=null;pose={...fieldViews[params.get('photo')]};
  index=fieldIndex(pose);distance=where(pose);
}
const walker=new Walker(pose);
const locked=()=>document.pointerLockElement===canvas;
let unlockedAt=-10,soundChosen=false;
let gazeX=0,gazeY=0,drag=null,stick=null,toastTimer,explicitHide=false,lastInteraction=0;
let loadingCave=false,preloadAttempted=false,deviceLost=false;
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
  walker.reset(pose);
  $('joystick').firstElementChild.style.transform='';
  stick=drag=null;
}
function selectSpot(i){
  index=i;
  $('placeName').textContent=points[i].name;
  $('current').textContent=pad(i);$('spot').textContent=points[i].name;
  guide.select(i);
}
function mapToggle(){
  if(locked())document.exitPointerLock();
  stopInput();
  const open=$('stops').hidden;
  closePanels();
  if(open){
    explicitHide=false;
    wake();
    guide.reveal(pose,localTime!==null?localRoute.id:routeId);
  }
}
function reframe(){
  const leave=!!pose.album;
  const portal=nearGate(pose.s),field=fieldNearby(pose);
  if(!leave&&!pastZone(pose.s)&&!portal&&!field){show('在碧津桥、古城南门和雅浦泉附近可切换实拍构图');return}
  if(locked())document.exitPointerLock();
  // Remember a walkable location instead of projecting the high camera
  // onto the river. A shop or bridge pillar may exist in only one era.
  const back=printReturn&&inTown(lateral(printReturn),printReturn.s,pose.past)?
    printReturn:field?fieldReturn(field):portal?{x:pose.x,s:pose.s,y:ground(pose.s,pose.x)+1.58,yaw:pose.yaw,pitch:pose.pitch,
      town:true,fov:57}:pose.riverLens?riverReturn:memorySpot;
  const lens=field?field:portal?gateViews[pose.s>gate.s?'gate-back':'gate']:printView;
  const dest=leave?{...back,past:pose.past}:{...lens};
  pipeline.town.warm(dest,opts.quality);
  transition(()=>{
    if(!leave){
      if(localTime!==null)setMode('free');
      printReturn=pose.deck?null:{...pose};
    }
    pose=dest;distance=where(pose);selectSpot(pose.fieldLens?fieldIndex(pose):pose.gateLens?gateIndex:nearestLandmark(pose));
    setMode('free');
    if((field||portal)&&!leave&&mobile)return;
    show(leave?'已回到步行视角':field?'实拍构图推演 · R 恢复构图，B 返回':portal?'南门对照 · V 切换内外，R 恢复构图，B 返回':
      mobile?'按旧照构图推演 · 轻触年份切换今昔':'旧照机位 · 按 T 切换今昔，R 恢复构图，移动返回',3400);
  });
}
function changePrint(){
  if(pose.house&&!pose.past)return openHouse(pose.house,pose.side==='lane'?'bank':'lane');
  if(!pose.album||pose.fieldLens)return;
  const target=pose.gateLens?gateViews[pose.gateLens==='gate'?'gate-back':'gate']:pose.riverLens?printView:riverView;
  pipeline.town.warm(target,opts.quality);
  transition(()=>{
    pose={...target};distance=where(pose);selectSpot(pose.gateLens?gateIndex:homeIndex);setMode('free');
    if(!pose.gateLens)show(pose.riverLens?'沿河远望 · 雪后与绿叶同机位对照':'碧津桥 · 1983 年旧照构图推演',2700);
  });
}
function changeYear(travel=false){
  if(!travel&&pose.fieldLens){show(pose.stop+' · 可在设置里切换天气');return}
  if(!travel&&pose.gateLens){show('南门只提供今日街景 · 可在设置里切换天气');return}
  if(!travel&&pose.riverLens){
    transition(()=>{
      pose.frost=!pose.frost;
      show(pose.frost?'雪后 · 季节推演':'绿叶 · 同机位',1900);
      wake();
    });
    return;
  }
  if(travel||!pastZone(pose.s)){
    pipeline.town.warm(memorySpot,opts.quality);
    if(!soundChosen)sound(true);
    transition(()=>{
      pose={...memorySpot};
      distance=where(pose);selectSpot(homeIndex);setMode('free');
      show('碧津桥 · 1983 年旧照想象复原',3100);
    });
    return;
  }
  pipeline.town.warm({...pose,past:!pose.past},opts.quality);
  transition(()=>{
    if(pose.deck&& !pose.past){
      show('请下桥后再切换年代');
      return;
    }
    if(!pose.album&&!inTown(lateral(pose),pose.s,!pose.past)){
      show('另一年代这里有遮挡，请移到路边再切换');
      return;
    }
    if(localTime!==null)setMode('free');
    if(pose.house)leaveHouse();
    pose.past=!pose.past;
    if(!pose.album)pose.y=ground(pose.s,pose.x,pose.past)+1.58;
    if(mode==='auto')setMode('pause');
    show(pose.past?'碧津桥 · 1983 年旧照想象复原':'碧津桥 · 今日',2550);
    wake();
  });
}
function setMode(next){
  if(next!=='free'&&pose.house)leaveHouse();
  if(!pose.album)printReturn=null;
  const ratio=pose.album?(pose.aspect??(pose.gateLens?gateAspect:pose.riverLens?riverAspect:printAspect)):0;
  if(ratio!==pipeline.frameAspect){
    body.classList.toggle('album',!!pose.album);
    pipeline.resize(ratio);
  }
  if(next==='cover'||next==='free')link=null;
  if(localTime!==null&&(next==='cover'||next==='free')){
    localTime=null;
    delete pose.localWalk;delete pose.stage;delete pose.walked;
    $('count').textContent=points.length;
    selectSpot(index);
    distance=where(pose);
  }
  mode=next;
  if(mode!=='free'&&locked())document.exitPointerLock();
  walker.reset(pose);
  body.dataset.mode=mode;
  explicitHide=false;
  $('joystick').hidden=mode!=='free'||!mobile;
  $('toggle').title=mode==='auto'?'暂停行走':'自动行走';
  $('toggle').setAttribute('aria-label',$('toggle').title);
  icon('toggle',mode==='auto'?'pause':'play');
  $('state').textContent=mode==='auto'?(localTime===null?'自动漫游':localRoute.name):mode==='free'?'自由漫游':'已暂停';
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
function jump(i,cover=mode==='cover',target=null){
  pipeline.town.warm(target||points[(i+points.length)%points.length],opts.quality);
  transition(()=>{
    printReturn=null;
    selectSpot((i+points.length)%points.length);
    pose={...(target||points[index])};distance=where(pose);
    setMode(cover?'cover':'free');
    if(!cover&&!pose.house)show(pose.overlook?'俯瞰美池 · 移动返回池边':pose.name===alley.name?'西山沟 · 左侧的酉州茶馆可以进去':pose.name,2500);
  });
}
function openHouse(code,side){
  const view=houseView(code,side);
  if(view)jump(nearestLandmark(view),false,view);
}
function openBridge(name,entry){
  const target=overpassView(name,entry);
  if(target)jump(nearestLandmark(target),false,target);
}
function leaveHouse(){
  delete pose.house;delete pose.side;pose.tele=true;
}
function walk(){
  if(mode!=='free'){
    if(!soundChosen)sound(true);
    setMode('free');
    if(pose.overlook)show('拖动环顾 · 移动返回池边');
    else show(mobile?'左侧摇杆行走 · 右侧滑动环顾':'W A S D 行走　·　点击画面锁定鼠标　·　Esc 释放',3800);
  }
}
function go(i=-1,route=routeId){
  pipeline.town.warm(i<0?routes[route].view(routes[route].start):points[i],opts.quality);
  if(!soundChosen)sound(true);
  transition(()=>{
    if(localTime!==null)setMode('free');
    link=null;
    routeId=route;
    distance=i<0?rail().start:points[i].s;
    pose=rail().view(distance);
    selectSpot(i<0?0:i);
    setMode('auto');
    show(mobile?'滑动环顾 · 轻触暂停键停下':'拖动环顾　·　空格暂停　·　按 W 接管行走',3400);
  });
}
function seekLocal(time){
  localTime=clamp(time,0,localRoute.duration);
  pose=localRoute.view(localTime);
  distance=where(pose);
  gazeX=gazeY=0;
  pipeline.first=true;
  selectSpot(nearestLandmark(pose));
  updateNavigation();
}
function startLocal(route){
  pipeline.town.warm(route.view(0),opts.quality);
  if(!soundChosen)sound(true);
  transition(()=>{
    link=null;printReturn=null;localRoute=route;seekLocal(0);setMode('auto');
    show(route.intro+(mobile?'':' · H 隐藏界面'));
  });
}
function stepSpot(delta){
  if(pose.flyover){
    const i=(deckPlan(pose.flyover).id+delta+flyovers.length)%flyovers.length;
    return openBridge(deckPlan(flyovers[i]).name,stairDoor(pose)?.entry);
  }
  if(pose.house&&!pose.past){
    const i=rowLots.findIndex(lot=>lot.code===pose.house);
    return openHouse(rowLots[(i+delta+rowLots.length)%rowLots.length].code,pose.side);
  }
  if(localTime===null)return jump(index+delta);
  const stops=localRoute.stops;
  const target=stops[(pose.stage+delta+stops.length)%stops.length];
  pipeline.town.warm(localRoute.view(target.time),opts.quality);
  transition(()=>seekLocal(target.time));
}
function toggleWalk(){
  if(pose.album)return reframe();
  if(localTime!==null){
    const quiet=explicitHide,dx=gazeX,dy=gazeY;
    setMode(mode==='auto'?'pause':'auto');
    gazeX=dx;gazeY=dy;
    if(quiet){explicitHide=true;body.classList.add('quiet')}
    return;
  }
  if(pose.overlook)return jump(points.length-2,false);
  if(mode==='cover'||distance>=routeEnd-.01)return go();
  if(mode==='auto'){setMode('pause');return}
  if(mode==='free'){
    routeId=nearestRoute(pose,routeId);
    distance=where(pose);
    link=reconnect(pose,rail());
    if(link===false){
      show('前面有遮挡，走到路口可接续导览');
      return;
    }
  }
  setMode('auto');
}
function updateNavigation(){
  if(pose.past&&!pastZone(pose.s)){
    pose.past=false;pipeline.first=true;
    show('已走出碧津桥旧景 · 回到今天');
  }
  const year=$('then');
  year.hidden=!!pose.fieldLens||!!pose.gateLens||!pose.album&&!pastZone(pose.s);
  const active=pose.riverLens?pose.frost:!!pose.past;
  const other=pose.riverLens?(pose.frost?'看绿叶':'看雪后'):(pose.past?'回到今天':'回到 1983');
  if(year.lastElementChild.textContent!==other||year.getAttribute('aria-pressed')!==String(active)){
    year.setAttribute('aria-pressed',String(active));
    year.lastElementChild.textContent=other;
    year.title=(pose.riverLens?'切换积雪和绿叶':'切换今昔')+' (T)';
  }
  const lens=$('lensChange');
  lens.hidden=!pose.album||!!pose.fieldLens;
  const nextLens=pose.gateLens?(pose.gateLens==='gate'?'广场回望':'城外对照'):pose.riverLens?'旧影机位':'沿河雪景';
  if(!lens.hidden&&lens.textContent!==nextLens){
    lens.textContent=nextLens;
    lens.title=pose.gateLens?'切换南门内外机位 (V)':'切换旧影和雪景机位 (V)';
  }
  const facade=$('houseSide'),inRow=!!pose.house&&!pose.past;
  facade.hidden=!inRow;
  if(inRow){
    const otherSide=pose.side==='lane'?'看临水面':'看内街';
    if(facade.textContent!==otherSide)facade.textContent=otherSide;
  }
  if(!inRow&&body.classList.contains('house')){
    body.classList.remove('house');
    $('count').textContent=points.length;
    selectSpot(index);
  }
  if(pose.flyover&&(mode!=='free'||pose.past||!pose.deck&&!stairDoor(pose)))delete pose.flyover;
  if(!pose.flyover&&body.classList.contains('flyover')){
    body.classList.remove('flyover');
    $('count').textContent=points.length;
    selectSpot(index);
  }
  const frame=$('reframe');
  const portal=nearGate(pose.s),field=fieldNearby(pose);
  frame.hidden=!pose.past&&!pose.album&&!portal&&!field;
  const frameText=pose.album?'回到步道':field?field.button:portal?'南门对照':'旧照机位';
  if(frame.getAttribute('aria-pressed')!==String(!!pose.album)||frame.lastElementChild.textContent!==frameText){
    frame.setAttribute('aria-pressed',String(!!pose.album));
    frame.lastElementChild.textContent=frameText;
    frame.title=field?'切换'+field.stop+'实拍构图和步行视角 (B)':portal?'切换南门对照和步行视角 (B)':'切换旧照机位和步行视角 (B)';
    icon('reframe',pose.album?'back':'camera');
  }
  const label=pose.fieldLens||pose.gateLens?pose.name:pose.riverLens?(pose.frost?'碧津桥 · 雪后推演':'碧津桥 · 绿叶时节'):
    pose.album?(pose.past?'碧津桥 · 1983 年旧影推演':'碧津桥 · 今日同机位'):
    pose.house&&!pose.past?pose.name:
    localTime===null?locationName(pose):localRoute.stops[pose.stage].name;
  $('location').hidden=mode==='cover'||!label;
  if(label&&$('location').lastElementChild.textContent!==label)$('location').lastElementChild.textContent=label;
  if(mode==='cover')return;
  const seek=$('seek'),start=localTime===null?rail().start:0;
  const end=localTime===null?routeEnd:localRoute.duration,pos=localTime??distance;
  if(+seek.min!==start)seek.min=start;
  if(+seek.max!==end)seek.max=end;
  seek.value=pos;
  seek.style.setProperty('--progress',100*(pos-start)/(end-start)+'%');
  if(pose.flyover){
    const {id,name}=deckPlan(pose.flyover);
    if(!body.classList.contains('flyover')||$('spot').textContent!==name||$('current').textContent!==pad(id)){
      body.classList.add('flyover');
      $('spot').textContent=name;
      $('current').textContent=pad(id);
      $('count').textContent=pad(flyovers.length-1);
    }
    return;
  }
  if(inRow){
    const side=pose.side==='lane'?'河街内街':'河街临水面';
    if($('spot').textContent!==side||$('current').textContent!==pose.house.slice(1)){
      body.classList.add('house');
      $('spot').textContent=side;
      $('current').textContent=pose.house.slice(1);
      $('count').textContent=rowLots.length;
    }
    return;
  }
  if(localTime!==null){
    const near=nearestLandmark(pose);
    if(near!==index){index=near;guide.select(index)}
    if($('spot').textContent!==label){
      $('spot').textContent=label;$('current').textContent=pad(pose.stage);
      $('count').textContent=pad(localRoute.stops.length-1);
    }
    return;
  }
  if(mode==='auto'||mode==='free'){
    let closest=squareIndex;
    if(pose.fieldLens)closest=fieldIndex(pose);
    else if(pose.gateLens)closest=gateIndex;
    else if(pose.s< -166)closest=nearestLandmark(pose);
    else if(pose.overlook)closest=points.length-1;
    else shots.forEach((p,k)=>{
      if(!p.overlook&&Math.abs(p.s-distance)<Math.abs(distance-points[closest].s))closest=squareIndex+k;
    });
    if(closest!==index)selectSpot(closest);
  }
}
function resumeView(){
  if(deviceLost||loadingCave)return;
  $('retry').hidden=$('returnTown').hidden=true;
  $('loader').style.opacity=0;$('loader').style.pointerEvents='none';
  setTimeout(()=>{
    if(!loadingCave&&!deviceLost&&$('retry').hidden)$('loader').hidden=true;
  },960);
  pipeline.first=true;
}
function waitForAssets(message){
  stopInput();
  if(locked())document.exitPointerLock();
  $('message').textContent=message;
  $('loader').hidden=false;$('loader').style.opacity=1;$('loader').style.pointerEvents='auto';
  $('retry').hidden=true;
}
function waitForCave(){
  if(loadingCave)return;
  loadingCave=true;
  waitForAssets('正在加载大酉洞的岩层与灯光');
  $('returnTown').hidden=false;
  const leave=()=>{
    if(deviceLost)return;
    loadingCave=false;
    pose={...points[homeIndex]};
    distance=where(pose);setMode('cover');selectSpot(homeIndex);
    resumeView();
  };
  const attempt=()=>{
    $('retry').hidden=true;
    $('message').textContent='正在加载大酉洞的岩层与灯光';
    pipeline.loadCave().then(()=>{
      if(!loadingCave)return;
      loadingCave=false;
      resumeView();
    }).catch(()=>{
      if(!loadingCave||deviceLost)return;
      $('message').textContent='洞内素材未能加载，请检查连接后重试';
      $('retry').textContent='重试加载';$('retry').hidden=false;
      $('retry').onclick=attempt;
    });
  };
  $('returnTown').onclick=leave;
  attempt();
}
function update(dt){
  if(loadingCave||deviceLost)return;
  if(!pipeline.caveReady&&pose.s> -340){waitForCave();return}
  if(!pipeline.caveReady&&!preloadAttempted&&pose.s> -640){
    preloadAttempted=true;
    // Crossing the approach again or pressing retry can request any files
    // missed by this speculative load. Never block the current city view.
    pipeline.loadCave().catch(()=>{});
  }
  t+=dt;
  const hit=code=>+keys.has(code);
  let moving=0;
  const panel=!$('panel').hidden||!$('stops').hidden;
  if(!transitioning&&!panel){
    if(mode==='auto'&&localTime!==null){
      const next=Math.min(localRoute.duration,localTime+dt*speed);
      const target=localRoute.view(next);
      // A car already entering the crossing goes first. Neither paused
      // time nor waiting for traffic is counted as walking distance.
      const life=pipeline.town.life;
      if(localRoute===bijinWalk?life.walkClear(target):life.guideClear(pose,target)){
        moving=(target.walked-pose.walked)/dt;
        localTime=next;
        if(!drag&&now()-lastInteraction>1.6){
          gazeX*=Math.exp(-dt*1.47);gazeY*=Math.exp(-dt*1.47);
        }
        target.yaw+=gazeX;target.pitch+=gazeY;
        pose=target;
        distance=where(pose);
      }
      if(localTime>=localRoute.duration){
        const quiet=explicitHide;
        setMode('free');
        if(quiet){explicitHide=true;body.classList.add('quiet')}
        else show(localRoute.end+' · 可自由漫游或接回长线导览');
      }
    }else if(mode==='auto'){
      const slow=.67+.33*smooth(0,10,Math.abs(distance-125));
      const cruise=1+.24*smooth(-159,-242,pose.s);
      let delta=dt*speed*2.36*slow*cruise;
      const joining=!!link;
      let aim,next;
      if(link){
        const heading=link.view(link.travel).yaw-pose.yaw;
        const turn=Math.abs(Math.atan2(Math.sin(heading),Math.cos(heading)));
        delta=Math.min(delta,dt*3.68)*mix(1,.035,smooth(.56,1.58,turn));
        next=Math.min(link.length,link.travel+delta);
        aim=link.view(next);
      }else{
        next=Math.min(routeEnd,distance+delta);
        aim=rail().view(next);
      }
      const step=guideStep(pose,aim,dt,speed,joining);
      if(!pipeline.town.life.guideClear(pose,step)){
        delta=0;
        aim=link?link.view(link.travel):rail().view(distance);
      }else if(link){
        link.travel=next;
        distance=mix(link.d0,link.d1,link.travel/link.length);
        if(link.travel>=link.length)link=null;
      }else distance=next;
      moving=delta/dt;
      const k=1-Math.exp(-dt*5.2);
      if(!drag&&now()-lastInteraction>1.6){
        gazeX*=Math.exp(-dt*1.47);
        gazeY*=Math.exp(-dt*1.47);
      }
      aim.yaw+=gazeX;aim.pitch+=gazeY;
      const da=aim.yaw-pose.yaw;
      aim.yaw=pose.yaw+Math.atan2(Math.sin(da),Math.cos(da));
      if(delta>0)Object.assign(pose,step);
      for(const key of ['y','fov','pitch'])pose[key]=mix(pose[key],aim[key],k);
      const maxTurn=(joining?1.94:2.3+speed*.23)*dt;
      pose.yaw+=clamp((aim.yaw-pose.yaw)*k,-maxTurn,maxTurn);
      if(distance>=routeEnd){
        // Settle the remaining camera lag before free mode reprojects its pose.
        pose.s=aim.s;pose.x=aim.x;pose.y=aim.y;
        setMode('free');
        show('已抵达美池　·　可自由环顾或原路返回',4400);
      }
    }
    if(mode==='free'){
      walker.look((hit('ArrowRight')-hit('ArrowLeft'))*dt*1.55,(hit('ArrowDown')-hit('ArrowUp'))*dt*1.17);
      const side=hit('KeyD')-hit('KeyA')+axes.x,forward=hit('KeyW')-hit('KeyS')-axes.y;
      if(pose.album&&Math.hypot(side,forward)>.02){reframe();return}
      if(pose.overlook&&Math.hypot(side,forward)>.02){jump(points.length-2,false);return}
      moving=walker.step(pose,dt,side,forward,hit('ShiftLeft')||hit('ShiftRight'))/dt;
      if(pose.house&&walker.walking)leaveHouse();
      if(pose.tele&&walker.walking){
        pose.fov=mix(pose.fov,58,1-Math.exp(-dt*3.1));
        if(pose.fov>57.99)pose.tele=false;
      }
      if(!pose.overlook)distance=where(pose);
    }
  }
  drive=mix(drive,clamp(moving/2),1-Math.exp(-dt*7));
  bob+=dt*Math.min(3.2,moving)*3.63;
  audio.update(pose,Math.min(moving,3.8),dt,pipeline.town.nearestCar,pose.riverLens?'day':opts.weather,pipeline.t+dt);
  updateNavigation();
  if(mode!=='cover'&&!drag&&!stick&&!panel&&!mobile&&now()-lastInteraction>3.45)body.classList.add('quiet');
  const camera={...pose};
  const walking=opts.motion?drive*(mode==='auto'?.38:1):0;
  camera.y+=.014*walking*Math.cos(bob*2);
  camera.x+=.019*walking*Math.sin(bob);
  camera.roll=pose.roll||0;
  if(mode==='cover'&&!reduced){
    camera.yaw+=.008*Math.sin(t*.215);
    camera.pitch+=.0035*Math.sin(t*.347);
    camera.y+=.015*Math.cos(t*.41);
  }
  if(mode==='cover'){
    const portrait=innerWidth/innerHeight<.86;
    if(index===homeIndex&&!pose.tele){
      camera.yaw+=portrait?.046:-.145;camera.pitch+=portrait?-.058:.012;
    }
    if(portrait)camera.yaw+=index-squareIndex===6?.151:index-squareIndex===5?.081:index-squareIndex===4?-.036:0;
  }
  lastView=camera;
  pipeline.draw(camera,dt);
}
function torch(){
  opts.torch=!opts.torch;
  $('flash').setAttribute('aria-pressed',opts.torch);
  show(opts.torch?'已开启手电筒':'已关闭手电筒',1000);
}
async function sound(automatic=false){
  soundChosen=true;
  try {
    let active=await audio.toggle();
    icon('sound',active?'soundOn':'soundOff');
    $('sound').setAttribute('aria-pressed',active);
    $('sound').title=active?'关闭环境声 (M)':'开启环境声 (M)';
    if(!automatic)show(active?'已开启环境声':'已关闭环境声',1200);
  }catch{show('当前浏览器无法开启声音')}
}
function snapshot(){
  pipeline.draw(lastView||pose,0);
  canvas.toBlob(blob=>{
    if(!blob)return show('浏览器无法保存画面');
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);
    const subject=pose.riverLens?'碧津桥-'+(pose.frost?'沿河雪景':'绿叶时节'):
      pose.fieldLens||pose.gateLens?pose.name:pose.album?'碧津桥-旧照机位':pose.house?pose.name:pose.deck||stairDoor(pose)?locationName(pose):points[index].name;
    a.download='酉阳-'+subject+(pose.past?'-1983':'')+'-'+Date.now()+'.jpg';
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000);
    show('已保存 '+canvas.width+' × '+canvas.height+' 照片',1700);
  },'image/jpeg',.97);
}
function configure(){
  const fmt={ev:x=>(x>0?'+':'')+x.toFixed(1)+' EV',mist:x=>Math.round(x*100)+'%',fov:x=>(x>0?'+':'')+x+'°',sensitivity:x=>x.toFixed(1)+'×',volume:x=>x+'%'};
  for(const key of ['quality','weather','ev','mist','fov','gi','air','motion','sensitivity','volume']){
    const el=$(key);
    if(el.type==='checkbox')el.checked=opts[key];else el.value=opts[key];
    const label=()=>{if(fmt[key])el.previousElementSibling.textContent=fmt[key](opts[key])};
    label();
    el.oninput=()=>{
      opts[key]=el.type==='checkbox'?el.checked:el.tagName==='SELECT'?el.value:+el.value;
      label();if(key==='quality')pipeline.resize();
      if(key==='weather')pipeline.first=true;
      if(key==='volume')audio.setVolume(opts.volume);
    };
  }
  $('flash').setAttribute('aria-pressed',opts.torch);
  audio.setVolume(opts.volume);
}
function controls(){
  configure();
  $('start').onclick=()=>go();
  $('bijinGuide').onclick=$('bijinStart').onclick=()=>startLocal(bijinWalk);
  $('nanmenGuide').onclick=()=>startLocal(nanmenWalk);
  $('quayGuide').onclick=()=>startLocal(quayWalk);
  $('squareStart').onclick=()=>go(squareIndex);
  $('caveStart').onclick=()=>go(squareIndex+2);
  $('home').onclick=()=>jump(homeIndex,true);
  $('then').onclick=()=>changeYear();
  $('reframe').onclick=reframe;
  $('lensChange').onclick=changePrint;
  $('houseSide').onclick=changePrint;
  $('explore').onclick=walk;
  $('toggle').onclick=toggleWalk;
  $('speed').onclick=()=>{
    speed=({1:1.5,1.5:2,2:4,4:8,8:.65})[speed]||1;
    $('speed').textContent=speed+'×';canvas.focus();
  };
  $('seek').min=rail().start;$('seek').max=routeEnd;
  $('seek').onchange=()=>canvas.focus();
  $('seek').oninput=e=>{
    // Dragging supersedes the destination of a previous guide selection.
    // Keep the live cache but let the workers prepare the next street now.
    if(pipeline.town.destination)pipeline.town.cancelWarm();
    if(localTime!==null){seekLocal(+e.target.value);wake();return}
    link=null;
    distance=+e.target.value;
    pose=rail().view(distance);pipeline.first=true;
    if(mode!=='auto')setMode('free');
    wake();
  };
  $('prev').onclick=()=>stepSpot(-1);
  $('next').onclick=()=>stepSpot(1);
  $('station').onclick=mapToggle;
  $('teaStart').onclick=()=>{
    if(!soundChosen)sound(true);
    jump(landmarks.findIndex(p=>p.name===alley.name),false,teaDoor);
  };
  $('bazaarStart').onclick=()=>{
    if(!soundChosen)sound(true);
    jump(landmarks.findIndex(p=>p.name==='碧津桥'),false,bazaarDoor);
  };
  $('winterStart').onclick=()=>jump(homeIndex,false,riverView);
  $('houseStart').onclick=()=>openHouse(rowLots[0].code,'bank');
  guide=new Guide(points,i=>{
    if(!soundChosen)sound(true);
    jump(i,false);
  },id=>go(-1,id),closePanels,()=>changeYear(true),openHouse,openBridge);
  $('photo').onclick=$('snap').onclick=snapshot;
  $('flash').onclick=torch;
  $('sound').onclick=()=>sound();
  $('settings').onclick=()=>{
    const open=$('panel').hidden;
    $('notice').classList.remove('show');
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
  window.addEventListener('resize',()=>{if(!deviceLost)pipeline.resize()});
  document.addEventListener('visibilitychange',()=>{stopInput();audio.mute(document.hidden);pipeline.first=true});
  window.addEventListener('blur',()=>{stopInput();audio.mute(true)});
  window.addEventListener('focus',()=>audio.mute(document.hidden));
  window.addEventListener('pointermove',()=>{if(!locked())wake()},{passive:true});
  document.addEventListener('pointerdown',e=>{
    wake();
    if(!e.target.closest('#panel,#settings,#station,#stops'))closePanels();
  });
  function look(dx,dy,scale){
    const x=dx*scale*opts.sensitivity,y=dy*scale*opts.sensitivity;
    if(mode==='auto'||mode==='pause'&&localTime!==null){
      gazeX=clamp(gazeX+x,-2.96,2.96);gazeY=clamp(gazeY-y,-1.35,1.19);
      if(mode==='pause'){
        const target=localRoute.view(localTime);
        pose.yaw=target.yaw+gazeX;pose.pitch=target.pitch+gazeY;
      }
    }else walker.look(x,y);
  }
  document.addEventListener('pointerlockchange',()=>{
    drag=null;
    if(!locked()){stopInput();unlockedAt=now();wake()}
    else show('Esc 释放鼠标　·　R 面向前路',1900);
  });
  document.addEventListener('mousemove',e=>{
    if(locked()&&mode==='free'&&!transitioning)look(clamp(e.movementX,-320,320),clamp(e.movementY,-320,320),.00195);
  });
  canvas.onpointerdown=e=>{
    if(explicitHide&&e.pointerType==='touch'){explicitHide=false;wake()}
    if(locked())return;
    if(drag||transitioning||e.button!==0)return;
    drag={x:e.clientX,y:e.clientY,id:e.pointerId,travel:0};
    canvas.setPointerCapture(e.pointerId);
    canvas.focus();
  };
  canvas.onpointermove=e=>{
    if(e.pointerId!==drag?.id)return;
    const x=e.clientX-drag.x,y=e.clientY-drag.y;
    drag.travel+=Math.abs(x)+Math.abs(y);
    if(mode==='cover'&&drag.travel<4)return;
    if(mode==='cover'||mode==='pause'&&localTime===null)walk();
    look(x,y,e.pointerType==='touch'?2.45/Math.min(innerWidth,innerHeight):.0031);
    drag.x=e.clientX;drag.y=e.clientY;
  };
  canvas.onpointerup=async e=>{
    if(e.pointerId!==drag?.id||drag.travel>=4||mode!=='free'||e.pointerType!=='mouse'||!canvas.requestPointerLock)return;
    try{await canvas.requestPointerLock()}catch{show('可按住鼠标拖动环顾')}
  };
  canvas.onlostpointercapture=e=>{if(e.pointerId===drag?.id)drag=null;wake()};
  const joystick=$('joystick');
  joystick.onpointerdown=e=>{
    if(stick!==null)return;
    stick=e.pointerId;joystick.setPointerCapture(stick);joystick.onpointermove(e);
  };
  joystick.onpointermove=e=>{
    if(stick!==e.pointerId)return;
    const rect=joystick.getBoundingClientRect();
    const x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2;
    const len=Math.hypot(x,y),scale=clamp((len-6)/29)/Math.max(len,1);
    axes.x=x*scale;axes.y=y*scale;
    joystick.firstElementChild.style.transform='translate('+axes.x*31+'px,'+axes.y*31+'px)';
  };
  joystick.onlostpointercapture=()=>{stick=null;axes.x=axes.y=0;joystick.firstElementChild.style.transform=''};
  document.addEventListener('keyup',e=>keys.delete(e.code));
  document.addEventListener('keydown',e=>{
    if(loadingCave||deviceLost||transitioning||e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.keyCode===229)return;
    if(e.target===$('placeQuery')&&e.code!=='Escape')return;
    if(e.code==='Escape'){
      if(locked()){document.exitPointerLock();return}
      if(now()-unlockedAt<.28)return;
      if(!$('stops').hidden&&$('stops').classList.contains('expanded')){guide.zoom(false);return}
      if(!$('panel').hidden||!$('stops').hidden){closePanels();canvas.focus();wake();return}
      if(explicitHide){explicitHide=false;wake();return}
      if(pose.album){reframe();return}
      if(mode!=='cover')jump(homeIndex,true);
      return;
    }
    if(!$('stops').hidden&&e.code==='KeyG'){mapToggle();return}
    if(!$('stops').hidden||!$('panel').hidden||e.target.matches('select')||(e.target.matches('input')&&e.code.startsWith('Arrow')))return;
    if(e.code==='Enter'&&e.target.matches('button'))return;
    if(['KeyA','KeyD','KeyS','KeyW','ArrowUp','ArrowLeft','ArrowRight','ArrowDown','ShiftLeft','ShiftRight'].includes(e.code)){
      e.preventDefault();
      if(!e.repeat&&e.code!=='ShiftLeft'&&e.code!=='ShiftRight')walk();
      keys.add(e.code);return;
    }
    if(e.repeat)return;
    wake();
    switch(e.code){
      case 'KeyG':mapToggle();break;
      case 'KeyT':changeYear();break;
      case 'KeyB':reframe();break;
      case 'KeyV':changePrint();break;
      case 'KeyR':
        if(mode==='free'){
          if(pose.house&&!pose.past){
            Object.assign(pose,houseView(pose.house,pose.side));
            walker.reset(pose);pipeline.first=true;break;
          }
          if(pose.album){
            const lens=pose.fieldLens?fieldViews[pose.fieldLens]:pose.gateLens?gateViews[pose.gateLens]:pose.riverLens?riverView:printView;
            pose.yaw=lens.yaw;pose.pitch=lens.pitch;walker.reset(pose);
            pipeline.first=true;break;
          }
          if(pose.overlook){jump(points.length-2,false);break}
          const door=stairDoor(pose);
          if(door){
            const view=overpassView(door.name,door.entry);
            walker.yaw=pose.yaw+Math.atan2(Math.sin(view.yaw-pose.yaw),Math.cos(view.yaw-pose.yaw));
            walker.pitch=view.pitch;break;
          }
          const aim=track(pose.s);
          const target=track(Math.min(routeEnd,pose.s+5));
          if(pose.s<routeEnd-.1)aim.yaw=Math.atan2(target.x-pose.x,target.s-pose.s);
          if(pose.s<routeStart)aim.yaw=cityHeading(pose);
          walker.yaw=pose.yaw+Math.atan2(Math.sin(aim.yaw-pose.yaw),Math.cos(aim.yaw-pose.yaw));
          walker.pitch=0;
        }
        break;
      case 'Enter':if(mode==='cover')go();break;
      case 'Space':e.preventDefault();toggleWalk();break;
      case 'KeyF':torch();break;
      case 'KeyM':sound();break;
      case 'KeyP':snapshot();break;
      case 'KeyH':explicitHide=!explicitHide;body.classList.toggle('quiet',explicitHide);break;
      default: if(/^Digit[0-9]$/.test(e.code))jump(squareIndex+(+e.code.at(-1)+9)%10);
    }
  });
  selectSpot(index);
  if(deepLink||pose.tele)$('placeName').textContent=pose.name;
}
function fail(error){
  console.error(error);
  $('message').textContent=/context|WebGL|纹理|硬件加速/i.test(error.message) ? '此设备无法启动 3D，可直接观看短片' : '加载未完成，请重试或观看短片';
  $('loader').hidden=false;$('loader').style.opacity=1;$('loader').style.pointerEvents='auto';
  $('retry').hidden=false;
  $('returnTown').hidden=true;
  $('retry').textContent='重新载入';
  $('retry').onclick=()=>location.reload();
}
async function boot(){
  pipeline=new Pipeline(canvas,opts);
  let retryTimer;
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    if(!ready){fail(Error('初始化期间图形设备中断，请重新载入。'));return}
    deviceLost=true;
    audio.mute(true);
    pipeline.releaseContext();
    waitForAssets('正在恢复画面，已保留当前位置');
    $('returnTown').hidden=true;
    retryTimer=setTimeout(()=>{
      if(!deviceLost)return;
      $('message').textContent='图形设备尚未恢复，可继续等待或重新载入';
      $('retry').textContent='重新载入';$('retry').hidden=false;
      $('retry').onclick=()=>location.reload();
    },12000);
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    if(!ready||!deviceLost)return;
    clearTimeout(retryTimer);
    try{
      pipeline.restore();
      deviceLost=false;
      audio.mute(document.hidden);
      if(loadingCave&&!pipeline.caveReady){
        loadingCave=false;
        waitForCave();
      }else resumeView();
    }catch(e){deviceLost=true;fail(e)}
  });
  await pipeline.init((progress,message)=>{
    $('line').firstElementChild.style.width=100*progress+'%';
    $('message').textContent=message;
  },pose,!test||params.has('stream'));
  walker.canStand=(x,s)=>pipeline.town.life.clear(x,s);
  controls();
  if(localTime!==null||pose.album||pose.house||overpass){
    setMode(localTime===null?'free':reduced||localStop?'pause':'auto');
    if(params.get('quiet')==='1'){explicitHide=true;body.classList.add('quiet')}
  }
  update(.016);
  $('line').firstElementChild.style.width='100%';
  $('hud').hidden=false;ready=true;
  resumeView();
  let last=now();
  function frame(){
    const next=now(),dt=clamp(next-last,.001,.083);
    last=next;
    if(!document.hidden)update(dt);
    requestAnimationFrame(frame);
  }
  if(test) {
    window.scene=pipeline;
    window.tourState=()=>({...pose,index,routeId,mode,distance,speed,localTime,localId:localTime===null?null:localRoute.id});
    window.simulate=dt=>{update(dt);return {...pose,mode,distance}};
    window.ambience=audio;
    window.paint=(i,adj={})=>{
      pipeline.first=true;
      const freeze=Number.isFinite(adj.clock);
      if(freeze)pipeline.t=adj.clock;
      for(let j=0;j<12;j++)pipeline.draw({...shots[i],...adj},freeze?0:.016);
      return canvas.toDataURL('image/jpeg',.96);
    };
    window.ready=true;
  }else requestAnimationFrame(frame);
}
boot().catch(fail);
