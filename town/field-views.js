// Additional camera studies. Each has a separate walkable return pose.
// The photograph supplies a composition, not a measured lens or a survey.
import {spring,worldX,landmarks,lateral} from './plan.js';

import {landing,inLanding} from './landing.js';
const lensS=landing.s-4.86;
export const fieldViews={
  steps:{fieldLens:'steps',town:true,album:true,name:'鲤鱼桥河畔 · 八角亭与石阶',
    x:worldX(49.63,lensS),s:lensS,y:-1.12,yaw:-1.366,pitch:.069,
    fov:32.4,aspect:869/585,stop:'河畔石阶',button:'石阶对照'},
  spring:{fieldLens:'spring',town:true,album:true,name:'雅浦泉 · 井栏与泉碑',
    x:worldX(101.4005,spring.s-.055),s:spring.s-.055,y:2.4787,yaw:1.549548,pitch:-.105134,
    fov:25.3095,roll:-.005555,aspect:950/628,stop:'雅浦泉',button:'泉碑对照'}
};
export const fieldIndex=p=>landmarks.findIndex(t=>t.name===p.stop);
export const fieldReturn=p=>({...landmarks[fieldIndex(p)]});
export function fieldNearby(p){
  if(p.fieldLens)return fieldViews[p.fieldLens];
  if(inLanding(p.s)&&lateral(p)>10.53&&lateral(p)<43)return fieldViews.steps;
  if(Math.abs(p.s-spring.s)<3.16&&lateral(p)>93.7&&lateral(p)<114.3)return fieldViews.spring;
}
