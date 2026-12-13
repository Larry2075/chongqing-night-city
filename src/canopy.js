import * as T from 'three';

// One two-channel, transparent crown is shared by all trees. Several offset
// leaf masses give it depth. Store one compact record per tree, not a matrix
// and colour per crossing plane. Branch motion is local to the free ends.
export function addCanopies(scene,trees){
  if(!trees.length)return;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=384;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  let state=5833;
  const rnd=()=>((state=state*16807%2147483647)/2147483647);
  c.lineCap='round';
  for(let i=0;i<116;i++){
    const r=145*Math.sqrt(rnd()),a=rnd()*Math.PI*2;
    const x=192+r*Math.cos(a),y=174+r*Math.sin(a)*.89;
    c.beginPath();c.moveTo(192,378);c.quadraticCurveTo(184,202+x*.21,x,y);
    c.lineWidth=.7+rnd()*2.6;c.strokeStyle='#151515';c.stroke();
    const light=58+rnd()*71+(267-y)*.15;
    for(let j=0;j<108;j++){
      const aa=rnd()*6.283,rr=Math.sqrt(rnd())*43;
      const xx=x+rr*Math.cos(aa),yy=y+rr*Math.sin(aa)*.87;
      const k=Math.max(20,light+rnd()*74-36+(y-yy)*1.02);
      c.fillStyle='rgb('+Math.round(k)+',0,0)';
      c.beginPath();c.ellipse(xx,yy,1.7+rnd()*4,1.1+rnd()*2,rnd()*Math.PI,0,6.284);c.fill();
    }
  }
  const rgba=c.getImageData(0,0,384,384).data,ink=new Uint8Array(384*384*2);
  for(let i=0;i<rgba.length;i+=4){ink[i>>1]=rgba[i];ink[(i>>1)+1]=rgba[i+3];}
  canvas.width=canvas.height=0;
  const map=new T.DataTexture(ink,384,384,T.RGFormat);
  map.generateMipmaps=true;map.flipY=true;map.needsUpdate=true;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  const g=new T.InstancedBufferGeometry(),xyz=[],uv=[],index=[];
  // Three branch clusters on the sides, a wider lower layer and a crown.
  for(let j=0;j<8;j++){
    const a=j*2.39996,co=Math.cos(a),si=Math.sin(a),pitch=j===7?1.26:.07+.64*rnd();
    const along=j<3?.36:j===7?0:.157;
    const size=j<3?.689:j<6?.91:1.04;
    const y=j<3?.254:j===7?.62:-.032;
    for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const b=along+Math.sin(pitch)*t*size;
      xyz.push(co*s*size+si*b,y+Math.cos(pitch)*t*size,co*b-si*s*size);
      uv.push((s+1)*.5,(t+1)*.5);
    }
    const k=4*j;index.push(k,k+1,k+2,k,k+2,k+3);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);
  const data=new Int16Array(trees.length*6);
  const bounds=new T.Box3(),pt=new T.Vector3();
  for(const [i,{x,y,z,rx,ry,rz}] of trees.entries()){
    data.set([Math.round(x*16),Math.round(y*16),Math.round(z*16),
      Math.round(rx*512),Math.round(ry*512),Math.round(rz*512)],i*6);
    bounds.expandByPoint(pt.set(x,y,z));
  }
  const a=new T.InstancedInterleavedBuffer(data,6);
  g.setAttribute('anchor',new T.InterleavedBufferAttribute(a,3,0));
  g.setAttribute('span',new T.InterleavedBufferAttribute(a,3,3));
  g.boundingSphere=bounds.expandByScalar(11).getBoundingSphere(new T.Sphere());
  g.instanceCount=trees.length;
  const m=new T.ShaderMaterial({
    uniforms:{leaves:{value:map}},side:T.DoubleSide,
    vertexShader:`
      attribute vec3 anchor,span;
      varying vec2 st;
      varying vec3 tint;
      void main(){
        st=uv;vec3 p=anchor/16.;
        float a=fract(dot(p.xz,vec2(.4713,.7297)))*6.2832;
        float c=cos(a),s=sin(a);
        vec3 q=position*span/512.;
        q.xz=mat2(c,-s,s,c)*q.xz;
        float k=.43+.32*smoothstep(-.8,.84,position.y)+.21*sin(a*3.);
        vec3 cold=vec3(.026,.064,.058),warm=vec3(.075,.08,.047);
        tint=mix(cold,warm,.44+.34*s)*k;
        tint+=vec3(.065,.038,.008)*max(0.,c)*max(0.,-q.z*.58);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p+q,1.);
      }`,
    fragmentShader:`
      uniform sampler2D leaves;
      varying vec2 st;
      varying vec3 tint;
      void main(){
        vec2 leaf=texture2D(leaves,st).rg;
        if(leaf.g<.409)discard;
        float k=leaf.r/max(.25,leaf.g);
        gl_FragColor=vec4(tint*(.065+2.22*k*k),1.);
      }`
  });
  const crown=new T.Mesh(g,m);crown.userData.noMerge=true;scene.add(crown);
}
