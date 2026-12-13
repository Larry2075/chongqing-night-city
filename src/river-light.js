// World-space weather for the final pass. Only light comes from the mirror
// camera. Wave phases follow the water surface through a turn or a zoom.
export const atmosphere=`
vec3 mistColor(vec3 d){
 float amber=pow(max(dot(d,normalize(vec3(-.59,.06,-.8))),0.),6.);
 float lilac=pow(max(dot(d,normalize(vec3(.91,.015,.39))),0.),9.);
 return vec3(.018,.049,.079)+amber*vec3(.065,.024,.011)+lilac*vec3(.045,.013,.037);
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
 // A soft silhouette beyond the survey edge. The two ridgelines are
 // functions of azimuth, not camera translation or the weather clock.
 if(d.y<.145){
   vec2 az=normalize(d.xz+.00001);
   float folds=field(az*12.)*.030+field(az*46.)*.009+field(az*135.)*.004;
   float valley=field(az*6.+2.);
   float mist=mix(.53,field(az*8.+vec2(1.25,2.41)*d.y*17.),smoothstep(-.07,.014,d.y));
   float ridge=.014+.046*field(az*4.+17.)+folds;
   float foothills=.006+.034*valley+.51*folds;
   float slope=field(az*51.)*smoothstep(-.026,.064,d.y);
   vec3 r=horizon*vec3(.50,.56,.66)*(.81+.20*mist+.18*slope);
   c=mix(r,c,smoothstep(ridge-.010,ridge+.004,d.y));
   vec3 lower=horizon*vec3(.30,.37,.46)*(.82+.35*slope);
   float glow=exp(-abs(d.y-.008)*27.);
   c=mix(lower,c,smoothstep(foothills-.005,foothills+.008,d.y));
   c+=glow*(.21+.25*mist)*horizon;

   // Hazy folds beyond the mapped district. Project the basin onto a remote
   // cylinder so its scattered light descends naturally on high aerial shots.
   vec2 offset=eye.xz-vec2(174.,258.);
   float a0=dot(offset,az);
   float km=sqrt(max(0.,2140.*2140.-dot(offset,offset)+a0*a0))-a0;
   vec2 rim=offset+az*km;
   float h0=eye.y+km*d.y/max(.01,length(d.xz));
   float belt=field(rim*.006)*64.+field(rim*.026)*16.;
   float terrace=field(rim*.0021+9.3)*66.+belt*.7-20.;
   float limit=smoothstep(-68.,16.,h0)*(1.-smoothstep(terrace-36.,terrace+8.,h0));
   vec2 slopeUV=vec2(atan(rim.x,rim.y)*1190.,h0*.48);
   float slopeLine=field(rim*.009+3.)*31.+field(rim*.039+7.)*7.;
   float windows=hash12(floor(slopeUV));
   float strip=exp(-abs(h0-slopeLine+9.)*.39);
   float tier=.30+.70*field(slopeUV*.054);
   vec3 scattering=mix(vec3(.011,.028,.046),horizon*vec3(.79,.71,.65),.60);
   vec3 town=scattering*(.71+.39*tier);
   town+=vec3(.13,.066,.022)*(smoothstep(.83,1.,windows)*tier+strip*(.42+.38*windows));
   c=mix(c,town,.79*limit);
   c=mix(c,scattering*(.55+.24*field(rim*.011)),smoothstep(.01,.26,-d.y)*.84);
 }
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
uniform vec4 boat[BOATS];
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
 return vec3(.118,.154,.164)*crests-vec3(.009,.012,.014)*shadow;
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
 float spread=mix(1.,.64,farRiver);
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
 vec3 waterBody=mix(vec3(.003,.014,.020),vec3(.006,.010,.022),
                   smoothstep(-32.,59.,q.x-328.-.18*(q.y-205.)));
 vec3 c=waterBody*(.73+.47*swell)+vec3(.004,.011,.014)*glint;
 c+=light*spec*(.42+.55*glancing)*edge;
 c+=vec3(.017,.028,.033)*abs(rings);
 c+=foam(q,phase,chop);
 return c;
}`;
