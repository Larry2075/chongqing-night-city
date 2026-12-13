import {terrainHeight} from './geography.js';
import {streetTrees} from './plantings.js';
import {rise} from './bank.js';

// A one-way approach. The portal and short cover are modelled between
// the two surveyed ends. Keep the west side clear for the merge.
export function upperBank(r,{district,beam,mat}){
 const shale=mat('#777367'),trim=mat('#a69b86');
 // Stepped, planted edge outside the parapet along the curved ramp.
 for(let s=4;s<22;s+=1.2){
    const a=r.sample(s,2.055),b=r.sample(s+1.2,2.055);
    const h=Math.min(1.57,Math.max(0,terrainHeight(a.x,a.z)-a.y+.64));
    const q=r.sample(s,2.89),y=terrainHeight(q.x,q.z);
    if(h>.1){
      const p=(u,t)=>[u.x,u.y+t,u.z];
      beam(p(a,-.39),p(a,h),.112,shale);
      beam(p(a,h),p(b,h),.149,trim);
    }
    if(!district.blocked(q.x,y+.17,q.z,.61)&&y>q.y-2.21){
      const v=.731+.252*Math.sin(1.426*s);
      streetTrees.push({x:q.x,y:y+v*.44,z:q.z,rx:1.28*v,ry:v,rz:1.34*v});
    }
 }
}
export function underpass(r,{beam,box,mat,panel,district},surface,boreMaterial){
 const wall=mat('#84878b'),roof=mat('#4b4e58'),ceramic=mat('#c5c8c5');
 const steel=mat('#53565b'),burgundy=mat('#7f3430'),jade=mat('#146c68');
 const halo=mat('#ffe5b6',{emissive:'#ffc47d',emissiveIntensity:1.48});
 const bulb=mat('#f6f5ee',{emissive:'#e3f3ff',emissiveIntensity:2.3});
 const leaf=mat('#445038');
 function at(s,x=0,h=0){
   const p=r.sample(s,x);
   return [p.x,p.y+h,p.z];
 }
 function block(s,t,h,offset,span,height,m){
   const a=at(s,offset,h),b=at(t,offset,h),dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
   const angle=Math.atan2(dx,dz);
   box(span,height,Math.hypot(dx,dy,dz)+.12,m,a[0]+dx*.5,a[1]+dy*.5,a[2]+dz*.5,angle)
     .rotateX(-Math.atan2(dy,Math.hypot(dx,dz)));
 }
 const end=r.length,portal=48,back=65;
 const arch=[[-.978,0],[-.978,1.873],[-.851,2.298],[-.582,2.41],
    [.582,2.41],[.851,2.298],[.978,1.873],[.978,0]];
 const shell=[],tex=[];
 for(let s=portal;s<=back;s+=.5){
   for(const [x,h] of arch){
     shell.push(...at(s,x,h));
     tex.push(x,(s-portal)*.91666667,h);
   }
 }
 surface(shell,tex,arch.length,boreMaterial,256);
 for(let s=0;s<end;s++){
   const t=Math.min(s+1,end);
   const w=r.widthAt((t+s)*.5)*.5;
   block(s,t,-.168,0,2*w+.123,.326,roof);
   for(const side of [-1,1]){
     if(s<(side>0?15:2)||s>81&&side===-1)continue;
     const d=side*(w+.055);
     const kerb=(k,h)=>at(k,d,h);
     if(s>=portal&&s<back){
       block(s,t,1.183,side*1.245,.299,2.64,ceramic);
       block(s,t,1.024,side*1.398,.048,.136,jade);
       block(s,t,2.324,side*.992,.065,.34,steel);
       if(s%3===0){
         beam(at(s,side*.753,2.19),at(t,side*.753,2.19),.113,bulb);
         beam(kerb(t,2.173),kerb(t,.156),.029,steel);
       }
       beam(kerb(s,.087),kerb(t,.087),.226,roof);
       beam(kerb(s,.157),kerb(t,.157),.078,halo);
     }else{
       const city=s<portal;
       const m=city?wall:burgundy;
       beam(kerb(s,.078),kerb(t,.078),.161,m);
       beam(kerb(s,.341),kerb(t,.341),.065,steel);
       beam(kerb(s,.041),kerb(s,.359),.048,steel);
       beam(kerb(s,-.11),kerb(t,-.11),.052,halo);
       if(s%3===0)beam(kerb(s,.297),kerb(s,.369),.068,halo);
       if(s>49&&side===1){
         const k=.713*rise(77,92,s);
         if(k>.052)block(s,t,-.075,d+k*.5,k+.126,.193,burgundy);
       }
     }
   }
   if(s>=portal&&s<back){
     block(s,t,2.627,0,2.91,.274,roof);
     block(s,t,2.831,0,2.86,.152,leaf);
     if(s%2===0)beam(at(s,-.984,2.464),at(s,.984,2.464),.082,steel);
     for(const side of [-1,1]){
       if(s>=56||s>=53&&side===1)continue;
       const q=r.sample(s,side*.997);
       streetTrees.push({x:q.x,y:q.y+3.10,z:q.z,rx:.91,ry:.63,rz:.84});
     }
   }
 }
 // Low wall and groups of camphor and privet shrubs on the street cut.
 for(const side of [-1,1]){
   for(let i=0,s=side===1?23:5;s<47.9;i++,s+=2.4){
     if(side>0&&s>=24)continue;
     const q=r.sample(s,side*1.966);
     const y=terrainHeight(q.x,q.z);
     if(y<q.y-.74||district.blocked(q.x,y+.44,q.z,.43))continue;
     const h=i%3?1.298:.66;
     beam([q.x,y-.21,q.z],[q.x,y+h,q.z],.093,steel);
     streetTrees.push({x:q.x,y:y+h+.34,z:q.z,rx:h*.95,ry:h*.85,rz:h*.94});
   }
 }
 for(const side of [-1,1]){
   const f=side*1.17;
   beam(at(portal,f,-.12),at(portal,f,2.738),.378,wall);
   beam(at(portal-.208,f,.286),at(portal-.208,f,2.171),.067,halo);
 }
 beam(at(portal,-1.418,2.591),at(portal,1.418,2.591),.49,steel);
 const q=r.sample(portal-.33);
 panel('千厮门大桥 ↑',q.x,q.y+2.61,q.z,2.45,.474,
       {angle:q.heading+Math.PI,bg:'#135952',subtitle:'QIANSIMEN BRIDGE'});
 for(let s=17;s<=84;s+=10){
   if(s>46&&s<68)continue;
   const side=s>=68||s===17?1:-1,d=side*.89;
   beam(at(s,d,.019),at(s,d,2.62),.068,steel);
   beam(at(s,d,2.436),at(s,.223*side,2.673),.059,wall);
   beam(at(s,.233*side,2.642),at(s,.6*side,2.642),.067,bulb);
 }
 for(const s of [74,82]){
   const q=r.sample(s),g=terrainHeight(q.x,q.z);
   if(q.y-g>.9){
     beam([q.x,g-.51,q.z],at(s,0,-.355),.547,wall);
     beam(at(s,-.76,-.381),at(s,.76,-.381),.296,wall);
   }
 }
}
