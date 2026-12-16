// Image-to-polyline distances in the 1080 x 796 study image. There is no
// unique 3D correspondence along a railing. Compare each click with the
// nearest position on the projected line, separately from bridge anchors.
import {bijin,riverView,worldX,waterY} from '../town/plan.js';
import {bankX,serviceLine,bankSections,gardenBend,shore} from '../town/bank-plan.js';
import {streetSections} from '../town/streets.js';
import {smooth} from '../dayou/mesh.js';
import {project} from './bijin-projection.mjs';

const samples=[
  ['东岸蓝管',1,'pipe',[[481,358],[548,375],[604,387],[665,399],[730,428],[805,469],[870,509],[901,564],[935,625],[982,706],[1045,787]]],
  ['东岸栏顶',1,'cap',[[479,340],[544,344],[655,350],[730,356],[805,368],[872,387],[939,417],[1010,449],[1078,481]]],
  ['东岸水际',1,'wet',[[473,407],[530,437],[590,477],[646,517],[700,578],[743,648],[766,692],[808,771]]],
  ['西岸横管',-1,'pipe',[[4,382],[62,376],[116,370],[146,367]]],
  ['西岸栏顶',-1,'cap',[[4,349],[75,345],[120,340],[146,338]]],
  ['西岸水际',-1,'wet',[[4,505],[60,482],[116,460],[138,449]]]
];
const previous={x:worldX(44.987,bijin-120),s:bijin-120,y:2.81,yaw:.448,pitch:-.089,fov:41.32};
function original(s,dir){
  const z=s-bijin+120;
  return shore(dir)-(dir<0?0:4.023*Math.exp(-.5*(z/7.281)**2)*(1-smooth(21,30,Math.abs(z))));
}
// Use the same end stations as the stonework, including district seams.
// The previous view had one curved bank and 2.52 m maximum chords.
function contour(dir,kind,before){
  const view=project(before?previous:riverView,1080,796);
  const line=[];
  function station(s){
    if(s<bijin+(dir>0?-119:-100)||s>bijin-7)return;
    const a=before?original(s,dir):bankX(s,dir);
    const [height,width]=before?[-.022,.26]:serviceLine(s,dir);
    const x=kind==='pipe'?a-dir*width:kind==='cap'?a+dir*.21:a;
    const h=kind==='pipe'?height:kind==='cap'?.9+.97+.166/2:waterY;
    line.push(view([x,s-bijin,h]).slice(0,2));
  }
  for(let start=-26*72;start<bijin;start+=72){
    for(const [l,h,m] of streetSections(start,start+72,false)){
      if(h<bijin-120||l>=bijin-7)continue;
      if(before){
        const count=dir>0&&m>bijin-150&&m<bijin-90?Math.ceil((h-l)/2.52):1;
        for(let i=0;i<count;i++)station(l+(h-l)*i/count);
      }else if(gardenBend(m,dir))bankSections(l,h,dir,station);
      else station(l);
    }
  }
  station(bijin-7);
  return line;
}
function closest(line,x,y){
  let best={d:Infinity};
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],dx=line[i][0]-a,dy=line[i][1]-b;
    const len=dx*dx+dy*dy;
    if(len<1e-9)continue;
    const f=Math.min(1,Math.max(0,((x-a)*dx+(y-b)*dy)/len));
    const u=a+dx*f,v=b+dy*f,d=Math.hypot(x-u,y-v);
    if(d<best.d)best={x,y,u,v,d};
  }
  return best;
}
export function traceError(points){
  return Math.sqrt(points.reduce((sum,p)=>sum+p.d*p.d,0)/points.length);
}
export function bankTraces(before=false){
  return samples.map(([name,dir,kind,picks])=>{
    const line=contour(dir,kind,before);
    const points=picks.map(([x,y],i)=>({name:name+' '+(i+1),...closest(line,x,y)}));
    return {name,kind,points,line,rms:traceError(points)};
  });
}
