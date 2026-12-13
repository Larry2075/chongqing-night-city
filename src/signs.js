import * as T from 'three';

// The glyph coverage needs one channel. Ink and backing colours live once
// per style, selected by the integer portion of the horizontal UV.
export function signMaterial(styles) {
  const m=new T.MeshBasicMaterial({side:T.DoubleSide});
  const paper=styles.map(([bg])=>new T.Color(bg)),ink=styles.map(([,fg])=>new T.Color(fg));
  m.customProgramCacheKey=()=> 'letterpress-'+styles.length;
  m.onBeforeCompile=shader=>{
    shader.uniforms.paper={value:paper};
    shader.uniforms.ink={value:ink};
    shader.fragmentShader=`uniform vec3 paper[${styles.length}],ink[${styles.length}];\n`+
      shader.fragmentShader.replace('#include <map_fragment>',`
        int style=int(floor(vMapUv.x));
        float lettering=texture2D(map,vMapUv).r;
        vec3 surface=mix(paper[style],ink[style]*1.16,lettering);
        diffuseColor.rgb*=surface;`);
  };
  return m;
}

export function streetSigns(put,tex) {
  const rows=[],slots=new Map(),styles=[],items=[];
  function panel(text,x,y,z,width,height,{bg='#682b3b',fg='#ffdf9b',vertical=false,angle=0,subtitle=''}={}){
    const key=[text,vertical,subtitle].join('|');
    if(!slots.has(key)){
      slots.set(key,rows.length);rows.push({text,vertical,subtitle,aspect:width/height});
    }
    let style=styles.findIndex(([b,f])=>b===bg&&f===fg);
    if(style===-1)style=styles.push([bg,fg])-1;
    const plane=new T.PlaneGeometry(width,height);
    const mesh=put(new T.Mesh(plane,null),x,y,z,0,angle);
    mesh.castShadow=false;
    items.push({mesh,slot:slots.get(key),style,vertical});
    return mesh;
  }
  function finish(){
    const cols=4,lines=Math.ceil(rows.length/cols);
    const m=signMaterial(styles);
    m.map=tex(512*cols,128*lines,(c,w,h)=>{
      c.fillStyle='#000';c.fillRect(0,0,w,h);
      rows.forEach(({text,vertical,subtitle,aspect},id)=>{
        c.save();c.translate(id%cols*512,Math.floor(id/cols)*128);
        if(vertical){c.translate(512,0);c.rotate(Math.PI/2);c.scale(1,512/384);}
        const W=vertical?128:512,H=vertical?384:128;
        c.strokeStyle='#fff';c.lineWidth=3;c.strokeRect(8,8,W-16,H-16);
        c.strokeStyle='#777';c.lineWidth=1;c.strokeRect(14,14,W-28,H-28);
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
        c.restore();
      });
    },[1,1],'mask');
    for(const {mesh,slot,style,vertical} of items){
      const uv=mesh.geometry.attributes.uv;
      for(let i=0;i<4;i++){
        const u=uv.getX(i),v=uv.getY(i);
        const s=vertical?v:u,t=vertical?u:1-v;
        uv.setXY(i,style+(slot%cols+.003+.994*s)/cols,1-(Math.floor(slot/cols)+.008+.984*t)/lines);
      }
      mesh.material=m;
    }
    items.length=0;
  }
  return {panel,finish};
}
