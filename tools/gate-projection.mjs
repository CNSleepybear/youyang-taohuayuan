// The image measurements below were picked at half size in the local
// gate1 study. Report and export in the original 1920 x 1440 pixels.
// Hold the camera fixed when comparing geometry. No invented matches
// between the eight former and seven current parapet panels.
import {gateViews,worldX} from '../town/plan.js';
import {gate,archways,castings,gateBoard,pavilions,hanging,parapets,topOf} from '../town/gate-plan.js';
const former={
  openings:[[-5.678,1.127,4.013],[0,2.266,5.242],[5.678,1.127,4.013]],
  statues:[-3.844,2.996,3.937],board:{height:8.832,offset:.146,name:6.692,inset:.813}
};
function projection(p){
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw),u=Math.cos(p.pitch),v=Math.sin(p.pitch);
  const r=Math.cos(p.roll||0),k=Math.sin(p.roll||0);
  const focal=540/Math.tan(p.fov*Math.PI/360);
  return (x,d,y)=>{
    const z=gate.s+d,a=worldX(gate.a+x,z);
    const dx=a-p.x,dz=z-p.s,forward=dx*s+dz*c;
    const w=dx*c-dz*s,h=(y-p.y)*u-forward*v,f=focal/(forward*u+(y-p.y)*v);
    return [960+(w*r+h*k)*f,720-(h*r-w*k)*f,[a,y,-z]];
  };
}
export function gatePoints(before=false,shared=false){
  const rows=[],point=projection(gateViews.gate);
  const add=(name,[x,y],...coords)=>rows.push([name,x*2,y*2,...point(...coords)]);
  const openings=before?former.openings:archways;
  const anchors=[
    [[126,627],[234,634],[155,463],[255,463],[214,419]],
    [[342,637],[567,642],[361,397],[559,397],[462,310]],
    [[680,646],[802,645],[668,460],[778,460],[713,416]]
  ];
  for(const [j,[x,r,h]] of openings.entries()){
    const label=['左券','中券','右券'][j];
    const [l,t,u,v,w]=anchors[j];
    add(label+'左脚',l,x-r,-gate.z-.166,.918);
    add(label+'右脚',t,x+r,-gate.z-.166,.918);
    add(label+'左起拱',u,x-r,-gate.z-.182,h);
    add(label+'右起拱',v,x+r,-gate.z-.182,h);
    add(label+'内弧顶',w,x,-gate.z-.182,h+r);
  }
  const plaque=before?former.board:gateBoard;
  for(const [i,dir] of [-1,1].entries()){
    const side=i?'右':'左',v=-gate.z-plaque.offset-.128,z=-gate.z+plaque.inset-.048;
    add('酉州匾'+side+'上',[[349,223],[579,217]][i],dir*2.582,v,plaque.height+.58);
    add('酉州匾'+side+'下',[[348,274],[581,268]][i],dir*2.582,v,plaque.height-.58);
    add('南门牌'+side+'上',[[439,333],[488,333]][i],dir*.578,z,plaque.name+.228);
    add('南门牌'+side+'下',[[439,352],[488,352]][i],dir*.578,z,plaque.name-.228);
    const main=pavilions[0],wing=pavilions[i+1];
    const eave=(t,j,u,d,y)=>before?[dir*(t===main?u:8.22+u),d,gate.top+y]:
      [t.x+dir*u*t.roofs[j].width,t.d+d*t.depth,gate.top+y*t.height];
    add('主楼下檐'+side,[[253,87],[732,69]][i],...eave(main,0,5.572,-4.708,4.48));
    // The upper right tip is outside the photograph.
    if(!i)add('主楼上檐左',[336,7],...eave(main,1,4.554,-3.984,6.686));
    add(side+'亭宝顶',[[185,43],[797,11]][i],...eave(wing,1,0,0,6.126));
    add(side+'亭上檐内角',[[218,40],[754,13]][i],...eave(wing,1,-2.058,-2.74,5.412));
    const lamp=(t,j,u,d,y)=>{
      if(before)return [dir*(t===main?u:8.22+u),d,y];
      const l=hanging.find(o=>o.t===t&&o.roof===t.roofs[j]&&o.d<t.d&&Math.sign(o.x-t.x)===dir*Math.sign(u));
      return [l.x,l.d,l.y];
    };
    add('主楼下檐'+side+'灯',[[276,152],[707,139]][i],...lamp(main,0,4.96,-4.304,12.785));
    add('主楼上檐'+side+'灯',[[376,83],[607,71]][i],...lamp(main,1,3.809,-3.468,15.107));
    add(side+'亭下檐灯',[[209,139],[752,119]][i],...lamp(wing,0,-1.86,-3.016,12.463));
    // The previous model only had an OUTER lamp on the upper roof.
    if(!before&&!shared)add(side+'亭上檐灯',[[205,90],[764,64]][i],...lamp(wing,1,-1.498,-2.482,14.179));
  }
  for(const [i,[u,type]] of castings.entries()){
    const name=['左像','右内像','右外像'][i],x=before?former.statues[i]:u;
    add(name+'基座',[[273,650],[594,663],[658,653]][i],x,-5.193,.929);
    add(name+'像顶',[[280,530],[592,535],[658,534]][i],x,-5.193,.929+(type?2.066:1.99)*(before?1:1.067));
  }
  if(before||shared)return rows;
  const [front,,right]=parapets;
  for(const [i,at] of [[139,167],[235,165],[334,162],[433,159],[534,156],[640,151],[728,148],[818,145]].entries())
    add('正面栏柱 '+(i+1),at,front.start+i*front.w,-front.z,front.base+front.h*1.644);
  add('右退台边柱',[936,161],right.end,-right.z,right.base+1.644*right.h);
  add('正面左肩',[124,216],-gate.edge,-gate.z,gate.top);
  add('正面右肩',[821,192],gate.edge,-gate.z,gate.top);
  add('左下墙脚',[43,634],-topOf(.918),-gate.z,.918);
  return rows;
}
