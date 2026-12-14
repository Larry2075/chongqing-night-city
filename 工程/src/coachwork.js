import * as T from 'three';
import {packedNormals} from './surface-normals.js';

// Street traffic uses local X along the roadway and positive Z on the
// driver's left. All of the shapes below are built once in that frame.
const {sin,cos,PI,sqrt,abs,max,min}=Math;
const tau=PI*2,sides=[-1,1];
const paint=0,glass=1,trim=2,rubber=3,alloy=4,lamp=5,tail=6,green=7,amber=8,
  plate=9,sign=10,vent=11,red=12,chrome=13,grille=14,ivory=15,grey=16,
  fog=17,stop=18,piano=19,seal=20,pillar=21,drum=22,small=23,service=24;
const turn=32;
const lerp=(a,b,t)=>a+(b-a)*t;
const curve=(x,a)=>Math.sign(x)*Math.pow(abs(x),a);

export function vehicleShape(bus,detail,taxi){
 const xyz=[],idx=[],type=[];
 function grid(tag,n,m,at){
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
     const k=type.length;
     xyz.push(...at(i/n,j/m,i,j));type.push(tag);
     if(i&&j)idx.push(k-n-2,k-n-1,k,k,k-1,k-n-2);
   }
 }
 function tile(tag,a,b,c,d){
   grid(tag,1,1,(u,v)=>v?u?d:c:u?b:a);
 }
 function box(tag,x,y,z,w,h,d){
   const c=[x,y,z],s=[w,h,d];
   for(let axis=0;axis<3;axis++)for(const a of sides)grid(tag,1,1,(u,v)=>{
     const p=c.slice(),j=(axis+1)%3,k=(axis+2)%3;
     p[axis]+=a*s[axis]/2;p[j]+=(u-.5)*s[j];p[k]+=(v-.5)*s[k];return p;
   });
 }
 function panel(tag,x,y,z,w,h,bend=0){
   tile(tag,[x,y-h*.5,z-w*.5],[x,y-h*.5,z+w*.5],[x+bend,y+h*.5,z-w*.5],[x+bend,y+h*.5,z+w*.5]);
 }
 function stripe(tag,side,rows){
   grid(tag,rows.length-1,1,(u,v,i)=>{
     const [x,y,z,h,dy=0,dz=0]=rows[i];
     return [x+v*dy,y+h*v,side*(z+v*dz)];
   });
 }
 function shell(tag,rows,low=false){
   // Sections are symmetric about the vehicle's centreline.
   const profile=rows.map(([x,b,w,h,r,t=0,f=0])=>[[x,b,-w*.838],[x,b+t,-w],[x,h-f,-w],[x,h,-r]]);
   const corner=(j,k)=>{
     const q=profile[j][k<4?k:7-k];return k<4?q:[q[0],q[1],-q[2]];
   };
   if(low){
     grid(tag,profile.length-1,4,(u,v,i,j)=>corner(i,[1,3,4,6,1][j]));
     for(const i of [0,profile.length-1])tile(tag,corner(i,1),corner(i,6),corner(i,3),corner(i,4));
   }else{
     grid(tag,rows.length-1,8,(u,v,i,j)=>corner(i,j===8?0:j));
     for(const i of [0,rows.length-1])grid(tag,3,1,(u,v,k)=>corner(i,v?7-k:k));
   }
 }
 function tyre(x,side){
   const r=bus?.114:.122,z=bus?.313:.291,m=bus?1.48/2.25:1;
   // The bus body is longer and taller. Keep its rims circular.
   function ring(tag,edges,n=detail?20:7){
      grid(tag,n,edges.length-1,(u,v,i,j)=>{
        const [width,radius]=edges[j],a=u*tau;
        return [x+cos(a)*radius*m,r+sin(a)*radius,(z+width)*side];
      });
   }
   if(!detail){
     const f=bus?.074:.082;
     ring(rubber,[[-.055,r],[.049,r],[.049,f]],8);
     ring(alloy,[[.049,f],[.052,0]],8);return;
   }
   ring(rubber,[[-.055,r*.951],[-.041,r],[.028,r],[.039,r*.96],[.047,r*.876],[.048,r*.657]],20);
   ring(seal,[[.04,r*.68],[.04,0]],15);
   const f=bus?.071:taxi?.075:.083;
   ring(alloy,[[.044,f],[.048,f-.003],[.048,f-.008]],18);
   ring(drum,[[.045,f-.008],[.045,.02]],16);
   if(bus){
     ring(grey,[[.05,.053],[.054,.048],[.054,0]],13);
     ring(22+turn,[[.055,.042],[.055,.031]],16);
   }else{
     const count=taxi?7:5;
     for(let i=0;i<count;i++)for(const t of (taxi?[1]:sides)){
        grid(alloy+turn,1,1,(u,v)=>{
          const a=i*tau/count+.037+v*t*.232+(u-.5)*(v?.162:.579);
          const w=v?f-.004:.014;
          return [x+cos(a)*w,r+sin(a)*w,side*(z+.052-.004*v)];
        });
     }
   }
   ring(chrome,[[.047,.022],[.055,.017],[.055,.007]],12);
   ring(trim,[[.056,.013],[.056,0]],9);
 }

 if(!detail){
   // Beyond reading distance keep the same roof, waist and lamp lines.
   // The next tier uses single-surface insets in place of deep recesses.
   const lip=(tag,s,start,end)=>{
     const [x,y,z,h]=start,[X,Y,Z,H]=end;
     tile(tag,[x,y,s*z],[X,Y,s*Z],[x,y+h,s*z],[X,Y+H,s*Z]);
   };
   if(bus){
     shell(paint,[[-.806,.046,.314,.557,.294],[-.744,.037,.344,.573,.322],
        [.741,.037,.344,.573,.322],[.806,.061,.297,.546,.281]],true);
     shell(glass,[[-.813,.241,.311,.516,.303],[-.75,.218,.356,.544,.336],
       [.742,.216,.358,.541,.334],[.817,.213,.304,.501,.281]],true);
     shell(ivory,[[-.634,.572,.266,.618,.263],[.186,.572,.266,.618,.263]],true);
     panel(grille,.812,.126,0,.58,.051);
     panel(vent,-.812,.14,0,.57,.074);
     panel(sign,.821,.46,0,.532,.081);
     panel(sign,-.816,.46,0,.524,.073);
     panel(plate,.822,.108,0,.143,.04);
     for(const s of sides){
       for(let j=1;j<8;j++){
         const x=-.739+j*.185;
         stripe(trim,s,[[x-.009,.223,.36,.316,0,-.02],[x+.009,.223,.36,.316,0,-.02]]);
       }
       panel(lamp,.817,.169,s*.218,.123,.032);
       panel(tail,-.821,.189,s*.23,.048,.106);
       stripe(ivory,s,[[-.736,.17,.352,.041],[.737,.17,.352,.041]]);
     }
   }else{
     shell(paint,[[-.81,.091,.268,.32,.248],[-.719,.083,.324,.34,.303],
       [-.479,.083,.335,.338,.311],[.46,.08,.334,.306,.307],
       [.669,.081,.321,.287,.296],[.792,.096,.261,.253,.24]],true);
     shell(glass,[[-.626,.312,.274,.354,.243],[-.291,.313,.303,.492,.235],
        [.14,.287,.306,.487,.229],[.463,.275,.267,.31,.231]],true);
     tile(paint,[-.312,.502,-.23],[.158,.494,-.226],[-.312,.502,.23],[.158,.494,.226]);
     panel(grille,.797,.165,0,.53,.119,.004);
     panel(trim,.802,.099,0,.526,.037);
     panel(chrome,.804,.248,0,.336,.009);
     panel(piano,-.813,.254,0,.551,.066);
     panel(tail,-.817,.265,0,.533,.016);
     panel(trim,-.815,.104,0,.507,.042);
     panel(plate,-.818,.181,0,.164,.048);
     panel(plate,.807,.171,0,.164,.048);
     for(const s of sides){
       stripe(trim,s,[[-.39,.08,.329,.036],[.39,.08,.329,.036]]);
       panel(lamp,.804,.224,s*.189,.162,.022);
       lip(piano,s,[.795,.193,.261,.066],[.688,.228,.32,.048]);
       lip(lamp,s,[.804,.215,.27,.022],[.69,.253,.323,.013]);
       lip(tail,s,[-.819,.252,.265,.026],[-.706,.277,.334,.022]);
       stripe(pillar,s,[[-.094,.309,.309,.186,0,-.07],[-.062,.309,.309,.186,0,-.07]]);
       panel(seal,.291,.348,s*.344,.1,.039);
     }
     // Cab-only livery folds into a degenerate triangle for saloons.
     for(const s of sides)stripe(25,s,[[-.384,.138,.336,.087],[.38,.138,.336,.087]]);
     shell(25,[[-.143,.491,.144,.568,.127],[-.017,.49,.144,.568,.126]],true);
     panel(26,.001,.534,0,.241,.052);
     panel(26,-.15,.534,0,.241,.052);
   }
 }else if(bus){
   coach({grid,shell,box,tile,panel,stripe});
 }else{
   saloon({grid,shell,box,tile,panel,stripe},taxi);
 }
 for(const s of sides)for(const k of sides)tyre((bus?.498:.514)*k,s);
 const geo=new T.BufferGeometry();
 geo.setIndex(idx);
 const position=new T.BufferAttribute(Int16Array.from(xyz,v=>Math.round(v*32767)),3);
 geo.setAttribute('position',position);
 geo.setAttribute('form',new T.Uint8BufferAttribute(type,1));
 packedNormals(geo);
 position.normalized=true;
 return geo;
}

function saloon({grid,shell,box,tile,panel,stripe},taxi){
 // The sheet metal rolls away from the belt line. The bottom edge
 // follows both wheel arches. A recess leaves the tyres in shade.
 const profile=[[-.809,.256,.299],[-.793,.292,.317],[-.749,.314,.338],
     [-.679,.324,.34],[-.509,.334,.341],[-.361,.327,.336],
     [.35,.323,.309],[.508,.333,.308],[.632,.325,.296],
     [.713,.312,.272],[.771,.283,.263],[.796,.245,.246]];
 function at(x){
   let i=1;
   while(i<profile.length-1&&x>profile[i][0])i++;
   const [a,w,y]=profile[i-1],[b,s,h]=profile[i],t=(x-a)/(b-a);
   return [x,lerp(w,s,t),lerp(y,h,t)];
 }
 const rows=profile.slice();
 for(const k of sides)for(let i=0;i<11;i++)rows.push(at(k*.514-.136*cos(i*PI/10)));
 rows.sort((a,b)=>a[0]-b[0]);
 const lane=rows.map(([x,w,y])=>{
   const dx=abs(abs(x)-.514),arch=dx<=.1361?.119+sqrt(max(0,.136**2-dx**2)):.083;
   return [[x,arch-.005,.231],[x,arch,w-.026],[x,arch+.007,w-.009],
     [x,lerp(arch,y,.38),w-.004],[x,lerp(arch,y,.62),w-.002],
     [x,lerp(arch,y,.726),w+.0008],[x,y-.029,w],[x,y-.013,w-.013],
     [x,y-.004,w-.044],[x,y+.003,0]];
 });
 for(const s of sides){
   grid(paint,rows.length-1,8,(u,v,i,j)=>{
      const [x,y,z]=lane[i][j+1];return [x,y,z*s];
   });
   grid(trim,rows.length-1,1,(u,v,i,j)=>{
      const [x,y,z]=lane[i][j];return [x,y,z*s];
   });
   for(const k of sides){
      grid(trim,15,1,(u,v)=>{
        const angle=(u-.5)*PI,r=.133+.006*v,x=k*.514+r*sin(angle);
        return [x,.119+r*cos(angle),s*(at(x)[1]-.004)];
      });
   }
   for(const side of [lane[0],lane.at(-1)]){
     grid(paint,8,1,(u,v,i)=>{
       const [x,y,z]=side[i+1];return [x,y,s*v*z];
     });
   }
   stripe(trim,s,[[-.39,.079,.326,.027],[.382,.08,.325,.022]]);
   stripe(alloy,s,[[-.384,.108,.327,.004],[.381,.103,.325,.004]]);
 }
 box(trim,0,.109,0,1.49,.042,.476);
 shell(glass,taxi?[
   [-.57,.324,.286,.365,.264,.014,.02],[-.377,.322,.302,.496,.231,.033,.103],
   [-.255,.309,.304,.521,.243,.026,.133],[.124,.29,.301,.509,.232,.032,.13],
   [.247,.3,.297,.464,.224,.032,.09],[.461,.279,.282,.315,.251,.016,.019]]:
   [[-.641,.326,.268,.348,.253,.009,.013],[-.405,.317,.299,.468,.219,.032,.084],
   [-.291,.316,.303,.497,.231,.028,.122],[-.106,.303,.302,.499,.236,.026,.117],
   [.128,.297,.299,.493,.234,.031,.121],[.208,.296,.298,.471,.226,.027,.088],
   [.465,.289,.274,.321,.24,.016,.013]]);
 const ridge=taxi?.513:.494;
 shell(paint,[[-.412,.451,.224,ridge-.021,.213,.014,.011],
   [-.317,.475,.239,ridge+.003,.217,.01,.013],[-.19,ridge-.019,.241,ridge+.012,.205,.013,.012],
   [.109,ridge-.028,.243,ridge+.005,.209,.011,.017],[.199,ridge-.066,.235,ridge-.016,.201,.015,.022]]);

 if(!taxi)tile(piano,[-.234,.508,-.192],[.11,.502,-.196],[-.234,.508,.192],[.11,.502,.196]);
 for(const s of sides){
   const face=(id,p)=>tile(id,...p.map(([x,y,z])=>[x,y,z*s]));
   // The pillars and the windscreen trim are part of the glass pass.
   stripe(chrome,s,[[-.577,.342,.295,.007],[-.33,.335,.321,.006],[.081,.318,.316,.006],[.43,.305,.303,.005]]);
   stripe(seal,s,[[-.583,.336,.303,.006],[-.326,.329,.322,.006],[.086,.312,.319,.007],[.45,.299,.313,.006]]);
   for(const x of [-.419,-.037]){
     box(trim,x,.272,s*.329,.072,.014,.005);
     box(alloy,x,.278,s*.332,.063,.009,.009);
   }
   // Wing mirrors, with a separate glass face and side repeater.
   box(trim,.305,.331,s*.316,.044,.021,.089);
   const shape=(kind,rows)=>{
     grid(kind,rows.length-1,10,(u,v,i)=>{
       const [x,z,y,r,h]=rows[i];
       return [x,y+h*curve(sin(tau*v),.73),s*(z+r*curve(cos(tau*v),.7))];
     });
   };
   shape(taxi?paint:trim,[[.257,.36,.353,.036,.02],[.266,.36,.353,.048,.026],[.296,.359,.354,.044,.024],[.326,.357,.354,.018,.012],[.33,.352,.351,0,0]]);
   shape(grey,[[.256,.36,.352,0,0],[.256,.36,.353,.038,.021]]);
   stripe(ivory,s,[[.264,.35,.408,.004],[.295,.35,.405,.005],[.321,.35,.388,.003]]);
   if(taxi){
     stripe(green,s,[[-.374,.153,.332,.069],[.379,.152,.332,.062]]);
     stripe(sign,s,[[-.269,.15,.335,.092],[.011,.15,.335,.092]]);
   }
   stripe(seal,s,[[.619,.285,.302,.004],[.701,.261,.295,.004],[.774,.248,.278,.003]]);
   // Headlight reflectors and a low intake with a metal outline.
   function contour(kind,points){
     grid(kind,points.length-1,1,(u,v,i)=>{
       const [x,y,z,h,dx=0,dz=0]=points[i];return [x+dx*v,y+h*v,s*(z+dz*v)];
     });
   }
   contour(piano,[[.798,.188,.081,.054],[.799,.187,.233,.057],[.779,.192,.284,.065],[.703,.237,.318,.035]]);
   contour(chrome,[[.802,.187,.093,.007],[.804,.187,.232,.007],[.787,.192,.286,.007],[.705,.239,.32,.005]]);
   contour(lamp,[[.802,.229,.101,.009],[.805,.228,.229,.011],[.786,.24,.287,.011],[.709,.258,.32,.01]]);
   panel(lamp,.806,.214,s*.185,.047,.017);
   panel(amber,.802,.209,s*.25,.012,.023);
   face(piano,[[.798,.242,.081],[.799,.244,.233],[.777,.247,.081],[.778,.248,.233]]);
   face(piano,[[.799,.244,.233],[.779,.257,.284],[.768,.244,.222],[.745,.251,.261]]);
   face(piano,[[.779,.257,.284],[.703,.272,.318],[.745,.251,.261],[.683,.27,.291]]);
   contour(vent,[[.811,.106,.148,.069,.003,.004],[.807,.103,.244,.073,.002,.006],[.79,.109,.278,.071,-.008,.009],[.75,.119,.309,.049,-.01,.003]]);
   panel(fog,.815,.143,s*.214,.041,.014);
   face(trim,[[.807,.176,.24],[.783,.18,.287],[.779,.176,.224],[.762,.18,.276]]);
   face(trim,[[.783,.18,.287],[.74,.168,.312],[.762,.18,.276],[.723,.168,.298]]);
   contour(trim,[[.804,.074,0,.041],[.807,.077,.258,.041],[.783,.084,.291,.04],[.718,.093,.309,.027]]);
   contour(alloy,[[.807,.103,0,.006],[.811,.107,.252,.006],[.788,.115,.291,.005],[.756,.119,.305,.004]]);
   // Swept rear lights, reflectors and recessed bumper trim.
   contour(piano,[[-.817,.228,.067,.064],[-.815,.229,.248,.069],[-.797,.238,.297,.065],[-.753,.259,.321,.048],[-.646,.282,.334,.022]]);
   contour(tail,[[-.822,.263,.081,.012],[-.821,.259,.239,.017],[-.801,.261,.302,.022],[-.752,.272,.325,.018],[-.652,.29,.336,.009]]);
   contour(red,[[-.822,.237,.139,.012],[-.822,.234,.232,.013],[-.795,.244,.298,.011]]);
   panel(stop,-.823,.244,s*.155,.072,.009);
   panel(red,-.814,.143,s*.21,.063,.013);
   box(trim,-.781,.107,s*.178,.067,.044,.135);
   panel(alloy,-.823,.115,s*.186,.087,.023);
   panel(vent,-.825,.116,s*.186,.072,.014);

 }
 box(trim,-.803,.177,0,.021,.055,.193);
 box(trim,-.773,.087,0,.082,.041,.444);
 panel(chrome,-.818,.207,0,.211,.005);
 panel(trim,.805,.123,0,.341,.03);
 if(!taxi){
   panel(tail,-.823,.267,0,.224,.006);
   // Trim variants share the high-detail saloon vertex buffer. The
   // luggage runners follow the longer, taller roof of the crossover.
   for(const s of sides){
      box(27,-.112,.513,.193*s,.448,.014,.018);
      for(const x of [-.313,.086])box(28,x,.50,.193*s,.043,.022,.023);
      stripe(28,s,[[-.38,.09,.332,.041],[.371,.09,.332,.041]]);
      for(const x of [-.514,.514])grid(28,14,1,(u,v)=>{
        const a=PI*(.025+.95*u);
        return [x+(.14+.014*v)*cos(a),.116+(.14+.014*v)*sin(a),s*(at(x+cos(a)*.135)[1]+.003)];
      });
   }
   box(28,-.393,.487,0,.064,.015,.435);
   panel(29,.808,.236,0,.435,.008);
   // Narrow lower spoiler, hatch glass trim and rear reflector.
   box(30,-.754,.349,0,.079,.014,.528);
   panel(31,-.819,.311,0,.456,.012);
 }
 panel(grille,.798,.181,0,taxi?.363:.332,taxi?.135:.126,.013);
 panel(chrome,.814,.244,0,.246,.006);
 panel(alloy,.816,.222,0,.038,.013);
 panel(plate,-.821,.181,0,.164,.048);
 panel(plate,.818,.171,0,.164,.048);
 if(taxi){
   shell(green,[[-.119,.507,.141,.562,.135,.011,.01],[-.104,.512,.141,.59,.124,.012,.018],
       [-.051,.509,.142,.586,.128,.017,.013],[-.024,.511,.136,.537,.116,.008,.011]]);
   panel(sign,-.122,.55,0,.253,.052,.004);
   panel(sign,-.021,.55,0,.253,.052,-.005);
 }
}

function coach({shell,box,grid,tile,panel,stripe}){
 // Low-floor city coach. The wheels use the same world height as the
 // skirt. Only the kerb side has the two passenger doors.
 shell(paint,[[-.803,.056,.305,.523,.298,.021,.031],[-.782,.039,.339,.563,.321,.016,.032],
   [-.724,.037,.349,.574,.325,.016,.034],[.72,.037,.349,.572,.325,.019,.038],
   [.783,.061,.326,.544,.311,.018,.032],[.802,.082,.29,.524,.278,.02,.024]]);
 shell(glass,[[-.81,.253,.284,.501,.274,.01,.022],[-.795,.24,.333,.53,.302,.01,.025],
   [-.736,.218,.354,.544,.324,.019,.029],[.74,.221,.354,.541,.31,.015,.023],
   [.796,.197,.321,.506,.289,.011,.029],[.815,.201,.493*.59,.492,.261,.012,.021]]);
 box(trim,-.223,.577,0,.842,.021,.558);
 box(ivory,-.218,.607,0,.827,.049,.555);
 box(grey,-.217,.629,0,.721,.015,.489);
 for(let i=0;i<2;i++){
    box(seal,-.312+i*.2,.639,0,.143,.006,.288);
    for(let j=-3;j<=3;j++)box(grey,-.312+i*.2+j*.017,.642,0,.007,.01,.271);
 }
 for(const s of sides){
    const part=(tag,x,y,z,w,h,d)=>box(tag,x,y,z*s,w,h,d);
    for(let i=-.715;i<.74;i+=.157){
       part(trim,i,.383,.355,.009,.297,.008);
       part(alloy,i,.442,.355,.142,.004,.006);
    }
    for(const [a,h,c] of [[.051,.014,trim],[.129,.014,ivory],[.144,.018,green],[.16,.004,ivory],[.524,.008,trim]]){
       if(a>.5)stripe(c,s,[[-.74,a,.356,h],[.735,a,.356,h]]);
       else for(const [start,end] of [[-.74,-.58],[-.415,.415],[.58,.735]]){
          stripe(c,s,[[start,a,.355,h],[end,a,.355,h]]);
       }
    }
    for(const k of sides){
       grid(trim,17,1,(u,v)=>{
         const a=(u-.5)*PI,r=.114+.013*v;
         return [.498*k+r*sin(a)*1.48/2.25,.113+r*cos(a),s*.356];
       });
    }
    for(const x of [-.678,.28,.735])part(amber,x,.117,.352,.026,.009,.009);
    stripe(service,s,[[.078,.172,.355,.054],[.327,.172,.355,.054]]);
    stripe(vent,s,[[-.75,.132,.358,.094],[-.621,.132,.358,.094]]);
    // Rear light stacks and the slim surround of the windscreen.
    panel(red,-.813,.18,s*.264,.052,.172);
    panel(tail,-.814,.203,s*.267,.043,.079);
    panel(amber,-.815,.141,s*.268,.044,.021);
    panel(trim,.807,.135,.205*s,.138,.096);
    panel(lamp,.812,.155,.217*s,.133,.026);
    panel(fog,.809,.109,.234*s,.046,.019);
    panel(amber,.789,.142,.313*s,.032,.031);
    part(trim,.771,.494,.371,.035,.027,.197);
    part(trim,.797,.42,.446,.078,.153,.066);
    part(chrome,.757,.416,.445,.003,.121,.051);
    part(paint,.832,.435,.445,.016,.095,.059);
 }
 for(const d of [.663,-.081]){
    box(trim,d,.268,-.357,.167,.47,.012);
    for(const s of sides){
      const x=d+s*.04;
      box(glass,x,.286,-.365,.067,.385,.009);
      box(amber,x,.076,-.367,.069,.009,.01);
      box(grey,x,.306,-.371,.056,.044,.004);
    }
    box(trim,d,.261,-.371,.008,.398,.006);
 }
 stripe(sign,-1,[[.386,.435,.362,.08],[.55,.435,.362,.08]]);
 panel(sign,.819,.463,0,.542,.077);
 panel(sign,-.813,.46,0,.513,.076);
 panel(vent,-.811,.19,0,.398,.082);
 for(const end of sides)panel(plate,.816*end,.108,0,.143,.04);
 panel(alloy,.816,.18,0,.316,.009);
 panel(grey,-.817,.323,0,.171,.033);
}
