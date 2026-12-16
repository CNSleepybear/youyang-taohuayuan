// Front elevation seen from the east. u increases northwards, d is the
// setback from the avenue. All dimensions are estimates in scene metres.
export const drum={u:-18.05,d:26.05,r:10.3,lip:4.71,top:20.51};
export const screen={from:10.22,to:18.91,base:9.58,top:16.93,depth:.616};
export const screenSlope=.202;
export const wallD=u=>18.18-(u-8.22)*screenSlope;
export const plazaLamps=[[-6.023,8.35,.815],[6.46,8.15,.798],[-5.26,28.94,.607],[5.14,36.8,.612]];
export const flagBase={u:5.96,d:12.44,w:2.12,l:4.1};
export const poles=[[-.588,1.31,13.11],[0,0,13.64],[.588,-1.31,13.14]]
  .map(([x,z,h])=>[flagBase.u+x,flagBase.d+z,h]);
export const floors=[5.28,9.286,13.416];
export const linkDepth=33.04;
export const linkEdge=(x,d=linkDepth)=>d+1.444*Math.cos(x/14.178*Math.PI);
export const railEnds=[[8.71,11.26],[12.415,17.94],[24.11,28.95],[35.03,40.653],[49.38,57.16]];
// Open both pedestrian crossings opposite the painted stripes on the avenue.
export const frontRails=[[6,7.571],[10.672,22.06]];
export const blocks=[[7.55,8.71],[11.26,12.415]];
export const bollardDepths=Array.from({length:6},(_,i)=>14+i*1.43);
// The two sides of the arcade have different column spacing. The gap in
// front of the north entrance, the steps and the crossing share one plan.
export const porchColumns=[[23.9,34.366,46.393,50.45,58.1],[23.9,32.45,41.23,50.45,58.1]];
export const northDoor={left:41.37,right:44.16,first:8.526,run:.31,rise:.114,count:3,back:11.94};
export const doorSill=.9+northDoor.rise*northDoor.count;
export const innerPosts=[[4.142,42.32],[4.68,44.217],[4.142,46.362],[4.142,47.791],[-4.142,41.93],[-4.142,45.46]];
export const notices=[[-4.37,28.66,0],[4.449,45.756,1.344]];
export const shopBoard={u:-7.318,d:42.082};
export const salePanel={from:34.96,to:38.461};
// Both low rails stand between the sale poster and the first step.
// Tuple order is station, depth, garment palette and half-span.
export const racks=[[-8.715,39.733,4,.481],[-8.482,40.829,7,.457]];
export const rackTop=2.168;
// The diagonal edge of the second arcade and its downlights are visible
// above the crossing. Its upper surface and far end are estimated.
export const canopyEdge=u=>39.148+u*.623;
export const innerView={a:-48.99,u:7.94,y:2.48,yaw:2.636,pitch:-.028,fov:34.26};
export const bridgePillars=[-11.049,-6.737,-2.268,2.268,6.737,11.049];
export const bridgeSide=5.974;
// Two pale gable ends flanking the old crossing. Which plots correspond to
// them is uncertain. Their silhouettes are estimated from the print only.
export const oldGables={
  near:{offset:.914,width:11.683,wall:7.674,rise:2.617},
  far:{station:12.35,length:10,front:11.392,edge:28.936,wall:11.241,rise:2.641}
};
// Only the projected crowns, not their roots, can be read in the print.
export const oldTrees=[
  [25.671,-29.97,5.63,5431],[25.449,-10.84,7.41,1247],
  [29.54,-32.38,4.38,3811],[54.877,-29.5,5.687,7335],
  [54.837,-45.35,5.4,2115],[27.927,6.98,8.893,2095]
];
export const oldLamp={a:30.944,u:-6.862};
