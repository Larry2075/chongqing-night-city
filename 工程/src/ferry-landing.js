import {mooredHalls} from './pontoon-plan.js';

// Fixed landing between the broad stair and the two passenger pontoons.
// A single top outline leaves no overlapping decks at the angled joints.
export function ferryLanding({box,mat,district,beam,panel,solid,floor}){
 const sea=mat('#263947'),black=mat('#282a2c'),trim=mat('#bec3b9'),brass=mat('#917a58',{metalness:.68});
 const red=mat('#bd4e30',{emissive:'#bb361d',emissiveIntensity:.24});
 const steel=mat('#606468'),light=mat('#ffd788',{emissive:'#ffbf6a',emissiveIntensity:1.273});
 const warm=mat('#d3a76c',{emissive:'#efad6c',emissiveIntensity:.471});
 const glass=mat('#356073',{emissive:'#486a7e',emissiveIntensity:.417});
 const deck=1.36;
 function frame([x,z,w,phi]){
   const c=Math.cos(phi),s=Math.sin(phi);
   const p=(u,y,v)=>[x+c*u+s*v,deck+y,z-s*u+c*v];
   const q=(u,v)=>[x+c*u+s*v,z-s*u+c*v];
   const block=(u,y,v,a,h,b,m)=>box(a,h,b,m,...p(u,y,v),phi);
   return {p,q,block,w,phi};
 }
 const [a,b]=mooredHalls.map(frame);
 const quay=[[292.05,222],[292.05,223.484],b.q(-3.86,-2.1),b.q(8.5,-2.1),b.q(8.5,2.1),
   b.q(-8.5,2.1),[286.05,232.31],[283.853,234.821],a.q(3.6,-2.1),
   a.q(7,-2.1),a.q(7,2.1),a.q(-7,2.1),a.q(-7,-2.1),a.q(-4.18,-2.1),
   [274.16,233.326],[281.31,229.749],[287.95,221.713],[287.95,222]];
 solid(quay,deck-.329,.329,floor,sea);
 district.terrain(quay,deck,true);
 district.polygon([quay],deck-.324,deck-.042);
 for(let j=0;j<quay.length-1;j++){
   const [x,z]=quay[j],[a,b]=quay[j+1];
   const dx=a-x,dz=b-z,l=Math.hypot(dx,dz),n=Math.ceil(l/.726),yaw=Math.atan2(-dz,dx);
   const pt=(u,h,v=0)=>[x+dx*u+dz*v/l,deck+h,z+dz*u-dx*v/l];
   const e=(u,v)=>[x+dx*u+dz*v/l,z+dz*u-dx*v/l];
   for(const [h,r,m] of [[-.22,.111,steel],[-.124,.044,light],[.018,.086,trim],[.176,.026,steel],[.265,.022,steel],[.427,.04,brass]])
      beam(pt(0,h),pt(1,h),r,m);
   district.polygon([[e(0,-.054),e(1,-.054),e(1,.049),e(0,.049)]],deck-.216,deck+.451);
   for(let k=0;k<n;k++){
     box(.042,.416,.04,sea,...pt(k/n,.222),yaw);
     if(k%5===1){
       box(.077,.081,.077,light,...pt(k/n,.376),yaw);
       box(.111,.151,.156,steel,...pt(k/n,.068),yaw);
     }
   }
   if(l>3.31){
     const count=Math.ceil(l/3.21);
     for(let k=0;k<count;k++){
       const t=(k+.5)/count;
       box(.39,1.67,.32,sea,...pt(t,-1.061,-.196),yaw);
       box(.54,.38,.516,black,...pt(t,-1.316,-.196),yaw);
       box(.534,.26,.466,trim,...pt(t,-.406,-.196),yaw);
       box(.139,.627,.128,black,...pt(t,-.611,.027),yaw);
     }
   }
 }
 for(const [x,z] of [[290,222.63],[288.1,224.97],[286.42,227.48],[284.74,229.99],[282.76,232.17],[280,233.44],[277.5,234.46]]){
    const yaw=z>231?.41:.962;
    box(.332,.332,4.026,steel,x,.938,z,yaw);
    for(const v of [-1.36,1.36]){
       const u=x+Math.sin(yaw)*v,t=z+Math.cos(yaw)*v;
       box(.364,1.683,.364,sea,u,.222,t,yaw);
       box(.58,.427,.547,trim,u,.718,t,yaw);
    }
 }
 for(const [i,{p,q,block,w,phi}] of [a,b].entries()){
   const c=i?1.42:0,len=i?10.86:9.48;
   block(0,-.948,0,w,1.405,4.132,sea);
   block(0,-.676,0,w+.041,.141,4.19,red);
   block(0,-.481,0,w+.087,.105,4.206,trim);
   block(c,.682,.395,len,1.411,1.928,glass);
   block(c,.136,.395,len+.052,.287,1.982,trim);
   block(c,1.369,.395,len+.316,.128,2.388,trim);
   block(c,1.469,.395,len+.17,.131,2.237,sea);
   for(let k=-2;k<=2;k++){
     block(c+1.437*k,1.632,.44,.933,.261,.91,steel);
     for(let m=0;m<6;m++)block(c+1.437*k,1.776,.105+m*.127,.831,.03,.074,black);
   }
   for(const side of [-1,1]){
     const d=.395+side*.977;
     block(c,.47,d,len,.061,.052,brass);
     block(c,1.29,d,len+.19,.056,.118,light);
     const panels=Math.round(len/.51);
     for(let k=0;k<=panels;k++){
       const u=c+len*(k/panels-.5);
       block(u,.789,d,.039,1.054,.055,trim);
       if((k+i*3)%5===2)block(u+.17,.91,d,.222,.622,.036,warm);
     }
     for(const k of [-1,1]){
       const u=c+k*len*.409;
       block(u,.76,d+.065*side,.917,1.049,.075,sea);
       for(let j=0;j<16;j++){
         const alpha=j*Math.PI/8;
         block(u+Math.sin(alpha)*.257,.767+.257*Math.cos(alpha),d+.124*side,
           .114,.084,.069,j%4===0?trim:red).rotateZ(-alpha);
       }
     }
     block(c,.869,d+.058*side,4.134,.726,.104,sea);
     panel(i?'长江游船':'两江夜游',...p(c,.869,d+.121*side),4.082,.667,
       {bg:'#1a4349',fg:'#ffedcf',angle:phi+(side<0?Math.PI:0),subtitle:'CHAOTIANMEN  ·  '+(i?'02':'01')});
   }
   district.polygon([[q(c-len/2,-.657),q(c+len/2,-.657),q(c+len/2,1.455),q(c-len/2,1.455)]],deck,deck+1.531);
   for(const k of [-1,1]){
     const u=k*(w/2-.496);
     block(u,.977,1.531,.078,1.97,.079,steel);
     block(u,.179,1.531,.179,.358,.18,sea);
     block(u,1.953,1.531,.272,.097,.248,brass);
     block(u,1.794,1.531,.162,.273,.162,light);
   }
 }
}
