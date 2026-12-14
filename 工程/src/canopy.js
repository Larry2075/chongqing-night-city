import {distanceToTile} from './tile-view.js';
import {releaseScratch} from './scratch.js';
import {channel} from './texture-packing.js';
import * as T from 'three';
import {day,sun} from './sun.js';
import {windTime,streetTrees,bankTrees} from './plantings.js';

// Packed leaves and alpha in a shared quarter-megabyte RG map. Draw the
// branching pattern once. Every tree uses 12 bytes of per-instance data.
function sprigs(){
  const canvas=document.createElement('canvas'),size=320;
  canvas.width=canvas.height=size;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  let state=74353;
  const rnd=()=>((state=state*16807%2147483647)/2147483647);
  c.lineCap='round';
  function limb(x,y,u,v,w){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);
    c.lineWidth=w;c.strokeStyle='#1a0000';c.stroke();
  }
  for(let j=0;j<12;j++){
    const a=(j/12+.293+rnd()*.04)*6.2832;
    const x=160+Math.cos(a)*(.79+rnd()*.21)*117;
    const y=143+Math.sin(a)*(.92+rnd()*.08)*95;
    const ox=160+(x-160)*.32,oy=208+(y-208)*.32;
    limb(160,224,ox,oy,1.2+rnd());limb(ox,oy,x,y,1.34);
    for(let i=0;i<9;i++){
      const t=i/11+.29;
      const xx=x*t+ox*(1-t)+rnd()*49-24,yy=y*t+oy*(1-t)+rnd()*34-18;
      const light=83+rnd()*68+(150-yy)*.18;
      const r=21+rnd()*14;
      limb(x*t+ox*(1-t),y*t+oy*(1-t),xx,yy,.79);
      for(let k=0;k<62;k++){
        const aa=rnd()*6.2832,radius=Math.sqrt(rnd())*r;
        const p=xx+radius*Math.cos(aa),q=yy+radius*Math.sin(aa)*.879;
        if(p<7||p>313||q<8||q>292)continue;
        const brightness=Math.max(26,light+(rnd()-.48)*86+(yy-q)*1.84);
        c.fillStyle='rgb('+Math.round(brightness)+',0,0)';
        c.beginPath();c.ellipse(p,q,1.96+rnd()*3.27,.8+rnd()*1.65,aa*.36+rnd()*1.45,0,6.284);c.fill();
      }
    }
  }
  const rgba=c.getImageData(0,0,size,size).data,ink=new Uint8Array(size*size*2);
  for(let i=0;i<rgba.length;i+=4){ink[i>>1]=rgba[i];ink[(i>>1)+1]=rgba[i+3];}
  releaseScratch(rgba);
  canvas.width=canvas.height=0;
  return channel(ink,size,size,true,2,true);
}
function clusters(){
 const xyz=[],uv=[],index=[];
 let seed=77531;
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 for(let i=0;i<25;i++){
   const a=i*2.39996,co=Math.cos(a),si=Math.sin(a);
   const inside=i<5,top=i>19,skirt=i>4&&i<14;
   const tilt=inside?.16+rnd()*.5:top?.31+rnd()*.18:.539+rnd()*.52;
   const radius=inside?.085:top?.233:skirt?.623:.449;
   const size=inside?.959:top?.49:skirt?.449:.562;
   const y=inside?-.062:top?.51:skirt?-.137:.242;
   const k=xyz.length/3;
   for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1],[0,0]]){
      const w=size*(s+(.23*rnd()-.12));
      const b=radius+Math.sin(tilt)*t*size-(s*s-.52)*.27*size;
      xyz.push(co*w+si*b,y+Math.cos(tilt)*t*size+.098*(rnd()-.5),co*b-si*w);
      uv.push((s+1)*.5,(t+1)*.5);
   }
   for(let j=0;j<4;j++)index.push(k+j,k+((j+1)%4),k+4);
 }
 // The four inner sprays supply a complete silhouette. Reuse the
 // corners of each one when its centre buckle falls under a pixel.
 // The two crossed sprays are nearly perpendicular. Keep both at
 // long distances so silhouettes never vanish when viewed side-on.
 for(const i of [0,2,1,3]){
   const a=i*5;
   index.push(a,a+1,a+2,a,a+2,a+3);
 }
 return {position:new T.Float32BufferAttribute(xyz,3),uv:new T.Float32BufferAttribute(uv,2),index:new T.Uint16BufferAttribute(index,1)};
}
function foliageShader(){
 return new T.ShaderMaterial({
    uniforms:{day,sun,windTime,leaves:{value:sprigs()}},side:T.DoubleSide,
    vertexShader:`
      uniform float day,windTime;uniform vec3 sun;
      attribute vec3 anchor,span;
      varying vec2 st;
      varying vec3 tint;flat varying float bloom,lavender;
      void main(){
        st=uv;vec3 p=anchor/16.;
        float a=fract(dot(p.xz,vec2(.4713,.7297)))*6.2832;
        float c=cos(a),s=sin(a);
        vec3 q=position*abs(span)/512.;
        bloom=0.;lavender=1.-step(0.,max(span.x,span.z));
        if(min(span.x,span.z)<0.){
          float spray=fract(float(gl_VertexID/5)*.38196601+2.3061*a);
          bloom=(span.x<0.?1.:-1.)*(.47+.526*spray)*(.19+.81*day);
        }
        q.xz=mat2(c,-s,s,c)*q.xz;
        vec3 n=normalize(q+.004);
        float wave=sin(windTime*1.806+p.x*.26+p.z*.131)+.48*sin(windTime*3.31+p.x*.39+q.y);
        q.xz+=vec2(.018,.011)*wave*max(.0,position.y+.41)*uv.y;
        float k=.58+.37*smoothstep(-.75,.84,position.y)+.19*sin(a*3.);
        float transmission=.71+.49*max(.0,dot(n,sun));
        vec3 cold=vec3(.015,.047,.044),warm=vec3(.061,.071,.023);
        tint=mix(cold,warm,.47+.31*s)*k;
        tint+=vec3(.041,.026,.008)*max(0.,c)*max(0.,-q.z*.58);
        if(day>.5){
          vec3 shade=mix(vec3(.031,.091,.04),vec3(.118,.184,.056),.44+.41*c);
          vec3 light=mix(vec3(.079,.198,.059),vec3(.246,.366,.071),.51+.47*s);
          tint=mix(shade,light,.24+.58*smoothstep(-.24,1.,position.y))*k*transmission;
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p+q,1.);
      }`,
    fragmentShader:`
      uniform sampler2D leaves;
      varying vec2 st;
      varying vec3 tint;flat varying float bloom,lavender;
      void main(){
        // Fade the nearest branches as the view moves through them.
        // Keep regular geometry and the sun's orthographic shadow intact.
        if(!isOrthographic&&gl_FragCoord.w>.28){
          float d=1./gl_FragCoord.w;
          float k=smoothstep(1.46,3.51,d);
          float r=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
          if(k<=r)discard;
        }
        vec2 leaf=texture2D(leaves,st).rg;
        if(leaf.g<.315)discard;
        float k=leaf.r/max(.35,leaf.g);
        vec3 twig=tint;
        if(abs(bloom)>.001){
          float warm=abs(bloom);
          float buds=smoothstep(.34,.624,k+.138*st.y-.08);
          vec3 petal=bloom>.0?mix(vec3(.347,.009,.052),vec3(.877,.082,.246),st.y)
                              :mix(vec3(.57,.123,.007),vec3(.94,.532,.058),st.y);
          if(lavender>.5)petal=mix(vec3(.124,.047,.251),vec3(.52,.297,.927),st.y);
          float spikes=lavender>.5?.913:bloom>.0?.82:.856;
          twig=mix(tint*.832,petal*warm,spikes*buds);
        }
        gl_FragColor=vec4(twig*(.128+2.37*k*k),1.);
      }`
 });
}
function tile(scene,m,list,branch){
  const g=new T.InstancedBufferGeometry();
  g.setAttribute('position',branch.position);g.setAttribute('uv',branch.uv);g.setIndex(branch.index);
  const bounds=new T.Box3();
  let count=0;
  for(const block of list){bounds.union(block.bounds);count+=block.used;}
  const data=new Int16Array(count);
  let n=0;
  for(const block of list){data.set(block.words.subarray(0,block.used),n);n+=block.used;}
  const a=new T.InstancedInterleavedBuffer(data,6);
  g.setAttribute('anchor',new T.InterleavedBufferAttribute(a,3,0));
  g.setAttribute('span',new T.InterleavedBufferAttribute(a,3,3));
  g.boundingSphere=bounds.expandByScalar(6).getBoundingSphere(new T.Sphere());
  g.instanceCount=data.length/6;
  const crown=new T.Mesh(g,m);crown.userData.noMerge=true;
  crown.onBeforeRender=(renderer,world,camera)=>{
    // Preserve all crowns and their wind. Match resolution in the
    // reflection and the main pass, including narrow FOVs and phones.
    const distance=distanceToTile(renderer,camera,bounds);
    if(distance===Infinity){g.instanceCount=0;return;}
    g.instanceCount=count/6;
    const h=renderer.getRenderTarget()?.height||renderer.domElement.height;
    const mirror=camera.userData.riverReflection;
    const magnification=Math.min(1.5,Math.max(mirror?.12:.51,h*Math.abs(camera.projectionMatrix.elements[5])/1470));
    const d=camera.isOrthographicCamera?0:distance/magnification;
    // Reflections are filtered twice and distorted by waves. Preserve
    // the crown envelope even when individual sprays are subpixel.
    if(mirror){
      if(d>112)g.setDrawRange(300,d>224?12:24);
      else g.setDrawRange(0,d<28?168:60);
    }else if(d>268)g.setDrawRange(300,d>542?12:24);
    else g.setDrawRange(0,12*(d<59?25:d<161?14:5));
  };
  scene.add(crown);
}
export function addCanopies(scene,trees){
  const b=clusters(),m=foliageShader(),tiles=new Map();
  for(const group of [bankTrees,trees,streetTrees]){
    for(const [k,block] of group.tiles){
      if(!tiles.has(k))tiles.set(k,[]);
      tiles.get(k).push(block);
    }
    group.tiles.clear();
  }
  for(const list of tiles.values())tile(scene,m,list,b);
}
