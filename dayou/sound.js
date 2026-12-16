import {smooth,clamp} from './mesh.js';
import {StreetAudio,enclosure} from '../town/soundscape.js';
import {bank,bridge} from './route.js';
import {sites,lateral,east,river,bijin} from '../town/plan.js';

const files=['river.mp3','garden.mp3','gravel.wav','wood01.wav','wood02.wav','wood03.wav',
  'stoneL1.wav','stoneL2.wav','stoneL3.wav','stoneR1.wav','stoneR2.wav','stoneR3.wav',
  'traffic.mp3','market.mp3'];
// Fold the beginning over the end at equal power. Loop from the end of the
// overlap to avoid a hard edit or an audible dip every time the clip repeats.
function loopBed(ctx,buffer){
  const source=ctx.createBufferSource();
  const n=Math.min(Math.floor(buffer.length/4),Math.floor(ctx.sampleRate*2.3));
  for(let ch=0;ch<buffer.numberOfChannels;ch++){
    const data=buffer.getChannelData(ch);
    for(let i=0;i<n;i++){
      const theta=i/n*Math.PI*.5,tail=buffer.length-n+i;
      data[tail]=data[tail]*Math.cos(theta)+data[i]*Math.sin(theta);
    }
  }
  source.buffer=buffer;source.loop=true;source.loopStart=n/buffer.sampleRate;
  const level=ctx.createGain();level.gain.value=0;
  source.connect(level);source.start(0,source.loopStart);
  return level;
}

export class Ambience {
  active=false; volume=.7; travelled=0; foot=1; lastWood=-1;
  lastStone=[-1,-1];
  async build(ctx=new AudioContext()){
    this.ctx=ctx;
    const master=this.master=ctx.createGain();
    master.gain.value=0;
    const output=ctx.createGain();
    output.gain.value=1.72;
    const peak=ctx.createDynamicsCompressor();
    peak.threshold.value=-4;peak.knee.value=3;peak.ratio.value=12;
    peak.attack.value=.002;peak.release.value=.166;
    master.connect(output).connect(peak).connect(ctx.destination);
    const space=this.space=new StreetAudio(ctx,master);
    const [buffers]=await Promise.all([Promise.all(files.map(async file=>{
      const r=await fetch(new URL('audio/'+file,import.meta.url));
      if(!r.ok)throw Error('无法载入声音 '+file);
      return ctx.decodeAudioData(await r.arrayBuffer());
    })),space.load(loopBed)]);
    this.samples=buffers.slice(2,12);
    this.traffic=loopBed(ctx,buffers[12]);
    this.market=loopBed(ctx,buffers[13]);
    this.carsPan=ctx.createStereoPanner();
    this.shopPan=ctx.createStereoPanner();
    this.streetFilter=ctx.createBiquadFilter();
    this.streetFilter.type='lowpass';
    this.traffic.connect(this.streetFilter).connect(this.carsPan).connect(master);
    this.marketTone=ctx.createBiquadFilter();this.marketTone.type='lowpass';
    this.market.connect(this.marketTone).connect(this.shopPan).connect(master);
    this.park=loopBed(ctx,buffers[1]);
    this.park.connect(master);
    this.river=loopBed(ctx,buffers[0]);
    this.pan=ctx.createStereoPanner();
    this.tone=ctx.createBiquadFilter();this.tone.type='lowpass';
    this.river.connect(this.tone).connect(this.pan).connect(master);
    // A short rock reflection and two softer returns, filtered on each bounce.
    this.cave=ctx.createGain();this.cave.gain.value=0;
    for(const [time,gain,side] of [[.067,.29,-.45],[.139,.18,.51],[.236,.11,-.2]]){
      const delay=ctx.createDelay(),level=ctx.createGain(),b=ctx.createBiquadFilter(),p=ctx.createStereoPanner();
      delay.delayTime.value=time;level.gain.value=gain;b.frequency.value=2450;p.pan.value=side;
      this.cave.connect(delay).connect(b).connect(level).connect(p).connect(master);
      level.connect(delay);
    }
  }
  async toggle(){
    if(!this.ctx){
      this.loading=this.build().catch(e=>{
        this.ctx.close();this.ctx=null;this.master=null;throw e;
      });
    }
    const resume=this.ctx.resume();
    await Promise.all([resume,this.loading]);
    this.active=!this.active;this.travelled=0;
    this.mute(document.hidden);
    return this.active;
  }
  setVolume(value){this.volume=value/100;this.mute(document.hidden)}
  mute(muted){
    if(this.master)this.master.gain.setTargetAtTime(this.active&&!muted?this.volume:0,this.ctx.currentTime,.09);
  }
  region(p,t,vehicle,weather='day',clock=t){
    const env=enclosure(p),room=env.room;
    this.enclosure=env;
    this.space.update(p,t,vehicle,weather==='rain'||!!p.past,env,clock);
    const inside=smooth(-7,23,p.s)*smooth(191,162,p.s);
    const creek=smooth(-100,-78,p.s)*smooth(211,177,p.s);
    const near=clamp(1-Math.abs(p.x-bank(p.s))/7);
    const aim=(param,value)=>param.setTargetAtTime(value,t,.29);
    const city=smooth(-136,-204,p.s),a=lateral(p),road=a<river?0:east;
    const byWater=smooth(25,11,Math.abs(a-river))*smooth(-205,-244,p.s);
    const street=smooth(28,3,Math.abs(a-road));
    const dir=Math.cos(p.yaw);
    let crowd=0,source=0;
    for(const place of sites){
      const x=place.road+place.side*14;
      const d=Math.hypot(x-a,(place.s-p.s)*.77);
      const level=smooth(52,14,d)*(place.kind==='market'||place.kind==='station'?1:.53);
      if(level>crowd){crowd=level;source=(x-a)*dir-(place.s-p.s)*Math.sin(p.yaw)}
    }
    const atBridge=smooth(57,9,Math.abs(p.s-bijin))*byWater;
    const market=Math.max(crowd,atBridge*(p.past?.96:.46));
    const passing=vehicle&&city&&!p.past?smooth(21,2,vehicle.distance):0;
    const side=passing?clamp((vehicle.dx*dir-vehicle.ds*Math.sin(p.yaw))/7,-1,1):0;
    aim(this.traffic.gain,city*(p.past?0:.041+.177*street+.107*passing)*(1-.81*room));
    aim(this.streetFilter.frequency,(1370+4400*street+1170*passing)*(1-.74*room));
    aim(this.carsPan.pan,.26*dir*clamp((road-a)/8,-1,1)+.37*side*passing);
    const plaza=smooth(-187,-148,p.s)*smooth(-91,-121,p.s);
    aim(this.marketTone.frequency,7650-6850*room-1820*env.lane);
    aim(this.market.gain,(city*(.051+.218*market+.088*env.lane)+.092*plaza)*(1-.59*room));
    aim(this.shopPan.pan,.46*clamp(source/11,-1,1)*crowd);
    aim(this.park.gain,(1-.75*room)*.68*(1-inside)*(.8+.2*smooth(-125,-65,p.s))*(1-city*(.86-.26*byWater)));
    aim(this.river.gain,(.12+.26*creek)*(.62+.38*near)*smooth(-123,-91,p.s)+.207*byWater*city);
    aim(this.tone.frequency,9600-6500*inside);
    aim(this.pan.pan,dir*(.43*creek*near+.52*byWater*city*clamp((river-a)/12,-1,1)));
    aim(this.cave.gain,inside*.77);
  }
  step(s,speed,t){
    const ctx=this.ctx,pan=ctx.createStereoPanner();
    const timber=bridge(s)||s>=120&&s<128;
    const side=this.foot>0?1:0;
    const variant=last=>(last+1+Math.floor(Math.random()*2))%3;
    this.lastStone[side]=variant(this.lastStone[side]);
    pan.pan.value=this.foot*.105;
    // Stone plaza, covered pavement and the timber-furnished tea shop
    // absorb different amounts of the shoe's sharp high-frequency attack.
    const {room=0,roof=0}=this.enclosure||{};
    if(s< -130){
      const sole=ctx.createBiquadFilter();sole.type='lowpass';sole.Q.value=.41;
      sole.frequency.value=6620-4090*room-1780*roof;
      pan.connect(sole);sole.connect(this.master);sole.connect(this.space.send);
    }else{pan.connect(this.master);pan.connect(this.cave)}
    const play=(clip,level,rate)=>{
      const source=ctx.createBufferSource(),gain=ctx.createGain();
      source.buffer=this.samples[clip];
      source.playbackRate.value=rate+.1*Math.random()+.027*speed;
      gain.gain.value=level*clamp(.57+speed*.22,.6,1.42)*(.9+.18*Math.random());
      source.connect(gain).connect(pan);source.start(t);
    };
    const street=s< -130;
    const pressure=street?.135*(1-.53*room-.14*roof):timber?.14:.215;
    play(4+3*side+this.lastStone[side],pressure,street?.746:.84);
    if(timber){
      this.lastWood=variant(this.lastWood);
      play(1+this.lastWood,.62,.83);
    }else if(s>-90&&s< -56)play(0,.17,.94);
    this.foot*=-1;
  }
  update(p,speed,dt,vehicle,weather,clock){
    if(!this.active)return;
    const t=this.ctx.currentTime;
    this.region(p,t,vehicle,weather,clock);
    if(speed<.08){this.travelled=0;return}
    this.travelled+=speed*dt;
    const stride=.59+.112*speed;
    if(this.travelled>=stride){
      this.travelled%=stride;
      this.step(p.s,speed,t);
    }
  }
}
