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
 if(domestic){
   // Inferred infill, fired brick and small ceramic tiles. Deep weather
   // bands vary independently of the building code and window pattern.
   vec2 uv=bay*vec2(11.7,22.);
   uv.x+=.5*mod(floor(uv.y),2.);
   float mixKey=fract(seed*.3981);
   float rain=hash(vec2(floor(bay.x*41.),seed+377.));
   float fade=1.-smoothstep(.014,.074,max(fw.x,fw.y));
   vec2 join=abs(fract(uv)-.5);
   float seam=smoothstep(.442,.486,max(join.x,join.y));
   vec3 block=vec3(.282,.125,.068)*(.557+.513*mixKey+.293*hash(floor(uv)));
   block=mix(block,vec3(.271,.236,.216),seam*.81*fade);
   if(floors>10.){
     // Paired runs of stone piers and recessed balcony bays on the two
     // river-facing compounds. Continue the colour blocks at long range.
     float rib=max(1.-smoothstep(.13,.31,endDist),band(f.x-.97,.078,fw.x));
     float belt=max(band(f.y-.119,.049,fw.y),1.-smoothstep(.002,.111,roofDist));
     float pier=step(.79,columnKey);
     vec3 tile=mix(vec3(.325,.238,.168),vec3(.56,.484,.393),.33+.67*mixKey);
     wall=tile*mix(.79,1.,up)*(.73+.27*modular);
     wall=mix(wall,vec3(.198,.159,.126),.71*pier);
     wall=mix(wall,vec3(.601,.531,.425),max(rib,belt)*.79*detailWide);
     wall*=.772+.228*smoothstep(.82,2.15,bay.y);
     wall*=1.-seam*.096*fade;
   }else if(mixKey<.24)wall=mix(wall,block,.94);
   else if(mixKey<.54){
     wall=mix(wall,vec3(.501,.462,.319),.35);
     wall*=1.-seam*.19*fade;
   }else if(mixKey<.748)wall=mix(wall,vec3(.09,.151,.147),.415);
   else wall=mix(wall,vec3(.122,.114,.102),.374);
   float splash=(.064+.225*rain+.217*modular)*max(1.-smoothstep(.0,.82,bay.y),1.-smoothstep(.0,.35,roofDist));
   wall*=1.-splash-.131*step(.54,rain)*band(f.y-.125,.078,fw.y)*detail;
   float border=max(band(f.x-.96,.042,fw.x),band(f.y-.923,.032,fw.y));
   wall=mix(wall,plaster*.71,.46*border*detail);
 }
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
 if(domestic){
   span.x=clamp(span.x+modular*.112-.074,.173,.424);
   span.y=clamp(span.y-.065+.068*id,.247,.348);
   if(floors>10.)span+=vec2(.024,.045);
 }
 span.x-=blank*.164;
 if(terracotta){
    float floorStrip=band(f.y-.17,.051,fw.y);
    float jamb=band(abs(f.x-.497)-span.x-.025,.025,fw.x);
    float frame=band(abs(f.y-.53)-span.y-.022,.021,fw.y);
    float trim=max(max(frame,jamb)*band(f.x-.5,span.x+.05,fw.x)*band(f.y-.53,span.y+.048,fw.y),floorStrip);
    wall=mix(vec3(.461,.154,.071)*(.87+.21*room),vec3(.801,.766,.649),trim);
    wall*=1.-detail*.137*band(fract(bay.y*13.)-.5,.044,fw.y*13.);
 }
 if(!domestic||shop)span=mix(span,vec2(.44,.429),pedestal*.92);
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
 if(!domestic&&office<.5&&detail>.0&&room>.53){
   vec2 q=(f-vec2(.715,.119))*vec2(4.5,7.1);
   vec2 shadow=q+vec2(.115,.25);
   c*=1.-.42*step(max(abs(shadow.x),abs(shadow.y)),.54)*detail;
   float panel=band(q.x,.49,fw.x*4.5)*band(q.y,.46,fw.y*7.1);
   vec3 unit=plaster*1.221*(1.-.34*step(.348,-q.y));
   unit*=1.-smoothstep(-.34,-.298,-length(q+vec2(.083,0.)))*(.57+.24*line);
   c=mix(c,unit,detail*panel);
 }
 if(domestic){
   vec2 r=abs(pos)-span;
   float reveal=band(max(r.x,r.y)-.016,.013,max(fw.x,fw.y));
   float grate=band(fract(bay.x*11.)-.5,.057,fw.x*11.);
   float pair=band(abs(f.y-.471)-.132,.009,fw.y);
   float grille=max(grate,pair)*step(.68,modular)*aperture;
   c=mix(c,mix(vec3(.061,.053,.042),vec3(.373,.362,.314),id),
     max(grille,.881*reveal)*detail);
   float muntin=band(abs(f.x-.5)-.166,.008,fw.x)*step(.63,scheme);
   c=mix(c,vec3(.186,.195,.19),muntin*aperture*detail);
   // Ground-floor shutters and stairwell glazing sit behind the jambs.
   if(shop&&bay.y<1.&&width>=2.){
     float leaf=band(f.x-.50,.363,fw.x)*band(f.y-.378,.378,fw.y);
     float transom=band(f.y-.623,.012,fw.y);
     float handle=band(abs(f.x-.5)-.051,.009,fw.x)*band(f.y-.356,.067,fw.y);
     float stepStone=band(f.y-.039,.041,fw.y);
     float slat=band(fract(f.y*36.)-.5,.156,fw.y*36.);
     float edging=band(abs(f.x-.5)-.349,.014,fw.x);
     vec3 base=wall;
     vec3 entry=mix(vec3(.058,.083,.102),glass,step(.201,f.y));
     entry=mix(entry,vec3(.052,.043,.036),max(edging,max(transom,band(f.x-.5,.012,fw.x))));
     entry+=vec3(.475,.453,.361)*handle;
     vec3 shutter=mix(vec3(.111,.126,.126),vec3(.325,.268,.173),step(.46,id))*(.738+.23*slat);
     shutter*=1.-.47*edging;
     bool portal=cell.x==floor(width*mod(seed*73.,256.)/256.);
     vec3 infill=portal?entry:mix(shutter,glass,step(.6,modular));
     base=mix(wall*.78,infill,leaf);
     float over=band(f.y-.846,.076,fw.y);
     vec3 trim=mix(vec3(.039,.107,.099),vec3(.312,.062,.025),step(.5,scheme));
     base=mix(base,trim*(.85+.16*room),over);
     base+=.071*band(f.y-.904,.007,fw.y);
     base=mix(base,vec3(.155,.151,.152),stepStone);
     c=mix(c,base,detail);
   }
 }
 c=mix(c,alloy,(.39*corner+.29*top)*detailWide);
 c*=.664+.332*smoothstep(.0,.356,up);
 gl_FragColor=vec4(c,1.);return;
}
`;
