import {roadLamps,vehicleLights} from './road-lamps.js';
import {carriageSkin} from './railcar.js';
import {strips} from './pavement.js';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {transportNetwork as network} from '../data/transport-network.js';
import {buildAvenues} from './scenic-decks.js';
import {driver,trafficAhead} from './vehicle-state.js';
import {coastGrade,roadAt,routes,northStation,downtownWays} from './scenic-roads.js';
import {terrainHeight,inside,geo} from './geography.js';
import {coreHeight,levels,UNIT} from '../data/site-survey.js';
import {line6Shot} from './river-flight.js';
import {archDeck} from './river-route.js';

const clamp=THREE.MathUtils.clamp;
export const railLevel=(key,x)=>key==='chaotianmen'?archDeck(x)-4.9:key==='qiansimen'?coreHeight(27.25)-2.45:23-2.45;
const roadBridge=road=>road.name.includes('朝天门大桥')?'chaotianmen':road.name.includes('千厮门大桥')?'qiansimen':road.name.includes('东水门大桥')?'dongshuimen':null;
// Road construction uses the original vertices. During playback only a flat
// distance table and the interpolated transform of a vehicle are needed.
export function pathSampler(points) {
  const lengths=new Float64Array(points.length);
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    lengths[i]=lengths[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
  }
  let flat;
  return {points,length:lengths.at(-1),
    compact(){
      if(flat)return;
      flat=new Float64Array(points.length*3);
      for(let i=0;i<points.length;i++)flat.set(points[i],i*3);
      points=this.points=null;
    },
    sample(distance,out={p:[0,0,0]}){
      let i=1,hi=lengths.length-1;
      while(i<hi){const mid=(i+hi)>>1;if(lengths[mid]<=distance)i=mid+1;else hi=mid;}
      const t=clamp((distance-lengths[i-1])/(lengths[i]-lengths[i-1]||1),0,1);
      let dx,dy,dz;
      if(flat){
        const k=i*3;
        dx=flat[k]-flat[k-3];dy=flat[k+1]-flat[k-2];dz=flat[k+2]-flat[k-1];
        out.p[0]=flat[k-3]+dx*t;out.p[1]=flat[k-2]+dy*t;out.p[2]=flat[k-1]+dz*t;
      }else{
        const a=points[i-1],b=points[i];
        dx=b[0]-a[0];dy=b[1]-a[1];dz=b[2]-a[2];
        out.p[0]=a[0]+dx*t;out.p[1]=a[1]+dy*t;out.p[2]=a[2]+dz*t;
      }
      out.yaw=Math.atan2(-dz,dx);
      out.pitch=Math.atan2(dy,Math.hypot(dx,dz));
      return out;
    }
  };
}

function roadPoints(road) {
  const key=roadBridge(road),lower=road.name.includes('下层');
  const ends=road.points.filter((_,i)=>i===0||i===road.points.length-1);
  const bridgeY=road.bridge?Math.max(14,...ends.map(([x,z])=>terrainHeight(x,z)+.8)):0;
  // These OSM bridge ways are the cantilevered lanes along the quay.
  // Their western end meets Jiabin Road, not the upper cross-river deck.
  const promenade=road.name==='嘉陵江滨江路';
  const border=road.name==='南滨路'||road.name==='北滨二路'||road.name==='朝千路'||road.name==='长江滨江路';
  const h=(x,z)=>{
    if(promenade)return coastGrade(x,z);
    if(border){
      const near=roadAt(x,z);
      if(near&&near.distance<6&&!['crossing','arch'].includes(near.r.id))return near.height;
    }
    if(!key&&!road.bridge){
      const p=roadAt(x,z);
      if(p&&p.bore>1&&p.distance<p.r.width*.5+5){
        const grade=terrainHeight(x,z)+.055;
        return Math.max(grade,p.height+3.28-Math.max(0,p.distance-p.r.width*.5-1.85)*.24);
      }
    }
    return key==='chaotianmen'?archDeck(x)-(lower?4.9:0)+.035:key==='qiansimen'?coreHeight(27.25)+.035:key==='dongshuimen'?23.035:
    road.bridge?bridgeY:terrainHeight(x,z)+.055;
  };
  const out=[];
  for(let i=1;i<road.points.length;i++) {
    const a=road.points[i-1],b=road.points[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2.3));
    for(let j=i===1?0:1;j<=n;j++){const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n;out.push([x,h(x,z),z]);}
  }
  return out;
}
export const transportRoutes=network.roads.map(road=>({...road,lanes:road.name.includes('朝天门大桥下层')?1:road.lanes,key:roadBridge(road),path:pathSampler(roadPoints(road))}));
export const trainRoutes=network.rails.map((rail,index)=>{
  const all=[],visible=[];let length=0;
  for(const segment of rail.segments){
    const p=segment.points.map(([x,z])=>[x,railLevel(rail.bridgeId,x)+.04,z]);
    const part=pathSampler(p);
    if(!segment.tunnel)visible.push([length,length+part.length]);
    length+=part.length;all.push(...(all.length?p.slice(1):p));
  }
  return {...rail,path:pathSampler(all),visible,index};
});
export const transportStats={roadSegments:network.roads.length,tracks:trainRoutes.length,cars:0,trainCars:36};

function replacedByAvenue(road){
  if(downtownWays.includes(road.sourcewayId)&&road.sourcewayId!==176968727)return true;
  return /黄花园大桥|江北城[西南]大街/.test(road.name)||
    [1156192196,230585712,1378864652,230585729,819801619,1375313540,1375313541].includes(road.sourcewayId);
}
export function buildTransport({scene,put,box,mat,beam,panel,TICK,NOINK,district}) {
  const steel=mat('#55616d'),concrete=mat('#3f4651');
  buildAvenues({put,box,beam,mat,panel,district});
  const roadBed=strips(),markings=strips(true),street=roadLamps();
  const lamp=mat('#fff4d8',{emissive:'#ffd692',emissiveIntensity:3.7});
  const edgeLight=mat('#b28052',{emissive:'#efab60',emissiveIntensity:.49});
  for(const road of transportRoutes){
    if(road.path.length<.2||road.detail||replacedByAvenue(road))continue;
    const width=(road.name.includes('朝天门大桥下层')?2:road.lanes)*3.5*UNIT;
    const p=road.path.points;
    const spacing=road.kind==='residential'?15.2:11.25;
    const onAvenue=/南滨路|北滨二路|嘉陵江滨江路|长江滨江路|朝千路/.test(road.name);
    if(!onAvenue)street.add(road,width,spacing);
    let distance=0;
    for(let i=1;i<p.length;i++){
      const a=p[i-1],b=p[i],x=(a[0]+b[0])/2,z=(a[2]+b[2])/2;
      const start=distance;distance+=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
      if(road.sourcewayId===176968727&&z>-291)continue;
      if(onAvenue){
        const at=roadAt(x,z,a[1]);
        if(at&&at.distance<at.r.width*.5+1.36)continue;
      }
      if(road.key&&!road.name.includes('下层')&&roadAt(x,z,a[1])?.distance<4.72)continue;
      if(!road.key&&road.name!=='嘉陵江滨江路'&&x>-170&&x<145&&z>-177&&z< -17.5)continue;
      roadBed.add(a,b,width+.18,0,0,start/spacing,distance/spacing);
      if(i%3===0&&road.kind!=='residential')for(let lane=1;lane<road.lanes;lane++)markings.add(a,b,.027,lane*1.225-width/2,.009);
      if(road.bridge&&road.name==='嘉陵江滨江路'){
        const length=Math.hypot(b[0]-a[0],b[2]-a[2]),dir=(b[0]-a[0])>=0?1:-1;
        const nx=dir*(a[2]-b[2])/length,nz=dir*(b[0]-a[0])/length;
        const rim=(point,h,off=width*.5+.08)=>[point[0]+nx*off,point[1]+h,point[2]+nz*off];
        box(length+.05,.38,width+.18,concrete,x,(a[1]+b[1])*.5-.195,z,Math.atan2(a[2]-b[2],b[0]-a[0]));
        beam(rim(a,.134),rim(b,.134),.23,concrete,.13);
        beam(rim(a,.32),rim(b,.32),.052,steel);
        beam(rim(a,-.14,width*.5+.14),rim(b,-.14,width*.5+.14),.048,edgeLight);
        if(i%6===1){
          beam(rim(a,.08),rim(a,2.76),.05,steel);
          beam(rim(a,2.76),rim(a,2.88,.56),.069,steel);
          box(.28,.058,.13,lamp,...rim(a,2.84,.59));
        }
      }
      if(road.bridge&&i%10===0&&!road.key){
        const ground=Object.values(geo.lands).some(r=>inside(r,x,z))?terrainHeight(x,z):0;
        if(a[1]-ground>1)box(.55,a[1]-ground,.55,concrete,x,(a[1]+ground)/2,z);
      }
    }
  }
  roadBed.flush(put);markings.flush(put);street.finish(scene);
  // Stream track centres into their final matrix array. There is no need
  // to retain a second, object-per-sleeper copy of the whole railway.
  let count=0;
  for(const rail of trainRoutes)for(const [start,end] of rail.visible)
    for(let d=start;d<end;d+=.24)count++;
  const sleeperMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(.065,.055,.86),concrete,count);
  const matrix=new THREE.Matrix4(),quat=new THREE.Quaternion(),pos=new THREE.Vector3(),scale=new THREE.Vector3(1,1,1),euler=new THREE.Euler();
  const sleeper={p:[0,0,0]};
  let ordinal=0;
  for(const rail of trainRoutes){
    for(const [start,end] of rail.visible){
      // Use source centreline, with one pair of standard-gauge rails per track.
      const sample=[];for(let d=start;d<end;d+=6)sample.push(rail.path.sample(d).p);sample.push(rail.path.sample(end).p);
      for(let i=1;i<sample.length;i++){
        const a=sample[i-1],b=sample[i],L=Math.hypot(b[0]-a[0],b[2]-a[2]),nx=-(b[2]-a[2])/L,nz=(b[0]-a[0])/L;
        const deck=box(L+.015,.16,1.35,concrete,(a[0]+b[0])/2,(a[1]+b[1])/2-.14,(a[2]+b[2])/2,Math.atan2(a[2]-b[2],b[0]-a[0]));
        deck.rotateZ(Math.atan2(b[1]-a[1],L));
        for(const s of [-1,1])beam([a[0]+nx*s*.251,a[1],a[2]+nz*s*.251],[b[0]+nx*s*.251,b[1],b[2]+nz*s*.251],.025,steel);
        beam([a[0],a[1]+1.73,a[2]],[b[0],b[1]+1.73,b[2]],.012,steel);
      }
      for(let d=start;d<end;d+=.24){
        const {p,yaw}=rail.path.sample(d,sleeper);
        pos.set(p[0],p[1]-.045,p[2]);
        quat.setFromEuler(euler.set(0,yaw,0));
        sleeperMesh.setMatrixAt(ordinal++,matrix.compose(pos,quat,scale));
      }
      for(let d=start+5;d<end-2;d+=12){const {p:[x,y,z],yaw}=rail.path.sample(d),nx=Math.sin(yaw),nz=Math.cos(yaw);
        box(.045,1.79,.045,steel,x+nx*.76,y+.88,z+nz*.76);
        beam([x+nx*.76,y+1.77,z+nz*.76],[x,y+1.77,z],.035,steel);
      }
      // A dark portal makes the tunnel transition legible instead of an exposed train reset.
      for(const d of [start,end]){
        const {p:[x,y,z],yaw}=rail.path.sample(d);
        const group=new THREE.Group();group.position.set(x,y,z);group.rotation.y=yaw;scene.add(group);
        const portal=mat('#181e29');
        for(const side of [-1,1]){const m=new THREE.Mesh(new THREE.BoxGeometry(1.4,1.9,.22),concrete);m.position.set(0,.85,side*.70);group.add(m);}
        const roof=new THREE.Mesh(new THREE.BoxGeometry(1.4,.22,1.62),concrete);roof.position.y=1.84;group.add(roof);
      }
    }
  }
  sleeperMesh.userData.noReflection=true;scene.add(sleeperMesh);

  // One instanced draw per component keeps a populated city usable in the browser.
  const white=mat('#dce4e4'),glass=mat('#193544',{emissive:'#365963',emissiveIntensity:.6});
  const rubber=mat('#111923'),head=mat('#fff1c5',{emissive:'#ffe1a1',emissiveIntensity:3.5}),tail=mat('#ed453a',{emissive:'#ff3025',emissiveIntensity:2.2});
  const unitBox=new THREE.BoxGeometry(1,1,1);
  function partGroup(parts){return mergeGeometries(parts.map(([x,y,z,w,h,d])=>unitBox.clone().scale(w,h,d).translate(x,y,z)),false);}
  function component(parts,material,count){const mesh=new THREE.InstancedMesh(partGroup(parts),material,count);mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;mesh.userData.noMerge=true;scene.add(mesh);return mesh;}
  const cars=[],lanes=[];
  // Keep one unbroken traffic stream over every drivable road, even where
  // the source is split into many tiny OSM ways or two tunnel bores.
  for(const r of Object.values(routes)){
    const bridge=r.id==='crossing'||r.id==='arch',count=r.id==='south'||r.id==='arch'?3:2;
    for(const dir of r.loop?[1]:[-1,1])for(let j=0;j<count;j++){
      const n=Math.max(2,Math.round(r.length/(r.loop?67:bridge?94:139)));
      const stream={r,dir,side:(r.width*.5-.19)*(j+.5)/count,index:j,active:false,
        speed:((r.loop?28:bridge?48:40)+(count-1-j)*5)/3.6*UNIT,start:cars.length};
      lanes.push(stream);
      for(let k=0;k<n;k++){
        const phase=((k+.27+(lanes.length*.4187)%1+.18*Math.sin((k+3)*7.24))/n)%1;
        cars.push({stream,phase,at:0,velocity:0,next:0,bus:!r.loop&&!bridge&&j===count-1&&cars.length%8===0});
      }
      stream.end=cars.length;
    }
  }
  const candidates=transportRoutes.filter(r=>r.path.length>18);
  for(const road of candidates){
    if(replacedByAvenue(road))continue;
    const important=road.key||road.detail||/嘉滨|滨江|南滨|北滨|朝千|沧白|长江滨江/.test(road.name);
    if(!important&&Number(road.sourcewayId)%5!==0)continue;
    if(important&&!road.name.includes('下层')){
      const {p:[x,y,z]}=road.path.sample(road.path.length*.5);
      const on=roadAt(x,z,y);
      if(on&&on.distance<on.r.width*.5+1.86)continue;
    }
    road.activeTraffic=true;
    const count=road.key?Math.max(1,Math.ceil(road.path.length/80)):road.detail?12:important?Math.min(7,Math.ceil(road.path.length/65)):2;
    for(let i=0;i<count;i++){
      const lane=i%road.lanes,direction=road.oneway?1:(lane<Math.ceil(road.lanes/2)?1:-1);
      const lateral=road.name.includes('朝天门大桥下层')?.6:(lane+.5-road.lanes/2)*1.225;
      cars.push({road,lane,lateral,direction,phase:(i+.35)/count, speed:(road.key?48:road.kind==='residential'?20:32)/3.6*UNIT,bus:!road.key&&cars.length%19===0});
    }
  }
  transportStats.cars=cars.length;
  // A common low-poly shell, windows, lamps and round tyres. Even the
  // closest traffic uses the existing five instanced draws.
  function shell(sections){
    const mesh=new THREE.BufferGeometry(),xyz=[],idx=[];
    for(const [j,[x,w,y,h,t]] of sections.entries()){
      const face=[[-w*.89,y],[-w,y+.032],[-w,h-.038],[-t,h],[t,h],[w,h-.038],[w,y+.032],[w*.89,y]];
      for(const [z,v] of face)xyz.push(x,v,z);
      if(j)for(let k=0;k<8;k++){
        const a=j*8+k,b=j*8+(k+1)%8;
        idx.push(a-8,b-8,b,a-8,b,a);
      }
    }
    for(let i=1;i<7;i++){
      const b=(sections.length-1)*8;
      idx.push(0,i+1,i,b,b+i,b+i+1);
    }
    mesh.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    mesh.setIndex(idx);mesh.computeVertexNormals();
    return mesh;
  }
  function assembly(g,m){
    const obj=new THREE.InstancedMesh(g,m,cars.length);
    obj.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    obj.frustumCulled=false;obj.userData.noMerge=true;scene.add(obj);return obj;
  }
  const hull=shell([[-.802,.268,.11,.329,.239],[-.745,.314,.101,.374,.29],[-.467,.331,.112,.36,.29],
    [.334,.323,.101,.337,.282],[.689,.324,.108,.321,.28],[.795,.282,.127,.264,.253]]);
  const roof=shell([[-.467,.255,.473,.524,.219],[-.328,.266,.501,.553,.212],[.142,.261,.49,.548,.217],[.25,.26,.463,.505,.21]]);
  const body=assembly(mergeGeometries([hull,roof]),white);
  const roofs=assembly(shell([[-.624,.29,.298,.364,.261],[-.423,.304,.316,.506,.241],
    [-.291,.305,.281,.528,.242],[.184,.304,.295,.517,.244],[.47,.296,.286,.333,.265]]),glass);
  const tyre=new THREE.CylinderGeometry(.124,.124,.088,9).rotateX(Math.PI*.5);
  const wheels=assembly(mergeGeometries([-.515,.506].flatMap(x=>[-.292,.292].map(z=>tyre.clone().translate(x,.13,z)))),rubber);
  const front=component([[.782,.249,-.20,.053,.047,.135],[.782,.249,.20,.053,.047,.135]],head,cars.length);
  const rear=component([[-.799,.293,-.194,.037,.049,.154],[-.799,.293,.194,.037,.049,.154],[-.813,.294,0,.017,.011,.35]],tail,cars.length);
  const carMeshes=[body,roofs,wheels,front,rear];
  // Wheel, paint and glass passes all use the same vehicle transforms.
  for(const m of carMeshes)m.instanceMatrix=body.instanceMatrix;
  vehicleLights(scene,body);
  const colours=['#d6d4c6','#ddb942','#59929d','#834d55','#5873a1','#b7c2c9'];
  cars.forEach((c,i)=>body.setColorAt(i,new THREE.Color(colours[i%colours.length])));
  const trainBody=component([[0,.80,0,6.65,1.02,.98]],carriageSkin(trainRoutes),36);
  const trainRoof=component([[0,1.335,0,6.59,.084,.987],[-1.6,1.395,0,1.03,.045,.65],[1.6,1.395,0,1.03,.045,.65]],steel,36);
  const trainWheels=component([[-2.1,.20,0,.85,.25,.77],[2.1,.20,0,.85,.25,.77],
    [0,.27,0,4.06,.17,.64],[-3.398,.78,0,.165,.856,.765]],rubber,36);
  trainRoof.instanceMatrix=trainWheels.instanceMatrix=trainBody.instanceMatrix;
  const moving=[body,trainBody];
  const scratch={p:[0,0,0]},unit=[1,1,1],bus=[2.25,1.48,1.2];
  const zero=new THREE.Matrix4().makeScale(0,0,0);
  function pose(sample,lateral=0,reverse=false,sizes=unit){
    const yaw=sample.yaw+(reverse?Math.PI:0),nx=Math.sin(sample.yaw),nz=Math.cos(sample.yaw);
    pos.set(sample.p[0]+nx*lateral,sample.p[1],sample.p[2]+nz*lateral);
    quat.setFromEuler(euler.set(0,yaw,reverse?-sample.pitch:sample.pitch,'YXZ'));
    matrix.compose(pos,quat,scale.fromArray(sizes));return matrix;
  }
  let previousTime=0;
  const here={};
  function traffic(seconds){
    const dt=clamp(seconds-previousTime,0,.13),seek=seconds<previousTime||seconds-previousTime>.14;
    previousTime=seconds;trafficAhead.gap=Infinity;
    for(const lane of lanes){
      const {r,dir,side,speed,start,end,index}=lane;
      const L=r.length,pad=r.loop?0:6,cycle=L+2*pad;
      const shared=driver?.road===r;
      const along=shared&&driver.dir===dir;
      // Distance d increases in the current lane's direction of travel.
      const player=shared?(dir===1?driver.s:L-driver.s):0;
      const initial=!shared||!lane.active||seek;
      lane.active=shared;
      if(initial){
        for(let i=start;i<end;i++){
          const car=cars[i];
          car.at=(seconds*speed+car.phase*cycle)%cycle-pad;
          car.velocity=speed;
        }
      }
      // Cars behind a stop queue independently. A brake application never
      // slows a lead car, a parallel lane or the opposite carriageway.
      if(shared&&!initial)for(let i=start;i<end;i++){
        const car=cars[i],other=cars[i+1<end?i+1:start];
        let target=speed;
        const ahead=(other.at-car.at+cycle)%cycle;
        const gap=ahead-1.69-(car.bus?1.05:0)-(other.bus?1.05:0);
        if(gap<10)target=Math.min(target,Math.max(0,other.velocity+.88*(gap-2.07)));
        const here=dir>0?car.at:L-car.at;
        if(r===routes.north&&here>100&&here<174)target=Math.min(target,1.74);
        if(along){
          const across=Math.abs(driver.side-lateral(r,side,index,driver.s));
          const behind=player-car.at;
          const stop=(r.loop&&behind< -L/2?behind+L:behind)-(car.bus?2.65:1.68);
          if(across<.805&&stop>-.7&&stop<18){
            target=Math.min(target,Math.max(0,driver.speed*UNIT+(stop-1.63)*.75));
          }
        }
        car.next=clamp(target,car.velocity-4.45*dt,car.velocity+1.26*dt);
      }
      for(let i=start;i<end;i++){
        const car=cars[i];
        if(shared&&!initial){
          car.velocity=car.next;
          car.at=(car.at+pad+dt*car.velocity)%cycle-pad;
        }
        const d=car.at,s=dir>0?d:L-d;
        if(d<0||d>L||(r===routes.north&&index===0&&s<northStation-2)){
          body.setMatrixAt(i,zero);continue;
        }
        const offset=lateral(r,side,index,s),delta=d-player;
        const ahead=r.loop?delta-L*Math.round(delta/L):delta,clear=car.bus?2.67:1.68;
        const across=shared?Math.abs(driver.side-(along?offset:-offset)):Infinity;
        if(along&&across<.805&&ahead>0&&ahead-clear<trafficAhead.gap){
          trafficAhead.gap=ahead-clear;trafficAhead.speed=car.velocity/UNIT;
        }
        const q=r.sample(s,offset*dir,here);
        if(driver&&Math.abs(q.y-driver.y)<.72&&
          ((shared&&across<.784&&Math.abs(ahead)<clear)||
           ((!shared||driver.turning)&&Math.hypot(q.x-driver.x,q.z-driver.z)<clear))){
          body.setMatrixAt(i,zero);continue;
        }
        pos.set(q.x,q.y+.028,q.z);
        quat.setFromEuler(euler.set(0,q.heading-Math.PI*.5+(dir<0?Math.PI:0),dir*q.pitch,'YXZ'));
        body.setMatrixAt(i,matrix.compose(pos,quat,scale.fromArray(car.bus?bus:unit)));
      }
    }
  }
  function lateral(r,side,index,s){
    const w=r.widthAt(s)*.5-.19;
    if(r.loop)return w*(index===0?-.5:.5);
    if(r===routes.north&&index===1)return w*(.5+.25*clamp((w-1.5)/.78,0,1));
    if(r===routes.crossing)return w*(index===0?.225:.75);
    return side;
  }
  TICK.push((_,elapsed,cinematic=false)=>{
    const seconds=(elapsed??_)/1000;
    traffic(seconds);
    cars.forEach((car,i)=>{
      if(car.stream)return;
      const {road}=car,L=road.path.length,cycle=L+9;
      let d=(seconds*car.speed+car.phase*cycle)%cycle-4.5;
      if(d<0||d>L){body.setMatrixAt(i,zero);return;}
      if(car.direction<0)d=L-d;
      const lane=car.lateral;
      const sample=road.path.sample(d,scratch),m=pose(sample,lane,car.direction<0,car.bus?bus:unit);
      if(driver&&Math.abs(driver.y-pos.y)<.76&&Math.hypot(driver.x-pos.x,driver.z-pos.z)<(car.bus?2.68:1.67)){
        body.setMatrixAt(i,zero);
      }else body.setMatrixAt(i,m);
    });
    trainRoutes.forEach((route,r)=>{
      const speed=(route.bridgeId==='chaotianmen'?56:48)/3.6*UNIT,L=route.path.length;
      const [entry,exit]=route.visible[0];
      // Southbound Line 6 is midway across Qiansimen during the 64–77s tracking shot.
      const initial=cinematic && route.id==='rail-327734436'?0:entry+(exit-entry)*(r%2?.58:.62);
      const trainSeconds=cinematic && route.id==='rail-327734436'?seconds-line6Shot.offset/1000:seconds;
      const headDistance=(trainSeconds*speed+initial+45)%(L+170)-45;
      for(let j=0;j<6;j++){
        const i=r*6+j,d=headDistance-j*6.902;
        const visible=route.visible.some(([a,b])=>d>=a&&d<=b);
        trainBody.setMatrixAt(i,visible?pose(route.path.sample(d,scratch)):zero);
      }
    });
    moving.forEach(m=>m.instanceMatrix.needsUpdate=true);
  });
  return {cars,carBody:body,trainBody,update:TICK.at(-1)};
}
