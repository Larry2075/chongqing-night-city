// A playable waiting terrace around the existing mapped pontoon. Dimensions
// and shopfronts are illustrative. Everything shares the gangway's datum.
import {ports} from './harbours.js';
import {grove} from './plantings.js';
import {seats} from './quay.js';

const pier=ports[0],phi=pier.rampYaw,ox=pier.flight[0].x,oz=pier.flight[0].z;
const nx=Math.sin(phi),nz=Math.cos(phi),deck=pier.flight[1].y;
export const terrace=(u,v,h=0)=>[ox+nz*u+nx*v,deck+h,oz-nx*u+nz*v];
export const quayAccess=[[0,.06],[0,2.94],[2.28,2.94],[2.28,8.21],[6.48,8.21],[6.48,12.88]].map(([u,v])=>{
 const [x,y,z]=terrace(u,v);
 return {x,y,z};
});
export function passengerHall({mat,beam,box,panel,district}){
 const at=terrace;
 const limestone=mat('#989387'),deep=mat('#333638'),clad=mat('#645a4e'),stone=mat('#717371');
 const roof=mat('#324748'),dark=mat('#283435'),ink=mat('#19272b'),glazing=mat('#305356',{metalness:.53});
 const brass=mat('#ad8854',{metalness:.6}),light=mat('#ffd682',{emissive:'#ffb056',emissiveIntensity:1.52});
 const pearl=mat('#ffecc7',{emissive:'#ffe1a3',emissiveIntensity:1.49});
 const amber=mat('#f08b23',{emissive:'#e86f1a',emissiveIntensity:1.23}),ivory=mat('#cbc2a8');
 const warm=mat('#b48352',{emissive:'#e88431',emissiveIntensity:.46});
 const teak=mat('#855333'),bark=mat('#574439'),rattan=mat('#99613c');
 const piece=(x,z,y,w,d,h,m)=>box(w,h,d,m,...at(x,z,y),phi);
 function outline(x,z,w,d){
   const corners=[];
   for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     const [a,,b]=at(x+u*w*.5,z+v*d*.5);
     corners.push([a,b]);
   }
   return corners;
 }
 const solid=(x,z,w,d,h=1.85,lo=-.08)=>district.polygon([outline(x,z,w,d)],deck+lo,deck+h);
 function sign(text,x,z,y,width,height,subtitle,s=1){
   panel(text,...at(x,z,y),width,height,{angle:phi+(s<0?Math.PI:0),bg:'#123735',fg:'#ffeccd',subtitle});
 }
 function floor(x,z,w,d){
   piece(x,z,-.124,w,d,.248,stone);
   district.terrain(outline(x,z,w,d),deck);
 }
 function fence(x,z,u,v){
   const span=Math.hypot(x-u,z-v);
   const n=Math.ceil(span/1.09),a=(u-x)/n,b=(v-z)/n;
   for(const [h,w,m] of [[.021,.068,clad],[.144,.021,deep],[.237,.016,dark],[.328,.019,dark],[.393,.043,brass]]){
     beam(at(x,z,h),at(u,v,h),w,m);
   }
   for(let i=0;i<=n;i++){
     const px=x+i*a,pz=z+i*b;
     piece(px,pz,.206,.047,.054,.387,dark);
     if(!(i%3)){
       piece(px,pz,.161,.084,.075,.274,deep);
       piece(px,pz,.307,.091,.082,.031,pearl);
     }
   }
   solid((x+u)*.5,(z+v)*.5,Math.abs(x-u)+.046,Math.abs(z-v)+.046,.41);
 }
 district.path([at(-1.65,3.11),at(1.65,3.11)],1.28,true);
 const edge=16.86,front=14.64;
 // The long flight descends through a slot. Only its lowest end runs
 // under the pedestrian deck. Leave enough clearance for the avatar.
 for(const s of [-1,1]){
   const hi=edge,lo=.773,u=(hi+lo)*.5*s;
   floor(u,8.424,hi-lo,12.432);
   for(let k=0;k<12;k++){
     const x=s*(1.426+k*1.32);
     piece(x,8.427,.003,1.307,12.424,.008,k%4===2?clad:limestone);
   }
   for(let j=0;j<12;j++)piece(u,2.485+j*1.031,.006,hi-lo,.013,.008,stone);
   fence(edge*s,2.278,edge*s,front-.122);
   fence(edge*s,2.278,s*.862,2.278);
   // Smooth transfer between the street entrance and both wings.
   piece(s*.826,3.104,-.047,.203,1.54,.087,stone);
   fence(s*.81,3.912,s*.81,12.269);
   for(let j=0;j<6;j++){
      const x=s*(1.624+j*2.84);
      piece(x,12.864,-1.74,.47,.76,3.294,clad);
      piece(x,12.957,-.621,.95,.814,.51,deep);
      piece(x,12.963,-.959,.638,.856,.168,limestone);
      piece(x,13.403,-1.42,.056,.038,.902,light);
      beam(at(x,12.866,-1.61),at(x,14.401,-.374),.231,stone);
      piece(x,12.583,-.278,2.889,3.93,.23,deep);
      if(j===5)continue;
      const a=x+1.42*s;
      piece(a,12.541,-1.733,2.85,.169,2.982,ink);
      for(let k=-3;k<=3;k++){
        piece(a+k*.361,12.649,-1.386,.33,.035,.896,k%2===0?glazing:roof);
        piece(a+k*.361,12.674,-.974,.33,.033,.123,warm);
      }
      piece(a,12.728,-1.879,2.771,.337,.1,stone);
      piece(a,12.731,-.829,2.72,.048,.035,light);
   }
   for(const z of [6.91,9.19,11.704]){
     piece(edge*s,z,-1.621,.322,.448,2.994,stone);
     beam(at(edge*s,z,-1.345),at(edge*s,z+.952,-.305),.231,clad);
   }
 }
 floor(0,13.458,1.546,2.364);
 fence(-edge,front-.122,edge,front-.122);
 fence(-.81,12.269,.81,12.269);
 // Short facade above the stair opening. The lettering remains legible
 // from the boat and is separate from the ticket windows upstairs.
 piece(0,14.553,-.466,33.912,.37,.849,deep);
 piece(0,14.748,-.11,33.952,.05,.084,amber);
 piece(0,14.749,-.812,33.952,.056,.053,light);
 for(let j=-11;j<=11;j++){
   const x=j*1.457;
   piece(x,14.749,-.463,1.39,.04,.588,Math.abs(j)>6?clad:roof);
   piece(x+.697,14.785,-.462,.048,.074,.671,brass);
 }
 piece(0,14.804,-.455,12.92,.102,.746,roof);
 sign('洪 崖 洞 客 运 码 头',0,14.862,-.45,9.496,.663,'HONGYADONG    PASSENGER    TERMINAL');
 for(const s of [-1,1]){
   for(let i=0;i<5;i++)piece(s*(5.264+i*.18),14.866,-.471,.09,.044,.434-i*.051,light);
   for(let z=2.18;z<13.1;z+=2.314){
     piece(s*(edge-.384),z,.012,.196,.523,.012,roof);
     piece(s*(edge-.384),z,.024,.062,.49,.014,light);
   }
 }

 function kiosk(x,label,latin){
   const z=5.084;
   solid(x,z,5.186,1.946);
   piece(x,z,.642,5.24,1.927,1.269,roof);
   piece(x,z,.201,5.324,1.994,.351,clad);
   piece(x,z+.997,.413,5.392,.14,.068,brass);
   for(const s of [-1,1]){
     for(let k=-3;k<=3;k++){
       const u=x+k*.708;
       piece(u,z+s*.994,.798,.664,.083,.701,glazing);
       piece(u,z+s*1.04,1.052,.634,.027,.05,warm);
       if(s>0){
         piece(u-.319,z+1.042,.771,.048,.035,.767,brass);
         if(k%2===0){
           piece(u,z+1.058,.617,.248,.026,.288,ivory);
           for(let j=0;j<4;j++)piece(u,z+1.075,.672-.039*j,.173,.012,.017,dark);
         }
       }
     }
     piece(x+2.634*s,z,.794,.07,1.939,.793,ink);
     for(let i=0;i<17;i++)piece(x+2.691*s,z-.878+i*.113,.698,.071,.054,1.197,i%2?clad:teak);
   }
   for(const s of [-1,1]){
     piece(x+2.536*s,z+1.263,.71,.142,.14,1.42,roof);
     piece(x+2.536*s,z+1.341,.784,.028,.026,1.132,amber);
   }
   piece(x,z,1.49,5.837,3.191,.436,roof);
   piece(x,z,1.723,5.977,3.253,.073,dark);
   piece(x,z,1.245,5.779,3.182,.026,light);
   piece(x,z+1.612,1.434,5.936,.067,.343,dark);
   sign(label,x,z+1.655,1.453,2.61,.319,latin);
   for(const s of [-1,1]){
     for(let j=0;j<5;j++)piece(x+s*(1.691+.197*j),z+1.653,1.44,.053,.041,.236,brass);
   }
 }
 kiosk(-11.096,'游船咨询','RIVER CRUISES');
 kiosk(11.096,'游客服务','INFORMATION');
 function planter(u,v,r=1){
   solid(u,v,1.352,.98,.41);
   piece(u,v,.169,1.365,.99,.335,clad);
   piece(u,v,.342,1.46,1.079,.051,limestone);
   piece(u,v,.368,1.376,1.01,.014,earth);
   piece(u,v+.51,.139,1.267,.024,.023,amber);
   for(let j=-2;j<=2;j++)grove(...at(u+j*.23,v+.089*Math.sin(j*5),.472),.344,.327,.417);
   piece(u,v,.918,.073,.084,1.186,bark);
   for(const s of [-1,1]){
      beam(at(u,v,1.03),at(u+s*.427,v+s*.173,1.72),.056,bark);
      grove(...at(u+s*.338,v,1.892-.102*s),r*.74,r*.68,r*.777);
   }
   grove(...at(u,v+.071,2.263),r*.773,r*.761,r*.693);
 }
 const earth=mat('#3b2f26');
 function seat(u,v){
   for(const s of [-1,1]){
     const x=u+s*.334;
     piece(x,v,.082,.044,.216,.147,dark);
     piece(x,v-.124,.218,.044,.047,.23,dark).rotateX(-.136);
     piece(x,v+.014,.19,.049,.254,.036,brass);
   }
   for(let i=0;i<5;i++){
     piece(u,v+.094-i*.044,.162,.951,.036,.031,i%2?teak:rattan);
     if(i<3)piece(u,v-.102-i*.008,.234+i*.057,.951,.035,.047,teak).rotateX(-.136);
   }
   solid(u,v,.94,.267,.419);
   const [x,y,z]=at(u,v);
   seats.push({x,y,z,yaw:phi,place:'洪崖洞码头'});
 }
 for(const s of [-1,1]){
   for(const u of [3.421,9.492,15.279])planter(s*u,10.352,u>6?1.17:.898);
   for(const u of [5.107,7.942,11.087,13.446])seat(s*u,10.632);
   for(const u of [2.198,15.812]){
     const x=s*u;
     piece(x,13.312,.19,.154,.164,.39,roof);
     piece(x,13.312,1.155,.061,.063,1.981,dark);
     piece(x,13.312,2.164,.297,.297,.071,brass);
     piece(x,13.312,2.301,.204,.204,.236,pearl);
     piece(x,13.312,2.452,.346,.346,.069,roof);
     piece(x,13.312,2.509,.203,.215,.073,brass);
     solid(x,13.312,.133,.13);
   }
   for(let i=0;i<15;i++){
     const x=s*(1.196+.964*i);
     piece(x,7.276,.014,.808,.093,.015,brass);
     piece(x,12.61,.014,.793,.054,.013,teak);
     piece(x,12.721,.014,.793,.017,.013,brass);
   }
   for(const u of [4.597,6.617,15.582]){
      const x=s*u,z=3.955;
      piece(x,z,.216,.173,.171,.427,dark);
      piece(x,z,.455,.151,.149,.048,pearl);
      piece(x,z,.481,.186,.192,.028,brass);
      solid(x,z,.168,.168,.46);
   }
 }
}
