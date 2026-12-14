import {corner} from './sidewalks.js';
import {roadAt,routes} from './scenic-roads.js';
import {releaseScratch} from './scratch.js';
import {stripIndex} from './road-index.js';
import {roadCode,streetPaint} from './asphalt.js';
import {sunlight,day,gold} from './sun.js';
import * as T from 'three';

// Quads share edge vertices along a straight grade. Neighbouring cells use
// the same world-aligned grid, so the endpoints stay watertight across seams.
const pitch=224, units=256, vertical=448;
function roadSkin(paint){
  return new T.ShaderMaterial({
    uniforms:streetPaint,side:T.DoubleSide,defines:{MARKING:paint?1:0},
    vertexShader:`
      varying vec3 p;
      #if MARKING == 0
        attribute float chainage;
        varying vec2 lane;
      #endif
      void main(){
        p=(modelMatrix*vec4(position,1.)).xyz;
        #if MARKING == 0
          lane=vec2(float(gl_VertexID&1),chainage/512.);
        #endif
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      ${roadCode}
      varying vec3 p;
      #if MARKING == 0
        varying vec2 lane;
      #endif
      float speckle(vec2 q){
        vec3 v=fract(q.xyx*vec3(.1031,.1030,.0973));v+=dot(v,v.yzx+33.33);
        return fract((v.x+v.y)*v.z);
      }
      void main(){
        vec2 q=p.xz;
        float fine=1.-smoothstep(.012,.125,length(fwidth(q)));
        float wear=speckle(floor(q*33.))-.5;
        #if MARKING == 1
          vec3 c=mix(vec3(.154,.142,.111),vec3(.41,.421,.395),day)*(.96+fine*.32*wear);
        #else
          vec3 c=vec3(.007,.011,.019)*(1.+fine*.61*wear);
          // Low skylight on wet asphalt is strongest at a grazing angle.
          float rim=1.-abs(normalize(cameraPosition-p).y);
          c+=vec3(.004,.008,.017)*rim*rim;
          float s=lane.y-.5;
          float edge=abs(lane.x-.5)*2.;
          float along=abs(fract(s+.5)-.5);
          float side=mix(lane.x,1.-lane.x,step(1.,mod(s+.5,2.)));
          float pool=exp(-along*along*15.-side*side*2.9);
          float curbs=smoothstep(.913,.979,edge);
          float wearLine=exp(-abs(edge-.84)*64.);
          c+=vec3(.177,.088,.030)*pool+vec3(.015,.008,.002);
          c+=vec3(.034,.022,.012)*curbs+vec3(.087,.074,.051)*wearLine*fine;
          if(day>.5){
            float wheel=1.-smoothstep(.03,.181,abs(abs(edge-.456)-.198));
            c=bitumen(p,lane.x*3.,s*11.,(1.-edge)*1.88,wheel*.75);
            c+=vec3(.151,.133,.099)*curbs+vec3(.243,.227,.195)*wearLine;
          }
        #endif
        gl_FragColor=vec4(c,1.);
      }`
  });
}
export function strips(paint=false){
  const tiles=new Map();
  let lastEnd,lastTile,prevNX,prevNZ,prevL,prevW,prevArc;
  function joint(a,nx,nz,width,length){
    // Meet both offset edges on their common angle bisector. Reject only a
    // near reversal or a miter that would cross the preceding cross section.
    const den=1+prevNX*nx+prevNZ*nz;
    if(den<.21||Math.abs(nx*prevNZ-nz*prevNX)*width>.94*den*Math.min(length,prevL))return;
    const u=(prevNX+nx)*width*.5/den,v=(prevNZ+nz)*width*.5/den;
    const x0=Math.round((a[0]-u)*units),x1=Math.round((a[0]+u)*units);
    const z0=Math.round((a[2]-v)*units),z1=Math.round((a[2]+v)*units);
    const {positions:p,x,z}=lastTile,k=lastTile.size*3-6;
    p[k]=x0-x*units;p[k+2]=z0-z*units;p[k+3]=x1-x*units;p[k+5]=z1-z*units;
    return k/3;
  }
  function grow(a){
    const b=new a.constructor(a.length*2);
    b.set(a);releaseScratch(a);return b;
  }
  function pair(tile,ax,py,az,bx,bz,arc){
    if(Math.max(Math.abs(ax),Math.abs(bx),Math.abs(az),Math.abs(bz),Math.abs(py))>32767)
      throw Error('Road exceeds quantisation tile');
    const i=tile.size,k=i*3;
    if(k===tile.positions.length){
      tile.positions=grow(tile.positions);
      if(!paint)tile.chainage=grow(tile.chainage);
    }
    const p=tile.positions;
    p[k]=ax;p[k+1]=py;p[k+2]=az;p[k+3]=bx;p[k+4]=py;p[k+5]=bz;
    if(!paint){
      tile.chainage[i]=tile.chainage[i+1]=arc;
      tile.arc=arc;
    }
    tile.size+=2;
    return i;
  }
  function edge(tile,pt,nx,nz,offset,width,dy,join,arc){
    const left=offset-width*.5,right=offset+width*.5;
    const ax=Math.round((pt[0]+nx*left-tile.x)*units),az=Math.round((pt[2]+nz*left-tile.z)*units);
    const bx=Math.round((pt[0]+nx*right-tile.x)*units),bz=Math.round((pt[2]+nz*right-tile.z)*units);
    const py=Math.round((pt[1]+dy-tile.y)*vertical);
    const p=tile.positions,k=tile.size*3-6;
    if(join&&k>=0&&(paint||tile.arc===arc)&&p[k]===ax&&p[k+1]===py&&p[k+2]===az&&p[k+3]===bx&&p[k+5]===bz)return k/3;
    return pair(tile,ax,py,az,bx,bz,arc);
  }
  function add(a,b,width,offset=0,dy=0,start=0,end=0,span) {
    const dx=b[0]-a[0],dz=b[2]-a[2],L=span??Math.sqrt(dx*dx+dz*dz);if(!L)return;
    const nx=-dz/L,nz=dx/L;
    const cx=Math.floor(a[0]/pitch),cz=Math.floor(a[2]/pitch);
    const x=pitch*cx+pitch/2,z=pitch*cz+pitch/2;
    const key=cx+cz*2048;
    let tile=tiles.get(key);
    if(!tile){
      tile={x,y:64,z,positions:new Int16Array(768),chainage:paint?null:new Uint16Array(256),
        index:new Uint16Array(256),size:0,count:0,cuts:0,arc:0};
      tiles.set(key,tile);
    }
    const arc=Math.round(start*512);
    let i;
    if(!paint&&lastEnd===a&&prevArc===arc&&width===prevW&&!offset&&!dy){
      i=joint(a,nx,nz,width,L);
      if(i!==undefined&&tile!==lastTile){
         const {positions:p,x:ox,z:oz}=lastTile,k=i*3;
         const u=(ox-x)*units,v=(oz-z)*units;
         i=pair(tile,p[k]+u,p[k+1],p[k+2]+v,p[k+3]+u,p[k+5]+v,arc);
      }
    }
    if(i===undefined)i=edge(tile,a,nx,nz,offset,width,dy,true,arc);
    const j=edge(tile,b,nx,nz,offset,width,dy,false,Math.round(end*512));
    lastEnd=b;lastTile=tile;prevNX=nx;prevNZ=nz;
    prevW=width;prevL=L;prevArc=Math.round(end*512);
    // Opposite diagonal from the primary roads. Reverse each pair to
    // retain this diagonal on double-sided, banked pavement.
    let n=tile.count;
    if(n+5>tile.index.length)tile.index=grow(tile.index);
    const index=tile.index;
    if(!n||index[n-1]!==i){
      if(n){index[n++]=65535;tile.cuts++;}
      index[n++]=i+1;index[n++]=i;
    }
    index[n++]=j+1;index[n++]=j;
    tile.count=n;
  }
  function flush(put){
    const m=roadSkin(paint),nearest={},sample={};
    for(const {x,y,z,positions,chainage,index,cuts,size,count} of tiles.values()){
      // Grade the two edges independently. The inside of a skew ramp
      // can meet the avenue several metres earlier than the outside.
      // Leave the primary wearing course and its own lane markings on top.
      for(let i=0;i<size*3;i+=3){
        const X=x+positions[i]/units,Z=z+positions[i+2]/units,Y=y+positions[i+1]/vertical;
        const a=roadAt(X,Z,Y,null,nearest);
        if(!a||a.bore>0)continue;
        const s=a.distance-a.r.widthAt(a.at)*.5;
        if(a.r.loop&&s<3.76&&Math.abs(Y-a.height)<.254){
          const q=a.r.sample(a.at,0,sample);
          if(corner(a.at,(X-q.x)*q.fz-(Z-q.z)*q.fx,.36)){
            // Continue the crossfall of the main road to the lowered
            // kerb. Otherwise a level side road can cut into the hill.
            const t=Math.min(1,(3.76-s)/1.74);
            positions[i+1]=Math.round((Y-y+(a.height+.013-Y)*t)*vertical);
            continue;
          }
        }
        if(s>.204)continue;
        const drop=Y-a.height;
        const quay=a.r===routes.peninsula&&a.at>1423&&a.at<1466;
        if(drop<=.002||drop>(quay?.237:.063))continue;
        positions[i+1]=Math.round((a.height-y-.008)*vertical);
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.BufferAttribute(positions.slice(0,size*3),3));
      stripIndex(g,index.slice(0,count),cuts);
      releaseScratch(positions);releaseScratch(index);
      if(!paint){
        g.setAttribute('chainage',new T.BufferAttribute(chainage.slice(0,size),1));
        releaseScratch(chainage);
      }
      const mesh=put(new T.Mesh(g,m),x,y,z);
      mesh.scale.set(1/units,1/vertical,1/units);
      mesh.userData.noMerge=true;mesh.userData.hideInIllustration=true;
      mesh.userData.noReflection=true;
    }
    tiles.clear();lastEnd=lastTile=null;
  }
  return {add,flush};
}
