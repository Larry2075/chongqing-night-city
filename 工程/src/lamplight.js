import {shoal} from './foreshore.js';
import {sunlight,day,gold} from './sun.js';
import * as T from 'three';

// One depth-tested point per light fitting. A small core survives at distance,
// while close lanterns are lit by the silk material and a broader falloff.
export function lampHalos(){
  const positions=[],radiance=[];
  function add(p,color,k=1){
    positions.push(p.x,p.y,p.z);
    radiance.push(Math.round(Math.min(1,color.r*k)*255),Math.round(Math.min(1,color.g*k)*255),Math.round(Math.min(1,color.b*k)*255));
  }
  function finish(scene){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('radiance',new T.Uint8BufferAttribute(radiance,3,true));
    positions.length=radiance.length=0;
    const m=new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{pixels:{value:1}},
      vertexShader:`
        attribute vec3 radiance;
        varying vec3 glow;
        varying float nearLamp;
        uniform float pixels;
        void main(){
          vec4 eye=modelViewMatrix*vec4(position,1.);
          float z=max(.1,-eye.z);
          float reach=pixels*projectionMatrix[1][1]/z;
          nearLamp=smoothstep(22.,175.,reach);
          glow=radiance*(1.-smoothstep(380.,1040.,z))*(1.-smoothstep(.58,2.3,1./reach));
          eye.xyz*=max(.22,1.-.265/z);
          gl_Position=projectionMatrix*eye;
          gl_PointSize=clamp(5.6+reach*1.41,3.,64.);
        }`,
      fragmentShader:`
        varying vec3 glow;
        varying float nearLamp;
        void main(){
          vec2 q=gl_PointCoord*2.-1.;
          float r=length(q);
          float core=exp(-162.*r*r)*(1.-nearLamp);
          float flare=exp(-abs(q.y-.085*q.x)*43.-3.5*abs(q.x));
          float spill=exp(-4.6*r)*(1.-smoothstep(.61,1.,r));
          gl_FragColor=vec4(glow*(.33*spill+.81*core+.082*flare),1.);
        }`
    });
    const lights=new T.Points(g,m);
    lights.onBeforeRender=(renderer,world,view,geometry,material)=>{
      material.uniforms.pixels.value=renderer.getRenderTarget()?.height??renderer.domElement.height;
    };
    lights.name='桥灯与沿江灯晕';lights.renderOrder=5;
    scene.add(lights);
  }
  return {add,finish};
}

// A tide-marked stone skirt follows the original surveyed shore, interpolating
// sill height with the corresponding DEM vertices. No extra ground polygons.
export function retainingWall(put,ring,height,park){
  const p=[],uv=[],index=[],markers=[],markerColors=[];
  const area=ring.reduce((a,[x,z],i)=>a+x*ring[(i+1)%ring.length][1]-z*ring[(i+1)%ring.length][0],0);
  let arc=0;
  for(let i=0;i<ring.length;i++){
    const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length];
    const a=height(x,z),b=height(u,v),length=Math.hypot(x-u,z-v),k=p.length/3;
    if(length<.0001||(x===u&&(x===-650||x===1100))||(z===v&&(z===-520||z===1450)))continue;
    // The flood beach at the tip has a measured sloping edge. A second
    // vertical wall here cuts a straight line across the shoals.
    if(x>289&&x<354&&z>209&&u>289&&u<360&&v>177)continue;
    if(park&&shoal((x+u)*.5,(z+v)*.5)>.03){
      arc+=length;
      continue;
    }
    p.push(x,-.8,z,u,-.8,v,u,b,v,x,a,z);
    uv.push(arc,a,arc+length,b,arc+length,b,arc,a);
    index.push(k,k+1,k+2,k,k+2,k+3);
    // Fixtures sit just outside the wall, not on the offshore paths.
    const nx=Math.sign(area)*(v-z)/length,nz=Math.sign(area)*(x-u)/length;
    for(let d=Math.ceil(arc/7.4)*7.4;d<arc+length;d+=7.4){
      const t=(d-arc)/length,px=x+t*(u-x),pz=z+t*(v-z),py=a+t*(b-a);
      if(px<-620||px>1070||pz<-488||pz>1400||py>6)continue;
      markers.push(px+.075*nx,py-.138,pz+.075*nz);
      const power=.85+.32*Math.sin(d*7.1);
      markerColors.push(power,power*.48,power*.14);
    }
    arc+=length;
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);
  const m=new T.ShaderMaterial({
    uniforms:{day},side:T.DoubleSide,
    vertexShader:`
      varying vec3 wall;
      void main(){wall=vec3(uv.x,position.y,uv.y-position.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float day;varying vec3 wall;
      void main(){
        vec2 brick=wall.xy*vec2(1.52,4.15);
        brick.x+=.5*mod(floor(brick.y),2.);
        vec2 f=abs(fract(brick)-.5);
        float gap=smoothstep(.43,.495,max(f.x,f.y));
        float patina=fract(sin(dot(floor(brick),vec2(.147,1.317)))*1234.45);
        float tide=smoothstep(.03,.51,wall.y+.04*sin(7.3*wall.x));
        float depth=max(0.,wall.z);
        vec3 stone=vec3(.022,.028,.037)*(.62+.46*patina)*(1.-.45*gap)*(.27+.73*tide);
        float dx=abs(mod(wall.x+3.7,7.4)-3.7);
        float bulb=exp(-abs(depth-.138)*15.-max(0.,dx-.14)*19.);
        float cone=exp(-1.8*depth-dx*dx*6./(.2+1.8*depth));
        float line=exp(-abs(depth-.078)*31.);
        gl_FragColor=vec4(stone*mix(vec3(1.),vec3(8.7,6.53,4.45),day)+(1.-day)*vec3(1.,.43,.115)*(.51*cone+1.65*bulb+.149*line),1.);
      }`
  });
  put(new T.Mesh(g,m),0,0,0);
  const lamps=new T.BufferGeometry();
  lamps.setAttribute('position',new T.Float32BufferAttribute(markers,3));
  lamps.setAttribute('color',new T.Float32BufferAttribute(markerColors,3));
  put(new T.Points(lamps,new T.PointsMaterial({vertexColors:true,size:1.52,sizeAttenuation:false})),0,0,0);
}
