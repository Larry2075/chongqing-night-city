import * as T from 'three';

// The glyph coverage needs one channel. Ink and backing colours live once
// per style, selected by the integer portion of the horizontal UV.
export function signMaterial(styles) {
  const m=new T.MeshBasicMaterial({side:T.DoubleSide});
  const paper=styles.map(([bg])=>new T.Color(bg)),ink=styles.map(([,fg])=>new T.Color(fg));
  m.customProgramCacheKey=()=>{
    const {count,plain}=m.map.userData.panels;
    return 'letterpress-'+styles.length+'-'+count+'-'+Number(plain);
  };
  m.onBeforeCompile=shader=>{
    const {boxes,count,w,h,plain}=m.map.userData.panels;
    const {width,height}=m.map.image;
    shader.uniforms.paper={value:paper};
    shader.uniforms.ink={value:ink};
    shader.uniforms.signBounds={value:boxes};
    shader.uniforms.tileShape={value:new T.Vector4(w,h,1/width,1/height)};
    const frame=plain?'band(edge,9.,2.)*.53':'max(band(edge,8.,3.),band(edge,14.,1.)*.47)';
    shader.fragmentShader=`uniform vec3 paper[${styles.length}],ink[${styles.length}];
      uniform highp sampler2D signBounds;
      uniform vec4 tileShape;
      float band(float d,float x,float size){
        float aa=max(.05,fwidth(d));
        return clamp((.5*(size+aa)-abs(d-x))/aa,0.,min(1.,size/aa));
      }
`+
      shader.fragmentShader.replace('#include <map_fragment>',`
        int style=clamp(int(floor(vMapUv.x)),0,${styles.length-1});
        vec2 tile=vec2(fract(vMapUv.x),1.-vMapUv.y)*vec2(4.,${Math.ceil(count/4)}.);
        int slot=clamp(int(floor(tile.x)+4.*floor(tile.y)),0,${count-1});
        vec4 box=texelFetch(signBounds,ivec2(slot,0),0);
        vec2 p=fract(tile)*tileShape.xy,lo=mod(box.zw,1024.),hi=lo+floor(box.zw/1024.);
        vec2 dx=dFdx(tile),dy=dFdy(tile);
        if(dx.x*dy.y-dx.y*dy.x<0.)p.x=tileShape.x-p.x;
        vec2 gap=max(lo-p,p-hi);
        float mask=1.-smoothstep(.0,2.,max(gap.x,gap.y));
        float inkLevel=texture2D(map,(p+box.xy)*tileShape.zw).r;
        // Keep close glyphs sharp without brightening far, mipmapped text.
        float lettering=mix(smoothstep(.148,.822,inkLevel),inkLevel,smoothstep(.61,1.44,length(fwidth(p))))*mask;
        vec2 q=min(fract(tile),1.-fract(tile))*vec2(512.,128.);
        float edge=min(q.x,q.y);
        lettering=max(lettering,${frame});
        vec3 surface=mix(paper[style],ink[style]*1.16,lettering);
        diffuseColor.rgb*=surface;`);
  };
  return m;
}

export function streetSigns(put,tex) {
  const rows=[],slots=new Map(),styles=[],items=[];
  let surveyed=false;
  function panel(text,x,y,z,width,height,{bg='#682b3b',fg='#ffdf9b',vertical=false,angle=0,subtitle=''}={}){
    const key=[text,vertical,subtitle].join('|');
    if(!slots.has(key)){
      slots.set(key,rows.length);rows.push({text,vertical,subtitle,aspect:width/height});
    }
    let style=styles.findIndex(([b,f])=>b===bg&&f===fg);
    if(style===-1)style=styles.push([bg,fg])-1;
    // The first few signs are still in Hongya local space and need the
    // gallery transform. The rest already have their final coordinates.
    if(surveyed){
      items.push({x,y,z,width,height,angle,slot:slots.get(key),style,vertical});
      return;
    }
    const plane=new T.PlaneGeometry(width,height);
    const mesh=put(new T.Mesh(plane,null),x,y,z,0,angle);
    mesh.castShadow=false;
    items.push({mesh,slot:slots.get(key),style,vertical});
    return mesh;
  }
  function finish(){
    const cols=4,lines=Math.ceil(rows.length/cols);
    const m=signMaterial(styles);
    const print=()=>{m.map=tex(512*cols,128*lines,(c,id)=>{
        const {text,vertical,subtitle,aspect}=rows[id];
        if(vertical){c.translate(512,0);c.rotate(Math.PI/2);c.scale(1,512/384);}
        const W=vertical?128:512,H=vertical?384:128;
        c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';
        if(vertical) {
          c.font='bold 64px "PingFang SC","Microsoft YaHei",sans-serif';
          [...text].forEach((glyph,i)=>c.fillText(glyph,W/2,H*(i+.5)/text.length,W-35));
        }else{
          c.font='bold 68px "PingFang SC","Microsoft YaHei",sans-serif';
          const width=Math.min(W-55,c.measureText(text).width*5.7/aspect);
          c.fillText(text,W/2,subtitle?H*.40:H/2,width);
          if(subtitle){
            c.font='600 25px "PingFang SC","Microsoft YaHei",sans-serif';
            c.fillText(subtitle,W/2,H*.77,W-58);
          }
        }
    },[1,1],{count:rows.length,plain:false});};
    if(tex.defer){
      // Preserve UVs during batching. The real map is filled before
      // static storage scans material textures, ahead of any draw.
      m.map=new T.Texture();tex.defer(print);
    }else print();
    const n=items.reduce((k,r)=>k+Number(!r.mesh),0);
    const positions=new Float32Array(n*12),uvs=new Float32Array(n*8);
    const indices=new Uint16Array(n*6);
    const texcoord=new T.BufferAttribute(uvs,2);
    let base=0;
    for(const {mesh,x,y,z,width,height,angle,slot,style,vertical} of items){
      const uv=mesh?mesh.geometry.attributes.uv:texcoord;
      const c=mesh?0:Math.cos(angle)*width,d=mesh?0:Math.sin(angle)*width;
      for(let i=0;i<4;i++){
        const u=i&1,v=1-(i>>1);
        const s=vertical?v:1-u,t=vertical?1-u:1-v;
        uv.setXY(mesh?i:base+i,style+(slot%cols+.003+.994*s)/cols,1-(Math.floor(slot/cols)+.008+.984*t)/lines);
        if(mesh)continue;
        const j=(base+i)*3;
        positions[j]=x+c*(u-.5);positions[j+1]=y+height*(v-.5);positions[j+2]=z-d*(u-.5);
      }
      if(mesh)mesh.material=m;
      else{
        indices.set([base,base+2,base+1,base+2,base+3,base+1],base*1.5);
        base+=4;
      }
    }
    if(n){
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.BufferAttribute(positions,3));
      geometry.setAttribute('uv',texcoord);
      geometry.setIndex(new T.BufferAttribute(indices,1));
      const signs=put(new T.Mesh(geometry,m),0,0,0);
      signs.userData.noMerge=true;
    }
    items.length=0;
  }
  return {panel,finish,world(){surveyed=true;}};
}
