import {screenPaint} from './guildhall.js';
import {sunlight} from './sun.js';
import {glazing} from './glazing.js';
import * as THREE from 'three';
import {facadeVertex} from './facade-quads.js';

// Window proportions, materials and trim for the historic streets and the
// surveyed Hongya–Chaotian corridor. All families use a single shader.
export function waterfrontMaterials(){
 const themes=[
  {wall:'#30353e',joint:'#353945',frame:'#263a47',sill:'#777b7b'},
  {wall:'#494540',joint:'#5c5c5e',frame:'#324d4b',sill:'#b0a69a'},
  {wall:'#483a33',joint:'#403d3e',frame:'#44372e',sill:'#ab9172'},
  {wall:'#79602f',joint:'#866833',frame:'#50322a',sill:'#d0af70'},
  {wall:'#283d49',joint:'#253943',frame:'#849398',sill:'#859b9e'},
  {wall:'#746b5d',joint:'#877d6e',frame:'#3d4d4a',sill:'#ddd2ba'}
 ];
 const specs={
  haiyun:['#30383d','#182b3c',.23,.82],jiliang:['#393a36','#172c36',.09,.72],
  tianjiao:['#373438','#20323b',.17,.68],slab:['#333535','#152b32',.28,.56],
  office:['#343a3a','#192d38',.04,.86],market:['#3c3932','#1b2c37',.06,.54],
  tower:['#363638','#182c35',.21,.76],housing:['#3e3a35','#1b2a30',.25,.53],
  ruiling:['#c7523b','#193932',.28,.52]
 };
 const styles=themes.map(({wall,frame,sill},i)=>({
   wall,glass:i===4?'#243d55':'#20303d',frame,sill,
   aperture:i===4?[.469,.428]:[.324,.283]
 }));
 for(const [name,[wall,glass,inset,h]] of Object.entries(specs)){
   const metal=name==='haiyun'||name==='office';
   styles.push({wall,glass,frame:metal?'#637078':'#414d52',sill:metal?'#81898b':'#72787a',aperture:[.5-inset,h*.5]});
 }
 const colors=key=>({value:styles.map(s=>new THREE.Color(s[key]))});
 const material=new THREE.ShaderMaterial({
   side:THREE.DoubleSide,
   defines:{STYLES:styles.length},
   uniforms:{...sunlight,masonry:colors('wall'),glass:colors('glass'),frame:colors('frame'),sill:colors('sill'),
     size:{value:styles.map(s=>new THREE.Vector2(...s.aperture))}},
   vertexShader:facadeVertex,
   fragmentShader:`
     ${glazing}
     uniform vec3 masonry[STYLES],glass[STYLES],frame[STYLES],sill[STYLES];
     uniform vec2 size[STYLES];
     varying vec2 bay;
     varying vec3 viewDir;
     flat varying vec4 info;
     flat varying vec3 face;
     float rand2(vec2 p){
       vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
       v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);
     }
     float strip(float v,float size,float fw){
       float r=fw*.5;
       return clamp((min(v+r,size)-max(v-r,-size))/fw,0.,1.);
     }
     ${screenPaint}
     void main(){
       int style=int(info.y);
       vec2 pane=size[style];
       vec2 f=fract(bay)-.5,fw=max(fwidth(bay),.001);
       float scale=max(fw.x,fw.y);
       float near=1.-smoothstep(.12,.82,scale);
       float fade=smoothstep(.58,1.73,scale);
       float side=dot(face,vec3(.74,0.,.56));
       if(style==14){
         vec2 q=abs(f);
         float glass=strip(f.x,.211,fw.x)*strip(f.y,.272,fw.y);
         float lip=strip(f.x,.232,fw.x)*strip(f.y,.297,fw.y);
         float split=strip(f.x,.017,fw.x);
         vec2 lozenge=abs(fract((f.xx+vec2(f.y,-f.y))*11.+.5)-.5);
         float lattice=max(strip(lozenge.x,.095,scale*11.),strip(lozenge.y,.095,scale*11.));
         vec3 panel=mix(vec3(.007,.021,.022),vec3(.027,.136,.117),max(lattice,split)*near);
         float wash=1.-.39*smoothstep(.563,1.,bay.y/info.z);
         vec3 plaster=mix(masonry[style]*wash,vec3(.102,.019,.011),lip);
         vec3 light=vec3(.68+.291*side,.64+.243*side,.672+.19*side);
         vec3 jade=mix(plaster,panel,glass);
         gl_FragColor=vec4(mix(jade*vec3(.42,.47,.48),jade*light,day),1.);return;
       }
       if(style==3){gl_FragColor=vec4(hall(face,fw,f,side),1.);return;}
       vec2 unit=floor(bay)+vec2(info.x,13.*floor(12.*side));
       float room=rand2(unit),shade=rand2(unit+7.32);
       float lot=rand2(vec2(info.x,77.));
       float col=rand2(vec2(floor(bay.x*.5),info.x+59.));
       float floorGroup=floor(bay.y*.5);
       float level=bay.y/info.z;
       float crown=info.z-bay.y;
       float far=1.-fade;
       bool brick=style==2;
       bool glassWall=style==4||style==6||style==10;
       bool balcony=style==8||style==9;
       vec3 view=normalize(viewDir);
       float angle=1.-abs(dot(view,face));
       vec3 light=vec3(.32,.38,.49)*(.92+.31*side);
       if(day>.5)light=vec3(.86+.23*smoothstep(.0,.53,bay.y/info.z));
       vec3 wall=masonry[style]*light;
       if(brick&&near>.0){
         vec2 courses=bay*vec2(9.,23.);
         courses.x+=.5*mod(floor(courses.y),2.);
         vec2 grout=abs(fract(courses)-.5);
         float variation=rand2(floor(courses));
         float gap=max(smoothstep(.429,.49,grout.x),smoothstep(.38,.49,grout.y));
         wall*=1.+(.54*(variation-.5)+.22*gap)*(1.-smoothstep(.017,.087,scale));
       }
       float lip=strip(f.y+.46,.012,fw.y);
       float jamb=strip(f.x+.464,.015,fw.x);
       wall+=light*sill[style]*(glassWall?.55*jamb+.61*lip:.19*lip)*near;
       vec2 opening=vec2(strip(f.x,pane.x,fw.x),strip(f.y,pane.y,fw.y));
       float coverage=mix(opening.x*opening.y,4.*pane.x*pane.y,1.-near);
       float post=strip(f.x,.009,fw.x);
       float bar=strip(f.y-.34*pane.y,.008,fw.y);
       if(brick)post=max(post,strip(abs(f.x)-pane.x*.5,.0054,fw.x));
       float divided=max(post,glassWall?0.:bar);
       float roomLight=step(style<6?.764:.791,room);
       float bright=.094+.50*shade*shade;
       if(glassWall)bright*=1.23;
       float curtain=step(.44,shade)*step(f.x,pane.x*(.7*room-1.4));
       float parallax=dot(view,vec3(-face.z,0.,face.x))*.068;
       float furniture=step(f.y,-pane.y*.49)*step(abs(f.x-parallax-.08),.18);
       float inset=strip(f.y-.76*pane.y,.019,fw.y);
       vec3 reflected=vec3(.020,.037,.056)*(.18+.71*angle*angle+.35*max(.0,view.y));
       reflected*=.46+.37*sin(9.*side+view.x*24.)+.23*shade;
       vec3 sky=glass[style]*light+reflected;
       vec3 warmth=mix(vec3(1.,.525,.24),vec3(1.,.813,.59),.8*shade);
       vec3 lamp=warmth*bright*(.75+.52*f.y+.61*inset)*(1.-.59*furniture-.48*curtain);
       vec3 windowColor=mix(sky,lamp,roomLight);
       if(day>.5){
         vec3 reflection=glazing(view,face,info.x,shade,clamp(bay.y/info.z,.0,1.),scale);
         vec3 coating=mix(vec3(.427,.52,.59),vec3(.581,.803,.828),float(glassWall));
         windowColor=glass[style]*.33+reflection*coating;
         windowColor*=1.-.36*furniture*near;
         windowColor+=vec3(.087,.078,.063)*curtain*near;
         // Paint and metal have very different daylight albedos. Keep
         // groups of piers readable beyond the individual window LOD.
         if(style>=6){
           vec3 concrete=mix(vec3(.555,.465,.365),vec3(.492,.535,.563),lot);
           vec3 band=mix(vec3(.238,.162,.128),vec3(.124,.194,.215),lot);
           float trim=step(.67,col);
           float belt=max(1.-smoothstep(.082,.158,crown),
              strip(fract(bay.y*.166667)-.025,.019,fw.y*.166667)*far);
           float corner=1.-smoothstep(.067,.23,min(bay.x,info.w-bay.x));
           float groove=1.-.141*strip(f.y+.446,.036,fw.y)*near;
           if(glassWall){
             wall=mix(vec3(.211,.268,.286),vec3(.443,.484,.488),col);
             windowColor+=vec3(.028,.052,.061)*(.64+.36*shade);
           }else{
             if(style==11)concrete*=vec3(.829,.695,.601);
             wall=mix(concrete,band,trim*.767+.081*shade);
             wall*=.881+.13*rand2(vec2(floorGroup,info.x))*far;
             wall*=1.-.43*strip(f.y-.364,.064,fw.y)*trim*far;
             if(balcony||style==12){
               float reveal=strip(abs(f.x)-pane.x-.028,.035,fw.x);
               wall*=1.-.235*near*reveal;
               float shutter=strip(f.x+.395,.069,fw.x)*strip(f.y+.073,.213,fw.y);
               wall=mix(wall,band*(.75+.38*step(.29,fract(bay.y*11.))),shutter*near*step(.53,col));
               windowColor*=.711+.289*shade;
             }
           }
           wall=mix(wall,mix(concrete*1.225,band,trim),max(belt,corner*near));
           wall*=groove*(.681+.319*smoothstep(.01,.363,level));
           wall+=.05*lip*near;
         }
         wall*=1.-.197*opening.x*strip(f.y+pane.y+.066,.049,fw.y)*near;
       }
       windowColor=mix(windowColor,frame[style]*light,near*divided);
       windowColor=mix(windowColor,mix(vec3(.056,.039,.027),vec3(.089,.129,.164),day),fade);
       vec3 c=mix(wall,windowColor,coverage);
       float sillLight=strip(f.y+pane.y+.022,.015,fw.y)*opening.x;
       c+=sill[style]*light*sillLight*.68*near;
       // Recesses at the mechanical floor and a warm, shielded edge
       // on the tallest roofs. Reserve the opening below for balconies.
       if(style>=6&&info.z>=19.){
         float lip=strip(crown-.131,.051,fw.y);
         float plant=strip(crown-.469,.255,fw.y)*far;
         float louvers=strip(fract(bay.y*8.)-.5,.39,fw.y*8.);
         if(day>.5){
           c=mix(c,vec3(.106,.139,.153)*(.67+.58*louvers),plant*.91);
           c+=vec3(.337,.276,.232)*lip;
         }else{
           vec3 accent=mix(vec3(.967,.516,.163),vec3(.51,.793,1.),lot);
           c=c*(1.-.78*plant)+accent*lip*.836;
           c+=accent*.083*strip(crown-.274,.263,fw.y);
         }
       }
       if(balcony){
         float rail=strip(f.y+pane.y-.087,.008,fw.y);
         float rod=strip(fract(bay.x*6.)-.5,.052,fw.x*6.)*step(f.y,-pane.y+.087);
         c=mix(c,vec3(.048,.052,.058),max(rail,rod)*near);
       }
       gl_FragColor=vec4(c,1.);
     }`
 });
 const record=style=>({material,style});
 return {heritage:themes.map((_,i)=>record(i)),
   corridor:Object.fromEntries(Object.keys(specs).map((key,i)=>[key,record(themes.length+i)]))};
}
