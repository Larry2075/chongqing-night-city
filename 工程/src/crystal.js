import * as T from 'three';
import {grove} from './plantings.js';
import {seats} from './quay.js';
import {angle,at,here,plan,skyDeck,liftU,liftV,towerLift,half,bridgeBay} from './crystal-plan.js';
import {canopy} from './crystal-skin.js';

// The enclosed garden and the observation lift are playable interpretations.
// Structural axes, openings and standing surfaces use the same local frame.
export function crystal(kit){
 const {box,beam,mat,tex,put,panel,district}=kit;
 const alloy=mat('#95a6b2',{metalness:.62,roughness:.27,emissive:'#537088',emissiveIntensity:.27});
 const pearl=mat('#f2ead3',{emissive:'#ffdda1',emissiveIntensity:1.17});
 const frame=mat('#d0b89c',{emissive:'#efb66f',emissiveIntensity:.43,metalness:.51,roughness:.31});
 const dark=mat('#363c46'),bronze=mat('#997546',{metalness:.61}),glass=mat('#364c59');
 const walnut=mat('#7d5540'),black=mat('#222b33'),soil=mat('#465339'),bark=mat('#654634');
 const gold=mat('#f5dfad',{emissive:'#ffb451',emissiveIntensity:.96});
 const p=(u,h,v)=>at(u,skyDeck+h,v);
 const block=(u,y,v,w,h,d,m)=>box(w,h,d,m,...p(u,y,v),angle);
 const rect=(l,v,r,w)=>[plan(l,v),plan(r,v),plan(r,w),plan(l,w)];
 const stop=(u,v,w,d,h)=>district.polygon([rect(u-w/2,v-d/2,u+w/2,v+d/2)],skyDeck-.11,skyDeck+h);
 canopy(kit,alloy,frame,pearl);
 // A timber floor with a real opening cut through the bottom of the hull.
 const wood=mat('#ffffff',{roughness:.42,map:tex(128,128,(ctx,w,h)=>{
   let s=7415;const f=()=>((s=s*16807%2147483647)/2147483647);
   ctx.fillStyle='#493729';ctx.fillRect(0,0,w,h);
   for(let i=0;i<8;i++)for(let j=-1;j<2;j++){
     const u=64*j+(i%2?32:0),v=i*16;
     ctx.fillStyle=['#916e51','#986d4a','#876447','#a17954','#997650'][Math.floor(f()*5)];
     ctx.fillRect(u,v,63.45,15.32);
     for(let k=0;k<32;k++){
       ctx.fillStyle=k%3?'rgba(53,31,21,.127)':'rgba(255,220,160,.16)';
       ctx.fillRect(u+f()*16,v+.53+f()*14,22+22*f(),f()*.96);
     }
   }
 },[.39,.75])});
 const rim=[],polygon=[];
 for(const d of [1,-1]){
   for(let j=0;j<=16;j++){
     const a=j*Math.PI/16;
     rim.push([d*(half+3.34*Math.sin(a)),-d*4.39*Math.cos(a)]);
   }
 }
 const shape=new T.Shape(rim.map(([x,z])=>new T.Vector2(x,-z)));
 const r=.72,t=.656;
 shape.holes.push(new T.Path([[-r,-t],[-r,t],[r,t],[r,-t]].map(([u,v])=>new T.Vector2(liftU+u,-(liftV+v)))));
 const slab=new T.ExtrudeGeometry(shape,{depth:.224,bevelEnabled:false,curveSegments:1});
 const deck=put(new T.Mesh(slab,[wood,dark]),299,skyDeck-.224,122);
 deck.rotation.order='YXZ';deck.rotation.set(-Math.PI/2,angle,0);
 for(let i=0;i<rim.length;i++){
   const [u,v]=rim[i],[x,z]=rim[(i+1)%rim.length];
   polygon.push(plan(u,v));
   if(v>4.38&&z>4.38){
     for(const [a,b] of [[-half,-bridgeBay-1.078],[-bridgeBay+1.078,bridgeBay-1.078],[bridgeBay+1.078,half]])
       fence(a,v,b,z);
     continue;
   }
   fence(u,v,x,z);
 }
 function fence(u,v,x,z){
   const edge=(h,m,g)=>beam(p(u,h,v),p(x,h,z),g,m);
   edge(-.15,alloy,.172);edge(.068,dark,.16);edge(.167,gold,.031);
   edge(.419,bronze,.036);edge(.305,alloy,.018);
   if(Math.abs(u-x)+Math.abs(v-z)<.001)return;
   if(Math.abs(u-x)>5)stop((u+x)*.5,Math.sign(v)*3.956,Math.abs(x-u),.27,5);
   const L=Math.hypot(x-u,z-v),n=Math.ceil(L/.876);
   for(let k=0;k<n;k++)block(u+(x-u)*k/n,.273,v+(z-v)*k/n,.036,.297,.031,dark);
   const px=.125*(v-z)/L,pz=.125*(x-u)/L;
   district.polygon([[plan(u-px,v-pz),plan(u+px,v+pz),plan(x+px,z+pz),plan(x-px,z-pz)]],skyDeck-.11,skyDeck+.72);
 }
 district.terrain(polygon,skyDeck);
 district.polygon([polygon,rect(liftU-r,liftV-t,liftU+r,liftV+t)],skyDeck-.22,skyDeck-.053);
 for(const side of [-1,1]){
   for(const v of [1.302,1.416,3.614]){
      block(0,.002,v*side,half*2,.013,.028,v===1.416?gold:bronze);
   }
   for(let i=-13;i<=13;i++){
      const u=i*3.314;
      block(u,.004,3.601*side,.196,.022,.132,black);
      block(u,.013,3.601*side,.117,.014,.089,gold);
   }
   for(let i=-5;i<=5;i++){
     let u=7.98*i+1.422*side;
     if(Math.abs(u)<2.15||side===1&&Math.abs(i)===2)continue;
     const delta=u-Math.round(u*8/half)*half/8;
     if(i%2===0&&Math.abs(delta)<1.5)u+=Math.sign(delta)*2.29-delta;
     const v=side*2.035,w=4.154;
     block(u,.113,v,w,.208,1.117,dark);
     block(u,.254,v,w+.081,.089,1.196,frame);
     block(u,.312,v,w-.115,.067,1.037,soil);
     block(u,.207,v-.553*side,w-.185,.026,.044,gold);
     stop(u,v,w,1.179,.489);
     for(let j=0;j<12;j++){
       const a=u-1.807+.323*j,z=v+.144*Math.sin(18*j+u);
       grove(...p(a,.406,z),.234,.145+.142*Math.sin(j*23)**2,.31);
     }
     // Tree canopies stop below the cross chords.
     for(let k of [-1,1]){
       const x=u+k*.898,scale=.813+.215*Math.sin(u*73.2+k);
       const node=(h,q)=>p(x+q,.273+scale*h,v);
       beam(node(0,0),node(1.545,-.087),.088,bark);
       for(let l of [-1,1]){
         beam(node(.915,-.047),node(1.54,.246*l),.053,bark);
         grove(...node(1.73,.25*l),.52*scale,.66*scale,.63*scale);
       }
       grove(...node(2.112,-.059),.62*scale,.642*scale,.576*scale);
     }
     // Walnut benches face the river. Interaction uses the actual seat
     // position, including its orientation on either side of the tube.
     if(i%2===0){
       const v1=v+side*.78;
       for(let j=0;j<5;j++)block(u,.167,v1+side*(j-2)*.051,2.904,.034,.046,walnut);
       for(let k of [-1,1])block(u+1.081*k,.079,v1,.089,.157,.227,black);
       stop(u,v1,2.87,.23,.23);
       seats.push({...here(u,v1),yaw:angle+(side>0?0:Math.PI),place:'来福士水晶连廊',sky:true});
     }
   }
   for(const x of [-48.22,48.22]){
     const v=side*2.32;
     block(x,.313,v,.091,.659,.092,bronze);
     block(x,.169,v,.154,.338,.149,dark);
     block(x,.723,v,.252,.184,.214,pearl);
     block(x,.831,v,.314,.047,.269,frame);
     stop(x,v,.152,.15,.88);
   }
 }
 for(const u of [-33.22,0,33.22]){
   const wide=u===0;
   for(const v of [-1.289,1.289]){
     block(u,3.987,v,.038,2.25,.038,bronze);
   }
   block(u,5.084,0,.099,.111,7.795,frame);
   block(u,2.789,0,.089,.53,3.144,bronze);
   for(const d of [-1,1])panel(wide?'水晶连廊':d===1?'观景电梯  ↑':'观景长廊  ↑',...p(u+d*.055,2.784,0),3.081,.471,
     {angle:angle+d*Math.PI/2,bg:'#1c353e',fg:'#ffebc1',subtitle:wide?'THE  CRYSTAL':d===1?'GATEWAY  PARK':'RIVER  VIEW'});
 }
 for(const d of [-1,1])passageway(kit,bridgeBay*d,d<0?1:2,wood);
 observationLift(kit,{alloy,frame,dark,pearl,gold,glass,bronze,black});
}
function observationLift({box,panel,beam,district},{alloy,frame,dark,pearl,gold,glass,bronze,black}){
 const {low,high}=towerLift,u=liftU,v=liftV,H=high-low;
 const p=(x,y,z)=>at(u+x,y,v+z);
 const block=(x,h,z,w,t,d,m)=>box(w,t,d,m,...p(x,h,z),angle);
 const stop=(x,z,w,d)=>district.polygon([[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]].map(([a,b])=>plan(u+a,v+b))],low-.04,high+1.566);
 const open=.759;
 for(const d of [-1,1]){
   for(const k of [-1,1]){
     block(open*d,(high+low)*.5+.697,.68*k,.108,H+1.412,.114,alloy);
     block(.817*d,(high+low)*.5+.697,.68*k,.031,H+1.412,.074,gold);
   }
   stop(.759*d,0,.114,1.334);
   for(let i=1;i<=24;i++){
     const y=low+(H-1.144)*i/25;
     block(.759*d,y,0,.129,.076,1.46,dark);
     if(d===1){
       beam(p(.72,y,-.68),p(.72,y+(H-1.144)/25,.68),.063,alloy);
       for(const k of [-1,1])block(3.20,y,k*.683,4.972,.161,.141,frame);
     }
   }
 }
 // Each landing opens toward its own promenade. Above and below, the
 // shafts ride on the outer tower and the bridge's lower truss.
 for(const sign of [-1,1]){
   const y=sign===1?high:low;
   block(0,y+.81,-sign*.678,1.456,1.62,.092,glass);
   // Keep the low landing open all the way up to the guide rails.
   // Fixed trim and the control face stay outside the moving cabin.
   if(sign>0)block(0,y+1.444,0,1.713,.141,1.62,alloy);
   else{
     block(0,y+1.444,-.754,1.713,.141,.335,alloy);
     block(0,y+1.444,.723,1.713,.141,.312,alloy);
     block(0,y+.012,0,1.458,.024,1.43,dark);
     for(const k of [-1,1])block(k*.652,y+.023,0,.049,.031,1.456,frame);
   }
   const wall=(x,h,off,w,t,d,m)=>block(x,y+h,sign*(off-.68),w,t,d,m);
   const yaw=angle+(sign===1?0:Math.PI);
   wall(0,.531,.057,1.151,1.059,.036,black);
   wall(0,.508,.074,1.083,.917,.014,glass);
   wall(0,.068,.078,1.433,.102,.021,bronze);
   for(let k=-7;k<=7;k++){
     wall(k*.066,.418,.087,.017,.646,.016,k%3===0?alloy:dark);
   }
   wall(0,.388,.099,1.246,.031,.036,frame);
   wall(0,.791,.098,1.164,.341,.033,black);
   wall(0,1.003,.083,1.249,.024,.047,pearl);
   // The plate is readable from the garden and from inside the gallery.
   panel(sign===1?'屋顶花园  ↓':'水晶连廊  ↑',...p(0,y+.785,-sign*.557),1.078,.253,
      {angle:yaw,bg:'#122a32',fg:'#ffe4ae',subtitle:sign===1?'GATEWAY  PARK':'THE  CRYSTAL'});
   for(const k of [-1,1]){
     block(.628*k,y+.529,-sign*.615,.045,1.041,.048,frame);
     block(.661*k,y+.528,-sign*.619,.022,.979,.043,gold);
     block(.754*k,y+.476,sign*.75,.154,.949,.055,dark);
     block(.756*k,y+.333,sign*.781,.139,.562,.017,bronze);
     block(.756*k,y+.182,sign*.799,.02,.172,.015,gold);
     block(.756*k,y+.784,sign*.784,.024,.261,.015,pearl);
   }
   block(.755*sign,y+.519,sign*.803,.117,.233,.033,black);
   block(.755*sign,y+.533,sign*.824,.064,.064,.01,frame);
   block(.755*sign,y+.532,sign*.834,.045,.045,.013,gold);
   block(0,y+1.247,sign*.716,1.682,.335,.092,dark);
   block(0,y+1.049,sign*.729,1.43,.037,.069,pearl);
   panel(sign===1?'屋顶花园  ↓':'水晶连廊  ↑',...p(0,y+1.246,sign*.776),1.574,.311,
     {angle:angle+(sign===1?0:Math.PI),bg:'#263643',fg:'#ffe4ae',subtitle:sign===1?'GATEWAY  PARK':'THE  CRYSTAL'});
   const x=u-.766,z=v-sign*.684;
   district.polygon([[plan(x,z-.057),plan(x+1.532,z-.057),plan(x+1.532,z+.057),plan(x,z+.057)]],y-.094,y+1.519);
 }
 block(0,high+1.58,0,1.66,.237,1.571,dark);
 for(const d of [-1,1])block(.676*d,high+.029,0,.046,.054,1.302,frame);
 district.transfer(towerLift);
}

// The two transverse bridges open at the clear (upper) points of the
// V-bracing. Reveal the main glass barrel only inside the doorways.
function passageway({mat,box,beam,solid,panel,district},u,number,wood){
 const dark=mat('#2b3539'),brass=mat('#ae8b53',{metalness:.7});
 const white=mat('#b8bec1'),steel=mat('#6c7c89',{metalness:.617});
 const lamp=mat('#ffd497',{emissive:'#ffc081',emissiveIntensity:1.13});
 const glass=mat('#486b7e',{metalness:.58,roughness:.22,transparent:true,opacity:.123,side:T.DoubleSide});
 glass.forceSinglePass=true;
 const p=(x,h,z)=>at(u+x,skyDeck+h,z);
 const bar=(x,h,z,w,d,l,m)=>box(w,d,l,m,...p(x,h,z),angle);
 const planRect=(x,v,a,t)=>[plan(u+x,v),plan(u+a,v),plan(u+a,t),plan(u+x,t)];
 const front=4.39,rear=20.47,length=rear-front,door=19.157;
 const path=planRect(-1.087,front-.022,1.087,rear);
 solid(path,skyDeck-.205,.203,wood,dark);
 district.terrain(path,skyDeck);
 district.polygon([path],skyDeck-.196,skyDeck-.041);
 bar(0,-.22,front+length/2,2.364,.159,length,steel);
 bar(0,1.609,front+length/2,2.372,.148,length,white);
 bar(0,1.481,front+length/2,2.137,.163,length,dark);
 const n=14,dist=length/n;
 for(const d of [-1,1]){
    // A glazed side, a handrail, LED coves and the long truss chords.
    bar(d*1.067,.789,front+length/2,.032,1.369,length,glass);
    for(const [h,m,r] of [[0,dark,.145],[.109,lamp,.054],[.262,steel,.025],[.427,brass,.049],[1.404,white,.116],[1.483,lamp,.081]]){
      bar(d*(h===.427?.961:1.107),h,front+length/2,r,r,length,m);
    }
    bar(d*.976,.212,front+length/2,.078,.375,length,steel);
    bar(d*.943,.169,front+length/2,.05,.198,length,dark);
    bar(d*.613,1.37,front+length/2,.051,.067,length,lamp);
    bar(d*.699,.002,front+length/2,.029,.012,length,brass);
    for(let i=0;i<n;i++){
      const v=front+i*dist;
      bar(d*1.029,.772,v,.072,1.45,.061,steel);
      const diagonal=t=>p(d*1.107,(i+t)%2?1.389:.091,v+t*dist);
      beam(diagonal(0),diagonal(1),.079,white);
      if(d===1)bar(0,1.361,v,2.121,.044,.064,steel);
    }
    district.polygon([planRect(.946*d,front-.74,1.15*d,rear)],skyDeck-.1,skyDeck+1.7);
    bar(d*1.076,.834,4.312,.117,1.693,.877,white);
    bar(d*.996,.791,3.893,.074,1.512,.064,lamp);
 }
 bar(0,1.533,4.23,2.285,.153,.911,dark);
 panel(number===1?'西侧连廊':'东侧连廊',...p(0,1.593,3.742),2.196,.389,
    {angle:angle+Math.PI,bg:'#18353f',fg:'#ffe7bd',subtitle:'RIVER  GALLERY  0'+number});
 // Closed lobby doors are slightly recessed inside the tower wall.
 district.polygon([planRect(-1.2,door,1.2,rear)],skyDeck-.113,skyDeck+1.674);
 bar(0,.768,door+.082,2.37,1.602,.176,dark);
 for(const side of [-1,1]){
   bar(side*.385,.486,door-.031,.739,.96,.072,steel);
   bar(side*.383,.487,door-.074,.649,.876,.032,dark);
   bar(side*.081,.494,door-.114,.031,.334,.079,brass);
   bar(side*.835,.723,door-.03,.079,1.409,.116,lamp);
 }
 panel('请原路返回',...p(0,1.169,door-.021),1.628,.316,{angle:angle+Math.PI,bg:'#1b343b',fg:'#ffe7c4',subtitle:'THE  CRYSTAL'});
}
