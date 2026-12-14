import {surveyCode,wallsFromSurvey} from './outline-book.js';
import {releaseScratch} from './scratch.js';
import * as T from 'three';

// One record describes the complete face between two footprint vertices.
// All four corners share a base elevation. Keeping both upper elevations and
// window counts preserves the pitch along a sloping roof.
export const quad=new T.BufferGeometry();
quad.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,1,1,0,0,1,0],3));
quad.setIndex([0,1,2,0,2,3]);
const units=128, stride=12;
export const facadeVertex=`
#ifdef CORNER_BOOK
  ${surveyCode}
#else
  attribute vec4 edge,heights,courses;
#endif
  varying vec2 bay;
  varying vec3 viewDir;
  flat varying vec4 info;
  flat varying vec3 face;
  void main(){
#ifdef CORNER_BOOK
    ${wallsFromSurvey}
#endif
    vec2 xz=mix(edge.xy,edge.zw,position.x);
    // A flat roof has a redundant course count. Use that word to extend
    // the same face to the bottom of the foundation, without extra triangles.
    // The single-word variant is passed as (seed + width * 256,0,0,1).
    // The full variant keeps the two roof heights and course counts.
    bool flatWall=courses.z==0.;
    float skirt=flatWall?heights.z:max(0.,-courses.x);
    float roof=flatWall?heights.y:mix(heights.y,heights.z,position.x);
    float y=mix(heights.x-skirt,roof,position.y);
    vec4 p=vec4(xz.x,y,xz.y,1.);
    vec2 run=edge.zw-edge.xy;
    face=normalize(vec3(-run.y,0.,run.x));
    float code=flatWall?heights.w:courses.w;
    float seed=flatWall?mod(courses.x,256.):heights.w;
    float width=flatWall?floor(courses.x/256.):courses.z;
    info=vec4(seed,mod(code,16.),floor(code/16.),width);
    float count=flatWall?info.z*128.:courses.y;
    float level=position.y*(flatWall?count:mix(courses.x,courses.y,position.x));
    if(skirt>0.)level=count*mix(-skirt/max(1.,roof-heights.x),1.,position.y);
    bay=vec2(position.x*width,level/128.);
    viewDir=cameraPosition-(modelMatrix*p).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*p;
  }`;

export class Walls {
  constructor(material,hidden,put){
    this.material=material;this.hidden=hidden;this.put=put;
    this.size=0;this.bounds=new T.Box3();this.flat=true;
  }
  quad(a,b,base,topA,topB,width,ya,yb,info,bottom=base){
    if(!this.buffer)this.buffer=new Float64Array(256*stride);
    if(this.size===this.buffer.length){
      const next=new Float64Array(2*this.size);
      next.set(this.buffer);releaseScratch(this.buffer);this.buffer=next;
    }
    const [seed,style,floors]=info;
    if(style>15||floors>2047||Math.max(ya,yb)*units>32767)throw Error('Facade style or floor count out of range');
    const p=this.buffer,k=this.size;
    p[k]=a[0];p[k+1]=a[1];p[k+2]=b[0];p[k+3]=b[1];
    p[k+4]=base;p[k+5]=topA;p[k+6]=topB;p[k+7]=seed;
    const drop=Math.round(base*units)-Math.round(bottom*units);
    if(drop>0&&(drop>32767||ya!==yb||topA!==topB))throw Error('Invalid facade base');
    p[k+8]=drop>0?-drop:Math.round(ya*units);p[k+9]=Math.round(yb*units);
    p[k+10]=width;p[k+11]=floors*16+style;
    // Compress a whole tile only when no face would lose data.
    this.flat&&=topA===topB&&p[k+9]===floors*units&&(drop>0||p[k+8]===p[k+9])
      &&Number.isInteger(width)&&width>0&&width<=127&&Number.isInteger(seed)&&seed>=0&&seed<=255;
    this.size+=stride;
    const {min,max}=this.bounds;
    min.x=Math.min(min.x,a[0],b[0]);max.x=Math.max(max.x,a[0],b[0]);
    min.y=Math.min(min.y,base,bottom);max.y=Math.max(max.y,topA,topB);
    min.z=Math.min(min.z,a[1],b[1]);max.z=Math.max(max.z,a[1],b[1]);
  }
  flush(){
    if(!this.size)return;
    const center=this.bounds.getCenter(new T.Vector3()).round();
    const bounds=this.bounds.clone().translate(center.clone().negate()).expandByScalar(.012);
    const lo=bounds.min,hi=bounds.max;
    const wide=Math.max(-lo.x,-lo.y,-lo.z,hi.x,hi.y,hi.z)*units>32767;
    const compact=this.flat&&!wide,step=compact?9:stride;
    const count=this.size/stride,p=this.buffer;
    const a=wide?new Float32Array(this.size):new Int16Array(count*step);
    for(let k=0,t=0;k<this.size;k+=stride,t+=step){
      for(let j=0;j<(compact?6:7);j++){
        const origin=j>=4?center.y:j%2?center.z:center.x;
        a[t+j]=Math.round((p[k+j]-origin)*units);
      }
      if(compact){
        a[t+6]=Math.max(0,-p[k+8]);a[t+7]=p[k+11];
        a[t+8]=p[k+7]+256*p[k+10];
      }else for(let j=7;j<stride;j++)a[t+j]=p[k+j];
    }
    const data=new T.InstancedInterleavedBuffer(a,step);
    const g=new T.InstancedBufferGeometry();
    g.setAttribute('position',quad.attributes.position);g.setIndex(quad.index);
    g.setAttribute('edge',new T.InterleavedBufferAttribute(data,4,0));
    g.setAttribute('heights',new T.InterleavedBufferAttribute(data,4,4));
    g.setAttribute('courses',new T.InterleavedBufferAttribute(data,compact?1:4,8));
    g.instanceCount=this.size/stride;
    lo.multiplyScalar(units);hi.multiplyScalar(units);
    g.boundingBox=bounds;g.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
    const mesh=this.put(new T.Mesh(g,this.material),center.x,center.y,center.z);
    mesh.scale.setScalar(1/units);
    mesh.userData.hideInIllustration=this.hidden;
    mesh.userData.noMerge=true;
    releaseScratch(this.buffer);this.buffer=null;this.size=0;this.flat=true;this.bounds.makeEmpty();
  }
}
