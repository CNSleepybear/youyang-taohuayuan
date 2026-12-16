// The north return is as important as the avenue elevation. The lighted
// entrance is around the curve, at right angles to the turquoise sign.
// Distances are local street metres. They reproduce the proportions visible
// in the two photographs, not a measured plot or a floor plan.
import {MAT,PAVE,cable,leaves,line,tint} from './mesh.js';
import {rng,mix} from '../dayou/mesh.js';
import {insert} from './kit.js';
import {shadeTree} from './props.js';
import {dwelling} from './veranda.js';
import {frontage} from './storefront.js';
import {comfort,urns} from './trading-plan.js';
import {print,printUV} from './trading-art.js';

const ivory=0xded9cb,silver=0xb7b4aa,brick=0xb67763,pink=0xd1ada0;
const steel=0x6a6662,charcoal=0x292934,night=0x172631,aqua=0x3ce4cf,glass=0x50647a;
const stone=0xa29689,white=0xfaf6ed;
const {at,shop}=frontage(comfort.s);
const lo=-14.014,hi=7.217,R=3.306,front=12.656,corner=front+R,face=hi+R,back=37.827;
const cornice=31.726;
const cur=(t,y,r=R)=>at(hi+r*Math.sin(t*Math.PI*.5),corner-r*Math.cos(t*Math.PI*.5),y);
const box=(b,u,d,y,w,a,h,c,m=MAT.metal,v=0)=>b.use(m,v).box(...at(u,d,y),a,h,w,c);
function curveStrip(b,y,h,r,c,m,k=0,cap=0){
  const n=16;
  b.use(m,k).grid(n,1,(t,f)=>b.v(cur(t,y+h*f,r),t*3.12,f*h*.384,c));
  if(cap)for(const v of [y,y+h])b.grid(n,1,(t,k)=>b.v(cur(t,v,r-cap*k),t*3.14,k*cap,c));
}

function ribs(b,far){
  for(const [j,[y,h]] of [[1.011,3.101],[5.322,2.825],[9.288,2.943],
    [13.298,2.188],[16.818,1.966],[19.738,1.98],[22.701,1.948],[25.667,1.937],[28.622,1.953]].entries()){
    const r=(j<3?R:R-.322),c=j>2?pink:ivory;
    curveStrip(b,y-.152,h+.293,r-.194,j===0?0x383740:glass,MAT.mirror,j===1?.224:.093);
    const n=far?4:8;
    for(let i=0;i<=n;i++){
      const a=cur(i/n,y-.037,r-.155),v=cur(i/n,y+h+.046,r-.155);
      b.use(MAT.metal).beam(a,v,.067,.067,i%4===0?steel:charcoal);
    }
    if(!far)curveStrip(b,y+h*.719,.063,r-.118,night,MAT.metal);
    const base=j===0?.835:j===1?3.994:j===2?8.068:j===3?11.985:j===4?15.318:y-1.131;
    curveStrip(b,base,y-base,r,c,MAT.ceramic,0,.384);
    curveStrip(b,y-.079,.053,r+.037,charcoal,MAT.metal,0,.127);
    if(j===0||j===2||j===3)curveStrip(b,y+h-.053,.216,r+.104,stone,MAT.metal,0,.244);
    if(!far&&j<4&&j>0){
      const a=.429+j*.06;
      // Services face the avenue, hung from the ceramic ring.
      insert(b,'ac',cur(a,y+.086,r+.047),-1,.918,false,.914,a*Math.PI*.5);
    }
  }
  for(const [y,h,r] of [[30.522,1.181,R-.307],[31.678,.261,R-.163]]){
    curveStrip(b,y,h,r,pink,MAT.ceramic,0,.593);
  }
  b.use(MAT.grain).grid(16,1,(t,k)=>b.v(cur(t,cornice,k*(R-.226)+.004),t,k,stone));
  b.use(MAT.grain).grid(16,1,(t,k)=>b.v(cur(t,4.919,k*R+.004),t,k,stone));
}

function gallery(b,far){
  // In the reference the left-hand bay is narrow. Three double bays span
  // the rest of the frontage. Align the pier axes with those of the flats.
  const joints=[lo,-10.728,-4.71,1.215,hi];
  const wall=(...args)=>box(b,...args);
  const cream=0xd8ceba;
  for(const [floor,[base,y,h]] of [[5.177,5.269,2.879],[8.087,9.159,2.965],[12.058,13.282,2.184]].entries()){
    const end=floor===2?15.811:y+h;
    wall((hi+lo)*.5,front+.032,(base+y)*.5,hi-lo,.396,y-base+.038,floor===2?pink:cream,MAT.ceramic);
    for(let i=0;i<joints.length;i++){
      const u=joints[i],w=floor===2?1.063:.265;
      wall(u,front-.125,(base+end)*.5,w,.464,end-base+.192,floor===2?pink:ivory,MAT.ceramic);
      if(i===0)continue;
      const x=joints[i-1],v=(x+u)*.5,d=u-x;
      const span=d-w,clearance=front+.178;
      const pane=i===4&&floor===0;
      dwelling(b,at(v,clearance+.024,y),-1,span+.094,h,[5,6,9,0,4][(i+floor)%5],pane?0xb6a499:0x657183);
      if(!far)b.windows.use(MAT.glass,pane?.194:.334).panel(...at(v,clearance-.079,y),span,h,0x68768c,-1);
      for(const k of [0,.669,1])wall(v,front+.037,y+h*k,span+.059,.142,.072,charcoal);
      for(let m=0,n=i===1?3:6;m<=n;m++){
        if(far&&m%2===1)continue;
        wall(v+span*(m/n-.5),front+.019,y+h*.5,m===3?.087:.049,.164,h,night);
      }
      if(!far&&floor===0)wall(v,front+.049,y+h-.124,span,.041,.034,0xffdb81,MAT.lit,pane?1.286:.529);
    }
  }
  for(const v of joints){
    for(const h of [12.314,12.528]){
      wall(v,front-.129,h,.598,.864,.108,silver,MAT.brushed);
      wall(v,front-.116,h+.083,.4,.672,.084,steel);
    }
  }
  wall((hi+lo)*.5,front-.09,12.531,hi-lo+.382,.771,.172,steel);
  wall((hi+lo)*.5,front-.028,12.802,hi-lo+.367,.663,.372,ivory,MAT.ceramic);
  for(const i of [1,2,3,4]){
    const u=joints[i];
    if(!far)for(const z of [13.124,13.933]){
      insert(b,'ac',at(u,front-.451,z),-1,.916,false,.912);
    }
  }
  if(!far)for(let i=0;i<2;i++)insert(b,'ac',at(3.659+i*1.032,front-.196,8.362),-1,.964);
  const center=-4.429;
  insert(b,'ccside',at(center,11.761,8.534),-1);
  const x=11.541;
  const beam=(u,v,w,z)=>b.use(MAT.lit,1.54).beam(at(u,x,v),at(w,x,z),.11,.103,aqua);
  const arrow=center+5.266;
  beam(arrow-.601,8.826,arrow,8.826);
  beam(arrow,8.782,arrow,9.645);
  beam(arrow-.319,9.183,arrow,9.65);beam(arrow,9.65,arrow+.319,9.183);
  const [a,y,s]=at(center-5.29,x,9.177);
  b.use(MAT.lit,1.719).disk(a,y,s,.553,0xfffbdf,-1,22);
  b.use(MAT.lit,.933).disk(a+.015,y,s+.073,.473,aqua,-1,24);
  b.use(MAT.lit,1.632).disk(a+.029,y+.056,s+.124,.342,0xe3f9fb,-1,20);
  for(const j of [-1,1])wall(center+5.816*j,12.164,9.155,.117,.786,.426,steel);
}

// Three sets of paired openings and one at the end. A row of narrow
// aprons separates each window run. Window cages are added tenant by
// tenant. The vertical risers tie the compressor groups to the top.
function terraces(b,far){
  const axes=[lo,-10.728,-4.71,1.215,hi];
  const wall=(...args)=>box(b,...args);
  const r=rng(8526);
  for(let i=0;i<axes.length;i++){
    const u=axes[i],w=i===0?.383:.948;
    wall(u,front+.011,23.734,w,.593,16.505,pink,MAT.ceramic,1);
    for(const k of [-1,1])wall(u+k*w*.5,front-.22,23.708,.12,.215,16.411,brick,MAT.cladding);
    if(!far){
      const x=u+w*.5-.08;
      line(b,at(x,front-.441,12.678),at(x,front-.441,31.794),.047,silver);
      for(let j=0;j<5;j++){
        const code=['00000','21111','11110','02001','10000'][i][j];
        const y=16.103+j*2.951;
        wall(u,front-.297,y-.353,w+.071,.152,.119,stone);
        for(let v=0;v<Number(code);v++){
          const level=y+v*.792;
          insert(b,'ac',at(u,front-.339,level),-1,.96,false,r(.777,.965));
          cable(b,at(u-.077,front-.512,level+.213),at(x,front-.448,level+.083),.238,.027,silver,5);
        }
      }
    }
    if(i===0)continue;
    const x=axes[i-1];
    const a=x+(i===1?.16:.44),m=u-w*.5;
    const halves=i===1?[a,m]:[a,mix(a,m,.451),m];
    for(let g=1;g<halves.length;g++){
      const l=halves[g-1],z=halves[g],v=(l+z)*.5,span=z-l,j1=i===1?0:2*i-4+g;
      // Keep the masonry edge visible even behind the projecting grille.
      wall(l,front,23.592,.19,.481,16.371,brick,MAT.cladding);
      for(let j=0;j<5;j++){
        const y=15.784+j*2.951;
        const yy=y+1.036,h=1.924;
        const id=j*7+j1;
        const cage=['1111100','1111110','0001100','0000000','1110100'][j][j1]==='1';
        const bay=j===0&&j1<3;
        const c=j===2&&j1<3||j===1&&j1===3?0xe6e4d7:j===3&&j1===6?night:0x567080;
        wall(v,front+.028,y+.495,span,.53,1.098,j===0?0xcca394:pink,MAT.ceramic);
        wall(v,front-.113,yy-.054,span-.032,.322,.092,stone);
        const d=front+.227;
        dwelling(b,at(v,d,yy),-1,span-.062,h,[5,6,8,0,3,9,10,4,7,3,0,6][id%12],
          id===2||id===34?0xd6b69b:0xa2c6d4);
        if(far)continue;
        b.windows.use(MAT.glass,id===2||id===34?.166:.337).panel(...at(v,d-.098,yy),span-.074,h,glass,-1);
        for(let k=0;k<4;k++)wall(l+.083+(span-.166)*k/3,front+.031,yy+h*.5,.057,.104,h,c);
        for(const z of [yy+.011,yy+1.384,yy+h-.045])wall(v,front+.036,z,span-.076,.097,.056,c);
        if(cage){
          const dim=bay?.483:.14,dag=front-dim;
          for(let k=0;k<16;k++)wall(l+.079+(span-.158)*k/15,dag,yy+h*.5,.016,.027,h+.048,steel);
          for(const z of [yy+.076,yy+.28,yy+1.621,yy+h-.063])wall(v,dag,z,span-.103,.054,.032,steel);
          for(const k of [-1,1])wall(v+k*(span*.5-.087),dag+dim*.5,yy+.983,.067,dim+.067,1.994,steel);
          if(bay)wall(v,dag+.182,yy-.054,span-.056,.733,.097,steel,MAT.brushed);
        }
        if(j===3&&j1===6){
          for(const k of [-1,1]){
            const p=at(v+k*.49,front+.011,yy+.053),q=at(v+k*.214,front-.602,yy+.053);
            const e=at(v+k*.214,front-.602,yy+1.332),a=at(v+k*.49,front+.011,yy+1.332);
            b.use(MAT.mirror,.02).quad(p,q,e,a,glass);
            for(const [s,t] of [[p,q],[q,e],[e,a]])line(b,s,t,.036,night);
          }
        }
      }
    }
  }
  for(const [u,y] of [[-8.987,27.697],[-6.892,27.693],[-1.643,18.886],[-2.018,21.872]]){
    insert(b,'ac',at(u,front-.318,y),-1,.897,false,.874);
  }
  wall((hi+lo)*.5,front+.011,31.246,hi-lo+.472,.589,1.429,0xc3ab9e,MAT.ceramic);
  wall((hi+lo)*.5,front-.151,31.982,hi-lo+.587,.498,.107,stone);
  for(let j=0;j<10;j++){
    const u=-12.641+j*1.344;
    if(!far){
      leaves(b,r,at(u,front+1.475,31.828),r(.717,1.091),11,7,[.711,.984,.484]);
      leaves(b,r,at(u,front+.961,32.028),.651,9,8,[.951,.985,.629]);
    }
  }
}

function training(b,far){
  const wall=(...args)=>box(b,...args);
  // The cylindrical lift and narrow luminous sign are visible between
  // the hotel and the taller, grey-blue apartment on the skyline.
  const u=-17.544,d=13.821;
  wall(-16.929,25.671,8.949,5.892,20.831,16.297,0x685453,MAT.cladding);
  wall(-16.987,24.547,17.253,5.909,20.348,.691,0x91887a,MAT.cladding);
  for(let j=1;j<=3;j++){
    const y=1.391+j*3.848;
    b.use(MAT.mirror,.05).panel(...at(-15.098,15.241,y),2.084,2.895,glass,-1);
    for(const k of [-1,0,1])wall(-15.093+k*.929,15.136,y+1.412,.063,.155,2.736,silver);
    wall(-15.098,15.145,y+1.679,1.872,.094,.047,steel);
  }
  const point=(t,y,r=1.456)=>at(u+Math.sin(t)*r,d-Math.cos(t)*r,y);
  const skin=(y,h,r,c,m,k=0)=>b.use(m,k).grid(16,1,(x,l)=>b.v(point((x-.5)*Math.PI,y+l*h,r),x*2,l*h*.317,c));
  for(const k of [-1,1]){
    wall(u+k*1.637,14.382,9.263,.501,2.476,16.923,0x453b3a,MAT.ceramic);
    if(!far){
      wall(u+k*.967,14.217,9.281,.11,.188,16.719,steel);
      wall(u+k*.617,14.585,9.281,.048,.044,16.711,charcoal);
    }
  }
  skin(1.191,15.871,1.407,0x3c4351,MAT.reflector,.057);
  for(let j=0;j<7;j++)skin(1.217+2.582*j,.087,1.47,steel,MAT.metal);
  for(let j=0;j<5;j++){
    const t=(j-2)*Math.PI*.25;
    line(b,point(t,1.091),point(t,17.21),.051,steel,5);
  }
  for(const [y,h,r,c] of [[16.829,.427,1.707,steel],[17.231,.414,1.846,stone],[17.642,.342,1.643,silver]]){
    skin(y,h,r,c,MAT.metal);
    b.use(MAT.grain).grid(16,1,(x,f)=>b.v(point((x-.5)*Math.PI,y+h,f*r+.002),x,f,stone));
  }
  const v=-15.528;
  wall(v,12.569,7.592,.831,.401,7.528,night);
  b.use(MAT.print,1.853).decal(at(v-.372,12.359,11.25),at(v-.372,12.359,3.946),at(v+.372,12.359,3.946),at(v+.372,12.359,11.25),white,printUV('清影'));
  wall(-15.277,14.165,2.454,2.466,2.362,3.256,night,MAT.slate);
  b.use(MAT.mirror,.195).panel(...at(-15.477,12.972,.953),1.839,2.846,glass,-1);
  for(const k of [-1,0,1])wall(-15.426+k*.922,12.919,2.417,.064,.163,2.821,silver);
  wall(-17.57,12.787,2.417,2.454,1.134,3.224,steel,MAT.brushed);
  for(const k of [-1,1])wall(-17.561+k*.471,12.183,2.291,.931,.124,2.662,0x4f5051,MAT.brushed);
}


// The photographed shrubs have been pruned to a single oval. Each spray
// starts inside the crown, bends at its branch and terminates on the trim
// ellipsoid. Use the broadleaf quarter of the riparian cutout sheet.
function clipping(b,r,v,far){
  const c=at(12.614,v,2.023),n=far?12:94;
  const size=r(.963,1.083);
  for(let j=0;j<n;j++){
    const phi=j*2.39996+r(-.061,.061),f=(j+.5)/n*1.87-.871;
    const co=Math.cos(phi),si=Math.sin(phi),reach=Math.sqrt(1-f*f);
    const twist=r(-.42,.39),w=size*r(.232,.356)*(far?1.642:1);
    const dx=si*reach*.316*size,dz=co*reach*.316*size,h=f*.446*size;
    const ink=tint(0xd3fa93,r(.896,1.266)*(.984+f*.257));
    b.use(MAT.leaf,1.3).grid(far?1:2,far?1:2,(u,t)=>{
      const a=(u-.468)*w,tip=(t*.645+.355),y=c[1]+h*tip+.079*Math.sin(t*Math.PI)+a*twist;
      const bend=tip-a*a*.482;
      b.v([c[0]+dx*bend+a*co,y,c[2]+dz*bend-a*si],.006+u*.482,.01+t*.481,tint(ink,.514+.611*t));
    });
  }
}

function entry(b,far){
  const wall=(...q)=>box(b,...q);
  for(let j=0;j<8;j++){
    const first=j<3,u=first?face:face-.346,y=first?[5.322,9.159,13.282][j]:16.816+(j-3)*2.954;
    const h=first?j===2?2.184:2.872:1.935;
    for(let i=0;i<4;i++){
      const d=corner+2.722+i*5.444;
      dwelling(b,at(u-.145,d,y),-1,5.134,h,(i*7+j*2+3)%12,first?0x8e97a3:0xb7bcc1,true);
      wall(u-.03,d-2.72,y+.972,.484,.262,h+1.074,first?ivory:brick,MAT.ceramic);
      for(let j=0;j<7;j++){
        if(far&&j%2)continue;
        wall(u,d+(j-3)*.853,y+h*.5,.134,.068,h+.077,first?charcoal:steel);
      }
      for(const a of [y,y+h*.67,y+h])wall(u,d,a,.174,5.226,.067,charcoal);
      if(!far&&first)b.windows.use(MAT.glass,.246).page(...at(u-.049,d,y),5.241,h,glass,-1);
    }
    const base=j===0?4.719:j===1?8.122:j===2?12.087:j===3?15.341:y-1.13;
    wall(u-.233,(corner+back)*.5,(base+y)*.5,.731,back-corner,y-base,first?ivory:pink,MAT.ceramic);
    if(!far&&j>0)insert(b,'ac',at(u+.155,28.672+(j%3-1)*4.662,y-.632),1,.935,false,.866,-Math.PI/2);
  }
  wall(face-.334,(corner+back)*.5,31.216,.373,back-corner,1.475,pink,MAT.ceramic);
  const d=19.858;
  wall(face-.392,20.143,2.817,.907,8.508,4.104,0x39343e,MAT.slate);
  wall(face-.492,(back+29.812)*.5,2.834,1.076,back-29.812,4.216,0x39343e,MAT.slate);
  wall(face-.212,26.895,4.439,.892,5.753,1.257,0x353340,MAT.slate);
  wall(face+.739,d,4.392,2.714,11.528,.289,charcoal);
  insert(b,'ccfront',at(face+2.102,d,4.217),1,1,false,1,-Math.PI/2);
  for(let j=0;j<18;j++){
    wall(face+1.157,d+(j-8.5)*.617,4.231,1.819,.572,.054,0xe5e5e5,MAT.lit,.59);
  }
  wall(face+.131,20.002,2.446,.087,7.165,2.644,steel,MAT.brushed);
  print(b,'旅店',at(face+.179,20.003,1.176),7.048,2.542,-1,true,1.119);
  wall(face+.49,27.408,3.853,.951,5.952,.131,steel);
  for(const k of [-1,1]){
    wall(face+.429,27.408+1.869*k,3.788,.179,.171,.014,white,MAT.lit,1.631);
  }
  wall(face+.012,25.346,2.441,.186,2.107,2.899,charcoal);
  wall(face+.039,29.418,2.387,.263,1.012,2.904,charcoal);
  for(const k of [-1,1])wall(face+.094,27.636+k*1.311,2.413,.157,.121,2.95,charcoal);
  wall(face+.046,27.642,3.792,.248,2.797,.134,charcoal);
  wall(face+.039,27.638,.977,.66,2.756,.119,silver,MAT.brushed);
  print(b,'欢迎',at(face+.114,25.325,1.039),1.864,2.739,-1,true,.875);
  for(const k of [-1,1]){
    const x=27.644+k*.658;
    b.use(MAT.mirror,.126).page(...at(face-.022,x,.985),1.315,2.846,glass,-1);
    wall(face+.066,x-k*.625,2.416,.157,.068,2.81,charcoal);
    wall(face+.177,x-k*.539,2.262,.061,.041,1.217,steel,MAT.brushed);
  }
  const r=rng(3738);
  for(const v of urns){
    insert(b,'whitepot',at(12.614,v,.927),-1);
    clipping(b,r,v,far);
  }
  print(b,'指示',at(face+.095,31.024,3.328),1.136,.397,-1,true,.518);
  b.use(MAT.mirror,.093).page(...at(face+.08,33.914,1.108),5.212,2.161,glass,-1);
  for(let i=0;i<7;i++)wall(face+.119,33.915+(i-3)*.871,2.187,.144,.079,2.261,steel);
}


function residents(b,far){
  // Small threshold, cycle parking and a recessed end court stop the
  // through-view from hitting the distant, flat residential skyline.
  const wall=(...q)=>box(b,...q);
  const frame=0x554f42;
  const r=rng(275);
  b.use(MAT.grain).flat(...at(16.683,40.295,.893),7.689,13.815,0x93867c);
  wall(14.253,38.662,5.473,11.594,2.261,1.926,stone,MAT.ceramic);
  wall(14.234,38.495,6.429,11.837,2.806,.186,frame);
  wall(14.383,38.243,4.614,11.649,2.381,.237,0xcec0b0);
  for(const u of [10.635,13.318,17.482,19.743]){
    wall(u,38.465,2.684,.413,1.831,3.718,stone,MAT.ceramic);
    wall(u,38.382,1.327,.518,1.927,.988,frame,MAT.slate);
  }
  wall(12.002,38.571,1.549,2.739,1.786,1.428,0x75624a,MAT.brushed);
  for(const d of [37.687,39.418]){
    b.use(MAT.mirror,.092).panel(...at(12.027,d-.015,2.142),2.476,2.224,glass,-1);
    for(let i=-2;i<=2;i++)wall(12.027+i*.589,d-.039,3.267,.059,.081,2.291,steel);
    wall(12.027,d-.039,3.836,2.568,.094,.073,steel);
  }
  wall(12.014,37.581,2.184,2.566,.291,.081,silver);
  wall(12.054,37.466,4.251,2.774,.562,.297,0x285969,MAT.fascia);
  wall(13.611,37.681,1.583,.404,.434,1.293,0xe3a524,MAT.metal);
  wall(13.617,37.682,2.269,.441,.458,.192,steel);
  wall(13.617,37.431,2.018,.179,.092,.281,night,MAT.slate);
  wall(15.572,37.808,1.975,3.718,.099,.104,0xf2eddb,MAT.brushed);
  for(let i=0;i<11;i++)wall(13.82+i*.347,37.754,1.975,.166,.026,.106,0xb32a23,MAT.fascia);
  print(b,'指示',at(15.467,37.512,5.038),3.573,.849,-1,false,.585);
  wall(14.505,38.547,4.482,1.131,.171,.048,0xffdf96,MAT.lit,2.421);
  wall(18.685,39.002,2.742,2.487,.354,3.791,frame,MAT.slate);
  if(far)return;
  for(const k of [-1,0,1]){
    const x=18.964+k*.889;
    insert(b,'moped',at(x,38.055,.939),-1,1,false,.864,k*.047+.041);
  }
  for(const x of [11.465,18.978]){
    wall(x,36.148,1.192,.915,1.736,.558,stone,MAT.ashlar);
    for(const k of [-1,1])wall(x+k*.423,36.148,1.517,.099,1.827,.132,silver);
    for(const k of [-1,0,1])leaves(b,r,at(x,36.148+k*.451,1.514),.576,15,8,[.712,1.096,.595]);
  }
  // A raised planter and service entrance to the gable across the lane.
  wall(19.854,31.219,1.209,1.386,10.895,.874,stone,MAT.ashlar);
  wall(19.853,31.287,1.641,1.466,11.127,.152,silver);
  for(let j=0;j<14;j++)leaves(b,r,at(19.841,26.787+j*.691,1.762),.673,16,8,[.691,.981,.574]);
  for(const v of [28.423,34.247]){
    const [x,y,s]=at(19.767,v,.961);
    shadeTree(b,r,x,s,5.436,false,false,y);
  }
  for(const u of [11.166,19.724]){
    const high=u<14?5.264:5.823;
    for(let k=0;k<3;k++){
      cable(b,at(u,27.565,high+.122*k),at(u,38.542,high-.248*k),.398+.129*k,.014,night);
    }
  }
  for(let j=0;j<3;j++){
    cable(b,at(10.437,31.178,8.855+.18*j),at(19.721,25.283,7.932+.082*j),.896+.074*j,.013,night);
  }
}

export function comfortFront({b,wet,far},t){
  const wall=(...q)=>box(b,...q);
  wet.rigid(t.s,t.w);
  wet.use(PAVE.court).flat(...at(0,24.697,.918),29.521,t.w*2,0xbaaea1);
  wet.rigid();
  b.windows.anchor=b.anchor;
  // Core is split around the rounded corner and the recessed storefronts.
  wall((hi+lo)*.5,25.456,18.257,hi-lo,back-13.086,26.867,pink,MAT.fascia);
  wall((hi+lo)*.5,25.781,2.895,hi-lo,back-13.74,4.132,charcoal,MAT.slate);
  wall(8.364,(corner+back)*.5,18.293,3.102,back-corner,26.884,pink,MAT.fascia);
  wall(8.267,(corner+back)*.5,2.851,3.082,back-corner,4.17,charcoal,MAT.slate);
  wall(-4.747,27.815,32.513,6.141,5.756,2.01,stone,MAT.ceramic);
  for(const [i,[u,q,c]] of [[lo,-8.163,'桃源果行'],[-8.163,-2.669,'数码'],[-2.669,2.617,'文具书店'],[2.617,hi,'黄金']].entries()){
    shop(b,[u,front],[q,front],c,[8,4,7,3][i],far,{light:.616});
  }
  // Return the fascia over the four lower mullions; the uprights stop
  // against its top edge instead of penetrating the shop lettering.
  wall((lo+hi)*.5,front-.173,5.163,hi-lo+.256,.631,.16,steel,MAT.brushed);
  ribs(b,far);
  gallery(b,far);
  terraces(b,far);
  entry(b,far);
  training(b,far);
  residents(b,far);
}

