import * as T from 'three';

// One record describes the complete face between two footprint vertices.
// All four corners share a base elevation. Keeping both upper elevations and
// window counts preserves the pitch along a sloping roof.
const quad=new T.BufferGeometry();
quad.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,1,1,0,0,1,0],3));
quad.setIndex([0,1,2,0,2,3]);
const units=128, stride=12;
export const facadeVertex=`
  attribute vec4 edge,heights,courses;
  varying vec2 bay;
  varying vec3 viewDir;
  flat varying vec4 info;
  flat varying vec3 face;
  void main(){
    vec2 xz=mix(edge.xy,edge.zw,position.x);
    float y=mix(heights.x,mix(heights.y,heights.z,position.x),position.y);
    vec4 p=vec4(xz.x,y,xz.y,1.);
    vec2 run=edge.zw-edge.xy;
    face=normalize(vec3(-run.y,0.,run.x));
    info=vec4(heights.w,mod(courses.w,16.),floor(courses.w/16.),courses.z);
    bay=vec2(position.x*courses.z,position.y*mix(courses.x,courses.y,position.x)/128.);
    viewDir=cameraPosition-(modelMatrix*p).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*p;
  }`;

export class Walls {
  constructor(material,hidden,put){
    this.material=material;this.hidden=hidden;this.put=put;
    this.size=0;this.bounds=new T.Box3();
  }
  quad(a,b,base,topA,topB,width,ya,yb,info){
    if(!this.buffer)this.buffer=new Float64Array(256*stride);
    if(this.size===this.buffer.length){
      const next=new Float64Array(2*this.size);
      next.set(this.buffer);this.buffer=next;
    }
    const [seed,style,floors]=info;
    if(style>15||floors>2047||Math.max(ya,yb)*units>32767)throw Error('Facade style or floor count out of range');
    const p=this.buffer,k=this.size;
    p[k]=a[0];p[k+1]=a[1];p[k+2]=b[0];p[k+3]=b[1];
    p[k+4]=base;p[k+5]=topA;p[k+6]=topB;p[k+7]=seed;
    p[k+8]=Math.round(ya*units);p[k+9]=Math.round(yb*units);
    p[k+10]=width;p[k+11]=floors*16+style;
    this.size+=stride;
    const {min,max}=this.bounds;
    min.x=Math.min(min.x,a[0],b[0]);max.x=Math.max(max.x,a[0],b[0]);
    min.y=Math.min(min.y,base);max.y=Math.max(max.y,topA,topB);
    min.z=Math.min(min.z,a[1],b[1]);max.z=Math.max(max.z,a[1],b[1]);
  }
  flush(){
    if(!this.size)return;
    const center=this.bounds.getCenter(new T.Vector3()).round();
    const bounds=this.bounds.clone().translate(center.clone().negate()).expandByScalar(.012);
    const lo=bounds.min,hi=bounds.max;
    const wide=Math.max(-lo.x,-lo.y,-lo.z,hi.x,hi.y,hi.z)*units>32767;
    const a=wide?new Float32Array(this.size):new Int16Array(this.size),p=this.buffer;
    for(let k=0;k<this.size;k+=stride){
      for(let j=0;j<7;j++){
        const origin=j>=4?center.y:j%2?center.z:center.x;
        a[k+j]=Math.round((p[k+j]-origin)*units);
      }
      for(let j=7;j<stride;j++)a[k+j]=p[k+j];
    }
    const data=new T.InstancedInterleavedBuffer(a,stride);
    const g=new T.InstancedBufferGeometry();
    g.setAttribute('position',quad.attributes.position);g.setIndex(quad.index);
    for(const [i,k] of ['edge','heights','courses'].entries())
      g.setAttribute(k,new T.InterleavedBufferAttribute(data,4,i*4));
    g.instanceCount=this.size/stride;
    lo.multiplyScalar(units);hi.multiplyScalar(units);
    g.boundingBox=bounds;g.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
    const mesh=this.put(new T.Mesh(g,this.material),center.x,center.y,center.z);
    mesh.scale.setScalar(1/units);
    mesh.userData.hideInIllustration=this.hidden;
    mesh.userData.noMerge=true;
    this.buffer=null;this.size=0;this.bounds.makeEmpty();
  }
}
