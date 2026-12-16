// World-space rest pose in the square. A frame is a row in a tiny vertex
// animation texture. Furling around the mast would require contact, so the
// solver and the flags share one prevailing wind, across the line of poles.
export const cols=24,rows=16,count=(rows+1)*(cols+1),frames=128;
export const width=2.136,height=width*rows/cols;
export const warp=[-.754065,0,-.656799];
export const weft=[.656799,0,-.754065];
export function flagRest(s,t){
  return [width*s*warp[0],-height*t,width*s*warp[2]];
}
export function decodeWind(bytes){
  if(bytes.byteLength!==frames*count*3*2)throw Error('旗面缓存不完整');
  const src=new Int16Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/2);
  const displ=new Float32Array(frames*count*8);
  for(let j=0;j<frames*count;j++)for(let i=0;i<3;i++)displ[j*4+i]=src[j*3+i]/10000;
  // Store smooth normals next to the poses without another texture unit.
  // The warp and weft rest lengths are equal. Take one-sided differences
  // on the hems and centred differences over the interior weave.
  const r=width/cols;
  for(let j=0;j<frames*count;j++){
    const x=j%(cols+1),y=Math.floor(j%count/(cols+1));
    const w=4*(j-Number(x>0)),e=4*(j+Number(x<cols));
    const s=4*(j+(y<rows?cols+1:0)),n=4*(j-(y>0?cols+1:0));
    const a=displ[e]-displ[w]+r*(e-w)*.25*warp[0],b=displ[e+1]-displ[w+1],c=displ[e+2]-displ[w+2]+r*(e-w)*.25*warp[2];
    const d=displ[s]-displ[n],f=displ[s+1]-displ[n+1]-r*(s-n)*.25/(cols+1),g=displ[s+2]-displ[n+2];
    const nx=b*g-c*f,ny=c*d-a*g,nz=a*f-b*d;
    const k=1/Math.max(.000001,Math.hypot(nx,ny,nz)),at=(frames*count+j)*4;
    displ[at]=nx*k;displ[at+1]=ny*k;displ[at+2]=nz*k;
  }
  return displ;
}
