// Reconstruct a lit surface from the scene depth, sharing the HDR scene and
// ambient occlusion taps with the rainy-night optics.
export const daylight=`
vec3 daylightFrame(vec2 uv,vec3 color,vec3 p,vec3 n,vec3 ray,float range,float z,float footprint,bool sky){
 float glare=max(0.,dot(ray,sun));
 float grain=hash12(floor(uv/px))-.5;
 if(sky)color=daylightSky(ray);
 else{
   float up=max(0.,n.y);
   float bank=.19+min(.8,abs(eye.y)*z*(1.6e-7/camNear));
   float sunlit=clamp(dot(n,sun),0.,1.);
   vec3 key=sunColor();
   float soft=.77+.23*smoothstep(15.,61.,p.y);
   float sunMask=min(daylightShadow(p,n,range,soft),crowdLight(p,n,range));
   if(p.y>bank){
     float ao=1.;
     if(range<114.)ao=occ(uv,z,footprint);
     float terrain=smoothstep(12.,71.,p.y);
     float luminance=dot(color,vec3(.273,.575,.152));
     float glowing=smoothstep(.60,1.6,luminance);
     vec3 bounce=mix(vec3(.375,.493,.652),vec3(.259,.321,.506),gold);
     bounce*=.83+.27*up+.18*terrain;
     float shine=pow(max(0.,dot(reflect(ray,n),sun)),57.);
     vec3 diffuse=bounce+key*(1.38*sunlit+.107)*sunMask;
     // A narrow band of warm light returns from the sunlit street.
     diffuse+=vec3(.127,.096,.069)*max(0.,1.-abs(n.y))*exp(-abs(p.y-15.)*.035);
     float detail=1.-smoothstep(.013,.18,footprint);
     if(detail>0.){
       vec2 plane=abs(n.y)>.67?p.xz:abs(n.x)>.68?p.zy:p.xy;
       float m=field(plane*vec2(14.,26.))-.5;
       float stains=field(plane*vec2(3.5,.8))-.5;
       float grit=hash12(floor(plane*113.))-.5;
       color*=1.+(m*.121+stains*.124+grit*.14)*detail*(1.-glowing);
     }
     float contact=1.;
     if(carPosition.y>0.&&range<47.){
       vec2 q=p.xz-carPosition.xz;
       vec2 forward=carMotion.xy,side=vec2(forward.y,-forward.x);
       float a=dot(q,forward),b=dot(q,side);
       float dy=p.y-carPosition.y-a*carPosition.w-b*carGround.x-carGround.z;
       float hop=carGround.y;
       float road=(1.-smoothstep(.028,.115,abs(dy)))*up;
       bool bike=bikeMode>.5;
       float shape=bike?max(abs(b)-.102,abs(a)-.333):max(abs(b)-.313,abs(a)-.753);
       float vehicle=(1.-smoothstep(.03,.096,shape))*smoothstep(.018,.124,dy-hop)*(1.-smoothstep(.52,.66,dy-hop));
       if(bike){
         float tyre=length(vec2(abs(a)-.256,b)*vec2(.74,1.));
         float body=length(vec2(max(.0,abs(a)-.192),b));
         contact*=1.-(.298*exp(-body*body*99.)+.698*exp(-tyre*tyre*449.))*road;
       }else contact*=1.-.89*(1.-smoothstep(.006,.176,shape))*road;
       contact=mix(contact,1.,1.-exp(-hop*4.47));
       vec2 projection=sun.xz/max(.218,sun.y-dot(sun.xz,forward)*carPosition.w-dot(sun.xz,side)*carGround.x);
       vec2 o=vec2(dot(forward,projection),dot(side,projection));
       vec2 x=vec2(a,b)+o*hop;
       float q1=clamp(-dot(x,o)/max(.001,dot(o,o)),.07,.31);
       vec2 body=abs(x+o*q1)-vec2(.711,.273);
       vec2 roof=abs(x+o*.409)-vec2(.344,.194);
       float edge=min(length(max(body,vec2(0.)))-.074,length(max(roof,vec2(0.)))-.093);
       if(bike){
         // Sweep the thin tyres, engine case, tank and helmet towards
         // the pavement, keeping light in the gap below the frame.
         float inv=1./max(.01,dot(o,o));
         float f=-dot(x,o);
         vec2 k=x+o*clamp(f*inv,.075,.306);
         edge=length(vec2(max(.0,abs(k.x)-.137),k.y))-.078;
         for(int i=0;i<2;i++){
           vec2 z=x+vec2((float(i)-.5)*.512,.0);
           vec2 a=z+o*clamp(-dot(z,o)*inv,.043,.178);
           edge=min(edge,length(a*vec2(.531,1.))-.052);
         }
         if(bikeMode>1.5){
           vec2 v=x+o*clamp(f*inv,.26,.522);
           edge=min(edge,length(v)-.089);
           edge=min(edge,length(x+o*.56-vec2(.015,0.))-.057);
         }
       }
       float shade=1.-smoothstep(-.018,.026,edge);
       diffuse=mix(diffuse,bounce,road*shade);
       // Painted metal and glass have their own directional BRDF.
       diffuse=mix(diffuse,mix(bounce,vec3(1.),sunMask*.81+.19),vehicle);
       ao=mix(ao,1.,.72*vehicle);
       shine*=1.-vehicle;
     }
     if(footPoint.y>0.&&range<28.){
       vec3 diff=p-footPoint.xyz;
       vec2 h=sun.xz/max(sun.y,.2);
       float d2=dot(diff.xz,diff.xz);
       if(footPoint.w>1.5){
         if(d2<.31&&diff.y<1.12){
           float cloth=tailored(diff);
           diffuse=mix(diffuse,mix(bounce,vec3(1.),.67+.33*sunMask),cloth);
           shine*=1.-cloth;
           ao=mix(ao,1.,.69*cloth);
           contact*=1.-soleShadow(diff)*up;
         }
         if(diff.y<.193&&diff.y>-.86&&d2<.44+dot(h,h)*1.95&&up>.22){
           float street=1.-smoothstep(.032,.19+.25*length(diff.xz),abs(diff.y));
           diffuse=mix(diffuse,bounce,silhouetteShadow(diff,h)*street*up);
         }
       }else{
         float ground=1.-smoothstep(.018,.108,abs(diff.y));
         contact*=1.-.54*exp(-d2*59.)*up*ground;
         vec2 r=diff.xz+h*clamp(-dot(diff.xz,h)/max(.01,dot(h,h)),0.,.58);
         diffuse=mix(diffuse,bounce,(1.-smoothstep(.059,.114,length(r)))*ground*up);
       }
     }
     float farSoft=smoothstep(92.,480.,range);
     diffuse=mix(diffuse,vec3(.89),farSoft*(texWidth.y>.19?.14:.57));
     color*=mix(diffuse,vec3(1.),glowing)*contact*(1.-min(.74,(1.-ao)*1.34));
     color+=key*shine*.088*sunMask*(1.-farSoft);
   }else{
     color*=.66+.34*sunMask;
   }
   float airMass=.000903+.00051*exp(-max(0.,p.y)*.022);
   // An observer above the valley sees the river through a short
   // column of dense haze. Integrate its exponential falloff along the
   // ray instead of applying river-level extinction over the whole view.
   float basinMix=smoothstep(33.,136.,eye.y);
   if(eye.y>33.){
     vec2 layer=max(vec2(0.),vec2(eye.y,p.y)-19.)*.0182;
     float span=abs(layer.x-layer.y);
     float path=exp(-min(layer.x,layer.y))*(span<.001?1.-.5*span:(1.-exp(-span))/span);
     airMass=mix(airMass,.000062+.00121*path,basinMix);
   }
   airMass*=1.+.18*gold;
   float fog=(1.-exp(-max(0.,range-3.)*airMass));
   float basin=smoothstep(21.,564.,range)*exp(-max(.0,p.y-29.)*.031);
   fog+=.047*basin*(1.-fog)*(1.-.92*basinMix);
   vec3 mist=airColor(ray)*mix(.417,.94,smoothstep(0.,1350.,range));
   color=mix(color,mist,fog);
   if(range>1290.)color=mix(color,daylightSky(ray),smoothstep(1290.,2780.,range));
 }
 vec3 bloom=texture2D(glareBuffer,uv).rgb,softBloom=texture2D(veil,uv).rgb;
 color+=bloom*.064+softBloom*.051;
 float halo=pow(glare,23.);
 color+=sunColor()*(.012+.047*gold)*halo*smoothstep(2.,93.,range);
 vec2 q=(uv-.5)*vec2(1.31,1.);
 color*=1.05*(1.-dot(q,q)*.325);
 float y=dot(color,vec3(.242,.664,.094));
 color=mix(vec3(y),color,1.129);
 color=max(color*vec3(1.029,1.014,.984)-vec3(.0033,.0034,.0038),vec3(0.));
 // A soft toe preserves detail in covered streets. The white point rolls
 // off gradually so the sky and sunlit pale concrete stay distinguishable.
 color=film(color*(1.128-.029*gold));
 vec3 display=mix(color*12.92,1.055*pow(color,vec3(1./2.4))-.055,step(vec3(.0031308),color));
 return clamp(display+grain*.008,0.,1.);
}`;
