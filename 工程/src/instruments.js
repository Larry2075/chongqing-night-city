import {channel} from './texture-packing.js';
import * as T from 'three';
import {sunlight,skyCode} from './sun.js';
import {reflectCity,reflection} from './reflections.js';

function digits(){
 const sheet=document.createElement('canvas');
 const w=sheet.width=512,h=sheet.height=64;
 const c=sheet.getContext('2d',{willReadFrequently:true});
 c.textAlign='center';c.textBaseline='middle';c.fillStyle='white';
 c.font='700 46px Arial, sans-serif';
 [...'0123456789NRDP+-'].forEach((t,i)=>c.fillText(t,16+i*32,24,29));
 c.font='600 14px Arial';c.fillText('km/h',42,56,75);c.fillText('RPM   ×1000',148,56,114);
 c.fillText('NAV',252,56,65);c.fillText('CHONGQING',361,56,107);c.fillText('GT',452,56,41);c.fillText('TAXI',490,56,41);
 const bytes=c.getImageData(0,0,w,h).data,pixels=new Uint8Array(w*h);
 for(let i=0;i<pixels.length;i++)pixels[i]=bytes[i*4+3];
 sheet.width=sheet.height=0;
 return channel(pixels,w,h,false);
}

// The in-car screen and the boat chart plotter are never visible at
// once. Reuse one map texture and the same small monochrome type sheet.
let map,legend;
export function instrumentMap(canvas){
 if(!map){
   map=new T.CanvasTexture(canvas);
   map.colorSpace=T.SRGBColorSpace;
   map.generateMipmaps=false;map.minFilter=T.LinearFilter;
 }
 return map;
}
export const instrumentLegend=()=>legend??=digits();
export const legendCode=`
   float glyph(vec2 u,float code){
     if(max(abs(u.x),abs(u.y))>.5)return 0.;
     return texture2D(legend,(vec2((code+.5+u.x)*32.,24.-47.*u.y))/vec2(512.,64.)).r;
   }
   float label(vec2 u,float x,float size){
     if(max(abs(u.x),abs(u.y))>.5)return 0.;
     return texture2D(legend,(vec2(x+u.x*size,56.-15.*u.y))/vec2(512.,64.)).r;
   }
`;

export function instruments(paint,readout,route,heading,navigation){
 return new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{...sunlight,reflectCity,reflection,paint,readout,route,heading,navigation,legend:{value:instrumentLegend()}},
  vertexShader:`
   attribute float style;
   varying vec2 st;
   varying vec3 p,n,v;
   flat varying int id;
   void main(){
     p=(modelMatrix*vec4(position,1.)).xyz;
     n=mat3(modelMatrix)*normal;v=position;id=int(style+.5);st=uv;
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   ${skyCode}
   uniform samplerCube reflection;
   uniform sampler2D legend,navigation;
   uniform vec3 paint;
   uniform vec4 readout,route;
   uniform vec2 heading;
   uniform float reflectCity;
   varying vec2 st;
   varying vec3 p,n,v;
   flat varying int id;
   float noisePixel(vec2 t){
      vec3 h=fract(t.xyx*vec3(.103,.0767,.141));h+=dot(h,h.zyx+31.33);
      return fract((h.x+h.z)*h.y);
   }
   float ink(float d,float w){
      float aa=min(.151,max(.0001,fwidth(d)));
      return 1.-smoothstep(w-aa,w+aa,abs(d));
   }
   ${legendCode}
   const vec3 mint=vec3(.088,1.31,1.024),lit=vec3(.97,1.21,1.29);
   vec3 gauges(){
     vec2 u=(st-.5)*vec2(3.84,1.);
     vec3 color=vec3(.006,.013,.026)+.075*vec3(.11,.34,.28)*exp(-u.y*u.y*12.);
     float rpm=readout.y/8.;
     float velocity=floor(readout.x+.5);
     float tens=mod(floor(velocity*.1),10.);
     float pos=velocity>=100.?0.:velocity>=10.?-.45:-.9;
     vec2 a=(u-vec2(.0,-.006))/vec2(.244,.421);
     a.x-=pos;
     color+=lit*1.339*(float(velocity>=100.)*glyph(a+vec2(.9,0),floor(velocity*.01))+
       float(velocity>=10.)*glyph(a,tens)+glyph(a-vec2(.9,0),mod(velocity,10.)));
     color+=lit*.62*label((u-vec2(0.,-.29))/vec2(.41,.125),42.,83.);
     vec2 b=u-vec2(-.87,-.04);
     float t=(atan(b.x,b.y)+2.24)/4.46;
     float range=length(b);
     float ring=ink(range-.359,.024);
     if(t>=0.&&t<1.){
       float mask=smoothstep(rpm-.005,rpm+.005,t);
       color+=mix(t*8.>6.55?vec3(1.77,.046,.009):mint,vec3(.049,.079,.128),mask)*ring;
       color+=lit*ink(fract(t*32.)-.5,.052)*ink(range-.289,.021);
     }
     color+=mint*glyph((b-vec2(-.055,.024))/.214,readout.z<0.?11.:readout.z==0.?10.:12.);
     if(readout.z>0.)color+=lit*glyph((b-vec2(.09,.024))/.179,readout.z);
     color+=lit*.5*label((b-vec2(0.,-.134))/vec2(.29,.082),148.,111.);
     vec2 v=u-vec2(.87,0.);
     float edge=length(v);
     color+=mint*.28*ink(edge-.347,.008);
     color+=mint*.19*ink(edge-.265,.011);
     float r=route.z>.5?atan(route.x,route.y):.0;
     vec2 arrow=mat2(cos(r),sin(r),-sin(r),cos(r))*v;
     float k=arrow.y-.156+abs(arrow.x)*1.57;
     color+=(route.z>.5?vec3(1.76,.88,.151):mint)*ink(k,.047)*ink(arrow.x,.135);
     color+=lit*.77*label((v-vec2(0.,-.215))/vec2(.41,.081),361.,121.);
     color+=mint*.66*ink(u.y-.379,.015)*ink(u.x,.426);
     return color;
   }
   vec3 consoleScreen(){
     vec2 s=(st-.5)*vec2(1.898,1.);
     vec3 c=vec3(.011,.025,.043);
     if(s.x>-.52){
       vec2 uv=vec2((s.x+.52)/1.469,st.y);
       c=texture2D(navigation,uv).rgb*1.83;
       c+=vec3(.028,.047,.082)*pow(st.y,3.);
     }
     c+=vec3(.09,.126,.143)*ink(s.x+.521,.007);
     c+=mint*.89*label((s-vec2(-.71,.308))/vec2(.301,.104),252.,73.);

     if(route.w<-.5){
       c+=lit*.66*label((s-vec2(-.71,-.079))/vec2(.258,.143),452.,36.);
     }else{
       vec3 lcd=route.w>.5?vec3(2.41,.537,.103):mint;
       c+=lcd*label((s-vec2(-.71,.013))/vec2(.311,.126),490.,40.);
       vec2 k=(s-vec2(-.711,-.227))/vec2(.139,.199);
       c+=lcd*(glyph(k+vec2(.5,0.),floor(route.w*.1))+glyph(k-vec2(.5,0.),mod(route.w,10.)));
     }
     return c;
   }
   void main(){
     vec3 normal=normalize(n),eye=normalize(cameraPosition-p);
     if(dot(normal,eye)<0.)normal=-normal;
     float smoothEdge=pow(1.-clamp(dot(normal,eye),0.,1.),4.);
     float grain=noisePixel(floor((v.xy+v.z*vec2(.41,.85))*338.));
     float up=max(0.,normal.y);
     vec3 light=mix(vec3(.105,.162,.221),vec3(.626,.789,.971),day)*(.49+.54*up);
     vec3 dim=vec3(.013,.016,.023)*light;
     vec3 c=dim;
     if(id==0||id==1||id==10){
       c=(id==0?vec3(.031,.034,.039):id==1?vec3(.102,.06,.041):vec3(.037,.041,.047))*light;
       c*=.744+.43*grain;
       c+=vec3(.046,.057,.069)*smoothEdge*(.24+.93*day);
       if(id==10)c+=vec3(.07,.075,.081)*ink(fract(st.x*96.)-.5,.146)*ink(st.y-.69,.019);
     }else if(id==2){
       c=vec3(.173,.199,.224)*light+vec3(.113,.118,.135)*(.37+smoothEdge);
       c*=.849+.21*grain;
     }else if(id==3){
       c=dim+vec3(.064,.089,.132)*smoothEdge*day;
     }else if(id==4){
       vec3 dir=reflect(-eye,normal);
       vec4 object=textureCube(reflection,dir)*reflectCity;
       vec3 sky=mix(daylightSky(dir),object.rgb,object.a);
       c=(paint*(.36+.74*day)+vec3(.018))*light+(.066+.653*smoothEdge)*sky*(.23+.77*day);
     }else if(id==5||id==14){
       vec2 m=(st-.5)*vec2(1.127,.392);
       if(id==14)m.x-=.37;
       vec3 dir=normalize(vec3(heading.y*m.x-heading.x,m.y+.033,-heading.x*m.x-heading.y));
       vec4 object=textureCube(reflection,dir)*reflectCity;
       c=mix(daylightSky(dir)*(.07+.88*day),object.rgb,object.a)*vec3(.651,.763,.825);
       if(m.y<-.082)c=mix(c,dim,smoothstep(.082,.128,-m.y));
       c*=1.-.65*smoothstep(.395,.55,max(abs(st.x-.5),abs(st.y-.5)));
     }else if(id==6)c=gauges();
     else if(id==7)c=consoleScreen();
     else if(id==8)c=mint*vec3(.66,.511,.576);
     else if(id==9)c=dim+light*.041*ink(fract(st.y*6.)-.5,.114);
     else if(id==11)c=vec3(.63,.11,.012)*light*(.857+.29*grain);
     else if(id==12)c=vec3(.74,.034,.011);
     else if(id==13)c=vec3(.602,.307,.145)*light;
     gl_FragColor=vec4(c,1.);
   }`
 });
}
