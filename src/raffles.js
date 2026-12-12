import * as THREE from 'three';
import {levels, UNIT} from '../data/site-survey.js';

// Shared curtain-wall atlas. A single row represents one storey. Groups of
// adjacent panes share an interior, with separate blinds and mullions.
function curtainWall(tex){
  const atlas=tex(512,1024,(ctx,w,h)=>{
    let seed=703;
    const rnd=()=>((seed=Math.imul(48271,seed)>>>0)/4294967296);
    const rect=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
    rect('#152334',0,0,w,h);
    for(let y=0;y<h;y+=16){
      let occupied=false,tone,remain=0;
      const service=y%256===240,lit=.16+rnd()*.31;
      for(let x=0;x<w;x+=16){
        if(!remain--){
          remain=Math.floor(rnd()*3);
          occupied=rnd()<lit;
          tone=['#ffcc89','#ffdea7','#ddaf76','#ffe2bf','#94c6e1','#dae9ea'][Math.floor(rnd()*6)];
        }
        rect(['#1a3043','#1e344a','#223e55','#234359'][Math.floor(rnd()*4)],x,y+1,15,12);
        if(service){
          for(let i=2;i<12;i+=3)rect('#435160',x,y+i,16,1);
        }else if(occupied){
          ctx.globalAlpha=.5+.5*rnd();
          rect(tone,x+1,y+2,14,10);
          rect('#ffefd1',x+1,y+2,14,1);
          ctx.globalAlpha=.54;
          rect('#282935',x+1,y+10,14,2);
          rect('#132239',x+2+rnd()*5,y+7+rnd()*2,3+rnd()*6,3);
          if(rnd()<.4)rect('#796152',x+1,y+2,14,2+rnd()*6);
          ctx.globalAlpha=1;
        }
        rect('#101f31',x+7,y+2,1,11);
        rect('#586574',x,y,1,15);
        rect('#354963',x,y+14,16,1);
      }
    }
    for(let x=0;x<w;x+=16)rect('rgba(120,194,230,'+(rnd()*.09)+')',x,0,16,h);
  });
  return new THREE.MeshStandardMaterial({map:atlas,emissiveMap:atlas,emissive:0xffffff,
    emissiveIntensity:.94,metalness:.46,roughness:.22});
}

function skin(put,material,points,uv){
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  put(new THREE.Mesh(g,material),0,0,0);
}

export function buildRaffles({mat,box,put,beam,district,tex}){
  const towers=[
    [231.83,109.56,78.75,13.5,18],[263.67,134.15,78.75,13.4,18.5],
    [288.80,127.76,78.75,14.5,18],[310.58,119.48,78.75,16.0,18],
    [333.16,107.27,78.75,17,18],[338.57,67.63,78.75,17,19],
    [295.26,150.36,113.75,16,15.2],[322.04,139.85,113.75,16,15.2]
  ];
  const glass=curtainWall(tex);
  const alloy=mat('#8795a4',{metalness:.64,roughness:.3,emissive:'#49647e',emissiveIntensity:.28});
  const ivory=mat('#fff5dc',{emissive:'#ffe1ab',emissiveIntensity:1.45});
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
