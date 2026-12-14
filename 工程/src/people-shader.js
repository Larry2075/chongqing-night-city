import {faceShader} from './portrait.js';
// A single stride curve drives the leg joints and both contact shadows.
// The velocity of the planted foot cancels the translation of the body.
export const stride=`
 const float tau=6.283185307;
 vec3 footstep(float phase,float side,bool fixedPose){
   if(fixedPose)return vec3(.026*side,0.,0.);
   float cycle=fract(phase/tau+(side>0.?.0:.5));
   float t=clamp(cycle*2.-1.,0.,1.);
   float z=1.27*(cycle<.5?.25-cycle:.5*smoothstep(.0,1.,t)-.25);
   float lift=.116*sin(t*3.14159);
   return vec3(z,lift,lift*(t*6.3-4.17));
 }
`;
export const vertex=`
 attribute vec3 fabric;
 attribute vec4 waypoint,gait;
 varying vec3 albedo,N,P,cut;
 flat varying float kind;
 flat varying vec4 costume;
 uniform float dusk,windTime;
 ${stride}
 vec3 dye(float key){
   if(key<.5)return vec3(.369,.067,.032);
   if(key<1.5)return vec3(.024,.119,.138);
   if(key<2.5)return vec3(.079,.138,.207);
   if(key<3.5)return vec3(.554,.335,.159);
   if(key<4.5)return vec3(.443,.413,.366);
   if(key<5.5)return vec3(.078,.136,.094);
   return vec3(.318,.131,.123);
 }
 mat2 rotate(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
 void main(){
   vec3 v=position/8192.;
   cut=v;N=normal;
   float part=fabric.x,id=fabric.y;kind=id;
   float phase=gait.x,beat=cos(phase);
   float up=.019*cos(2.*phase+3.14159);
   bool still=gait.w>=16.,cook=still&&gait.w<24.,visitor=gait.w>=24.&&gait.w<40.,rally=gait.w>=40.;
   bool rain=(gait.w<8.||visitor&&gait.w<32.)&&dusk<.5;
   float shoot=visitor?smoothstep(-.62,.48,cos(phase)):.0;
   if(visitor){up=.004*sin(phase*1.72);beat*=.136;}
   float tint=floor(gait.z+.5),grade=(gait.z-tint)*8.;
   float coat=mod(gait.w,8.),seed=tint+coat*7.;
   float style=mod(seed,5.);
   costume=vec4(seed,coat,style,part);
   bool longHair=style==1.||style==2.;
   bool bag=!cook&&!rally&&mod(seed,3.)==1.;
   if(rally){up=0.;beat=0.;longHair=false;style=0.;costume.z=0.;}
   if(cook){up=.005*beat;longHair=false;style=4.;costume.z=6.;}
   bool glasses=mod(seed,6.)==2.||mod(seed,11.)==4.;
   if((part==13.&&!visitor)||(part==11.&&!glasses)||(part==12.&&(bag||longHair||style==4.))||
      (part==6.&&!bag)||(part==7.&&!longHair)||(part==8.&&style!=2.)||
      (part==9.&&(style!=4.||rain))||(part==10.&&style!=3.)||
      ((part==3.||part==4.)&&!rain)){
     gl_Position=vec4(2.,2.,2.,1.);P=v;albedo=vec3(0.);return;
   }
   if(abs(part)==1.){
     // A fixed foot during stance. The swing leg bends around its knee
     // with the shin rotating back, instead of sliding along the ground.
     vec3 stepPose=footstep(phase,part,still);
     float travel=stepPose.x,lift=stepPose.y;
     float ankle=.104+lift,hip=.91+up;
     vec2 delta=vec2(ankle-hip,travel);
     float h2=max(dot(delta,delta),.001);
     float arch=sqrt(max(.0,.415*.415/h2-.25));
     vec2 sole=vec2(ankle,travel),waist=vec2(hip,0.);
     vec2 knee=waist+delta*.5+vec2(delta.y,-delta.x)*arch;
     if(id!=0.){
        mat2 toe=rotate(stepPose.z);
        v.yz=toe*(v.yz-vec2(.104,0.))+sole;
        N.yz=toe*N.yz;
     }else{
        // Rotate each section normal and the offset round its centreline
        // together. This avoids a pinched knee during the swing phase.
        vec2 calf=normalize(knee-sole),thigh=normalize(waist-knee);
        vec2 axis=normalize(mix(calf,thigh,smoothstep(.404,.565,v.y)));
        vec2 centre=v.y>.476?mix(knee,waist,(v.y-.476)/.42):mix(sole,knee,(v.y-.104)/.372);
        v.yz=centre+v.z*vec2(-axis.y,axis.x);
        N.yz=mat2(axis,vec2(-axis.y,axis.x))*N.yz;
     }
     v.x+=part*.024*max(0.,(.75-v.y));
     // Tuck trousers inside the coat at the hip, including the knee swing.
     float belt=style==2.?.622:.788;
     float tuck=smoothstep(belt-.117,belt+.047,v.y);
     v.xz*=1.-vec2(.196,.48)*tuck;
   }else{
     if(rally&&(part==2.||part==5.)){
       float turn=part==2.?phase:.92-.34*phase;
       mat2 lift=rotate(turn*(1.-smoothstep(1.273,1.39,v.y)));
       v.yz=lift*(v.yz-vec2(1.306,0.))+vec2(1.306,0.);
       N.yz=lift*N.yz;
     }else if(visitor&&(part==2.||part==13.)){
       // Local elbow and shoulder rotations shared by the hand and the phone.
       float upper=.421+.818*shoot,lower=1.171+.081*shoot;
       vec2 elbow=vec2(1.061,-.028),pivot=vec2(1.306,.0);
       float inward=.078+.103*shoot;
       if(part==13.){
         vec2 palm=elbow+rotate(lower)*vec2(-.284,.009);
         float tilt=-.387+.324*shoot;
         v.yz=rotate(upper)*(palm-pivot)+pivot+vec2(.028,.019)+rotate(tilt)*v.yz;
         N.yz=rotate(tilt)*N.yz;
         v.x+=-.2+inward;
       }else{
         float arm=1.-smoothstep(1.018,1.132,v.y);
         mat2 fold=rotate(arm*lower),lift=rotate(upper*(1.-smoothstep(1.264,1.395,v.y)));
         v.z+=.31*min(0.,v.y-1.061);
         v.yz=lift*(fold*(v.yz-elbow)+elbow-pivot)+pivot;
         N.yz=lift*fold*N.yz;
         v.x+=inward*arm*clamp((1.197-cut.y)/.387,0.,1.);
         if(id==3.){
           float grip=1.-smoothstep(.707,.775,cut.y);
           v.x+=.073*grip;v.z-=.024*grip;
         }
       }
     }else if(cook&&(part==2.||part==5.)){
       float hand=part==5.?-1.:1.;
       float arm=1.-smoothstep(1.011,1.156,v.y);
       mat2 bend=rotate(arm*(1.37+.21*beat*hand));
       vec2 elbow=vec2(1.061,.0);
       v.yz=bend*(v.yz-elbow)+elbow;N.yz=bend*N.yz;
       v.x-=hand*.042*arm;
     }else if(part==5.&&rain){
       float arm=1.-smoothstep(.985,1.128,v.y);
       mat2 fold=rotate(1.892*arm);
       vec2 elbow=vec2(1.061,-.028);
       v.z+=.322*min(0.,v.y-1.061);
       v.yz=fold*(v.yz-elbow)+elbow;N.yz=fold*N.yz;
       v.x-=.052*arm;
       if(id==3.){
         float grip=1.-smoothstep(.699,.778,cut.y);
         v.x-=.021*grip;
         v.z-=.059*grip;
         v.y-=.018*grip;
       }
     }else if(part==2.||part==5.){
       mat2 swing=rotate((part==2.?1.:-1.)*beat*.318+.054);
       v.yz=swing*(v.yz-vec2(1.3,0.))+vec2(1.3,0.);N.yz=swing*N.yz;
       v.x+=(part==2.?-1.:1.)*.015*abs(beat);
     }
     if(part==0.&&id==1.){
       float hem=1.-smoothstep(.786,1.04,v.y);
       v.y-=hem*.037*mod(seed,3.);
       v.x*=1.+hem*.047;
       v.z*=1.+hem*.141;
     }
     if(v.y>1.428&&(part==0.||part==7.||part==9.||part==10.||part==11.)){
       float width=(longHair?.97:1.052)+.03*(mod(seed,4.)-1.);
       float height=1.02+.021*(mod(seed*3.,5.)-2.);
       float smile=sin(seed*2.712);
       if(id==7.&&part==0.){
         if(!longHair){
            v.xz*=1.056;
            v.y+=.014*smoothstep(1.591,1.699,v.y)*sin(seed);
         }else{
            v.x+=.011*smoothstep(.012,.125,v.z)*sin(11.*seed);
            v.z+=.009*smoothstep(.037,.124,v.z);
            v.y+=.012*smoothstep(1.57,1.69,v.y);
         }
       }
       v.x*=width;
       if(id==8.){
         float jaw=1.-smoothstep(1.477,1.56,v.y);
         v.x*=1.+jaw*(longHair?-.051:.081*cos(seed));
         v.z+=.006*smile*jaw;
       }
       if(id==7.&&style==4.&&part==0.)v.y=min(v.y,1.682);
       if(visitor){
         mat2 tilt=rotate(-.289+.276*shoot);
         v.yz=tilt*(v.yz-vec2(1.483,.012))+vec2(1.483,.012);N.yz=tilt*N.yz;
       }
       mat2 glance=rotate(visitor?-.111+.087*shoot:.039*sin(phase+.4)+.218*sin(seed+windTime*.742));
       v.xz=glance*v.xz;N.xz=glance*N.xz;
       v.y=1.432+(v.y-1.432)*height;
     }
     if(part==3.||part==4.)v.x+=.007*beat;
     else if(!rally&&(part!=5.||!rain)){
       v.z+=.037*(v.y-.89)+.214*v.x*beat*clamp((v.y-.92)*2.6,0.,1.);
       v.x+=.026*sin(phase)*clamp((v.y-.827)*2.11,0.,1.);
     }
     v.y+=up;
   }
   // Change fit, hem and head shape independently of leg length.
   float waist=exp(-abs(1.042-v.y)*5.83);
   if(!rally&&abs(part)!=1.&&part!=3.&&part!=4.&&(!rain||part!=5.)){
     v.x*=1.+waist*(longHair?-.108:.049*sin(seed*4.));
     if(part==7.&&v.y<1.451){
       float w=1.-smoothstep(1.18,1.451,v.y);
       v.x+=w*(.012*sin(phase)+.006*cos(phase*2.));
       v.y+=w*.022*(mod(seed,5.)-1.);
       if(bag)v.z-=w*.11;
     }
   }
   float stature=longHair?.854:.914;
   if(!rally){
     v.x*=stature+.037*mod(seed,5.);
     v.z*=mix(1.,.93+.037*mod(seed,4.),smoothstep(.242,.796,v.y));
   }
   v.y+=v.z*grade*(1.-smoothstep(.166,.892,v.y));
   vec3 pants=mix(vec3(.026,.029,.048),dye(coat)*.17,.54);
   albedo=pants;
   if(id==1.)albedo=mix(dye(tint)*(.72+mod(coat,3.)*.27),vec3(.704,.669,.61),step(5.5,coat));
   if(id==2.)albedo=dye(coat)*.62;
   if(id==1.&&part==0.&&style==0.)albedo*=mix(vec3(.67),vec3(1.0),smoothstep(1.10,1.192,v.y));
   if(id==1.&&part!=0.){
     if(style==3.)albedo=mix(albedo,vec3(.551,.519,.443),.86);
     if(cut.y<.908)albedo*=.49;
     if(style==4.&&cut.y>1.081&&cut.y<1.239)albedo=vec3(.64,.65,.657);
   }
   if(id==3.||id==8.)albedo=vec3(.462,.211,.116)*(.798+.072*mod(seed,6.))*(longHair?vec3(1.09,1.214,1.261):vec3(1.));
   if(id==4.)albedo=dye(coat)*1.29;
   if(id==5.)albedo=vec3(.464,.459,.441);
   if(id==6.)albedo=dye(coat)*.38;
   if(id==13.)albedo=dye(coat)*.56;
   if(id==14.)albedo=vec3(.056,.064,.071);
   if(id==7.)albedo=mix(vec3(.012,.009,.008),vec3(.066,.031,.019),mod(tint,3.)*.442);
   if(id==10.||id==11.)albedo=vec3(.014,.016,.018);
   if(id==12.)albedo=(style==1.||style==4.)?vec3(.714,.688,.641):pants*.68;
   if(cook&&id==1.){
      albedo=vec3(.918,.81,.601);
      if(part==0.&&cut.y<1.218&&abs(cut.x)<.181)albedo=mix(vec3(.336,.025,.008),dye(coat),.569);
   }
   if(rally&&id==1.){
     albedo=coat<3.?vec3(.644,.074,.026):vec3(.037,.214,.393);
     if(part!=0.&&cut.y<1.122)albedo=vec3(.516,.266,.171);
     if(cut.y>1.182&&cut.y<1.22)albedo=vec3(.848,.819,.716);
   }
   albedo*=fabric.z/116.;
   mat2 turn=rotate(waypoint.w);
   v.xz=turn*v.xz;N.xz=turn*N.xz;
   P=waypoint.xyz+v*gait.y;
   gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`;
export const fragment=`
 varying vec3 albedo,N,P,cut;
 flat varying float kind;
 flat varying vec4 costume;
 uniform float dusk,windTime;
 uniform float day,gold;
 uniform vec3 lightDir;
 uniform sampler2D textureRG;
 ${faceShader}
 float trim(float d,float width,float aa){
   return 1.-smoothstep(width-aa,width+aa,abs(d));
 }
 float oval(vec2 st,vec2 radius){
   float x=length(st/radius);
   return 1.-smoothstep(.48,1.1,x);
 }
 void main(){
   vec3 v=normalize(cameraPosition-P),n=normalize(N);
   if(dot(n,v)<0.)n=-n;
   float x=abs(cut.x),y=cut.y,z=cut.z;
   vec3 pigment=albedo;
   float seed=costume.x,style=costume.z,part=costume.w;
   bool longHair=style==1.||style==2.;
   vec3 key=normalize(mix(vec3(-.48,.84,.37),lightDir,day));
   // Weave aligned with the pattern pieces, filtered out in the distance.
   vec2 fabricUV=vec2(cut.x+cut.z*.61,cut.y+cut.z*.238);
   float thread=max(.00041,.56*length(fwidth(cut)));
   float visible=1.-smoothstep(.009,.046,thread);
   float yarn=1.-smoothstep(.0008,.007,thread);
   vec2 weave=texture2D(textureRG,fabricUV*3.77).rg-.5;
   float grain=yarn*sin(1942.*fabricUV.x)*sin(1713.*fabricUV.y);
   if(kind==8.){
     float blink=1.-smoothstep(.009,.024,abs(fract(windTime*(.229+.092*fract(seed*.351))+seed*.437)-.5));
     float attention=1.28*sin(seed+windTime*1.16);
     float whisker=longHair?.0:.13+.986*fract(seed*.723);
     vec3 faceColor=face(pigment,cut-vec3(.0,1.381,.0),n,v,key,
       vec4(blink,attention,whisker,.42+.58*sin(seed*14.28)));
     gl_FragColor=vec4(faceColor,1.);return;
   }else if(kind==7.){
     vec3 h=haircut(pigment,cut-vec3(.0,1.381,.0),n,v,key);
     if(part==7.||part==10.)h=mix(h,pigment*.71,.53);
     gl_FragColor=vec4(h,1.);return;
   }
   float smoothness=.051;
   if(kind==1.||kind==2.||kind==0.){
     pigment*=1.+.127*grain+visible*(.217*weave.x+.171*weave.y);
   }
   if(kind==1.){
     smoothness=style==3.?.092:.042;
     float t=part==0.?x:abs(x-.234);
     float wrinkle=sin(y*51.+t*16.+2.1*sin(t*29.+y*22.));
     float fold=.5+.5*cos(83.*y+t*33.+wrinkle+1.41*sin(y*17.+t*36.));
     float loose=1.-smoothstep(.03,.167,abs(y-(part==0.?.911:1.035)));
     pigment*=1.+loose*(.139*wrinkle+.21*(fold-.5));
     float hem=part==0.?.802:.855;
     pigment*=1.-.25*trim(y-hem,.003,thread)-.146*(1.-smoothstep(hem,hem+.005,y));
     float seam=0.;
     if(part==0.){
       float m=y+z*.051+.042*x;
       float chest=smoothstep(.047,.093,z);
       if(style==4.||style==0.){
         float panel=1.-smoothstep(.002,.004+thread,abs(fract(m*13.053)-.5)*.077);
         float puff=sin(82.*m+1.57);
         pigment*=1.-.072*puff-.372*visible*panel;
       }else if(style==2.){
         float check1=trim(fract(18.*(x-y*.034))-.5,.067,thread*17.);
         float check2=trim(fract(y*19.3)-.5,.051,thread*17.);
         pigment*=1.-visible*(.243*check1+.206*check2);
       }
       float panel=trim(y-1.268-.41*x,.005,thread);
       seam=.611*trim(x-.168+.02*sin(9.*m),.0021,thread)+.31*panel;
       if(z>.052){
         if(style==6.){
           float apron=smoothstep(1.199,1.215,y)*(1.-smoothstep(1.216,1.227,y));
           pigment=mix(pigment,vec3(.036,.038,.044),apron);
           pigment+=vec3(.44,.22,.066)*oval(vec2(cut.x,y-1.115),vec2(.042,.034));
         }
         float zip=trim(x,.0063,thread);
         pigment=mix(pigment,vec3(.009,.015,.019),zip*visible*.88);
         float cursor=trim(x,.0047,thread)*trim(y-1.296,.021,thread);
         pigment+=visible*vec3(.29,.242,.141)*cursor;
         pigment+=yarn*.078*zip*step(.431,fract(y*196.));
         seam+=.31*trim(x-.011,.0013,thread);
         float p=trim(y-.951-1.291*(x-.132),.008,thread)*(1.-smoothstep(.036,.051,abs(x-.129)));
         seam+=.869*p;
         pigment+=.144*visible*trim(y-.936-1.291*(x-.132),.002,thread)*(1.-smoothstep(.034,.051,abs(x-.129)));
         vec2 tab=vec2(cut.x-.092,y-1.229);
         float logo=trim(tab.x,.026,thread)*trim(tab.y,.01,thread);
         pigment=mix(pigment,vec3(.023,.029,.036),visible*logo);
         pigment+=vec3(.682,.552,.289)*trim(tab.y-.004*sin(tab.x*201.),.0018,thread)*logo*visible;
       }else if(z<-.026){
         seam+=.434*trim(y-1.274+.671*x,.002,thread);
         pigment*=1.-.249*smoothstep(1.231,1.367,y);
       }
       pigment*=1.-.23*smoothstep(1.274,1.392,y);
     }else{
       float band=trim(y-1.201,.019,thread);
       if(style==0.||style==4.)pigment=mix(pigment,vec3(.692,.671,.594),.817*band);
       seam=.471*trim(y-1.154,.003,thread)+.46*trim(y-1.26,.002,thread);
       if(y<.899)seam+=.17*yarn*(.5+.5*sin(z*1261.));
     }
     pigment*=1.-visible*min(.798,seam);
   }else if(kind==2.){
     if(part==8.){
       pigment*=.867+.177*cos(59.*x+6.*z+3.*y);
       pigment*=1.-.381*trim(y-.612,.003,thread);
     }else{
       float rib=sin(1518.*(x+z*.79));
       pigment*=.912+.11*yarn*rib-.254*visible*trim(y-1.411,.003,thread);
     }
   }else if(kind==0.){
     float sag=sin(y*66.+4.*sin(z*18.)+x*31.);
     float fold=.48+.42*cos(y*93.+sin(x*52.3+y*17.)+1.78*sag+z*41.);
     float knee=1.-smoothstep(.032,.147,abs(y-.465));
     float boot=1.-smoothstep(.15,.313,y);
     float seam=trim(z+.009,.0025,thread)*smoothstep(.14,.166,x);
     float side=trim(y-.641+.342*z,.002,thread);
     pigment*=1.+(knee+boot)*(.148*sag+.183*(fold-.5))-.431*visible*(seam+side);
     pigment*=1.-.526*smoothstep(.679,.841,y);
   }else if(kind==6.||kind==13.){
     pigment*=1.+.182*grain+.296*weave.g;
     if(part==6.){
       float zip=trim(z+.164,.007,thread)+trim(y-1.045,.0031,thread);
       float flap=trim(y-1.234+.297*x,.0026,thread);
       float emblem=trim(x,.052,thread)*trim(y-1.156,.022,thread);
       pigment*=1.-.55*visible*min(1.,zip+flap);
       pigment=mix(pigment,vec3(.549,.326,.116),.89*emblem*visible);
       pigment+=vec3(.491,.542,.527)*visible*(trim(y-1.014,.006,thread)+trim(y-1.151-.005*cos(x*263.),.0022,thread)*emblem);
       pigment+=vec3(.177,.117,.051)*visible*trim(cut.x-.09,.005,thread)*trim(y-1.03,.023,thread);
     }else{
       pigment*=1.-visible*.442*trim(y-1.606,.004,thread);
     }
   }else if(kind==11.){
     pigment*=.682+.263*(weave.g+1.);
     if(part==6.)pigment+=visible*vec3(.137,.128,.106)*trim(y-1.105,.017,thread);
   }else if(kind==12.||kind==5.){
     smoothness=.064;
     float heel=1.-smoothstep(-.088,-.033,z);
     if(kind==12.){
       pigment=mix(pigment,vec3(.017,.021,.028),.716*heel);
       float welt=trim(y-.079+.118*z,.002,thread);
       float inset=trim(z-.024+1.12*(y-.078),.017,thread);
       pigment*=1.-visible*(.275*welt+.478*inset);
       pigment*=1.-.791*smoothstep(.081,.143,y);
     }else if(y<.056){
       pigment*=1.-.396*trim(y-.031,.002,thread);
       pigment*=.914+.192*yarn*sin(z*449.);
     }else{
       float lace=trim(fract(z*85.+cut.x*11.)-.5,.172,thread*78.);
       pigment*=.361+visible*lace*.706;
     }
   }else if(kind==4.){
     smoothness=.119;
     float a=atan(cut.x-.142,z-.061);
     float panel=abs(fract(a*1.27324)-.5);
     pigment*=1.-.212*panel-.23*trim(panel-.482,.016,thread);
     pigment+=vec3(.138,.134,.115)*trim(y-1.86-(z-.061)*.114,.004,thread);
   }else if(kind==14.){
     float glass=trim(x,.032,thread)*trim(y,.067,thread);
     float lens=oval(vec2(cut.x+.018,y-.051),vec2(.012));
     pigment=mix(vec3(.073,.08,.084),vec3(.013,.017,.019),glass);
     if(z<-.005)pigment+=glass*mix(vec3(.056,.156,.226),vec3(.451,.63,.79),smoothstep(-.017,.013,y));
     if(z>.005)pigment+=lens*vec3(.031,.071,.123);
     smoothness=.247;
   }else if(kind==3.){
     pigment*=1.-.35*smoothstep(1.377,1.471,y);
     pigment*=1.-.27*trim(y-.752,.002,thread);
   }
   vec3 sun=key;
   float d=.468+.51*max(.0,dot(sun,n))+.169*n.y;
   d*=.84+.16*smoothstep(.013,.19,y);
   float shine=smoothness;
   vec3 col=pigment*d*mix(vec3(.688,.725,.823),mix(vec3(1.),vec3(1.247,.917,.783),gold),day);
   col+=vec3(.37,.51,.71)*(.11+shine)*pow(max(0.,1.-dot(n,v)),3.);
   col+=vec3(.96,.56,.31)*shine*pow(max(0.,dot(reflect(-v,n),sun)),29.);
   gl_FragColor=vec4(col,1.);
 }`;
