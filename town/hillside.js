import {flights,steps,tread,rise,alleyHeight,tea,westInset as shift} from './plan.js';
import {MAT,line,leaves,cable} from './mesh.js';
import {sign,artKey} from './signs.js';
import {insert} from './kit.js';
import {room} from './shops.js';
import {lantern,shadeTree} from './props.js';

// Imagined hillside lane. The three runs and the walking surface take their
// dimensions from the same section. There is a flat landing outside each door.
export function hillside(b,r,far,t){
  const {s}=t,half=2.92;
  const p=(x,y,u=0)=>[-x-shift,y,s+u];
  const rock=0x918c7c,timber=0x593e2c;
  b.rigid(s,half);
  const landing=(a,c,y)=>{
    b.use(MAT.grain).box(...p((a+c)*.5,y-.18),c-a,.36,half*2,rock);
    b.use(MAT.block).flat(...p((a+c)*.5,y+.004),c-a,half*2,0xbab7ab,(c-a)/.86,8);
  };
  landing(16.98,flights[0],.9);
  for(const [i,a] of flights.entries()){
    const h=alleyHeight(-a-shift),end=a+steps*tread;
    for(let j=0;j<steps;j++){
      const d=a+(j+.5)*tread,y=h+(j+1)*rise;
      b.use(MAT.grain).box(...p(d,y-.113),tread,.226,half*2,j%3?0xaaa79b:0x8d8d85);
      b.use().box(...p(d-tread*.5,y-.024),.067,.052,half*2,0xc8c5ae);
    }
    landing(end,flights[i+1]||40,h+steps*rise);
    for(const k of [-1,1]){
      const point=(u,dy=0)=>p(a+u*tread,h+u*rise+dy,2.57*k);
      for(const z of [.54,1.03])line(b.use(MAT.metal),point(0,z),point(steps,z),.032,0xa9a996);
      for(let j=0;j<=steps;j+=3)line(b,point(j),point(j,1.03),.041,0x8b8b7c);
      const depth=a-1.16,side=k*half;
      b.use(MAT.timber).box(...p(depth,h+1.36,side),1.42,2.72,.201,timber);
      b.use().box(...p(depth,h+1.16,side-k*.122),1.19,2.32,.097,0x352824);
      b.use(MAT.glass,.64).page(...p(depth,h+1.78,side-k*.184),1.08,.687,0xffc67b,k);
      for(let n=-3;n<=3;n++)b.use().box(...p(depth+n*.137,h+2.116,side-k*.218),.032,.716,.052,timber);
      for(let n=0;n<2;n++)b.box(...p(depth,h+1.78+n*.323,side-k*.234),1.13,.041,.057,timber);
      b.use(MAT.roof).box(...p(depth,h+2.75,k*2.45),2.18,.127,1.16,0x6d7069);
      if(k===1||!i)lantern(b,-depth-shift,h+2.184,s+k*2.19,.25);
      if(!far){
        const q=p(depth+.88,h,k*2.522);
        b.use(MAT.grain).turn(q[0],q[2],[[h,.146],[h+.386,.23],[h+.41,.01]],0x91543b,10);
        leaves(b,r,[q[0],h+.551,q[2]],.548,10,7,[.69,.92,.61]);
      }
    }
    for(let j=0;j<3;j++){
      const end=k=>p(a+j*.36+k*.62,h+5.89+j*.147-.31*k,half*k);
      cable(b.use(),end(-1),end(1),.67,.024,0x292826,9);
    }
  }
  for(const k of [-1,1]){
    for(let j=0;j<3;j++){
      const x=21+j*8,y=alleyHeight(-x-shift+3.7),floors=(k===1?[5,3,4]:[3,4,2])[j];
      const wall=j===1?0xbea88a:0xbdbbb0,top=y+3.07*(floors+1);
      const open=!j&&!far;
      const start=open?4.02:0;
      b.use(MAT.grain).box(...p(x,(top+start)/2,k*(8+half)),7.986,top-start,16,wall,false);
      if(open){
        if(k===-1)insert(b,'tea',[tea.a,.919,tea.s],-1);
        // The exposed corner returns must reach past the deepest shop wall.
        b.box(...p(21.12,2,k*18.932),8.093,4.1,.147,wall,false);
      }
      b.use(MAT.block).page(...p(x,.44,k*(half-.038)),7.93,y+2.76,0x746d61,k,7,6);
      b.use(j%2?MAT.balcony:MAT.windows).page(...p(x,y+3.125,k*(half-.06)),7.96,3.07*floors,0xddd2b9,k,.5,.25*floors,(j%2)*.5,.25);
      for(let f=0;f<=floors;f++){
        const hh=y+3.07*(f+1);
        b.use(MAT.fascia).box(...p(x,hh,k*2.85),8,.167,.586,0x827967);
        if(!far&&f<floors&&(f+j)%2===0)insert(b,'ac',p(x+1,hh+.096,k*2.79),k,1,true);
      }
      b.use(MAT.roof).box(...p(x,top+.19,k*10.5),8.28,.38,17.2,0x54595b);
      if(j)continue;
      // Twin shopfronts facing the avenue.
      const z=k*10.91;
      b.use(k>0?MAT.windows:MAT.balcony).panel(...p(16.92,5.04,z),15.89,top-5.04,0xe5dbc5,-1,1,floors*.25);
      const count=floors-1;
      for(let f=0;f<count;f++){
        const level=5.04+3.02*f;
        b.use(MAT.tile).box(...p(16.61,level,k*10.91),.94,.23,15.97,wall);
        if(!far){
          insert(b,k>0?'bay':'loggia',p(16.89,level,k*4.97),-1);
          if(k>0)b.use(MAT.windows).panel(...p(16.26,level+.92,k*4.97),2.95,1.96,0xe6e3d1,-1,.19,.17,.03+f%4*.25,.04);
        }
      }
      b.use(MAT.tile).box(...p(16.69,top-.19,z),.716,.443,15.96,wall);
      b.use(MAT.timber).box(...p(16.42,top+.03,z),.363,.181,15.91,timber);
      for(let m=0;m<3;m++){
        if(open&&k===-1&&m===0)continue;
        const u=k*(5.61+m*5.31);
        const names=k>0?['土家油茶汤','桥头副食','巷口理发']:['酉州茶馆','龚滩绿豆粉','桃源果行'];
        const shop=(k>0?[0,1,5]:[4,0,2])[m];
        if(far)b.use(MAT.shop,.9).panel(...p(16.899,.91,u),5.32,3.13,0xfff5e4,-1,.487,.317,(shop%2)*.5+.004,(2-Math.floor(shop/2))/3+.006);
        else{
          const at=(d,y,z=0)=>p(16.86-d,y,u+z);
          room(b,at,-1,5.31,shop,.864);
          if(shop===0){
            insert(b,'stove',at(-.32,1.007,-1.37),-1);
            b.use(MAT.timber).box(...at(-.536,1.44,1.43),.764,.872,1.626,0x805638);
            b.use(MAT.grain).box(...at(-.527,1.89,1.43),.807,.066,1.681,0xd1c5aa);
            for(const x of [1.04,1.314,1.597]){
              b.use().turn(-17.345-shift,s+u+x,[[1.92,.081],[2.04,.123],[2.06,.079],[2.119,.069],[2.126,.002]],0x754026,10);
            }
          }
          if(shop===2)insert(b,'produce',at(-.27,1.008,-1.1),-1);
        }
        b.use().box(...p(16.8,4.5,u),.59,1.13,5.32,timber);
        sign(b,names[m],p(16.484,4.024,u),5.24,.974,-1,false,.74);
        for(const side of [-1,1]){
          b.use(MAT.timber).box(...p(16.776,2.43,u+side*2.54),.67,3.15,.191,timber);
          b.use().box(...p(16.719,2.43,u+side*1.28),.069,3.15,.056,0x524438);
        }
        b.use(MAT.roof).box(...p(16.33,3.934,u),1.636,.162,5.33,0x565651);
        b.use(MAT.lit,1.53).box(...p(16.25,3.83,u),.12,.069,4.75,0xffdfb4);
      }
    }
    b.use(MAT.metal).post(-16.71-shift,s+k*3.25,.9,4.9,.065,0x585750);
    b.use().box(...p(16.736,5.62,k*1.72),.12,.128,3.26,timber);
  }
  b.use(MAT.metal).box(...p(16.68,5.247),.258,1.156,4.22,0xb0ad9f);
  sign(b,artKey(t.name),p(16.52,4.721),4.108,1.047,-1,false,.51);
  sign(b,artKey(t.name),p(16.84,4.721),4.108,1.047,1,false,.51);
  b.use(MAT.grain).box(...p(40.48,5.06),1,10.12,17,0x898271);
  b.use(MAT.block).panel(...p(39.95,6.23),6.4,3.92,0x8b887c,-1,7,9);
  b.use(MAT.roof).box(...p(40,10.22),1.9,.256,17,0x51524c);
  shadeTree(b,r,-42-shift,s,10,far,false,9.2);
  for(let j=-6;j<=6;j++)leaves(b,r,p(39.91,10.199,j*.52),.96,far?3:11,7,[.59,.84,.43],1);
  b.rigid();
}
