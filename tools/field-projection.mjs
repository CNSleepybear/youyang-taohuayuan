// Front elevations read in pixels from the local study prints. All depths
// and heights are nominal scene dimensions. The residuals describe this
// particular framing, never the accuracy of a survey in metres.
import {spring,springCentre,worldX,parcelOffset} from '../town/plan.js';
import {fieldViews} from '../town/field-views.js';

export function viewport(p,width,height){
 const c=Math.cos(p.yaw),s=Math.sin(p.yaw),u=Math.cos(p.pitch),v=Math.sin(p.pitch);
 const r=Math.cos(p.roll||0),k=Math.sin(p.roll||0);
 const focal=width*9/32/Math.tan(p.fov*Math.PI/360);
 return (x,z,y)=>{
  const dx=x-p.x,dz=z-p.s,forward=dx*s+dz*c;
  const w=dx*c-dz*s,h=(y-p.y)*u-forward*v,f=focal/(forward*u+(y-p.y)*v);
  return [width*.5+(w*r+h*k)*f,height*.5-(h*r-w*k)*f,[x,y,-z]];
 };
}

const springCoords=[
 ['泉碑左上',272,156,-1.096,.2465,1.6145],
 ['泉碑右上',712,156,1.096,.2465,1.6145],
 ['碑帽左上',371,32,-.592,.207,2.195],
 ['碑帽右上',618,32,.592,.207,2.195],
 ['碑帽左下',371,152,-.591,.207,1.611],
 ['碑帽右下',618,152,.591,.207,1.611],
 ['保护点左',396,81,-.4925,.191,1.954],
 ['保护点右',594,81,.4925,.191,1.954],
 ['左柱头',129,253,-1.448,1.448,1.270],
 ['中柱头',488,251,0,1.448,1.270],
 ['右柱头',848,251,1.448,1.448,1.270],
 ['左侧望柱',213,238,-1.448,0,1.270],
 ['右侧望柱',766,235,1.448,0,1.270],
 ['左后望柱',270,225,-1.448,-1.448,1.270],
 ['右后望柱',716,223,1.448,-1.448,1.270],
 ['左柱脚',126,519,-1.448,1.554,.179],
 ['中柱脚',488,524,0,1.554,.179],
 ['右柱脚',849,516,1.448,1.554,.179],
 ['左栏顶',151,314,-1.348,1.5235,1.0215],
 ['右栏顶',824,313,1.348,1.5235,1.0215],
 ['左栏板上沿',155,376,-1.335,1.5625,.767],
 ['右栏板上沿',821,374,1.335,1.5625,.767],
 ['左浮雕中心',309,441,-.724,1.55,.479],
 ['右浮雕中心',670,439,.724,1.55,.479],
 ['基座左沿',61,541,-1.684,1.692,.1965],
 ['基座右沿',914,535,1.684,1.692,.1965],
 ['左下角',65,592,-1.667,1.658,.0005],
 ['右下角',910,584,1.667,1.658,.0005]
];

export const originalSpring={
  x:worldX(100.18,spring.s-.226),s:spring.s-.226,y:2.491,
  yaw:1.5407527271532468,pitch:-.075,fov:29.6
};
export function springPoints(p=fieldViews.spring,before=false){
  const project=viewport(p,950,628);
  return springCoords.map(([name,u,v,x,d,h],j)=>{
    // Old marker and railing measurements above. The new carving is a
    // separate set in tools/yapu_spring.py. The alley still follows the
    // street chord but the stone square is no longer sheared along it.
    if(!before){
      if(j<2)h=1.7435;
      else if(j<8){
        if(j<6)x=Math.sign(x)*.614;
        x+=.021;
        h=j<4?2.346:j<6?1.742:2.104;
      }else if(j<15)h=1.321;
      else if(j<18)h=.2115;
      else if(j<20)h=1.0795;
      else if(j<22)h=.829;
      else if(j<24)h=.548;
      else if(j<26)h=.2155;
      if(j>=26)h=-.0025;
    }
    const s=spring.s-x;
    const X=before?worldX(spring.a-d,s)+parcelOffset(spring,-x):springCentre()-d;
    return [name,u,v,...project(X,s,spring.level+h)];
  });
}
