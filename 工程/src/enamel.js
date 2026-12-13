import * as T from 'three';
import {skyCode} from './sun.js';
export const finishes=[
 {name:'苍山蓝',color:'#115477'}, {name:'赤霞',color:'#ca211a'}, {name:'雪峰白',color:'#e9ece7'},
 {name:'山城黄',color:'#ffb008'}, {name:'松石绿',color:'#09917c'}, {name:'玄铁灰',color:'#424956'},
 {name:'紫藤',color:'#7c50b1'}, {name:'江雾银',color:'#a8b4ba'}
];
export function numberPlate(){
 const t=document.createElement('canvas'); t.width=320;t.height=96;
 const c=t.getContext('2d');
 c.fillStyle='#0c4caf'; c.fillRect(0,0,t.width,t.height);
 c.lineJoin='round';c.strokeStyle='#f5f9ff';c.lineWidth=4;c.strokeRect(7,7,306,82);
 c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';
 Array.from('渝A·Q0238').forEach((v,i)=>{
   c.font=i===0?'800 49px "PingFang SC", "Microsoft YaHei", sans-serif':'bold 67px "Arial Narrow", sans-serif';
   c.fillText(v,[38,79,105,127,164,201,238,277][i],50,i===0?46:31);
 });
 c.fillStyle='#758ca7';for(const x of [87,247])for(const y of [10,86]){c.beginPath();c.arc(x,y,4,0,Math.PI*2);c.fill();}
 const map=new T.CanvasTexture(t);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 map.onUpdate=()=>{map.image={width:t.width,height:t.height};t.width=t.height=0;map.onUpdate=null;};
 return map;
}
export const enamel=`
 ${skyCode}
 uniform samplerCube reflection;
 uniform sampler2D numberPlate;
 uniform float reflectCity;
 vec3 panorama(vec3 r){
   vec4 hit=textureCube(reflection,r)*reflectCity;
   float viewSky=1.-hit.a;
   vec3 ground=mix(vec3(.036,.039,.044),vec3(.119,.129,.147),1.+min(r.y,0.));
   vec3 env=ground;
   if(viewSky>.001&&r.y>-.05){
      env=mix(ground,daylightSky(r),smoothstep(-.05,.146,r.y));
   }
   return env*viewSky+hit.rgb*(.91+.32*max(0.,r.y));
 }
 vec3 finishColor(int id,vec3 N,vec3 V,vec3 r,float edge,float ao){
   float ndv=max(.001,dot(N,V));
   float ndl=max(0.,dot(N,sun));
   float sky=max(0.,N.y);
   float fres=pow(1.-min(1.,ndv),4.4);
   float stain=hash(floor(local.xy*243.+local.z*117.));
   vec3 env=day>.5?panorama(r):reflectedSky(r);
   float gloss=pow(max(0.,dot(r,sun)),317.)*day;
   float haze=pow(max(0.,dot(r,sun)),41.)*day;
   vec3 hot=sunColor();
   vec3 shine=hot*(gloss*4.1+haze*.24);
   float strip=exp(-abs(r.y-.072)*12.);
   float tint=.75+.25*ao;
   vec3 spec=mix(vec3(.79,.824,.91),vec3(1.),ndv);
   if(id==0){
     // Two lobes: tinted metallic flake below a neutral clear coat.
     vec3 light=mix(vec3(.185,.221,.272)+vec3(.22,.241,.328)*sky+vec3(.17,.128,.113)*ndl,
        vec3(.264,.342,.424)+vec3(.427,.535,.618)*sky+hot*(ndl*1.08+.047),day);
     vec3 base=paint*light*(.39+.61*ao);
     base+=sqrt(paint)*paint*(.36*day+.16)*pow(1.-abs(.54-ndv),4.)*(.12+ndl+.26*sky);
     vec3 pearl=env*mix(vec3(.051,.045,.044)+paint*.279,spec,fres)*(.55+.45*ao);
     vec3 c=base+pearl+shine*(.61+.21*edge)+paint*haze*.35;
     c+=vec3(.038,.044,.053)*strip*(.22+sky*.68);
     c*=.974+stain*.052;
     return c;
   }
   if(id==1){
     vec3 glass=mix(env,vec3(dot(env,vec3(.25,.63,.12))),.19)*mix(vec3(.063,.075,.093),vec3(.464,.582,.67),fres);
     glass+=vec3(.003,.008,.01)+shine*.74;
     if(local.z<-.67&&local.y>.79){
       float wire=1.-smoothstep(.018,.092,abs(fract((local.y+local.z*.105)*21.)-.5));
       glass+=vec3(.019,.013,.008)*wire*(1.-fres);
     }
     return glass*(.79+.21*sky);
   }
   if(id==2)return vec3(.004,.006,.009)*(.68+sky)+env*(.038+.189*fres)+shine*.31;
   if(id==3)return vec3(.094,.105,.118)*(.67+.64*sky)+env*(.46+.54*edge)+shine*.74;
   return vec3(.072,.006,.005)+env*(.044+.11*edge)+shine*.28;
 }
`;
