import {ports} from '../src/harbours.js';
import {theatreWalk} from '../src/theatre-approach.js';
import {visits} from '../src/visits.js';
import {riverwalks} from '../src/river-route.js';

// Run on a fresh offline page, before the WebGL upload frees the original
// vertex arrays. Evaluate the posed, packed soles independently of the IK.
export function shoes(ev){
 const segment=(name,i)=>visits.find(v=>v.label===name).trail.slice(i,i+2);
 const routes={
   '朝天门大桥':riverwalks.bridgewalk.slice(1,3),
   '东水门大桥':riverwalks.dongshuimen.slice(2,4),
   '千厮门桥北':riverwalks.qiansimenLanding.slice(1,3),
   '龙门浩梯道':riverwalks.eastSouthAccess.slice(1,3),
   '洪崖洞码头':riverwalks.hongyaQuayAccess.slice(1,3),
   '东水门城墙':segment('东水门城墙',1),
   '九楼回廊':segment('九楼回廊',2),
   '南滨路':segment('南滨亲水步道',2),
   '花坡':segment('对山花坡',5),
   '溉澜溪坡道':segment('溉澜溪绿道',10),
   '站外地坪':segment('溉澜溪绿道',1),
   '朝天门码头':ports[1].trail.slice(2,4),
   ...Object.fromEntries(ports.map(p=>[p.label+'栈桥',p.flight.slice(1,3)])),
   '剧院小梯':theatreWalk.slice(9,11),
   '剧院大梯':theatreWalk.slice(12,14),
   '剧院门台':theatreWalk.slice(16,18),
   '国泰':segment('国泰艺术中心',2),
   '来福士':segment('来福士屋顶花园',13)
 };
 return ev(routes=>{
   const {g,car,mission,person:p,cam,onFoot,simulate,floor,district:{treads}}=cq;
   g.paused=false;g.save.model=0;car.choose(0);mission.warp('hongya');onFoot(0,0,0,0);
   const {walker}=cq,{mesh}=walker,{binding,position}=mesh.geometry.attributes;
   const soles=[[],[]],unit=mesh.scale.x;
   for(let i=0;i<binding.count;i++){
     const code=binding.getX(i),joint=code%16;
     if((code>>4)!==7||joint!==4&&joint!==9||position.getY(i)>-.087*16384)continue;
     soles[+(joint===9)].push([position.getX(i)/16384,position.getY(i)/16384,position.getZ(i)/16384]);
   }
   if(soles.some(s=>s.length<200))throw Error('Missing packed trainers');
   let low=Infinity,gap=0,frames=0,probes=0,runs=0,eye=0,stairs=0;
   for(const [name,path] of Object.entries(routes))for(const reverse of [false,true])for(const fast of [false,true]){
     const [a,b]=path.map(p=>p.x==null?p:[p.x,p.y,p.z]);
     const t=reverse?.88:.12,mix=(x,y)=>x+(y-x)*t;
     const x=mix(a[0],b[0]),y=mix(a[1],b[1]),z=mix(a[2],b[2]);
     const yaw=Math.atan2(b[0]-a[0],b[2]-a[2])+(reverse?Math.PI:0);
     const h=floor.level(x,z,y,true,.17);
     if(h==null)throw Error('Unsupported start '+name);
     onFoot(x,h,z,yaw);
     const length=Math.min(2.28,.728*Math.hypot(b[0]-a[0],b[2]-a[2]));
     let active=0;
     for(let j=0;j<166;j++){
       const before=p.eyeBase;simulate(1/60,{gas:1,fast});
       if(name==='来福士')eye=Math.max(eye,Math.abs(before-p.eyeBase)/unit);
       cam.position.set(p.x,p.y+.592,p.z);cam.rotation.set(0,p.yaw+Math.PI,0,'YXZ');
       walker.follow(cam,p.y,g.time,p.reset,p,false);p.reset=false;
       mesh.updateMatrixWorld(true);
       const {pose}=mesh.material.uniforms;
       let clearance=Infinity;
       for(let k=0;k<2;k++){
         const matrix=mesh.matrixWorld.clone().multiply(pose.value[4+5*k]).elements;
         for(const [u,v,w] of soles[k]){
           const x=matrix[0]*u+matrix[4]*v+matrix[8]*w+matrix[12];
           const y=matrix[1]*u+matrix[5]*v+matrix[9]*w+matrix[13];
           const z=matrix[2]*u+matrix[6]*v+matrix[10]*w+matrix[14];
           const top=treads.at(x,z);
           if(top!=null){stairs++;active++;}
           const height=top??floor.level(x,z,p.y,true,.169);
           if(height==null)continue;
           probes++;
           clearance=Math.min(clearance,(y-height)/unit);
         }
       }
       if(!Number.isFinite(clearance)||clearance<-.002||!fast&&clearance>.022){
         throw Error('Sole clearance '+[name,reverse,fast,j,p.x,p.y,p.z,clearance]);
       }
       low=Math.min(low,clearance);frames++;
       if(!fast)gap=Math.max(gap,clearance);
       if(Math.hypot(p.x-x,p.z-z)>length)break;
     }
     const stairsExpected=!name.endsWith('大桥')&&name!=='溉澜溪坡道'&&name!=='站外地坪';
     if(Math.hypot(p.x-x,p.z-z)<.46||stairsExpected&&!active)throw Error('Missed route '+name);
     if(name==='溉澜溪坡道'&&Math.abs(p.y-h)<.157)throw Error('Missed creek descent');
     runs++;
   }
   if(eye>.062)throw Error('Stair shock '+eye);
   const mm=n=>Math.round(n*1e4)/10;
   return {runs,frames,probes,stairs,faces:treads.count,minimumMm:mm(low),walkingGapMm:mm(gap),cameraStepMm:mm(eye)};
 },routes);
}
