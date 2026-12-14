// Evaluated by Playwright in the offline build, with ordinary steering and
// throttle. Isolate the surface test from random traffic. Inspect packed
// tyre vertices from the live wheel transforms, including lean and fork rake.
export function crossBridges(){
 const {g,car,motor,m,mission,routes:r,simulate,angle}=window.cq;
 const {abs,sin,cos,atan2,round,max,min,PI}=Math,unit=.35;
 const clamp=n=>max(-1,min(1,n)),saved=g.save.model,home=m.id;
 const ranges=[['黄花园',r.crossing,2,433,1.83],['千厮门',r.crossing,779,1128,1.76],['东水门',r.crossing,1385,r.crossing.length-2,1.8],['朝天门',r.arch,2,r.arch.length-2,2.26],['弹子石引桥',r.tenglong,2,92,2.23]];
 // Rebuild packed WebGL strips independently to compare wheel height
 // with the two actual triangles, including seams and bends.
 function asphalt(r){
   const faces=[],snap=x=>round(x*256)/256;
   for(let s=0;s<r.length;s+=184){
     const end=min(s+184,r.length),n=Math.ceil((end-s)/1.42);
     let a,b,d;
     for(let j=0;j<=n;j++){
       const s0=s+(end-s)*j/n,h=r.widthAt(s0)*.5;
       const row=w=>{let p=r.sample(s0,w);return {x:snap(p.x),z:snap(p.z),y:snap(p.y+.026)};};
       let c=row(-h),e=row(h);
       if(a)faces.push({a,b,c,e,d,u:s0});
       a=c;b=e;d=s0;
     }
   }
   function tri(x,z,a,b,c){
     let X=x-a.x,Z=z-a.z,u=b.x-a.x,v=b.z-a.z,p=c.x-a.x,q=c.z-a.z;
     let k=1/(u*q-v*p),i=(X*q-Z*p)*k,j=(Z*u-X*v)*k;
     if(i>-.00001&&j>-.00001&&i+j<=1.00001)return a.y+(b.y-a.y)*i+(c.y-a.y)*j;
   }
   return (s,x,z)=>{
     let i=0,j=faces.length-1;
     while(j>i+1){const k=(i+j)>>1;if(faces[k].d>s)j=k;else i=k;}
     for(let k=max(0,i-4);k<=min(i+4,faces.length-1);k++){
       const {a,b,c,e}=faces[k];
       const y=tri(x,z,a,b,c)??tri(x,z,b,c,e);if(y!=null)return y;
     }
   };
 }
 const surfaces=new Map([r.arch,r.crossing,r.tenglong].map(r=>[r,asphalt(r)]));
 const summary=[];g.paused=false;
 for(const [name,road,start,end,offset] of ranges)for(const model of [0,1,2])for(const dir of [1,-1]){
   g.save.model=model;car.choose(model);mission.warp('north');simulate(0,{});
   const a=dir>0?start:end,b=dir>0?end:start,o=dir*offset,t=road.sample(a,o),height=surfaces.get(road);
   motor.park({...t,heading:t.heading+(dir<0?PI:0),y:t.y+.03,road});
   const bike=m.bike;
   const root=car.group;
   const frame=bike&&root.children.find(o=>o.visible&&o.isGroup&&o!==root.children[0]&&o.children.length===5);
   const probes=bike?[frame.children[1],frame.children[3].children[1]]:root.children.slice(1,5).map(q=>q.children[0]);
   const edge=bike?[[-.079,.26],[-.075,.298],[-.044,.312],[0,.317],[.044,.312],[.075,.298],[.079,.26]]:[[-.143,.319],[-.105,.344],[.11,.344],[.141,.31]];
   const step=2*PI/(bike?36:28);
   let count=0,peak=0,low=0,gap=0,seam=0,where=0,loc=0,miss=0,avg=0;
   for(let i=0;i<2500&&m.road===road&&(b-m.s)*dir>0;i++){
     const v=abs(m.speed),s=m.s+dir*min(6.2,max(1.82,v*.24+.86)),p=road.sample(s,o);
     const turn=clamp(angle(atan2(p.x-m.x,p.z-m.z)-m.heading)*(2.91+v*.053));
     let speed=30;
     for(let k=0;k<7;k++){let n=m.s+dir*k*3;
       speed=min(speed,Math.sqrt(46/(abs(angle(road.sample(n+dir*3).heading-road.sample(n).heading))+.02)+k*87));}
     const y=m.y;
     motor.tick(.033,{turn,gas:+(m.speed<speed),stop:+(m.speed>speed+1)});
     peak=max(peak,m.impact,m.air);seam=max(seam,abs(y-m.y));
     if(m.road!==road)break;
     car.move(m,i*.033,false);
     if(bike)car.motorcycle(m,true,i*.033,false,{saddle(){}},false);
     for(const rim of probes){
       rim.updateWorldMatrix(true,false);
       const T=rim.matrixWorld.elements;
       // The nearest ring vertex in the estimated contact plane and
       // either neighbour, sent through the live wheel's world matrix.
       const q=Math.tan(m.pitch),dot=j=>T[j+1]-q*(T[j]*m.fx+T[j+2]*m.fz);
       const t=round(atan2(-dot(8),-dot(4))/step);
       let dist=Infinity;
       for(const [x,R] of edge)for(let j=t-1;j<=t+1;j++){
         // Same signed normalised coordinates as the running gear.
         const pack=v=>round(v*(32767/3))/32767;
         const X=pack(x),y=pack(cos(j*step)*R),z=pack(sin(j*step)*R);
         const h=height(m.s,T[12]+T[0]*X+T[4]*y+T[8]*z,T[14]+T[2]*X+T[6]*y+T[10]*z);
         if(h!=null)dist=min(dist,(T[13]+T[1]*X+T[5]*y+T[9]*z-h)/unit);
       }
       if(!Number.isFinite(dist)){miss++;continue;}
       count++;avg+=dist;
       if(dist>gap){gap=dist;where=m.s}
       if(dist<low){low=dist;loc=m.s}
     }
   }
   const fmt=x=>+x.toFixed(4);
   summary.push({name,model,dir,count,miss,peak:fmt(peak),gap:fmt(gap),where:fmt(where),low:fmt(low),loc:fmt(loc),average:fmt(avg/count),seam:fmt(seam),end:!!(m.road===road&&(b-m.s)*dir<=0),at:fmt(m.s)});
 }
 g.save.model=saved;car.choose(saved);mission.warp(home);simulate(0,{});
 for(const p of summary)if(!p.end||!p.count||p.miss||p.peak||p.gap>.005||p.low<-.016||p.seam>.022)
   throw Error('Bridge wheel contact '+JSON.stringify(p));
 return {crossings:summary.length,contacts:summary.reduce((a,p)=>a+p.count,0),
   maxGapMillimetres:round(max(...summary.map(p=>p.gap))*10000)/10,
   maxDeflectionMillimetres:-round(min(...summary.map(p=>p.low))*10000)/10};
}
