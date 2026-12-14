import {riverGates} from './chaotian-plan.js';
import {gateFrames} from './ring-plan.js';
import {parkTexture,parkPaving} from './park-paving.js';
import {gravel,scrub} from './scree.js';
import {streetPaint} from './asphalt.js';
import {sun} from './sun.js';
import * as T from 'three';
import {routes} from './scenic-roads.js';
import {approachTubes} from './duishan-plan.js';

// Cover is sampled once per vertex from leaf-on and winter reflectance.
// Rock strata, tide marks and small canopy shadows are procedural. No
// aerial photo or full-resolution terrain texture is uploaded to the GPU.
export function terrainSurface(){
 const doors=[],axes=[];
 for(const r of [routes.crossing,routes.south]){
   for(const [d,s] of [[r.entry,1],[r.exit,-1]]){
     const a=r.sample(d),b=r.sample(d+11*s),dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
     doors.push(new T.Vector4(a.x,a.y,a.z,r.width*.5+.39));
     axes.push(new T.Vector3(dx/len,(b.y-a.y)/len,dz/len));
   }
 }
 for(const {frame,inner,exit} of approachTubes()){
   for(const [d,s] of [[inner,1],[exit,-1]]){
     const a=frame(d),b=frame(d+3.86*s),dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);
     doors.push(new T.Vector4(a.x,a.y,a.z,1.092));
     axes.push(new T.Vector3(dx/l,(b.y-a.y)/l,dz/l));
   }
 }
 for(const r of gateFrames()){
   doors.push(new T.Vector4(r.x,r.y,r.z,r.w+.039));
   axes.push(new T.Vector3(r.fx,r.grade,r.fz));
 }
 for(const r of riverGates()){
   doors.push(new T.Vector4(r.x,r.y,r.z,1.53));
   const a=r.north?(r.index?[61.664,-60.415]:[60.454,-53.256]):[r.fx,r.fz];
   const d=Math.hypot(...a);
   axes.push(new T.Vector3(a[0]/d,r.north?.021:.008,a[1]/d));
 }
 return new T.ShaderMaterial({
  uniforms:{...streetPaint,sun,parkMap:{value:parkTexture()},pebbles:{value:gravel()},doors:{value:doors},axes:{value:axes}},
  side:T.DoubleSide,
  vertexShader:`
    attribute vec4 surface;
    varying vec4 facet;varying float shore;
    varying vec3 p;
    void main(){
      float code=floor(surface.w*127.+.5);
      facet=vec4(surface.xyz,floor(code*.125)/15.);
      shore=3.*mod(code,8.);
      p=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    uniform float day;
    uniform vec4 doors[17];
    uniform vec3 axes[17];
    varying vec4 facet;varying float shore;
    varying vec3 p;
    float hash(vec2 q){
      vec3 k=fract(q.xyx*vec3(.1031,.1156,.0973));k+=dot(k,k.yzx+33.33);
      return fract((k.x+k.y)*k.z);
    }
    float noise(vec2 q){
      vec2 a=floor(q),f=fract(q);f*=f*(3.-2.*f);
      return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),
                 mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
    }
    ${scrub}
    ${parkPaving}
    // Coursed revetment with a stained low-water band, weep holes,
    // settlement joints and occasional grass in the damp seams.
    vec3 embankment(vec3 base,vec3 normal,float near,float vegetation,float seed){
      float dx=abs(normal.x),dz=abs(normal.z);
      float horiz=dx>dz?p.z:p.x;
      // The stored distance controls tint and falloff only. Brick courses
      // use a fixed metric basis, independent of shoreline tessellation.
      bool jiabin=p.x<28.&&p.z<69.&&p.z>-.01*p.x-23.;
      vec2 alongAxis=vec2(.968,.251);
      float run=jiabin?dot(p.xz,alongAxis):horiz;
      float bank=jiabin?dot(p.xz,vec2(.251,-.968)):p.y;
      vec2 tile=vec2(run*1.625,jiabin?bank*2.689+p.y*.28:p.y*4.412);
      float along=tile.x/9.,across=tile.y;
      float crisp=1.-smoothstep(.386,1.56,length(fwidth(tile)));
      float drip=noise(vec2(run*.74,bank*.23));
      float tide=smoothstep(.29,1.54,p.y+(.16*seed+.071*drip));
      float stain=noise(vec2(run*6.,p.y*2.3)+seed);
      vec3 dry=mix(vec3(.104,.107,.102),vec3(.231,.187,.142),.17+.37*seed+.33*drip);
      vec3 wet=mix(vec3(.041,.054,.046),vec3(.117,.098,.076),drip);
      vec3 stone=mix(wet,dry,tide);
      vec2 seam1=abs(fract(vec2(along,across*.108))-.5);
      float joint=smoothstep(.463,.494,max(seam1.x,seam1.y));
      float cap=smoothstep(.442,.486,seam1.y);
      float course=floor(tile.y);
      tile.x+=.5*mod(course,2.);
      float slab=hash(floor(tile));
      vec2 gap=abs(fract(tile)-.5);
      float mortar=smoothstep(.435,.496,max(gap.x,gap.y));
      float glint=smoothstep(.408,.445,gap.y)*(1.-mortar);
      vec2 port=vec2(fract(along)-.49,fract(across*.108)-.57);
      float drain=1.-smoothstep(.025,.043,length(port));
      float salt=smoothstep(.36,.96,drip*.68+stain*.55);
      stone*=.81+.31*drip+.09*stain;
      stone*=1.-.22*joint+.07*cap+crisp*(.34*(slab-.5)-.316*mortar+.086*glint-.231*salt-.74*drain);
      float fern=smoothstep(.58,.79,.49*vegetation+.28*seed+.39*drip+.22*stain-.11+.134*joint);
      stone=mix(stone,vec3(.049,.077,.029)*(.72+drip),fern*tide);
      float line=1.-smoothstep(.008,.103,abs(p.y+drip*.031-.967));
      stone*=1.+line*.21;
      float face=.68+.26*max(0.,dot(normal,vec3(-.52,.78,.33)));
      vec3 color=day>.5?stone:stone*vec3(.099,.113,.136);
      return mix(base,color*face,near);
    }
    vec3 sandstone(vec3 n,float crown,float patchwork,float cover){
      // River-facing bedding, protruding lips, fine joints and creepers.
      vec2 q=vec2(.96*p.x+.262*p.z,p.y);
      float clear=1.-smoothstep(.069,.47,length(fwidth(q)));
      float grain=noise(q*vec2(.941,1.705));
      float slab=noise(q*vec2(.48,.438));
      float stratum=q.y*2.287+.279*slab+.059*q.x+.119*grain+.143*crown;
      vec2 cell=vec2(q.x*.52+grain*.115+hash(vec2(floor(stratum),1.71)),stratum);
      float seam=fract(stratum);
      float layer=noise(vec2(q.x*.706,stratum*4.57));
      float weather=hash(floor(cell));
      float dust=noise(q*vec2(8.67,21.3)+vec2(1.87*grain));
      float deep=1.-smoothstep(.023,.127,abs(seam-.091));
      float line=1.-smoothstep(.012,.081,abs(fract(cell.x)-.5));
      vec3 rock=mix(vec3(.041,.028,.024),vec3(.247,.179,.126),.18+.31*weather+.19*grain+.25*slab);
      rock*=.778+.38*layer+.16*grain-.437*deep+clear*(.47*(dust-.5)-.24*line);
      rock+=vec3(.084,.059,.041)*smoothstep(.51,.86,seam)*(1.-smoothstep(.87,1.,seam));
      float leaf=noise(q*vec2(2.86,.73)+.185*grain);
      float trailing=smoothstep(.492,.688,.38*crown+.29*leaf+.146*cover+.235*slab+.074*(dust-.5));
      vec3 vines=mix(vec3(.008,.035,.015),vec3(.108,.184,.037),.71*leaf+.30*dust);
      vec3 result=mix(rock,vines,trailing);
      result*=.81+.19*max(0.,n.y)+.127*patchwork;
      if(day<.5){
        float wash=pow(max(.0,cos(p.x*.74+p.y*.056+grain*.19)),6.)*exp(-abs(p.y-9.4)*.18);
        result*=vec3(.113,.14,.174)+vec3(1.897,.87,.223)*wash;
      }
      return result;
    }
    void main(){
      if(p.y>3.&&p.y<27.&&p.x>38.&&p.x<353.&&p.z<603.){
       for(int i=0;i<4;i++){
         vec3 q=p-doors[i].xyz;
         float s=dot(q.xz,axes[i].xz);
         float x=abs(dot(q.xz,vec2(axes[i].z,-axes[i].x)));
         float y=q.y-s*axes[i].y;
         float w=doors[i].w;
         if(s>-.29&&s<19.&&x<w+.15&&y>-.18&&y<2.83-1.26*smoothstep(w-.96,w+.23,x))discard;
       }
      }
      if(p.y>23.&&p.y<30.&&p.z>869.&&p.z<898.&&p.x< -197.&&p.x> -313.){
       for(int i=4;i<8;i++){
         vec3 q=p-doors[i].xyz;
         float s=dot(q.xz,axes[i].xz);
         float x=abs(dot(q.xz,vec2(axes[i].z,-axes[i].x)));
         float y=q.y-s*axes[i].y;
         if(s>-.27&&s<3.97&&x<doors[i].w&&y>-.26&&y<1.997-.354*smoothstep(.76,1.137,x))discard;
       }
      }
      if(p.x<120.&&p.x> -311.&&p.z< -22.&&p.z> -480.&&p.y<25.&&p.y>5.8){
       for(int i=8;i<13;i++){
         vec3 q=p-doors[i].xyz;
         float s=dot(q.xz,axes[i].xz);
         float x=abs(dot(q.xz,vec2(axes[i].z,-axes[i].x)));
         float y=q.y-s*axes[i].y;
         if(s>-.19&&s<3.56&&x<doors[i].w&&y>-.16&&y<1.672)discard;
       }
      }
      // South portals enter rock. At the Jialing end the vault crosses
      // an open pedestrian trench and then goes back into the hillside.
      // The unmasked surface above the crown remains a real walkable TIN.
      if((p.y>6.62&&p.y<10.7&&p.x>131.&&p.x<161.&&p.z>16.&&p.z<44.)||
         (p.y>13.&&p.y<16.1&&p.x>265.&&p.x<282.&&p.z> -104.&&p.z< -88.)){
        for(int i=13;i<17;i++){
          vec3 q=p-doors[i].xyz;
          float s=dot(q.xz,axes[i].xz);
          float x=abs(q.x*axes[i].z-q.z*axes[i].x);
          bool north=axes[i].y>.01;
          float centered=x-(north&&s<7.?.238:0.);
          float h=q.y-s*axes[i].y;
          if(s>(north?-.46:-.11)&&s<(north?29.:4.)&&centered<1.612&&h>-.17&&h<2.268)discard;
        }
      }
      vec3 n=normalize(facet.xyz);
      float slope=1.-smoothstep(.58,.897,n.y);
      float d=distance(cameraPosition,p);
      float near=1.-smoothstep(90.,470.,d);
      float light=max(0.,dot(n,normalize(vec3(-.62,.96,.63))));
      float crown=noise(p.xz*.50+vec2(1.,.72)*p.y*.24);
      float patchwork=noise(mat2(.084,-.035,.035,.084)*p.xz);
      float cover=smoothstep(.055,.91,facet.w+.19*(crown-.46));
      if(p.z>749.&&p.z<991.&&p.y>4.){
        vec2 q=abs(p.xz-vec2(-227.,907.))/vec2(87.,44.);
        vec2 r=abs(p.xz-vec2(345.,937.))/vec2(53.,33.);
        float mound=1.-smoothstep(.735,1.05,min(max(q.x,q.y),max(r.x,r.y))+.115*(patchwork-.5));
        vec2 t=abs(p.xz-vec2(-206.,815.))/vec2(80.,63.);
        float lawns=1.-smoothstep(.769,1.052,max(t.x,t.y));
        cover=max(cover,max(mound*.896,lawns*(.59+.31*crown))*smoothstep(4.,6.,p.y));
      }
      vec3 grove=mix(vec3(.0035,.012,.013),vec3(.015,.036,.032),.32*patchwork+.68*crown);
      vec3 street=vec3(.019,.022,.029)*(.63+.72*patchwork);
      if(day>.5){
        grove=mix(vec3(.024,.066,.023),vec3(.169,.275,.062),clamp(.63*crown+.535*patchwork,0.,1.));
        grove*=.83+.27*noise(p.xz*1.93);
        street=mix(vec3(.164,.156,.134),vec3(.241,.239,.21),patchwork);
      }
      vec3 ground=mix(street,grove,cover);
      // Carry a green tint through the roughness transition, including
      // the dark gaps between scattered shrubs on a rainy slope.
      if(day<.5){
        float leaf=smoothstep(.211,.502,cover);
        ground.rb=min(ground.rb,ground.g*mix(vec2(4.),vec2(.654,1.15),leaf));
      }
      vec2 wall=vec2(abs(n.x)>abs(n.z)?p.z:p.x,p.y);
      vec3 cliff=vec3(.027,.029,.032)*(.69+.44*crown);
      if(day>.5)cliff*=vec3(8.8,7.6,6.1);
      if(near>.0){
        vec2 cell=wall*vec2(1.27,3.5);
        cell.x+=.5*mod(floor(cell.y),2.);
        vec2 mortar=smoothstep(vec2(.43),vec2(.486),abs(fract(cell)-.5));
        float grain=noise(wall*vec2(.71,3.4)+2.9*patchwork);
        float bedding=noise(vec2(wall.x*.24,p.y*4.28+.24*wall.x+grain));
        vec3 rock=mix(vec3(.014,.018,.022),vec3(.066,.057,.049),.39*grain+.61*bedding);
        if(day>.5)rock*=vec3(5.1,4.74,4.03);
        rock=mix(rock,grove,.7*cover*smoothstep(.28,.87,crown));
        vec3 block=cliff*(.82+.39*hash(floor(cell)))*(1.-.36*max(mortar.x,mortar.y));
        float engineered=(1.-smoothstep(4.,13.,p.y))*(1.-cover);
        float gorge=(1.-smoothstep(24.,42.,abs(p.z-.327*p.x-3.)))*(1.-smoothstep(115.,164.,abs(p.x)));
        float bed=sin(p.y*7.7+2.7*grain+p.x*.48+1.15*crown);
        float screen=min(1.,length(fwidth(p))*.82);
        float eroded=smoothstep(.44,.69,noise(wall*vec2(.49,.14))*.67+crown*.33);
        float damp=mix(.79+smoothstep(-.84,.52,bed)*.26,.89,screen);
        float spill=pow(max(0.,cos(p.x*.75+p.y*.047+grain*.45)),8.)*exp(-abs(p.y-9.4)*.18);
        vec3 face=mix(rock*vec3(1.64,1.28,1.01),grove*1.16,eroded)*damp;
        face+=(1.-day)*vec3(.24,.101,.035)*spill*(.15+.66*damp)*(.26+.68*grain);
        cliff=mix(cliff,mix(mix(rock,block,engineered),face,gorge),near);
        vec2 paving=p.xz*vec2(3.2,1.57);
        paving.x+=.5*mod(floor(paving.y),2.);
        float course=hash(floor(paving));
        ground*=1.+near*((course-.5)*.17+.13*(grain-.5));
      }
      vec3 c=mix(ground,cliff,slope)*(.53+.53*light);
      // The Daijia Alley bluff and the tidal walls share a datum, but
      // the irregular sandstone does not inherit the revetment grid.
      if(p.x> -145.&&p.x< -36.&&p.z> -43.&&p.z<15.&&p.y>5.8&&p.y<27.1){
        float v=smoothstep(-145.,-123.,p.x)*(1.-smoothstep(-57.,-36.,p.x));
        v*=smoothstep(5.87,6.47,p.y)*(1.-smoothstep(25.6,27.1,p.y));
        c=mix(c,sandstone(n,crown,patchwork,cover),near*v*(.58+.42*slope));
      }
      if(shore<21.&&p.y<9.&&near>.0){
        float w=(1.-smoothstep(13.,21.,shore))*(1.-smoothstep(5.47,8.19,p.y))*smoothstep(.23,.78,p.y);
        // The park on Jiangbei's low bank retains its natural beach.
        float park=smoothstep(183.,243.,p.z)*(1.-smoothstep(151.,231.,p.x));
        w*=mix(1.,.12,park*(1.-slope));
        c=embankment(c,n,w*near,cover,crown);
      }
      // The low-water beach stays dark and damp below the stone embankment.
      float toe=1.-smoothstep(.35,2.1,p.y+.26*crown);
      c=mix(c,mix(vec3(.026,.024,.023),vec3(.216,.184,.14),day)*(.52+.72*crown),toe);
      c=naturalBank(c,n,d,cover,shore);
      if(near>0.&&((p.x>=-280.&&p.x< -24.&&p.z>=184.&&p.z<248.&&p.y<8.)||
        (p.x> -101.&&p.x< -8.&&p.z>=299.&&p.z<379.&&p.y<26.)||
        (p.x>108.&&p.x<163.&&p.z>=251.&&p.z<371.&&p.y<12.)||
        (p.x>=-316.&&p.x< -219.&&p.z>=1199.&&p.z<1255.&&p.y<11.)))c=parkColor(c,n,near);
      c*=.67+.33*smoothstep(.11,.67,p.y);
      float edge=max(max(-650.-p.x,p.x-1100.),max(-520.-p.z,p.z-1450.));
      float beyond=smoothstep(-38.,152.,edge);
      float town=beyond*(1.-cover)*(1.-smoothstep(42.,102.,p.y))*(1.-slope*.79);
      float windows=hash(floor(p.xz*vec2(.41,.47)));
      float road=exp(-abs(fract((p.y+.6*patchwork)*.175)-.5)*64.);
      c+=town*(1.-day)*(vec3(.125,.069,.031)*smoothstep(.946,1.,windows)+vec3(.086,.038,.011)*road);
      gl_FragColor=vec4(c,1.);
    }`
 });
}
