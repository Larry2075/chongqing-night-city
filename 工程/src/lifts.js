import {liftConnections,shafts,liftPoint} from './river-route.js';
import {curtain} from './lift-glass.js';

const square=[[-.717,-.677],[.717,-.677],[.717,.677],[-.717,.677]];
const curve=Array.from({length:16},(_,i)=>{
 const a=(i+.5)*Math.PI/8;
 return [.884*Math.cos(a),.884*Math.sin(a)];
});
export function buildLifts({box,put,mat,beam,panel,district,civil}){
 const frame=mat('#35414a'),grille=mat('#647978'),satin=mat('#b6bfba'),charcoal=mat('#202831'),
   trim=mat('#bd8d54'),floor=mat('#928879'),glass=curtain(put);
 const light=mat('#b7e5dd',{emissive:'#62c8cd',emissiveIntensity:.87});
 const warm=mat('#ffe0a5',{emissive:'#ffc262',emissiveIntensity:1.52});
 const path=(L,u,y,v,U,V,w)=>district.path([liftPoint(L,u,y,v),liftPoint(L,U,y,V)],w,true);
 for(const L of shafts){
   const {x,z,low,high,rotation:A,second}=L,H=high-low;
   const P=(u,y,v)=>liftPoint(L,u,y,v);
   const B=(u,y,v,w,h,d,m)=>box(w,h,d,m,...P(u,y,v),A);
   const foot=(u,v,w,d)=>{
     const [a,,b]=P(u,0,v);
     civil.column(a,b,A,low-.101,w,d,w+.075,d+.075,false,false);
   };
   foot(0,0,second?1.396:1.824,second?1.46:1.832);
   // The cabin floor retracts at the upper stop. Keep the centre of
   // the shaft hollow all the way up, including the cross bracing.
   const plan=second?square:curve,count=Math.ceil((H+1.138)/1.359);
   const dh=(H+1.138)/count;
   for(let i=0;i<plan.length;i++){
     const a=plan[i],b=plan[(i+1)%plan.length];
     glass.panel(L,a,b,count);
     const at=(p,y)=>P(p[0],y,p[1]);
     const rib=(h,t,m)=>beam(at(a,h),at(b,h),t,m);
     beam(at(a,low-.13),at(a,high+1.225),second?.081:.033,frame);
     if(second||i%4===2){
       const k=second?1.04:1.018;
       beam(P(k*a[0],low+.017,k*a[1]),P(k*a[0],high+1.186,k*a[1]),second?.036:.026,light);
     }
     rib(low+.029,.097,grille);
     rib(high-.092,.093,frame);
     rib(high+1.057,.062,light);
     rib(high+1.149,.128,satin);
     rib(high+1.252,.085,frame);
     for(let j=1;j<count;j++){
       const y=low+dh*j;
       rib(y,.047,grille);
       if(second&&i%2&&j<count-1){
         const flip=(i+j)%2;
         beam(at(flip?a:b,y),at(flip?b:a,y+dh),.048,satin);
       }
     }
   }
   if(second){
     B(0,high+1.23,0,1.497,.112,1.411,frame);
     B(0,high+1.357,0,1.231,.179,.982,grille);
     for(let j=-2;j<=2;j++)B(0,high+1.432,j*.151,1.132,.093,.063,satin);
   }else{
     // Crossed cap plates form the octagonal rim without another texture.
     for(let j=0;j<4;j++)box(1.705,.094,.707,frame,...P(0,high+1.193,0),A+j*Math.PI*.25);
     B(0,high+1.298,0,1.12,.176,1.118,grille);
     for(let j=-2;j<=2;j++)B(0,high+1.396,j*.195,1.078,.042,.121,satin);
   }
   for(const f of [-1,1]){
     const s=f*.683;
     B(s,(low+high)*.5+.419,0,.055,H+1.016,.074,frame);
     B(s,high-.042,0,.075,.127,1.307,grille);
     B(s,high+.493,.678,.054,1.031,.08,satin);
     B(s,low+.493,second?-.678:.678,.054,1.031,.08,satin);
     B(f*.349,(low+high)*.5+.417,-.624,.022,H+.728,.022,charcoal);
     B(0,high+.978,f*.592,1.278,.029,.078,warm);
   }
   // Align both cabin doors with the landing. At the lower stop the
   // Dongshuimen steps run ALONG the bridge rather than across it.
   const sign=L.id==='east-south'?-1:1;
   for(const y of [low,high]){
     const upper=y===high;
     const v=upper?sign:second?-1:0;
     const u=v?0:sign;
     const [X,,Z]=P(u*1.06,y,v*(upper?1.352:1.078));
     const yaw=A+Math.atan2(u,v);
     const door={x:X,z:Z,yaw:upper?A+(L.id.includes('south')?-1:1)*Math.PI/2:yaw};
     if(upper)L.upperDoor=door;else L.lowerDoor=door;
     if(!upper){
       B(0,low-.092,0,1.546,.184,1.609,floor);
       B(0,low-.194,0,1.619,.096,1.691,frame);
     }
     path(L,-.222,y,0,.222,0,1.257);
     path(L,0,y,0,u*1.655,v*1.572,1.328);
     const step=(d,h)=>P(d*u,y+h,d*v);
     const run=(d,h,w,g,t,m)=>box(w,g,t,m,...step(d,h),yaw);
     run(1.125,-.075,1.405,.15,.983,floor);
     run(1.123,-.178,1.407,.086,.994,frame);
     run(.75,.004,1.368,.015,.092,trim);
     run(.755,1.008,1.44,.103,.194,frame);
     run(.829,.962,1.202,.027,.09,warm);
     for(const f of [-1,1]){
       const pos=(d,h)=>P(d*u+f*.654*v,y+h,d*v-f*.654*u);
       beam(pos(.771,-.117),pos(.771,.965),.064,frame);
       beam(pos(.819,.026),pos(.819,.955),.026,trim);
       beam(pos(.831,.463),pos(.831,.506),.049,light);
       beam(pos(.729,.95),pos(1.139,1.077),.039,grille);
     }
     run(.909,1.096,1.482,.055,.568,satin);
     if(!upper)foot(u*1.246,v*1.246,u?.563:1.416,v?.661:1.344);
   }
   district.transfer(L);
 }
 for(const L of liftConnections){
   const {low,high,rotation:A,second}=L,centre=second*.5||0;
   const sign=L.id==='east-south'?-1:1,span=second?3.128:1.885;
   const P=(u,h,v)=>liftPoint(L,u+centre,high+h,v*sign);
   for(const f of [-1,1]){
     const w=f*(span*.5-.034);
     beam(P(w,-.086,-.832),P(w,-.086,1.256),.142,frame);
     beam(P(w,-.103,1.127),P(w,-1.213,-.495),.089,satin);
     beam(P(w,-1.213,-.495),P(w,-1.213,.594),.085,frame);
     beam(P(w,-.08,.763),P(w,.418,.763),.048,satin);
     beam(P(w,.418,.763),P(w,.418,1.298),.052,trim);
     beam(P(w,.217,.763),P(w,.217,1.298),.086,grille);
   }
   box(span,.163,.76,floor,...P(0,-.084,1.022),A);
   box(span,.184,.324,frame,...P(0,-.239,1.029),A);
   // Mark the stops above eye height. No solid sign in the cabin.
   for(const y of [low,high]){
     const upper=y===high,off=upper?sign:second?-1:0;
     const side=off?0:sign,yaw=A+Math.atan2(side,off),w=second?2.639:1.794;
     const place=d=>liftPoint(L,centre+side*d,y+1.076,off*d);
     box(w,.285,.087,frame,...place(1.182),yaw);
     panel(upper?L.lowLabel:L.highLabel,...place(1.23),w-.029,.26,
       {angle:yaw,bg:'#204a4e',fg:'#f8f2dc',subtitle:'E   ·   观 光 电 梯'});
   }
 }
 glass.finish();
}
