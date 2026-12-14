import {passage,vaultSeat} from './chaotian-plan.js';
import * as T from 'three';
import {sideEntrance} from './hill-lanes.js';
import {marketPaving} from './market-paving.js';
import {juxian} from './juxian.js';
import {flowerTerrace} from './flower-terrace.js';
import {beibin} from './beibin.js';
import {terraces} from './terraces.js';
import {routes,roadAt,joining} from './scenic-roads.js';
import {terrainHeight} from './geography.js';
import {streetTrees} from './plantings.js';
import {gridPosition} from './grid-position.js';
import {day,sun} from './sun.js';

// Only generate the exposed faces of hillside cuttings. The blocks, rough
// joints, spill marks, drain holes and climbing plants share a single shader.
export function cuttings({put,beam,mat,district,box,panel}){
 const trim=mat('#888679'),dark=mat('#504f49'),steel=mat('#7f8787',{metalness:.7});
 const shader=new T.ShaderMaterial({
   uniforms:{day,sun},side:T.DoubleSide,
   vertexShader:`attribute vec3 cut; varying vec3 mark;varying vec3 wp;
    void main(){mark=cut*vec3(.03125,.015625,.015625);wp=(modelMatrix*vec4(position,1.)).xyz;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform float day;uniform vec3 sun;varying vec3 mark;varying vec3 wp;
    float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1061,.1031,.0987));a+=dot(a,a.zyx+24.24);return fract((a.x+a.y)*a.z);}
    float noise(vec2 p){
      vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
    void main(){
      float u=mark.x,y=mark.y,top=mark.z;
      vec2 wall=top<-.31?wp.xz:vec2(u,wp.y),cell=wall*vec2(1.71,3.51);
      float d=length(fwidth(wall));
      float fine=1.-smoothstep(.02,.095,d);
      cell.x+=floor(cell.y)*.5;
      vec2 pos=abs(fract(cell)-.5);
      float joints=max(smoothstep(.474,.497,pos.x),smoothstep(.445,.498,pos.y));
      float block=hash(floor(cell));
      float dye=noise(wall*vec2(.4,.79));
      float sweat=noise(wall*vec2(8.21,.56))*.48+.52*noise(wall*vec2(1.41,.27));
      float grain=hash(floor(wall*86.));
      vec3 rock=mix(vec3(.108,.115,.111),vec3(.327,.294,.231),dye*.62+block*.38);
      rock*=1.+fine*((grain-.5)*.36-.43*joints)+(sweat-.5)*.43;
      float hole=length(fract(cell*vec2(.33333,.25))-.5);
      rock*=1.-.82*(1.-smoothstep(.028,.054,hole))*fine;
      float cap=1.-smoothstep(.087,.114,abs(top));
      rock=mix(rock,vec3(.327,.31,.275)*(.82+.23*grain),cap);
      float moss=smoothstep(.43,.88,sweat+noise(wall*vec2(12.,2.1))*.213);
      float ivy=smoothstep(.368,.56,moss*.78+.28*grain-.298*max(0.,top-.12));
      vec3 fern=mix(vec3(.036,.068,.028),vec3(.152,.235,.061),.66*sweat+.34*grain);
      vec3 stone=mix(rock,fern,ivy*.91)*(.58+.42*smoothstep(.044,.62,y));
      if(top<-.31)stone=mix(rock,vec3(.42,.387,.33),.28)*(.952+.139*grain-.273*joints*fine);
      vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
      stone*=.84+.22*max(0.,dot(sun,n));
      vec3 lamps=vec3(.069,.056,.043)*exp(-abs(y-2.69))*pow(max(0.,cos((u-5.5)*.5712)),5.);
      gl_FragColor=vec4(mix(stone*.117+lamps,stone,day),1.);}`
 });
 marketPaving({put,district},shader);
 juxian({put,beam,mat,district,box,panel},shader);
 beibin({put,beam,mat,district,box,panel},shader);
 flowerTerrace({put,beam,mat,district,box,panel},shader);
 terraces({put,beam,mat,district,box},shader);
 const bores=[passage(0),passage(1)],frame={},query={};
 let seed=1913;const random=()=>((seed=seed*16807%2147483647)/2147483647);
 for(const r of Object.values(routes)){
   if(!r.link||r.oneWay)continue;
   const xyz=[],data=[],index=[];
   const span=r.fall=new Int8Array(Math.ceil(r.length/3.35)+1);
   for(const side of [-1,1]){
     let prev;
     const flag=side<0?1:2;
     for(let i=0;i<span.length;i++){
       const s=Math.min(r.length,(i+.5)*3.35);
       const q=r.sample(s,side*(r.widthAt(s)*.5+1.137),frame);
       if(terrainHeight(q.x,q.z)<q.y-1.56)span[i]|=flag;
     }
     for(let d=.14;d<r.length;d+=1.46){
       const w=r.widthAt(d)*.5;
       // Every probe in a cross-section shares a single road frame.
       const q=r.sample(d,0,frame);
       const at=(o,y)=>{const t=side*(o+w);return [q.x+t*q.fz,q.y+y,q.z-t*q.fx]};
       // The base survey predates the road cuts. Follow the finished
       // triangulation so a green ledge cannot span a slip road below.
       const foot=at(.847,0),probe=at(4.19,0);
       const slope=p=>(district.soil.height(p[0],p[2])??0)-foot[1];
       const rise=slope(probe);
       if(r.id==='tenglong'&&d<96||rise<.31||slope(at(2.52,0))<.041){prev=null;continue;}
       const p=roadAt(foot[0],foot[2],foot[1],null,query);
       if(sideEntrance(r,d,side,1.07)||r.id==='longmen'&&side<0&&Math.abs(d-465)<4.88||r.id==='xinhua'&&side>0&&Math.abs(d-250)<4.1||joining(r,d,5.8)||p&&p.r!==r&&p.distance<p.r.widthAt(p.at)*.5+.7||
          district.blocked(foot[0],foot[1]+.236,foot[2],.097)){
         prev=null;continue;
       }
       let toe=Math.min(-.19,slope(foot)-.089);
       if(r.id==='minzu'&&d>=235&&d<262)
          toe=Math.max(toe,vaultSeat(bores,foot[0],foot[2])-foot[1]);
       const high=Math.min(5.67,rise*.94+.27),cap=at(.979,high),bottom=at(.849,toe);
       const k=xyz.length/3;
       xyz.push(...bottom,...cap,...at(4.19,rise-.146));
       for(const h of [toe,high,high+.01])data.push(Math.round(d*32),Math.round(h*64),Math.round((high-h)*64));
       if(prev&&Math.abs(prev.high-high)<3.97){
          index.push(k-3,k-2,k,k,k-2,k+1,k-2,k-1,k+1,k+1,k-1,k+2);
          beam(prev.cap,cap,.084,trim);
          if(k%6===0&&high>.72){
            beam(at(.811,.122),at(.935,high+.058),.115,dark);
            beam(at(.745,.20),at(.898,high-.067),.056,steel);
          }
          const [x,y,z]=at(1.15,high);
          const size=.31+random()*.635;
          if(random()>.13)streetTrees.push({x,y:y+size*.29,z,rx:size*1.5,ry:size*.78,rz:size*1.4});
          if(high>1.37&&random()>.53){
             const [x,y,z]=at(2.61,high+.24);
             streetTrees.push({x,y:y+.63,z,rx:1.92,ry:1.22,rz:2.03});
          }
          const poly=[prev.bottom,bottom,cap,prev.cap].map(v=>[v[0],v[2]]);
          district.polygon([poly],Math.min(prev.bottom[1],bottom[1]),Math.max(prev.cap[1],cap[1]));
       }
       prev={cap,bottom,high};
     }
   }
   if(!index.length)continue;
   const g=new T.BufferGeometry();
   const {center,scale}=gridPosition(g,xyz,48);g.setIndex(index);
   g.setAttribute('cut',new T.Int16BufferAttribute(data,3));
   const mesh=put(new T.Mesh(g,shader),...center);mesh.scale.setScalar(scale);
   mesh.userData.noMerge=true;mesh.userData.noReflection=true;
 }
 return shader;
}
