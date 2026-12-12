import * as T from 'three';

// Bayer-sized leaves, branch forks and slightly offset lobes share one crown
// texture. Multiple crossing layers retain the silhouette from the flyover.
export function addCanopies(scene,trees){
  if(!trees.length)return;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=384;
  const c=canvas.getContext('2d');
  let state=5833;
  const rnd=()=>((state=state*16807%2147483647)/2147483647);
  c.lineCap='round';
  for(let i=0;i<145;i++){
    const r=147*Math.sqrt(rnd()),a=rnd()*Math.PI*2;
    const x=192+r*Math.cos(a),y=180+r*Math.sin(a)*.91;
    c.beginPath();c.moveTo(192,377);c.quadraticCurveTo(192,202+x*.21,x,y);
    c.lineWidth=.8+rnd()*2.5;c.strokeStyle='#312a21';c.stroke();
    const light=18+rnd()*35+(285-y)*.13;
    for(let j=0;j<110;j++){
      const aa=rnd()*6.283,rr=Math.sqrt(rnd())*43;
      const xx=x+rr*Math.cos(aa),yy=y+rr*Math.sin(aa)*.9;
      const k=Math.max(6,light+rnd()*42-21+(y-yy)*.6);
      c.fillStyle='rgb('+Math.round(k*.81)+','+Math.round(k*1.16)+','+Math.round(k*.765)+')';
      c.beginPath();c.ellipse(xx,yy,2+rnd()*4,1.2+rnd()*2,rnd()*Math.PI,0,6.284);c.fill();
    }
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const m=new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:.39});
  const surf=new T.PlaneGeometry(1,1),o=new T.Object3D();
  const n=trees.length*5;
  const leaves=new T.InstancedMesh(surf,m,n);leaves.userData.noMerge=true;
  let i=0;
  const tint=new T.Color();
  for(const {x,y,z,rx,ry,rz} of trees){
    const phase=rnd()*Math.PI;
    const s=.28+.33*rnd();
    for(let j=0;j<5;j++){
      const a=phase+j*1.9444;
      o.position.set(x+Math.sin(a)*rx*.16,y+(rnd()-.5)*.32*ry,z+Math.cos(a)*rz*.16);
      o.rotation.set(j===4?1.21:.6*rnd()-.24,a,rnd()*.4-.2,'YXZ');
      o.scale.set((rx+rz)*1.107,j===4?rz*1.7:ry*2.36,1);
      o.updateMatrix();leaves.setMatrixAt(i,o.matrix);
      tint.setRGB(s*(.78+.22*rnd()),s*.92,s*(1.31+.39*rnd()));
      leaves.setColorAt(i++,tint);
    }
  }
  scene.add(leaves);
}
