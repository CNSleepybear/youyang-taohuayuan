// Pair each verified Blender camera with its rendered high-quality street view.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const {release,notes,save,embed}=require('./bijin-pages.cjs');
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const frames=path.resolve(process.env.VIEWS||'stills/views');
const assembly=path.resolve(process.env.OUT||'stills','assembly');
const court=process.argv.includes('--gate');
const region=court?'南门':'碧津';
const folder=path.resolve(process.env.CYCLES_DIR||path.join(release,region+'-Cycles-1215'));
const descriptions=[
  '以石栏为水平参照，看门前的树、三座门楼和墙根的明暗。人物为两边各自取用的定格。',
  '退到街上看城墙与屋脊轮廓。远处地形、空气透视和天空由各引擎分别绘制。',
  '沿着石墙斜看三券，观察石块转角、檐底和墙脚的阴影。',
  '比较匾额上的字与木板颜色。网页按像素叠加渗水痕迹，Cycles 在石块顶点上着色。',
  '看木楼的层次与瓦口暗部。檐下的灯笼都有相应的挂点。',
  '同一批藤蔓在两种叶片材质下形成不同的透光和投影。',
  '从西券向前看，留意门洞阴影过渡到街面时的层次。',
  '中券尽头是桃花源牌坊。广场建筑沿用网页几何，远处的洞口环境没有导入 Blender。',
  '在东券出口比较两侧墙根与路面。人群定格经过筛选，避免遮挡近景机位。',
  '从店铺前走向广场，看木檐、街边树木与两边摊棚的投影。',
  '油茶摊主、铁锅和六只杯碗共用几何。热气是网页中的动态效果。',
  '在广场入口回看主楼，比较木楼、石墙和摊棚的阴影。门内立面为艺术推演。',
  '夜间回看南门。网页使用预烘焙光照，Cycles 按相同灯位重新计算照明。',
  '从门内看摊位与牌坊，Blender 广场另设暖色补光。夜间灯色和亮度均为推演。',
  '检查上层屋顶、格窗与灯笼。可在工程中逐个选择 24 盏檐灯。',
  '回到第一幅的方向。两边色调映射与光晕处理不同，留意三券内的明暗过渡。'
];

async function main(){
  const {site,shots}=read(path.join(assembly,'scene.json'));
  assert.equal(site==='gate',court,'Unexpected assembly');
  const {width,height,quality,zones}=read(path.join(frames,'views.json'));
  assert.deepEqual([width,height,quality],[1920,1080,'high']);
  const pairs=[],counts=court?{G:0}:{C:0,H:0};
  for(const p of shots){
    const [group,k]=p.key.split('.'),v=zones[group]?.find(t=>t.key===k);
    assert(v&&!v.lost&&!v.error,'Missing or failed render '+p.key);
    const which=court?'G':p.past?'H':'C',id=which+String(++counts[which]).padStart(2,'0');
    assert.equal(!!p.past,!!v.pose.past,p.key+' year');
    assert.equal(p.weather||'day',v.pose.weather||'day',p.key+' weather');
    for(const dim of ['x','y','s','yaw','pitch','fov']){
      assert(Math.abs(p[dim]-v.pose[dim])<1e-8,'Re-render '+p.key+' / '+dim);
    }
    const file=path.join(frames,v.file),render=path.join(folder,'酉阳老城-'+region+'-Cycles-'+id+'-1215.png');
    for(const im of [file,render]){
      const info=await sharp(im).metadata();
      assert.deepEqual([info.width,info.height],[width,height],im);
    }
    const [name,caption]=court?[p.name,descriptions[pairs.length]]:notes[p.key];
    assert(name&&caption);
    const [old,now,thumb]=await Promise.all([embed(file),embed(render),embed(render,248,80)]);
    pairs.push({key:p.key,id,name,caption,old,now,thumb});
  }
  assert.deepEqual(counts,court?{G:16}:{C:17,H:3});
  save(court?'portalcycles':'cycles',pairs,{
    region:region+'光影',kind:'同机位　·　WebGL 实机与 Blender Cycles',
    left:'WebGL 实机',right:'Cycles 渲染',before:'WebGL',after:'Cycles',
    footer:court?'前 12 幅为日景，后 4 幅为蓝调。编号对应独立南门工程的时间轴。':
      '两边共用街区几何和机位，材质、光照、雾效及人物时刻略有差异。C 为现景，H 为旧影。'
  });
}
main().catch(e=>{console.error(e);process.exitCode=1});
