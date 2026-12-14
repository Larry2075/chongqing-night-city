import * as T from 'three';
import {instrumentMap,instrumentLegend,legendCode} from './instruments.js';

// An original roadster in metres. Z points to the front contact patch,
// X to the throttle. The car shader and plate atlas serve both vehicles.
const BODY=0,GLASS=1,BLACK=2,SILVER=3,RUBBER=4,TAIL=5,LED=6,GRILL=7,
      TURN=8,BRAKE=9,TINT=23,MIRROR=24,WEAVE=13,DISC=14,RED=15,
      PLATE=18,BRASS=19,TYRE=20,LEATHER=21,PALE=22;
const {PI,sin,cos,abs,pow}=Math,tau=2*PI,R=.317,axle=.732;
const sides=[-1,1],lerp=(a,b,t)=>a+t*(b-a);
export const bikeDecals=`
   else if(id==24){
     float side=sign(local.x);
     vec2 uv=(local.xy-vec2(.438*side,1.294))/vec2(.103,.05);
     vec2 f=carMotion.xy;
     vec2 dir=vec2(f.y,-f.x)*(.236*side+.487*uv.x)-f;
     vec3 ray=normalize(vec3(dir.x,.219*uv.y-.044,dir.y));
     vec4 hit=textureCube(reflection,ray)*reflectCity;
     vec3 env=mix(day>.5?daylightSky(ray):reflectedSky(ray),hit.rgb,hit.a);
     float edge=max(abs(uv.x),abs(uv.y));
     c=(env*vec3(.594,.748,.829)+.029)*(1.-.597*smoothstep(.8,1.,edge));
   }else if(id==23){
     vec3 env=day>.5?panorama(r):reflectedSky(r);
     float i=pow(1.-abs(dot(N,v)),3.2);
     c=vec3(.006,.014,.02)+env*vec3(.147,.216,.243)*(.68+2.23*i);
     c+=vec3(.108,.081,.053)*pow(max(.0,dot(sun,r)),126.)*day;
   }else if(id==18){
     vec2 uv=vec2(local.x/.266,(local.y-.597)/.088)+.5;
     c=texture2D(numberPlate,clamp(uv,.0,1.)).rgb*(.91+.41*day);
   }else if(id==19){
     c=vec3(.51,.281,.064)*(.32+.67*key+.41*sky+.52*edge)
       +vec3(.287,.127,.026)*pow(1.-abs(dot(v,N)),2.);
   }else if(id==20){
     float t=atan(local.z,local.y)*7.64;
     float tread=step(.364,fract(t+abs(local.x)*13.))*step(.3,length(local.yz));
     float ridges=step(.905,fract(length(local.yz)*115.));
     c=vec3(.019,.02,.024)*(.61+.39*key+.89*sky+.44*edge)*(.591+tread*.377+ridges*.159);
   }else if(id==21){
     float grain=hash(floor(local.xz*486.+local.y*287.));
     c=vec3(.022,.023,.027)*(.49+.343*key+.39*grain+.587*sky+.964*edge);
   }else if(id==22)c=vec3(.723,.658,.53)*(.62+.38*sky+.31*key);
`;

function tools(b){
 const {block,patch,bar}=b;
 // Rounded panels run from one shaped cross-section to the next.
 function loft(id,rows,n=12,power=.741){
   const shape=x=>Math.sign(x)*pow(abs(x),power);
   patch(id,n,rows.length-1,(u,v,i,j)=>{
     const [z,w,lo,hi,x=0]=rows[j],a=u*tau;
     return [x+w*shape(cos(a)),(lo+hi)*.5+(hi-lo)*.5*shape(sin(a)),z];
   });
 }
 function bean(id,x,y,z,w,h,d,n=10,m=5){
   patch(id,n,m,(u,v)=>[x+w*cos(tau*u)*sin(PI*v),y+h*sin(tau*u)*sin(PI*v),z-d*cos(PI*v)]);
 }
 function cap(id,x,y,z,rx,ry,rz,n=16){
   patch(id,n,1,(u,v)=>[x+rx*cos(tau*u)*v,y+ry*sin(tau*u)*v,z+rz*sin(tau*u)*v]);
 }
 function pipe(id,points,size,segments=6){
   for(let i=1;i<points.length;i++)bar(id,points[i-1],points[i],size,size,segments);
 }
 function sector(id,x,span,y,z,w,r0,r1,a,b,n=18){
   const r=(i,j)=>[x+i*w*.5,lerp(r0,r1,j)];
   const profile=[r(-1,0),r(-1,1),r(0,1.09),r(1,1),r(1,0)];
   patch(id,n,4,(u,v,i,j)=>{
     const [h,q]=profile[j],t=lerp(a,b,u);
     return [h,y+cos(t)*q,z+sin(t)*q*span];
   });
 }
 return {block,patch,bar,bean,loft,cap,pipe,sector};
}

function rim(b,material){
 const {patch,bar}=b;
 const tube=(id,edges,n=30)=>patch(id,n,edges.length-1,(u,v,i,j)=>{
   const [x,r]=edges[j];return [x,cos(tau*u)*r,sin(tau*u)*r];
 });
 tube(TYRE,[[-.058,.222],[-.079,.26],[-.075,.298],[-.044,.312],[0,R],[.044,.312],[.075,.298],[.079,.26],[.058,.222]],36);
 tube(BLACK,[[-.068,.23],[-.066,.203],[.066,.203],[.068,.23]]);
 for(const s of sides){
   tube(BRASS,[[.068*s,.228],[.071*s,.219]]);
   tube(DISC,[[.072*s,.131],[.072*s,.091]],24);
   tube(BLACK,[[.077*s,.054],[.077*s,.032]]);
 }
 tube(SILVER,[[-.081,.037],[.081,.037]],12);
 tube(BLACK,[[-.062,.059],[.062,.059]],12);
 for(let j=0;j<6;j++){
   const t=j*tau/6;
   const spoke=(a,r,d=0)=>[d,cos(a)*r,sin(a)*r];
   for(const s of sides)bar(WEAVE,spoke(t,.036),spoke(t+.228*s,.22,s*.033),.028,.047,4);
   bar(SILVER,spoke(t,.03,.072),spoke(t+.17,.114,.072),.015,.023,4);
   bar(SILVER,spoke(t,.03,-.072),spoke(t+.17,.114,-.072),.015,.023,4);
 }
 return b.mesh(material);
}
function fairing(b,material){
 const {bar,loft,block,bean,sector,pipe,patch}=tools(b);
 // Painted fuel tank with a recessed knee pocket in its lower flank.
 loft(BODY,[[-.135,.064,.633,.739],[-.048,.124,.56,.831],[.067,.154,.563,.939],
   [.178,.228,.586,.976],[.283,.259,.638,.984],[.384,.219,.673,.942],
   [.45,.113,.772,.896],[.42,.028,.819,.827]],18,.695);
 loft(WEAVE,[[-.1,.014,.806,.812],[.067,.062,.92,.943],[.209,.073,.959,.993],[.322,.069,.949,.976],[.421,.026,.886,.921]],8,.473);
 bean(SILVER,0,.993,.19,.066,.009,.061,14,3);bean(BLACK,0,1.001,.19,.05,.006,.045,12,3);
 bar(SILVER,[-.023,1.005,.179],[.023,1.005,.179],.01);
 // Cast crankcase, radiator, parallel cylinders and the belly pan.
 loft(BLACK,[[-.404,.083,.276,.459],[-.218,.161,.217,.628],[.113,.173,.193,.702],
   [.319,.169,.236,.692],[.383,.121,.323,.571]],12,.422);
 loft(WEAVE,[[-.221,.103,.207,.24],[.118,.185,.151,.244],[.272,.182,.194,.296],[.367,.108,.306,.34]],10,.518);
 block(GRILL,0,.552,.364,.354,.296,.058);
 block(BLACK,0,.625,.365,.369,.06,.069);
 for(const s of sides){
   const v=(x,y,z)=>[s*x,y,z],pole=(c,a,b,d,n=6)=>bar(c,v(...a),v(...b),d,d,n);
   pole(WEAVE,[.148,.363,-.239],[.164,.304,-.732],.101);
   pole(BLACK,[.147,.423,-.311],[.137,.38,-.688],.043);
   pole(SILVER,[.109,.597,-.237],[.12,.32,-.529],.061);
   for(let j=0;j<6;j++)pole(j%2?RED:BRAKE,[.109,.596-.027*j,-.24-.0314*j],[.108,.573-.027*j,-.26-.0314*j],.092,8);
   pole(WEAVE,[.133,.411,-.186],[.165,.583,.222],.052);
   pole(BLACK,[.148,.433,-.178],[.173,.658,-.002],.049);
   pole(BLACK,[.12,.41,-.214],[.149,.677,-.377],.048);
   pole(SILVER,[.101,.478,.307],[.109,.304,.314],.079);
   pipe(SILVER,[v(.107,.511,.337),v(.118,.392,.361),v(.128,.279,.311),v(.139,.198,.099),v(.146,.23,-.257)],.045);
   for(let j=0;j<5;j++)block(j%3?DISC:BLACK,.152*s,.489+j*.026,.182,.083,.011,.18);
   for(const [x,r,c] of [[.151,.139,DISC],[.188,.122,BLACK],[.206,.087,DISC],[.211,.046,SILVER]]){
      pole(c,[x-.025,.386,-.02],[x,.386,-.02],r*2,14);
      patch(c,14,1,(u,t)=>v(x,.386+cos(tau*u)*r*t,-.02+sin(tau*u)*r*t));
   }
   for(let k=0;k<5;k++){
      const a=k*tau/5;bean(SILVER,s*.209,.386+.093*cos(a),-.02+.093*sin(a),.009,.009,.009,6,2);
   }
   // Heel plates and knurled rider/passenger pegs.
   pole(SILVER,[.157,.447,-.158],[.202,.314,-.175],.052);
   pole(RUBBER,[.18,.314,-.172],[.283,.314,-.172],.038);
   pole(SILVER,[.108,.604,-.465],[.212,.483,-.51],.036);
   pole(BLACK,[.207,.476,-.51],[.264,.476,-.51],.031);
   // Forward cowls, tank graphics and louvred side vents.
   const skin=(c,rows)=>loft(c,rows.map(([z,x,h,w,t])=>[z,w,h,h+t,x*s]),8,.529);
   skin(BODY,[[.014,.144,.663,.017,.109],[.229,.221,.561,.044,.253],[.38,.208,.519,.045,.278],[.485,.167,.576,.011,.128]]);
   skin(GRILL,[[.189,.238,.674,.008,.018],[.307,.266,.612,.009,.111],[.43,.209,.594,.007,.088]]);
   pole(PALE,[.243,.825,.162],[.265,.784,.311],.016);
   pole(BRASS,[.268,.758,.268],[.23,.732,.41],.013);
 }

 // Swept exhaust with its own heat shield and cut tip.
 pipe(DISC,[[.12,.246,-.153],[.193,.237,-.314],[.227,.293,-.47]],.064);
 bar(WEAVE,[.227,.269,-.39],[.256,.401,-.773],.131,.139,10);
 bar(SILVER,[.257,.397,-.741],[.26,.418,-.808],.136,.14,10);
 bean(BLACK,.26,.418,-.807,.061,.061,.019);
 bar(DISC,[-.119,.314,-.74],[-.119,.413,-.166],.038);
 bar(BLACK,[-.132,.28,-.744],[-.132,.24,-.007],.022);
 block(RED,-.102,.376,-.61,.039,.135,.068);
 // Twin-level saddle, grab rails and the split tail.
 loft(BODY,[[-.926,.02,.894,.922],[-.839,.138,.792,.931],[-.608,.181,.731,.882],
   [-.427,.173,.663,.821],[-.238,.175,.486,.788],[-.048,.124,.593,.793]],14,.616);
 loft(LEATHER,[[-.849,.082,.917,.95],[-.761,.152,.898,.977],[-.547,.161,.837,.923],
   [-.402,.154,.796,.878],[-.33,.162,.777,.825],[-.172,.14,.748,.799],[-.027,.088,.759,.844]],16,.639);
 loft(WEAVE,[[-.965,.035,.842,.91],[-.911,.151,.832,.923],[-.798,.154,.764,.862]],10,.52);
 for(const s of sides){
   bar(SILVER,[s*.138,.873,-.555],[s*.177,.937,-.84],.026);
   bar(BLACK,[s*.157,.929,-.857],[s*.104,.907,-.91],.024);
   bar(TAIL,[.003*s,.848,-.96],[.142*s,.899,-.921],.023,.028,6);
   bar(TAIL,[.02*s,.875,-.971],[.104*s,.9,-.946],.019);
   bar(BLACK,[0,.744,-.986],[s*.209,.736,-.986],.022);
   bean(TURN,s*.207,.736,-.996,.057,.015,.029,8,3);
 }
 block(BRAKE,0,.84,-.941,.084,.052,.043);
 bar(BLACK,[0,.808,-.841],[0,.61,-1.054],.046);
 block(BLACK,0,.592,-1.049,.296,.127,.037);
 block(LED,0,.661,-1.074,.092,.008,.021);
 block(PLATE,0,.597,-1.071,.266,.088,.012);
 sector(BLACK,0,1,R,-axle,.189,.342,.352,-.926,.783);
 return b.mesh(material);
}
const pivot=new T.Vector3(0,.97,.412),rake=new T.Vector3(0,1,-.416).normalize();
function steering(b,material){
 const {bar,bean,loft,block,pipe,sector,patch}=tools(b);
 for(const s of sides){
   const stick=(id,x,y,z,u,v,w,size,n=7)=>bar(id,[x*s,y,z],[u*s,v,w],size,size,n);
   stick(SILVER,.114,R,axle,.114,.825,.509,.046);
   stick(BRASS,.114,.621,.598,.114,1.027,.409,.068,10);
   for(const y of [.611,.781,.975])stick(BLACK,.114,y,.86-y*.44,.114,y+.031,.849-y*.44,.079);
   stick(DISC,.114,R,axle,.114,.457,.667,.067);
   bean(BLACK,.113*s,R,axle,.031,.041,.041,8);
   stick(RED,.09,.363,.629,.09,.276,.601,.061);
   stick(SILVER,.122,.468,.679,.086,.625,.739,.026);
   stick(BLACK,.141,.79,.61,.261,.861,.539,.025);
   bean(TURN,.251*s,.862,.555,.049,.013,.027,8,3);
   // Narrow running lights wrap the dark headlamp nacelle.
   stick(LED,.019,.776,.797,.153,.887,.749,.029);
   stick(LED,.148,.885,.752,.183,.95,.661,.024);
   stick(LED,.071,.849,.806,.109,.9,.775,.019);
   stick(BODY,.101,.724,.712,.19,.925,.581,.065);
   // Bar bends, swept levers, switchgear, twin mirrors.
   pipe(SILVER,[[0,1.043,.388],[s*.102,1.044,.373],[s*.184,1.126,.329],[s*.378,1.12,.271]],.028);
   stick(RUBBER,.248,1.125,.31,.392,1.119,.269,.046,9);
   stick(SILVER,.39,1.119,.268,.408,1.119,.263,.039);
   block(BLACK,.227*s,1.124,.315,.072,.07,.082);
   block(s>0?RED:BLACK,.232*s,1.129,.267,.037,.021,.019);
   stick(SILVER,.214,1.132,.369,.327,1.117,.37,.015);
   stick(SILVER,.328,1.117,.37,.4,1.11,.324,.014);
   bean(SILVER,s*.401,1.112,.326,.012,.012,.012,7,3);
   stick(BLACK,.204,1.158,.306,.238,1.221,.323,.02);
   stick(SILVER,.238,1.221,.323,.401,1.261,.325,.015);
   loft(BLACK,[[.262,.048,1.257,1.34,s*.438],[.28,.119,1.232,1.354,s*.435],[.321,.113,1.232,1.354,s*.43],[.364,.064,1.253,1.336,s*.406]],12,.68);
   loft(WEAVE,[[.251,.103,1.242,1.346,s*.438],[.264,.114,1.237,1.351,s*.435],[.275,.1,1.243,1.346,s*.435]],20,.671);
   patch(MIRROR,20,2,(u,v)=>{
     const c=cos(u*tau),r=sin(u*tau);
     const bend=x=>v*Math.sign(x)*pow(abs(x),.696);
     return [s*.438+.105*bend(c),1.294+.053*bend(r),.248+.006*v];
   });
   bean(BLACK,s*.405,1.293,.356,.064,.038,.023);
   pipe(BLACK,[[.195*s,1.128,.301],[.211*s,.998,.496],[.119*s,.77,.471],[.097*s,.429,.6]],.009);
 }
 sector(BODY,0,1,R,axle,.17,.332,.35,-.818,.784);
 sector(BLACK,0,1,R,axle,.165,.327,.34,-1.321,-.804);
 loft(BLACK,[[.45,.111,.777,1.018],[.555,.179,.734,1.094],[.694,.173,.727,1.015],[.798,.069,.751,.913]],12,.673);
 bean(TINT,0,.858,.763,.132,.097,.057,10);
 bean(LED,0,.829,.815,.072,.016,.012,10,3);
 for(let j=0;j<3;j++)block(GRILL,0,.953+j*.033,.748-j*.035,.17,.021,.031);
 block(DISC,0,.795,.52,.292,.058,.084);
 block(BLACK,0,.986,.434,.31,.061,.137);
 for(const s of sides){
   block(SILVER,s*.073,1.027,.39,.046,.067,.052);
   bean(BRASS,s*.119,1.032,.396,.035,.011,.037,8,3);
 }
 // Short smoke deflector, curved around the display.
 patch(TINT,12,3,(u,v)=>{
   const t=2*u-1;
   return [t*(.176+.039*v),.976+v*(.257-.053*t*t),.741-.17*v-.082*t*t];
 });
 return b.mesh(material);
}

function gloves(b,material){
 const {bean,bar}=tools(b);
 for(const s of sides){
   bean(LEATHER,s*.322,1.13,.257,.061,.047,.067,10);
   bean(WEAVE,s*.323,1.163,.276,.05,.019,.049,9);
   bean(LEATHER,s*.282,1.112,.281,.032,.036,.049,8);
   for(let i=0;i<4;i++){
     const a=s*(.287+i*.023);
     bar(LEATHER,[a,1.155,.285],[a,1.14,.321],.025);
     bar(LEATHER,[a,1.14,.321],[a,1.097,.322],.022);
     bean(i===0?PALE:BLACK,a,1.169,.309,.009,.007,.013,7,2);
   }
   bean(BRASS,s*.35,1.17,.263,.004,.004,.021,6,2);
 }
 return b.mesh(material);
}
function helmet(b,material){
 const {bean,loft,bar,block,patch}=tools(b);
 loft(PALE,[[-.118,.03,.176,.264],[-.084,.105,.073,.312],[-.008,.129,.048,.346],[.054,.133,.061,.35],
   [.116,.108,.06,.333],[.172,.054,.078,.249],[.186,.017,.112,.148]],18,.81);
 loft(BLACK,[[-.091,.065,.046,.091],[.017,.126,.042,.113],[.112,.112,.046,.112],[.187,.033,.067,.151]],14,.704);
 patch(TINT,18,6,(u,v)=>{
   const t=(2*u-1)*1.748;
   return [sin(t)*(.135-.01*Math.abs(v-.39)),.141+v*.133+.038*t*t/2,.049+cos(t)*(.14-.013*(v-.54)**2)];
 });
 for(const s of sides){
   bean(BLACK,s*.128,.214,.028,.014,.046,.048,10);
   bean(SILVER,s*.14,.213,.032,.008,.022,.022,8);
   bar(BLACK,[s*.123,.113,.073],[s*.061,.101,.174],.021);
   bar(BODY,[s*.052,.304,-.083],[s*.057,.352,.057],.027);
   bar(BLACK,[s*.023,.307,-.079],[s*.026,.352,.043],.009);
   bar(BODY,[s*.056,.303,-.086],[s*.052,.104,-.108],.023);
 }
 block(BLACK,0,.181,-.12,.118,.038,.012);
 block(PALE,0,.184,-.129,.064,.011,.009);
 block(BLACK,0,.11,.18,.07,.038,.019);
 return b.mesh(material);
}


function cluster(canvas){
 const read={value:new T.Vector4()},navigation={value:instrumentMap(canvas)};
 const material=new T.ShaderMaterial({
   uniforms:{read,navigation,legend:{value:instrumentLegend()}},side:T.DoubleSide,
   vertexShader:`varying vec2 q;
     void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform vec4 read;
     uniform sampler2D navigation,legend;varying vec2 q;
     ${legendCode}
     void main(){
       vec2 f=q-.5;float inset=length(max(abs(f)-vec2(.439,.397),vec2(0.)));
       if(inset>.099)discard;
       vec3 tint=vec3(.039,.81,.684),hot=vec3(1.,.194,.043),paper=vec3(.767,.923,1.);
       vec3 c=vec3(.004,.012,.016);
       if(inset>.075)c=vec3(.031,.036,.037);
       if(read.w<.5){
         vec2 map=(q-vec2(.63,.143))/vec2(.303,.701);
         if(all(greaterThan(map,vec2(0.)))&&all(lessThan(map,vec2(1.)))){
           vec2 st=(map-.5)*vec2(.456,.845)+.5;
           c=texture2D(navigation,st).rgb*1.31;
           c+=vec3(.012,.035,.042);
         }
         float v=read.x;
         vec2 digit=(q-vec2(.32,.47))/vec2(.137,.348);
         float text=v>99.?glyph(digit+vec2(.813,0.),1.):0.;
         text+=v>9.?glyph(digit+vec2(v>=100.?0.:.412,0.),mod(floor(v*.1),10.)):0.;
         text+=glyph(digit-vec2(v>=100.?.813:v>9.?.412:0.,0.),mod(v,10.));
         text+=label((q-vec2(.313,.221))/vec2(.183,.09),42.,67.);
         c+=paper*text*1.391;
         float gear=glyph((q-vec2(.54,.44))/vec2(.087,.176),read.z);
         c+=tint*(gear*1.83+.137*step(abs(q.x-.541),.043)*step(abs(q.y-.44),.112));
         vec2 a=(q-vec2(.084,.677))/vec2(.49,.156);
         float top=.39+.55*sqrt(max(.0,a.x));
         if(a.x>.0&&a.x<1.&&a.y>.13&&a.y<top&&fract(a.x*23.)<.79)
            c+=(a.x>.81?hot:tint)*(a.x<read.y?1.61:.185);
       }
       gl_FragColor=vec4(c,1.);
     }`
 });
 const panel=new T.Mesh(new T.PlaneGeometry(.342,.147),material);
 panel.rotation.x=.632;
 // Plane faces the rider at an upward angle.
 return {panel,update(m,inside,stand){
   const v=abs(m.speed);
   read.value.set(Math.round(v*3.6),Math.min(1,.16+v*.021+.107*m.boost),v<.09?10:m.gear<0?11:m.gear,+stand);
   if(inside)navigation.value.needsUpdate=true;
 }};
}

export function buildBike(builder,material,canvas){
 const frame=new T.Group(),fork=new T.Group();
 const back=rim(builder(),material),front=back.clone();
 back.position.set(0,R,-axle);
 front.position.set(0,R,axle);front.scale.x*=.824;
 const cap=helmet(builder(),material),hands=gloves(builder(),material);
 const body=fairing(builder(),material),head=steering(builder(),material);
 const dash=cluster(canvas);
 const stand=new T.Group();
 const b=builder();
 b.bar(BLACK,[-.144,.308,-.219],[-.392,-.04,-.268],.028);
 b.block(SILVER,-.39,-.042,-.268,.081,.015,.088);
 stand.add(b.mesh(material));
 const t=builder();
 for(const side of sides)t.bar(BLACK,[side*.127,1.022,.421],[side*.125,1.115,.463],.024);
 t.block(WEAVE,0,1.105,.499,.318,.09,.047);
 const angle=.632;
 // Follow the screen angle so the housing stays behind the readout
 // when seen from above, behind and at full lock.
 t.patch(LEATHER,28,4,(u,v,i,j)=>{
    const [w,h,z]=[[0,0,.002],[.169,.073,.003],[.176,.079,.011],[.169,.077,.048],[0,0,.067]][j];
    const arc=a=>Math.sign(a)*pow(abs(a),.326);
    const x=w*arc(cos(u*tau)),y=h*arc(sin(u*tau));
    return [x,1.195+y*cos(angle)-z*sin(angle),.447+y*sin(angle)+z*cos(angle)];
 });
 dash.panel.position.set(0,1.195,.447);
 fork.add(head,front,hands,dash.panel,t.mesh(material));
 frame.add(body,back,cap,fork,stand);
 // Rolling under braking, lean and steering must leave the rubber on
 // the ground. Project the rounded tread section onto the road normal
 // in each hub's own frame. The fork and rear spring take up the motion.
 const up=new T.Vector3(),inverse=new T.Quaternion();
 function spring(wheel,offset,ride,scale){
   const lateral=abs(up.x)*scale,radial=Math.hypot(up.y,up.z);
   const reach=Math.max(R*radial,.312*radial+.044*lateral,.298*radial+.075*lateral);
   const y=(reach+ride-offset-up.z*wheel.position.z)/up.y;
   wheel.position.y=Math.min(R+.112,Math.max(R-.103,y));
 }
 function move(m,occupied,time,inside,actor,parcel){
   const tilt=occupied?m.roll:.117;
   frame.rotation.set(-.617*m.lean,0,tilt,'ZXY');
   frame.position.y=-.239*(1-cos(tilt))+.002*sin(6.1*m.distance)*Math.min(1,abs(m.speed)*.22);
   const steerAngle=occupied?m.steer*.51/(1+.0108*m.speed*m.speed):.24;
   fork.quaternion.setFromAxisAngle(rake,steerAngle);
   fork.position.copy(pivot).applyQuaternion(fork.quaternion).negate().add(pivot);
   up.set(0,1,0).applyQuaternion(inverse.copy(frame.quaternion).invert());
   spring(back,frame.position.y,m.wheels[0],1);
   const offset=frame.position.y+fork.position.dot(up);
   up.applyQuaternion(inverse.copy(fork.quaternion).invert());
   spring(front,offset,m.wheels[1],.824);
   front.rotation.x=back.rotation.x=m.spin;
   stand.visible=!occupied;
   cap.visible=occupied&&!inside;hands.visible=occupied;
   dash.update(m,inside,!occupied);
   if(occupied){
     frame.updateWorldMatrix(true,false);
     actor.saddle(frame,fork,cap,m,time,inside,parcel);
   }
 }
 return {frame,move};
}
