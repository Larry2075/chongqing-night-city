// The reflected silhouette is evaluated in azimuth, not per window. Glass
// panels only add a slight normal perturbation, like a real curtain wall.
export const glazing=`
uniform vec3 sun;
uniform float day,gold;
float towerHash(float t){
 vec3 p=fract(t*vec3(.1031,.1042,.0963));
 p+=dot(p,p.yxz+38.4);
 return fract((p.x+p.y)*p.z);
}
vec3 glazing(vec3 v,vec3 n,float key,float variation,float floorRatio,float sizePx){
 vec3 r=reflect(-v,n);
 float az=(atan(r.z,r.x)+3.14159)*4.61;
 float f=fract(az);
 float id=towerHash(floor(az)+key);
 float top=towerHash(floor(az)+key+1.389)*.56+.013;
 float distortion=.009*(variation-.5);
 float height=r.y+distortion+.242*(floorRatio-.47);
 float shadow=smoothstep(height-.023,height+.01,top)*step(.058,f)*step(f,.95);
 float edge=smoothstep(.37,.39,fract(az));
 float fres=pow(clamp(1.-abs(dot(n,v)),0.,1.),3.);
 vec3 tint=mix(vec3(.147,.333,.479),vec3(.48,.638,.673),clamp(1.-height*1.6,.1,1.));
 tint=mix(tint,vec3(.79,.454,.27),gold*(.27+.62*pow(max(0.,dot(sun,r)),5.)));
 vec3 block=mix(vec3(.057,.093,.126),vec3(.25,.304,.33),id)*(.67+.33*edge);
 block*=.79+.16*step(.13,fract(height*45.))+.09*step(.24,fract(f*10.));
 vec3 reflected=mix(tint,block,shadow*.88*(1.-.68*smoothstep(.36,1.9,sizePx)));
 reflected*=.46+.35*smoothstep(-.14,.37,height)+.48*fres;
 reflected+=vec3(.92,.92,.84)*pow(max(.0,dot(r,sun)),164.)*.81;
 return reflected*(.93+.14*variation);
}
`;
export const urbanGlass=`
if(day>.5){
 vec3 viewN=face*sign(dot(face,view));
 float detailWide=1.-smoothstep(.26,1.4,max(fw.x,fw.y));
 float modular=hash(vec2(seed+33.,cell.x));
 float storey=hash(vec2(seed+3.,cell.y));
 float columnKey=hash(vec2(seed+31.,floor(cell.x/2.)));
 float room=hash(cell+vec2(wallKey,seed));
 float blind=hash(cell+vec2(seed+97.,wallKey));
 float flute=step(.72,hash(vec2(seed,wallKey+93.)));
 float corner=1.-smoothstep(.0,.26,endDist);
 float top=1.-smoothstep(.0,.42,roofDist);
 float pedestal=1.-smoothstep(.86,1.12,bay.y);
 float slab=1.-smoothstep(.35,.43,abs(f.y-.512));
 float pillar=band(fract((bay.x+.047)*.25)-.013,.012,fw.x*.25);
 float vent=step(.955,mod(cell.y,15.)/14.)*office*step(11.,bay.y);
 float balcony=step(.66,columnKey)*float(type==1.);
 float blank=step(.911,modular)*step(.11,scheme)*(1.-office);
 float sage=step(.76,scheme);
 vec3 plaster=mix(vec3(.497,.412,.325),vec3(.546,.573,.584),scheme);
 plaster=mix(plaster,vec3(.308,.255,.239),step(.78,id)*.64);
 plaster=mix(plaster,vec3(.424,.261,.173),.81*step(scheme,.18));
 vec3 alloy=mix(vec3(.231,.251,.273),vec3(.487,.503,.505),id);
 vec3 cornice=mix(vec3(.172,.138,.117),vec3(.333,.355,.36),scheme);
 vec3 wall=mix(plaster,alloy,office);
 wall*=.772+.22*up+.15*columnKey+.13*flute*modular;
 if(type>4.5){
   float fin=band(fract(bay.y*8.)-.5,.32,fw.y*8.);
   gl_FragColor=vec4(alloy*(.53+.61*fin),1.);return;
 }
 float recess=band(f.y-.47,.408,fw.y);
 float joint=max(band(f.y-.954,.012,fw.y),band(f.x-.884,.006,fw.x));
 wall*=1.-detail*(.251*joint+.194*band(f.y-.90,.031,fw.y)+.142*recess*blank);
 if(office<.5){
   float accent=step(.76,modular)*smoothstep(.0,.28,bay.y);
   wall=mix(wall,cornice,.37*accent);
   float aging=hash(vec2(floor(bay.x*11.),wallKey));
   wall*=1.-.126*aging*(.45+.55*step(.62,f.y))*detail;
 }else{
   wall*=1.-.59*(1.-slab)*detail;
   wall+=vec3(.143,.165,.157)*pillar*detailWide;
 }
 vec2 span=mix(vec2(.315+.085*balcony+.061*hotel,.312+.040*hotel),vec2(.481,.401+.074*float(type==2.)),office);
 span.x-=blank*.164;
 if(terracotta){
    float floorStrip=band(f.y-.17,.051,fw.y);
    float jamb=band(abs(f.x-.497)-span.x-.025,.025,fw.x);
    float frame=band(abs(f.y-.53)-span.y-.022,.021,fw.y);
    float trim=max(max(frame,jamb)*band(f.x-.5,span.x+.05,fw.x)*band(f.y-.53,span.y+.048,fw.y),floorStrip);
    wall=mix(vec3(.461,.154,.071)*(.87+.21*room),vec3(.801,.766,.649),trim);
    wall*=1.-detail*.137*band(fract(bay.y*13.)-.5,.044,fw.y*13.);
 }
 span=mix(span,vec2(.44,.429),pedestal*.92);
 vec2 pos=f-vec2(.497,.53);
 float px=band(pos.x,span.x,fw.x),py=band(pos.y,span.y,fw.y);
 float aperture=mix(4.*span.x*span.y,px*py,detailWide);
 float mullion=band(pos.x,.013,fw.x);
 mullion=max(mullion,(1.-office)*band(pos.y-.14,.012,fw.y));
 mullion=max(mullion,office*band(f.y-.847,.009,fw.y));
 float lip=band(pos.y+span.y+.018,.016,fw.y)*px;
 float reveal=px*band(pos.y-span.y+.036,.038,fw.y);
 float inner=band(abs(pos.x)-span.x+.026,.026,fw.x);
 float sunSide=dot(vec2(face.z,-face.x),sun.xz);
 float bevel=max(inner*step(.0,pos.x*sunSide),reveal);
 vec3 skyGlass=glazing(view,face,seed,room,up,max(fw.x,fw.y));
 vec3 tint=mix(vec3(.524,.634,.704),vec3(.582,.893,.905),scheme);
 vec3 glass=skyGlass*tint*(.413+.44*office+.178*id);
 glass+=vec3(.012,.024,.032)*(.62+.66*room);
 float slats=step(.65,blind)*step(.46*room+.1,f.y);
 float line=band(fract(bay.y*17.)-.5,.24,fw.y*17.);
 vec2 offset=vec2(dot(view.xz,vec2(face.z,-face.x)),view.y);
 vec2 hidden=pos-.173*offset/max(.25,abs(dot(face,view)));
 float curtain=step(.57,room)*step(.084+.14*blind,abs(hidden.x));
 float divider0=step(.31,abs(hidden.x));
 float ledge=step(hidden.y,-.115)*step(.38,blind)*step(-.04,hidden.x);
 glass+=mix(vec3(.106,.095,.073),vec3(.098,.111,.118),columnKey)*
   max(slats*(.64+.36*line),curtain*(1.-office))*detailWide;
 glass+=vec3(.059,.035,.018)*step(.962,room)*detailWide;
 glass*=1.-(.231*divider0+.18*ledge)*detailWide;
 glass*=1.-.48*bevel*detail;
 glass=mix(glass,mix(vec3(.046,.043,.04),alloy*.674,office),mullion*detail);
 glass=mix(glass,cornice*(.35+.43*line),vent);
 vec3 c=mix(wall,glass,aperture);
 c+=plaster*.58*lip*(1.-.76*office)*detail;
 c*=1.-.38*band(pos.y+span.y+.075,.045,fw.y)*px*detail*(1.-office);
 float rail=band(pos.y+.156,.013,fw.y);
 rail=max(rail,band(fract(bay.x*7.)-.5,.06,fw.x*7.)*step(pos.y,-.16));
 c=mix(c,vec3(.094,.097,.093),rail*balcony*detail);
 // Air conditioning condensers and their small cast shadows.
 if(office<.5&&detail>.0&&room>.53){
   vec2 q=(f-vec2(.715,.119))*vec2(4.5,7.1);
   vec2 shadow=q+vec2(.115,.25);
   c*=1.-.42*step(max(abs(shadow.x),abs(shadow.y)),.54)*detail;
   float panel=band(q.x,.49,fw.x*4.5)*band(q.y,.46,fw.y*7.1);
   vec3 unit=plaster*1.221*(1.-.34*step(.348,-q.y));
   unit*=1.-smoothstep(-.34,-.298,-length(q+vec2(.083,0.)))*(.57+.24*line);
   c=mix(c,unit,detail*panel);
 }
 c=mix(c,alloy,(.39*corner+.29*top)*detailWide);
 c*=.664+.332*smoothstep(.0,.356,up);
 gl_FragColor=vec4(c,1.);return;
}
`;
