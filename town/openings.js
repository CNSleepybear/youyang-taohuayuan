import {MAT,tint} from './mesh.js';

// Metres in the vertical, fractions of one bay along the wall. A negative
// projection is inside the opening. Keep the glazing behind all four returns.
export function opening(b,at,side,width,height,id,style,paint,station=false){
  const brick=style===MAT.balcony;
  const u=(id%4)*.25,v=(id>>2)*.25;
  const half=station?.342:brick?.396:.363;
  const low=station?.93:.662,high=height-(station?.472:.42);
  const depth=station?.257:.188;
  const point=(x,y,d=0)=>at(d,y,-side*width*x);
  const veil=station?MAT.stationTile:brick?MAT.roughcast:MAT.porcelain;
  const frame=station?0xc2c8c7:brick?0xa49984:id%3?0x455150:0x69706a;
  const surface=(a,l,c,h)=>{
    b.use(veil,half).quad(point(a,l),point(c,l),point(c,h),point(a,h),
      paint,c-a,(h-l)/height,a,l/height);
  };
  surface(-.5,0,.5,low);
  surface(-.5,high,.5,height);
  surface(-.5,low,-half,high);
  surface(half,low,.5,high);
  const shade=tint(paint,.61);
  for(const k of [-1,1]){
    const x=k*half;
    b.use(MAT.grain).quad(point(x,low),point(x,low,-depth),point(x,high,-depth),point(x,high),shade);
    const y=k<0?low:high;
    b.quad(point(-half,y),point(half,y),point(half,y,-depth),point(-half,y,-depth),shade);
  }
  const clear=2*half*width;
  b.use(MAT.grain).box(...at(.014,low-.036,0),depth*2+.075,.079,clear+.19,station?0xd2d2c7:0x98968a);
  // Sample only the window portion of a dwelling. The tile and rain marks
  // now live on the outer wall, so their edges do not travel with the glass.
  if(station){
    const pane=id%5===0?0xd5bb8c:id%3?0x345063:0x536569;
    b.use(MAT.glass,id%5===0?.61:.056).panel(...at(-depth,low,0),clear,high-low,pane,side);
    for(const k of [-1,1]){
      b.use(MAT.metal).box(...point(k*half, (high+low)/2,-depth+.018),.092,high-low,.081,frame);
    }
    for(const y of [low+.045,high-.036]){
      b.box(...at(-depth+.041,y,0),.11,.079,clear,frame);
    }
  }else{
    b.use(style).panel(...at(-depth,low,0),clear,high-low,0xf6f3ef,side,
      brick?.184:.175,brick?.148:.159,u+(brick?.033:.038),v+(brick?.054:.051));
  }
  // Metal sash and upper sliding light. Strip quads suffice at this distance.
  const bar=(x,y,w,h)=>b.use(MAT.metal).panel(...point(x,y,-depth+.052),w,h,frame,side);
  bar(0,high-.399,clear,.048);
  for(const k of [-1,1])bar(k*half*(station?.441:.332),low,.046,high-low);
}
