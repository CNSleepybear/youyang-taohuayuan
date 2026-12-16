// Construct a completely offline survey form using only rendered images.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {save,embed}=require('./bijin-pages.cjs');
const folder=path.resolve(process.env.VIEWS||'stills/views');
const cues=[
  '从桥北第一个转角开始，核对山墙朝向、贴水木窗和路口竖招。',
  '比较窗框间距、雨棚长度和墙面相对前一段的退距。',
  '看木窗层数和檐口高度，找出与相邻外墙的分界。',
  '烙粉铺门口向内退进。标出柜台朝向、通道净宽和上层窗列。',
  '对照临水窗台、屋脊和偏南的小雨棚。',
  '这段面宽较窄。确认墙根、吊挂植物和阳台是否应当保留。',
  '上层局部采用金属盖顶。确认屋顶颜色和排水方向。',
  '连续立面中看窗台高度是否跳变，检查窗外种植箱。',
  '模型里最高的一段。重点核对楼层和相邻檐口的高差。',
  '比较木窗、遮棚和驳岸的相对位置。',
  '核对洞口、下层通道和垂到水边的植物。',
  '浅色楼体邻近巷口。复查楼层、披檐、雨管与棚架的投影。',
  '记录末端与侧巷的转折，确认民居外墙在哪里断开。'
];
(async()=>{
  const {rowLots,houseView}=await import('../town/hejie-plan.js');
  const {width,height,quality,zones}=JSON.parse(fs.readFileSync(path.join(folder,'views.json'),'utf8'));
  assert.equal(quality,'high');assert.equal(width/height,16/9);assert.equal(rowLots.length,cues.length);
  const lots=[];
  for(const q of rowLots){
    const record={code:q.code,from:q.lo,to:q.hi,width:+q.width.toFixed(3),stories:q.stories,
      bays:q.bays,cue:cues[q.i]};
    for(const [side,group] of [['bank','riverfront'],['lane','shopfront']]){
      const shot=zones[group].find(row=>row.key===q.code);
      const p=houseView(q.code,side);
      assert(shot&&!shot.lost&&!shot.error,q.code+' '+side);
      for(const k of ['x','y','s','yaw','pitch','fov'])assert(Math.abs(p[k]-shot.pose[k])<1e-8,'Retake '+q.code+' '+side);
      record[side]=await embed(path.join(folder,shot.file),Math.min(width,1920),90);
    }
    lots.push(record);
  }
  save('hejie',lots);
})().catch(e=>{console.error(e);process.exitCode=1});
