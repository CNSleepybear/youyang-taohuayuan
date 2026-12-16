// Camera moves exclusive to the short films. Portrait shots are aimed
// independently and account for the extra field of view in render.js.
import {bijin,worldX,printView,lateral} from '../town/plan.js';
import {mix} from '../dayou/mesh.js';

export function shots(vertical){
  const v=(wide,narrow)=>vertical?narrow:wide;
  const clip=(label,duration,from,to,weather='day')=>({
    label,duration,aim:f=>{
      const t=.59*f+.41*f*f*(3-2*f);
      const [a,u,eye,b,d,h,fov]=from.map((x,i)=>mix(x,to[i],t));
      const s=bijin+u,x=worldX(a,s),dx=worldX(b,bijin+d)-x,dz=d-u;
      return {x,s,y:eye,yaw:Math.atan2(dx,dz),pitch:Math.atan2(h-eye,Math.hypot(dx,dz)),
        fov,weather:weather==='past'?'rain':weather,past:weather==='past',town:true};
    }
  });
  // Cut between eras with a fixed sightline. The vertical format centres
  // more of the open span, while the horizontal one keeps both gables.
  const dz=bijin-printView.s,dx=Math.tan(printView.yaw)*dz;
  const old=[lateral(printView),-dz,printView.y,v(printView.x+dx-worldX(0,bijin),39.5),0,
    v(printView.y+Math.tan(printView.pitch)*Math.hypot(dx,dz),5.44),v(printView.fov,36.39)];
  return [
    clip('旧影',3.2,[52.71,-66.17,5.303,v(31.87,38.3),0,v(7.151,5.663),v(31.65,36.27)],old,'past'),
    clip('河街回望',4,old,[52.356,-57.14,4.217,41.22,-.389,6.51,v(32.3,39.61)]),
    clip('广场转角',3.6,[16.18,3.327,2.53,-19.66,.366,8.93,v(39.8,53.83)],
      [14.75,1.51,2.48,-20.56,.21,7.33,v(40.1,51.41)]),
    clip('内街北门',3.4,[-49.16,7.88,2.48,-39.735,-9.3,1.638,v(41.74,47.2)],
      [-46.38,7.132,2.48,-41.965,-10.133,2.53,v(41.74,43.54)]),
    clip('入桥',3.6,[16.093,-4.94,2.51,41.22,1.241,10.219,v(61.71,60.5)],
      [19.719,-5.023,2.49,41.51,.326,10.351,v(65.13,66.41)]),
    clip('廊下',3.2,[33.694,-5.083,2.49,48.734,v(-3.89,-4.77),3.91,v(65.6,61.77)],
      [38.258,-5.113,2.49,48.753,v(-1.883,-4.61),3.441,v(63.36,57.1)]),
    clip('东桥头',3.2,[70.43,-5.108,2.49,98.676,v(6.714,6.12),6.267,v(45.63,47.63)],
      [74.227,-5.133,2.475,98.676,v(3.154,5.171),7.391,v(43.74,46.8)]),
    clip('木窗临水',3.6,[55.297,30.91,2.534,30.714,v(27.622,26.17),4.691,v(40.531,34.74)],
      [55.263,36.19,2.57,30.777,v(29.01,27.55),5.668,v(40.16,34.02)]),
    clip('雨暮',3.8,[35.03,-31.23,.485,42,-3.15,3.971,v(52.4,56.11)],
      [37.54,-28.31,.707,42,-3.35,7.381,v(48.95,58.47)],'rain'),
    clip('灯起',4.4,[40.76,-33.78,.886,42,-.87,6.17,v(41.63,58.71)],
      [39.47,-39.61,1.367,42,-.55,6.11,v(40.18,57.074)],'blue')
  ];
}
