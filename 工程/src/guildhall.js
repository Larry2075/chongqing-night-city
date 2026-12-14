// Huguang Guild Hall. Ochre limewash over a stone plinth, screens made
// of interlocking dark timber. The carved inserts resolve only at street scale.
export const screenPaint=`
vec3 hall(vec3 normal,vec2 fw,vec2 f,float side){
  vec3 w=cameraPosition-viewDir;
  float size=max(fw.x,fw.y);
  float near=1.-smoothstep(.042,.252,size);
  float fine=1.-smoothstep(.007,.057,size);
  float top=info.z-bay.y;
  float edge=min(bay.x,info.w-bay.x);
  float mood=rand2(vec2(info.x,41.*floor(9.*side)));
  float seed=rand2(vec2(floor(bay.x),floor(bay.y))+info.x);
  float light=dot(normal,sun);
  vec3 ambient=mix(vec3(.593,.671,.776),vec3(.81,.826,.857),.5+.5*side);
  ambient+=vec3(.641,.53,.404)*abs(light);
  float occlusion=mix(.477,1.,smoothstep(.0,.31,top));
  float grain=rand2(floor((w.xz+vec2(w.y,-w.y))*96.));
  vec3 paint=vec3(.621,.30,.053)*(.86+.201*mood+.152*(grain-.5)*fine);
  vec3 beam=vec3(.102,.035,.016)*(.74+.36*seed);
  vec3 brass=vec3(.46,.232,.054);
  if(bay.y<.071){
    vec2 masonry=vec2(dot(w.xz,vec2(-normal.z,normal.x))*2.51,w.y*8.1);
    masonry.x+=.5*mod(floor(masonry.y),2.);
    vec2 lip=abs(fract(masonry)-.5);
    float grout=max(smoothstep(.462,.495,lip.x),smoothstep(.39,.5,lip.y));
    float tone=.681+.52*rand2(floor(masonry))-.28*grout*near;
    paint=vec3(.168,.15,.124)*tone;
    paint+=vec3(.085)*strip(bay.y-.043,.02,fw.y);
    paint+=vec3(.052*(grain-.5)*fine);
    return paint*mix(vec3(.186,.189,.213),ambient,day);
  }
  vec3 lamp=vec3(0.);
  float post=strip(.5-abs(f.x),.037,fw.x);
  float belt=strip(f.y-.412,.083,fw.y);
  float clearWall=step(.743,mood);
  float apex=strip(top-.068,.068,fw.y);
  paint=mix(paint,beam,(1.-clearWall)*max(post,belt));
  float lattice=0.;
  if(clearWall<.5){
    float gate=step(.763,seed)*step(bay.y,1.);
    vec2 opening=vec2(strip(f.x,.345,fw.x),strip(f.y+.039+.042*gate,.318+.05*gate,fw.y));
    float frame=opening.x*opening.y;
    float baluster=strip(abs(f.x)-.176,.013,fw.x);
    float crossbar=strip(f.y+.174,.014,fw.y);
    vec2 q=vec2(f.x*8.6,f.y*10.3);
    vec2 fret=abs(fract(q)-.5);
    float panel=max(strip(abs(f.x)-.087,.009,fw.x),strip(abs(f.x)-.26,.009,fw.x));
    float latticeLine=max(strip(fret.x,.076,fw.x*8.6),strip(fret.y,.086,fw.y*10.3));
    float diamond=strip(abs(fret.x+fret.y-.453),.062,dot(fw,vec2(8.6,10.3)));
    lattice=mix(.386,max(latticeLine,diamond),fine);
    float middle=strip(f.x,.308,fw.x)*strip(f.y-.035,.215,fw.y);
    float trim=strip(abs(f.x)-.331,.006,fw.x)+strip(f.y-.262,.008,fw.y)*.37;
    float bar=max(baluster,max(strip(f.x,.013,fw.x),crossbar));
    vec3 screen=mix(vec3(.032,.028,.022),beam,bar);
    screen=mix(screen,brass,.371*panel*step(f.y,-.178)*near);
    vec3 behind=vec3(.035,.031,.025)*(.51+.837*seed);
    vec3 grille=mix(behind,vec3(.158,.073,.028),lattice);
    screen=mix(screen,grille,middle*(1.-bar));
    screen+=brass*trim*.53*near;
    paint=mix(paint,screen,frame);
    lamp=vec3(.807,.38,.084)*middle*(1.-lattice)*(1.-bar)*(.17+.91*seed);
  }else{
    // A few blank fire walls and high circular vents break the gallery rhythm.
    float medallion=length(f-vec2(0.,.012));
    float circle=1.-smoothstep(.088,.121,medallion);
    paint=mix(paint,beam,circle*step(.794,seed)*near);
    paint*=.911+.092*smoothstep(.125,.258,edge);
  }
  float seam=strip(f.y-.36,.007,fw.y);
  paint=mix(paint,beam,apex);
  paint+=brass*seam*near*.449;
  vec3 night=paint*vec3(.292,.197,.138)+lamp+vec3(.246,.082,.021)*exp(-max(top,0.)*3.51);
  return mix(night,paint*ambient*occlusion,day);
}`;
