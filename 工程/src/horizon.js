import {day} from './sun.js';
import {threeFaces,boxFaces} from './box-faces.js';
import * as T from 'three';
import * as blocks from '../data/horizon.js';
import {inflate} from './relief-codec.js';

// Distant urban fabric. Orient a single volume along the principal axes
// of each retained footprint. Ten bytes per address, one shared draw.
export function addHorizon(scene){
  const bytes=blocks.packet??inflate(blocks.encoded);
  if(bytes.length%10)throw Error('Invalid district perimeter');
  const n=bytes.length/10;
  const g=new T.InstancedBufferGeometry();
  const cube=threeFaces();
  g.setIndex(cube.index);
  g.setAttribute('position',cube.attributes.position);
  g.setAttribute('normal',cube.attributes.normal);
  const origin=new Int16Array(bytes.buffer,bytes.byteOffset,n*3);
  const shape=new Uint8Array(bytes.buffer,bytes.byteOffset+n*6,n*4);
  g.setAttribute('place',new T.InstancedBufferAttribute(origin,3));
  g.setAttribute('form',new T.InstancedBufferAttribute(shape,4));
  g.instanceCount=n;
  g.boundingSphere=new T.Sphere(new T.Vector3(140,80,220),2440);
  const m=new T.ShaderMaterial({
    uniforms:{day},vertexShader:`
    attribute vec3 place;
    attribute vec4 form;
    varying vec3 face;
    varying vec4 block;
    ${boxFaces}
    void main(){
       float a=form.z*.0122718463;
       mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));
       vec2 size=form.xy*.25;
       float h=form.w*.525;
       vec3 p=vec3(place.x*.125,place.z*.0625,place.y*.125);
       float footing=clamp(length(size)*.56+3.,5.,19.);
       vec2 axis=r*normal.xz;
       vec3 center=p+vec3(0.,.5*(h-footing),0.);
       vec3 outward=vec3(axis.x,normal.y,axis.y);
       float side=boxSide(center,outward);
       vec3 corner=boxCorner(side);
       vec2 q=corner.xz*size;
       p.xz+=r*q;p.y+=mix(-footing,h,corner.y+.5);
       face=outward*side;
       block=vec4(abs(normal.x)>.5?q.y:q.x,(.5-corner.y)*(h+footing),
           fract(dot(place.xy,vec2(.13181,.195673))),h);
       gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`
    uniform float day;
    varying vec3 face;
    varying vec4 block;
    float h21(vec2 v){
      vec3 p=fract(v.xyx*vec3(.1031,.104,.0973));p+=dot(p,p.yxz+31.57);
      return fract((p.x+p.y)*p.z);
    }
    void main(){
      float id=block.z;
      vec2 uv=block.xy*vec2(.97,.9);
      float d=length(fwidth(uv));
      float plane=.49+.36*dot(face.xz,vec2(-.8,-.6));
      float roof=max(0.,face.y);
      float tall=smoothstep(5.,24.,block.w);
      vec3 tint=mix(vec3(1.,.486,.167),vec3(.51,.755,1.),step(.684,id));
      vec3 c=mix(vec3(.008,.011,.018),vec3(.023,.027,.04),id)*(.51+.73*plane+.348*roof);
      vec2 f=abs(fract(uv)-.5);
      float room=step(.85-id*.084,h21(floor(uv)+id*183.2));
      float blinds=smoothstep(.76,.96,h21(vec2(floor(uv.y),id*531.1)));
      float lit=room*(1.-smoothstep(.221,.411,max(f.x,f.y)));
      float tiny=smoothstep(.46,2.33,d);
      lit=mix(lit,.026+.073*id,tiny);
      float parapet=1.-smoothstep(.053,.29+d*.31,uv.y);
      float glow=.17*lit+.033*blinds*(1.-tiny)+tall*parapet*(.074+.12*id);
      c+=tint*glow*(1.-roof)*smoothstep(-.25,.5,block.w-block.y);
      if(day>.5){
        vec3 wall=mix(vec3(.365,.302,.25),vec3(.469,.472,.461),id);
        wall=mix(wall,vec3(.193,.26,.299),tall*step(.51,id));
        float win=1.-smoothstep(.261,.376,max(f.x,f.y));
        float k=mix(win,.441,tiny);
        c=mix(wall,vec3(.075,.129,.18),k*(1.-roof));
        c*=.71+.32*smoothstep(-.2,.88,1.-block.y/max(block.w,1.))+.18*plane;
      }
      gl_FragColor=vec4(c,1.);
    }`
  });
  const elements=new T.Mesh(g,m);
  elements.name='两江外围楼群';elements.userData.noMerge=true;elements.userData.noReflection=true;
  scene.add(elements);
  blocks.discardHorizon();
  return elements;
}
