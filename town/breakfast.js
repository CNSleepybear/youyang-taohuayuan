// An imagined family breakfast shop in one of the riverside houses. A real
// opening runs from the shop lane all the way to the river, with the kitchen
// on the left when looking in. Furniture and the cooker stay on the same slab.
import {rng} from '../dayou/mesh.js';
import {griddle,breakfastTables} from './plan.js';
import {MAT,line,leaves,cable} from './mesh.js';
import {pack} from './packaging.js';
import {sign,tile} from './signs.js';
import {insert} from './kit.js';

const {s,front,back,level}=griddle;
const timber=0x623922,dark=0x3b352d,edge=0x454743,silver=0xc1bdb3;
function tables(b){
  const h=level;
  for(const [i,x] of breakfastTables.entries()){
    const z=s-2.32;
    for(const k of [-1,1]){
      b.use(MAT.timber).box(x,h+.666,z+.321*k,1.245,.122,.054,timber);
      b.box(x+k*.57,h+.666,z,.065,.119,.793,timber);
      for(const j of [-1,1]){
        b.box(x+k*.559,h+.374,z+.326*j,.077,.748,.077,0x744222);
        b.box(x+k*.517,h+.194,z+.797*j,.067,.394,.153,0x744222);
      }
      b.box(x,h+.407,z+.797*k,1.292,.061,.283,0x976042);
      b.box(x,h+.21,z+.797*k,1.126,.061,.048,0x613811);
    }
    for(let k=-1;k<=1;k++)b.box(x,h+.737,z+k*.286,1.31,.067,.284,0x885634+k*0x050301);
    // Blender X runs along the length of the table, with two opposing bowls.
    insert(b,'bowls',[x,h+.771,z],-1,1,false,i===1?1:.93,-Math.PI*.5);
  }
}
function rear(b,far){
  const black=0x383935;
  b.use(MAT.wall).box(back-.078,1.469,s,.228,1.124,9.368,0xdfd4bf);
  b.box(back-.078,3.879,s,.228,.639,9.372,0xe4dcc8);
  b.use(MAT.timber).box(back-.115,2.037,s,.414,.088,9.321,timber);
  for(let i=-1;i<=1;i++){
    const z=s+i*3.026;
    for(const k of [-1,1]){
      b.use(MAT.wall).box(back-.078,2.792,z+k*1.452,.277,1.631,.131,0xede3d4);
      b.use(MAT.metal).box(back-.083,2.84,z+k*1.346,.095,1.509,.064,edge);
      b.box(back-.083,k<0?3.268:3.534,z,.102,.059,2.71,edge);
      b.box(back-.071,2.836,z+k*.463,.073,1.518,.048,edge);
      if(far)continue;
      b.box(back+.16,k<0?2.263:2.611,z,.064,.043,2.761,black);
      b.box(back+.16,2.341,z+k*1.34,.052,.579,.044,black);
      b.box(back-.097,3.399,z+k*.911,.072,.251,.028,edge);
    }
    if(far)continue;
    for(let j=-6;j<=6;j++)b.box(back+.16,2.344,z+j*.196,.019,.486,.019,black);
    if(i!==0){
      const x=back-.207,u=z+i*1.031;
      b.use(MAT.grain).turn(x,u,[[2.083,.085],[2.258,.113],[2.271,.126],[2.277,.001]],0x944526,9);
      leaves(b,rng(349+i),[x,2.301,u],.459,12,7,[.836,1.127,.582]);
    }
  }
}

function cookline(b){
  const x=front+.642;
  insert(b,'griddle',[x,level,s+2.531],1);
  // Hood with inclined stainless skirts over the outer half of the cooker.
  b.use(MAT.metal).box(x,3.188,s+2.565,1.057,.142,3.323,0x938e82);
  b.box(x,3.266,s+2.565,1.088,.03,3.358,silver);
  for(const k of [-1,1]){
    b.quad([x-.51,3.277,s+2.565+k*1.648],[x+.51,3.277,s+2.565+k*1.648],
      [x+.193,3.78,s+2.565+k*1.129],[x-.212,3.78,s+2.565+k*1.129],silver);
    b.quad([x+k*.51,3.277,s+.917],[x+k*.51,3.277,s+4.213],
      [x+k*.201,3.78,s+3.694],[x+k*.201,3.78,s+1.436],0xb3afa3);
    b.post(x,s+2.57+k*.821,3.779,.418,.155,edge,.162,12);
    b.use(MAT.lit,1.49).box(x,3.104,s+2.566+k*.814,.046,.033,1.018,0xffe3ae);
    b.use(MAT.metal);
  }
  for(let j=-7;j<=7;j++)b.box(x+.17,3.114,s+2.568+j*.207,.512,.019,.116,edge);
  b.box(back-.859,1.387,s+2.397,.681,.798,3.59,0x684632);
  b.box(back-.859,1.828,s+2.397,.741,.095,3.64,silver);
  for(let j=0;j<2;j++)sign(b,j?'汤粉':'炒粉',[x-.535,1.356,s+1.733+j*1.588],1.42,.369,1,false,.259);
  for(const k of [-1,1])for(let j=0;j<5;j++)pack(b,tile,back-1.101,1.876,s+2.362+k*(.154+j*.201),j);
  for(let j=0;j<6;j++){
    const z=s+1.231+j*.472,h=2.05+(j%3)*.064;
    b.use(MAT.shine,.027).turn(back-.874,z,[[1.875,.124],[1.901,.16],[h,.16],[h+.079,.115],[h+.087,.136],[h+.101,0]],j%2?0x75341c:0x34231f,13);
    b.use(MAT.shine,.08).turn(back-.874,z,[[h+.094,.115],[h+.137,.099],[h+.15,.032],[h+.192,.027],[h+.192,.001]],0x953920,12);
  }
}

function fixtures(b){
  for(const u of [-2.375,1.878]){
    const z=s+u;
    for(const x of [26.691,29.024]){
      b.use(MAT.metal).post(x,z,3.378,.744,.016,edge);
      b.use(MAT.grain).turn(x,z,[[3.387,.287],[3.583,.114],[3.588,.079],[3.647,.054],[3.647,0]],0x654c31,18);
      b.use(MAT.lit,2.084).turn(x,z,[[3.287,.01],[3.311,.062],[3.372,.088],[3.394,.04],[3.394,.001]],0xffd589,12);
      b.turn(x,z,[[3.372,.014],[3.398,.271]],0xffe8bb,18);
    }
  }
  for(const k of [-1,1]){
    const z=s+k*4.502;
    b.use(MAT.tile).page(27.75,level,z,5.135,1.494,0xd7d7cc,k,2.5,.738);
    b.use(MAT.metal).box(27.77,2.472,z,5.124,.046,.045,0x839184);
    b.use(MAT.timber).box(27.79,3.926,z-.014*k,5.231,.134,.17,timber);
    const tape=x=>[x,3.917,z-.117*k];
    cable(b,tape(front+.12),tape(back-.1),.316,.012,dark);
  }
  // Open shelves, wood chopping board, stacks of cups.
  for(const y of [1.53,2.271,2.795]){
    b.use(MAT.timber).box(28.074,y,s+4.293,2.561,.053,.41,0x9e682f);
    for(let j=-6;j<=6;j++){
      const x=28.082+j*.187,h=y+.031;
      if(j%4===0)continue;
      b.use(MAT.shine,.054).turn(x,s+4.292,[[h,.058],[h+.121,.069],[h+.126,.074],[h+.13,.059],[h+.025,.045]],
        j%3===1?0xa98d64:0xeae4d6,10);
    }
  }
  for(const x of [27.012,29.101])b.use(MAT.metal).post(x,s+4.357,.979,2.111,.033,edge,.033,5);
  const z=s-4.443;
  b.use(MAT.timber).box(27.75,3.013,z,2.678,.839,.082,dark);
  for(const k of [-1,1])sign(b,k===1?'炒粉':'汤粉',[27.75,2.862+k*.185,z+.046],2.516,.333,-1,true,.314);
}

export function breakfast(b,far){
  const x=(front+back)*.5,depth=back-front;
  b.use(MAT.kitchenTile).box(x,level-.052,s,depth+.161,.104,9.281,0xbcb29d);
  b.use(MAT.wall).box(x,4.199,s,depth+.064,.281,9.364,0xd3c7af);
  rear(b,far);
  // Single, broad painted header with two folding doors tucked to the sides.
  b.use(MAT.timber).box(front,3.742,s,.476,.961,9.29,timber);
  b.box(front-.114,3.211,s,.582,.11,9.253,0x4b2c17);
  sign(b,'酉阳烙粉',[front-.255,3.342,s],4.718,.825,1,false,.513);
  for(const k of [-1,1]){
    b.use(MAT.grain).box(front,2.461,s+k*4.509,.501,3.075,.263,0x746962);
    b.use(MAT.timber).box(front-.248,3.772,s+3.476*k,.054,.79,2.071,0x4d311e);
    for(const dz of [.237,.547])b.box(front-.28,3.371+dz,s+3.472*k,.035,.023,1.573,0xb98955);
    if(far)continue;
    for(let j=0;j<4;j++){
      const z=s+k*(4.292-j*.087);
      b.use(MAT.timber).box(front+.148,2.056,z,.636,2.197,.072,0x6b3921);
      b.box(front-.192,2.063,z,.069,2.189,.086,0x462413);
      b.use(MAT.metal).box(front-.227,1.94,z,.061,.373,.067,0xad8652);
    }
  }
  if(far)return;
  b.use(MAT.timber).box(front,2.092,s-1.074,.219,2.271,.222,dark);
  // A striped valance protects the hotplate. Its soffit is open to the lane.
  for(let j=0;j<18;j++){
    const z=s+(j-8.5)*.509;
    const col=j%2?0x8e2e1a:0xc6ac79;
    b.use().quad([front-.186,3.272,z-.255],[front-1.117,3.061,z-.255],
      [front-1.117,3.061,z+.255],[front-.186,3.272,z+.255],col);
    b.box(front-1.117,2.981,z,.024,.171,.509,col);
  }
  for(let j=-1;j<=1;j++)line(b.use(MAT.metal),[front-.18,2.827,s+j*4.486],[front-1.094,3.043,s+j*4.486],.016,edge,5);
  tables(b);cookline(b);fixtures(b);
}

