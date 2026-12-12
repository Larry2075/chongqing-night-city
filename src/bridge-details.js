import * as THREE from 'three';

// The two TYLin bridges share a single cable plane and shuttle-shaped pylons.
// Pylon centres come from the retained OSM snapshot, not camera composition.
export const bridgeLandmarks={
  chaotianmen:{name:'朝天门大桥',center:[57,48,910],shot:[0,14000]},
  dongshuimen:{name:'东水门大桥',center:[410,38,-163],shot:[30000,42000],pylons:[[332.84,-140.69],[486.29,-185.99]]},
  qiansimen:{name:'千厮门大桥',center:[-4.21,38,140.31],shot:[59000,77000],pylons:[[-4.21,140.31]]}
};

// A one-pixel core remains when the projected width of a stay is below a
// pixel. The solid outer stay covers it naturally in close views.
export function strandCores(put,coords,color,hidden=false){
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
  const lines=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color}));
  lines.userData.hideInIllustration=hidden;
  put(lines,0,0,0);
}

export function qianStays({put,beam,box,bx,qianCenter,deckY,towerTop,redLight,wood}){
  const coords=[];
  for(const direction of [-1,1])for(let i=0;i<16;i++){
    const z=qianCenter[1]+direction*(12+i*5.6);
    const top=[qianCenter[0],towerTop-2.3-(15-i)*.46,qianCenter[1]],foot=[bx(z),deckY+.16,z];
    beam(top,foot,.075,redLight);
    coords.push(...top,...foot);
    box(.21,.24,.24,wood,bx(z),deckY+.15,z);
  }
  strandCores(put,coords,'#be3d40');
}

export function spindleTower({put,beam,mat,center,deck,top,axis,halfWidth=4.6}){
  const [x,z]=center, [ax,az]=axis, cross=[-az,ax];
  const concrete=mat('#b2a394',{emissive:'#d19a6c',emissiveIntensity:.19,roughness:.68});
  const rim=mat('#ffe1a2',{emissive:'#ffbd75',emissiveIntensity:1.35});
  const collar=mat('#635954',{metalness:.53,roughness:.29});
  const red=mat('#bc4137',{emissive:'#ff3120',emissiveIntensity:1.75});
  const at=(y,w,d=0)=>[x+cross[0]*w+ax*d,y,z+cross[1]*w+az*d];
  const course=(y,w,h,b,d,m)=>{
    put(new THREE.Mesh(new THREE.BoxGeometry(d,h,b),m),...at(y,w),0,Math.atan2(-az,ax));
  };
  // The two haunches converge into the same solid cable saddle.
  const corners=[[-.64,-1],[.64,-1],[1,-.77],[1,.77],[.64,1],[-.64,1],[-1,.77],[-1,-.77]];
  const points=[],uv=[];
  const section=(t,side,u,v)=>{
    const center=side*halfWidth*Math.max(0,1-(t/.69)**1.45)**1.25;
    return at(deck+(top-deck)*t,center+u*(1.05-.33*t),v*(2.04-.55*t));
  };
  for(const side of [-1,1]){
    const w=side*halfWidth;
    course(deck/2,w,deck,2.15,4.12,concrete);
    course(1.08,w,2.25,3.33,5.55,collar);
    course(2.24,w,.28,3.44,5.64,concrete);
    course(deck-3.58,w,.64,2.54,4.38,collar);
    for(let i=0;i<20;i++){
      const t=i/20,b=(i+1)/20;
      if(t>=.7 && side<0)continue;
      const p=(j,t)=>section(t,side,...corners[j%8]);
      for(let j=0;j<8;j++){
        points.push(...p(j,t),...p(j+1,t),...p(j+1,b),...p(j,t),...p(j+1,b),...p(j,b));
        uv.push(0,0,1,0,1,1,0,0,1,1,0,1);
      }
      for(const edge of [-1,1]){
        for(const u of t>=.7?[-.64,.64]:[side*.64]){
          beam(section(t,side,u,edge*1.016),section(b,side,u,edge*1.016),.107,rim);
        }
        if(t<.7)beam(section(t,side,-side*.64,edge*1.01),section(b,side,-side*.64,edge*1.01),.07,collar);
      }
    }
    beam(at(2.38,w,2.075),at(deck-3.84,w,2.075),.084,rim);
    beam(at(2.38,w,-2.075),at(deck-3.84,w,-2.075),.084,rim);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  put(new THREE.Mesh(g,concrete),0,0,0);
  course(deck-3.08,0,.72,halfWidth*2+2.48,4.42,concrete);
  for(let i=0;i<8;i++)course(top-2.2-i*.92,0,.105,1.62,3.34,collar);
  course(top-.16,0,.40,1.53,3.11,rim);
  course(top+.42,0,.79,.11,.11,collar);
  course(top+.88,0,.17,.21,.21,red);
}

export function bridgeEdgeDetails({box,beam,mat,point,start,end,halfWidth,step=4.5}){
  const rail=mat('#a5acb5',{metalness:.56,roughness:.27}),red=mat('#833b3b'),edge=mat('#ff9d61',{emissive:'#ff683d',emissiveIntensity:1.1});
  const lamp=mat('#ffe3ac',{emissive:'#ffd18c',emissiveIntensity:1.7});
  for(let t=start;t<end;t+=step){
    const a=point(t),b=point(Math.min(t+step,end)),dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz),nx=-dz/length,nz=dx/length;
    for(const side of [-1,1]){
      const p=[a[0]+nx*side*halfWidth,a[1],a[2]+nz*side*halfWidth];
      const q=[b[0]+nx*side*halfWidth,b[1],b[2]+nz*side*halfWidth];
      for(const h of [.15,.46])beam([p[0],p[1]+h,p[2]],[q[0],q[1]+h,q[2]],.037,rail);
      const outside=(v,h)=>[v[0]+nx*side*.18,v[1]+h,v[2]+nz*side*.18];
      beam(outside(p,-.29),outside(q,-.29),.18,red);
      beam(outside(p,-.15),outside(q,-.15),.084,edge);
      beam(outside(p,-.43),outside(q,-.43),.069,rail);
      beam([p[0],p[1]+.06,p[2]],[q[0],q[1]+.06,q[2]],.13,red);
      for(let j=0;j<3;j++){const u=j/3;const x=p[0]+(q[0]-p[0])*u,z=p[2]+(q[2]-p[2])*u;
        box(.035,.45,.035,rail,x,p[1]+.23,z);
      }
      if(Math.round((t-start)/step)%4===0){
        beam(p,[p[0],p[1]+2.5,p[2]],.055,red);
        beam([p[0],p[1]+2.5,p[2]],[p[0]-nx*side*.6,p[1]+2.65,p[2]-nz*side*.6],.05,rail);
        box(.39,.10,.28,rail,p[0]-nx*side*.6,p[1]+2.66,p[2]-nz*side*.6);
        box(.35,.06,.255,lamp,p[0]-nx*side*.6,p[1]+2.59,p[2]-nz*side*.6);
      }
    }
  }
}
