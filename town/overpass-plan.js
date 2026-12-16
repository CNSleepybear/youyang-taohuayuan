// Keyed by the centre of each crossing. The signposts, landings, pedestrians
// and first-person movement all refer to the same stepped cross section.
// Span and station are inferred from the street views. See SOURCES.md.
export const stairX=7.38,rampBottom=15.62,top=6.84;
const lower=15.19;
const plans=[
  // centre, street, deck half width, stair half width, number of flights
  [-2805.58,0,2.036,.981,3,'民族小学天桥'],
  [-2354,84,1.984,.926,3,'阳光佳苑天桥'],
  [-1746,0,1.732,.88,3,'碧津广场天桥'],
  [-1109,84,1.613,.938,2,'实验小学天桥'],
  [-1009.42,0,1.854,.91,3,'红卫桥天桥']
].map(([s,road,edge,r,count,name],id)=>{
  const rest=count===3?1.237:1.641,run=(lower-edge-(count-1)*rest)/count;
  const stages=[];
  let d=lower;
  for(let i=0;i<count;i++){
    const y0=.9+(top-.9)*i/count,y1=.9+(top-.9)*(i+1)/count;
    stages.push({start:d,end:d-run,y0,y1,n:36/count});
    d-=run;
    if(i+1<count){
      stages.push({start:d,end:d-rest,y0:y1,y1,n:0});
      d-=rest;
    }
  }
  return {s,id,name,road,r,edge,stages,limit:edge-.368};
});
export const flyovers=plans.map(t=>t.s);
const specs=new Map(plans.map(t=>[t.s,t]));
export const deckPlan=f=>specs.get(f);
export const deckRoad=f=>deckPlan(f).road;
export const underFlight=(road,s,pad=0)=>plans.some(t=>t.road===road&&Math.abs(t.s-s)<rampBottom+pad);
export function deckHeight(s,f){
  const d=Math.abs(s-f);
  for(const t of deckPlan(f).stages){
    if(d>=t.start)return t.y0;
    if(d>t.end)return t.y0+(t.y1-t.y0)*(t.start-d)/(t.start-t.end);
  }
  return top;
}

