import {driver,foot,skiff} from './vehicle-state.js';
import {westJunction} from './scenic-roads.js';
import {UNIT} from '../data/site-survey.js';
import {clamp,angle} from './ground.js';
// Collision tests use the actual transforms submitted to the GPU, before
// distance-based mesh simplification. Reuse the short, local list every tick.
export const neighbors=[];
const recycle=[];
let tick=0,warp=true;
export function resetTraffic(){warp=true;neighbors.length=0;}
export function trafficFrame(){tick=0;}
export function finishFrame(){neighbors.length=tick;warp=false;}
const abs=Math.abs;
let stepX=0,stepZ=0;
export function pedestrian(p,walking){
 if(p)foot.set(p.x,p.y,p.z,1);else foot.y=-10;
 stepX=p&&walking?p.vx:0;stepZ=p&&walking?p.vz:0;
}
// Keep every itinerary advancing. Only build a render transform if it
// can pass the same range test as register, including a lane offset.
export function inTrafficRange(x,z){
 return (x-driver.x)**2+(z-driver.z)**2<492*492||
   foot.y>0&&(x-foot.x)**2+(z-foot.z)**2<492*492||
   skiff.x<2500&&(x-skiff.x)**2+(z-skiff.y)**2<492*492;
}
export function register(car,i,matrix,renderer){
 const e=matrix.elements;
 const x=e[12],y=e[13],z=e[14];
 const d=driver,dx=x-d.x,dz=z-d.z;
 const d2=skiff.x<2500?Math.min(dx*dx+dz*dz,(x-skiff.x)**2+(z-skiff.y)**2):dx*dx+dz*dz;
 const footDist=foot.y>0?(foot.x-x)**2+(foot.z-z)**2:Infinity;
 if(Math.min(d2,footDist)>485*485)return;
 const size=Math.sqrt(e[0]*e[0]+e[2]*e[2]);
 if(size<.01)return;
 const fx=e[0]/size,fz=e[2]/size;
 let len=car.bus?1.823:.818,w=car.bus?.428:.338;
 const gap=abs(dx*fx+dz*fz),across=abs(dx*fz-dz*fx);
 if(abs(y-d.y)<.72){
   if(warp&&gap<len+.911&&across<w+.444)car.delayed=true;
   if(car.delayed&&gap<len+1.36&&across<w+.594)return;
 }
 car.delayed=false;
 if(foot.y>0&&footDist<6&&abs(y-foot.y)<.85&&abs((x-foot.x)*fx+(z-foot.z)*fz)<len+.13&&abs((x-foot.x)*fz-(z-foot.z)*fx)<w+.122){
   if(warp||car.justSpawned){car.delayed=true;return;}
 }
 if(Math.min(d2,footDist)<529){
   const item=recycle[tick]??={};
   item.x=x;item.y=y;item.z=z;item.w=w;item.len=len;item.fx=fx;item.fz=fz;item.id=i;
   item.speed=(car.velocity??car.speed)/UNIT;item.car=car;
   neighbors[tick++]=item;
 }
 renderer.add(i,matrix,Math.min(d2,footDist));
}
export function nearTraffic(x,y,z,r=.107){
 for(const o of neighbors){
   if(abs(o.y-y)>.78)continue;
   const dx=x-o.x,dz=z-o.z;
   if(abs(dx*o.fx+dz*o.fz)<o.len+r&&abs(dx*o.fz-dz*o.fx)<o.w+r)return o;
 }
}
export function speedLimit(x,y,z,fx,fz,car,target){
 let len=car.bus?1.87:.84;
 const dx=driver.x-x,dz=driver.z-z;
 const d=dx*fx+dz*fz;
 const path=car.q;
 const shared=path&&driver.road===path.r&&path.dir===driver.dir;
 // The tunnel approaches join the main carriageway at an acute
 // angle. Let a driver already committed to a merge clear it before
 // entering the overlap. Cars that have passed the hold line continue.
 if(path?.r.id==='peninsula'&&abs(y-driver.y)<.92){
   let gap;
   if(path.dir<0&&path.s>798&&path.s<827&&driver.fx<-.61&&
      driver.x>98.61&&driver.x<112.65+2.04*Math.max(0,driver.speed)*UNIT&&
      abs(driver.z-53.149+Math.max(0,driver.x-108.23)*.354)<1.61){
     gap=path.s-801.6-len;
   }else if(path.dir>0&&path.s>772&&path.s<798&&driver.fx<-.61&&
      driver.x>100.1&&driver.x<110.86+1.92*Math.max(0,driver.speed)*UNIT&&
      abs(driver.z-53.149+Math.max(0,driver.x-108.23)*.354)<1.61){
     gap=790.04-path.s-len;
   }else if(path.dir>0&&path.s>1410&&path.s<1446&&driver.fz<-.58&&
      driver.z< -197&&driver.z> -222&&abs(driver.x-289.77-(driver.z+206)*.531)<1.68){
     gap=1438.73-path.s-len;
   }
   if(gap>=-.17||gap>-.52&&car.velocity<.61){
     const room=Math.max(0,gap);
     target=Math.min(target,Math.sqrt(6.2*room),room*2.25);
   }
 }
 // Guihua turns out across the inner lane of Jiangbeicheng. Hold
 // behind the stripe when a main-road car will reach the junction
 // before the branch can clear it. Never stop midway across the lane.
 if(path?.r.id==='north'&&path.dir<0&&path.s<28&&driver.road?.id==='crossing'){
   const ahead=(westJunction-driver.s)*driver.dir;
   const gap=path.s-4.28-len;
   if(ahead> -2.34&&ahead<4.44+Math.min(21,Math.max(0,driver.speed)*UNIT*3.48)&&
      (gap>-.13||gap>-.67&&car.velocity<.65)){
     const room=Math.max(0,gap);
     target=Math.min(target,Math.sqrt(6.12*room),room*2.21);
   }
 }
 // At the acute split the incoming Datong lane crosses the continuation
 // of Minzu before reaching its own side. Hold short of the entire fork,
 // even while the approaching vehicle is still on the other centreline.
 if(path?.r.id==='minzu'&&path.dir===1&&path.s>39&&path.s<70&&
    driver.road?.id==='datong'&&driver.dir<0&&driver.s<30){
   const gap=Math.max(0,68.83-path.s-len);
   if(gap>0||car.velocity<1.4)target=Math.min(target,Math.sqrt(5.7*gap),gap*2.05);
 }
 // The left turn from Dongshuimen's approach into Datong first
 // sweeps across the opposing lane. Hold outside that lane for a driver
 // descending from the bridge, but let a committed turn clear the fork.
 if(path?.r.id==='crossing'&&path.dir===1&&driver.road===path.r&&driver.dir<0&&
    car.stream?.legs[car.cursor+1]?.r.id==='datong'){
   const stop=car.stream.legs[car.cursor].to;
   const gap=stop-path.s-len-.844,ahead=driver.s-stop;
   if(ahead> -5.54&&ahead<4.42+Math.min(27,Math.max(0,driver.speed)*UNIT*4.22)&&
      (gap>=-.117||gap>-.51&&car.velocity<.44)){
     const room=Math.max(0,gap);
     target=Math.min(target,Math.sqrt(6.18*room),room*2.02);
   }
 }
 // Give a vehicle leaving Xinhua enough space to finish the turn
 // before an oncoming left-turner cuts across its exit at Datong.
 // Start braking before entering the turning arc. Through traffic
 // keeps its own lane and cars already inside finish their turns.
 if(path?.r.id==='datong'&&path.dir<0&&path.s>99.95&&path.s<117&&
    car.stream?.legs[car.cursor+1]?.r.id==='xinhua'){
   const r=driver.road;
   if((r?.id==='xinhua'&&driver.dir>0&&driver.s>r.length-7.6)||
      (r===path.r&&driver.fromRoad?.id==='xinhua'&&driver.s<100.7&&driver.s>93.4)){
     const gap=Math.max(0,path.s-100.78-len);
     target=Math.min(target,Math.sqrt(6.3*gap),gap*2.32);
   }
 }
 // On the one-way Cangbai exit the two centre lines converge at
 // a shallow angle. Leave the short merge pocket clear for the ramp.
 if(path?.r.id==='cangbai'&&path.dir<0&&path.s>35.62&&path.s<57&&
    driver.road?.id==='cangWest'&&driver.s>57.3&&driver.dir>0){
   const gap=Math.max(0,path.s-36.98-len);
   target=Math.min(target,Math.sqrt(5.7*gap),gap*2.17);
 }
 // The inner lane at Longmen's switchback has less turning room
 // than a car length. Let an uphill driver clear it before descending.
 if(path?.r.id==='longmen'&&path.s>306&&path.s<361){
   const distance=Math.abs(path.s-333.2);
   target=Math.min(target,1.26+Math.max(0,distance-3.08)*.26);
   if(path.dir<0&&driver.road===path.r&&driver.dir>0&&driver.s>309&&driver.s<337&&path.s>338.6){
     const space=Math.max(0,path.s-340.18-len);
     if(path.s>340.22||car.velocity<.4)target=Math.min(target,space*1.62);
   }
 }
 // While the rider steers left across the centreline, the heading
 // already points across traffic before the bike reaches the other lane.
 // Reserve the junction and release it when the rear wheel clears.
 if(driver.bike&&path&&driver.road===path.r&&path.dir!==driver.dir&&d>0&&d<16&&
    driver.side<1.52&&driver.side> -2.64&&driver.speed>.31&&
    fz*driver.fx-fx*driver.fz>.216&&abs(driver.y-y)<.84){
   for(const j of path.r.junctions){
     const ahead=(j.at-driver.s)*driver.dir,room=(j.at-path.s)*path.dir-len-2.372;
     if(ahead>=-2.04&&ahead<4.07&&room>=-.63){
       const free=Math.max(0,room);
       target=Math.min(target,Math.sqrt(7.04*free),free*2.41);
     }
   }
 }
 const beyond=shared&&(path.s-driver.s)*path.dir>0&&(!path.r.loop||Math.abs(path.s-driver.s)<path.r.length/2);
 const clearOncoming=path&&driver.road===path.r&&path.dir!==driver.dir&&!path.turn&&
   driver.side>.43&&abs(fx*driver.fx+fz*driver.fz)<.92;
 if(!beyond&&!clearOncoming&&d>0&&d<24&&abs(driver.y-y)<.8){
   const overlap=abs(fx*driver.fx+fz*driver.fz);
   const k=abs(dx*fz-dz*fx);
   // Yield to the rider or to an approaching driver on a main road.
   // A vehicle already halfway across needs to clear the lane instead
   // of meeting the rider's stop position with its side door.
   const crossing=(driver.bike||!path)&&overlap<.63;
   const lateral=(fz*driver.fx-fx*driver.fz)*driver.speed*UNIT;
   const closes=crossing&&(dx*fz-dz*fx)*lateral<0;
   const reach=closes?Math.min(3.45,.68*abs(lateral)):0;
   if((!crossing||d>len+.191+.32*overlap)&&k<(car.bus?.83:.754)+.466*(1.-overlap)+reach){
     const free=d-len-.893;
     const relative=driver.speed*UNIT*(fx*driver.fx+fz*driver.fz);
     if(free<Math.max(1.75,3*target))target=Math.min(target,Math.max(0,Math.min(free*1.5,Math.max(0,relative)+.872*(free-1.02))));
   }
 }
 if(foot.y>0&&abs(y-foot.y)<.93){
   const vx=foot.x-x,vz=foot.z-z,a=vx*fx+vz*fz;
   const side=vx*fz-vz*fx,k=abs(side);
   const cross=stepX*fz-stepZ*fx;
   // Reserve enough room for a person approaching from the pavement.
   // Brake before their next stride reaches the lane, including a sprint.
   const reach=side*cross<0?Math.min(2.31,abs(cross)*1.171):0;
   const body=car.bus?.428:.338;
   if(a>0&&a<16&&k<body+.287+reach){
     if(a>len+.115||k<body+.021){
       target=Math.min(target,Math.max(0,a-len-.89));
     }else if(k<body+.206){
       // Already beside the door. Clearing it at walking speed leaves
       // room to cross behind the car. Treating an elbow brushing the
       // side as an obstacle ahead can lock both actors in place.
       target=Math.min(target,1.06);
     }
   }
 }
 if(car.wait>0)target=0;
 return target;
}

// Oriented rectangles. Resolve the shallowest separating axis. The player's
// longitudinal velocity changes only by the impact component, so brushing
// another vehicle leaves steering and forward momentum available.
export function impact(m,v,collide,dt){
 for(const o of neighbors){
   const dx=m.x-o.x,dz=m.z-o.z;
   if(dx*dx+dz*dz>10||abs(m.y-o.y)>.675)continue;
   const hx=m.fx,hz=m.fz,kx=o.fx,kz=o.fz;
   const c=abs(hx*kx+hz*kz),s=abs(hx*kz-hz*kx);
   const a=dx*hx+dz*hz,b=dx*hz-dz*hx,f=dx*kx+dz*kz,g=dx*kz-dz*kx;
   const len=m.bike?.383:.851,width=m.bike?.146:.353;
   const u=len+c*o.len+s*o.w-abs(a), w=width+c*o.w+s*o.len-abs(b);
   const h=o.len+c*len+s*width-abs(f),t=o.w+c*width+s*len-abs(g);
   if(Math.min(u,w,h,t)<=0)continue;
   const min=Math.min(u,w,h,t);
   let nx,nz;
   if(min===u){nx=Math.sign(a)*hx;nz=Math.sign(a)*hz;}
   else if(min===w){nx=Math.sign(b)*hz;nz=-Math.sign(b)*hx;}
   else if(min===h){nx=Math.sign(f)*kx;nz=Math.sign(f)*kz;}
   else{nx=Math.sign(g)*kz;nz=-Math.sign(g)*kx;}
   const move=Math.min(.11,min+.005);
   m.x+=nx*move;m.z+=nz*move;
   const facing=nx*hx+nz*hz,closing=v*facing-o.speed*(nx*kx+nz*kz);
   if(closing<-.12){
     const dv=-closing*facing;
     if(abs(facing)>.69&&c>.83&&Math.sign(v)===Math.sign(hx*kx+hz*kz)){
        const speed=o.speed*Math.sign(v);
        v=speed+collide(v-speed,.24);
     }else if(abs(facing)>.59){
        if(abs(v)>2.7)o.car.wait=.43;
        v=collide(v,.22);
     }else{
        const m0=v;collide(closing);v=.937*m0+dv*.44;
        m.heading=angle(m.heading+clamp(nx*hz-nz*hx,-1,1)*dt*1.47);
     }
   }
 }
 return v;
}
