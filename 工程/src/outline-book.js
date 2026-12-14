import {addHouses} from './balconies.js';
import * as T from 'three';
import {releaseScratch} from './scratch.js';

// One texel per corner, plus a height record per contour. A facade
// instance and a roof vertex use the very same x, y and z triplet.
// Every ring except its last corner stores the height record number.
// The negative link at the last corner points back to the first one.
export const surveyCode=`
  uniform highp isampler2D plots;
  uniform int headers;
  attribute float firstCorner;
  ivec4 fetchPlot(int i){
    return texelFetch(plots,ivec2(i&255,i>>8),0);
  }
`;
export const wallsFromSurvey=`
  int i=int(firstCorner)+gl_InstanceID;
  ivec4 start=fetchPlot(i);
  bool lastCorner=start.z<0;
  ivec4 finish=fetchPlot(i+(lastCorner?start.z:1));
  vec4 edge=vec4(start.xy,finish.xy);
  vec4 heights=vec4(fetchPlot(headers+(lastCorner?finish.z:start.z)));
  if(start.w<0)heights.w+=2.;
  vec4 courses=vec4(float(start.w&32767),0.,0.,1.);
`;
export const roofsFromSurvey=`
  attribute float ordinal;
  vec3 roofPoint(){
    int i=int(firstCorner+ordinal);
    ivec4 start=fetchPlot(i);
    int head=start.z<0?fetchPlot(i+start.z).z:start.z;
    return vec3(start.x,fetchPlot(headers+head).y,start.y);
  }
`;

const unit=128;
export function outlineBook(put,facade,solid,quad){
 const walls=[];
 const plots={value:null},headers={value:0};
 // Use the exact same fragment programs, lighting and colour uniforms.
 const shared=m=>new T.ShaderMaterial({side:m.side,defines:{CORNER_BOOK:1},
   uniforms:{...m.uniforms,plots,headers},vertexShader:m.vertexShader,fragmentShader:m.fragmentShader});
 const sides=shared(facade),roof=shared(solid);
 let points=new Int16Array(8192),rows=new Int16Array(2048);
 let first=0,n=0,heads=0,top=-Infinity,base=Infinity;
 let order;
 function grow(a,needed){
   if(a.length>=needed)return a;
   const b=new Int16Array(Math.max(a.length*2,needed));
   b.set(a);releaseScratch(a);return b;
 }
 // Leave irregular walls and large outliers on the separate wall path.
 function add(deck,rings,low,high,bottom,width,info,homes=false){
   const [seed,type,floors]=info;
   if(floors<1||!Number.isInteger(floors)||floors>2047||!Number.isInteger(type)||type<0||type>15||!Number.isInteger(seed)||seed>255||seed<0)return false;
   let num=0;
   for(const ring of rings){
     if(ring.length<3||ring.length>32768)return false;
     num+=ring.length;
     for(let i=0;i<ring.length;i++){
       const a=ring[i],b=ring[(i+1)%ring.length];
       const d=Math.hypot(a[0]-b[0],a[1]-b[1]);
       if(d<.015||Math.round(d/width)>127)return false;
     }
   }
   if(heads+rings.length>32768||deck.count+num>65535)return false;
   const l=Math.round(low*unit),t=Math.round(high*unit),drop=l-Math.round(bottom*unit);
   if(drop<0||drop>32767||l< -32768||t>32767||t<l)return false;
   // Reuse the normal cap triangulator, including courtyards and overhangs.
   deck.roof(rings,high);
   if(deck.count!==n-first+num)throw Error('Roof ring changed during triangulation');
   points=grow(points,(num+n)*4);
   rows=grow(rows,(heads+rings.length)*4);
   for(const ring of rings){
     const k=heads*4;
     // Tile offsets affect x and z only. Heights use the same 1/128 grid.
     rows[k]=l;rows[k+1]=t;rows[k+2]=drop;rows[k+3]=floors*16+(homes&&ring!==rings[0]?type-8:type);
     base=Math.min(base,l-drop);top=Math.max(top,t);
     for(let i=0;i<ring.length;i++){
       const a=ring[i],b=ring[(i+1)%ring.length];
       const bays=Math.max(1,Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/width));
       if(homes&&ring===rings[0])walls.push(n);
       points[4*n+2]=i+1===ring.length?-i:heads;
       let code=seed+bays*256;
       // One spare bit per face. Only open a street entrance where the
       // sill and the approach meet the final TIN on both door jambs.
       if(homes&&ring===rings[0]&&bays>=2){
         const dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz),jamb=Math.floor(bays*((seed*73)&255)/256);
         let door=true;
         for(const u of [.5,.18,.82]){
           const t=(jamb+u)/bays;
           const soil=homes(a[0]+dx*t-.09*dz/d,a[1]+dz*t+.09*dx/d);
           if(!(Math.abs(soil-l/unit)<.076)){door=false;break;}
         }
         if(door)code|=32768;
       }
       points[4*n+3]=code;n++;
     }
     heads++;
   }
   return true;
 }
 function flush(deck){
   const count=n-first;
   if(!count)return;
   if(!deck.length||count!==deck.count)throw Error('Empty or mismatched roof tile');
   const bounds=new T.Box3(),hi=bounds.max,lo=bounds.min;
   for(let i=0;i<count;i++){
     const x=deck.pos[i*3],z=deck.pos[i*3+2];
     lo.x=Math.min(lo.x,x);lo.z=Math.min(lo.z,z);
     hi.x=Math.max(hi.x,x);hi.z=Math.max(hi.z,z);
   }
   lo.y=base/unit;hi.y=top/unit;
   const center=bounds.getCenter(new T.Vector3()).round();center.y=0;
   bounds.translate(center.clone().negate()).expandByScalar(.012);
   if(Math.max(-lo.x,-lo.z,hi.x,hi.z)*unit>32767)throw Error('Wide outline tile');
   for(let i=0;i<count;i++){
     const k=(first+i)*4;
     points[k]=Math.round((deck.pos[i*3]-center.x)*unit);
     points[k+1]=Math.round((deck.pos[i*3+2]-center.z)*unit);
   }
   addHouses(walls,points,rows,center,put,plots,headers);walls.length=0;
   lo.multiplyScalar(unit);hi.multiplyScalar(unit);
   const offset=new T.InstancedBufferAttribute(new Float32Array([first]),1,false,65535);
   const place=(g,m,qty)=>{
     g.setAttribute('firstCorner',offset);
     g.instanceCount=qty;g.boundingBox=bounds;g.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
     const mesh=put(new T.Mesh(g,m),center.x,0,center.z);
     mesh.scale.setScalar(1/unit);
     mesh.userData.hideInIllustration=deck.hidden;
     mesh.userData.noMerge=true;
   };
   const g=new T.InstancedBufferGeometry();
   g.setIndex(quad.index);g.setAttribute('position',quad.attributes.position);
   place(g,sides,count);
   const h=new T.InstancedBufferGeometry();
   // Each tile indexes the same ascending sequence. A genuine divisor-0
   // attribute is required even when all coordinates come from a texture.
   if(!order||order.count<count){
     const array=new Uint16Array(Math.max(1024,2**Math.ceil(Math.log2(count))));
     for(let j=0;j<array.length;j++)array[j]=j;
     order=new T.BufferAttribute(array,1);
   }
   h.setAttribute('ordinal',order);
   h.setIndex(new T.BufferAttribute(deck.indices.slice(0,deck.length),1));
   place(h,roof,1);
   first=n;deck.count=deck.length=0;base=Infinity;top=-Infinity;
 }
 function finish(){
   if(first!==n)throw Error('Missing roof tile');
   if(n){
     const h=Math.ceil((n+heads)/256);
     const data=new Int16Array(h*1024);
     data.set(points.subarray(0,n*4));data.set(rows.subarray(0,heads*4),n*4);
     const atlas=new T.DataTexture(data,256,h,T.RGBAIntegerFormat,T.ShortType);
     atlas.internalFormat='RGBA16I';atlas.needsUpdate=true;
     headers.value=n;plots.value=atlas;
   }
   releaseScratch(points);releaseScratch(rows);
 }
 return {add,flush,finish};
}
