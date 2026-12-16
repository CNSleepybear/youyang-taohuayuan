const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {files,release,embed,notes}=require('./bijin-pages.cjs');
const source=path.resolve(process.env.OUT||'stills','pairs');
const print=path.resolve(process.env.PRINTS||path.join(process.env.OUT||'stills','prints'));
const stairs=path.resolve(process.env.ENTRANCES||path.join(process.env.OUT||'stills','entrances'));
const postal=path.resolve(process.env.POSTAL||path.join(process.env.OUT||'stills','postal'));
const quay=path.resolve(process.env.QUAY||path.join(process.env.OUT||'stills','quay'));
const film=path.resolve(process.env.RECORDINGS||path.join(process.env.OUT||'stills','film'));
const title='酉阳老城-碧津桥畔-1215.html';
const movies=[
  ['碧津横屏短片','横屏短片'],
  ['碧津竖屏短片','竖屏短片'],
  ['碧津六站连续漫游','碧津六站','walk'],
  ['碧津六站连续漫游-轻量版','碧津六站 · 轻量版','walk'],
  ['南门七站连续漫游','南门七站','nanmen'],
  ['南门七站连续漫游-轻量版','南门七站 · 轻量版','nanmen'],
  ['天桥望河五站连续漫游','天桥望河五站','quay'],
  ['天桥望河五站连续漫游-轻量版','天桥望河五站 · 轻量版','quay']
];
const bytes=name=>fs.statSync(path.resolve(release,name)).size;
const size=name=>(bytes(name)/1048576).toFixed(1);
const clip=key=>'酉阳老城-'+key+'-1215.mp4';
const duration=s=>[Math.floor(s/60),s%60].map(n=>String(n).padStart(2,'0')).join(':');
module.exports={movies,title};
async function main(){
  const attrs={print:files.print,cover:files.cover,blind:files.review,wide:clip(movies[0][0]),
    zip:'酉阳老城-本机漫游-1215.zip'};
  const still=key=>path.join(source,'after-'+key+'.jpg');
  attrs.gate=files.gate;
  attrs.portalcycles=files.portalcycles;
  attrs.portal=await embed(path.join(release,files.portal),960,87);
  const {nanmenWalk}=await import('../town/nanmen-walk.js');
  const {bijinWalk}=await import('../town/bijin-walk.js');
  const {quayWalk}=await import('../town/quay-walk.js');
  const chapters={},times={};
  for(const [id,walk] of [['walk',bijinWalk],['nanmen',nanmenWalk],['quay',quayWalk]]){
    const read=name=>JSON.parse(fs.readFileSync(path.join(film,id,name+'.json'),'utf8'));
    const info=read('verified'),small=read('compact');
    assert.equal(bytes(info.filename),info.bytes);
    assert.equal(bytes(small.filename),small.bytes);
    assert.deepEqual(info.chapters,small.chapters);
    assert.deepEqual(info.chapters.map(p=>p.name),walk.stops.map(p=>p.name));
    times[id]=duration(Math.round(info.seconds));
    chapters[id]=info.chapters.map(({name,frame})=>[name,frame/info.fps]);
  }
  attrs.chapters=JSON.stringify(chapters).replaceAll('<','\\u003c');
  for(const [name,folder,walk] of [['postal',postal,nanmenWalk],['quay',quay,quayWalk]]){
    attrs[name]='';
    for(const [i,stop] of walk.stops.entries()){
      const src=await embed(path.join(folder,name+'Walk-stop'+(i+1)+'.jpg'),544,86);
      attrs[name]+='<a data-query="?walk='+walk.id+'&amp;stop='+(i+1)+'"><img alt="" src="'+src+'"><strong><span class="time">0'+(i+1)+'</span>'+stop.name+'</strong></a>';
    }
  }
  attrs.seven=clip(movies[5][0]);
  attrs.seventime=times.nanmen;
  attrs.five=clip(movies[7][0]);
  attrs.fivetime=times.quay;
  const tiles=[
    ['album',path.join(print,'view1-1983.jpg'),'今昔叠照','4 组 · 今昔与季节','沿旧桥、岸边白房和桥头街口看时代变迁，再看雪后的河街。'],
    ['compare',still('market.approach'),'本轮前后对照','16 组 · 两个工作版本','看广场弧墙、临河窗列和双层桥檐经过了哪些调整。'],
    ['hejie',still('hejie.river'),'河街逐栋校对','13 段 · 26 个方向','选取本机实拍，标两处角点对齐，分段记下差异。'],
    ['cycles',path.join(release,'碧津-Cycles-1215','酉阳老城-碧津-Cycles-C06-1215.png'),'实机与 Cycles','20 组 · 两种渲染','两边共用机位。比较檐底明暗、木梁光泽、天桥台阶和树下的石板。']
  ];
  attrs.stops='';
  for(let i=1;i<=6;i++){
    const id='stroll.stop'+i,src=await embed(still(id),544,86);
    attrs.stops+='<a data-query="?walk=bijin&amp;stop='+i+'"><img alt="" src="'+src+'"><strong><span class="time">0'+i+'</span>'+notes[id][0].split(' · ')[0]+'</strong></a>';
  }
  attrs.cases='';
  const {flyovers,deckPlan}=await import('../town/overpass-plan.js');
  const {stairDoors}=await import('../town/overpass.js');
  attrs.bridges='';
  for(const f of flyovers){
    const {id,name}=deckPlan(f),base='?spot='+encodeURIComponent(name);
    const view=await embed(path.join(stairs,(id+1)+'top-view.jpg'),612,87);
    const doors=['nw','ne','sw','se'].map(k=>'<a data-query="'+base+'&amp;entry='+k+'" aria-label="'+name+' · '+stairDoors[k]+'">'+stairDoors[k]+'</a>');
    attrs.bridges+='<article><a class="deck" data-query="'+base+'"><img src="'+view+'" alt=""><b>'+name+' ↗</b></a><div>'+doors.join('')+'</div></article>';
  }
  for(const [key,frame,name,small,detail] of tiles){
    const image=await embed(frame,584,87);
    attrs.cases+='<a class="case" href="'+files[key]+'"><img src="'+image+'" alt=""><div><small>'+small+'</small><h3>'+name+' ↗</h3><p>'+detail+'</p></div></a>';
  }
  attrs.films=movies.map(([key,label,id])=>{
    const file=clip(key);
    const t=id?times[id]:'00:36',wh=key.endsWith('轻量版')?'1280 × 720':key.includes('竖屏')?'1080 × 1920':'1920 × 1080';
    return '<div class="movie"><span class="time">'+t+'</span><b>'+label+'</b><span>'+wh+'　·　'+size(file)+' MiB</span><a href="'+file+'" data-film="'+label+'" data-stations="'+(id||'')+'" aria-label="播放'+label+'">▶　播放</a></div>';
  }).join('');
  attrs.size=size(attrs.zip);
  const html=fs.readFileSync(path.join(__dirname,'bijin-index.html'),'utf8').replace(/@@([a-z]+)@@/g,(_,name)=>{
    assert(attrs[name],name);return attrs[name];
  });
  for(const [,name] of html.matchAll(/href="([^"#]+)"/g)){
    const stat=fs.statSync(path.resolve(release,name));
    assert(stat.isDirectory()||stat.size>1000,'Missing '+name);
  }
  fs.writeFileSync(path.join(release,title),html);
  console.log('PASS local index',title,Buffer.byteLength(html),'bytes');
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
