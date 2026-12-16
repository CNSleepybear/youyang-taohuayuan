import {MAT,tint,line,cable,leaves} from './mesh.js';
import {insert} from './kit.js';
import {rng} from '../dayou/mesh.js';

// The material's fractional payload is the width in metres / 20. The
// shader needs it to preserve parallax with unequal structural openings.
export function dwelling(b,position,side,width,height,cell,color=0xd9e2dd,page=false){
  b.use(MAT.flat,(cell%12)+width/20).face(position,width,height,color,side,[0,0,1,1],page);
}

// A three-metre floor above a street shop. The original tiling is continuous
// across the building. Different tenants added a cage or an aluminium skin.
export function bayWindow(b,at,side,width,id,mode,seed,far,age=1){
  const scale=width/4.781;
  const pane=[0x869c96,0x829496,0x496465,0x5e8380,0xc1bdb4,0x977b61][id%6];
  const tintWall=tint(0xe7e6db,age),clear=mode===1;
  const p=(x,d,h)=>at(d,h,-x*side*scale);
  const box=(x,d,h,w,t,l,c,m=MAT.metal)=>b.use(m).box(...p(x,d,h),t,l,w*scale,c);
  b.use(MAT.tile).panel(...p(0,-.139,0),width,3.022,tintWall,side);
  const cell=id%4*.25,level=(id>>2)*.25;
  if(far){
    box(0,.274,.389,4.271,.853,.778,tintWall,MAT.tile);
    box(0,.239,2.815,4.271,.843,.418,tintWall,MAT.tile);
    b.use(MAT.windows).panel(...p(0,clear?.584:.089,.772),3.992*scale,1.856,0xe5e4d8,side,.171,.148,cell+.045,level+.049);
    return;
  }
  insert(b,'sunporch',p(0,0,0),side,scale,false,age);
  for(const k of [-1,1])box(k*2.272,-.033,1.53,.245,.219,3.022,tintWall,MAT.tile);
  // Two sliding leaves, one partially open. The curtains are well behind
  // the protective grid and are lit separately from the frame.
  if(!clear)dwelling(b,p(0,-.119,.766),side,4.091*scale,1.865,id,0xd4dad3);
  for(const k of [-1,1]){
    const delta=k>0&&id%3===1?.163:.0;
    box(k*.963,-.078+delta,1.678,.062,.063,1.856,pane);
    if(delta)box(k*.566,.04,1.673,.048,.056,1.811,pane);
    for(const h of [.848,2.231,2.556])box(k*.983,.06,h,2.138,.07,.048,pane);
    box(k*1.967,.046,1.687,.068,.079,1.807,pane);
  }
  box(0,.011,1.687,.153,.152,1.806,0x385456);
  if(clear){
    insert(b,'glasslane',p(0,0,0),side,scale);
    dwelling(b,p(0,.613,.778),side,3.958*scale,1.841,id,0x98bac7);
    return;
  }
  if(mode===0)insert(b,'porchwire',p(0,0,0),side,scale,false,.943);
  else for(const k of [-1,1]){
    box(0,.664,k<0?.832:1.104,4.123,.039,.039,0x807e6a);
    box(k*2.008,.661,.929,.036,.043,.375,0x6c7271);
  }
  const r=rng(seed);
  // The hooks sit on the steel beam, the hollow back of each garment is
  // 12 cm behind the grille. The wet clothes have independent folds.
  if(id%6===2||id%11===0){
    box(.07,.415,2.319,3.771,.033,.036,0x747576);
    for(const k of [-1,1])box(k*1.801,.402,2.474,.022,.023,.311,0x6e7374);
    const count=2+seed%2;
    for(let i=0;i<count;i++){
      insert(b,'clothes',p((i-(count-1)*.5)*.976-.183,.414,.785),side,.802,
        false,r(.751,1.144),r(-.209,.245),(seed+i*4)%9);
    }
  }else if(id%5===4){
    insert(b,'ac',p(1.149,.074,.794),side,.827,false,.943);
    cable(b.use(),p(1.39,.38,1.067),p(1.913,.073,1.427),.413,.022,0x958b76);
  }
  if(seed%3!==1){
    const n=seed%2+1;
    for(let i=0;i<n;i++){
      const x=-1.658+i*.507,h=.817+r(.123,.262);
      const [a,,s]=p(x,.376,0);
      b.use(MAT.grain).turn(a,s,[[.789,.094],[h-.039,.15],[h,.157],[h,.128]],i?0x91492f:0x8e8068,8);
      b.use().turn(a,s,[[h-.002,.135],[h-.012,.004]],0x392b23,8);
      leaves(b,r,p(x,.378,h+.162),r(.389,.663),6,7,[.579,.881,.479]);
    }
  }
}

// Exterior shelf carrying a row of makeshift plant troughs over the signs.
export function oldEaves(b,at,side,w,seed){
  const r=rng(seed),scale=w/4.979;
  insert(b,'dripline',at(.0,5.113),side,scale);
  for(let i=0;i<4;i++){
    const z=(i-1.506)*w*.239;
    if(r()<.28)continue;
    b.use(MAT.grain).box(...at(.496,5.359,z),.461,.221,w*.218,0x5e513e);
    for(let j=0;j<3;j++){
      const size=r(.368,.691),p=at(.663,5.412+size*.23,z+(j-1)*.327);
      leaves(b,r,p,size,6,7,[.405,.679,.298]);
      if(size>.541)leaves(b,r,[p[0]-side*.115,p[1]-.195,p[2]],.397,5,7,[.511,.754,.432]);
    }
  }
  for(const k of [-1,1]){
    line(b.use(MAT.metal),at(.928,5.083,k*w*.439),at(.074,4.662,k*w*.439),.029,0x635542);
  }
}
