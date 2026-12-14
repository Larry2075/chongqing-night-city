import * as T from 'three';
import {streetPaint} from './asphalt.js';

// Wall tiles, route colours, LED battens, concrete soffit and road wear
// are evaluated in metres of stationing. No tunnel texture atlas.
export function ringSurface(){
 return new T.ShaderMaterial({uniforms:streetPaint,
   vertexShader:`
    attribute vec4 chart;
    varying vec4 f;
    varying vec3 pos;
    varying vec2 params;
    void main(){
      float side=chart.y/4096.;
      f=vec4(chart.x/31.,side,abs(side),float((gl_VertexID/2)%2));
      params=vec2(chart.z,chart.w/1024.);
      pos=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
   fragmentShader:`
    uniform sampler2D aggregateMap;
    uniform float day;
    varying vec4 f;
    varying vec3 pos;
    varying vec2 params;
    float stripe(float x,float radius,float aa){
      return 1.-smoothstep(max(.0,radius-aa),radius+aa,abs(x));
    }
    float rep(float x){return fract(x+.5)-.5;}
    void main(){
      float s=f.x,u=f.y,w=f.z,h=1.625*f.w;
      float k=params.x,opening=smoothstep(.03,.624,params.y);
      float ds=max(.0004,fwidth(s)*.461),du=max(.0003,fwidth(u)*.55);
      float dh=max(.0004,fwidth(h)*.515);
      float dist=distance(cameraPosition,pos);
      float edge=w-abs(u);
      float freq=3.456;
      float phase=rep(s/freq)*freq;
      float led=exp(-phase*phase*2.14);
      float depthBand=1.-smoothstep(.09,.531,ds);
      float wash=1.+.375*(led-.43)*depthBand;
      vec3 cool=vec3(.739,.883,1.);
      vec3 tint=k<.5?vec3(.018,.199,.225):k<1.5?vec3(.105,.248,.412):
         k<2.5?vec3(.535,.171,.057):k<3.5?vec3(.054,.202,.385):
         k<4.5?vec3(.115,.314,.155):k<5.5?vec3(.461,.229,.046):vec3(.376,.127,.093);
      vec3 emitter=mix(vec3(1.77,2.1,2.45),vec3(2.8,2.33,1.83),float(abs(k-2.)<.5));
      vec3 c=vec3(0.);
      bool floorPlate=f.w<.0001;
      if(floorPlate){
        vec2 grain=texture2D(aggregateMap,pos.xz*.731).rg-.5;
        float tyre=k<.5?abs(abs(u)-.674):abs(u);
        float wear=exp(-78.*pow(abs(tyre-.287),2.));
        float stain=texture2D(aggregateMap,pos.xz*.079).r-.52;
        c=vec3(.119,.128,.135)*(.94+.42*grain.x+.329*grain.y+.578*stain-.229*wear);
        float seam=stripe(rep((s+.877)/6.912)*6.912,.012,ds);
        c*=1.-.35*seam*depthBand;
        float centre=1.-smoothstep(.89,1.,abs(rep(s/3.62)) * 2.);
        float white=k<.5?stripe(u,.023,du)*centre*stripe(rep(s/3.62),.198,ds/3.62):0.;
        white=max(white,stripe(edge-.194,.0195,du));
        c=mix(c,vec3(.81,.811,.771),white*(1.-opening)*(.862+grain.x*.31));
        float grate=stripe(edge-.071,.053,du)*(1.-opening);
        float slot=stripe(rep(s*13.),.185,ds*13.)*depthBand;
        c=mix(c,vec3(.078,.075,.068)*(.796-.644*slot),grate);
        float gleam=pow(max(0.,1.-abs(normalize(pos-cameraPosition).y)),2.);
        c+=cool*(.013+.041*led+.039*wear)*gleam*(.59+grain.x);
        c*=mix(.61,1.,smoothstep(.035,.48,edge)+opening*.164);
        c*=wash;
      }else if(f.w>.9999){
        vec2 n=texture2D(aggregateMap,vec2(.17*s,u)).rg-.5;
        c=vec3(.068,.078,.079)*(.93+.247*n.r+.236*n.g);
        float vault=stripe(rep((s-.69)/1.728),.023,ds/1.728);
        float vent=stripe(u,.246,du)*stripe(rep(s/13.824+.25),.067,ds/13.824);
        c*=.83+.36*vault;
        c=mix(c,vec3(.024,.033,.038)*(1.+.82*stripe(rep(14.*s),.114,ds*14.)),vent);
        float rail=abs(abs(u)-w*.582);
        float lamp=stripe(rail,.04,du)*stripe(phase,.669,ds);
        float pipe=stripe(edge-.164,.051,du);
        float ribs=stripe(rep(s*4.),.126,ds*4.);
        c=mix(c,vec3(.116,.127,.117),stripe(rail,.095,du)*.642);
        c=mix(c,vec3(.161,.075,.06)*(.735+.28*ribs),pipe);
        c+=emitter*(1.522*lamp+.206*exp(-rail*13.)*led+.052*led);
        c*=.74+.26*smoothstep(.018,.191,edge);
      }else{
        vec2 panel=vec2(s/.424,h/.206);
        vec2 q=abs(fract(panel)-.5);
        float tile=fract(sin(dot(floor(panel),vec2(51.963,74.252)))*1711.34);
        float seam=max(stripe(q.x-.5,.009,ds/.424),stripe(q.y-.5,.016,dh/.206));
        float grime=texture2D(aggregateMap,vec2(s,h)*.518).r;
        vec3 paint=mix(vec3(.483,.505,.499),tint,stripe(h-.728,.142,dh));
        paint=mix(paint,vec3(.062,.102,.116),stripe(h-.951,.027,dh));
        float face=stripe(h-1.398,.021,dh);
        float bars=max(stripe(h-1.469,.038,dh),stripe(h-1.543,.026,dh));
        paint=mix(paint,vec3(.137,.149,.149),smoothstep(1.33,1.37,h));
        paint=mix(paint,vec3(.094,.105,.11),bars);
        paint*=1.-.31*seam*depthBand+.072*(tile-.496)+.066*(grime-.5);
        float lower=1.-smoothstep(.25-dh,.25+dh,h);
        float stripeBase=stripe(rep(s*.89-.265),.252,ds*.89);
        vec3 belt=mix(vec3(.054,.052,.057),vec3(.747,.486,.117),stripeBase*stripe(h-.129,.082,dh));
        paint=mix(paint,belt,lower);
        paint*=.49+.51*smoothstep(.0,.425,h);
        float glow=exp(-abs(h-1.3)*1.7)*led;
        c=paint*mix(vec3(.77),cool,.67)*(.553+.417*smoothstep(.16,1.21,h))*wash;
        c+=emitter*(.137*glow+.047*face);
        float node=stripe(h-.374,.025,dh)*stripe(phase,.07,ds);
        c+=node*vec3(.347,1.38,.853);
        float arrow=stripe(rep((s+abs(h-.742)*.91)/4.16),.013,ds/4.16)*stripe(h-.742,.107,dh);
        c+=vec3(.676,.827,.816)*arrow*depthBand;
      }
      gl_FragColor=vec4(c*mix(.864,1.,day),1.);
    }`
 });
}
