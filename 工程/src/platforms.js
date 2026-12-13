import {ropeAxis,ropePoint,ropeYaw} from './rope-route.js';
import {routes} from './scenic-roads.js';
import {kerb} from './sidewalks.js';

export const cableYaw=Math.atan2(ropeAxis.dx,ropeAxis.dz);
export const cableStops=['新华路','上新街'].map((name,i)=>{
 const dir=i?-1:1,station=i?465:250,road=i?routes.longmen:routes.xinhua;
 const board=(u,side=3.289)=>ropePoint(i+dir*u/ropeAxis.length,0,side);
 const face=i?5.4:7.92;
 const back=-face-(i?1.18:1.47),front=back+face*2;
 const s=road.sample(station,dir*(road.widthAt(station)*.5+.46));
 s.y+=kerb(road,station)+.005;
 const q=board(-.36);
 const place={x:q.x,y:q.y+.014,z:q.z,yaw:cableYaw+(i?Math.PI:0),pitch:-.062};
 return {i,name,dir,road,station,board,back,front,s,place};
});
export function stationPaths({district,box,beam,mat,panel}){
 const metal=mat('#63696a',{metalness:.4}),paving=mat('#b1aea2'),slate=mat('#665856');
 const red=mat('#923927'),lamp=mat('#f6e3b6',{emissive:'#ffcd6b',emissiveIntensity:1.2});
 const yellow=mat('#e9b239');
 for(const {i,dir,name,board,s,back,front} of cableStops){
   const q=board(back-.12),y=q.y+.012;
   const dx=q.x-s.x,dz=q.z-s.z,l=Math.hypot(dx,dz),dy=y-s.y;
   const fx=dx/l,fz=dz/l,yaw=Math.atan2(dx,dz);
   const at=(d,o=0,h=0)=>[s.x+fx*d+fz*o,s.y+d/l*dy+h,s.z+fz*d-fx*o];
   const flat=(u,h=0,v=3.289)=>{const p=board(u,v);return [p.x,y+h,p.z]};
   const entry=[at(0),at(l),flat(back+.51),flat(front-.53)];
   district.path(entry,1.33,true);
   const n=Math.ceil(l/(i?.24:1.16));
   const run=l/n;
   for(let j=0;j<n;j++){
     const d=run*(j+.5);
     box(1.483,.137,run+.015,paving,...at(d,0,-.071),yaw);
     box(1.446,.016,.031,j%(i?9:5)===0?yellow:slate,...at(d-run*.456,0,.008),yaw);
   }
   const tilt=-Math.atan2(dy,l),span=Math.hypot(l,dy);
   box(1.48,.183,span+.096,metal,...at(l*.5,0,-.195),yaw).rotateX(tilt);
   box(1.33,.096,1.37,paving,...at(l-.01,0,-.056),yaw);
   for(const side of [-1,1]){
     const x=.714*side;
     for(let j=0;j<3;j++)beam(at(0,x,.17+j*.121),at(l,x,.17+j*.121),.032,j===2?lamp:metal);
     const steps=Math.ceil(l/1.18);
     for(let k=0;k<=steps;k++){
       const d=l*k/steps;
       beam(at(d,x,-.061),at(d,x,.417),.042,metal);
       if(k>0&&k%4===0)box(.136,2.63,.135,slate,...at(d,x,-1.48),yaw);
     }
     // Keep the separate stair flight walkable without a ledge down to the hillside.
     const pts=[at(1,x-.018),at(l-.42,x-.018),at(l-.42,x+.018),at(1,x+.018)];
     district.polygon([pts.map(v=>[v[0],v[2]])],s.y-.08,y+.49);
   }
   // Raised tactile strips and lit handrails to the boarding area.
   const mid=(front+back)*.5;
   box(front-back-.32,.017,.159,yellow,...flat(mid,0,2.833),ropeYaw);
   for(let u=back+.41;u<front-.22;u+=.31)box(.074,.019,.147,paving,...flat(u,.002,2.838),ropeYaw);
   for(const v of [2.421,4.02]){
      const ring=[flat(back+.51,0,v-.05),flat(front-.39,0,v-.05),flat(front-.39,0,v+.05),flat(back+.51,0,v+.05)];
      district.polygon([ring.map(p=>[p[0],p[2]])],y-.068,y+2.44);
   }
   const amt=i?-.62:-.77;
   box(.058,.539,1.411,red,...flat(amt,1.471),ropeYaw);
   for(const k of [-1,1])box(.024,.97,.027,metal,...flat(amt,2.198,3.29+k*.55),ropeYaw);
   panel('索道乘车处',...flat(amt-.04,1.475),1.348,.477,{angle:cableYaw+(i?0:Math.PI),bg:'#8d251c',fg:'#fff5dd',subtitle:'往 '+(i?'新华路':'上新街')});
   for(const b of [-1,1])box(.079,1.183,.079,red,...at(.63,.669*b,.593),yaw);
   box(1.623,.408,.074,red,...at(.63,1e-4,1.257),yaw);
   panel('长江索道',...at(.581,0,1.255),1.565,.399,{angle:yaw+Math.PI,bg:'#922a21',fg:'#fff2da',subtitle:name+'站'});
   const tile=mat('#e8e1d1'),ink=mat('#26353c'),seat=mat('#85664b'),teal=mat('#306565');
   const piece=(u,v,h,w,d,b,c)=>box(w,b,d,c,...flat(u,h,v),ropeYaw);
   const wall=i?4.057:4.909;
   // Horizontal station bands, illuminated name board, floor joints, and
   // a continuous barrier at the end overlooking the water.
   const length=front-back;
   piece(mid,wall-.006,.337,length-.24,.057,.643,tile);
   piece(mid,wall-.043,.071,length-.238,.044,.127,ink);
   piece(mid,wall-.038,.629,length-.233,.041,.043,metal);
   piece(mid,wall-.026,1.084,length-.12,.023,.051,lamp);
   for(let j=0;j<length-.29;j+=.52){
     const u=back+j+.23;
     piece(u,wall-.039,.343,.012,.008,.548,metal);
     piece(u,(wall+2.56)*.5,.001,.009,wall-2.55,.005,metal);
   }
   for(let v=2.69;v<wall;v+=.51)piece(mid,v,.001,length-.06,.009,.005,metal);
   const cap=front-.281;
   for(let j=0;j<3;j++)beam(flat(cap,.119+j*.148,2.413),flat(cap,.119+j*.148,wall),.036,metal);
   for(let v=2.46;v<wall;v+=.392)piece(cap,v,.223,.051,.042,.439,metal);
   piece(cap,3.31,.685,.067,1.512,.433,red);
   piece(cap-.035,3.31,.899,.025,1.47,.016,lamp);
   const facing=cableYaw+(i?0:Math.PI),faceWall=ropeYaw+Math.PI;
   panel(name+'站',...flat(cap-.046,.689,3.31),1.452,.39,{angle:facing,bg:'#8d251c',fg:'#ffefd2',subtitle:'长  江  索  道'});
   for(const col of [front-1.68,back+1.83]){
      piece(col,wall-.077,.822,2.074,.145,.433,ink);
      panel('长江索道',...flat(col,.828,wall-.159),1.991,.361,
        {angle:faceWall,bg:'#233f48',fg:'#fff8da',subtitle:i?'上新街站  ·  SHANGXINJIE':'新华路站  ·  XINHUALU'});
      piece(col,wall-.147,1.064,2.137,.057,.027,lamp);
      // Slatted waiting bench set back from the boarding strip.
      for(let v=0;v<4;v++)piece(col,wall-.133-.054*v,.173,1.69,.049,.035,seat);
      for(let v=0;v<3;v++)piece(col,wall-.115,.221+.057*v,1.69,.028,.047,seat);
      for(const k of [-1,1])piece(col+.641*k,wall-.204,.093,.061,.157,.166,ink);
   }
   for(const b of [-1,1])piece(back+.21,3.29+.61*b,2.246,.04,.04,.807,metal);
   piece(back+.21,3.29,1.728,.103,1.564,.285,teal);
   panel('出  口',...flat(back+.27,1.728,3.29),1.452,.254,
      {angle:facing+Math.PI,bg:'#145c45',fg:'#ffefd2',subtitle:i?'龙门路  EXIT':'新华路  EXIT'});
   for(let u=back+1.15;u<front-.96;u+=2.54){
     piece(u,3.245,2.443,.084,1.3,.101,lamp);
     for(const t of [-1,1])piece(u,3.245+t*.529,2.563,.024,.024,.245,metal);
   }
   for(const j of [-1,1]){
     piece(.45*j,2.624,.298,.122,.094,.587,red);
     piece(.45*j,2.624,.602,.14,.114,.064,ink);
     piece(.45*j,2.624,.639,.058,.069,.008,lamp);
   }
 }
}
