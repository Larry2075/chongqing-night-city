// World-space weather for the final pass. Only light comes from the mirror
// camera. Wave phases follow the water surface through a turn or a zoom.
export const atmosphere=`
vec3 mistColor(vec3 d){
 float amber=pow(max(dot(d,normalize(vec3(-.59,.06,-.8))),0.),6.);
 float lilac=pow(max(dot(d,normalize(vec3(.91,.015,.39))),0.),9.);
 vec3 night=vec3(.013,.035,.060)+amber*vec3(.049,.013,.006)+lilac*vec3(.037,.009,.031);
 float west=smoothstep(-.3,1.,dot(d.xz,vec2(-.88,-.475)));
 vec3 gold=mix(vec3(.093,.179,.334),vec3(.346,.133,.081),west);
 return mix(night,gold,dusk);
}
vec3 skyline(vec3 d){
 float h=max(d.y,0.);
 vec2 q=d.xz/(.14+h)+vec2(time*.006,0.);
 float banks=clouds(q*.67+vec2(.11,8.1));
 float fold=field(q*vec2(2.2,3.6)+banks*1.32+.008*time);
 float a=mix(.49,banks*.82+.18*fold,smoothstep(-.028,.103,d.y));
 vec3 horizon=mistColor(d);
 vec3 zenith=mix(vec3(.002,.006,.019),vec3(.014,.023,.049),a*a);
 vec3 c=mix(zenith,horizon,exp(-h*6.4));
 c*=.56+smoothstep(.26,.75,a)*.93;
 // Low clouds catch the reflected colour of the city.
 float light=exp(-abs(d.y-.075)*9.)*smoothstep(.32,.74,a);
 c+=light*vec3(.056,.031,.018);
 // Rose light in the west, a cooler blue vault above the eastern ridge.
 if(dusk>.0){
   float west=clamp(dot(d,normalize(vec3(-.88,.03,-.475))),0.,1.);
   float low=exp(-h*4.6);
   vec3 blue=mix(vec3(.012,.037,.109),vec3(.126,.236,.435),low);
   vec3 evening=mix(blue,horizon,low);
   vec2 s=d.xz/(.067+h)*vec2(.44,.91);
   float curl=clouds(s+vec2(.017*time,1.7));
   float layer=field(s*vec2(1.8,6.5)+vec2(.025*time,1.53*curl));
   float mass=smoothstep(.31,.66,.59*curl+.24*layer+.17*banks)*smoothstep(.012,.061,h);
   vec3 shade=mix(vec3(.015,.036,.103),vec3(.154,.122,.178),low);
   float silver=exp(-abs(.62-curl)*14.)*pow(west,3.);
   vec3 cloud=shade+(layer*.084+silver*.197)*vec3(1.,.65,.47);
   evening=mix(evening,cloud,.81*mass);
   evening+=vec3(.883,.262,.062)*pow(west,9.)*exp(-abs(h-.044)*18.)*(1.-mass*.81);
   evening+=vec3(.201,.058,.012)*pow(west,3.)*exp(-abs(h-.127)*14.)*(1.-mass);
   c=mix(c,evening,dusk);
 }
 // Beyond the physical heightfield only atmospheric scattering remains.
 float farHaze=1.-smoothstep(-.12,.04,d.y);
 c=mix(c,horizon*vec3(.42,.51,.62),.72*farHaze);
 return c;
}
`;
export const rings=`
float rippleRing(vec2 q,float t){
 vec2 k=floor(q);
 vec2 p=fract(q)-.5+(vec2(hash12(k),hash12(k+3.14))-.5)*.19;
 float cycle=fract(t+hash12(k+17.));
 float r=length(p)-cycle*.385;
 return (1.-cycle)*sin(r*92.)*exp(-abs(r)*22.);
}
`;
export const riverLight=`
uniform vec4 boat[BOATS],skiff,propulsor;
vec3 foam(vec2 q,float phase,float chop){
 float crests=0.,shadow=0.;
 for(int i=0;i<BOATS;i++){
   vec4 b=boat[i];
   vec2 v=q-b.xy;
   if(dot(v,v)>340.)continue;
   vec2 p=mat2(b.z,b.w,-b.w,b.z)*v;
   float stern=max(0.,-p.x-8.7),bow=max(0.,p.x-5.);
   float bank=abs(p.y)-1.83+.115*bow*bow-.26*stern;
   float m=(1.-smoothstep(8.7,14.,-p.x))*(1.-smoothstep(8.2,10.,p.x));
   float front=bank+.18*sin(p.x*1.61+phase*4.)+.21*(chop-.5);
   float line=exp(-abs(front-.14)*6.)+.53*exp(-abs(front-.66)*5.);
   crests+=m*line*(.17+.83*chop);
   shadow+=m*(1.-smoothstep(-.03,.68,bank));
 }
 vec3 c=vec3(.118,.154,.164)*crests-vec3(.009,.012,.014)*shadow;
 vec2 delta=q-skiff.xy;
 if(dot(delta,delta)<117.){
   float u=dot(delta,skiff.zw),v=delta.x*skiff.w-delta.y*skiff.z;
   float rate=smoothstep(.0,14.,abs(propulsor.x));
   float x=max(0.,-u-1.21);
   float side=abs(v)-.46+.284*max(u-.19,0.)*max(u-.19,0.);
   float m=(1.-smoothstep(1.04,1.57,u))*(1.-smoothstep(0.,.74,x));
   vec2 spin=mat2(.77,-.638,.638,.77)*vec2(u,v);
   float turbulence=.621*field(spin*21.+chop+vec2(time*(.42+rate*4.11),.43*time));
   turbulence+=.379*field(spin.yx*59.+turbulence+time*.489);
   float rim=side+.155*(chop-.5)+.084*(turbulence-.5);
   float spray=exp(-abs(rim-.094)*18.)*(.33+.652*turbulence);
   c*=1.-m*.357*(1.-smoothstep(.0,.193,side));
   c+=vec3(.52,.71,.7)*m*spray*(.19+.81*rate);
   float jet=exp(-abs(v+.13*propulsor.y*x)*2.87)*
    (1.-smoothstep(.31,3.91,x))*smoothstep(1.14,1.47,-u);
   float wake=abs(v+.094*propulsor.y*x*x)-.53-.235*x+.36*(chop-.5);
   c+=vec3(.338,.405,.412)*(.17+.68*turbulence)*rate*
      (jet+.42*exp(-abs(wake)*5.4)*(1.-smoothstep(1.8,5.8,x))*(1.-smoothstep(-.09,.76,u)));
   c+=vec3(.029,.219,.301)*exp(-abs(v)*3.41-abs(u+1.23)*2.87)*(1.-day);
 }
 return c;
}
vec3 water(vec3 p,vec3 ray,float dist){
 vec2 q=p.xz, flow=mat2(.92,-.392,.392,.92)*q;
 float phase=time*.523599;
 float pixel=max(length(dFdx(q)),length(dFdy(q)));
 float fine=1.-smoothstep(.035,.31,pixel);
 float mid=1.-smoothstep(.19,1.65,pixel);
 float farRiver=smoothstep(40.,690.,dist);
 vec2 current=vec2(sin(phase),cos(phase));
 float swell=field(flow*vec2(.077,.29)+.25*current);
 float curl=field(flow*vec2(.27,1.13)+swell*.92-.46*current.yx);
 float chop=field(flow*vec2(.78,3.9)+vec2(curl,-curl)+.52*current);
 float micro=field(flow*vec2(1.6,11.5)+vec2(-.33,.58)*time+chop);
 float rings=0.;
 if(pixel<.15)rings=rippleRing(q*1.33,time*1.75)*fine;
 float across=field(flow.yx*vec2(.14,.87)+.65*current.yx+curl);
 float weight=abs(ray.x)*.6;
 curl=mix(curl,across,weight);
 float slope=(swell-.5)*.40+(curl-.5)*.86+(chop-.5)*mid*.68+(micro-.5)*.45*fine+.46*rings;
 float vx=(field(flow.yx*vec2(.17,.44)+.38*current)-.5)*.86+mid*(chop-.5)*.49;
 // The reflected horizon is at the vertically flipped screen position for
 // both the centred flight lens and the off-axis introductory camera.
 vec2 st=vec2(uv0.x,1.-uv0.y);
 float spread=mix(1.,.64,farRiver)*(p.y>1.?.164:1.);
 vec2 centre=st+spread*vec2(.008*vx,.081*slope-.011);
 float jitter=hash12(floor(uv0/px))-.5;
 float glint=smoothstep(.43,.8,mix(curl,chop,mid*.62));
 float column=.045+.052*glint+.036*abs(slope);
 vec3 light=vec3(0.);
 float sum=0.;
 for(int i=0;i<WATER_TAPS;i++){
   float f=(float(i)+.5+.49*jitter)/float(WATER_TAPS)*2.-1.;
   float w=1.-.79*abs(f);
   vec2 uv=centre+vec2(.0027*vx*f,column*f*spread);
   vec3 m=texture2D(mirrorMap,clamp(uv,mirPx,1.-mirPx)).rgb;
   float bright=smoothstep(.063,.71,max(m.r,max(m.g,m.b)));
   light+=w*m*(1.+.92*bright);sum+=w;
 }
 light/=sum;
 float glancing=pow(1.-clamp(-ray.y,0.,1.),3.);
 float edge=smoothstep(.0,.05,centre.y)*(1.-smoothstep(.958,1.,centre.y));
 // Keep the ripples dark between the alternating specular strips.
 float spec=(.59+.24*curl+1.12*glint*glint)*(1.+.42*slope);
 // Centre of the mixing shear from the summer Sentinel-2 red band.
 // It curves around the spit, then unravels into the downstream channel.
 float reach=clamp(q.y-246.,0.,267.);
 float axis=339.-reach*(.024+.00077*reach);
 float shear=axis-q.x+5.*(swell-.46)+3.*(curl-.5);
 float width=4.+reach*.178;
 float clear=smoothstep(-width,width,shear)*(1.-smoothstep(340.,556.,q.y));
 clear=p.y>1.?.921:clear*smoothstep(-229.,-44.,q.y);
 if(day>.5){
   vec3 jade=vec3(.026,.136,.125),tan=vec3(.208,.178,.107);
   vec3 base=mix(tan,jade,clear)*(.711+.404*swell);
   vec3 v=normalize(vec3(vx*.19,1.,slope*.16));
   vec3 d=reflect(ray,v);
   float highlight=pow(max(0.,dot(d,sun)),187.);
   float fres=.076+.86*glancing;
   if(p.y>1.){
      base=mix(vec3(.019,.072,.051),vec3(.057,.186,.124),swell);
      fres=.373+.559*glancing;
   }
   vec3 c=mix(base,mix(airColor(d)*.59,light*.56,edge),fres);
   c+=glint*vec3(.046,.046,.037)+sunColor()*highlight*2.8;
   c+=foam(q,phase,chop)*1.46;
   return c;
 }
 vec3 clay=vec3(.019,.016,.016);
 vec3 jade=vec3(.0026,.029,.028);
 vec3 waterBody=mix(clay,jade,clear);
 float west=pow(max(0.,dot(ray.xz,vec2(-.88,-.475))),5.);
 vec3 afterglow=mix(vec3(.022,.059,.13),vec3(.112,.058,.041),west);
 waterBody+=dusk*(mix(vec3(.048,.022,.012),vec3(.002,.033,.031),clear)+afterglow*(.38+glancing*.51));
 float seam=(1.-smoothstep(0.,width,abs(shear)))*smoothstep(234.,264.,q.y)*(1.-smoothstep(303.,485.,q.y));
 waterBody+=seam*vec3(.007,.012,.012)*(.38+curl);
 waterBody*=.82+.28*smoothstep(.09,.46,-ray.y);
 vec3 c=waterBody*(.73+.47*swell)+vec3(.004,.011,.014)*glint;
 c+=light*spec*(.52+.62*glancing)*edge;
 c+=dusk*vec3(.372,.161,.041)*pow(west,7.)*glint*glint*(.17+.68*glancing);
 c+=vec3(.017,.028,.033)*abs(rings);
 c+=foam(q,phase,chop);
 return c;
}`;
