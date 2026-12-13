import * as THREE from 'three';
import {UNIT} from '../data/site-survey.js';

// See docs/waterfront-references.md. The inclined glass sheets and recessed
// bands are a visual reconstruction. The footprint and height limits come
// from the existing district model.
export function buildTheatre({put,box,beam,mat,tex,district,base}){
  const wings=[
    [78,299,68,24,31*UNIT,.025],
    [98,304,31,24,40*UNIT,-.17],
    [66,296,29,25,64*UNIT,.18]
  ];
  // A shared, softly backlit field of fritted-glass panels. The dark reveals
  // and high entrance glazing are separate planes behind the outer envelope.
  const frit=tex(256,128,(ctx,w,h)=>{
    for(let j=0;j<4;j++)for(let i=0;i<16;i++){
      const x=16*i,y=32*j;
      const tone=176+((i*17+j*13+i*j*7)%47);
      ctx.fillStyle='rgb('+tone+','+(tone+9)+','+(tone+6)+')';
      ctx.fillRect(x,y,16,32);
      ctx.fillStyle='rgba(31,69,81,.55)';
      ctx.fillRect(x,y,1,32);ctx.fillRect(x,y,16,1);
      ctx.fillStyle='rgba(246,255,253,.14)';
      for(let q=2;q<32;q+=3)ctx.fillRect(x+1,y+q,15,1);
    }
    const wash=ctx.createLinearGradient(0,0,0,h);
    wash.addColorStop(0,'rgba(234,255,239,.28)');
    wash.addColorStop(.52,'rgba(0,42,60,.24)');
    wash.addColorStop(1,'rgba(210,253,239,.26)');
    ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);
  });
  const ice=['#9dd9d4','#75b5ba','#b8ded5','#62979f'].map((color,i)=>mat(color,{
    map:frit,emissive:color,emissiveMap:frit,emissiveIntensity:[.42,.33,.48,.24][i],metalness:.19,roughness:.47}));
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
  const lobby=mat('#d8d6c8',{map:lobbyMap,emissive:'#ffdeb1',emissiveMap:lobbyMap,emissiveIntensity:1.04,roughness:.2});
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
  function lid(points,peak,mats,up){
    const uv=p=>[p[0]/14,p[2]/5.4];
    points.forEach((p,k)=>{
      const q=points[(k+1)%points.length],m=mats[k%mats.length];
      const a=up?q:p,b=up?p:q;
      tri(m,a,b,peak,uv(a),uv(b),uv(peak));
    });
  }
  const mix=(a,b,t)=>a.map((p,i)=>p+(b[i]-p)*t);
  wings.forEach(([x,z,w,d,h,yaw],id)=>{
    district.block(x,z,w,d,base,base+h);
    const c=Math.cos(yaw),s=Math.sin(yaw);
    function at(u,y,v){
      const a=u*w/2,b=v*d/2;
      return [x+c*a+s*b,base+y,z-s*a+c*b];
    }
    const outline=[[-.81,-.98],[.25,-1],[.84,-.95],[1,-.54],[.96,.71],[.42,1],[-.69,.93],[-1,.38],[-.97,-.61]];
    const heights=[
      [.63,.85,.71,.82,.76,.84,.71,.69,.73],
      [.7,.64,.86,.96,.8,.69,.76,.85,.73],
      [.65,.83,.91,.76,.68,.81,.95,.85,.74]
    ][id];
    const contour=(scale,y,lean=0)=>outline.map(([u,v],i)=>at(u*scale+lean,typeof y==='function'?y(i):y,v*scale));
    const under=contour(.84,-.04),head=contour(.84,2.93);
    const cantilever=contour(.957,2.93);
    const band=h*.47;
    const sill=contour(.99,band);
    const dark1=contour(.904,band),dark2=contour(.904,band+.74);
    const edge=contour(.967,band+.74);
    const crown=contour(.88,i=>h*heights[i],id===2?-.079:.083);
    strip(under,head,lobby,true);
    strip(head,cantilever,ceiling);
    strip(cantilever,sill,[ice[1],ice[0],ice[1],ice[3]]);
    strip(sill,dark1,reveal);strip(dark1,dark2,reveal);strip(dark2,edge,reveal);
    strip(edge,crown,[ice[0],ice[2],ice[1],ice[0],ice[3],ice[1],ice[0],ice[2],ice[1]]);
    const ridge=at(id===1?.42:-.28,h, id===2?.38:-.23);
    lid(crown,ridge,[ice[1],ice[0],ice[3],ice[1]],true);
    lid(under,at(0,-.04,0),[floor],false);
    for(let i=0;i<outline.length;i++){
      const j=(i+1)%outline.length;
      beam(crown[i],crown[j],.102,eave);
      beam(edge[i],crown[i],.095,trim);
      beam(cantilever[i],cantilever[j],.105,warm);
      beam(sill[i],sill[j],.115,trim);
      if(i%3===1)beam(crown[i],ridge.map((v,k)=>k===1?v-.09:v),.075,trim);
      const bays=Math.max(1,Math.round(dist(head[i],head[j])/3.6));
      for(let k=0;k<bays;k++){
        const t=(k+.35)/bays;
        const a=mix(under[i],under[j],t),b=mix(head[i],head[j],t);
        const outer=mix(cantilever[i],cantilever[j],t);
        const top=mix(b,outer,.48);
        beam([top[0],a[1],top[2]],top,.17,trim);
        beam(mix(dark1[i],dark1[j],t),mix(dark2[i],dark2[j],t),.083,trim);
      }
    }
  });
  // Entrance canopy aligned with the sign and the recessed main foyer.
  box(15.6,.22,2.92,trim,87,base+2.89,288.42,.025);
  box(15.36,.082,.10,warm,86.96,base+2.774,286.98,.025);
  for(const i of [-6.8,-4.8,4.8,6.8])box(.19,2.9,.21,trim,87+i,base+1.45,287.24-i*.025,.025);
  for(const [m,{position,uv}] of batches){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.computeVertexNormals();
    put(new THREE.Mesh(g,m),0,0,0);
  }
}
