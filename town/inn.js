// Hotel front from the south. Align the entrance with the smaller of the
// two stone piers, not the centre of the curtain wall above the side shop.
import {rng,smooth} from '../dayou/mesh.js';
import {MAT,PAVE,line,leaves,tint} from './mesh.js';
import {sign} from './signs.js';
import {card} from './shopping.js';
import {frontage} from './storefront.js';
import {insert} from './kit.js';
import {shadeTree} from './props.js';
import {inn,arches} from './inn-plan.js';
import {parcelOffset,lateral} from './plan.js';

const bronze=0x574234,metal=0x695f58,black=0x232328,gold=0xb6915e,ivory=0xdad5ce,zinc=0xa4a7a2;
const portal=0x3a3331,steel=0x454f56;
const facade=inn.s+inn.z;

// One shared moving model for all four panes with a separate opaque frame.
// Drive from proximity instead of a timer so short steps and reverse walking
// always leave enough clearance. Reflection cameras see the same door state.
export function doorModel(b,glass){
  if(glass){
    b.use(MAT.vehicleGlass,.188).page(0,.034,0,.972,2.574,0xafb6b9);
    return;
  }
  for(const k of [-1,1]){
    b.use(MAT.metal).box(k*.483,1.316,0,.028,2.62,.056,bronze);
    for(const z of [.017,2.614])b.box(0,z,0,.987,.047,.056,bronze);
    b.use().box(0,1.176,k*.019,.955,.115,.009,0x15192a);
    for(const c of [-1,1])b.use(MAT.metal).box(0,1.176+c*.046,k*.026,.946,.005,.01,gold);
    for(const c of [-1,1])for(let j=0;j<4;j++){
      const f=k*(j-1.5)*.021;
      line(b,[c*.172+f-.055,1.139,k*.032],[c*.172+f+.017,1.21,k*.032],.004,gold,5);
    }
    for(let i=0;i<3;i++){
      const x=(i-1)*.081;
      b.use(MAT.metal).beam([x-.033,1.326,k*.023],[x,1.285,k*.023],.008,.013,ivory);
      b.beam([x,1.285,k*.023],[x-.033,1.244,k*.023],.008,.013,ivory);
    }
  }
}
export function slideDoor(life,p){
  if(Math.abs(p.s-facade)>66)return;
  const a=lateral(p)-parcelOffset(inn,p.s-inn.s)-inn.x;
  const open=(1-smooth(.951,2.872,Math.abs(p.s-facade)))*(1-smooth(.712,2.04,Math.abs(a)));
  for(const k of [-1,1])for(const move of [false,true]){
    const z=inn.z-(move?.123:.044);
    const x=inn.x+parcelOffset(inn,z)+k*(move?.495+.931*open:1.511);
    life.put(life.model('door',0),x,inn.floor,inn.s+z,0);
    life.put(life.model('panes',4),x,inn.floor,inn.s+z,0);
  }
}

function plant(b,x,z,y,r){
  b.use(MAT.slate).turn(x,z,[[y,.181],[y+.027,.241],[y+.068,.211],[y+.252,.261],[y+.39,.256],[y+.426,.267],[y+.443,.26]],0x584634,23);
  b.use(MAT.grain).post(x,z,y+.379,.051,.251,0x453728);
  for(let i=0;i<4;i++){
    const t=i*2.4,pt=[x+.17*Math.sin(t),y+1.174+.24*(i%2),z+.135*Math.cos(t)];
    b.use(MAT.timber).pole([x+.083*Math.sin(t),y+.396,z+.08*Math.cos(t)],pt,.054,.019,0x967658,8);
    leaves(b,r,pt,.344,9,5,[.71,.96,.588]);
  }
}
function canvas(b,s,far){
  const x=22.344,z=s-7.884,width=1.938,top=4.007,low=3.172;
  const p=(i,h,y)=>[x+h*(i===0||i===3?-1:1),y,z+h*(i<2?-1:1)];
  for(let i=0;i<4;i++){
    const last=(i+1)%4,foot=p(i,width-.092,.917),elbow=p(i,width-.092,low-.04);
    line(b.use(MAT.metal),foot,elbow,.027,steel,7);
    b.box(...foot,.104,.033,.104,zinc);
    const v=(t,y)=>p(i,width*t,y),w=(t,y)=>p(last,width*t,y);
    const ink=i%2?0xe6ddbd:0xd2c399;
    b.use(MAT.fascia).quad(v(1,low),w(1,low),w(.241,top-.265),v(.241,top-.265),ink);
    b.quad(v(.241,top-.265),w(.241,top-.265),w(.007,top),v(.007,top),ink);
    b.quad(v(1,low-.258),w(1,low-.258),w(1,low),v(1,low),0x344247);
    if(far)continue;
    for(let j=0;j<4;j++){
      const at=(u,c)=>p(i,width-.089,low-c).map((d,k)=>d+(p(last,width-.089,low-c)[k]-d)*u);
      for(const k of [0,1])line(b.use(MAT.metal),at(j*.25,.31*k),at((j+1)*.25,.31*(1-k)),.011,steel,4);
    }
  }
  b.use(MAT.metal).box(x,1.719,z,2.708,.07,.926,zinc);
  b.use(MAT.shutter).box(x,1.297,z,2.655,.812,.821,0x8c2625);
  for(let i=-3;i<=3;i++){
    b.use(MAT.metal).turn(x+.337*i,z,[[1.749,.078],[1.892,.131],[1.927,.128],[1.953,.092]],i%2?steel:0x925830,9);
    b.use().post(x+.337*i,z,1.952,.024,.123,0xece8df);
  }
  if(!far)insert(b,'moped',[x, .924,z-.876],1,1,false,.934,-1.641,[.51,.32,.27]);
}

export function hotelFront({b,wet,far},t){
  const {s,w,x,z,floor}=inn;
  const r=rng(1579);
  const box=(u,h,v,a,y,d,c,mat=MAT.grain,k=0)=>b.use(mat,k).box(u,h,s+v,a,y,d,c);
  const kit=(id,a,h,v)=>insert(b,id,[a,h,s+v],-1,1,false,1,-Math.PI/2);
  wet.rigid(s,w);
  wet.use(PAVE.court).flat(17.641,.914,s+(z-w)*.5,14.514,w+z,0xa59f91);
  wet.rigid();
  // Dark dry stone beneath the portal, lighter terrazzo inside.
  box(x,.891,z+3.844,7.472,.082,10.727,0x504943,MAT.slate);
  b.use(MAT.foyer).flat(x,floor+.003,facade+4.526,7.173,9.241,0xd2cebd);
  box(x,.934,z-.214,4.003,.009,.193,0x282526,MAT.slate);
  for(const k of [-1,1]){
    box(x+k*3.708,2.872,z+4.56,.224,4.779,9.252,0x9c9389,MAT.cladding);
    box(x+k*3.595,1.033,z+4.56,.067,.166,9.257,0x524840,MAT.slate);
    box(x+k*3.559,3.343,z+6.634,.091,2.147,1.177,steel,MAT.metal);
    box(x+k*3.499,3.343,z+6.634,.042,2.084,1.039,0xaeaa92,MAT.grain);
  }
  box(x,2.953,z+9.153,7.59,4.776,.236,0xb2a594,MAT.cladding);
  box(x,5.206,z+4.556,7.666,.137,9.246,0xead9aa,MAT.cladding);
  kit('yujin',x,floor,z);
  if(!far){
    kit('yufoyer',x,floor,z);
    box(x+3.057,floor+1.942,z-.846,.629,.172,.042,0xc6c4b8,MAT.metal);
    card(b,0,[x+3.057,floor+1.872,facade-.87],.61,.142,1,true,.57);
    for(const k of [-1,1]){
      card(b,k<0?3:2,[x+2.75*k,floor+2.104,facade+7.337],.898,.226,1,true,.614);
    }
    // A slim keyboard on the ledge and two small guest card trays.
    for(const c of [-1.03,.617]){
      box(x+c,floor+1.118,z+7.791,.421,.03,.137,black,MAT.metal);
      for(let l=0;l<5;l++)for(let j=-6;j<=6;j++)
        box(x+c+j*.029,floor+1.138,z+7.748+l*.023,.026,.013,.02,j%3?steel:metal,MAT.metal);
    }
    for(let j=0;j<2;j++){
      box(x+1.644,floor+1.134+j*.052,z+7.206,.271,.051,.36,steel,MAT.metal);
      box(x+1.644,floor+1.16+j*.052,z+7.206,.227,.014,.332,ivory);
    }
    plant(b,x-1.628,facade+.778,floor,r);
    plant(b,x+2.661,facade+6.534,floor,r);
  }else box(x,1.486,z+7.216,4.498,1.21,1.017,0xbbb7b5);
  const left=11.246,right=24.153,mid=(left+right)/2,width=right-left;
  const last=w-.029,depth=last-z;
  const h=21.821;
  box(mid,(5.309+h)/2,z+depth*.5+.131,width,h-5.309,depth-.262,0x8f938f,MAT.tile);
  box(mid+.634,2.723,z+(depth+9.289)*.5,width-1.268,5.181,depth-9.289,0xaaa499,MAT.grain);
  box(left+.341,2.887,z+2.084,.719,4.747,4.164,0x584d48,MAT.slate);
  box(21.734,2.954,z+5.145,4.845,4.874,8.482,0x7c7468,MAT.fascia);
  // Low neighbouring shop under the same roof line.
  box(21.701,4.775,z-.241,4.733,1.011,.889,0x392e2b,MAT.slate);
  b.use(MAT.shutter).page(21.743,.918,facade+.846,4.481,3.394,0x655f54);
  sign(b,'油茶馆',[21.703,4.334,facade-.714],4.578,.888,1,true,.46);
  for(const k of [-1,1])box(21.727+k*2.314,2.569,z+.128,.217,3.572,1.674,portal,MAT.slate);
  canvas(b,s,far);
  // Six floors. Keep the reflected skyline continuous across panes while
  // varying their transmission and mullion alignment by a few millimetres.
  const cols=13,rows=14,dx=width/cols,dy=(h-4.864)/rows;
  box(mid,13.364,z+.126,width,17.077,.252,0x343c44,MAT.metal);
  for(let i=0;i<cols;i++){
    const u=left+(i+.5)*dx;
    for(let j=0;j<rows;j++){
      const y=4.867+dy*j;
      if(y<8.245&&u>12.676&&u<18.344)continue;
      const light=(i===7||i===8)&&(j===7||j===8||j===10||j===11);
      const c=tint(j%3===2?0x31424b:0x425463,r(.897,1.091));
      b.use(MAT.mirror,light?.864:r(.023,.066)).page(u,y,facade-.033,dx-.032,dy-.036,c);
    }
  }
  for(let i=0;i<=cols;i++)box(left+i*dx,h*.5+2.427,z-.056,.038,h-4.827,.092,steel,MAT.metal);
  for(let j=0;j<=rows;j++)box(mid,4.858+j*dy,z-.048,width,.044,.088,zinc,MAT.metal);
  box(mid,h+.327,z+depth*.5-.262,width+.819,.772,depth+.68,0xb2aaa4,MAT.cladding);
  box(mid,h+.036,z-.631,width+.921,.051,.094,0xffbf4c,MAT.lit,1.798);
  for(let i=0;i<23;i++)box(mid+(i-11)*.59,h+.327,z-.617,.014,.729,.035,metal,MAT.metal);
  kit('yujintop',mid,h+.711,z+.867);
  // Strip of glazing on the corner, then window bays and vent stacks.
  const names=['理发','鲜面坊','晒图','小家电'];
  const {shop}=frontage(s,0,1);
  for(const k of [-1,1]){
    const u=k<0?left:right;
    for(let i=0;i<8;i++){
      const q=z+1.483+i*2.811;
      for(let j=0;j<5;j++){
        const y=5.699+3.196*j;
        const c=i<2?0x3f4c4e:i===3?0x4c575f:0x5a5950;
        const a=i<2?2.781:1.76,H=i<2?3.173:1.91;
        b.use(i<2?MAT.mirror:MAT.glass,r()<.092?.713:.099).panel(u+.041*k,y,q+s,a,H,c,-k);
        box(u+.079*k,y-.028,q,.258,.078,a+.103,zinc,MAT.metal);
        box(u+.061*k,y+H*.5,q,.104,H,.041,black,MAT.metal);
        if(!far&&i>1&&j<4&&i%2===1)insert(b,'ac',[u+.114*k,y-.493,q+s-.573],-k);
      }
      box(u+.023*k,13.341,q-1.402,.169,16.816,.071,steel,MAT.metal);
    }
    for(let j=0;j<4;j++){
      const v=z+3.996+(j+.5)*4.636;
      if(k===1&&j!==2)b.use(MAT.shutter).panel(u+.046*k,.934,v+s,4.414,3.649,[0x5f6160,0x3b4042,0x706c5c,0x93897e][j],-k);
      else if(k===1){
        b.use(MAT.metal).box(u,2.814,v+s,.167,3.788,4.532,0x444646);
        for(let i=0;i<4;i++){
          b.use(MAT.glass,.298).panel(u+.101,.932,s+v+(i-1.5)*1.049,1.013,3.623,0x534337,-1);
          if(i>0&&i<3)b.use(MAT.metal).box(u+.198,2.107,s+v+(i-1.5)*.249,.046,1.127,.04,zinc);
        }
        sign(b,'人行入口',[u+.142,3.784,v+s],2.314,.576,-1);
      }
      else if(j===0){
        // The lobby leaves only a shallow bay here. A service shutter
        // shares the wall with the sofa behind it.
        box(u+.214,2.887,v,.739,4.749,4.641,0x726860,MAT.slate);
        b.use(MAT.shutter).panel(u-.171,.922,v+s,4.213,3.357,0x716759,1);
        box(u-.149,4.611,v,.445,.634,4.42,portal,MAT.slate);
      }else shop(b,[-v-2.191,u-.249],[-v+2.191,u-.249],names[j],7,far,{light:.55});
      const lip=k<0?(j<2?.749:1.638):.37;
      box(u+(k<0?lip/2-.394:.056),2.963,v-2.312,lip,4.443,.264,0xb6b5ae,MAT.grain);
    }
    box(u+.096*k,5.27,z+depth*.5,.397,.474,depth,0x473e3a,MAT.slate);
    box(u+.041*k,2.868,z+2.006,.087,4.413,4.144,0x484240,MAT.slate);
  }
  // A short shop return between the forecourt and the school footbridge.
  const end=-w+.088;
  box(mid,3.517,end,width,6.321,.231,0x867e6f,MAT.patch);
  for(let i=0;i<4;i++){
    const a=left+(i+.5)*width/4;
    box(a,2.181,end+.152,2.846,2.911,.158,i===1?0x485257:0x6e6051,i===1?MAT.glass:MAT.shutter,.152);
    for(const k of [-1,1])box(a+k*1.473,2.419,end+.114,.108,3.004,.329,zinc,MAT.metal);
    box(a,4.146,end+.333,3.27,.174,.642,0x53524c,MAT.sheet);
    b.use(MAT.glass,.114).page(a,4.675,s+end+.135,1.991,1.48,0x465356,-1);
    for(const k of [-1,0,1])box(a+k*.668,5.376,end+.17,.047,1.452,.097,steel,MAT.metal);
    box(a,4.571,end+.124,2.353,.184,.524,ivory,MAT.grain);
    if(!far&&i%2===1)insert(b,'ac',[a+.48,3.873,s+end+.198],1,1,false,.91,-Math.PI/2);
  }
  box(mid,6.706,end+.116,width+.361,.139,.461,0x847f79);
  box(left+.355,3.74,end+.336,.159,5.906,.154,0xada69c,MAT.metal);
  box(18.569,h+2.14,9.641,7.719,2.946,5.511,ivory,MAT.grain);
  box(18.569,h+3.741,9.641,8.33,.14,6.11,0x4c595a,MAT.sheet);
  insert(b,'solar',[14.286,h+.714,11.728+s],-1);
  // Court guards are also registered in the walk mesh, with a route
  // around both ends and on either side of the entrance tree bed.
  box(10.927,1.061,-10.668,1.026,.327,7.842,0x827e79);
  for(let j=0;j<13;j++)leaves(b,r,[10.893,1.344,s-14.051+j*.552],.524,6,6,[.61,.739,.367]);
  shadeTree(b,r,10.655,s-12.657,8.115,far,false,1.118,[.46,.619,.434]);
  for(const [a,v,k] of arches){
    const path=(u,y)=>[a+(k?0:u),.91+y,s+v+(k?u:0)];
    let prev;
    for(const [u,y] of [[-.341,0],[-.341,.214],[-.325,.25],[-.287,.264],[.287,.264],[.325,.25],[.341,.214],[.341,0]]){
      const q=path(u,y);
      if(prev)line(b.use(MAT.metal),prev,q,.023,black,7);
      prev=q;
    }
    for(const u of [-.341,.341])b.use().box(...path(u,.018),.127,.042,.117,steel);
  }
}

