// Bottom four rows of the district sheet. The pieces are separate meshes.
// Keep a gutter around their round caps to prevent bleeding at street range.
const row='帅仕相马车炮兵将士象馬車砲卒';
export const boardUV=[8/1536,9/2048,428/1536,490/2048];
export function tokenUV(letter){
  const i=row.indexOf(letter);
  if(i<0)throw Error(letter);
  return [(492+i%7*146)/1536,1-(1558+206*Math.floor(i/7)+128)/2048,128/1536,128/2048];
}
export function drawBoard(c){
  c.save();c.translate(0,1536);
  c.fillStyle='#b89061';c.fillRect(0,0,452,512);
  c.strokeStyle='#4b2517';c.fillStyle='#491f12';c.lineWidth=2;
  c.lineJoin='round';c.textAlign='center';c.textBaseline='middle';
  c.strokeRect(20,17,403,470);
  const point=(x,y)=>[30+x*47.88,27+y*50];
  function line(a,b,x,y){
    c.beginPath();c.moveTo(...point(a,b));c.lineTo(...point(x,y));c.stroke();
  }
  for(let j=0;j<10;j++)line(0,j,8,j);
  for(let i=0;i<9;i++){
    line(i,0,i,i>0&&i<8?4:5);line(i,5,i,9);
  }
  for(let k=0;k<=7;k+=7){
    line(3,k,5,k+2);line(5,k,3,k+2);
  }
  for(const j of [2,3,6,7]){
    for(const i of j===2||j===7?[1,7]:[0,2,4,6,8]){
      for(const k of [-1,1])for(const u of [-1,1]){
        if(i+k<0||i+k>8)continue;
        const [x,y]=point(i,j);
        c.beginPath();c.moveTo(x+k*4,y+u*11);c.lineTo(x+k*4,y+u*4);c.lineTo(x+k*11,y+u*4);c.stroke();
      }
    }
  }
  c.font='bold 37px KaiTi,serif';
  c.fillText('楚 河',113,253);c.fillText('汉 界',308,253);
  for(let i=0;i<row.length;i++){
    const x=556+146*(i%7),y=86+Math.floor(i/7)*206;
    c.fillStyle='#edc68e';c.fillRect(x-70,y-70,140,140);
    c.strokeStyle=c.fillStyle=i<7?'#a11f0b':'#1e211f';
    for(const r of [53,57]){
      c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.stroke();
    }
    c.font='bold 74px KaiTi,SimSun,serif';c.fillText(row[i],x,y+3);
  }
  c.restore();
}
