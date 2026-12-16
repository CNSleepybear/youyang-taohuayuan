import {branches,branchAt,fork,sideD,sideS,sideA} from './branch-plan.js';
import {avenueside} from './avenue-plan.js';
import {atRed} from './hongjun-plan.js';
import {store} from './trading-plan.js';
import {deckPlan,flyovers} from './overpass-plan.js';
import {stairDoors,stairDoor} from './overpass.js';
import {landing,inLanding} from './landing.js';
import {routes} from './journey.js';
import {bijinWalk} from './bijin-walk.js';
import {nanmenWalk} from './nanmen-walk.js';
import {quayWalk} from './quay-walk.js';
import {rowLots} from './hejie-plan.js';
import {crossings,landmarks,bend,lateral,firstTown,streetName,nearestBridge,alley,spring,insideCafe,tea,plaza,inBazaar,hotel,schools} from './plan.js';
import {clamp} from '../dayou/mesh.js';

const $=id=>document.getElementById(id);
const point=(a,s)=>[96+(a+bend(s)*.51)*1.348,78+(-s-173)*.131].map(n=>Number(n.toFixed(2)));
const coord=(a,s)=>point(a,s).join(' ');
const curve=(a,stop)=>'M'+Array.from({length:90},(_,i)=>coord(a,firstTown+(stop-firstTown)*i/89)).join(' L');

function drawMap(points){
  const banks=curve(42,-225);
  const quay='M'+Array.from({length:380},(_,i)=>{
    const s=firstTown+(-225-firstTown)*i/379;
    return coord(inBazaar(s)?22.81:27.55,s);
  }).join(' L');
  const roads=[curve(0,-173),curve(84,-225),quay,curve(56.45,-225)];
  const spurs=branches.map(t=>'M'+coord(t.road,t.s)+' L'+coord(sideA(t,Math.min(32,t.end)),sideS(t,32)));
  const bridges=crossings.map(b=>'M'+coord(0,b.s)+' L'+coord(84,b.s));
  const index=name=>points.findIndex(p=>p.name===name);
  const lines=Object.entries(routes).map(([key,r])=>{
    const line=[];
    for(let d=r.start;d< -140;d+=6){const p=r.at(d);line.push(coord(p.a,p.s))}
    return '<path id="line-'+key+'" class="rail" d="M'+line.join(' L')+'"/>';
  });
  const labels=crossings.map(b=>{
    const [x,y]=point(42,b.s);
    const i=index(b.name);
    return '<g data-pin="'+i+'"><text x="'+x+'" y="'+(y-3.6)+'" class="bridge">'+b.name+'</text></g>';
  }).join('');
  for(const walk of [bijinWalk,nanmenWalk,quayWalk]){
    const local=[];
    for(let t=0;t<=walk.duration;t+=.9){
      const p=walk.view(t);
      local.push(coord(lateral(p),p.s));
    }
    lines.push('<path id="line-'+walk.id+'" class="rail" d="M'+local.join(' L')+'"/>');
  }
  // Independent columns with a minimum line spacing. The marker stays on
  // its street even when we move a label away from a crowded intersection.
  const callouts=(names,west)=>{
    const marks=names.map(n=>{
      const [name,label=name]=n.split('|'),i=index(name);
      const [x,y]=point(west?0:84,points[i].s);
      return {x,y,i,label};
    }).sort((a,b)=>a.y-b.y);
    // At 320 CSS pixels the browser rounds CJK line boxes up to whole
    // pixels. Keep room for the stroke around each touch label too.
    const spacing=20;
    let prev=70;
    for(const m of marks)prev=m.v=Math.max(m.y,prev+spacing);
    let next=503;
    for(const m of marks.reverse())next=m.v=Math.min(m.v,next-spacing);
    return marks.map(({x,y,i,v,label})=>{
      const px=west?Math.max(6+label.length*13,x-10):Math.min(302-label.length*13,x+10);
      const dx=px+(west?4:-4);
      return '<g data-pin="'+i+'"><path class="leader" d="M'+x+' '+y+'L'+dx+' '+v+'"/>'+
        '<circle cx="'+x+'" cy="'+y+'" r="2.4"/><text x="'+px+'" y="'+(v+3.6)+'" text-anchor="'+(west?'end':'start')+'">'+label+'</text></g>';
    }).join('');
  };
  const left=callouts(['酉州古城','邮政局','街心花园','桃花源中学','县人民医院','碧津广场',
    '西山沟','城市便捷酒店|城市便捷','紫园广场','县法院','城南汽车站','民族小学'],true);
  const right=callouts(['城北汽车站','利斯卡尔','渝都百货','实验小学','阳光佳苑','土家八千',
    '伴山华府','盛世华典','东风坝岔口|东风坝','雅浦泉','佳惠生活广场|佳惠广场'],false);
  const springs=[['桃花源广场',63],['大酉洞天',42],['美池',20]].map(([name,y])=>
    '<g data-pin="'+index(name)+'"><text x="106" y="'+y+'">'+name+'</text></g>').join('');
  $('sketch').innerHTML='<svg viewBox="0 0 312 501" aria-label="酉阳老城路线示意图">'+
    '<path class="water" d="'+banks+'"/><path class="roads" d="'+[...roads,...bridges,...spurs].join(' ')+'"/>'+
    '<path class="creek" d="M83 81 Q92 66 82 43 T91 9"/>'+lines.join('')+
    '<path class="north" d="M269 10l5 15-5-2-5 2z"/><text x="263" y="43">北</text>'+
    labels+left+right+springs+
    '<g id="where"><circle r="9" fill="#deb77a" opacity=".21"/><circle r="4" fill="#ffcf80" stroke="#fff5dd" stroke-width="1.4"/><path d="M-4 -7L0 -15 4 -7Z" fill="#ffe7ba" stroke="none"/></g></svg>';
}

// Search is deliberately local. Alternative spellings, local short names
// and the pressable stop numbers are independent of the road geometry.
const aliases={
  佳惠生活广场:'佳惠超市 商场 尚客优 乡村基 观光梯 jiahui jhshgc',
  城市便捷酒店:'城市便捷 重庆酉阳桃花源店 136号 清影 csbj citycomfort',
  西山沟:'西山沟 酉州路 汇升广场 xsg',亚伸广场:'亚申广场 ysgc',
  城南汽车站:'南站 城南车站 客运南站 cnqcz',城北汽车站:'北站 城北车站 客运北站 cbqcz',
  民族小学:'民小 mzxx',实验小学:'实小 syxx',县人民医院:'县医院 rm yy',
  县法院:'人民法院',利斯卡尔:'酒店 lsk',御锦湾酒店:'御景湾 yjw',华淞宾馆:'华松 hs',
  酉州古城:'古城南门 南门 yzgc',桃花源广场:'桃花源景区 游客中心 thy',
  桃花源中学:'桃中',酉州桥:'yzq',碧津桥:'bjq bijin',红军广场:'广场舞 hjgc',
  碧津广场:'bjgc bijin',雅浦泉:'雅蒲泉 古井 ypq',阳光佳苑:'阳光嘉苑',
  街心花园:'街心公园 jxhy',树下棋局:'象棋 下棋',河畔石阶:'鲤鱼桥 凉亭',酉城河春色:'樱花',
  河街烙粉铺:'早饭 早点 绿豆粉 烙粉 早餐',东风坝岔口:'东风坝 dfd'
};
const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/g,'');
const quick=[
  ['bijinGuide','碧津漫步','广场内街 过桥 走桥 六站短线 北门入口 散步'],
  ['nanmenGuide','南门漫步','邮政桥进城 古城南门 七站短线 穿门 广场回望 油茶摊 桃花源广场 散步'],
  ['quayGuide','天桥望河','五站短线 上天桥 停车场 望桥 西岸 树下步道 quay 散步'],
  ['teaStart','酉州茶馆','茶铺 茶楼 喝茶 yzcg'],
  ['bazaarStart','小商品街','市场 街市 xspj'],
  ['memory','1983 年的碧津桥','从前 老桥 旧桥 旧影 今昔 旧照'],
  ['winterStart','沿河雪景','沿河远望 雪后 冬天 绿叶 夏天 季节 碧津桥雪景 winter'],
  ['houseStart','河街逐栋','河街临水面 河街内街 逐栋校对 河街看楼 H01至H13']
];

function directory(guide,points,jump,openHouse,openBridge){
  const places=$('places'),input=$('placeQuery'),panel=$('stops');
  const heads=new Map([[0,'城南'],[points.findIndex(t=>t.name==='紫园广场'),'老城与河街'],
    [points.findIndex(t=>t.name==='桃花源中学'),'城北'],[landmarks.length-1,'桃花源']]);
  const rows=[],titles=[];
  let region;
  for(const [i,p] of points.entries()){
    if(heads.has(i)){
      region=document.createElement('h2');
      region.textContent=heads.get(i);places.append(region);
      titles.push(region);
    }
    const item=document.createElement('button');
    const num=String(i+1).padStart(2,'0');
    item.innerHTML='<small>'+num+'</small>'+p.name;
    item.onclick=()=>jump(i);
    places.append(item);guide.items.push(item);
    rows.push({item,region,num,name:p.name,words:[p.name,...(aliases[p.name]||'').split(' '),region.textContent].map(normalize)});
  }
  const direct=quick.map(([id,name,alt])=>{
    const item=document.createElement('button');
    item.textContent=name;
    item.onclick=()=>$(id).click();
    item.hidden=true;
    $('directPlaces').append(item);
    return {item,words:normalize(name+' '+alt)};
  });
  // H numbers are model segments. Keep them separate from the public
  // stops and from the bare numeric shortcuts used by the long routes.
  const faces=['bank','lane'].map(side=>{
    const item=document.createElement('button');
    item.hidden=true;
    $('directPlaces').append(item);
    item.onclick=()=>openHouse(item.dataset.code,side);
    return {item,side};
  });
  // Show one result per bridge for a general search, then the four
  // entrance choices for a specific name. Do not duplicate school stops.
  const bridges=flyovers.map(f=>{
    const {name}=deckPlan(f);
    const buttons=['',...Object.keys(stairDoors)].map(entry=>{
      const item=document.createElement('button');
      item.hidden=true;
      item.textContent=name+' · '+(stairDoors[entry]||'桥面');
      item.onclick=()=>openBridge(name,entry);
      $('directPlaces').append(item);
      return {item,entry};
    });
    return {name,buttons};
  });
  const filter=()=>{
    const q=normalize(input.value);
    const bridgeQuery=q.replace(/(?:过街|人行)天桥/,'天桥').replace('阳光嘉苑','阳光佳苑')
      .replace('碧津天桥','碧津广场天桥').replace('民小天桥','民族小学天桥')
      .replace('实小天桥','实验小学天桥').replace('·','');
    const looking=bridgeQuery.includes('天桥')||/^[东西][南北]口$/.test(bridgeQuery);
    const number=/^\d{1,2}$/.test(q);
    const segment=/^(?:河街)?h(\d{1,2})(内街|巷内|临水面?|河面|lane|bank)?$/.exec(q);
    const lot=segment&&rowLots[Number(segment[1])-1];
    let first,exact,n=0;
    for(const el of titles)el.hidden=true;
    for(const {item,region,num,words,name} of rows){
      item.hidden=looking||(number?+q!==+num:!!q&&!words.some(k=>k.includes(q)));
      if(item.hidden)continue;
      n++;region.hidden=false;
      first??=item;
      if(q===name)exact=item;
    }
    const matches=direct.filter(({item,words})=>{
      item.hidden=!q||number||!!segment||bridgeQuery==='天桥'||!words.includes(q);return !item.hidden;
    });
    for(const {name,buttons} of bridges){
      for(const button of buttons){
        const {item,entry}=button;
        const suffix=stairDoors[entry]||'桥面';
        item.hidden=!looking||!(entry?bridgeQuery===name||bridgeQuery===suffix||
          bridgeQuery===name+suffix||bridgeQuery===name+suffix.slice(0,2):
          name.includes(bridgeQuery)||bridgeQuery===name+suffix);
        if(!item.hidden)matches.push(button);
      }
    }
    for(const face of faces){
      const {item,side}=face;
      const lane=side==='lane';
      item.hidden=!lot||!!segment[2]&&lane!==['内街','巷内','lane'].includes(segment[2]);
      if(item.hidden)continue;
      item.dataset.code=lot.code;
      item.textContent='河街 '+lot.code+(lane?' · 内街':' · 临水面');
      matches.push(face);
    }
    const all=n+matches.length;
    $('clearPlace').hidden=!input.value;
    $('directPlaces').hidden=!matches.length;
    $('directPlaces').classList.toggle('only',!!matches.length&&!n);
    $('directPlaces').scrollTop=0;
    $('emptyPlaces').hidden=all!==0;
    $('results').textContent=q?'找到 '+all+' 处':'';
    places.scrollTop=0;
    return exact||first||matches[0]?.item;
  };
  guide.resetQuery=()=>{input.value='';filter()};
  $('clearPlace').onclick=()=>{guide.resetQuery();input.focus()};
  input.oninput=filter;
  input.onkeydown=e=>{
    if(e.isComposing||e.keyCode===229)return;
    if(e.key==='Enter'||e.key==='ArrowDown'){
      const first=filter();
      if(first&&normalize(input.value)){
        e.preventDefault();
        if(e.key==='Enter')first.click();
        else first.focus();
      }
    }else if(e.key==='Escape'&&input.value){
      e.preventDefault();e.stopPropagation();guide.resetQuery();
    }
  };
  // Keep the entry field above a phone's software keyboard.
  const fit=()=>{
    const v=window.visualViewport;
    if(!v)return;
    panel.style.setProperty('--available',(v.height-16)+'px');
    panel.style.setProperty('--midpoint',(v.offsetTop+v.height/2)+'px');
  };
  window.visualViewport?.addEventListener('resize',fit);
  input.addEventListener('focus',fit);
  const expand=$('enlargeGuide');
  guide.zoom=on=>{
    panel.classList.toggle('expanded',on);
    expand.setAttribute('aria-pressed',String(on));
    $('mapMode').textContent=on?'地点列表':'路线图';
    expand.setAttribute('aria-label',$('mapMode').textContent);
    if(on){
      input.blur();
      const c=$('sketch'),mark=$('where');
      c.scrollTop+=mark.getBoundingClientRect().top-c.getBoundingClientRect().top-c.clientHeight*.5;
    }else if(!input.value){
      guide.center();
    }
  };
  expand.onclick=()=>guide.zoom(!panel.classList.contains('expanded'));
}

export function locationName(p){
  if(p.s>=-150)return '';
  if(p.past)return '碧津桥一带 · 1983';
  if(p.deck)return deckPlan(p.deck).name;
  const door=stairDoor(p);
  if(door)return door.name+' · '+stairDoors[door.entry];
  const a=lateral(p);
  const spur=branchAt(a,p.s);
  if(spur===fork&&sideD(spur,a)>6.39)return a>100?'钟灵山大道东路':'东风坝岔口';
  if(a>94.18&&a<114.6&&Math.abs(p.s-spring.s)<3.18)return '雅浦泉';
  if(a>90&&Math.abs(p.s-hotel.s-hotel.entry)<17.2)return '利斯卡尔';
  if(a>94&&Math.abs(p.s-schools[1].s)<4.256)return '红光巷';
  if(a<tea.a+1.92&&Math.abs(p.s-tea.s)<2.65)return tea.name;
  if(a< -11&&Math.abs(p.s-alley.s)<alley.w){
    if(a< -51)return alley.name;
    return p.s<alley.s-3.87?'汇升广场':p.s>alley.s+3.87?'亚伸广场':'酉州路';
  }
  if(Math.abs(p.s-plaza.s)<plaza.w&&a< -6.2)return plaza.name;
  if(a>=10.54&&a<25.041&&atRed(p.s))return '红军广场';
  if(a>=8.79&&a<24.972&&Math.abs(p.s-store.s)<store.w)return '佳惠生活广场';
  if(a>=10.54&&a<45&&inLanding(p.s))return a>landing.top-.3?'河畔石阶':'鲤鱼桥河畔';
  if(insideCafe(a,p.s,p.past))return '河街烙粉铺';
  if(a>19&&a<27&&inBazaar(p.s))return '小商品街';
  for(const t of avenueside){
    if(t.form==='comfort'&&a< -9.851&&a> -37.634&&Math.abs(p.s-t.s)<t.w)return t.name;
    if(t.form==='inn'&&a>10.57&&a<24.965&&p.s>=t.s-t.w&&p.s<t.s+6.164)return t.name;
    if(t.form==='lane'&&a< -10.57&&Math.abs(p.s-t.s)<5.25)return t.name;
    if((a-t.road)*t.side<7.31||Math.abs(a-t.road)>t.face+4.48||Math.abs(p.s-t.s)>Math.min(18,t.w-2.46))continue;
    return ({水利:'县水利局',人社:'人社服务大厅',党校:'县委党校',供电:'供电营业厅',法院:'县法院'})[t.name]||t.name;
  }
  if(a>12&&a<72){
    const b=nearestBridge(p.s);
    return Math.abs(b.s-p.s)<8?b.name:'河街';
  }
  return p.s> -219?'酉州古城':streetName(a,p.s);
}
export class Guide {
  constructor(points,jump,go,close,then,openHouse,openBridge){
    this.items=[];this.routes={};
    directory(this,points,jump,openHouse,openBridge);
    for(const [id,r] of Object.entries(routes)){
      const b=document.createElement('button');
      b.textContent=r.name;b.setAttribute('aria-label','从城南出发 · '+r.name+'路线');
      b.title='沿'+r.name+'路线从城南出发';
      b.onclick=()=>go(id);this.routes[id]=b;
      $('routes').append(b);
    }
    $('closeGuide').onclick=()=>{close();$('station').focus()};
    $('memory').onclick=then;
    $('count').textContent=points.length;
    drawMap(points);
    for(const g of $('sketch').querySelectorAll('[data-pin]')){
      const i=+g.dataset.pin;
      g.onclick=()=>jump(i);
      // Fill the inter-character gaps as well as the painted strokes.
      g.setAttribute('role','button');
      g.setAttribute('tabindex','0');
      g.setAttribute('aria-label',points[i].name);
      g.onkeydown=e=>{
        if(e.key==='Enter'||e.key===' '){
          e.preventDefault();jump(i);
        }
      };
    }
  }
  select(i){
    this.current?.classList.remove('active');
    this.current?.removeAttribute('aria-current');
    this.current=this.items[i];
    this.current.classList.add('active');
    for(const g of $('sketch').querySelectorAll('[data-pin]'))g.classList.toggle('atStop',+g.dataset.pin===i);
    this.current.setAttribute('aria-current','location');
  }
  center(){
    const places=$('places');
    places.scrollTop+=this.current.getBoundingClientRect().top-places.getBoundingClientRect().top-places.offsetHeight*.38;
  }
  reveal(p,route){
    $('stops').hidden=false;$('station').setAttribute('aria-expanded','true');
    this.resetQuery();
    this.zoom(false);
    for(const walk of [bijinWalk,nanmenWalk,quayWalk]){
      $(walk.id+'Guide').setAttribute('aria-pressed',String(route===walk.id));
      $('line-'+walk.id).classList.toggle('on',route===walk.id);
    }
    for(const [id,button] of Object.entries(this.routes)){
      const active=route===id;
      button.setAttribute('aria-pressed',String(active));
      $('line-'+id).classList.toggle('on',active);
    }
    const xy=p.s< -173?point(lateral(p),p.s):[89,clamp(78-(p.s+173)*.158,10,78)];
    $('where').setAttribute('transform','translate('+xy.join(' ')+') rotate('+p.yaw*180/Math.PI+')');
  }
}
