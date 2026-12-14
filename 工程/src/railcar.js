import {day} from './sun.js';
import * as T from 'three';

// Every carriage uses the same shell. Window bays and doors are drawn in
// local metres, so no extra transforms, decals or texture sheets are needed.
export function carriageSkin(routes,doors){
  return new T.ShaderMaterial({
    uniforms:{day,openDoor:{value:doors},ringLine:{value:routes.map(r=>r.stop?2:Number(r.bridgeId==='chaotianmen'))}},
    vertexShader:`
      varying vec3 cab;
      varying vec3 sightline;
      flat varying vec3 side;
      flat varying float id;
      void main(){
        vec3 shell=position;
        float order=mod(float(gl_InstanceID),6.);
        if((order==0.&&position.x>3.24)||(order==5.&&position.x< -3.24)){
          float slope=max(0.,shell.y-.75)*.279+max(.482-shell.y,0.)*.29;
          shell.x-=sign(shell.x)*slope;
        }
        vec4 p=instanceMatrix*vec4(shell,1.);
        cab=position;side=normal;id=float(gl_InstanceID);
        sightline=(cameraPosition-p.xyz)*mat3(instanceMatrix);
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      uniform float ringLine[${routes.length}],openDoor[${routes.length}],day;
      varying vec3 cab;
      varying vec3 sightline;
      flat varying vec3 side;
      flat varying float id;
      float rect(vec2 p,vec2 h,float r,float aa){
        vec2 d=abs(p)-h+r;
        float edge=length(max(vec2(.0),d))+min(max(d.x,d.y),0.)-r;
        return 1.-smoothstep(-aa,aa,edge);
      }
      float random(float p){return fract(sin(p*17.23+3.64)*5938.15);}
      void main(){
        vec3 view=normalize(sightline);
        vec2 q=cab.xy,fw=max(fwidth(q),vec2(.0001));
        float aa=.53*max(fw.x,fw.y);
        float end=mod(id,6.);
        float line=ringLine[int(id/6.)];
        vec3 livery=line>1.5?vec3(.896,.041,.016):mix(vec3(.91,.083,.323),vec3(.97,.52,.044),line);
        float edge=clamp(abs(dot(view,side)),0.,1.);
        float level=side.z<-.7?openDoor[int(id/6.)]:0.;
        float light=.58+.42*day;
        float steel=.60+.16*cos(q.y*7.)+.19*edge;
        vec3 c=vec3(.35,.412,.475)*steel;
        if(abs(side.z)>.5){
          float axis=abs(q.x),dx=mod(q.x+.75,1.5)-.75;
          float column=abs(dx);
          float centre=.75-column;
          float gap=level*.234;
          if(centre<.254+gap)column+=gap;
          float bayID=floor((q.x+.75)/1.5);
          float paneWidth=mix(.37,.25,step(1.5,abs(bayID)));
          float door=rect(vec2(.75-column,q.y-.806),vec2(.26,.44),.026,aa);
          c*=1.-door*.20;
          float seam=max(abs(column-.487)<.011?1.:0.,1.-smoothstep(.005,.014+aa,.75-column));
          float paint=smoothstep(.516-aa,.516+aa,q.y)*(1.-smoothstep(.655-aa,.655+aa,q.y));
          c=mix(c,livery*.86,paint);
          float strip=1.-smoothstep(.008,.014+aa,abs(q.y-.467));
          c=mix(c,livery*.74,strip);
          vec2 pane=vec2(dx,q.y-.952);
          float glass=rect(pane,vec2(paneWidth,.204),.044,aa);
          float sash=rect(pane,vec2(paneWidth+.024,.228),.060,aa);
          vec2 gate=vec2(abs(column-.624),q.y-.959);
          glass+=rect(gate,vec2(.083,.174),.017,aa);
          sash+=rect(gate,vec2(.102,.193),.026,aa);
          float seed=random(id*31.+bayID*7.);
          float beyond=dx-view.x*.13/max(.39,edge);
          float shade=step(.04,seed)*(.74+.24*seed);
          float pole=1.-smoothstep(.007,.014+aa,abs(beyond-.25*seed));
          float passenger=rect(vec2(beyond+.19-seed*.38,q.y-.751),vec2(.081,.11),.057,aa)
                  +rect(vec2(beyond+.19-seed*.38,q.y-.892),vec2(.043,.050),.04,aa);
          float seat=smoothstep(.87,.91,1.70-q.y);
          vec3 window=mix(vec3(.17,.37,.44),vec3(.54,.67,.60),seed);
          window*=shade*(1.-.56*pole)*(1.-.56*seat)*(1.-.85*min(1.,passenger)*step(.34,seed));
          window+=vec3(.55,.61,.61)*rect(vec2(dx,q.y-1.096),vec2(.41,.014),.005,aa);
          c=mix(c,vec3(.008,.021,.03),clamp(sash,0.,1.));
          c=mix(c,window,clamp(glass,0.,1.));
          c*=light*(1.-.68*seam*door);
          if(level>0.){
            float opening=rect(vec2(centre,q.y-.806),vec2(gap,.406),.021,aa);
            vec3 inside=mix(vec3(.079,.12,.156),vec3(.54,.611,.57),smoothstep(.51,.65,q.y));
            float grip=rect(vec2(centre-.145,q.y-.809),vec2(.006,.413),.003,aa);
            inside*=1.-grip*.88;
            c=mix(c,inside,opening);
          }
          c+=vec3(.061,.102,.151)*pow(1.-edge,3.)*step(.68,q.y);
          c+=vec3(.621,.138,.034)*rect(vec2(abs(dx)-.445,q.y-1.148),vec2(.018,.016),.007,aa);
          c*=1.-.55*rect(vec2(.75-abs(dx),q.y-.45),vec2(.005,.075),.003,aa);
          c*=.54+.46*smoothstep(.33,.47,q.y);
          c+=vec3(.11,.13,.17)*rect(vec2(q.x,q.y-1.224),vec2(3.29,.014),.004,aa);
          c+=vec3(.45,.22,.031)*rect(vec2(dx,q.y-1.022),vec2(.079,.022),.002,aa)*step(2.,abs(bayID));
          c+=vec3(.011,.023,.052)*pow(1.-edge,2.);
          c*=.55+.45*smoothstep(0.,.087,3.325-axis);
        }else if(abs(side.x)>.5){
          vec2 p=vec2(cab.z,q.y-.981);
          c*=light;
          c=mix(c,livery,rect(vec2(cab.z,q.y-.676),vec2(.53,.118),.055,aa));
          c=mix(c,vec3(.029,.052,.063),rect(vec2(cab.z,q.y-.496),vec2(.417,.105),.067,aa));
          c=mix(c,vec3(.021,.053,.077),rect(p,vec2(.421,.244),.067,.01));
          c+=vec3(.031,.073,.113)*rect(p,vec2(.399,.208),.051,.01);
          vec3 reflection=mix(vec3(.012,.018,.029),vec3(.063,.12,.168),smoothstep(.019,.041,p.y+.42*view.y));
          c+=reflection*rect(p,vec2(.397,.221),.067,aa);
          c*=1.-.64*rect(vec2(p.x,p.y+.027),vec2(.009,.191),.005,aa);
          float letters=.41+.59*step(.42,fract((cab.z+.017)*39.));
          c+=vec3(1.,.26,.011)*letters*rect(p-vec2(0.,.139),vec2(.155,.028),.014,.01);
          if((end==0.&&side.x>0.)||(end==5.&&side.x<0.)){
            vec3 beam=end==0.?vec3(3.6,2.88,1.68):vec3(2.4,.034,.019);
            c+=beam*.77*rect(vec2(abs(cab.z)-.29,q.y-.578),vec2(.093,.008),.006,.005);
            c+=beam*rect(vec2(abs(cab.z)-.29,q.y-.515),vec2(.078,.043),.033,.012);
          }
        }else c*=.19;
        gl_FragColor=vec4(c,1.);
      }`
  });
}
