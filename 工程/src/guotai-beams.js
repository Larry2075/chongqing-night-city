import * as T from 'three';
import {art} from './guotai-plan.js';
import {curtain,courses,gauge,gaugeWidth} from './guotai-weave.js';
import {sunlight} from './sun.js';
import {glazing} from './glazing.js';

// Small squared seal designs. Each row fits in nine bits. At a distance
// a filtered recess replaces the individual strokes.
const seal=[
 [511,257,381,273,381,277,381,257,511],
 [16,254,40,254,68,511,170,56,214]
];
function rods(){
 return new T.ShaderMaterial({
   uniforms:{...sunlight},
   vertexShader:`
    attribute vec4 limits;
    varying vec3 wp,q;
    flat varying vec3 N;
    flat varying float red,span,key;
    void main(){
      red=step(.0,limits.w);
      float i=abs(limits.w)-1.;
      vec3 bounds=limits.xyz/512.;
      span=bounds.y-bounds.x;
      key=limits.z+i*21.;
      vec3 p=position*vec3(span,${gauge+.0002},${gaugeWidth});
      p+=vec3((bounds.x+bounds.y)*(red-.5),(i+.5)*${gauge},bounds.z);
      mat3 r=mat3(red,0.,red-1., 0.,1.,0., 1.-red,0.,red);
      vec4 w=modelMatrix*vec4(r*p,1.);
      wp=w.xyz;N=mat3(modelMatrix)*r*normal;
      q=position;
      gl_Position=projectionMatrix*viewMatrix*w;
    }`,
   fragmentShader:`
    ${glazing}
    varying vec3 wp,q;
    flat varying vec3 N;
    flat varying float red,span,key;
    const int guo[9]=int[9](${seal[0].join(',')});
    const int tai[9]=int[9](${seal[1].join(',')});
    float glyph(vec2 uv){
       ivec2 cell=clamp(ivec2(floor(uv*9.)),ivec2(0),ivec2(8));
       int mask=red>.5?guo[cell.y]:tai[cell.y];
       return float((mask>>cell.x)&1);
    }
    void main(){
       vec3 eye=normalize(cameraPosition-wp),n=normalize(N);
       float seed=towerHash(key);
       float facing=max(0.,dot(sun,n));
       float axial=q.x*span,tip=(.5-abs(q.x))*span;
       float edge=max(abs(q.y),abs(q.z));
       bool end=edge<.49999;
       float sizePx=max(.0001,max(fwidth(q.z),fwidth(q.y)));
       float fine=1.-smoothstep(.026,.24,sizePx);
       float soft=mix(.257,1.,fine);
       float exposed=clamp((.41+.233*tip+.025*abs(axial))*(.98+.19*n.y),.43,1.);
       float panel=fract(seed+axial*1.14);
       float join=1.-smoothstep(0.,.024,min(panel,1.-panel));
       float rim=1.-smoothstep(0.,.029,min(.5-min(abs(q.y),abs(q.z)),tip));
       float bloom=.277+.549*seed+.136*pow(max(.0,dot(n,eye)),2.);
       vec3 enamel=vec3(.671,.0215,.0093);
       vec3 dark=vec3(.025,.028,.036);
       vec3 warmth=vec3(.891,.118,.018);
       vec3 light=mix(dark,enamel,red)*(.65+.364*seed);
       vec3 night=mix(dark*.318+vec3(.051,.0034,.0007)*bloom,
                      vec3(.718,.015,.0046)*(.114+.341*seed+.172*abs(q.y)),red);
       light*=.437+.65*facing+.174*n.y;
       night*=.61+.39*smoothstep(0.,1.85,tip);
       float shine=pow(max(0.,dot(eye,reflect(-sun,n))),52.);
       if(red<.5){
          if(day>.5)light+=.206*glazing(eye,n,33.,seed,.45,sizePx);
          light+=vec3(.11,.004,.001)*(.32+.534*abs(n.y));
          night+=vec3(.219,.008,.001)*pow(1.-abs(dot(n,eye)),2.);
       }
       vec3 c=mix(night,light+shine*.234,day);
       if(end){
          vec2 uv=vec2(-q.z*sign(q.x),-q.y)/.704+.5;
          float recess=(1.-smoothstep(.346,.402,edge));
          float ink=glyph(uv)*recess*fine;
          c*=.96-.556*recess;
          c=mix(c,mix(vec3(.086,.008,.004),vec3(.007),day),.76*ink);
          c+=mix(warmth*.511,vec3(.792,.25,.056),red)*(.88-day*.61)
              *(ink*.46+smoothstep(.39,.428,edge)*(1.-smoothstep(.442,.472,edge)))*soft;
       }else{
          c*=mix(1.,.741+.254*exposed-.126*join+.115*rim,soft);
          c*=1.-.182*smoothstep(.426,.5,min(abs(q.y),abs(q.z)))*fine;
          c+=warmth*.148*rim*soft*(1.-day);
       }
       gl_FragColor=vec4(c,1.);
    }`
 });
}
export function weave({put},ring){
 const data=courses(ring.map(art.local));
 const g=new T.InstancedBufferGeometry(),base=new T.BoxGeometry();
 g.setAttribute('position',base.attributes.position);
 g.setAttribute('normal',base.attributes.normal);
 g.setIndex(base.index);
 g.setAttribute('limits',new T.InstancedBufferAttribute(data,4));
 g.instanceCount=data.length/4;
 g.boundingSphere=new T.Sphere(new T.Vector3(0,5.5,0),28.5);
 const mesh=put(new T.Mesh(g,rods()),...art.point(0,0,curtain));
 mesh.rotation.y=art.yaw;
 mesh.userData.noMerge=true;mesh.name='国泰 · 题凑';
}
