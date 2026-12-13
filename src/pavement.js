import * as T from 'three';

// Quads share edge vertices along a straight grade. Neighbouring cells use
// the same world-aligned grid, so the endpoints stay watertight across seams.
const pitch=224, units=256, vertical=448;
function roadSkin(paint){
  return new T.ShaderMaterial({
    side:T.DoubleSide,defines:{MARKING:paint?1:0},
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
          vec3 c=vec3(.154,.142,.111)*(.96+fine*.32*wear);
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
        #endif
        gl_FragColor=vec4(c,1.);
      }`
  });
}
export function strips(paint=false){
  const tiles=new Map();
  function add(a,b,width,offset=0,dy=0,start=0,end=0) {
    const dx=b[0]-a[0],dz=b[2]-a[2],L=Math.hypot(dx,dz);if(!L)return;
    const nx=-dz/L,nz=dx/L;
    const x=pitch*Math.floor(a[0]/pitch)+pitch/2;
    const z=pitch*Math.floor(a[2]/pitch)+pitch/2;
    const y=64;
    const key=x+','+y+','+z;
    let tile=tiles.get(key);
    if(!tile){tile={x,y,z,positions:[],chainage:[],index:[]};tiles.set(key,tile);}
    const {positions:p,index}=tile;
    function edge(pt,join,arc){
      const left=offset-width*.5,right=offset+width*.5;
      const ax=Math.round((pt[0]+nx*left-x)*units),az=Math.round((pt[2]+nz*left-z)*units);
      const bx=Math.round((pt[0]+nx*right-x)*units),bz=Math.round((pt[2]+nz*right-z)*units);
      const py=Math.round((pt[1]+dy-y)*vertical);
      const k=p.length-6;
      if(join&&k>=0&&(paint||tile.chainage.at(-1)===arc)&&p[k]===ax&&p[k+1]===py&&p[k+2]===az&&p[k+3]===bx&&p[k+5]===bz)return k/3;
      if(Math.max(Math.abs(ax),Math.abs(bx),Math.abs(az),Math.abs(bz),Math.abs(py))>32767)
        throw Error('Road exceeds quantisation tile');
      if(!paint)tile.chainage.push(arc,arc);
      p.push(ax,py,az,bx,py,bz);return k/3+2;
    }
    const i=edge(a,true,Math.round(start*512)),j=edge(b,false,Math.round(end*512));
    index.push(i,i+1,j+1,i,j+1,j);
  }
  function flush(put){
    const m=roadSkin(paint);
    for(const {x,y,z,positions,chainage,index} of tiles.values()){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Int16BufferAttribute(positions,3));g.setIndex(index);
      if(!paint)g.setAttribute('chainage',new T.Uint16BufferAttribute(chainage,1));
      const mesh=put(new T.Mesh(g,m),x,y,z);
      mesh.scale.set(1/units,1/vertical,1/units);
      mesh.userData.noMerge=true;mesh.userData.hideInIllustration=true;
      mesh.userData.noReflection=true;
    }
    tiles.clear();
  }
  return {add,flush};
}
