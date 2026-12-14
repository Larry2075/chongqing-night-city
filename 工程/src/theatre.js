import * as THREE from 'three';
import {glazing} from './glazing.js';
import {sunlight} from './sun.js';
import {hallShape} from './theatre-plan.js';
import {windTime} from './plantings.js';

// Tilted frosted glass has three scales. Steel ribs sit behind the
// printed dots, while the sky moves on the outer face of the glass.
function fanGlass(){
  return new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{...sunlight,windTime},
    vertexShader:`
    varying vec2 pane;
    varying vec3 relative,pos;
    flat varying vec3 outward;
    void main(){
      pos=position;
      pane=uv*vec2(24.,6.);
      relative=cameraPosition-position;
      outward=normal;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`
    ${glazing}
    uniform float windTime;
    varying vec2 pane;
    varying vec3 relative,pos;
    flat varying vec3 outward;
    float line(float x,float w,float aa){
      return 1.-smoothstep(w-aa,w+aa,abs(x));
    }
    void main(){
      vec3 v=normalize(relative),n=outward*sign(dot(outward,v));
      vec2 cell=floor(pane),f=fract(pane),edge=min(f,1.-f);
      vec2 aa=max(vec2(.0007),fwidth(pane)*.61);
      float px=max(aa.x,aa.y),read=1.-smoothstep(.18,.89,px);
      float detail=1.-smoothstep(.073,.18,px);
      float seed=towerHash(dot(cell,vec2(11.81,57.72)));
      float band=towerHash(cell.x+.682);
      float height=clamp((pos.y-20.56)/17.6,0.,1.);
      vec3 reflection=glazing(v,n,184.,seed,.37+.42*height,px);
      float mullion=max(line(edge.x,.013,aa.x),line(edge.y,.009,aa.y));
      float gasket=max(line(edge.x,.027,aa.x),line(edge.y,.016,aa.y));
      float pin=line(length((edge-vec2(.061,.041))*vec2(.74,1.)),.013,px);
      // Narrow vertical carriers and diagonal ties sit behind the
      // outer glass. Their parallax changes as the walker turns.
      vec2 behind=pane+vec2(.284*dot(v,vec3(n.z,0.,-n.x)),.236*v.y);
      float rib=1.-smoothstep(.011,.021+px*.31,abs(fract(behind.x/4.)-.5));
      float strut=1.-smoothstep(.007,.016+px*.46,abs(abs(fract(behind.y*.169)-.5)-abs(fract(behind.x*.247)-.5)));
      float depth=.023*cos(pos.y*3.36+pos.x*.071)+.061*sin(pos.y*.87+pos.z*.14);
      float ceram=step(.46,fract(pane.y*24.))*(1.-smoothstep(.011,.029,aa.y));
      float inner=.654+.205*height+depth+(.049*band+.14*seed-.28*rib-.153*strut+.061*ceram)*read;
      float grazing=pow(clamp(1.-dot(n,v),0.,1.),2.);
      vec3 tint=mix(vec3(.109,.306,.302),vec3(.471,.733,.612),.537+.429*n.y+.227*sin(dot(n,vec3(7.,5.,3.))));
      vec3 glass=tint*inner+reflection*(.337+.573*grazing);
      vec3 edgeColor=vec3(.041,.091,.101);
      if(day<.5){
        // A continuous light installation between glass layers. Coarse
        // pixels converge to the integrated colour beyond reading range.
        float t=windTime*.2945243;
        float u=(pos.x-78.)*.081+pos.z*.029;
        float h=pos.y-20.564;
        float a=2.61+.053*(pos.x-43.)+1.31*sin(u-t)+.76*sin(2.34*u+.5*t);
        float b=2.21+1.57*sin(u*1.34+.93*t+1.277);
        float s=2.81+.94*cos(.54*u+.5*t);
        float wave=smoothstep(-1.,1.,sin(u-.5*t+.227*h));
        vec3 blue=mix(vec3(.012,.042,.227),vec3(.059,.085,.385),wave);
        vec3 ink=mix(blue,vec3(.227,.093,.366),smoothstep(1.3,9.,h));
        vec3 glow=mix(vec3(.033,.32,.589),vec3(.014,.592,.611),wave);
        float crest=h-a;
        vec3 c=mix(ink,glow,exp(-.417*abs(crest)));
        float reflectionBand=exp(-abs(h-b)*.712);
        c+=reflectionBand*vec3(.005,.154,.163);
        float width=max(.029,length(fwidth(pos))*.476);
        for(int i=0;i<5;i++){
          float k=float(i),span=crest-(k-1.5)*(.193+.103*sin(u*1.912+t));
          float w=.098+.05*cos(k*1.72);
          c+=vec3(.092,.342,.409)*line(span,w,width)*w/max(w,width*.51);
        }
        float arc=h-a-s*(1.274+.494*sin(u*1.69+.25*t));
        c+=vec3(.313,.128,.067)*exp(-abs(arc)*.692);
        c+=vec3(.977,.632,.218)*line(arc,.078,width)*min(1.,.17/width);
        c+=vec3(.462,.237,.129)*line(arc-.32,.054,width)*min(1.,.128/width);
        float trace=abs(fract((u-.04*t)*8.34)-.5);
        c+=vec3(.063,.316,.384)*exp(-abs(crest+2.73)*1.68)*line(trace,.049,px);
        vec2 led=behind*vec2(4.,6.);
        float pixel=length(fract(led)-.5);
        float lit=1.-smoothstep(.059,.262,pixel);
        float grille=1.-smoothstep(.043,.311,px*4.);
        glass=c*(inner+.048)*(.718+grille*(2.26*lit-.161));
        glass+=reflection*.24+vec3(.047,.087,.124)*grazing;
        edgeColor*=.31;
      }
      glass*=1.-.218*gasket*read;
      glass=mix(glass,edgeColor,mullion*read*.914);
      glass+=detail*(pin*.26+.103*max(line(f.x-.026,.006,aa.x),line(f.y-.016,.004,aa.y)));
      gl_FragColor=vec4(glass,1.);
    }`});
}

// One continuous folded envelope. The two auditoria share a lower
// gallery; no intersecting mass models or hidden walls between halls.
export function buildTheatre({put,box,beam,mat,tex,district,base}){
  const glass=fanGlass();
  const lobbyMap=tex(256,64,(ctx,w,h)=>{
    const gradient=ctx.createLinearGradient(0,0,0,h);
    for(const [stop,color] of [[0,'#413b35'],[.14,'#ffdfae'],[.22,'#dbb886'],[.6,'#7c7973'],[1,'#233641']])gradient.addColorStop(stop,color);
    ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
    for(let k=0;k<16;k++){
      const x=k*16;
      ctx.fillStyle=k%5===0?'rgba(28,47,58,.69)':'rgba(255,204,128,.14)';
      ctx.fillRect(x,0,16,h);
      ctx.fillStyle='#213444';ctx.fillRect(x,0,1.5,h);ctx.fillRect(x,23,16,1);
      ctx.fillStyle='#ffebc5';ctx.fillRect(x+2,9,12,1.8);
    }
  });
  const lobby=mat('#d8d6c8',{map:lobbyMap,emissive:'#ffdeb1',emissiveMap:lobbyMap,emissiveIntensity:.81,roughness:.2});
  const reveal=mat('#1d3342',{emissive:'#1b3844',emissiveIntensity:.35,metalness:.52,roughness:.19});
  const trim=mat('#bdd7d4',{metalness:.57,roughness:.28,emissive:'#90bdbd',emissiveIntensity:.23});
  const eave=mat('#d0f2e8',{emissive:'#abeee3',emissiveIntensity:.92,metalness:.45});
  const warm=mat('#ffe2b8',{emissive:'#ffc888',emissiveIntensity:1.13});
  const ceiling=mat('#796955',{emissive:'#bc8a5b',emissiveIntensity:.3});
  const floor=mat('#a79888',{roughness:.36});
  const batches=new Map();
  function tri(m,a,b,c,u,v,w){
    if(!batches.has(m))batches.set(m,{position:[],uv:[]});
    const g=batches.get(m);g.position.push(...a,...b,...c);g.uv.push(...u,...v,...w);
  }
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
  function strip(bottom,top,material,isLobby=false){
    bottom.forEach((p,k)=>{
      const j=(k+1)%bottom.length,q=bottom[j],r=top[j],s=top[k];
      const l=Math.max(1,Math.round((dist(p,q)+dist(s,r))*.5/(isLobby?.72:.88)))/16;
      const a=isLobby?1:(s[1]-p[1])/5.4,b=isLobby?1:(r[1]-q[1])/5.4;
      const m=Array.isArray(material)?material[k%material.length]:material;
      tri(m,p,s,r,[0,0],[0,a],[l,b]);
      tri(m,p,r,q,[0,0],[l,b],[l,0]);
    });
  }
  const mix=(a,b,t)=>a.map((p,i)=>p+(b[i]-p)*t);
  const {perimeter,south,north,ridge}=hallShape();
  const ring=key=>perimeter.map(o=>o[key]);
  const bottom=ring('floor');
  district.polygon([bottom.map(([a,,b])=>[a,b])],base-.052,base+22.4);
  strip(bottom,ring('head'),lobby,true);
  strip(ring('head'),ring('eave'),ceiling);
  strip(ring('eave'),ring('sill'),glass);
  strip(ring('sill'),ring('low'),reveal);
  strip(ring('low'),ring('high'),reveal);
  strip(ring('high'),ring('lip'),reveal);
  strip(ring('lip'),ring('crown'),glass);
  function panel(a,b,c){
    const uv=p=>[p[0]/14,p[2]/5.4];
    tri(glass,a,b,c,uv(a),uv(b),uv(c));
  }
  for(let i=0;i<ridge.length;i++){
    const a=south[i].crown,b=north[i].crown;
    if(i===0||i===ridge.length-1){
      panel(a,b,ridge[i]);beam(a,ridge[i],.079,trim);beam(b,ridge[i],.079,trim);
    }
    if(i===0)continue;
    const c=south[i-1].crown,d=north[i-1].crown;
    panel(c,ridge[i-1],a);panel(a,ridge[i-1],ridge[i]);
    panel(d,b,ridge[i]);panel(d,ridge[i],ridge[i-1]);
    beam(ridge[i-1],ridge[i],.101,eave);
    beam(a,ridge[i],.067,trim);beam(b,ridge[i],.067,trim);
  }
  for(let i=0;i<perimeter.length;i++){
    const a=perimeter[i],b=perimeter[(i+1)%perimeter.length];
    beam(a.crown,b.crown,.093,eave);
    beam(a.lip,a.crown,.088,trim);
    beam(a.eave,b.eave,.093,warm);
    beam(a.sill,b.sill,.089,trim);
    beam(a.lip,b.lip,.065,trim);
    const braces=Math.max(1,Math.round(dist(a.lip,b.lip)/2.873));
    for(let k=1;k<braces;k++){
      const t=k/braces;
      beam(mix(a.lip,b.lip,t),mix(a.crown,b.crown,t),.031,trim);
      beam(mix(a.sill,b.sill,t),mix(a.eave,b.eave,t),.031,trim);
    }
    const bays=Math.max(1,Math.round(dist(a.head,b.head)/3.29));
    for(let k=0;k<bays;k++){
      const t=(k+.5)/bays;
      const inner=mix(a.head,b.head,t);
      const upper=mix(a.eave,b.eave,t);
      const top=mix(inner,upper,.49);
      beam(mix(a.low,b.low,t),mix(a.high,b.high,t),.045,trim);
      beam(inner,upper,.059,ceiling);
      if(top[0]>78.78&&top[0]<95.16&&top[2]<293)continue;
      beam([top[0],base-.013,top[2]],top,.154,trim);
      district.block(top[0],top[2],.161,.161,base-.024,base+2.92);
    }
  }
  // Entrance canopy aligned with the sign and the recessed main foyer.
  box(15.6,.22,2.92,trim,87,base+2.89,288.42,.025);
  box(15.36,.082,.10,warm,86.96,base+2.774,286.98,.025);
  for(const i of [-6.8,-4.8,4.8,6.8])box(.19,2.9,.21,trim,87+i,base+1.45,287.24-i*.025,.025);
  // The numbered fascia is fixed to the canopy. Individual panes, upper
  // vents and paired pulls keep the front doors legible on the last stair.
  const mullion=mat('#556465',{metalness:.76,roughness:.24});
  const bronze=mat('#aa8359',{metalness:.72,roughness:.28});
  const smoked=mat('#34535b',{emissive:'#926645',emissiveIntensity:.51,metalness:.5,roughness:.34});
  box(5.64,.826,.179,reveal,87,base+2.31,287.0);
  for(const x of [84.41,89.59])box(.059,.108,.08,mullion,x,base+2.756,287);
  for(let j=-7;j<=7;j++){
    box(.064,.081,2.34,ceiling,87+j,base+2.741,288.46-j*.025,.025);
    if(j%2===0)box(.55,.042,.075,warm,87+j,base+2.701,288.5-j*.025,.025);
  }
  for(let j=0;j<3;j++){
    const x=87+(j-1)*2.17,z=288.48;
    box(2.136,1.67,.103,reveal,x,base+.825,z+.091);
    box(2.14,.106,.658,bronze,x,base+1.608,z-.174);
    box(2.139,.056,.051,warm,x,base+1.553,z-.47);
    box(2.13,.391,.054,smoked,x,base+1.292,z+.011);
    box(2.13,.042,.089,mullion,x,base+1.068,z);
    district.block(x,z+.066,2.151,.22,base,base+1.68);
    for(let k=0;k<4;k++){
      const u=x+(k-1.5)*.524;
      box(.489,1.021,.056,smoked,u,base+.524,z+.014);
      box(.026,1.05,.076,mullion,u-.255,base+.526,z);
      box(.487,.049,.068,bronze,u,base+.081,z);
      box(.487,.017,.081,trim,u,base+.518,z);
      box(.022,.347,.057,bronze,u+(k%2===0?.18:-.18),base+.47,z-.048);
      box(.49,.093,.07,reveal,u,base+.927,z-.014);
    }
    for(let k=0;k<6;k++)box(.026,.395,.064,mullion,x+(k-2.5)*.345,base+1.292,z-.018);
  }
  for(const x of [80.2,82.2,91.8,93.8])district.block(x,287.24-(x-87)*.025,.21,.23,base,base+2.9);
  for(const [m,{position,uv}] of batches){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.computeVertexNormals();
    put(new THREE.Mesh(g,m),0,0,0);
  }
}
