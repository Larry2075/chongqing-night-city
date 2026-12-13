export const vertex=`
 attribute vec3 fabric;
 attribute vec4 waypoint,gait;
 varying vec3 albedo,N,P,cut;
 flat varying float kind;
 uniform float dusk;
 const float tau=6.283185307;
 vec3 dye(float key){
   if(key<.5)return vec3(.283,.074,.052);
   if(key<1.5)return vec3(.024,.129,.152);
   if(key<2.5)return vec3(.067,.104,.172);
   if(key<3.5)return vec3(.49,.298,.108);
   if(key<4.5)return vec3(.31,.297,.259);
   if(key<5.5)return vec3(.074,.136,.094);
   return vec3(.184,.067,.153);
 }
 mat2 rotate(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
 void main(){
   vec3 v=position/8192.;
   cut=v;N=normal;
   float part=fabric.x,id=fabric.y;kind=id;
   float phase=gait.x,beat=cos(phase);
   float up=.019*cos(2.*phase+3.14159);
   bool rain=gait.w<8.&&dusk<.5,cook=gait.w>=16.;
   float coat=mod(gait.w,8.),seed=gait.z+coat*7.;
   float style=mod(seed,5.);
   bool longHair=style==1.||style==2.;
   bool bag=!cook&&mod(seed,3.)==1.;
   if(cook){up=.005*beat;longHair=false;style=4.;}
   if((part==6.&&!bag)||(part==7.&&!longHair)||(part==8.&&style!=2.)||
      (part==9.&&(style!=4.||rain))||(part==10.&&style!=3.)||
      ((part==3.||part==4.)&&!rain)){
     gl_Position=vec4(2.,2.,2.,1.);P=v;albedo=vec3(0.);return;
   }
   if(abs(part)==1.){
     // A fixed foot during stance. The swing leg bends around its knee
     // with the shin rotating back, instead of sliding along the ground.
     float cycle=cook?.247:fract(phase/tau+(part>0.?.0:.5));
     float t=clamp(cycle*2.-1.,0.,1.);
     float travel=1.27*(cycle<.5?.25-cycle:.5*smoothstep(.0,1.,t)-.25);
     float lift=.145*sin(t*3.14159);
     float ankle=.104+lift,hip=.899+up;
     vec2 delta=vec2(ankle-hip,travel);
     float h2=max(dot(delta,delta),.001);
     float arch=sqrt(max(.0,.431*.431/h2-.25));
     vec2 knee=vec2(hip,0.)+delta*.5+vec2(delta.y,-delta.x)*arch;
     if(v.y<=.15&&id!=0.){
        mat2 toe=rotate(lift*(t*5.8-3.7));
        v.yz=toe*(v.yz-vec2(.104,0.))+vec2(ankle,travel);
        N.yz=toe*N.yz;
     }else{
        vec2 k=vec2(.476,0.);
        vec2 offset=v.y>.476?mix(knee-k,vec2(up,0.),clamp((v.y-.476)/.411,.0,1.)):
             mix(vec2(lift,travel),knee-k,clamp((v.y-.104)/.372,.0,1.));
        v.yz+=offset;
     }
     v.x+=part*.024*max(0.,(.75-v.y));
     // Tuck trousers inside the coat at the hip, including the knee swing.
     float belt=style==2.?.666:.798;
     float tuck=smoothstep(belt-.117,belt+.047,v.y);
     v.xz*=1.-vec2(.196,.48)*tuck;
   }else{
     if(cook&&(part==2.||part==5.)){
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
       v.x-=.05*arm;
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
     if(v.y>1.432&&part!=3.&&part!=4.){
       if(id==7.&&part==0.){
         if(!longHair){
            v.xz*=1.036;
            v.y+=.023*max(0.,v.z*7.);
         }else if(style==2.){
            v.x+=.016*smoothstep(.021,.13,v.z);
            v.z+=.011;
            v.y+=.023*smoothstep(1.59,1.69,v.y);
         }
       }
       if(part==0.||part==7.)v.x*=1.076-.043*mod(seed,4.);
       mat2 glance=rotate(.049*sin(phase+.4)+.16*sin(seed+phase*.162));
       v.xz=glance*v.xz;N.xz=glance*N.xz;
       v.y+=(v.y-1.432)*.041;
     }
     if(part==3.||part==4.)v.x+=.014*beat;
     else if(part!=5.||!rain){
       v.z+=.037*(v.y-.89)+.214*v.x*beat*clamp((v.y-.92)*2.6,0.,1.);
       v.x+=.026*sin(phase)*clamp((v.y-.827)*2.11,0.,1.);
     }
     v.y+=up;
   }
   float stature=longHair?.818:.883;
   v.x*=stature+.037*mod(seed,5.);
   v.z*=.93+.037*mod(seed,4.);
   vec3 pants=mix(vec3(.026,.029,.048),dye(coat)*.17,.54);
   albedo=pants;
   if(id==1.)albedo=mix(dye(gait.z)*(.72+mod(coat,3.)*.27),vec3(.704,.669,.61),step(5.5,coat));
   if(id==2.)albedo=dye(coat)*.62;
   if(id==1.&&part==0.&&style==0.)albedo*=mix(vec3(.67),vec3(1.0),smoothstep(1.10,1.192,v.y));
   if(id==1.&&part!=0.){
     if(style==3.)albedo=mix(albedo,vec3(.551,.519,.443),.86);
     if(cut.y<.908)albedo*=.49;
     if(style==4.&&cut.y>1.081&&cut.y<1.239)albedo=vec3(.64,.65,.657);
   }
   if(id==3.||id==8.)albedo=vec3(.512,.271,.158)*(.84+.1*mod(seed,5.));
   if(id==4.)albedo=dye(coat)*1.29;
   if(id==5.)albedo=vec3(.464,.459,.441);
   if(id==6.)albedo=dye(coat)*.38;
   if(id==7.)albedo=mix(vec3(.026,.017,.014),vec3(.106,.049,.026),mod(gait.z,3.)*.399);
   if(id==10.||id==11.)albedo=vec3(.014,.016,.018);
   if(id==12.)albedo=(style==1.||style==4.)?vec3(.714,.688,.641):pants*.68;
   if(cook&&id==1.){
      albedo=vec3(.918,.81,.601);
      if(part==0.&&cut.y<1.218&&abs(cut.x)<.181)albedo=mix(vec3(.336,.025,.008),dye(coat),.569);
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
 uniform float dusk;
 float oval(vec2 st,vec2 radius){
   float x=length(st/radius);
   return 1.-smoothstep(.48,1.1,x);
 }
 void main(){
   vec3 v=normalize(cameraPosition-P),n=normalize(N);
   if(dot(n,v)<0.)n=-n;
   float x=abs(cut.x),y=cut.y,z=cut.z;
   vec3 pigment=albedo;
   float dx=max(.0001,fwidth(cut.x));
   float sharp=1.-smoothstep(.009,.038,dx);
   if(kind==8.&&z>.063){
     vec2 p=vec2(x-.038,y-1.555);
     float lip=oval(vec2(x,y-1.482-7.*x*x),vec2(.025,.005));
     float eye=oval(p,vec2(.015,.0056));
     float socket=oval(p,vec2(.025,.014));
     float brow=oval(p-vec2(.001,.021-.153*abs(p.x)),vec2(.026,.005));
     pigment*=1.-sharp*(.268*socket+.658*eye+.7*brow);
     pigment*=mix(vec3(1.),vec3(.72,.34,.38),lip*sharp);
     pigment+=vec3(.048,.012,.011)*oval(p+vec2(-.012,.035),vec2(.033,.023));
   }else if(kind==1.){
     float band=1.-smoothstep(.006,.014+dx,abs(y-.824));
     pigment*=1.-.24*band;
     if(z>.062&&x<.141){
       float zip=1.-smoothstep(.002,.006+dx,x);
       float pocket=oval(vec2(x-.115,y-.998-.83*(x-.115)),vec2(.03,.01));
       pigment*=1.-sharp*(.66*zip+.54*pocket);
       pigment+=sharp*.036*oval(vec2(x-.103,y-1.256),vec2(.024,.007));
     }
   }
   vec3 sun=normalize(vec3(-.673,.82,.46));
   float d=.358+.43*max(.0,dot(sun,n))+.21*n.y;
   float shine=kind==4.?.29:kind==7.?.141:.055;
   vec3 col=pigment*d;
   col+=vec3(.37,.51,.71)*(.11+shine)*pow(max(0.,1.-dot(n,v)),3.);
   col+=vec3(.96,.56,.31)*shine*pow(max(0.,dot(reflect(-v,n),sun)),29.);
   gl_FragColor=vec4(col,1.);
 }`;
