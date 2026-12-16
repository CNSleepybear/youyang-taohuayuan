// Hand-read image coordinates in the local study files. Share these
// between the regression tests and the offline visual inspection sheet.
import {bijinWalk} from '../town/bijin-walk.js';
import {bridgePillars,bridgeSide,drum,screen,screenSlope,plazaLamps,flagBase,poles,floors,linkEdge,
  innerPosts,porchColumns,salePanel,shopBoard,northDoor,notices,oldGables,oldLamp} from '../town/bijin-plan.js';
import {plaza,bijin,landmarks,memorySpot,printView,parcelOffset,worldX,cityPose,riverView} from '../town/plan.js';
import {blocks} from '../town/houses.js';
import {gateViews} from '../town/plan.js';
import {gatePoints} from './gate-projection.mjs';
import {fieldViews} from '../town/field-views.js';
import {springPoints} from './field-projection.mjs';

export function project(p,w,h){
  // Keep the horizontal field of a 16:9 render while restoring the original
  // image's vertical crop. World Z runs towards the viewer, station s north.
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw),u=Math.cos(p.pitch),v=Math.sin(p.pitch);
  const focal=w*9/32/Math.tan(p.fov*Math.PI/360);
  return ([a,z,y,lot])=>{
    const station=bijin+z,dx=worldX(a,station)+(lot?parcelOffset(lot,station-lot.s):0)-p.x;
    const dz=station-p.s,dy=y-p.y;
    const forward=dx*s+dz*c,scale=focal/(forward*u+dy*v);
    return [w/2+(dx*c-dz*s)*scale,h/2-(dy*u-forward*v)*scale,[p.x+dx,y,-station]];
  };
}

function square(before){
  // Frozen dimensions from the 14 December working copy, before the
  // street alignment. They are comparison data, never used for rendering.
  const p=before?{...cityPose(12.774,bijin+1.436),yaw:-Math.PI/2-.0613,pitch:.19,fov:42.6}:
    landmarks.find(t=>t.name==='碧津广场');
  const point=project(p,720,394);
  const v=(u,d,h)=>point([-d,u,h,plaza]);
  const {u,d,r}=drum;
  const [top,lip]=before?[19.83,4.23]:[drum.top,drum.lip];
  const scr=before?{from:8.22+.087*29.78,to:8.22+.528*29.78,base:9.76,top:17.36,depth:.61}:screen;
  const slope=before?.147:screenSlope;
  const right=(x,h,off)=>{
    const t=off/Math.hypot(1,slope);
    return v(x-t*slope,18.18-(x-8.22)*slope-t,h);
  };
  const [a,b,c]=before?[5.41,9.74,14.064]:floors;
  const [left,lamp]=before?[[-7.39,8.3,1],[6.75,8.5,1]]:plazaLamps;
  return [
    ['弧墙左上',95,35,...v(u,d-r,top)],['弧墙下沿',89,261,...v(u,d-r,lip)],
    ['弧墙转角',282,259,...v(u+r,d,lip)],['左侧竖招上段',72,106,...v(u-1.14,15.112,14.99)],
    ['左侧竖招下段',68,205,...v(u-1.14,15.112,8.495)],
    ['连廊顶',382,178,...v(0,linkEdge(0),c+1.1)],
    ['数码招牌',385,223,...v(.743,linkEdge(.743)-.22,b+.644)],
    ['横幅',382,269,...v(.87,33.48,a+.431)],['通道底',381,312,...v(0,linkEdge(0),.77)],
    ['屏幕左上',536,58,...right(scr.from,scr.top,scr.depth)],
    ['屏幕左下',539,174,...right(scr.from,scr.base,scr.depth)],
    ['屏幕右上',712,2,...right(scr.to,scr.top,scr.depth)],
    ['家电门头',633,252,...right(before?17.154:14.935,4.61,.242)],
    ['旗杆顶',475,78,...v(...(before?[5.44,12.3,13.88]:poles[1]))],
    ['旗台',464,324,...v(before?5.35:flagBase.u,before?12.3:flagBase.d,.9)],
    ['左灯',213,241,...v(left[0],left[1],.9+5.26*left[2])],
    ['右灯',488,238,...v(lamp[0],lamp[1],.9+5.26*lamp[2])],
    ['隔离墩',332,347,...v(.46,7.55,1.13)]
  ];
}
function past(before,frame=memorySpot){
  const eye=cityPose(54.78,bijin-56.18),dx=worldX(34,bijin)-eye.x;
  const p=before?{...eye,yaw:Math.atan2(dx,56.18),pitch:Math.atan2(4.542-eye.y,Math.hypot(dx,56.18)),fov:24}:frame;
  const v=project(p,1080,807),roof={s:bijin-26,w:6};
  const gable=(offset,shift,h)=>{
    const lot=blocks.find(t=>Math.abs(t.s-bijin-offset)<.1&&t.back>22&&t.back<25);
    return v([lot.back+.029,lot.s-bijin+shift,h,{s:lot.s,w:lot.wide/2}]);
  };
  return [
    ['白房近角',206,490,...v([32.964,-31.96,3.09,roof])],
    ['白房远角',396,486,...v([32.964,-20.04,3.09,roof])],
    ['墙根近端',205,622,...v([32.964,-31.96,-1.42,roof])],
    ['墙根远端',396,576,...v([32.964,-20.04,-1.42,roof])],
    ['双头灯',471,417,...v(before?[30.328,-6.74,6.28]:[oldLamp.a,oldLamp.u,6.28])],
    ['桥面左',436,525,...v([30.5,-7,.9])],['桥面右',924,528,...v([53.5,-7,.9])],
    ['桥腹',678,554,...v([42,-7,-.48])],
    ['南桥头山墙',240,324,...gable(-16.38,before?3.457:oldGables.near.offset,
      before?1+3*3.065+1.958:oldGables.near.wall+oldGables.near.rise)],
    ['北桥头山墙',551,314,...v([before?31.25:oldGables.far.edge,oldGables.far.station,
      before?4.271+2.889+1.84:oldGables.far.wall+oldGables.far.rise,{s:bijin+12.35,w:4.9865}])]
  ];
}
const rms=rows=>Math.sqrt(rows.reduce((sum,[,x,y,u,v])=>sum+(x-u)**2+(y-v)**2,0)/rows.length);
function arcade(before){
  // The first version of the six-stop route earlier on 15 December.
  // Both poses use the same eye height and start of the actual walk.
  const start=bijinWalk.view(0);
  const point=project(before?{...start,yaw:2.628,pitch:-.051,fov:41.74}:start,720,429);
  const v=(u,d,h)=>point([-d,u,h,plaza]);
  const {left,right,first}=before?{left:41.37,right:45.69,first:8.526}:northDoor;
  const {from,to}=before?{from:34.3,to:37.89}:salePanel;
  const [u,d,angle]=before?[4.63,45.162,2.38]:notices[1];
  const sign=(x,y)=>v(u+x*Math.cos(angle)+.022*Math.sin(angle),d+x*Math.sin(angle)-.022*Math.cos(angle),y);
  const posts=before?[[4.142,43.91],[4.142,46.12],[4.142,47.73]]:innerPosts.slice(1,4);
  const [,col,far]=before?[0,32.45,46.58]:porchColumns[0];
  const [a,x,k]=before?[-5.26,28.35,1]:plazaLamps[2];
  const notice=before?{u:-7.04,d:40.053}:shopBoard;
  return [
    ['北门左上',533,150,...v(-9.526,left,3.772)],['北门右上',633,144,...v(-9.526,right,3.772)],
    ['踏步左下',533,264,...v(-first,left,.91)],['踏步右下',613,266,...v(-first,right,.91)],
    ['门头右上',531,105,...v(-9.54,41.23,4.47)],['门头右下',527,152,...v(-9.54,41.23,3.385)],
    ['促销左上',335,164,...v(-9.663,from,3.326)],['促销右上',443,162,...v(-9.663,to,3.326)],
    ['促销左下',335,240,...v(-9.663,from,1.061)],
    ['廊柱上缘',206,100,...v(-5.45,col,floors[0]-.838)],['廊柱落地',208,251,...v(-5.45,col,.9)],
    ['右柱落地',716,300,...v(-5.45,far,.9)],['灯头',66,124,...v(a,x,.9+5.26*k)],
    ['北门告示',548,236,...v(notice.u,notice.d,1.889)],
    ['近牌左上',251,285,...sign(-.31,1.929)],['近牌右上',316,299,...sign(.31,1.929)],
    ['近牌左下',253,399,...sign(-.31,1.049)],['近牌右下',313,420,...sign(.31,1.049)],
    ...posts.map(([z,t],i)=>['石墩'+(i+1),[88,393,633][i],[352,365,404][i],...v(z,t,1.362)])
  ];
}
function winter(before){
  const p=before?{x:worldX(48.69,bijin-101),s:bijin-101,y:1.48,fov:33}:riverView;
  if(before){
    const dx=worldX(44.3,bijin)-p.x;
    p.yaw=Math.atan2(dx,101);p.pitch=Math.atan2(3.27-p.y,Math.hypot(101,dx));
  }
  const v=project(p,1080,796);
  const right=42+bridgePillars.at(-1);
  return [
    ['桥面东端',372,339,...v([53.5,-7,.91])],
    ['桥脚水线',371,374,...v([53.5,-7,-3.35])],
    ['中柱水线',279,374,...v([42,-5.679,-3.35])],
    ['低横管',284,362,...v([42,-6.26,-1.765])],
    ['末根红柱下端',364,333,...v([right,-bridgeSide,1.31])],
    ['末根红柱横枋',362,296,...v([right,-bridgeSide,6.248])],
    ['下檐挑角',378,270,...v([53.835,-6.882,10.529])],
    ['上檐挑角',352,244,...v([53.18,-6.61,15.32])],
    ['屋脊东端',332,217,...v([48,0,16.36])]
  ];
}
export {square,arcade,past,winter,rms};

export function studies(){
  return [
    ['plaza',720,394,'square2026a.png',landmarks.find(t=>t.name==='碧津广场'),square(false)],
    ['arcade',720,429,'square2026b.png',bijinWalk.view(0),arcade(false)],
    ['historic',1080,807,'bijin1983.jpeg',printView,past(false,printView)],
    ['walk',1080,807,'bijin1983.jpeg',memorySpot,past(false)],
    ['winter',1080,796,'bijin2022.jpeg',riverView,winter(false)],
    ['gate',1920,1440,'gate1.jpg',gateViews.gate,gatePoints()],
    ['spring',950,628,'yapu-well.png',fieldViews.spring,springPoints()]
  ].map(([key,width,height,file,camera,anchors])=>({key,width,height,file,camera,anchors}));
}
