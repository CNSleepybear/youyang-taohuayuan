import {rng} from '../dayou/mesh.js';
import {MAT,PAVE,tint,cable,line,leaves} from './mesh.js';
import {hostel,mopeds} from './inn-plan.js';
import {sign} from './signs.js';
import {card} from './shopping.js';
import {frontage} from './storefront.js';
import {insert} from './kit.js';
import {shadeTree} from './props.js';
import {dwelling} from './veranda.js';

const steel=0x7b807e,glass=0x60696a,coal=0x242729,zinc=0xbbbbb7;
const ivory=0xbeb3a9;
const wall=5.726,entry=11.233,back=41.621;

// Looking west, the hanging sign is on the right-hand return. Facing courses
// and the service pipes stay on one chord all the way to the blind end.
export function southLane({b,wet,far},t){
  const {s,w}=hostel,r=rng(83449);
  const at=(x,u,y)=>[-x,y,s+u];
  const box=(x,u,y,a,breadth,h,c,m=MAT.grain,p=0)=>b.use(m,p).box(...at(x,u,y),a,h,breadth,c);
  const pipe=(x,u,y,z,a,c)=>line(b.use(MAT.metal),at(x,u,y),at(x,u,z),a,c,8);
  const lineTo=(m,n,c,r=.016)=>line(b.use(MAT.metal),at(...m),at(...n),r,c,6);
  const sheet=(x,u,y,a,d,c=0x6e828b)=>{
    box(x,u,y,a,d,.097,c,MAT.sheet);
    box(x-a/2,u,y-.027,.082,d,.173,zinc,MAT.metal);
    if(!far)for(let i=-2;i<=2;i++)box(x,u+i*d*.231,y-.103,a,.085,.164,steel,MAT.metal);
  };
  wet.rigid(s,w);
  wet.use(PAVE.cement).flat(...at(26.211,0,.913),31.34,12.461,0xa7a3a1);
  wet.rigid();
  const shop=frontage(s).shop;
  for(const k of [-1,1]){
    const left=k===-1;
    const wallU=k*wall,center=(wall+w)*.5*k,span=w-wall;
    const low=left?3.954:4.176,top=left?7.931:8.39;
    const skin=left?0xb48477:0xc47968;
    // Shop returns and lintels. Leave a deep reveal around the street
    // units and the first-floor ribbon window above the service lane.
    const thickness=1.149;
    box((entry+back+thickness)*.5,center,2.504,back-entry-thickness,span,4.473,ivory,MAT.grain);
    box((entry+back)*.5,center+k*.119,(top+low)*.5,back-entry,span-.244,top-low,skin,MAT.ceramic,1);
    for(let j=0;j<2;j++){
      const u=k*(wall+span*(.25+j*.5));
      const name=left?['晒图','文具书店'][j]:['便民超市','理发'][j];
      shop(b,[u-span*.25+.116,entry],[u+span*.25-.116,entry],name,7,far,{light:.56});
      const width=span*.5-.743;
      dwelling(b,at(entry-.016,u,5.436),-1,width,1.816,j+(left?2:5));
      for(let h=0;h<=3;h++)box(entry-.049,u+width*(h/3-.5),6.346,.107,.046,1.878,steel,MAT.metal);
      for(const y of [5.398,6.611,7.267])box(entry-.041,u,y,.168,width+.315,.062,steel,MAT.metal);
      box(entry-.116,u,5.328,.464,width+.446,.103,zinc);
    }
    for(let j=0;j<3;j++){
      const u=k*(wall+j*span/2);
      box(entry+.412,u,2.527,1.857,.307,4.81,0x9c9185,MAT.grain);
      box(entry-.417,u,1.042,.368,.416,.419,0x4d4a44,MAT.slate);
    }

    const v=(p=0)=>wallU-k*p;
    const cuts=left?[11.073,15.215,18.574,22.23,26.664,30.914,34.916,38.035,41.712]:
      [11.073,15.42,19.684,23.914,28.235,32.607,37.182,41.743];
    for(let j=0;j<cuts.length-1;j++){
      const x=(cuts[j]+cuts[j+1])*.5,a=cuts[j+1]-cuts[j];
      const inn=!left&&j===4,lit=j===1||left&&j===4;
      box(x,v(-.016),2.752,a,.174,3.902,0x9d9286,MAT.grain);
      const c=inn?0x2d3139:lit?0x4e4b39:j===0&&!left?0xcb942a:tint(j%2?0x504843:0x72766f,r(.75,1.13));
      b.use(lit||inn?MAT.glass:MAT.shutter,lit?.87:.118).page(...at(x,v(.097),1.008),a-.298,low-1.071,c,k);
      if(inn||lit){
        for(let i=-2;i<=2;i++)box(x+i*(a-.262)*.25,v(.156),2.38,.061,.085,2.771,steel,MAT.metal);
        for(const y of [1.066,3.172,3.735])box(x,v(.148),y,a-.308,.086,.071,steel,MAT.metal);
        for(const dir of [-1,1])box(x+dir*.144,v(.213),2.194,.03,.071,.724,zinc,MAT.metal);
        if(inn){
          if(!far)card(b,1,at(x+1.541,v(.101),2.721),.812,.19,k,true,.474);
          insert(b,'hualintel',at(x,v(.378),4.186),-1,.962,false,1,-Math.PI/2);
          box(x,v(.347),3.548,a,.686,.064,0x4c3935,MAT.metal);
          for(let g=-1;g<=1;g++)box(x+g,v(.554),3.511,.086,.086,.025,0xffebb4,MAT.lit,1.117);
          if(!far){
            insert(b,'ac',at(x-1.37,v(.184),5.157),1,1,true,.942);
            for(let j=0;j<2;j++)cable(b.use(),at(x-1.277,v(.301),5.72+j*.067),at(x+1.626,v(.064),6.775+j*.114),.986,.014,coal);
          }
          box(x,v(.51),1.002,a-.648,1.094,.146,0x5a5148,MAT.slate);
        }
      }
      box(cuts[j],v(.107),2.563,.279,.514,3.832,ivory,MAT.cladding);
      box(x,v(.163),.976,a,.748,.148,0x58544e);
      if(j!==4||left)box(x,v(.266),low-.089,a,.728,.147,0xa6a29c);
      if(!far){
        box(x,v(.478),.951,a,.153,.058,0x9f9788,MAT.metal);
        for(let n=0;n<4;n++)box(x+(n-1.5)*.228,v(.476),.983,.079,.123,.023,coal,MAT.metal);
      }
      // A narrow continuous transom on the north wing. The other side
      // alternates barred windows, plastered infill and condenser trays.
      const tall=left?1.733:1.551,H=low+.768,m=left?2.101:a-.29;
      box(x,v(-.067),H+.822,a,.312,top-H+1.49,skin,MAT.ceramic,1);
      const p=x+(left?.291:0);
      const shade=left?0x3c555b:0x4c6b6e;
      if(inn)box(x,v(.093),6.477,a,.026,3.485,0xc77858,MAT.ceramic,1);
      if((!left||j!==3)&&!inn){
        const n=left?3:6;
        for(let i=0;i<n;i++){
          const u=p+((i+.5)/n-.5)*m;
          b.use(MAT.glass,r(.046,.274)).page(...at(u,v(.102),H),m/n-.029,tall,tint(shade,r(.78,1.21)),k);
          box(u-m/(2*n),v(.133),H+tall*.5,.039,.069,tall+.036,coal,MAT.metal);
        }
        for(const y of [H,H+tall,H+tall*.637])box(p,v(.129),y,m+.103,.108,.051,glass,MAT.metal);
        box(p,v(.147),H-.081,m+.175,.334,.133,zinc,MAT.grain);
        if(!far&&left&&j<5){
          for(let g=0;g<15;g++)box(p+(g-7)*.144,v(.291),H+tall*.5,.015,.017,tall,zinc,MAT.metal);
          for(const y of [H,H+1.081,H+tall])box(p,v(.29),y,m,.031,.023,zinc,MAT.metal);
        }
      }
      if(far)continue;
      if(left||j===5){
        const a=x-(j%3?1.279:.416);
        for(let i=0;i<(left&&j===2?2:1);i++){
          const y=4.29+i*1.362;
          insert(b,'ac',at(a,v(.254),y),k,1,true,.914);
          for(const f of [-1,1])lineTo([a+.298*f,v(.197),y-.367],[a+.298*f,v(.692),y-.033],steel,.021);
          const tube=[at(a+.042,v(.642),y+.085),at(a+.557,v(.643),y-.102),at(a+.722,v(.306),y-.511),at(cuts[j]+.142,v(.334),3.817)];
          for(let m=1;m<tube.length;m++)line(b.use(MAT.metal),tube[m-1],tube[m],.024,0xa59a83,6);
        }
      }
      if(j===0||j===3||j===5){
        const u=cuts[j]+.154;
        pipe(u,v(.353),.987,top+.536,.081,j===3?zinc:ivory);
        for(let h=1;h<top;h+=1.562)pipe(u,v(.353),h,h+.112,.094,steel);
        box(u+.596,v(.297),3.537,.428,.239,.671,0x707672,MAT.metal);
        for(let i=-1;i<=1;i++)box(u+.596,v(.422),3.531+i*.141,.221,.032,.082,coal,MAT.metal);
      }
      for(let i=0;i<(left?4:2);i++){
        const y=(i%2?3.771:4.033)+.046*i,h=.542+.026*i;
        cable(b.use(),at(cuts[j],v(h),y),at(cuts[j+1],v(h),y),.052+r(.02,.257),.011+i*.002,i?0x303234:0x622630,7);
      }
    }
    // Corrugated roof over the last addition and an unpainted upper floor.
    box(26.56,center,top+.102,30.837,span+.308,.243,0x68645d,MAT.coping);
    box(26.56,center,top+.428,30.923,span+.047,.412,skin,MAT.ceramic,1);
    box(26.56,wallU,top+.676,30.958,.364,.073,steel,MAT.metal);
    const loft=left?3.426:2.936;
    box(28.103,center+k*.781,top+loft*.5,26.781,span-1.657,loft,0xb8ada2,MAT.patch);
    for(let i=0;i<6;i++){
      const x=17.022+i*4.279;
      dwelling(b,at(x,v(-1.533),top+.922),k,1.91,1.661,3*i+(left?2:5),0xbec8cb,true);
      box(x,v(-1.298),top+.814,2.196,.551,.092,steel);
    }
    sheet(27.643,center,top+loft+.16,28.693,span+.361);
    if(!far)for(let i=0;i<7;i++)pipe(14.712+i*4.3,v(-1.111),top+.691,top+loft+.176,.04,steel);
  }
  for(const [i,[x,u]] of mopeds.entries()){
    const yaw=[2.976,2.811,3.492,.178,-.241][i];
    const ink=[[.214,.282,.306],[.762,.322,.261],[.324,.287,.301],[.912,.888,.844],[.418,.524,.599]][i];
    insert(b,'moped',at(x,u,.916),-1,1,false,.846,yaw,ink);
  }
  // A vertical red-on-white projecting box, with brackets to the right.
  insert(b,'huasong',at(28.156,4.66,5.598),-1);
  box(28.157,5.582,5.542,.103,.435,2.774,steel,MAT.metal);
  // A faded gable closes the view. Two sunken landings flank a stack
  // of mismatched rooms instead of repeating the street elevation.
  box(46.394,0,6.287,9.464,13.166,12.281,0xb1b1ab,MAT.patch);
  box(41.373,-.161,2.317,.677,11.241,2.82,0x818679,MAT.patch);
  for(let j=0;j<3;j++){
    const y=1.901+j*3.099;
    const u=2.705+(j===2?.462:0),x=41.55;
    dwelling(b,at(x,u,y),-1,1.943,1.822,j+8,0x91989b);
    for(const h of [y,y+.735,y+1.827])box(x-.042,u,h,.074,2.131,.066,zinc,MAT.metal);
    box(x-.024,u+.281,y+.911,.107,.061,1.856,zinc,MAT.metal);
    box(40.93,-.71,y-.148,1.704,3.156,.183,0x8e8a87);
    box(40.833,.871,y+1.381,1.672,.287,3.037,0xaba9a2,MAT.patch);
    if(j>0){
      dwelling(b,at(41.565,-.68,y),-1,2.462,1.934,j,0x6a6f6c);
      if(j===1)for(let i=0;i<3;i++)insert(b,'ac',at(41.527,-1.314+i*.81,y),-1);
      for(let i=0;i<15;i++)pipe(40.122,-2.1+.183*i,y-.102,y+.866,.014,steel);
      box(40.122,-.811,y+.878,.053,2.862,.051,coal,MAT.metal);
    }
  }
  for(const u of [-4.391,1.21])pipe(40.914,u,1.076,12.441,.056,zinc);
  box(45.164,2.111,13.084,4.978,5.17,2.59,0xc3c4ba,MAT.ceramic);
  box(45.484,-2.66,12.97,6.218,3.461,2.285,ivory,MAT.brick);
  dwelling(b,at(42.645,2.333,12.527),-1,2.476,1.626,1);
  sheet(44.369,.628,14.721,8.279,10.786,0x62655e);
  for(let j=-2;j<=2;j++)pipe(41.907,.641+2.042*j,12.332,14.711,.046,steel);
  box(38.894,-4.554,1.209,3.942,1.837,.582,0x705e4e,MAT.grain);
  shadeTree(b,r,-38.886,s-4.532,8.723,far,false,1.458,[.486,.601,.317]);
  if(!far){
    for(let j=0;j<12;j++)leaves(b,r,at(r(37.676,40.501),r(-5.312,-3.712),1.612),r(.486,.946),6,6,[.6,.801,.532]);
    for(const x of [30.031,15.811]){
      box(x,-5.098,1.354,.667,.651,.926,0x695c50,MAT.timber);
      leaves(b,r,at(x,-5.084,2.339),.734,8,6,[.611,.771,.478]);
    }
    for(let i=0;i<5;i++){
      const x=19.491+i*4.631;
      cable(b.use(MAT.metal),at(x,-5.43,6.781+i*.497),at(x+1.336,5.43,7.736+i*.324),.513+r(.12,.692),.012,coal);
    }
    box(13.78,-5.252,1.659,.168,.682,1.451,0x73211c,MAT.fascia);
    sign(b,'照相',at(13.69,-5.252,1.871),.612,.196,-1,false,.32);
  }
}

