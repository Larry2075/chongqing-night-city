import * as T from 'three';
import {channel} from './texture-packing.js';
import {glazing} from './glazing.js';
import {sunlight} from './sun.js';

// Glyphs for 512 stable registrations, roof lights, route boards and
// livery are combined in a single 384 × 192 single-channel atlas.
function letters(){
 const canvas=document.createElement('canvas'),w=canvas.width=384,h=canvas.height=192;
 const c=canvas.getContext('2d',{willReadFrequently:true});
 c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';
 function stamp(text,x,y,width,size){
   c.font='800 '+size+'px "Arial","PingFang SC","Microsoft YaHei",sans-serif';
   c.fillText(text,x,y-.5,width-3);
 }
 Array.from('0123456789渝ABCD·').forEach((s,i)=>stamp(s,12+i*24,16,23,i===10?23:29));
 stamp('出 租 车',63,48,120,26);
 stamp('空 车',167,48,76,25);
 stamp('重庆公交',292,48,158,25);
 for(const [i,t] of ['两 江 观 光','南　滨　路','山 城 巴 士','渝 中 半 岛'].entries()){
    stamp(t,176,80+i*32,222,25);
 }
 stamp('TAXI',323,81,96,24);
 const data=c.getImageData(0,0,w,h).data,bits=new Uint8Array(w*h);
 for(let i=0;i<bits.length;i++)bits[i]=data[i*4+3];
 canvas.width=canvas.height=0;return channel(bits,w,h);
}

const livery=`
    float letter(vec2 uv,vec2 origin,vec2 size){
      vec2 p=origin+clamp(uv,.018,.982)*size;
      return texture2D(label,p/vec2(384.,192.)).r;
    }
    vec3 plate(bool bus,bool cab){
      float dir=sign(q.x);
      vec2 a=vec2(dir*q.z,q.y-(bus?.108:dir>0.?.171:.181));
      a/=bus?vec2(.143,.04):vec2(.164,.048);
      bool green=!cab&&(bus||mod(key,4.)<1.);
      vec3 paper=green?mix(vec3(.217,.833,.382),vec3(.482,.827,.556),a.y+.5):vec3(.003,.043,.291);
      vec3 ink=green?vec3(.005,.023,.021):vec3(.912,.966,.979);
      float n=green?9.:8.;
      float u=(a.x+.478)*n/.956,i=floor(u);
      float code=i==0.?10.:i==1.?11.:i==2.?15.:green&&i==3.?14.:
         i==3.?11.+mod(key,3.):floor(mod((key*17.+2771.)/pow(10.,abs(n-i-1.)),10.));
      // Adjacent glyphs are disjoint in the atlas. Use the derivatives
      // of the continuous text line to select their mip level.
      vec2 px=vec2(24.,32.)/vec2(384.,192.);
      vec2 line=vec2(u,.5-1.039*a.y);
      vec2 st=vec2(code,0.)+clamp(vec2(fract(u),line.y),.018,.982);
      float text=textureGrad(label,px*st,dFdx(line)*px*.75,dFdy(line)*px*.75).r;
      text=smoothstep(.112,.756,text);
      float edge=max(abs(a.x),abs(a.y));
      if(abs(edge-.469)<.013)text=.891;
      return mix(paper,ink,text)*(.574+.453*day);
    }
    vec3 wordmark(bool bus){
      bool side=abs(q.z)>.319;
      if(bus){
        vec2 uv=side?vec2((q.x-.386)/.164,1.-(q.y-.435)/.08):
          vec2(sign(q.x)*q.z/(q.x>0.?.542:.513)+.5,.5-(q.y-(q.x>0.?.463:.46))/.077);
        float tr=mod(key,4.);
        if(side)uv.x=.161+.563*uv.x;
        float pix=letter(uv,vec2(0.,64.+tr*32.),vec2(341.,32.));
        float screen=.683+.317*step(.177,fract(uv.x*129.))*step(.21,fract(uv.y*19.));
        return vec3(.008,.011,.013)+vec3(2.13,.917,.157)*(1.-.54*day)*pix*screen;
      }
      vec2 uv=side?vec2(-sign(q.z)*(q.x+.129)/.28+.5,1.-(q.y-.15)/.092):
          vec2(sign(q.x+.073)*q.z/.261+.5,.5-(q.y-.551)/.058);
      bool vacant=q.x>-.073&&!side;
      float pix=vacant?letter(uv,vec2(125.,32.),vec2(84.,32.)):letter(uv,vec2(0.,32.),vec2(124.,32.));
      if(vacant)return vec3(.009,.025,.023)+vec3(.11,1.47,.43)*pix;
      return mix(vec3(.859,.984,.917)*(side?.89:1.41),vec3(.01,.067,.043),pix);
    }
`;

export function finish(){
 return new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{...sunlight,label:{value:letters()}},
  vertexShader:`
    attribute float form,trim;
    attribute vec4 body;
    varying vec3 n,v,q,sight;
    flat varying vec4 tint;
    flat varying float tag,key;
    void main(){
      tag=form;key=floor(trim/128.);
      tint=body*vec4(.003921569,.003921569,.003921569,.1);
      bool bus=tint.w>=2.&&tint.w<3.;
      vec3 h=normal;
      q=position;
      if(form>31.5){
         tag-=32.;
         float theta=mod(trim,128.)*.049087385;
         float c=cos(theta),s=sin(theta);
         vec2 hub=vec2(sign(q.x)*(bus?.498:.514),bus?.114:.122);
         mat2 spin=mat2(c,-s,s,c);
         vec2 offset=q.xy-hub;
         if(bus)offset.x*=2.25/1.48;
         offset=spin*offset;
         if(bus)offset.x*=1.48/2.25;
         q.xy=offset+hub;h.xy=spin*h.xy;
      }
      vec3 pos=q;
      if(form==25.||form==26.){
        if(tint.w<1.||tint.w>=3.&&tint.w<4.)pos=vec3(0.);
        tag=form==25.?7.:15.;
      }
      // Alternate rooflines share the same wheelbase and body panels.
      if(!bus&&(tint.w<1.||(tint.w>=3.&&tint.w<4.))){
        float hat=smoothstep(.316,.473,pos.y);
        float kind=mod(key,4.);
        float aft=1.-smoothstep(-.301,.045,q.x);
        if(kind==1.){
           pos.x-=.195*hat*aft;
           pos.x-=.115*(1.-smoothstep(-.584,-.44,pos.x))*smoothstep(.332,.386,pos.y)*(1.-hat);
           pos.y+=hat*.043+smoothstep(.209,.345,pos.y)*.021;
           pos.z*=1.+hat*.062;
        }else if(kind==2.){
           pos.y-=hat*.031;
           pos.x+=.05*hat*aft;
        }else if(kind==3.){
           pos.x-=.105*hat*aft;
           pos.y+=hat*.024;pos.z*=1.+hat*.042;
        }
        if(form>=27.&&form<32.){
           if((form<=28.&&kind!=1.)||(form>=30.&&kind!=2.)||(form==29.&&kind!=3.))pos=vec3(0.);
           tag=form==27.?4.:form==28.?2.:form==29.?5.:form==30.?19.:12.;
        }
      }
      vec4 p=instanceMatrix*vec4(pos,1.);
      mat3 m=mat3(instanceMatrix);
      v=cameraPosition-p.xyz;
      n=normalize(m*h);
      sight=v*m;q=position;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
  fragmentShader:`
    varying vec3 n,v,q,sight;
    flat varying vec4 tint;
    flat varying float tag,key;
    uniform sampler2D label;
    ${glazing}
    ${livery}

    float ink(float x,float w,float aa){return 1.-smoothstep(w,w+aa,abs(x));}
    // A shallow interior behind the windows. Project seat backs and
    // passengers in vehicle space, so a passer-by sees parallax.
    vec3 cabin(vec3 N,vec3 V,vec3 R,bool bus,bool cab,bool parked,float f,float shine){
      vec3 view=normalize(sight);
      vec3 sky=glazing(V,N,tint.g,.65,.36,.014);
      float level=clamp((q.y-.317)/(cab?.192:.174),0.,1.);
      float window=abs(q.z)-mix(.27,.221,level);
      bool flank=bus?abs(q.z)>.318:window>-.007&&q.x<.443-.225*level&&q.x>-.572+.19*level;
      vec3 back=q-(bus?.216:.137)*view;
      float x=flank?back.x:back.z;
      float y=back.y;
      float passenger=0.;
      vec3 c=vec3(.007,.015,.024)+vec3(.012,.026,.043)*day;
      if(bus){
        float j=x*6.34;
        float rng=towerHash(floor(j)+key*.14);
        float k=fract(j)-.5+.157*(towerHash(floor(j)+key*1.38)-.5);
        float h=y-.382+.061*rng;
        float head=length(vec2(k*.213,h*.89));
        float body=length(vec2((k+.043)*.212,1.31*max(0.,h+.096)));
        passenger=(1.-smoothstep(.029,.038,head))+(1.-smoothstep(.058,.075,body));
        if(!flank||parked||rng<.48)passenger=0.;
        c+=vec3(.091,.079,.052)*(.28+.72*(1.-day))*(.42+.58*step(.329,y));
        float coat=clamp(body*14.-.133,.0,1.);
        vec3 cloth=mix(vec3(.009,.011,.018),vec3(.104,.081,.057),towerHash(key+floor(j)));
        c=mix(c,mix(cloth,vec3(.003,.004,.006),coat)*(.52+.4*day),.66*clamp(passenger,0.,1.));
        if(flank)c+=vec3(.321,.261,.178)*ink(q.y-.488,.004,.008)*(1.-day);
      }else{
        float k=x-(flank?x>.023?.089:-.219:sign(x)*.129);
        float h=y-.401;
        float head=length(vec2(k,h));
        float body=length(vec2(k,1.65*max(0.,h+.084)));
        passenger=1.-smoothstep(.027,.053,min(body*.616,head));
        c*=1.-.636*passenger;
      }
      float sheen=pow(max(0.,1.-abs(R.y-.031)),28.);
      c+=sky*(.122+.57*f)*(.22+day*.78)+vec3(.053,.052,.047)*sheen;
      c+=shine*.597*day;
      if(bus)return c;
      float a=q.x-(.42-.273*level);
      float b=q.x+(cab?.467:.53)-(cab?.133:.208)*level;
      float pillar=abs(q.x+.053-.024*level);
      float d=q.y-(.33-.034*q.x);
      float frame=min(min(-a,b),min(pillar-.024,d));
      float aa=min(.008,max(fwidth(frame),.0009));
      float roof=q.y-(cab?.501:.485);
      vec3 coat=tint.rgb*(.539+.131*N.y+.37*day);
      vec3 rim=vec3(.009,.013,.017)+sky*.067;
      if(flank){
        c=mix(rim,c,smoothstep(-aa,aa,frame));
        if(b<-.016||a>.014||roof>.002)c=coat;
        else if(ink(pillar-.038,.001,aa)>.53||abs(roof+.002)<.002)c+=.043;
      }else{
        if(abs(q.z)>.238-.034*level||d<-.011||roof>0.)c=mix(rim,coat,step(.243-.03*level,abs(q.z)));
        c*=.62+.38*smoothstep(.303,.347,q.y);
      }
      return c;
    }
    void main(){
      vec3 N=normalize(n),V=normalize(v);
      if(dot(N,V)<0.)N=-N;
      vec3 R=reflect(-V,N);
      float f=pow(1.-clamp(dot(N,V),0.,1.),3.);
      float sky=smoothstep(-.24,.6,R.y);
      vec3 light=mix(vec3(.45,.553,.73),vec3(.94,.957,1.),day);
      vec3 env=mix(vec3(.054,.053,.047),vec3(.423,.646,.826),sky);
      float spec=pow(max(.0,dot(R,sun)),96.);
      float brake=smoothstep(.43,.73,fract(tint.w));
      bool bus=tint.w>=2.&&tint.w<3.;
      bool cab=tint.w>=1.&&tint.w<2.||tint.w>=4.;
      bool parked=tint.w>=3.;
      vec3 c;
      if(tag<.5){
        float y=smoothstep(.081,.221,q.y);
        float sheen=pow(max(0.,1.-abs(R.y-.128)),19.);
        float exposure=max(0.,dot(N,sun));
        c=tint.rgb*(.31+.496*y+.158*N.y+day*exposure*.545)*light;
        c+=env*(.029+.278*f)+spec*.829*day+vec3(.066,.082,.094)*sheen;
        if(!bus&&!cab){
           // A black glass roof and upper pillars on the crossover,
           // a contrasting rocker trim on the fastback.
           float kind=mod(key,4.);
           if(kind==1.&&q.y>.455)c=vec3(.009,.012,.017)+env*(.081+.25*f)+.86*spec;
           if(kind==2.&&q.y<.127)c*=.41;
           if(kind==3.&&q.y>.465)c=mix(c,env*.48,.488);
        }
        if(!bus&&abs(q.z)>.274){
           float k=abs(q.x+.069-.035*(q.y-.26));
           float cut=abs(q.x-.385+.074*(1.-smoothstep(.113,.252,q.y)));
           float pixel=min(.008,max(.0006,fwidth(q.x)));
           float joint=min(k,min(cut,abs(q.x+.455-.113*(1.-smoothstep(.206,.337,q.y)))));
           c*=1.-.58*ink(joint,.0011,pixel)*step(q.y,.335);
           c+=.016*ink(q.y-.267+.046*q.x,.003,.007);
        }
      }else if(tag<1.5)c=cabin(N,V,R,bus,cab,parked,f,spec);
      else if(tag==2.||tag==21.)c=vec3(.007,.01,.014)+env*(.036+.119*f);
      else if(tag==3.)c=vec3(.013,.014,.015)*(.73+.156*N.y+.264*f);
      else if(tag==4.){
        c=vec3(.173,.191,.215)*(.57+sky)+env*.45+spec;
        // Keep the spoke contrast on the small single-face wheel.
        vec2 h=q.xy-vec2(sign(q.x)*(bus?.498:.514),bus?.114:.122);
        if(bus)h.x*=2.25/1.48;
        float l=length(h);
        if(l<.069&&l>.017&&abs(q.z)>.331&&abs(q.z)<(bus?.367:.346)){
          float relief=abs(sin(atan(h.x,h.y)*5.));
          c*=.29+.61*smoothstep(.48,.79,relief);
        }
      }
      else if(tag==5.)c=vec3(3.13,3.54,4.09)*(1.-.651*day);
      else if(tag==6.)c=vec3(1.272,.006,.003)*(1.49-.94*day+2.21*brake);
      else if(tag==7.)c=vec3(.018,.124,.089);
      else if(tag==8.)c=vec3(.596,.121,.007);
      else if(tag==9.)c=plate(bus,cab);
      else if(tag==10.)c=wordmark(bus);
      else if(tag==11.)c=vec3(.011,.014,.019)*(.43+.67*step(.33,fract(q.y*117.)));
      else if(tag==12.)c=vec3(.211,.004,.006)*(.834+brake*5.);
      else if(tag==13.)c=vec3(.307,.36,.406)+env*.64+spec;
      else if(tag==14.){
         float t=smoothstep(.61,.79,fract(q.y*82.));
         c=vec3(.007,.008,.011)+vec3(.042,.054,.066)*t+.044*f;
      }
      else if(tag==15.)c=vec3(.672,.738,.764)*light;
      else if(tag==16.)c=vec3(.048,.071,.089)+env*.18;
      else if(tag==17.)c=vec3(.755,.829,.916)*(1.-day*.58);
      else if(tag==18.)c=vec3(.327,.011,.003)*(1.+12.*brake);
      else if(tag==19.)c=vec3(.006,.008,.012)+env*(.067+.275*f);
      else if(tag==20.)c=vec3(.004,.005,.007);
      else if(tag==22.){
        vec2 h=q.xy-vec2(sign(q.x)*(bus?.498:.514),bus?.114:.122);
        if(bus)h.x*=2.25/1.48;
        c=vec3(.064,.073,.083)*(.731+sky);
        if(bus&&fract(atan(h.x,h.y)*1.273)>.72)c*=.21;
      }
      else{
        float t=letter(vec2(.5-sign(q.z)*(q.x-.202)/.249,1.-(q.y-.172)/.054),vec2(208.,32.),vec2(174.,32.));
        c=mix(tint.rgb*.844,vec3(.812,.841,.813),t);
      }
      if(parked&&(tag==5.||tag==6.||tag==17.||tag==18.))c=tag==5.||tag==17.?vec3(.157,.167,.184)*light:vec3(.104,.004,.003);
      gl_FragColor=vec4(c,1.);
    }`
 });
}
