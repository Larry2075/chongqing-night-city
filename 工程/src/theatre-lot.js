// OSM 585364865 (© OpenStreetMap contributors) bounds the parking
// forecourt. Parking angles, occupied bays and entrance are inferred.
export const lotY=10.826;
export const lotRing=[[49.62,272.31],[84.71,272.31],[84.71,270.57],[82.12,270.57],
 [82.12,269.08],[78.47,269.08],[78.47,265.37],[76.43,265.37],[76.43,263.48],
 [59.91,263.48],[59.91,264.901],[53.88,264.901]];
export const lotRows=[
 [54.31,270.863,20,1,[1,3,4,5,8,9,11,13,14,18]],
 [55.46,266.42,4,-1,[0,1,3]],
 [60.92,264.97,14,-1,[1,2,4,5,6,8,9,13]]
];
export const spacing=1.113;
export const theatreBays=lotRows.flatMap(([a,z,n,dir,items])=>items.map(i=>({
 x:a+i*spacing,z:z+.017*Math.sin(i*7.23),y:lotY+.001,
 yaw:(i%5?dir:-dir)*1.5707963+.021*Math.cos(i*1.952)
})));

// Two corners at the low end coincide with the asphalt slab. At the
// higher end match the actual crossfall of the service road (230585728).
export const west=78.29,east=82.57,south=272.31,north=274.818;
export function theatreDrive(x,z){
 if(x<west||x>east||z<south||z>north)return;
 const run=(z-south)/(north-south),u=(x-west)/(east-west);
 const start=.207,end=.026;
 return lotY+run*start+(end-start)*Math.min(run,u);
}
