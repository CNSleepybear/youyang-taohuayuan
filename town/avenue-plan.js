import {comfort,atComfort} from './trading-plan.js';
import {hostel,inn,hostelWalk} from './inn-plan.js';
// Independent survey marks in scene metres. These are bounded by existing
// parcel joints, not cadastral boundaries. u is right in an elevation view.
// The footprints remain available without importing a single mesh in the walker.
export const avenueside=[
  // Place, road, side, centre, half-length, front, depth, upper floors, type.
  ['土家八千',84,1,-3228.9565,32.053,17.41,20.71,5,'terrace','bqname'],
  ['新闻中心',0,1,-3293.4133,15.952,12.516,11.46,4,'news'],
  ['人社',0,-1,-3269.1739,24.009,19.144,16.671,5,'public'],
  ['供电',84,1,-3132.4348,32.053,18.739,18.665,6,'public'],
  ['法院',0,-1,-3025.3954,26.383,22.483,18.142,5,'public'],
  ['华淞宾馆',0,-1,hostel.s,hostel.w,11.126,40.52,3,'lane'],
  ['御锦湾酒店',0,1,inn.s,inn.w,10.984,13.636,6,'inn'],
  ['党校',0,-1,-2400.0341,32.214,20.401,17.21,5,'public'],
  ['城市便捷酒店',0,-1,comfort.s,comfort.w,12.656,25.171,8,'comfort'],
  ['水利',0,-1,-821.707,19.169,18.169,16.473,4,'public'],
  ['伴山华府',84,1,-2999.9675,34.513,12.062,21.104,7,'estate','bsname'],
  ['盛世华典',84,1,-2696.6135,25.822,12.634,18.938,15,'estate','hdname'],
  ['酉州花园',0,-1,-2717.0526,25.74,11.796,22.19,6,'estate','yzname'],
  ['阳光佳苑',84,1,-2384.6434,25.782,11.866,20.33,7,'estate','ygname'],
  ['渝都百货',84,1,-1691.3439,25.806,13.323,16.126,6,'shop']
].map(([name,road,side,s,w,face,depth,floors,form,plate])=>({
  name,road,side,s,w,face,depth,floors,form,plate,
  inner:road?side<0:side>0,front:road+side*face,back:road+side*(face+depth),
  seed:-Math.round(s*19),wide:2*w
}));

export function landmarksIn(lots){
  // Replacement happens after subdivision to avoid re-seeding the other bank.
  return lots.filter(t=>!avenueside.some(b=>b.road===t.road&&b.side===t.side&&Math.abs(b.s-t.s)<b.w))
    .concat(avenueside);
}

export function apron(t,d,u){
  const h=Math.abs(u);
  if(h>t.w-.55)return false;
  if(t.form==='comfort')return atComfort(d,u);
  if(t.form==='lane')return hostelWalk(d,u);
  if(t.form==='shop'){
    if(Math.abs(u+7.793)<2.008)return d<t.face+1.316;
    return d<t.face-2.042;
  }
  if(t.form==='estate'){
    const end=t.name==='酉州花园'?-1.79:0;
    if(d<t.face-.964)return true;
    return d<t.face+3.33&&u>end+1.033&&u<end+2.3;
  }
  if(t.form==='terrace'){
    if(d>16.641||Math.abs(u-17.56)<3.23&&d>11.637&&d<13.443)return false;
    if(h<6.32)return true;
    return d<11.806||d>14.962;
  }
  if(t.form==='public'){
    const [half,slot]=({法院:[8.926,0],党校:[6.479,-2.311],人社:[6.281,1.534],供电:[7.621,3.916],水利:[5.204,0]})[t.name];
    if(Math.abs(u-slot)>half+.512)return d<11.582;
    return d<t.face-5.117;
  }
  return false;
}

