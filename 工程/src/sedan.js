import {channel} from './texture-packing.js';

// The four-door shares the GT's tyre and paint shader, but has its own
// wheelbase, roof, rear deck, lamps, waist line and taxi equipment.
const BODY=0,GLASS=1,BLACK=2,CHROME=3,RED=5,LIGHT=6,MESH=7,FLASH=8,BRAKE=9,PLATE=10,BACK=11,SMOKE=12,SIGN=16,DOOR=17,SWING=32;
const pi=Math.PI,sides=[-1,1],mix=(a,b,v)=>a+(b-a)*v;
export function lettering(){
 const canvas=document.createElement('canvas');canvas.width=192;canvas.height=144;
 const c=canvas.getContext('2d',{willReadFrequently:true});
 c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';
 c.font='900 53px Arial, sans-serif';c.fillText('T A X I',96,26,178);
 c.font='900 40px "PingFang SC", "Microsoft Yahei", sans-serif';
 c.fillText('空车',48,73,83);c.fillText('载客',144,73,83);
 c.font='900 41px "PingFang SC", "Microsoft Yahei", sans-serif';c.fillText('山城出租',96,121,184);
 const bitmap=c.getImageData(0,0,192,144).data,alpha=new Uint8Array(bitmap.length/4);
 for(let i=0;i<alpha.length;i++)alpha[i]=bitmap[4*i+3];
 canvas.width=canvas.height=0;
 return channel(alpha,192,144);
}
export const decals=`
   else if(id==16){
     vec2 uv=vec2(local.x/.63,(1.659-local.y)/.183)+.5;
     bool front=local.z>-.21;
     if(front)uv.x=1.-uv.x;
     vec2 tile=vec2(uv.x,(uv.y+.005)/3.);
     if(!front)tile=vec2((uv.x+fare)*.5,(uv.y+1.)/3.);
     float text=texture2D(cabSign,tile).r;
     vec3 lcd=mix(vec3(.055,1.6,.47),vec3(2.15,.18,.015),fare);
     c=front?mix(vec3(1.62,1.58,1.32),vec3(.02,.033,.041),text)
         :mix(vec3(.002,.009,.012),lcd,text*1.45);
     c*=1.19-.47*day;
   }else if(id==17){
     vec2 uv=vec2((local.z-.481)*sign(local.x)/.62,(.586-local.y)/.15)+.5;
     float text=texture2D(cabSign,vec2(uv.x,(uv.y+2.)/3.)).r;
     c=mix(finishColor(0,N,v,r,edge,ao),vec3(.015,.031,.044),text);
   }
`;
export function sedan({patch,block,bar,mesh},material){
 const hubs=[-1.376,1.346];
 // Longitudinal section heights measured at the belt and centre line.
 const rows=[
  [-2.323,.705,.86,.915],[-2.256,.844,.921,.954],[-2.115,.935,.963,.977],[-1.71,.951,.997,1.006],
  [-1.35,.955,.987,.994],[-.84,.934,.968,.98],[-.14,.922,.945,.968],[.75,.925,.923,.944],
  [1.13,.947,.903,.929],[1.464,.951,.882,.882],[1.92,.907,.811,.797],[2.148,.819,.727,.719],[2.261,.646,.641,.682]
 ];
 function section(z,k){
   let i=1;
   while(i<rows.length-1&&rows[i][0]<z)i++;
   const a=rows[i-1],b=rows[i],p=rows[Math.max(0,i-2)],q=rows[Math.min(rows.length-1,i+1)];
   const length=b[0]-a[0],u=Math.max(0,Math.min(1,(z-a[0])/length));
   const A=(b[k]-p[k])/(b[0]-p[0])*length,B=(q[k]-a[k])/(q[0]-a[0])*length;
   return mix(a[k],b[k],u*u*(3-2*u))+u*(1-u)*mix(A,-B,u);
 }
 const wide=z=>section(z,1),high=z=>section(z,2);
 const crown=(t,z)=>[t*wide(z),mix(section(z,3),high(z),t*t)-.034*t**12+.01*Math.exp(-((Math.abs(t)-.68)**2)*90),z];
 const flank=(s,y,z,bias=0)=>{
    const d=high(z)-y;
    const f=.026*Math.sin(d*6.5)-.061*d*d+.018*Math.exp(-((d-.15)**2)*120);
    return [s*(wide(z)+f+bias),y,z];
 };
 const along=u=>mix(-2.323,2.261,u);
 // Separate the passenger compartment from the bonnet and luggage shelf.
 for(const [a,b,n] of [[-2.323,-1.73,6],[1.088,2.261,12]])
   patch(BODY,18,n,(u,v)=>crown(u*2-1,mix(a,b,v)));
 block(BLACK,0,.156,0,1.56,.092,4.38);
 block(BLACK,0,.259,-.19,1.79,.084,2.74);
 block(BLACK,0,.607,-.703,1.568,.248,.44);
 block(BLACK,0,.88,-.944,1.522,.598,.173);
 block(BLACK,0,.673,.227,1.515,.791,.244);
 for(const side of sides){
   const edge=(y,z,d)=>flank(side,y,z,d);
   // A real rear door aperture. One spare bit in the finish ID rotates
   // the skin, rubber surround, glazing, pull and inner lining together.
   const rear=v=>-.94-.099*v*v,front=v=>-.148+.031*Math.sin(v*pi);
   const panel=(u,v,bias=.0)=>{
     const z=mix(rear(v),front(v),u);
     return edge(mix(.264,high(z)-.031,v),z,bias);
   };
   for(const d of sides){
     patch(BODY,d===1?46:28,9,(u,v)=>{
       const z=d<0?mix(-2.323,rear(v),u):mix(front(v),2.261,u);
       const a=Math.min(Math.abs(z-hubs[0]),Math.abs(z-hubs[1]));
       const base=a<.4?.346+Math.sqrt(.4*.4-a*a):.164;
       return edge(mix(base,high(z)-.031,v),z);
     });
   }
   patch(BODY+SWING,10,9,(u,v)=>panel(u,v));
   patch(BLACK+SWING,6,4,(u,v)=>panel(u,v,-.073));
   for(const k of [0,1]){
     patch(BLACK+SWING,9,1,(u,v)=>panel(k,u,-.074*v));
     patch(BODY+SWING,9,1,(u,v)=>panel(u,k,-.074*v));
     patch(BLACK,9,1,(u,v)=>panel(k,u,-.182*v-.009));
   }
   bar(CHROME+SWING,panel(.42,.587,-.094),panel(.76,.605,-.094),.04);
   block(BLACK+SWING,side*.842,.557,-.557,.125,.08,.47);
   block(RED+SWING,side*.875,.396,-.948,.083,.039,.022);
   patch(BODY,8,1,(u,v)=>edge(.158+.11*v,-.942+.834*u));
   for(const hub of hubs){
     const rim=(u,v,w)=>{
       const a=pi*u;
       return edge(.341+Math.sin(a)*(.401+v*.024),hub+Math.cos(a)*(.401+v*.024),w);
     };
     patch(BLACK,20,1,(u,v)=>rim(u,0,.012-v*.21));
     patch(BODY,20,1,(u,v)=>rim(u,v,.015*(1-v)));
   }
   // Raised sill, two stamped door shuts, pulls and straight bodyside crease.
   patch(BLACK,16,1,(u,v)=>edge(.181+v*.09,1.92*u-.966,.027));
   patch(CHROME,16,1,(u,v)=>edge(.26+v*.011,1.93*u-.97,.031));
   patch(DOOR,10,3,(u,v)=>edge(.586+(v-.5)*.15,.481+(u-.5)*.62,.012));
   for(const z of [-1.069,-.142,.977]){
     patch(BLACK,1,9,(u,v)=>{
       const h=mix(.267,high(z)-.034,v);
       const r=z< -1?rear(v):z<0?front(v):z+.044*Math.sin(v*pi);
       return edge(h,r+.009*u,.012);
     });
   }
   for(const z of [-.93,.026]){
     bar(BLACK+(z<0?SWING:0),edge(.797,z,.018),edge(.795,z+.175,.018),.044,.041);
     bar(CHROME+(z<0?SWING:0),edge(.801,z,.036),edge(.8,z+.178,.036),.027,.028);
   }
   bar(BLACK,[side*.815,1.006,.783],[side*1.039,1.056,.691],.083);
   block(BLACK,side*1.035,1.076,.677,.213,.106,.152);
   block(BODY,side*1.037,1.119,.684,.211,.069,.147);
   block(CHROME,side*1.038,1.077,.596,.173,.069,.012);
   block(FLASH,side*1.14,1.094,.688,.012,.021,.112);
 }
 const canopy=[
   [-1.734,.708, .985],[-1.037,.65,1.416],[-.745,.653,1.461],[-.18,.656,1.476],
   [.288,.667,1.443],[.48,.691,1.364],[1.122,.802,.895]
 ];
 for(let i=1;i<canopy.length;i++){
   const a=canopy[i-1],b=canopy[i],z=v=>mix(a[0],b[0],v);
   const top=(u,v)=>[u*mix(a[1],b[1],v),mix(a[2],b[2],v)+.059*(1-u*u)+.009*Math.sin(pi*v),z(v)];
   patch(i===1||i===6?GLASS:BODY,14,5,(u,v)=>top(u*2-1,v));
   for(const side of sides){
     const sill=v=>[side*(wide(z(v))-.063),high(z(v))-.006,z(v)];
     const window=(u,v)=>sill(v).map((k,j)=>mix(k,top(side,v)[j],u));
     const moving=i===2||i===3?SWING:0;
     patch((i===1?BODY:GLASS)+moving,3,2,window);
     if(moving){
       bar(BLACK+SWING,window(.96,0),window(.96,1),.049,.044);
       if(i===3)bar(BLACK+SWING,window(0,.98),window(1,.98),.057);
     }
     bar(BODY,top(side,0),top(side,1),.069,.066);
     bar(BLACK+moving,sill(0),sill(1),.069,.052);bar(CHROME+moving,window(.07,0),window(.07,1),.019,.016);
     if(i===2||i===4)bar(BLACK+moving,...[0,1].map(u=>window(u,0)),i===2?.079:.094);
   }
 }
 // Tail and nose follow different convex profiles. Keep panel offsets
 // explicit so lens, chrome and plate never occupy the same depth.
 function cap(d,x,y,bias=0){
   const k=Math.abs(x)/.94;
   return [x,y,d*((d<0?2.351:2.3)-.087*k**3-.182*k**9+.048*Math.cos((y-.424)*6)+bias)];
 }
 for(const d of sides){
   const h=d===1?.708:.971;
   patch(BODY,34,8,(u,v)=>cap(d,(u-.5)*1.87,.177+v*(h-.177)-.024*(u*2-1)**4));
   patch(BLACK,34,2,(u,v)=>cap(d,(u-.5)*1.859,.152+.107*v,.011));
   patch(BLACK,14,1,(u,v)=>cap(d,(u-.5)*.514,.49+(v-.5)*.176,.016));
   patch(PLATE,10,1,(u,v)=>cap(d,(u-.5)*.465,.49+(v-.5)*.141,.023));
 }
 patch(CHROME,24,1,(u,v)=>cap(-1,(u-.5)*1.136,.675+v*.026,.021));
 patch(BLACK,20,1,(u,v)=>cap(-1,(u-.5)*1.035,.66+v*.012,.022));
 patch(MESH,20,2,(u,v)=>cap(1,(u-.5)*1.21,.285+.122*v,.019));
 patch(MESH,18,1,(u,v)=>cap(1,(u-.5)*.952,.566+.141*v,.025));
 for(const y of [.59,.637,.681])patch(CHROME,18,1,(u,v)=>cap(1,(u-.5)*.986,y+.012*v,.034));
 for(const s of sides){
   const lamp=(kind,d,x0,x1,y,b,offset=.03)=>patch(kind,15,2,(u,v)=>cap(d,s*mix(x0,x1,u),y+b*v+.046*u*u,offset));
   lamp(SMOKE,-1,.431,.923,.634,.19);
   lamp(RED,-1,.45,.917,.758,.058,.039);
   lamp(RED,-1,.735,.908,.661,.079,.043);
   lamp(RED,-1,.458,.702,.652,.017,.045);
   lamp(BACK,-1,.457,.66,.685,.05,.047);
   lamp(FLASH,-1,.668,.765,.699,.045,.049);
   lamp(BRAKE,-1,.632,.816,.297,.044);
   lamp(BLACK,1,.49,.904,.537,.16);
   lamp(LIGHT,1,.49,.875,.657,.021,.041);
   lamp(LIGHT,1,.536,.684,.577,.062,.044);
   lamp(FLASH,1,.825,.892,.586,.046,.043);
   lamp(BLACK,1,.685,.827,.276,.091);
   lamp(CHROME,1,.701,.813,.306,.034,.041);
   for(const v of [.224,.789]){
     const p=cap(-1,s*v,.349,.014);
     bar(BLACK,p,[p[0],p[1],p[2]-.008],.026,.026,8);
   }
 }
 block(BRAKE,0,1.091,-1.702,.427,.026,.052);
 block(CHROME,0,.783,-2.381,.093,.043,.012);
 // Illuminated roof box with a separate meter display towards the rear.
 block(BLACK,0,1.543,-.21,.841,.057,.318);
 block(BODY,0,1.649,-.21,.743,.202,.271);
 for(const side of sides){
   block(BLACK,0,1.657,-.21+side*.138,.679,.19,.015);
   patch(SIGN,1,1,(u,v)=>[(u-.5)*.63,1.659+(v-.5)*.183,-.21+side*.15]);
 }
 return mesh(material);
}
