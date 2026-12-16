// Yuzhu Road corner. Brown wall tile, charcoal slatted utility bays,
// inset aluminium glazing and short signboards. Photo in SOURCES.md.
import {MAT,leaves,tint,cable} from './mesh.js';
import {insert} from './kit.js';
import {room} from './shops.js';
import {sign} from './signs.js';
import {rng} from '../dayou/mesh.js';

const clay=0xbf886e,screen=0x58443d,stainless=0xb1afac;
export function brickFront(b,{s,front:a,wide:w,floors,seed},far,corner){
  const r=rng(seed+942),top=5.04+3.02*floors;
  const at=(d,h,u=0)=>[a-d,h,s+u];
  const group=4,span=w/group;
  for(let j=0;j<group;j++){
    const z=span*(j-1.5);
    for(let i=0;i<floors;i++){
      const y=5.04+i*3.02;
      const id=Math.floor(r(0,16));
      b.use(MAT.tile).box(...at(.067,y+.424,z),.27,.852,span,tint(clay,r(.92,1.063)));
      b.box(...at(.067,y+2.769,z),.27,.551,span,clay);
      b.box(...at(.067,y+1.662,z-.46*span),.27,1.73,.44,clay);
      b.use(MAT.windows).panel(...at(-.082,y+.83,z-.27),.742*span,1.716,0xe0e6e8,1,.165,.132,.042+.25*(id%4),.063+.25*(id>>2));
      b.use(MAT.metal).box(...at(.106,y+.86,z-.186),.298,.087,span*.754,stainless);
      if(!far){
        for(const m of [-1,0,1]){
          b.use(MAT.metal).box(...at(-.005,y+1.671,z-.285+m*span*.262),.194,1.671,.059,0x655b4e);
        }
        b.box(...at(.058,y+1.198,z-.144),.117,.058,span*.733,0x494748);
        b.box(...at(.058,y+2.48,z-.144),.101,.055,span*.765,0x413934);
        b.use(MAT.tile).box(...at(.125,y+1.684,z+.237*span),.231,1.789,.33,clay);
      }
    }
    const dz=z+.375*span,d=top-4.99,wide=.244*span;
    b.use(MAT.metal).box(...at(.096,5+d*.5,dz),.481,d,wide,screen);
    for(const k of [-1,1])b.box(...at(.374,5+d*.5,dz+k*wide*.5),.164,d,.085,0x775647);
    if(!far)for(let n=0;n<22*floors;n++){
      const y=5.084+n*3.02/22;
      b.quad(at(.47,y,dz-wide*.5),at(.47,y,dz+wide*.5),at(.34,y+.093,dz+wide*.5),at(.34,y+.093,dz-wide*.5),0x866e61);
    }
  }
  b.use(MAT.tile).box(a,top+.32,s,.88,.75,w,clay);
  b.use(MAT.metal).box(...at(.256,top+.735),.652,.162,w+.31,stainless);
  b.use(MAT.grain).box(...at(.111,5.13),.67,.327,w+.1,0x836455);
  const shops=corner?[['酉州烧烤',0],['鲜面铺',0],['小卖部',1],['家乡果蔬',2]]:[
    ['文具书店',1],['街坊超市',1],['时光美发',5],['土家油茶汤',0]];
  for(const [j,[name,id]] of shops.entries()){
    const mid=span*(j-1.5),loc=(d,y,u=0)=>at(d,y,mid+u);
    if(corner&&j===1){
      b.use(MAT.shutter).panel(...loc(.041,.908),span-.029,3.28,0x91918d,1,span/4,1);
      b.use(MAT.metal).box(...loc(.11,1.051),.141,.131,span,0x696e72);
    }else if(!far)room(b,loc,1,span,id,.694);
    else b.use(MAT.shop,.493).panel(...loc(.041,.919),span-.027,3.05,0xe7e7e5,1,.478,.314,id%2*.5+.011,(2-(id>>1))/3+.009);
    for(const k of [-1,1])b.use(MAT.tile).box(...loc(.097,2.472,k*(span/2-.123)),.511,3.156,.252,0x94887d);
    b.use(MAT.fascia).box(...loc(.31,4.506),.734,1.04,span-.021,0x745648);
    sign(b,name,loc(.688,4.029),span-.069,.962,1,false,.242);
    if(!far){
      b.use(MAT.metal).box(...loc(.236,3.909),1.231,.083,span-.01,0x545653);
      b.use(MAT.lit,.874).box(...loc(.653,3.836),.072,.042,span*.749,0xffe4bc);
      if(j===0||j===3){
        const half=span*.49;
        b.use().quad(loc(.38,3.89,-half),loc(.38,3.89,half),loc(1.394,3.611,half),loc(1.394,3.611,-half),j?0x897654:0x44646b);
        b.box(...loc(1.393,3.513),.033,.23,span-.063,j?0x968963:0x324956);
        for(const k of [-1,1])b.use(MAT.metal).beam(loc(.354,3.113,half*k),loc(1.379,3.621,half*k),.029,.036,screen);
      }
      if(id===2)insert(b,'produce',loc(-.145,.907,.484),1,1,false,.784);
      if(j===0)insert(b,'stove',loc(-.287,.907,-1.02),1);
      if(j===1||j===2){
        const [x,y,z]=loc(.477,.906,-1.172);
        b.use(MAT.grain).turn(x,z,[[y,.163],[y+.34,.225],[y+.42,.246],[y+.444,.21]],0x8c5342,12);
        leaves(b,r,[x,y+.59,z],.423,8,7,[.713,.846,.418]);
      }
    }
  }
  if(!far){
    for(let k=-1;k<=1;k++)cable(b,at(.615,5.37+.085*k,-w/2),at(.569,5.483+.083*k,w/2),.33+.069*k,.017,0x343635);
  }
}

