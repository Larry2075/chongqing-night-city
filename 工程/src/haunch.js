import * as T from 'three';
import {gridPosition} from './grid-position.js';
import {day,sun} from './sun.js';
import {UNIT} from '../data/site-survey.js';

// Model the continuous twin-cell sections from one longitudinal coordinate.
// Four river piers support the three 250 m central spans. The two approach
// tables are kept back from the actual riverside carriageways in the model.
export const huangPiers=[12,73.8,161.3,248.8,336.3,391.3];
export const beamAxis=2.7125;
export function girderDepth(s){
 let d=Infinity;
 for(let i=1;i<=4;i++)d=Math.min(d,Math.abs(huangPiers[i]-s));
 const f=Math.max(0,Math.min(1,(43.75-d)/(115.5*UNIT)));
 return UNIT*(4.3+9.5*f**1.5);
}
function concrete(){
 return new T.ShaderMaterial({side:T.DoubleSide,uniforms:{sun,day},
  vertexShader:`
    attribute vec3 mark;
    varying vec3 station,p;
    void main(){
      station=mark*vec3(.0078125,.001953125,.001953125);
      p=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
  fragmentShader:`
    uniform float day;
    uniform vec3 sun;
    varying vec3 station,p;
    float groove(float a,float b){
      float p=max(fwidth(a),.001);
      return (1.-smoothstep(b-p,b+p,abs(a)))*(1.-smoothstep(.14,.42,p));
    }
    void main(){
      vec3 n=normalize(cross(dFdx(p),dFdy(p)));
      float dist=station.x,side=abs(station.y),bottom=station.z;
      float bay=(dist-73.8)/87.5,k=abs(fract(bay+.5)-.5)*87.5;
      float pour=(k-3.325)/1.394;
      float seam=groove(fract(pour+.5)-.5,.011)*step(3.316,k);
      float lines=groove(fract(p.y*1.828+.233)-.5,.013);
      float stain=.5+.26*sin(dist*3.314+side*.316)+.24*sin(dist*13.14);
      float drain=exp(-abs(fract(dist*.177)-.5)*27.);
      float lip=groove(bottom-.061,.039),top=smoothstep(.74,2.11,side);
      float sunlit=max(0.,dot(n,sun));
      vec3 face=mix(vec3(.24,.246,.25),vec3(.405,.376,.333),stain);
      face*=1.-.251*seam-.101*lines-.177*drain;
      face*=.74+.26*smoothstep(.02,.295,bottom);
      face*=.69+.31*max(0.,1.+n.y);
      face*=.87+.17*smoothstep(3.2,5.,k);
      vec3 lit=face*(.89+.39*sunlit)+.028*lip;
      vec3 amber=vec3(1.,.53,.18);
      float wash=exp(-k*.217)*(.12+.88*exp(-bottom*1.7));
      vec3 night=face*vec3(.084,.108,.14)+amber*(wash*.62+.072*lip);
      night+=amber*.165*top*exp(-abs(bottom-.269)*7.6);
      gl_FragColor=vec4(mix(night,lit,day),1.);
    }`});
}
export function huangGirders(r,kit){
 const xyz=[],marks=[],indices=[];
 const points=new Set([0,414,...huangPiers]);
 for(const s of huangPiers.slice(1,5)){
   for(const dir of [-1,1])for(let j=0;j<=29;j++)
     points.add(Math.round((s+dir*(3.325+115.5*UNIT*j/29))*10000)/10000);
 }
 for(let s=378;s<414;s+=2)points.add(s);
 for(const dir of [-1,1]){
   let prev=-1;
   for(const d of Array.from(points).sort((a,b)=>a-b)){
     const h=girderDepth(d),a=r.sample(d,beamAxis*dir);
     const start=xyz.length/3;
     const section=[[-2.625,.267],[-2.625,.367],[-1.55,.544],[-1.392,.735],[-1.225,h-.122],
        [-1.129,h],[1.129,h],[1.225,h-.122],[1.392,.735],[1.55,.544],[2.625,.367],[2.625,.267]];
     for(let i=0;i<section.length;i++){
       const [u,v]=section[i];
       xyz.push(a.x+u*a.fz,a.y-v,a.z-u*a.fx);
       marks.push(Math.round(d*128),Math.round(u*512),Math.round((h-v)*512));
       if(prev>=0){
         const j=(i+1)%section.length;
         indices.push(prev+i,prev+j,start+i,start+i,prev+j,start+j);
       }
       if((d===0||d===414)&&i>=2)indices.push(start,start+i-1,start+i);
     }
     prev=start;
   }
 }
 const g=new T.BufferGeometry();
 g.setIndex(indices);
 g.setAttribute('mark',new T.Uint16BufferAttribute(marks.map((v,i)=>i%3===1?Math.abs(v):v),3));
 const {center,scale}=gridPosition(g,xyz,128);
 const mesh=kit.put(new T.Mesh(g,concrete()),...center);
 mesh.scale.setScalar(scale);mesh.userData.noMerge=true;
}
