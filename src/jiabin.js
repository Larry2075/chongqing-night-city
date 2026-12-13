import * as T from 'three';
import {levels,UNIT} from '../data/site-survey.js';
import {jiabinAxis,jiabinGrade,jiabinZ,lerp,topLevel} from './bank.js';
import {terrainHeight} from './geography.js';


// The stairs face the river. Each run is kept clear of the cliff and of
// the survey footprints. The west end reaches the higher Dai Jia terrace.
export function cliffWalk(){
  const top=topLevel(-72),low=levels.jiabin;
  const landings=[
    [-72,-18,0],[-95,-13.4,.155],[-95,-12.4,.155],
    [-70,-11.75,.33],[-70,-10.6,.33],[-102,-9.9,.51],[-102,-8.5,.51],
    [-72,-8.15,.69],[-72,-7.05,.69],[-102,-6.43,.86],[-102,-5.13,.86],
    [-76,-4.15,1]
  ];
  return [
    ...[[-72,-40],[-69,-39],[-69,-33.2],[-70.1,-30],[-70.6,-22]].map(([x,z])=>[x,terrainHeight(x,z)+.05,z]),
    ...landings.map(([x,d,t])=>[x,lerp(top+.08,low,t),jiabinZ(x)+d])
  ];
}

export function buildJiabin({mat,box,put,beam,panel,district,rnd}){
  const stone=mat('#524f53'),wall=mat('#433f41'),basalt=mat('#303236');
  const beamWood=mat('#452d29'),pole=mat('#453d3a',{metalness:.63});
  const copper=mat('#987144',{metalness:.55});
  const lamp=mat('#ffce8a',{emissive:'#ffc068',emissiveIntensity:2.15});
  const amber=mat('#d59c49',{emissive:'#ff9629',emissiveIntensity:.75});
  const floor=levels.jiabin,car=jiabinGrade(0);

  const stations=jiabinAxis.filter(([x])=>x>=-163&&x<=37).map(([x,z])=>[x,car,z]);
  const path=offset=>stations.map(([x,,z])=>[x,floor,z+offset]);
  district.path(stations,6.28);
  district.path(path(4.11),2.43);
  district.path(path(-4.23),2.54);
  function bar(a,b,d,h,top,m,overlap=.05){
    const dx=b[0]-a[0],dz=b[2]-a[2],run=Math.hypot(dx,dz);
    return box(run+overlap,h,d,m,(a[0]+b[0])*.5,top-h*.5,(a[2]+b[2])*.5,Math.atan2(-dz,dx));
  }
  let chain=0;
  for(let i=1;i<stations.length;i++){
    const a=stations[i-1],b=stations[i],len=Math.hypot(b[0]-a[0],b[2]-a[2]);
    const dz=b[2]-a[2],dx=b[0]-a[0],nx=-dz/len,nz=dx/len;
    const at=(s,y,offset)=>[a[0]+dx*s/len+nx*offset,y,a[2]+dz*s/len+nz*offset];
    const edges=(d,y)=>[at(0,y,d),at(len,y,d)];
    bar(a,b,10.15,.38,car-.033,basalt,.53);
    for(const side of [-1,1]){
      bar(...edges(side*3.96,floor),2.19,.15,floor,stone,.42);
      bar(...edges(side*2.975,floor),.084,.056,floor+.023,copper,.09);
    }
    // Exposed cantilever, expansion joints, heel blocks and warm grazing light.
    bar(...edges(4.93,floor),.29,1.86,floor,wall,.16);
    bar(...edges(5.02,floor),.24,.12,floor-1.69,basalt,.17);
    bar(...edges(5.10,floor),.032,.041,floor-.31,amber);
    const join=(s,y,u,v,g,m)=>beam(at(s,y,u),at(s,y,v),g,m);
    for(let s=0;s<len;s+=1.56){
      if(Math.abs(at(s,floor,4.75)[0]-16)<1.2)continue;
      const end=Math.min(s+1.58,len);
      beam(at(s,floor,4.86),at(s,floor+.456,4.86),.052,pole);
      for(const h of [.13,.26,.433])beam(at(s,floor+h,4.86),at(end,floor+h,4.86),h>.4?.055:.026,h>.4?copper:pole);
      join(s,floor+.006,3.05,4.75,.012,wall);
    }
    for(let s=(8.2-chain%8.2)%8.2;s<len;s+=8.2){
      const p=at(s,floor,4.62);
      if(Math.abs(p[0]-16)<2.4)continue;
      box(.24,.26,.24,pole,p[0],floor+.13,p[2]);
      beam(p,at(s,floor+2.82,4.62),.073,pole);
      beam(at(s,floor+2.53,4.62),at(s,floor+2.91,3.91),.057,copper);
      join(s,floor+2.93,3.38,4.62,.077,pole);
      join(s,floor+2.863,3.39,3.93,.08,lamp);
      box(.14,.14,.148,lamp,...at(s,floor+.25,5.01));
      beam(at(s,floor-1.8,4.82),at(s,floor-.26,5.04),.28,stone);
      beam(at(s,.05,4.57),at(s,floor-1.63,4.57),.33,basalt);
    }
    chain+=len;
  }

  // A pair of crossings ties the public entrances to the quay.
  for(const x of [-31.3,13.65])for(let i=-5;i<=5;i++){
    const z=jiabinZ(x),a=Math.atan2(jiabinZ(x+.5)-jiabinZ(x-.5),1);
    box(1.55,.012,.165,stone,x-Math.sin(a)*i*.49,car+.037,z+Math.cos(a)*i*.49,-a);
  }
  const walk=cliffWalk();
  district.path(walk,.982);
  const leaves=['#23433f','#25483e','#365348'].map(c=>mat(c));
  const canopy=new T.IcosahedronGeometry(1,1);
  function rail(a,b){
    for(const [rise,thickness,m] of [[.387,.068,beamWood],[.224,.037,copper],[.356,.026,amber]]){
      beam([a[0],a[1]+rise,a[2]],[b[0],b[1]+rise,b[2]],thickness,m);
    }
  }
  function outsideEnd(a,b,end,side){
    const x=b[0]-a[0],z=b[2]-a[2],k=side*.5/Math.hypot(x,z);
    return [end[0]-z*k,end[1],end[2]+x*k];
  }
  const landing=i=>i>=7&&i<=15&&i%2===1;
  for(let i=1;i<walk.length;i++){
    const a=walk[i-1],b=walk[i],dx=b[0]-a[0],dz=b[2]-a[2],dy=b[1]-a[1];
    const len=Math.hypot(dx,dz),yaw=Math.atan2(-dz,dx);
    const point=(t,h,off)=>[a[0]+dx*t-dz/len*off,a[1]+dy*t+h,a[2]+dz*t+dx/len*off];
    const n=Math.max(1,Math.ceil(Math.abs(dy)/(.17*UNIT)));
    for(let j=0;j<n;j++){
      const u=(j+.5)/n;
      box(len/n+.014,.09,1.03,stone,...point(u,-.045,0),yaw);
    }
    for(const s of [-1,1]){
      beam(point(0,-.11,s*.437),point(1,-.11,s*.437),.119,beamWood);
      if(landing(i))continue;
      // Recess both inner tips to leave an open turning circle.
      const from=landing(i-1)&&s*Math.sign(dx)<0?.68/len:0;
      const to=landing(i+1)&&s*Math.sign(dx)>0?1-.68/len:1;
      rail(point(from,0,s*.5),point(to,0,s*.5));
      const posts=Math.ceil(len/1.45);
      for(let j=0;j<=posts;j++){
        const t=lerp(from,to,j/posts);
        beam(point(t,0,s*.50),point(t,.41,s*.50),.061,beamWood);
        if(j%4===0)box(.113,.059,.113,lamp,...point(t,.423,s*.50));
        if(i<6||j%3)continue;
        const [x,y,z]=point(t,0,s*.38);
        const bottom=Math.min(y-.23,terrainHeight(x,z)-.15);
        beam([x,bottom,z],[x,y-.12,z],.115,beamWood);
        beam([x,bottom,z-.95],[x,y-.13,z],.084,beamWood);
      }
    }
    if(!landing(i))continue;
    // Wrap the guard around the outside of the switchback. Across the
    // open side, the next flight runs straight into this landing.
    const outer=Math.sign(a[0]-walk[i-2][0]);
    const u=outsideEnd(walk[i-2],a,a,-outer),v=outsideEnd(b,walk[i+1],b,-outer);
    const postX=a[0]+outer*.65;
    const p=[postX,a[1],u[2]],q=[postX,b[1],v[2]];
    rail(u,p);rail(p,q);rail(q,v);
    const [x,y,z]=point(.5,0,0);
    box(len+1.07,.21,1.44,beamWood,x+outer*.05,y-.113,z,yaw);
    for(const edge of [p,q]){
      box(.08,1.37,.08,copper,postX,y+.68,edge[2]);
      box(.135,.113,.17,lamp,postX,y+1.31,edge[2]);
    }
    box(1.68,.115,len+1.21,beamWood,x+outer*.05,y+1.44,z);
  }
  const [gx,gy,gz]=walk[6];
  panel('戴家巷',gx,gy+.77,gz+.81,2.97,.64,{angle:-.21,bg:'#245046',subtitle:'崖壁步道'});
  for(const x of [-129,-106,-58,-37]){
    const z=jiabinZ(x);
    panel(x===-58?'戴家巷':'嘉滨路',x,floor+1.15,z-3.56,2.39,.51,{angle:-.231,bg:'#20575b'});
    box(.09,1.23,.08,pole,x,floor+.6,z-3.64);
  }
  // Root small groups of banyan trees at the cliff, clear of stair landings.
  for(let i=0;i<157;i++){
    const x=-167+rnd()*135,d=5.3+rnd()*17,z=jiabinZ(x)-d;
    if(x>-108&&x<-67&&d<17)continue;
    const y=terrainHeight(x,z),r=.74+1.16*rnd();
    beam([x,y-.47,z],[x,y+1.26,z+.63],.12,beamWood);
    put(new T.Mesh(canopy,leaves[i%3]),x,y+1.38,z+.55).scale.set(r,r*.953,r*1.09);
  }
}
