// Station-local coordinates. Preserve the survey outside the approaches,
// but blend both tracks into straight tangents before the first platform
// doors. This prevents a rigid carriage clipping the coping on the inside
// of the gentle reverse curve.
export const stationYaw=.52123,stationFloor=17.349;
const fx=Math.sin(stationYaw),fz=Math.cos(stationYaw);
export const platformPoint=(u,t,h=stationFloor)=>[-253.75+u*fz+t*fx,h,1254.52-u*fx+t*fz];
export const stationChain=(x,z)=>(x+253.75)*fx+(z-1254.52)*fz;
export const stationOffset=(x,z)=>(x+253.75)*fz-(z-1254.52)*fx;
export const railAt=side=>side<0?-.813:1.046;
export const coping=side=>railAt(side)+side*.543;
export const stationPier=side=>side<0?-4.867:4.251;
export const stationGrid=i=>-22.9+i*9.08;
export function alignPlatform(x,z,index){
 const t=stationChain(x,z);
 if(Math.abs(t)>62)return [x,z];
 const w=Math.min(1,(62-Math.abs(t))/33);
 const u=stationOffset(x,z),k=w*w*(3-2*w);
 const d=(railAt(index===0?-1:1)-u)*k;
 return [x+fz*d,z-fx*d];
}

export const shaftT=2.054,shaftU=5.639;
export const platforms=[-1,1].map(side=>{
 const u=shaftU*side,t=shaftT,low=side<0?10.291:10.194;
 const pos=(u,t,y)=>{const [x,h,z]=platformPoint(u,t,y);return {x,y:h,z};};
 const lift={id:side<0?'gaiWest':'gaiEast',name:'溉澜溪站 · 观光电梯',glass:true,
    low,high:stationFloor,lowLabel:'江溉大道',highLabel:side<0?'往五里店站台':'往头塘站台',
    ...pos(u,t,low),yaw:stationYaw+side*1.57,rotation:stationYaw,duration:3.79};
 const park=['jianggai',490.47,side*2.17,side];
 const yaw=stationYaw+(side>0?-.385:Math.PI-.385);
 const place={...pos(side*2.739,-side*5.798),yaw,pitch:-.067};
 const trail=[pos(side*(side<0?4:3),t,10.38),pos(side*4.397,t,low),lift];
 if(side>0)trail.splice(1,0,pos(3.711,t,10.287));
 return {side,lift,park,place,trail,exit:[pos(u,t),pos(3.094*side,t),place]};
});
export const inStation=p=>p.x> -282&&p.x< -226&&p.z>1222&&p.z<1285&&
 Math.abs(p.y-stationFloor)<.227&&Math.abs(stationChain(p.x,p.z))<26.33&&Math.abs(stationOffset(p.x,p.z))<6.55;

// The short upper tread on the east side connects the street crossfall
// to the lift. The paving, retaining cut and floor query share its edges.
export const aprons=[
 [-6.39,-4.064,platforms[0].lift.low],
 [3.092,3.934,10.287],
 [3.934,6.39,platforms[1].lift.low]
];
