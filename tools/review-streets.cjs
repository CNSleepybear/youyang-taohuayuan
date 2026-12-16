// Audit two complete inspect.cjs runs. Metrics rank frames for visual
// inspection, not thresholds for a successful historical reconstruction.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sharp=require('sharp');
const root=path.resolve(process.env.OUT||'stills/inspect');
const [high,low,out]=process.argv.slice(2);
assert([high,low,out].every(n=>/^[a-z0-9_-]+$/i.test(n)),'Specify high, low and report folders under OUT');
const dest=path.join(root,out);
const per=96,columns=8,w=160,h=90;
const read=id=>JSON.parse(fs.readFileSync(path.join(root,id,'views.json'),'utf8'));
const round=n=>Number(n.toFixed(4));
const sample=(tag,file)=>sharp(path.join(root,tag,file)).removeAlpha().resize(320,180).raw().toBuffer();
const format=buf=>sharp(buf,{raw:{width:320,height:180,channels:3}}).resize(w,h).jpeg({quality:93}).toBuffer();

function measure(pixels){
  const n=pixels.length/3;
  let mean=0,second=0,black=0,white=0,saturated=0;
  for(let i=0;i<pixels.length;i+=3){
    const r=pixels[i],g=pixels[i+1],b=pixels[i+2],luma=r*.2126+g*.7152+b*.0722;
    mean+=luma;second+=luma*luma;
    if(luma<8)black++;
    if(luma>247)white++;
    if(Math.max(r,g,b)===255)saturated++;
  }
  mean/=n;
  return {mean:round(mean),contrast:round(Math.sqrt(Math.max(0,second/n-mean*mean))),
    white:round(white/n),black:round(black/n),saturated:round(saturated/n)};
}
function difference(a,b){
  let sum=0,big=0,peak=0,row=0,rows=0;
  for(let i=0;i<a.length;i+=3){
    const delta=(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]))/3;
    sum+=delta;big+=delta>45;
    row+=delta;
    if((i+3)%960===0){peak=Math.max(peak,row/320);row=0;rows++}
  }
  assert.equal(rows,180);
  return {difference:round(sum*3/a.length),large:round(big*3/a.length),worstRow:round(peak)};
}
async function sheet(data,start,tag){
  const layers=[];
  for(let i=0;i<data.length;i++){
    const x=i%columns*(w+2),y=Math.floor(i/columns)*(h+18);
    const v=data[i];
    const info=Buffer.from('<svg width="160" height="16"><text font-family="Arial" x="3" y="12" font-size="11" fill="#f3eaca">'+(start+i+1)+' '+v.file.slice(0,-4)+'</text></svg>');
    layers.push({input:await format(v[tag]),left:x,top:y},{input:info,left:x,top:y+h});
  }
  const filename=tag+'-'+String(Math.floor(start/per)+1).padStart(2,'0')+'.jpg';
  await sharp({create:{width:columns*(w+2),height:Math.ceil(data.length/columns)*(h+18),channels:3,background:'#11221e'}})
    .composite(layers).jpeg({quality:93}).toFile(path.join(dest,filename));
}
(async()=>{
  fs.mkdirSync(dest,{recursive:true});
  const a=read(high),b=read(low);
  assert.equal(a.quality,'high');assert.equal(b.quality,'low');
  assert.deepEqual(Object.keys(a.zones),Object.keys(b.zones));
  const list=Object.entries(a.zones).flatMap(([group,items])=>{
    assert.equal(items.length,b.zones[group].length);
    return items.map((v,i)=>[v,b.zones[group][i],group]);
  });
  const rows=[];
  for(let j=0;j<list.length;j+=per){
    const samples=[];
    for(const [v,m,group] of list.slice(j,j+per)){
      assert.deepEqual(v.pose,m.pose);assert.equal(v.file,m.file);
      assert(!v.error&&!m.error&&!v.lost&&!m.lost);
      const [x,y]=await Promise.all([sample(high,v.file),sample(low,v.file)]);
      const hi=measure(x),lo=measure(y);
      assert(hi.contrast>2&&lo.contrast>2,'Flat output '+v.file);
      samples.push({file:v.file,high:x,low:y});
      rows.push({id:rows.length+1,group,file:v.file,weather:v.pose.past?'1983':v.pose.weather||'day',
        high:hi,low:lo,...difference(x,y),triangles:v.triangles,mb:v.mb,lowMb:m.mb});
    }
    await Promise.all([sheet(samples,j,'high'),sheet(samples,j,'low')]);
  }
  const fields={dark:r=>r.high.black,bright:r=>r.high.white,contrast:r=>-r.high.contrast,
    difference:r=>r.difference,large:r=>r.large,row:r=>r.worstRow,vertices:r=>r.mb};
  const ranks=Object.entries(fields).map(([field,get])=>{
    const selected=rows.slice().sort((a,b)=>get(b)-get(a)).slice(0,24);
    console.log(field,selected.slice(0,4).map(r=>r.file.slice(0,-4)+' '+get(r)).join(', '));
    return '<h2>'+field+'</h2>'+selected.map(row=>'<p><a href="../'+high+'/'+row.file+'">'+row.id+'　'+row.file+'　'+get(row)+'</a>　<a href="../'+low+'/'+row.file+'">low</a></p>').join('');
  });
  fs.writeFileSync(path.join(dest,'reviews.json'),JSON.stringify({high,low,groups:Object.keys(a.zones).length,rows},null,2));
  const links=Array.from({length:Math.ceil(rows.length/per)},(_,i)=>{
    const id=String(i+1).padStart(2,'0');
    return '<p><a href="high-'+id+'.jpg">高画质 '+id+'</a>　<a href="low-'+id+'.jpg">流畅 '+id+'</a></p>';
  });
  fs.writeFileSync(path.join(dest,'index.html'),'<!doctype html><meta charset="utf-8"><title>街景画面对照检查</title>'+
    '<style>body{background:#12241e;color:#eee7da;margin:30px;font:15px/1.4 system-ui}main{display:flex;gap:32px;flex-wrap:wrap}a{color:#bdd6c5}p{margin:7px 0}h2{color:#f2dba1}</style>'+
    '<h1>街景画面对照检查 · '+rows.length+' 个机位</h1><main><section><h2>序号索引</h2>'+links.join('')+'</section>'+
    ranks.map(group=>'<section>'+group+'</section>').join('')+'</main>');
  console.log('PASS',rows.length,'pairs',Object.keys(a.zones).length,'groups');
})().catch(e=>{console.error(e);process.exitCode=1});
