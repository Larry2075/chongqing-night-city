import {sunlight,day,gold} from './sun.js';
import * as T from 'three';

// Long axis +X points to the bow. Y=0 cuts the hull below the boot stripe.
// All five boats share a mesh, including the rails, awning and running lights.
export const fleet = [[376,319,-.34,1],[243,378,-.48,.80],[439,94,.05,1.1],[52,127,1.50,.65],[-18,50,-.09,.63]];

export const vesselTrack=fleet.map(([x,z,yaw,size])=>new T.Vector4(x,z,Math.cos(yaw)/size,Math.sin(yaw)/size));
function cruiserHull(){
  const xyz=[],rgb=[],uv=[],surface=[],idx=[];
  const navy=0x1b3040, enamel=0x9cacae, cream=0xccbea1, teak=0x76513c;
  const dark=0x273947, canvas=0x795039, gold=0xf4a140;
  const color=new T.Color();
  function vertex(p,u,v,kind){
    xyz.push(...p); uv.push(u,v);surface.push(kind);
    rgb.push(Math.round(color.r*255),Math.round(color.g*255),Math.round(color.b*255));
  }
  function quad(a,b,c,d,tint,kind=0,repeat=1) {
    color.set(tint);
    const i=xyz.length/3;
    vertex(a,0,0,kind);vertex(b,repeat,0,kind);vertex(c,repeat,1,kind);vertex(d,0,1,kind);
    idx.push(i,i+1,i+2,i,i+2,i+3);
  }
  // Slightly raked windows taper toward the pilothouse.
  function ring(stern,bow,r,y,nose=1.2,lift=0) {
    const side=[[stern,.73],[stern+.36,1],[bow-nose,1],[bow-nose*.36,.73],[bow,.33]];
    const points=side.map(([x,z])=>[x,y+lift*Math.max(0,(x-bow+nose)/nose)**2,z*r]);
    return points.concat(points.slice().reverse().map(([x,y,z])=>[x,y,-z]));
  }
  function skin(a,b,tint,kind=0) {
    for(let k=0;k<a.length;k++){
      const i=(k+1)%a.length;
      const width=Math.hypot(a[i][0]-a[k][0],a[i][2]-a[k][2]);
      quad(a[k],a[i],b[i],b[k],tint,kind,Math.max(1,Math.round(width/(kind===3 ? .27 : 1.04))));
    }
  }
  function top(r,tint) {
    for(let i=0;i<4;i++)quad(r[i],r[i+1],r[8-i],r[9-i],tint);
  }
  function offset(r,y) {return r.map(([x,h,z])=>[x,h+y,z]);}
  function ribbon(r,h,tint,kind=0){skin(r,offset(r,h),tint,kind);}
  function spar(a,b,w,tint,kind=0) {
    // Two crossed faces keep slim pipes three-dimensional from above and abeam.
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
    const tangent=new T.Vector3(dx,dy,dz).normalize();
    const right=new T.Vector3(Math.abs(tangent.y)>.9?1:0,Math.abs(tangent.y)>.9?0:1,0);
    const t0=right.cross(tangent).normalize().multiplyScalar(w*.5);
    const t1=tangent.clone().cross(t0);
    for(const v of [t0,t1]){
      const shift=(p,f)=>[p[0]+f*v.x,p[1]+f*v.y,p[2]+f*v.z];
      quad(shift(a,-1),shift(b,-1),shift(b,1),shift(a,1),tint,kind);
    }
  }
  function bulb(x,y,z,r,tint) {
    const a=[x-r,y,z],b=[x,y,z+r],c=[x+r,y,z],d=[x,y,z-r];
    for(const e of [[x,y+r,z],[x,y-r,z]]) {
      quad(e,a,b,c,tint,5);quad(e,c,d,a,tint,5);
    }
  }
  const keel=ring(-8.42,7.83,1.41,-.54,3.4),water=ring(-8.93,8.87,1.88,.23,3.60,.09);
  const bow=ring(-9.12,9.93,2.13,.91,3.74,.52);
  skin(keel,water,0x432526);
  skin(water,bow,navy,4);
  ribbon(bow,.135,cream);ribbon(offset(bow,.135),.047,gold,1);
  top(offset(bow,.182),teak);
  function rail(path) {
    ribbon(path,.34,0xac997f,3);
    ribbon(offset(path,.34),.045,gold,1);
  }
  rail(offset(bow,.182));
  function cabin(x0,x1,r,y,h,glass,bridge=false){
    const lower=ring(x0,x1,r,y),sill=offset(lower,.19);
    const eave=ring(x0+.05,x1+(bridge ? .22 : -.35),r-.095,y+h-.14);
    skin(lower,sill,bridge?cream:teak);
    skin(sill,eave,glass,2);
    ribbon(eave,.14,enamel);
    top(offset(eave,.14),dark);
  }
  function promenade(a,b,r,y){
    const r0=ring(a,b,r,y,1.6);
    ribbon(r0,.111,enamel);
    ribbon(offset(r0,.111),.052,gold,1);
    top(offset(r0,.163),teak);
    rail(offset(r0,.163));
  }
  cabin(-7.96,6.57,1.73,1.09,1.03,0xffbe73);
  promenade(-8.51,7.09,2.02,2.12);
  cabin(-6.36,5.72,1.56,2.28,1.02,0xffd58d);
  promenade(-7.52,6.18,1.87,3.30);
  cabin(2.74,5.19,1.35,3.46,.88,0x8dc4db,true);
  promenade(2.39,5.77,1.54,4.34);
  // One open observation level beneath a ribbed, cambered fabric canopy.
  for(const s of [-1,1]){
    for(let k=0;k<10;k++){
      const x=-7.71+k*1.51;
      spar([x,1.1,1.88*s],[x,2.12,1.88*s],.067,enamel);
      if(k>0&&k<9)spar([x,2.28,1.76*s],[x+.12,3.3,1.72*s],.070,enamel);
    }
    for(let k=0;k<=4;k++){
      const x=-6.40+k*1.87;
      spar([x,3.46,1.35*s],[x,4.47,1.43*s],.071,teak);
      bulb(x,4.26,1.45*s,.082,0xffb152);
    }
    for(const [x,a,y,b] of [[-6.91,4.57,-6.23,4.44],[-6.23,4.44,.91,4.44],[.91,4.44,1.61,4.57]]){
      quad([x,a,1.6*s],[y,b,1.6*s],[y,b+.22,0],[x,a+.22,0],canvas);
      spar([x,a,1.60*s],[y,b,1.60*s],.044,gold,1);
      spar([x,a,1.60*s],[x,a+.22,0],.05,dark);
    }
    // Saloon furnishings visible on the open upper deck.
    for(const x of [-5.49,-3.57,-1.61,.33]){
      spar([x,3.59,.68*s],[x+.82,3.59,.68*s],.21,teak);
      spar([x,3.72,.83*s],[x+.82,3.72,.83*s],.14,cream);
    }
    bulb(4.76,4.57,1.41*s,.099,s<0?0xfa4630:0x49e8ab);
    spar([2.47,4.54,.77*s],[3.06,5.16,0],.048,teak);
  }
  spar([3.06,4.54,0],[3.06,5.51,0],.078,enamel);
  spar([3.06,5.21,-.52],[3.06,5.21,.52],.048,enamel);
  bulb(3.06,5.56,0,.107,0xffdf96);
  bulb(-8.65,1.58,0,.086,0xffe9c5);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('paint',new T.Uint8BufferAttribute(rgb,3,true));
  g.setAttribute('surface',new T.Uint8BufferAttribute(surface,1));
  g.setIndex(idx);
  return g;
}

function cruiserMaterial(){
  return new T.ShaderMaterial({
    side:T.DoubleSide,
    vertexShader:`
      attribute vec3 paint;
      attribute float surface;
      varying vec3 pos;
      varying vec2 q;
      flat varying vec3 base;
      flat varying float part,boat,deck;
      void main(){
        q=uv;base=paint;part=surface;boat=float(gl_InstanceID);deck=floor(position.y-.25);
        vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
        pos=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 pos;
      varying vec2 q;
      flat varying vec3 base;
      flat varying float part,boat,deck;
      float band(float x,float w,float fw){
        return clamp((min(x+fw*.5,w)-max(x-fw*.5,-w))/max(.0001,fw),0.,1.);
      }
      void main(){
        vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
        vec2 f=fract(q),fw=max(fwidth(q),.001);
        float light=.27+.12*dot(n,vec3(-.38,.72,.58));
        vec3 c=base*light*vec3(.86,.93,1.10);
        if(part==1.) c=base*mix(.88,1.04,fract(boat*.57));
        if(part==2.){
          float key=floor(q.x)+boat*21.+deck*17.;
          float s=fract(sin(dot(vec2(key,boat),vec2(17.71,5.2)))*3411.86);
          float aperture=band(f.x-.5,.439,fw.x)*band(q.y-.5,.424,fw.y);
          float mullion=band(f.x-.51,.018,fw.x);
          float curtain=band(f.x-.16,.119,fw.x)*step(.34,s);
          float table=band(q.y-.15,.10+.16*s,fw.y)*band(f.x-.61,.24,fw.x);
          float roomLight=(.17+.51*s)*(.59+.41*q.y)+.29*band(q.y-.81,.047,fw.y);
          roomLight*=.22+.78*step(.19,s);
          roomLight*=1.-.79*max(table,max(mullion,curtain*.71));
          c=mix(vec3(.020,.019,.018),base*roomLight+vec3(.007,.019,.027),aperture);
        }
        if(part==3.){
          float bar=max(band(f.x-.5,.048,fw.x),band(q.y-.49,.048,fw.y));
          if(bar<.15)discard;
          c*=.42+.58*bar;
        }
        if(part==4.){
          float port=band(f.x-.5,.11,fw.x)*band(q.y-.58,.123,fw.y);
          c+=vec3(.26,.131,.06)*port;
        }
        if(part==5.)c=base*1.16;
        gl_FragColor=vec4(c,1.);
      }`
  });
}

export function buildCruisers(put,TICK){
  const boats=put(new T.InstancedMesh(cruiserHull(),cruiserMaterial(),fleet.length),0,0,0);
  boats.name='两江游船';
  const wake=boats.userData.waterline=vesselTrack;
  boats.userData.noMerge=true;
  boats.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const transform=new T.Object3D();
  function rock(ms){
    const t=ms*Math.PI/6000;
    for(let i=0;i<fleet.length;i++){
      const [x,z,yaw,size]=fleet[i],phase=i*2.14;
      const drift=.37*Math.sin(t+phase);
      transform.position.set(x+drift*Math.cos(yaw),.056*Math.sin(3*t+phase),z-drift*Math.sin(yaw));
      if(i===4){
        transform.position.x+=2.45*Math.sin(t);
        transform.position.z+=.36*Math.cos(t);
      }
      transform.rotation.set(.012*Math.sin(2*t+phase),yaw+.004*Math.sin(t+phase),.006*Math.sin(3*t+phase+.51),'YXZ');
      const turn=transform.rotation.y;
      wake[i].set(transform.position.x,transform.position.z,Math.cos(turn)/size,Math.sin(turn)/size);
      transform.scale.setScalar(size);
      transform.updateMatrix();boats.setMatrixAt(i,transform.matrix);
    }
    boats.instanceMatrix.needsUpdate=true;
  }
  rock(0);boats.computeBoundingSphere();boats.boundingSphere.radius+=1;
  TICK.push(rock);
}
