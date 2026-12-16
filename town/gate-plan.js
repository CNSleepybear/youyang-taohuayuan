// Local coordinates at the south gate. x points right from the forecourt,
// d runs north from the centre of the vault. Only the visible southern
// elevation is photo-matched. The rear elevation and all depths are inferred.
export const gate={s:-173,a:-8.5,z:4.32,top:9.84,edge:7.802,slope:.118,wing:10.79,returnZ:2.946};
export const archways=[[-5.426,1.091,4.121],[0,2.18,5.41],[5.426,1.091,4.121]];
export const castings=[[-3.482,0,.139],[2.868,1,-.047],[3.927,0,-.152]];
export const gateBoard={height:8.903,offset:.146,name:6.923,inset:.813};
export const topOf=y=>gate.edge+(gate.top-y)*gate.slope;
// The short market beyond the arch is an interpretation. Keep paths
// straight through all three openings and a cross-lane at either end.
export const gateShops=[
  {x:-11.941,d:11.997,w:4.208,l:3.254,h:7.382},
  {x:12.377,d:12.223,w:3.781,l:3.115,h:5.191}
];
export const gateStands=[
  {x:-3.378,d:17.753,w:.964,l:1.118,id:'oiltea',cloth:0x526161},
  {x:3.441,d:18.632,w:.956,l:1.133,id:'steamers',cloth:0x9e4e35}
];
// Local centres in the tea stall. The hand and ladle move in the chef's
// frame. The kettle, its surface and the steam stay in the counter frame.
export const teaStation={cook:-.211,depth:.169,x:-.351,d:-.582,base:.898,fill:1.974};
export const gateVisitors=[
  [-3.619,15.886,.118,4,true],[-2.813,15.53,-.464,11,true],
  [3.334,16.713,.027,13,true],[4.019,16.094,-.403,9,true],
  [-6.977,12.517,-1.329,6,'browse'],[7.731,11.541,1.369,5,'browse'],
  [7.805,13.411,1.714,14,'browse'],[3.442,22.273,-2.498,10,'photo'],
  [-3.343,24.317,1.14,2,true],[-2.692,24.882,-1.983,7,true]
];
const kiosks=[...gateShops,...gateStands];
export function gateLaneClear(a,s){
  const x=a-gate.a,d=s-gate.s;
  return d<8||d>21||!kiosks.some(k=>Math.abs(x-k.x)<k.w+.363&&Math.abs(d-k.d)<k.l+.363);
}
const rail=7.677;
export const parapets=[
  {start:-rail,end:rail,bays:7,z:gate.z,base:gate.top,h:.806},
  {start:-gate.wing,end:-rail,bays:2,z:gate.returnZ,base:gate.top-.362,h:.788},
  {start:rail,end:gate.wing,bays:2,z:gate.returnZ,base:gate.top-.362,h:.788}
].map(row=>({...row,w:(row.end-row.start)/row.bays}));

// Reuse the packed timber frame in each bay. Allow for the setback of
// the centre pavilion behind the two smaller pavilions. All scales apply
// to the frame, eaves, hanging lamps, and baked light sources together.
const main={id:'youzhou',x:0,d:.984,width:1.065,depth:.742,height:.987};
const flank=x=>({id:'flank',x,d:-.506,width:1.013,depth:.832,height:1.113});
export const pavilions=[main,flank(-8.873),flank(8.873)];
const hall=[
  ['hallroof',8.183,4.778,3.53,1.121],
  ['crown',6.618,4.01,6.802,.806]
],wings=[
  ['wingroof',3.403,3.371,3.068,.674],
  ['wingcap',2.778,2.694,5.027,.684]
];
export const hanging=[];
for(const t of pavilions){
  const small=t!==main,side=Math.sign(t.x);
  t.roofs=(small?wings:hall).map(([id,w,d,y,rise])=>({
    id,width:t.width*(id==='crown'?.905:1),depth:t.depth,
    w:w*.65,d:d*.945,y:(y+(small?.97:.78))*.746,rise:rise*.746
  }));
  // The final dimension is the underside of the packed roof at the
  // suspension point, checked against its actual triangles in gate-test.
  const lamps=small?[
    [0,side*1.917,3.046,2.501,.282,3.263],
    [0,-side*1.86,3.016,2.456,.288,3.240],
    [1,side*1.498,2.482,3.989,.229,4.516],
    [1,-side*1.498,2.482,3.989,.229,4.516]
  ]:[-1,1].flatMap(k=>[
    // The left attachment falls on a slightly lower packed rafter.
    [0,k*4.96,4.304,2.712,.277,k<0?3.814:3.817],[1,k*3.409,3.468,5.004,.236,5.793]
  ]);
  for(const [j,u,v,y,r,underside] of lamps)for(const k of [-1,1]){
    const roof=t.roofs[j];
    hanging.push({x:t.x+u*roof.width,d:t.d+k*v*roof.depth,y:gate.top+y*t.height,r,
      hook:gate.top+underside*t.height,t,roof});
  }
}
