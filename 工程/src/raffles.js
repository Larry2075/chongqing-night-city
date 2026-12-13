import {packedNormals} from './surface-normals.js';
import {tiledSurface} from './grid-position.js';
import {sunlight,day,gold} from './sun.js';
import {glazing,urbanGlass} from './glazing.js';
import * as THREE from 'three';
import {levels, UNIT} from '../data/site-survey.js';

// A storey and its bays stay in building coordinates. Reflected ribbons
// follow the camera while partitions, ceiling lights and mullions stay put.
function curtainWall(){
  return new THREE.ShaderMaterial({
    side:THREE.DoubleSide,
    uniforms:{...sunlight},vertexShader:`
      varying vec2 grid;
      varying vec3 sight;
      flat varying vec3 face;
      void main(){
        grid=uv*vec2(32.,64.);
        sight=cameraPosition-position;
        face=normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      ${glazing}
      varying vec2 grid;
      varying vec3 sight;
      flat varying vec3 face;
      float rand(vec2 k){
        vec3 p=fract(k.xyx*vec3(.1031,.1030,.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float trim(float x,float w,float aa){
        return clamp((min(x+aa,w)-max(x-aa,-w))/max(.0001,aa*2.),.0,1.);
      }
      void main(){
        vec3 view=normalize(sight),n=normalize(face);
        vec3 ray=reflect(-view,n);
        vec2 cell=floor(grid),f=fract(grid),aa=max(vec2(.0001),.5*fwidth(grid));
        float near=1.-smoothstep(.18,.72,max(aa.x,aa.y));
        float suite=rand(vec2(floor(cell.x*.333),cell.y));
        float pane=rand(cell+13.4);
        float floorLit=rand(vec2(cell.y,66.6));
        float den=.19+.18*floorLit;
        float lit=step(1.-den,suite)*step(.12,pane);
        float mezzanine=step(14.9,mod(cell.y,16.));
        float facing=abs(dot(view,n));
        float fres=pow(1.-clamp(facing,0.,1.),3.);
        float stripe=rand(vec2(cell.x,.53));
        float x=dot(ray.xz,vec2(.79,.58));
        float reflected=rand(vec2(floor(49.*x),12.9));
        float rim=smoothstep(.81,.98,reflected)*smoothstep(-.64,-.28,ray.y)*(1.-smoothstep(-.12,.36,ray.y));
        vec3 sky=mix(vec3(.009,.025,.049),vec3(.033,.087,.125),.5+.47*ray.y);
        sky*=.49+.34*stripe+.22*sin(19.*x)+.71*fres;
        sky+=rim*mix(vec3(.14,.056,.014),vec3(.018,.094,.18),stripe);
        float roomX=f.x-.22*dot(view.xz,vec2(n.z,-n.x))/max(.38,facing);
        float divider=smoothstep(.39,.52,abs(roomX-.5));
        float blind=smoothstep(.2+pane*.58,.26+pane*.58,f.y)*step(.66,pane);
        float desk=(1.-smoothstep(.21,.30,f.y))*step(.22,roomX);
        vec3 lamp=mix(vec3(1.,.56,.21),vec3(.49,.82,1.),step(.56,floorLit));
        float intensity=.54+.31*f.y-.27*desk-.32*divider-.57*blind;
        intensity+=.78*trim(f.y-.75,.044,aa.y);
        lamp*=lit*(.23+.84*pane)*mix(.65,intensity,near);
        lamp=mix(lamp,vec3(.69,.65,.53)*den*.39,1.-near);
        vec3 c=sky+lamp*(1.-.55*fres);
        float pilaster=trim(f.x-.50,.015,aa.x);
        float horizontal=trim(f.y-.466,.36,aa.y);
        float paneX=trim(f.x-.50,.461,aa.x);
        c=mix(sky*.63,c,mix(.68,paneX*horizontal,near)*(1.-pilaster*.91*near));
        c+=vec3(.048,.081,.125)*trim(f.x-.05,.017,aa.x)*near;
        c+=vec3(.021,.037,.066)*trim(f.y-.912,.031,aa.y);
        float vent=trim(fract(grid.y*5.)-.5,.13,aa.y*5.);
        c=mix(c,sky*.41+vec3(.028,.062,.089)*vent,mezzanine*.91);
        c+=vec3(.035,.088,.146)*mezzanine*trim(f.y-.31,.074,aa.y);
        if(day>.5){
          vec3 reflected=glazing(view,n,74.1,pane,.44,max(aa.x,aa.y)*2.)*vec3(.595,.829,.893);
          reflected+=vec3(.012,.029,.039)+blind*.063*near;
          reflected*=.86+.21*stripe;
          float full=mix(.776,paneX*horizontal,near)*(1.-.72*pilaster*near);
          c=mix(vec3(.143,.201,.232),reflected,full);
          c+=vec3(.31,.39,.42)*trim(f.x-.04,.022,aa.x)*near;
          c*=1.-.39*mezzanine;
        }
        gl_FragColor=vec4(max(c,vec3(.001)),1.);
      }`
  });
}

function skin(put,material,points,uv){
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  if(material.map)packedNormals(g);else g.computeVertexNormals();
  const face=put(new THREE.Mesh(g,material),0,0,0);
  if(material.map)tiledSurface(face,512);
}

export function buildRaffles({mat,box,put,beam,district,tex}){
  const towers=[
    [231.83,109.56,78.75,13.5,18],[263.67,134.15,78.75,13.4,18.5],
    [288.80,127.76,78.75,14.5,18],[310.58,119.48,78.75,16.0,18],
    [333.16,107.27,78.75,17,18],[338.57,67.63,78.75,17,19],
    [295.26,150.36,113.75,16,15.2],[322.04,139.85,113.75,16,15.2]
  ];
  const glass=curtainWall();
  const alloy=mat('#8795a4',{metalness:.64,roughness:.3,emissive:'#49647e',emissiveIntensity:.28});
  const ivory=mat('#f8f1df',{emissive:'#ffe1ae',emissiveIntensity:1.28});
  const blue=mat('#8dbdda',{emissive:'#85bed9',emissiveIntensity:.78});
  const roof=mat('#283344',{metalness:.33,roughness:.33});
  const beacon=mat('#cd4a37',{emissive:'#ff3723',emissiveIntensity:1.9});
  const base=levels.rafflesPodium, yaw=.25,c=Math.cos(yaw),s=Math.sin(yaw);
  // Small chamfers catch the highlights independently of the broad glass faces.
  const corners=[[-.82,-1],[.82,-1],[1,-.84],[1,.84],[.82,1],[-.82,1],[-1,.84],[-1,-.84]];
  towers.forEach(([x,z,h,w,d],id)=>{
    const point=(i,t,offset=0)=>{
      const [a,b]=corners[i%8];
      const u=a*(w*(1-.21*t*t)*.5+offset),v=b*(d*(1-.085*t)*.5+offset);
      return [x+c*u+s*v+1.9*t*t,base+h*t,z-s*u+c*v+3.1*t*t];
    };
    const points=[],uv=[],floors=Math.round(h/1.32), segments=8;
    for(let k=0;k<8;k++){
      const u=(id*11+k*7)/32,du=(k%2?2:Math.round((k%4?d:w)*1.14))/32;
      for(let i=0;i<segments;i++){
        const a=i/segments,b=(i+1)/segments;
        const p=point(k,a),q=point(k,b),r=point(k+1,b),t=point(k+1,a);
        const v=(id*9+floors*a)/64,v2=(id*9+floors*b)/64;
        points.push(...p,...q,...r,...p,...r,...t);
        uv.push(u,v,u,v2,u+du,v2,u,v,u+du,v2,u+du,v);
        beam(point(k,a,.065),point(k,b,.065),k%2?.105:.16,k%2?blue:ivory);
        if(!(k%2)){
          for(let j=1;j<5;j++){
            const fin=t=>point(k,t,.08).map((p,m)=>THREE.MathUtils.lerp(p,point(k+1,t,.08)[m],j/5));
            beam(fin(a),fin(b),.086,alloy);
          }
        }
      }
      for(const t of [.25,.5,.75,.981,1])beam(point(k,t,.08),point(k+1,t,.08),t===1?.22:.11,t===1?ivory:t===.981?blue:alloy);
      if(k%2 && (id===0||id>4))box(.22,.23,.22,beacon,...point(k,1,.02));
    }
    skin(put,glass,points,uv);
    const top=base+h;
    box(w*.772,.36,d*.80,roof,x+1.9,top-.18,z+3.1,yaw);
    box(w*.66,.35,d*.90,roof,x+1.9,top-.19,z+3.1,yaw);
    box(w*.48,.85,d*.43,alloy,x+1.9,top+.42,z+3.1,yaw);
    for(let i=-3;i<=3;i++)box(w*.46,.08,.55,roof,x+1.9+s*i,top+.88,z+3.1+c*i,yaw);
    district.block(x+2.9,z+2,w+3,d+2.4,base,top);
  });

  // A continuous elliptic barrel with rounded ends. All ribs, internal decks
  // and glazing use one local frame so the seams meet throughout the barrel.
  const angle=Math.atan(.388),ax=Math.cos(angle),az=-Math.sin(angle);
  const ry=26.5*UNIT/2,rz=32.5*UNIT/2,cy=levels.rafflesGrade+250*UNIT+ry;
  const length=300*UNIT, cap=4.4, half=length/2-cap;
  const world=(x,y,z)=>[299+ax*x-az*z,cy+y,122+az*x+ax*z];
  const ring=(x,a,r=1)=>world(x,ry*Math.sin(a)*r,rz*Math.cos(a)*r);
  const n=24,bays=32,step=2*half/bays,arc=2*Math.PI/n;
  const panes=tex(128,64,(ctx,w,h)=>{
    const gradient=ctx.createLinearGradient(0,0,0,h);
    gradient.addColorStop(0,'#253c54');gradient.addColorStop(.38,'#79bfcb');
    gradient.addColorStop(.65,'#386e83');gradient.addColorStop(1,'#192936');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
    ctx.fillStyle='rgba(200,236,236,.6)';
    for(let i=0;i<128;i+=16)ctx.fillRect(i,0,1,h);
    for(let j=0;j<64;j+=8)ctx.fillRect(0,j,w,1);
  });
  const shell=new THREE.MeshPhongMaterial({map:panes,emissive:'#527e98',emissiveMap:panes,emissiveIntensity:.67,
    transparent:true,opacity:.51,depthWrite:false,side:THREE.DoubleSide,shininess:85,specular:'#c5e5ff'});
  const frame=mat('#dabda2',{emissive:'#f4c27e',emissiveIntensity:.65,metalness:.44,roughness:.32});
  const sections=[];
  for(let j=-5;j<=bays+5;j++){
    const a=(j<0?j:Math.max(0,j-bays))*Math.PI/10;
    sections.push([-half+THREE.MathUtils.clamp(j,0,bays)*step+cap*Math.sin(a),Math.cos(a)]);
  }
  const points=[],uv=[];
  sections.forEach(([x,r],j)=>{
    if(!j)return;
    const [prev,pr]=sections[j-1];
    for(let k=0;k<n;k++){
      const a=k*arc,b=a+arc;
      const p=ring(prev,a,pr),q=ring(x,a,r),u=ring(x,b,r),v=ring(prev,b,pr);
      points.push(...p,...q,...u,...p,...u,...v);
      const t=k/n,l=j/4;
      uv.push(l,t,l+.25,t,l+.25,t+1/n,l,t,l+.25,t+1/n,l,t+1/n);
      if(j<sections.length-1)beam(q,u,j%4===1?.134:.072,j%4===1?frame:alloy);
      if(j>=6&&j<=bays+5){
        if((k+j)%4===0)beam(p,u,.089,frame);
        if((k-j+40)%4===0)beam(v,q,.089,frame);
      }else if(k%2===0)beam(p,q,.082,frame);
    }
  });
  skin(put,shell,points,uv);
  for(let k=0;k<n;k++)beam(ring(-half,k*arc),ring(half,k*arc),k%6===0?.14:.069,k%6===0?ivory:alloy);
  const floor=-2.68;
  box(length-5,.36,9.1,roof,...world(0,floor,0),angle);
  // Seat the barrel on the four shorter towers, then link the two tall
  // towers at the same interior floor. Connector spans follow the surveyed
  // footprints in the barrel's local frame.
  for(let id=1;id<=4;id++){
    const [x,z]=towers[id],u=(x+1.9-299)*ax+(z+3.1-122)*az;
    box(9.95,1.03,6.55,alloy,...world(u,-ry+.49,0),angle);
    box(10.23,.18,6.78,frame,...world(u,-ry+1.02,0),angle);
    for(const side of [-1,1])box(9.63,.48,.57,roof,...world(u,-ry+1.27,side*3.13),angle);
  }
  const passage=new THREE.MeshPhongMaterial({color:'#416074',emissive:'#496475',emissiveIntensity:.46,shininess:84});
  for(const [x,z,h] of towers.slice(-2)){
    const t=(cy+floor-base)/h;
    const dx=x+1.9*t*t-299,dz=z+3.1*t*t-122;
    const u=dx*ax+dz*az,start=rz-.94,end=-dx*az+dz*ax-5.8,span=end-start,mid=(start+end)/2;
    box(2.18,1.59,span,passage,...world(u,floor+.86,mid),angle);
    box(2.36,.23,span,roof,...world(u,floor,mid),angle);
    box(2.3,.12,span,alloy,...world(u,floor+1.68,mid),angle);
    for(const side of [-1,1]){
      const offset=u+side*1.11;
      box(.11,.11,span,ivory,...world(offset,floor+.17,mid),angle);
      box(.095,.095,span,blue,...world(offset,floor+1.58,mid),angle);
      for(let d=start;d<end;d+=1.3)box(.085,1.43,.087,frame,...world(offset,floor+.88,d),angle);
    }
  }
  const leaf=mat('#456d48',{emissive:'#496d32',emissiveIntensity:.48});
  const crown=new THREE.IcosahedronGeometry(1,0);
  for(const side of [-1,1]){
    box(length-6,.17,.2,ivory,...world(0,floor+.25,side*4.48),angle);
    box(length-7,.095,.11,blue,...world(0,floor+1.13,side*4.5),angle);
    box(length-7,.065,.2,ivory,...world(0,floor+.19,side*1.9),angle);
    for(let i=0;i<bays;i++){
      const x=-half+(i+.5)*step;
      box(.095,3.85,.095,frame,...world(x,floor+1.98,side*4.12),angle);
      box(2.45,.17,.22,ivory,...world(x,floor+3.95,side*3.85),angle);
      box(2.34,.45,1.25,alloy,...world(x,floor+.37,side*3.08),angle);
      const h=1.1+.58*Math.sin(i*13+side);
      box(.12,1.22,.12,roof,...world(x,floor+1.1,side*3),angle);
      put(new THREE.Mesh(crown,leaf),...world(x,floor+1.55+h*.35,side*3)).scale.set(1.13,h,.94);
    }
  }
}
