import * as T from '../dayou/engine.js';
import {clamp,rng,mix,smooth,TAU} from '../dayou/mesh.js';
import {rehearsal,danceFoot,beat} from './dance.js';
import {gardenS,games,tableU,stations} from './garden-plan.js';
import {inn,carParks} from './inn-plan.js';
import {quayParked} from './plan.js';
import {mallDoor} from './jiahui.js';
import {comfort,entryPoint} from './trading-plan.js';
import {doorModel,slideDoor} from './inn.js';
import {red} from './hongjun-plan.js';
import {landing,inLanding,lookoutPath} from './landing.js';
import {crossings,postalLane,south,schools,schoolA,hospitalA,bend,east,roads,lateral,river,bijin,sites,fixtures,facing,pavement,bankEnd,firstTown,westInset,parked,bazaar,griddle,breakfastTables,parcelOffset} from './plan.js';
import {MovingModel,pedestrian,seated} from './people.js';
import {stairPeople} from './stairwalk.js';
import {coachGlass} from './coach.js';
import {luggage,passengers,springWalk} from './travellers.js';
import {looks} from './tailor.js';
import {trafficState,stopList,approach,redPhase,phases,brakeAt} from './transit.js';
import {promenaders,atLights,westFile,plazaFile} from './walkers.js';
import {Passing} from './passing.js';
import {gate,gateStands,gateVisitors,teaStation} from './gate-plan.js';
import {bridgeWalkers,plazaWalkers,plazaVisitors,oldWalkers} from './bijin-people.js';
import {districtTraffic,postalStops,turnSpeed,alignAtStart} from './turns.js';
import {vehicle,fleet,busGlass,carGlass} from './cars.js';

const wrap=(n,m)=>((n%m)+m)%m;
const lanes=[-3.84,.02,3.84],width=434,height=292,ppm=2;
// Metric traffic loops. The north turn is the approach to 邮政桥. Vehicles
// change direction along a quarter circle, so rear axles follow the cab.
export function loop(k){
  const offset=lanes[k],left=offset,right=east-offset,r=10-offset*.6;
  const bottom=south-54+offset*.69,top=-265+postalLane(offset);
  const across=right-left-r*2,down=top-bottom-r*2,turn=Math.PI*r*.5;
  const half=down+across+turn*2,total=half*2;
  function point(distance){
    const d=wrap(distance,total),back=d>=half;
    let t=d%half,a,s,turning=0;
    if(t<down){a=left;s=top-r-t}
    else if((t-=down)<turn){
      const f=t/r;
      a=left+r-r*Math.cos(f);s=bottom+r-r*Math.sin(f);turning=f;
    }else if((t-=turn)<across){
      a=left+r+t;s=bottom;turning=Math.PI/2;
    }else{
      const f=(t-across)/r;
      a=right-r+r*Math.sin(f);s=bottom+r-r*Math.cos(f);turning=Math.PI/2+f;
    }
    if(back){a=left+right-a;s=top+bottom-s}
    const yaw=(back?TAU:Math.PI)-turning+facing(s)*Math.abs(Math.cos(turning));
    return {a,s,yaw,x:bend(s)+a};
  }
  return {total,point};
}
// Low resolution projected light for tyre contact, headlights and foot shadows.
// It follows the camera, and its RGB addition is separate from the mirror.
class Footprints {
  data=new Uint8Array(width*height*4);
  constructor(uniforms){
    const t=this.map=new T.DataTexture(this.data,width,height);
    t.minFilter=t.magFilter=T.LinearFilter;
    uniforms.movingLights={value:t};
    uniforms.patchS={value:0};uniforms.patchX={value:0};this.uniforms=uniforms;
    this.start(0,0);
  }
  // A second, much finer single channel around the walker resolves contact
  // at each planted foot. The coarse map also carries vehicle lighting.
  start(s,x){
    if(!this.ink){
      const ink=this.ink=new Uint8Array(512*512);
      const t=this.detail=new T.DataTexture(ink,512,512,T.RedFormat);
      t.magFilter=t.minFilter=T.LinearFilter;
      this.uniforms.shoes={value:t};
      this.uniforms.shoeOrigin={value:new T.Vector2()};
    }
    this.ink.fill(0);
    this.x=Math.floor(x);
    this.shift=bend(Math.floor(s));
    this.uniforms.patchX.value=this.shift;
    this.uniforms.shoeOrigin.value.set(this.x+this.shift,Math.floor(s));
    this.detail.needsUpdate=true;
    this.data.fill(0);
    this.origin=Math.floor(s);
    this.uniforms.patchS.value=this.origin;
  }
  stamp(x,s,yaw,r,w,shade,origin=s){
    x+=bend(origin)-this.shift;
    const u=Math.sin(yaw),v=Math.cos(yaw);
    const cx=(x-this.x)*12+256,cy=(s-this.origin)*12+256;
    const radius=Math.ceil(Math.max(r,w)*12);
    for(let j=Math.max(0,Math.floor(cy-radius));j<=Math.min(cy+radius,511);j++){
      for(let i=Math.max(0,Math.floor(cx-radius));i<=Math.min(cx+radius,511);i++){
        const a=(i-cx)/12,b=(j-cy)/12;
        const e=((a*u+b*v)/r)**2+((a*v-b*u)/w)**2;
        if(e<1){
          const n=i+512*j;
          this.ink[n]=Math.round(255-(255-this.ink[n])*(1-shade*(1-e)**2));
        }
      }
    }
  }
  grounded(a,s,yaw,h,t){
    const u=Math.sin(yaw),v=Math.cos(yaw);
    this.draw(a,s,.67,.61,.36);
    if(Math.hypot(a-this.x,s-this.origin)>21)return;
    this.stamp(a-.26,s+.198,-.99,1.126,.47,.393,s);
    this.stamp(a,s,0,.574,.464,.391);
    for(const side of [-1,1]){
      const foot=danceFoot(t,side);
      this.stamp(a+h*(foot.x*v+foot.z*u),s+h*(foot.z*v-foot.x*u),yaw,.202,.096,.956*foot.weight,s);
    }
  }
  contact(x,s,yaw,h,time,model,pace,seed,still){
    const d=Math.hypot(x-this.x,s-this.origin);
    const k=1-smooth(14,19,d);
    this.draw(x,s,.67,.621,.66-.439*k);
    if(k<=0)return;
    this.stamp(x-.23,s+.153,-.992,.982,.492,.43*k,s);
    this.stamp(x,s,0,.489,.564,.53*k);
    const u=Math.sin(yaw),v=Math.cos(yaw);
    for(const sign of [-1,1]){
      const p=wrap(time*pace/h/1.201+model.userData.start+seed+(sign<0?.5:0),1);
      const t=Math.max(0,(p-.5)*2),z=still?sign*.047:p<.5?(p-.25)*1.201:.30025*Math.cos(t*Math.PI)+.054*Math.sin(t*TAU);
      const step=(.044-z)*h,a=sign*.091*h;
      const pressure=still?1:1-.89*Math.sin(Math.PI*t);
      this.stamp(x+u*step+v*a,s+v*step-u*a,yaw,.297,.16,.91*k*pressure,s);
    }
  }
  draw(x,s,rx,rs,occlusion,lit=0,origin=s){
    x+=bend(origin)-this.shift;
    const cx=(x+98)*ppm,cy=(s-this.origin)*ppm+height*.5;
    rx*=ppm;rs*=ppm;
    if(cx< -rx||cx>width+rx||cy< -rs||cy>height+rs)return;
    for(let y=Math.max(0,Math.floor(cy-rs));y<=Math.min(height-1,cy+rs);y++){
      const q=((y-cy)/rs)**2;
      for(let i=Math.max(0,Math.floor(cx-rx));i<=Math.min(width-1,cx+rx);i++){
        const k=4*(y*width+i),v=Math.min(1,1.47*Math.max(0,1-q-((i-cx)/rx)**2));
        this.data[k+3]=Math.max(this.data[k+3],v*occlusion*255);
        if(lit){
          const f=v*v*lit;
          this.data[k]=Math.min(255,this.data[k]+f*241);
          this.data[k+1]=Math.min(255,this.data[k+1]+f*208);
          this.data[k+2]=Math.min(255,this.data[k+2]+f*149);
        }
      }
    }
  }
}
export class Life {
  passing=new Passing();
  models=new Map();
  roads=[];
  bodies=[];
  walker=new T.Object3D();
  constructor(world,materials){
    this.world=world;this.mat=materials.prop;this.panes=materials.panes;
    this.kit=materials.kit;
    this.light=new Footprints(materials.uni);
    this.stepFeet=Array.from({length:4},()=>new T.Vector4(0,-101,0,0));
    materials.uni.stepFeet={value:this.stepFeet};
    const r=rng(3034);
    for(let k=0;k<2;k++){
      const lane=loop(k);
      const n=[43,56][k],step=lane.total/n;
      const list=Array.from({length:n},(_,i)=>({
        d:step*(i+r(.08,.81)),v:0,line:i%8===1?102:101,hold:0,served:null,
        model:k===0&&i%4===1?6:i%5===0?0:Math.floor(r(0,6))
      }));
      if(k===0){
        // An approaching 102 and a 101 on the east bank at opening time.
        for(const [a,s,line] of [[-3.84,-2740,102],[87.84,-1672,101]]){
          const d0=a<0?(-265+postalLane(-3.84)-12.304-s):lane.total*.5+s-(south-54-3.84*.69+12.304);
          const pick=list.reduce((best,v)=>Math.abs(v.d-d0)<Math.abs(best.d-d0)?v:best);
          pick.d=d0;pick.line=line;pick.model=6;
        }
        list.sort((a,b)=>a.d-b.d);
      }
      for(const car of list){
        const {a,s}=lane.point(car.d);
        for(const i of phases){
          if(redPhase(0,i)<brakeAt)continue;
          const dist=(crossings[i].s-s)*(a>42?1:-1);
          const length=car.model>=6?4.85:2.3;
          if(dist>-11-length&&dist<13+length)car.d+=dist-13-length;
        }
      }
      this.roads.push({...lane,list,stops:postalStops(lanes[k],lane.total),rate:[7.5,8.9][k]});
    }
    this.roads.push(...districtTraffic());
    this.roads.forEach(alignAtStart);
    this.carsAtRest=parked.map(([a,z,k])=>[a,bijin+z,k,a>65?-1.573:1.537])
      .concat(quayParked.map(({a,s,k,yaw})=>[a,s,k,yaw]))
      .concat(carParks.map(([p,x,u,k,angle])=>[x+parcelOffset(p,u),p.s+u,k,angle]));
    this.coaches=fixtures.filter(o=>o.kind==='coach');
    this.stops=fixtures.filter(o=>o.kind==='vendor');
  }
  model(type,id,old,rest,near=false){
    const dry=type==='walker'&&!old&&(rest==='browse'||this.mat.uniforms.cloudDay.value+this.mat.uniforms.blueHour.value>.55);
    const key=type+(dry?'d':'')+id+(old?'o':'')+(rest==='browse'?'b':rest?'s':'')+(near?'n':'');
    if(this.models.has(key))return this.models.get(key);
    const b=new MovingModel();
    const material=type==='panes'?this.panes:this.mat;
    if(type==='door'||type==='panes'&&id===4)doorModel(b,type==='panes');
    else if(type==='panes')id===3?coachGlass(b):id?carGlass(b,this.kit,id===2):busGlass(b);
    else if(type==='car')vehicle(b,id,this.kit,rest,!near);
    else if(type==='seat'||type==='diner'||type==='chess')seated(b,id,near,type==='diner',type==='chess');
    else if(type==='wait'||type==='travel'||type==='photo'){
      pedestrian(b,id,false,type,true,near);
      if(type!=='photo')luggage(b,this.kit,id,near);
    }
    else if(type==='desk'||type==='wheel'||type==='twist'||type==='stairs'||type==='cook'||type==='prep'||type==='dance')pedestrian(b,id,false,type,true,near);
    else pedestrian(b,id,old,rest,dry,near);
    const obj=b.finish(material);
    const m=new T.InstancedMesh(obj.geometry,material,32);
    m.userData.start=b.phase;
    // The same instanced transforms, including the walking phase, feed
    // the top-down rain pass. Keep detailed bodies out of the umbrella draw.
    if(b.rainCover)m.userData.rainCover=b.rainCover;
    else if(type==='car'||type==='panes'&&id!==4){
      m.userData.rainCover={start:0,count:obj.geometry.index.count,reach:6};
    }
    m.name='酉阳 / '+key;m.count=0;m.frustumCulled=false;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.matrixAutoUpdate=false;
    this.models.set(key,m);this.world.add(m);
    return m;
  }
  put(m,a,y,s,yaw,size=1,velocity=0,phase=0,steps){
    if(m.count>=32)return;
    const obj=this.walker;
    obj.position.set(a+bend(s),y,-s);
    obj.rotation.y=-yaw;
    obj.scale.setScalar(size);
    obj.updateMatrix();
    const e=obj.matrix.elements;
    if(steps){
      // The unused homogeneous row holds the local Y,Z targets for both ankles.
      e[3]=steps.right.y;e[7]=steps.right.z;e[11]=steps.left.y;e[15]=steps.left.z;
    }else{
      e[3]=velocity;e[7]=1/size;e[11]=phase;
    }
    m.setMatrixAt(m.count++,obj.matrix);
  }
  traffic(p,dt,t){
    let closest=Infinity;
    const guided=this.guided;
    this.guided=false;
    const zebra=bijin-8.928;
    const crossing=p.localWalk&&Math.abs(p.s-zebra)<2.35&&Math.abs(lateral(p))<9;
    for(const lane of this.roads){
      const {list,total,rate,point}=lane;
      for(let i=0;i<list.length;i++){
        const car=list[i],next=list[(i+1)%list.length];
        const bus=fleet[car.model].bus,otherBus=fleet[next.model].bus;
        const len=bus?4.87:2.42;
        const gap=wrap(next.d-car.d,total)-len-(otherBus?5:2.5);
        let speed=rate*smooth(2,13,gap);
        const pos=point(car.d),dx=p.x-pos.x,ds=p.s-pos.s;
        const d=Math.hypot(dx,ds);
        speed=Math.min(speed,turnSpeed(lane,car,t,gap));
        if(!lane.local)speed=Math.min(speed,trafficState(car,pos,bus,t,dt,crossings,gap));
        if(d<36&&!p.deck){
          const f=Math.cos(pos.yaw),u=Math.sin(pos.yaw),ahead=dx*u+ds*f;
          const side=Math.abs(dx*f-ds*u);
          if(crossing&&Math.abs(pos.a)<7.26&&Math.abs(f)>.87){
            // Yield across the whole zebra, including the far lane. A car
            // whose nose is already on the stripes must clear the walker.
            const gapToZebra=(zebra-pos.s)*Math.sign(f)-len;
            if(gapToZebra>1.24)speed*=smooth(2.183,13.86,gapToZebra);
          }else if(guided){
            // The current heading alone misses a walker on the far side
            // of an arc. Test the approaching bumper on the curved lane.
            if(d<len+15&&ahead>0)for(let h=Math.max(.24,d-len-2);h<14;h+=.66){
              const v=point(car.d+h),f=Math.cos(v.yaw),u=Math.sin(v.yaw);
              const x=p.x-v.x,s=p.s-v.s;
              if(Math.abs(x*u+s*f)>len+.62||Math.abs(x*f-s*u)>(bus?1.85:1.58))continue;
              speed*=smooth(1.85,12,h);
              break;
            }
          }else if(ahead>0&&side<(bus?2.72:2.35))speed*=smooth(len+2.62,len+14.7,ahead);
        }
        car.v=approach(car.v,speed,dt);
        car.d=wrap(car.d+car.v*dt,total);
        if(d>this.range+9)continue;
        const {a,s,yaw,x}=point(car.d);
        if(s<south-35)continue;
        const k=bus?6+(a<42?1:0)+(car.line===102?2:0):car.model;
        const v=Math.cos(yaw),u=Math.sin(yaw);
        const body={x,s,cos:v,sin:u,half:len,width:bus?1.29:1.026};
        if(d<13){
          body.path=point;body.station=car.d;body.speed=car.v;
          this.bodies.push(body);
        }
        if(d<closest){
          closest=d;this.nearest={dx:x-p.x,ds:s-p.s,distance:d,speed:car.v};
        }
        // Fade out through the near plane if the user explicitly seeks onto
        // a vehicle. Braking and collision normally keep the body out of view.
        if(!p.deck&&Math.abs(dx*u+ds*v)<len+.21&&Math.abs(dx*v-ds*u)<body.width+.18)continue;
        const stay=car.served?3.2+.39*(car.served.index%4):0;
        const opened=car.hold>0?smooth(.12,.93,Math.min(stay-car.hold,car.hold)):0;
        const fine=!bus&&d<this.detail*2.11;
        this.put(this.model('car',k,false,false,fine),a,.771,s,yaw,1,opened,car.d);
        if(bus||fine)this.put(this.model('panes',bus?0:fleet[k].van?2:1,false,false),a,.771,s,yaw,1,opened);
        if(d<24){
          const wheelbase=bus?[-2.911,2.388]:fleet[k].van?[-1.391,1.467]:[-1.323,1.393];
          const wheelTrack=bus?1.16:.844;
          for(const side of [-1,1])for(const z of wheelbase){
            this.light.stamp(a+u*z+v*wheelTrack*side,s+v*z-u*wheelTrack*side,yaw,.614,.296,.964,s);
          }
          this.light.stamp(a,s,yaw,len*1.39,bus?1.987:1.491,.59);
          for(const z of [-.76,.74])this.light.stamp(a+u*z*len,s+v*z*len,yaw,len*.487,bus?1.666:1.292,.636,s);
        }
        const dw=bus?1.88:1.48;
        this.light.draw(a,s,Math.abs(v)*dw+Math.abs(u)*len*1.27,Math.abs(u)*dw+Math.abs(v)*len*1.27,.89);
        for(const side of [-1,1]){
          const h=side*.79,f=len+3.04;
          this.light.draw(a+u*f+h*v,s+v*f-h*u,Math.abs(u)*5.64+1.39,Math.abs(v)*5.64+1.39,0,bus?.46:.32,s);
        }
      }
    }
  }
  parked(p){
    for(const o of this.coaches){
      if(Math.abs(p.s-o.s)>220)continue;
      const dir=-o.site.side;
      this.put(this.model('panes',3,false,true),o.a,.9,o.s,dir>0?0:Math.PI);
      if(Math.abs(p.s-o.s)<29){
        const x=z=>o.a+bend(o.s)-bend(o.s+dir*z);
        this.light.stamp(o.a,o.s,0,6.21,1.727,.68);
        for(const z of [-3.409,0,3.489])this.light.stamp(x(z),o.s+dir*z,0,2.718,1.438,.623);
        for(const z of [-2.984,2.692])for(const side of [-1,1]){
          this.light.stamp(x(z)+side*1.154,o.s+dir*z,0,.588,.316,.993);
        }
      }
    }
    for(const [a,s,k,angle] of this.carsAtRest){
      const d=Math.hypot(a-lateral(p),s-p.s);
      if(d>this.range)continue;
      const fine=d<this.detail*2.11;
      this.put(this.model('car',k,false,true,fine),a,.908,s,angle);
      if(fine)this.put(this.model('panes',fleet[k].van?2:1,false,false),a,.908,s,angle);
      const c=Math.abs(Math.cos(angle));
      this.light.draw(a,s,2.87-1.506*c,1.364+1.506*c,.89);
      if(d<25){
        const u=Math.sin(angle),v=Math.cos(angle);
        this.light.stamp(a,s,angle,3.41,1.433,.658);
        const van=fleet[k].van;
        for(const k of [-1,1])for(const z of van?[-1.391,1.467]:[-1.323,1.393]){
          this.light.stamp(a+u*z+v*.813*k,s+v*z-u*.813*k,angle,.476,.244,.973,s);
        }
        for(const end of [-1,1])this.light.stamp(a+u*end*1.67,s+v*end*1.67,angle,1.194,1.265,.642,s);
      }
    }
  }
  pedestrians(p,time,old){
    const range=old?99:this.range*.79,player=lateral(p);
    // Visitors can look straight down from a landing. A person on the
    // pavement below should neither disappear nor dodge a walker upstairs.
    const aboveStreet=p.deck&&p.y>3.62;
    this.passing.begin(p,time);
    const person=(a,s,yaw,id,still=false,h=.9,scale=1,pace=1.09,stream='')=>{
      let stride=0;
      if(stream&&!aboveStreet&&Math.abs(a-player)<5&&Math.abs(s-p.s)<5){
        const q=this.passing.move(stream+':'+id,a,s,yaw,pace,this);
        if(q){a=q.a;s=q.s;h=pavement(a,s);yaw=q.yaw;stride=q.stride}
      }
      const d=Math.hypot(player-a,p.s-s);
      if(d>range||d<.72&&!aboveStreet)return;
      const height=(.932+(id%8)*.016)*(id%looks===5||id%looks===2?.977:1);
      const grip=still==='wait'||still==='travel';
      const type=grip||still==='photo'?still:'walker';
      const walker=this.model(type,id%looks,old,still,d<this.detail);
      const phase=id*.032286+stride/(scale*height*1.201);
      this.put(walker,a,h,s,yaw,scale*height,pace,phase);
      this.light.contact(a,s,yaw,scale*height,time,walker,pace,phase,still&&still!=='travel');
      if(grip&&d<19){
        const h=scale*height,c=Math.cos(yaw)*h,u=Math.sin(yaw)*h;
        this.light.stamp(a+c*.376+u*.034,s-u*.376+c*.034,yaw,.259*h,.328*h,.939,s);
      }
    };
    const sit=(a,s,yaw,id,h=.9)=>{
      const d=Math.hypot(player-a,p.s-s);
      if(old||d>range||d<.517)return;
      const model=this.model(h===griddle.level?'diner':'seat',id,false,true,d<this.detail);
      this.put(model,a,h,s,yaw,1,0,id*.037);
      this.light.draw(a,s,.497,.479,.59);
    };
    if(!old&&Math.abs(p.s-comfort.s)<range+29){
      for(const [u,d,face,id,mode] of [[12.637,28.643,-3.04,13,'wait'],[13.765,28.993,-2.884,7,'wait'],
        [18.487,23.992,.693,6,'browse'],[13.321,33.996,-2.312,15,true]]){
        person(-d+parcelOffset(comfort,u),comfort.s+u,face,id,mode,.919);
      }
    }
    if(!old&&Math.abs(p.s-inn.s)<range&&player<43){
      const u=inn.z+8.183,a=inn.x+.617+parcelOffset(inn,u);
      this.put(this.model('desk',12,false,true,Math.abs(p.s-inn.s)<18),a,inn.floor,inn.s+u,Math.PI);
    }
    const drive=this.mat.uniforms.gardenDrive.value;
    drive.set(0,0);
    if(!old&&Math.abs(p.s-gardenS)<range+26){
      const group=(type,id,x,h,z,yaw,center=z)=>{
        const s=gardenS+z,a=x+bend(gardenS+center)-bend(s),d=Math.hypot(player-a,p.s-s);
        if(d<.62||d>range)return;
        const actor=this.model(type,id,false,true,d<this.detail);
        this.put(actor,a,h,s,yaw,1,0,id*.371);
        this.light.draw(a,s,.566,.484,.41);
        if(type==='wheel'){
          drive.y=.582*Math.sin(time*1.693+1.29)-.035;
          this.light.contact(a,s,yaw,1,time,actor,0,0,true);
        }
        if(type==='twist'){
          const t=time*1.947+.929;
          drive.x=.861*Math.sin(t)+.068*Math.sin(2*t);
        }
      };
      for(const side of [-1,1]){
        group('chess',side<0?5:9,games.a,.914,tableU[0]+side*.759,side<0?0:Math.PI,games.u);
      }
      if(this.mat.uniforms.cloudDay.value>.58){
        const [,x,u]=stations[0];
        group('twist',0,x,1.063,u-.761,0,u);
        group('wheel',1,x,.914,stations[1][2]-.613,0,stations[1][2]);
        sit(-14.769,gardenS+14.47,-1.591,4);
        sit(-25.394,gardenS+19.019,1.889,17);
        sit(-14.852,gardenS-13.327,-1.871,2);
      }
    }
    if(!old&&this.mat.uniforms.cloudDay.value>.58&&Math.abs(p.s-red.s+20)<range+18){
      for(const [a,d,yaw,id,scale,offset] of rehearsal){
        const s=red.s-d,dist=Math.hypot(a-player,p.s-s);
        if(dist>range||dist<.73)continue;
        const actor=this.model('dance',id,false,true,dist<this.detail);
        const amp=.947+.034*(id%5);
        this.put(actor,a,.91,s,yaw,scale,amp,offset);
        this.light.grounded(a,s,yaw,scale,time*beat+offset);
      }
      sit(11.94,red.s-19.273,1.571,9);
      sit(23.37,red.s-24.923,-1.964,5);
      sit(23.37,red.s-24.052,-1.151,1);
      person(21.924,red.s-9.988,-1.328,13,'browse');
    }
    if(!old&&Math.abs(p.s-bijin-66)<range+64){
      for(const [a,u,yaw,id] of [
        [24.326,13.657,1.14,5],[21.12,17.89,-1.31,1],[21.535,17.14,-.633,14],
        [24.205,20.632,2.251,13],[24.09,21.899,2.554,3],[21.242,27.184,-1.299,7],
        [24.36,31.547,1.587,17],[21.264,46.327,-1.061,10],[24.1,48.499,.837,11],
        [24.129,50.463,2.446,6],[24.208,61.31,1.09,2],[21.384,67.312,-.391,1],
        [21.254,68.258,2.792,4],[24.32,77.56,2.078,9],[21.21,81.39,-.76,15],
        [24.261,97.877,1.452,7],[24.22,109.12,.572,14],[21.34,114.91,-1.441,6],
        [24.147,120.21,2.334,1]
      ])person(a,bijin+u,yaw,id,'browse');
    }
    if(!old&&Math.abs(p.s-griddle.s)<range+4.5){
      const {s,level}=griddle;
      const put=(a,u)=>a+parcelOffset(griddle,u);
      for(const [type,id,d,u,yaw] of [['cook',3,26.772,3.446,-1.57],['prep',4,28.38,1.72,1.606]]){
        const a=put(d,u),dist=Math.hypot(a-player,s+u-p.s);
        if(dist>range)continue;
        const model=this.model(type,id,false,true,dist<this.detail);
        this.put(model,a,level,s+u,yaw,1,0,id*.035);
        this.light.contact(a,s+u,yaw,1,time,model,0,id*.035,true);
      }
      for(const [j,x] of breakfastTables.entries()){
        const z=-2.32-.808;
        sit(put(x+.226,z),s+z,-.028,5+j*5,level);
        if(j===0)sit(put(x-.22,-1.519),s-1.519,Math.PI-.075,1,level);
      }
    }
    if(!old&&this.mat.uniforms.cloudDay.value>.58&&Math.abs(p.s+693)<range+37)springWalk(person);
    if(!old&&Math.abs(p.s-landing.s)<range+30){
      const {x,s}=landing;
      sit(x-1.129,s-1.121,.852,5,.963);
      sit(x+1.136,s+1.131,-2.368,3,.963);
      if(this.mat.uniforms.cloudDay.value>.58){
        sit(19.699,s+24.113,1.189,12,.973);
        sit(19.688,s+25.132,1.988,9,.973);
        person(29.34,s+3.61,1.697,10,true,pavement(29.34,s+3.61));
        person(28.128,s+6.08,2.48,13,true,pavement(28.128,s+6.08));
        person(23.742,s-3.89,-1.655,8,true,pavement(23.742,s-3.89));
      }
    }
    // Coordinates are derived from a fixed timetable. Changing chapters,
    // turning around or evicting a chunk does not restart the street crowds.
    if(!old){
      let slot=0;
      stairPeople(time,{a:player,s:p.s,y:p.y},range,(q,id,d)=>{
        const actor=this.model('stairs',id,false,true,d<this.detail);
        this.put(actor,q.a,q.y,q.s,q.yaw,q.scale,0,0,q);
        if(d<38&&slot<4){
          const u=Math.sin(q.yaw)*q.scale,v=Math.cos(q.yaw)*q.scale;
          for(const sign of [-1,1]){
            const {y,z}=sign>0?q.right:q.left;
            this.stepFeet[slot++].set(q.a+bend(q.s)+sign*.093*v+(.042-z)*u,q.y+q.scale*y,
              -q.s+sign*.093*u-(.042-z)*v,q.yaw);
          }
        }
        if(q.y<1.18)this.light.stamp(q.a,q.s,q.yaw,.56,.365,.691);
      });
      promenaders(time,p.s,range,(path,k,dir,id)=>{
        if(Math.abs(player-path.a)>range)return;
        person(path.a,path.s,path.yaw,id,false,pavement(path.a,path.s),1,path.pace,'road'+(k*dir));
      });
      for(const i of phases)for(const road of roads){
        if(Math.abs(crossings[i].s-p.s)>range+13||Math.abs(road-player)>range+10)continue;
        for(const j of [0,1]){
          const {a,u,yaw,wait,speed}=atLights(time,i,road,j);
          const s=crossings[i].s+u;
          person(a,s,yaw+facing(s)*Math.abs(Math.cos(yaw)),41*i+7*j+road,wait,pavement(a,s),1,speed);
        }
      }
    }
    const pavements=[-9.35,9.35,27.82,56.33,74.65,93.34];
    for(const [k,a] of pavements.entries()){
      if(Math.abs(a-player)>range||!old&&k>0&&k<5)continue;
      const quay=k===2||k===3;
      // Unbounded slots move with their own lane clock. Wrapping a pedestrian
      // every few metres would be visible, especially when watching from a cafe.
      for(const dir of [-1,1]){
        const step=quay?47.71:36.61;
        const cruise=1.02+((k*3+dir+5)%5)*.059;
        const offset=time*cruise*dir+13.26*k+dir*8.01;
        for(let i=Math.floor((p.s-range-offset)/step);i<=Math.ceil((p.s+range-offset)/step);i++){
          const id=Math.abs(i*239+k*89+dir*23);
          const s=i*step+offset+Math.sin(i*34.3+k)*6.1;
          if(s<firstTown-12||s>(k===0?-79:k===1?-192:bankEnd-3))continue;
          let x=a+(dir>0?.396:-.33)+(id%4)*.054;
          if(!old&&k===0){
            const path=plazaFile(x,s,dir);
            if(path){
              person(path.a,path.s,path.yaw,id,false,pavement(path.a,path.s),1,cruise,'west'+dir);
              continue;
            }
          }
          if(k===2&&inLanding(s))x+=lookoutPath(s)-a;
          if(k===2){
            const retreat=smooth(bazaar.lo-12,bazaar.lo-1,s)*(1-smooth(bazaar.hi+.62,bazaar.hi+5.41,s));
            x+=(bazaar.center-a)*retreat;
          }
          if((old||k!==0)&&!aboveStreet&&Math.abs(s-p.s)<4&&Math.abs(x-player)<1.12){
            const center=x-(dir>0?.396:-.33)-(id%4)*.054;
            const direction=player>center?-1:1;
            x+=direction*.97*smooth(4,1,Math.abs(s-p.s));
            x=clamp(x,center-.67,center+.78);
          }
          let turn=k===2&&inLanding(s)?Math.atan2(lookoutPath(s+.32)-lookoutPath(s-.32),.64):0;
          if(k===0&&(s> -217||Math.abs(s-schools[0].s)<10)){
            turn=Math.atan2(westFile(x,s+.32,dir)-westFile(x,s-.32,dir),.64);
            x=westFile(x,s,dir);
          }
          person(x,s,(dir<0?Math.PI:0)+facing(s)+turn,id,false,pavement(x,s),1,k===0?cruise/Math.cos(turn):cruise,
            !old&&k===0?'west'+dir:'');
        }
      }
    }
    for(const t of sites){
      if(Math.abs(t.s-p.s)>range+t.w)continue;
      if(t.kind==='alley'){
        // Keep the stairs and the tea room threshold clear.
        person(-14.25-westInset,t.s+8.57,-.68,4,true);
        person(-15.14-westInset,t.s+9.49,2.19,7,true);
        person(-13.17-westInset,t.s-12.2,-1.71,6,true);
        for(let i=0;i<9;i++){
          const d=10.7+wrap(4.549*i+1.11*time*(i%2?1:-1),46.64);
          person(-d,t.s+(i%2?5.77:-6.71)+(i%4)*.21,i%2?-Math.PI/2:Math.PI/2,i+2,false,.9,1,1.11);
        }
        continue;
      }
      if(t.kind==='supermarket'){
        if(old)continue;
        for(const [x,u,yaw,id] of [[10.736,-10.23,.842,3],[11.406,-9.423,-2.467,8],
          [9.632,-3.823,1.437,7],[11.582,9.427,.946,14],[16.755,-16.204,1.846,9]]){
          person(x+parcelOffset(t,u),t.s+u,yaw,id,true,.924);
        }
        for(const [f,r,yaw,id] of [[2.329,1.184,2.458,13],[4.531,-.187,.631,15],[-2.56,-2.112,.799,5]]){
          const [x,u]=entryPoint(f,r);
          person(x+parcelOffset(t,u),t.s+u,yaw,id,true,.968);
        }
        continue;
      }
      if(t.kind==='market'){
        if(!old){
            for(const [i,[u,d,yaw]] of plazaVisitors.entries()){
            person(-d,t.s+u,yaw,i+3,true);
          }
          plazaWalkers.visit(time,null,(a,s,yaw,id,pace)=>person(a,s,yaw,id,false,.9,1,pace,'plaza'));
        }
        continue;
      }
      if(t.kind==='clinic'){
        for(const [i,[d,u,yaw]] of [[-6.47,8.04,2.4],[-5.47,7.41,-1.17],[-5.4,-9.65,1.1],[-4.96,-9.01,-2.5],
          [3.85,2.98,-1.54],[4.87,3.31,.87],[.25,-5.48,-.51],[18,-7.68,.79],[18.55,-6.96,2.38]].entries()){
          person(hospitalA(d,u),t.s+u,yaw,i+12,true);
        }
        for(let i=0;i<5;i++){
          const k=i%2?1:-1,d=-9.21+wrap(i*6.84+k*time,29.85),u=k*(1.1+i*.21);
          person(hospitalA(d,u),t.s+u,-k*1.57,i+6,false,.9,1,1);
        }
        continue;
      }
      if(t.kind==='school'){
        const index=schools.indexOf(t);
        const groups=[
          [[12.41,-4.981,-.237],[12.84,-4.007,2.69],[13.497,3.531,-1.13],[11.074,6.81,.852],[11.131,7.749,2.967]],
          [[12.33,2.476,.353],[12.68,3.409,-2.53],[17.307,-2.419,1.437],[25.884,2.403,-1.277]],
          [[11.313,-7.184,.671],[10.518,-6.291,-2.438],[19.336,-3.837,-1.419],[19.661,2.787,.431],[18.841,3.721,-2.633]]
        ];
        for(const [id,[d,u,yaw]] of groups[index].entries()){
          const a=schoolA(t,d,u);
          person(a,t.s+u,yaw,id+index*6+5,true,pavement(a,t.s+u));
        }
        if(index===1){
          for(let j=0;j<3;j++){
            const k=j===1?-1:1,u=k*(.91+.363*j),d=9.313+wrap(4.017+j*6.347+time*k*1.046,19.501);
            const a=schoolA(t,d,u);
            person(a,t.s+u,k*1.571,j+3,false,pavement(a,t.s+u),1,1.046);
          }
        }
        continue;
      }
      if(t.kind==='garden'){
        for(const [n,[x,z,w]] of [[-13.02,-7.42,.114],[-12.65,-6.38,-2.802],
          [-17.66,14.42,-.91],[-18.53,14.95,1.93],[-12.7,22.45,1.23],[-19.924,-15.501,-1.882]].entries()){
          person(x,t.s+z,w,n+9,true);
        }
        if(this.mat.uniforms.cloudDay.value>.58){
          sit(-28.27,t.s-21.866,1.567,1);
          sit(-28.18,t.s+11.429,1.584,8);
          sit(-28.21,t.s+10.464,1.338,9);
        }
        continue;
      }
      if(t.kind==='station'){
        passengers(t,time,person);
        continue;
      }
      const gathering=t.kind==='park'?
        [[12.49,-13.57,1.829],[13.839,-13.52,-1.726],[16.448,12.96,.526],[16.967,13.861,-2.537],[14.074,4.937,1.581]]:
        [[13.864,-2.043,1.27],[14.868,-1.844,-2.237],[15.832,7.582,-1.752],[11.454,9.46,2.672],[12.758,8.634,-.676]];
      for(const [i,[a,u,yaw]] of gathering.entries())person(t.road+a*t.side,t.s+u,-yaw*t.side,i+31,true);
    }
    if(!old)for(const stop of stopList){
      if(Math.abs(stop.s-p.s)>range)continue;
      for(let i=0;i<=stop.index%3;i++){
        const a=stop.road+stop.side*(6.93+.05*(i%2));
        person(a,stop.s+(i-1)*1.37,-stop.side*(i===1?1.63:2.08),stop.index*7+i+6,true);
      }
    }
    for(const o of this.stops){
      person(o.a-1.03,o.s,1.49,o.i+7,true);
      person(o.a+1.63,o.s+.31,-1.59,o.i+2,true);
    }
    if(!old&&Math.abs(p.s-bijin)<range+35){
      const viewer={a:player,s:p.s,localWalk:p.localWalk};
      for(const path of bridgeWalkers)path.visit(time,viewer,(a,s,yaw,id,pace)=>{
        person(a,s,yaw,id,false,pavement(a,s),1,pace,'bridge');
      });
    }
    if(old&&Math.abs(p.s-bijin)<range){
      for(const path of oldWalkers)path.visit(time,null,(a,s,yaw,id,pace)=>{
        person(a,s,yaw,id,false,pavement(a,s,true),1+.034*Math.cos(id*3.453),pace);
      });
    }
    if(!old&&p.s> -245){
      for(const {x,d,w,l,id} of gateStands){
        const a=gate.a+x,s=gate.s+d+teaStation.depth,dist=Math.hypot(a-player,s-p.s);
        if(dist>range)continue;
        const base=gate.s+d;
        this.light.draw(a,base,w+.91,l+.88,.47);
        if(dist<31){
          for(const k of [-1,1]){
            this.light.stamp(a,base+k*(l-.117),Math.PI/2,w+.16,.207,.73);
            for(const i of [-1,1])this.light.stamp(a+i*(w-.084),base+k*(l-.117),0,.217,.182,.83);
          }
        }
        const cook=id==='oiltea',k=cook?8:13,at=a+(cook?teaStation.cook:0);
        const model=this.model(cook?'cook':'prep',k,false,true,dist<this.detail);
        this.put(model,at,.903,s,Math.PI,1,0,k*.035);
        this.light.contact(at,s,Math.PI,1,time,model,0,k*.035,true);
      }
      for(const [x,d,yaw,id,pose] of gateVisitors)person(gate.a+x,gate.s+d,yaw,id,pose,d<16?.918:.9);
      for(let i=0;i<17;i++){
        const a=gate.a+(i%2?1:-1)*[3.578,3.643,7.1,8.66][i%4];
        person(a,-102-((i*7.39)%41),i%2?-1.23:.88,i,true);
      }
    }
  }
  update(p,t,dt,old,quality){
    this.bodies.length=0;this.nearest=null;
    for(const obj of this.models.values())obj.count=0;
    const a=lateral(p);
    this.range=quality==='low'?56:84;
    this.detail=quality==='low'?9:17;
    this.light.start(p.s,a);
    for(const foot of this.stepFeet)foot.y=-101;
    if(!old&&p.s< -173){this.traffic(p,dt,t);this.parked(p);slideDoor(this,p);mallDoor(this,p)}
    if(p.s< -80)this.pedestrians(p,t,old);
    for(const obj of this.models.values()){
      obj.visible=!!obj.count;
      if(obj.count)obj.instanceMatrix.needsUpdate=true;
    }
    this.light.map.needsUpdate=true;
  }
  clear(x,s){
    return !this.bodies.some(c=>{
      const dx=x-c.x,dz=s-c.s;
      return Math.abs(dx*c.cos-dz*c.sin)<c.width+.31&&Math.abs(dx*c.sin+dz*c.cos)<c.half+.34;
    });
  }
  // Check the swept guide step against vehicles already entering a corner.
  // The camera pauses at the curb, far enough back for the driver to clear
  // it. Predict along the actual curved lane, including the bus overhang.
  guideClear(p,q){
    this.guided=!q.deck;
    if(q.deck||q.s> -190||!this.bodies.length)return true;
    const dx=q.x-p.x,ds=q.s-p.s,steps=Math.max(1,Math.ceil(Math.hypot(dx,ds)/.32));
    for(const c of this.bodies){
      const forward=c.half+.44,side=c.width+.44;
      const travel=c.speed*1.22;
      if(Math.hypot(q.x-c.x,q.s-c.s)>forward+3+travel)continue;
      const slices=Math.ceil(travel/.63);
      for(let i=0;i<=slices;i++){
        const t=i?i/slices:0;
        const v=i?c.path(c.station+travel*t):c;
        const cos=i?Math.cos(v.yaw):c.cos,sin=i?Math.sin(v.yaw):c.sin;
        const x=p.x-v.x,s=p.s-v.s;
        const lateral=x*cos-s*sin,along=x*sin+s*cos;
        const cross=dx*cos-ds*sin,run=dx*sin+ds*cos;
        const pad=side+1.4*Math.min(1,travel*.5)*t;
        if(Math.abs(lateral)>pad+Math.abs(cross)||Math.abs(along)>forward+Math.abs(run))continue;
        for(let j=1;j<=steps;j++){
          const a=Math.abs(lateral+cross*j/steps),z=Math.abs(along+run*j/steps);
          if(a>=pad||z>=forward)continue;
          if(!i&&a<c.width+.33&&z<c.half+.36)return false;
          // A person already leaving the conflict area may finish crossing.
          if(a<Math.abs(lateral)||z<Math.abs(along)&&Math.abs(cross)<.15*Math.abs(run))return false;
        }
      }
    }
    return true;
  }
  walkClear(p){
    const a=lateral(p);
    if(p.localWalk&&a>=-6.4&&a<=-5.12&&Math.abs(p.s-bijin+8.928)<.5){
      // Wait on the pavement until vehicles already in the crossing leave.
      if(this.bodies.some(c=>Math.abs(c.s-p.s)<Math.abs(c.cos)*c.half+Math.abs(c.sin)*c.width+.493))return false;
    }
    return this.clear(p.x,p.s);
  }
}
