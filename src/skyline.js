import * as THREE from 'three';

// Coordinates are measured in window bays and storeys, not a repeated tile.
// A single material covers commercial curtain walls, flats, hotels and roof plant.
const facade = new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  vertexShader: `
    attribute vec4 building;
    varying vec2 bay;
    varying vec3 viewDir;
    flat varying vec4 info;
    flat varying vec3 face;
    void main() {
      bay=uv/64.;
      info=building;
      face=normalize(normal);
      viewDir=cameraPosition-position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader: `
    varying vec2 bay;
    varying vec3 viewDir;
    flat varying vec4 info;
    flat varying vec3 face;
    float hash(vec2 p) {
      vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
      v+=dot(v,v.yzx+33.33);
      return fract((v.x+v.y)*v.z);
    }
    float band(float x,float w,float fw) {
      float a=max(.0001,fw*.5);
      return clamp((min(x+a,w)-max(x-a,-w))/(2.*a),0.,1.);
    }
    void main() {
      vec2 cell=floor(bay), f=fract(bay), fw=max(fwidth(bay),.001);
      float seed=info.x, type=info.y, floors=info.z, width=info.w;
      float id=fract(seed*.61803399), scheme=fract(seed*.3517);
      float side=dot(face,vec3(.72,.0,.55));
      float wallKey=seed+floor(side*27.);
      float office=float(type==2. || type==3.);
      float hotel=float(type==4.);
      float tall=smoothstep(11.,25.,floors);
      float up=clamp(bay.y/floors,0.,1.);
      float endDist=min(bay.x,width-bay.x);
      float roofDist=floors-bay.y;
      float detail=1.-smoothstep(.21,.83,max(fw.x,fw.y));
      float tiny=smoothstep(.60,1.85,max(fw.x,fw.y));
      vec3 view=normalize(viewDir);
      float fres=pow(max(0.,1.-abs(dot(face,view))),3.);
      vec3 warm=vec3(.99,.53,.215), silver=vec3(.54,.78,1.);
      vec3 accent=mix(warm,silver,step(.59,scheme));
      vec3 shade=mix(vec3(.008,.013,.022),vec3(.028,.022,.020),scheme);
      vec3 sky=vec3(.013,.027,.050)*(.52+.50*up+.32*side);
      float key=.72+.28*side+.24*id;
      if (type>4.5) {
        // Slatted cooling screens and caps. Power is concentrated under the lip.
        float louvre=band(fract(bay.y*6.)-.5,.33,fw.y*6.);
        float lip=band(roofDist-.12,.034,fw.y);
        vec3 metal=(shade+sky*.29)*(.65+.43*louvre)*key;
        metal+=accent*lip*(type==6. ? .72 : .053);
        gl_FragColor=vec4(metal,1.);
        return;
      }
      float vertical=float(type==2.);
      float housing=float(type==1.);
      float strip=1.-smoothstep(.025,.067+fw.y*.43,abs(f.y-.12));
      float core=step(.84,hash(vec2(floor(cell.x/2.),wallKey+3.)));
      float balcony=housing*step(.62,hash(vec2(cell.x,wallKey-21.)));
      float pillar=office*band(fract((bay.x+.06)/4.)-.015,.016,fw.x*.25);
      float plane=hash(vec2(floor(cell.x/3.),wallKey+35.));
      vec3 wall=mix(shade*1.13,vec3(.006,.010,.019),office)*key;
      wall*=.67+.55*up+.23*plane-.19*balcony;
      wall+=vec3(.019,.023,.027)*pillar*vertical;
      wall*=1.-strip*(.24+.32*housing)*detail;
      float sheen=.54+.23*sin(dot(view.xz,vec2(31.,19.))+side*8.)+.17*plane;
      vec3 glass=sky*(.15+.22*plane+(.37+.90*fres)*sheen*office);
      glass+=vec3(.032,.020,.013)*max(.0,view.y)*sheen;
      // Broken vertical reflections from neighbouring lit towers.
      float reflected=hash(vec2(floor(bay.x*1.5+view.x*2.),wallKey));
      glass+=office*vec3(.017,.025,.036)*smoothstep(.72,1.,reflected)
            *smoothstep(.08,.74,up)*(1.-tiny);
      float ww=mix(.323+.056*balcony-.07*core,.464,office);
      float wh=mix(.283+.076*hotel,.355+.083*vertical,office);
      float windowX=band(f.x-.5,ww,fw.x);
      float windowY=band(f.y-.523,wh,fw.y);
      float pane=windowX*windowY;
      float fill=4.*ww*wh;
      pane=mix(pane,fill,smoothstep(.43,1.01,max(fw.x,fw.y)));
      float mullion=max(band(f.x-.5,.014+.006*office,fw.x),band(f.y-.691,.013,fw.y)*(1.-vertical));
      pane*=1.-mullion*.89*detail;
      // Whole office floors, workgroups and individual homes have distinct occupancy.
      float row=hash(vec2(cell.y,seed+23.));
      float group=hash(vec2(floor((cell.x+id)/mix(2.,4.,office))+wallKey,cell.y+13.));
      float room=hash(cell+vec2(wallKey,seed));
      float shutter=hash(cell+vec2(wallKey+171.,seed+43.));
      float density=.105+.24*id+.045*hotel;
      float floorOn=step(1.-density,row);
      float cluster=step(1.-density,group);
      float chance=mix(.032+.51*cluster+.32*density,.013+.68*floorOn+.24*cluster,office);
      float lobby=1.-smoothstep(.93,1.08,bay.y);
      float plant=tall*office*step(14.,bay.y)*step(.99,mod(cell.y,16.)/15.);
      float on=step(1.-chance,room)*(1.-core*.87)*(1.-plant);
      float cool=step(.81-.27*office,shutter);
      vec3 bulb=mix(mix(vec3(.98,.40,.142),vec3(1.,.77,.49),group),silver,cool);
      float dim=.10+.79*pow(hash(cell+vec2(seed+7.,wallKey-72.)),2.);
      float blind=step(.63,shutter)*smoothstep(.20+shutter*.48,.24+shutter*.48,f.y);
      float curtain=step(.46,group)*step(f.x,.15+shutter*.22)*(1.-office);
      float intensity=(.64+.54*f.y-.60*blind-.44*curtain)*(.77+.27*side);
      intensity+=band(f.y-(.523+wh-.07),.025,fw.y)*.48*office;
      vec3 lit=bulb*dim*on*mix(.83,intensity,detail);
      lit=mix(lit,mix(vec3(.84,.60,.37),vec3(.68,.70,.69),office)*density*.249,tiny);
      lit+=lobby*warm*(.026+.18*group)*(.24+.76*step(.38,room));
      vec3 c=mix(wall,glass+lit,pane);
      c+=vec3(.016,.017,.019)*band(f.y-.204,.025,fw.y)*detail*housing;
      c*=1.-balcony*.48*detail*band(f.y-.338,.09,fw.y);
      c*=1.-plant*.49;
      float crown=band(roofDist-.29,.053,fw.y);
      float lightwell=band(endDist-.092,.039,fw.x)*smoothstep(.2,.90,up);
      float cornice=step(.66,id)*tall+office*.36+hotel*.29;
      c+=accent*(crown*cornice*.61+lightwell*(vertical*.49+.17*hotel));
      c+=accent*office*step(.58,scheme)*.13*band(bay.y-2.13,.066,fw.y);
      c+=accent*tall*max(0.,1.-roofDist*.41)*.013*cornice;
      gl_FragColor=vec4(max(c,vec3(.001)),1.);
    }`
});

// Each surveyed material paints sixteen different rooms. Pick one per bay in
// the original atlas, keeping mullions, masonry, signs and survey alignment.
// The gradients must come from the continuous UVs to keep mipmaps stable.
export function surveyedFacade(painted) {
  return new THREE.ShaderMaterial({
    side:THREE.DoubleSide,
    uniforms:{rooms:{value:painted.map}},
    vertexShader:`
      varying vec2 grid;
      flat varying float light;
      void main(){
        grid=4.*uv;
        light=.45+.15*dot(normal,vec3(.74,0.,.56));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D rooms;
      varying vec2 grid;
      flat varying float light;
      void main(){
        vec2 tile=floor(grid);
        vec3 v=fract(tile.xyx*vec3(.1031,.1030,.0973));
        v+=dot(v,v.yzx+33.33);
        vec3 pick=fract((v.xxy+v.yzz)*v.zyx);
        vec2 uv0=(floor(pick.xy*4.)+fract(grid))*.25;
        vec3 paint=textureGrad(rooms,uv0,dFdx(grid)*.25,dFdy(grid)*.25).rgb;
        float glow=smoothstep(.17,.36,paint.r);
        float farView=smoothstep(.58,1.55,max(fwidth(grid.x),fwidth(grid.y)));
        float lamp=mix(.17+1.16*pick.z*pick.z,.50,farView);
        vec3 c=paint*mix(vec3(.70,.85,1.12)*light,vec3(lamp),glow);
        gl_FragColor=vec4(c,1.);
      }`
  });
}

// Split by location for frustum culling. Only the current slice retains CPU
// scratch arrays. Quantised normals and window coordinates avoid float copies.
class Batch {
  constructor(material,hidden,put,solid) {
    this.material=material; this.hidden=hidden; this.put=put;
    this.solid=solid; this.pos=[]; this.normal=[]; this.uv=[]; this.info=[]; this.indices=[];
  }
  vertex(x,y,z,nx,ny,nz,u,v,info) {
    this.pos.push(x,y,z);
    this.normal.push(Math.round(nx*127),Math.round(ny*127),Math.round(nz*127));
    if(this.material===facade) {
      this.uv.push(Math.round(u*64),Math.round(v*64));
      this.info.push(info[0],info[1],info[2],info[3]);
    } else if(!this.solid) this.uv.push(u+(info[0]%16)*64,v+(info[0]>>4)*64);
  }
  quad(a,b,base,topA,topB,width,ya,yb,info) {
    const i=this.pos.length/3, x=b[0]-a[0], z=b[1]-a[1], inv=1/Math.hypot(x,z);
    const nx=-z*inv,nz=x*inv;
    this.vertex(a[0],base,a[1],nx,0,nz,0,0,info);
    this.vertex(b[0],base,b[1],nx,0,nz,width,0,info);
    this.vertex(b[0],topB,b[1],nx,0,nz,width,yb,info);
    this.vertex(a[0],topA,a[1],nx,0,nz,0,ya,info);
    this.indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  roof(rings,top,topAt) {
    const pts=rings.map(r=>r.map(p=>new THREE.Vector2(...p)));
    const tri=THREE.ShapeUtils.triangulateShape(pts[0],pts.slice(1));
    const start=this.pos.length/3;
    for(const r of pts)for(const p of r)this.vertex(p.x,topAt?topAt(p.x,p.y):top,p.y,0,1,0);
    for(const [a,b,c] of tri)this.indices.push(start+a,start+c,start+b);
  }
  flush(){
    if(!this.indices.length)return;
    const g=new THREE.BufferGeometry();
    g.setIndex(new THREE.Uint16BufferAttribute(this.indices,1));
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.pos,3));
    g.setAttribute('normal',new THREE.Int8BufferAttribute(this.normal,3,true));
    if(this.info.length) {
      g.setAttribute('building',new THREE.Uint8BufferAttribute(this.info,4));
      g.setAttribute('uv',new THREE.Uint16BufferAttribute(this.uv,2));
    } else if(this.uv.length) g.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));
    const mesh=this.put(new THREE.Mesh(g,this.material),0,0,0);
    mesh.userData.hideInIllustration=this.hidden;
    mesh.userData.noMerge=true;
    this.pos=[]; this.normal=[]; this.uv=[]; this.info=[]; this.indices=[];
  }
}

function family(p,seed) {
  if(p.heightMeters<15)return 0;
  if(/公寓|住宅|小区|家园|花园|幢|栋/.test(p.name)||/apartments|residential/.test(p.kind))return 1;
  if(/宾馆|酒店|凯悦/.test(p.name))return 4;
  if(p.heightMeters>=134||p.kind==='commercial'||/金融|中心|国际|广场|商务|大厦/.test(p.name))return 2+seed%2;
  if(p.style===4)return seed%5===0?1:2+seed%2;
  if(p.heightMeters>=55&&seed%8<3)return 2+seed%3;
  return 1;
}

// The central machinery core stays inside the surveyed polygon and under
// the original highest point. Skip courtyards and thin/concave footprint edges.
function crown(ring,x,z,seed) {
  let radius=Infinity,angle=0,longest=0;
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1];
    const len=Math.hypot(dx,dz);if(len<.01)continue;
    const dist=(dx*(z-a[1])-dz*(x-a[0]))/len;
    if(dist>-.98)return null;
    radius=Math.min(radius,-dist);
    if(len>longest){longest=len;angle=Math.atan2(dz,dx);}
  }
  if(!longest)return null;
  const u=Math.cos(angle),v=Math.sin(angle);
  function rect(w,d,shift=0){
    return [[-1,-1],[-1,1],[1,1],[1,-1]].map(([a,b])=>[x+u*(w*a+shift)-v*d*b,z+v*(w*a+shift)+u*d*b]);
  }
  const w=Math.min(radius*(.56+.043*(seed%6)),5.3);
  return {w,rect};
}

export function skyline(put,mat) {
  const solid=mat('#353e4a',{side:THREE.DoubleSide,roughness:.48,metalness:.18});
  const batches=new Map(), tiles=new Map();
  function get(m,hidden,tile) {
    const key=m.uuid+'|'+Number(hidden)+'|'+tile;
    if(!batches.has(key))batches.set(key,new Batch(m,hidden,put,m===solid));
    const b=batches.get(key);
    if(b.pos.length>3*56000)b.flush();
    return b;
  }
  function add(p,hidden=false,paint=null) {
    const tile=Math.floor((p.x+650)/640)+4*Math.floor((p.z+520)/650);
    const key=tile*2+Number(hidden);
    if(!tiles.has(key))tiles.set(key,{hidden,tile,records:[]});
    tiles.get(key).records.push([p,paint]);
  }
  function emit(p,paint,hidden,tile) {
    const {rings,base,bottom,top,x,z}=p, ring=rings[0];
    const wall=get(paint||facade,hidden,paint?0:tile), deck=get(solid,hidden,tile);
    const seed=Math.imul(p.seed^((p.seed<<13)>>>0),0x9e3779b1)>>>24;
    const type=family(p,seed);
    const kit=!paint&&(!p.detailed||p.core)&&rings.length===1&&p.heightMeters>32&&seed%8!==0
      ? crown(ring,x,z,seed) : null;
    // Waterfront parapets use the recorded eave. District towers already have
    // a 1.3 unit rooftop allowance in their original navigation envelope.
    const raised=p.core&&p.detailed;
    const crownH=kit?Math.min((top-base)*.105,kit.w*(.34+.13*(seed%5)),raised?1.25:3.9):0;
    const eave=raised?top:top-crownH;
    const highest=eave+crownH;
    const count=p.corridor?.levels||p.floors||Math.max(1,Math.round((top-base)/1.155));
    const floors=Math.max(1,count-Math.round((top-eave)/1.155));
    const pitch=(eave-base)/floors;
    const bay=p.detailed?(p.style===4?1.18:1.05):[1.11,1.08,.84,.93,1.23][type];
    const line=[seed,type,floors,0];
    for(const r of rings)for(let i=0;i<r.length;i++){
      const a=r[i],b=r[(i+1)%r.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if(len<.015)continue;
      const aY=p.roofProfile?p.topAt(...a):eave,bY=p.roofProfile?p.topAt(...b):eave;
      const cols=line[3]=Math.max(1,Math.round(len/bay));
      const scale=paint ? .25 : 1;
      wall.quad(a,b,base,aY,bY,cols*scale,(aY-base)/pitch*scale,(bY-base)/pitch*scale,line);
      if(base-bottom>.03)deck.quad(a,b,bottom,base,base);
    }
    deck.roof(rings,eave,p.roofProfile?p.topAt:null);
    if(!kit)return;
    function cap(foot,low,high,kind){
      for(let i=0;i<4;i++)wall.quad(foot[i],foot[(i+1)%4],low,high,high,1,1,1,[seed,kind,1,1]);
      deck.roof([foot],high);
    }
    const {rect,w}=kit;
    const stepped=crownH>1.08&&seed%4!==0;
    const ledge=stepped?eave+crownH*.58:highest;
    cap(rect(w,w*.63),eave,ledge,seed%4===2?6:5);
    if(stepped){
      cap(rect(w*.52,w*.42,-w*.18),ledge,highest,seed%5===0?6:5);
      if(seed%3===0)cap(rect(w*.134,w*.33,w*.68),ledge,ledge+crownH*.18,5);
    }
  }
  function flush(){
    for(const {hidden,tile,records} of tiles.values()){
      for(const [p,paint] of records)emit(p,paint,hidden,tile);
      // Retain small historical batches across tiles to avoid extra draws.
      for(const batch of batches.values())if(batch.solid||batch.material===facade)batch.flush();
    }
    for(const batch of batches.values())batch.flush();
    batches.clear();tiles.clear();
  }
  return {add,flush};
}
