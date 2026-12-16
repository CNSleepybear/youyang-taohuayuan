// Measured from the centre of the existing flower bed. Positive u is north.
// Each group is rigid even where the avenue is on a bend.
export const gardenS=-535;
export const games={a:-21.471,u:-18.717,dx:2.183,dz:5.099};
export const exercise={a:-21.532,u:18.796};
export const gardenBeds=[
  [-13.448,-25.891,1.859,6.636],[-13.448,-13.881,1.859,4.438],
  [-15.751,-29.847,5.338,1.995],[-23.388,-29.827,6.837,2.11],
  [-13.229,15.084,1.991,7.941],[-15.868,27.448,4.281,2.601],
  [-23.299,27.491,7.924,2.647],[-26.691,18.659,1.451,9.124],
  [-23.868,10.681,4.365,1.453]
];
export const stations=[
  ['twister',exercise.a,exercise.u],
  ['armwheels',exercise.a,exercise.u+4.683],
  ['armwheels',exercise.a,exercise.u-4.587]
];
export const shadySeats=[[-14.677,-13.68,1],[-14.718,-25.917,1],[-14.494,14.511,1],[-25.597,18.553,-1]];
export const tableU=[games.u+2.519,games.u-2.519];

export function gardenFurniture(object,bend){
  const place=(type,a,u,w,d)=>object(type,a,gardenS+u,w,d);
  for(const [a,u,w,d] of gardenBeds)place('gardenBed',a,u,w/2+.31,d/2+.31);
  for(const [a,u] of shadySeats)place('gardenSeat',a,u,.629,1.387);
  for(const [id,a,u] of stations)place('training',a,u,1.11,id==='twister'?1.211:.582);
  for(const u of tableU){
    const x=games.a+bend(gardenS+games.u)-bend(gardenS+u);
    place('table',x,u,.926,.928);
    place('table',x,u,1.276,.484);
    place('table',x,u,.481,1.273);
  }
  for(const k of [-1,1])for(let i=-1;i<=1;i++){
    const u=games.u+i*games.dz;
    const a=games.a+k*games.dx+bend(gardenS+games.u)-bend(gardenS+u);
    place('arbour',a,u,.605,.604);
  }
}

