import {inside} from './geography.js';
import {apartmentZone,gardenHouse} from './jiangbei-homes.js';
import {sunlight,day,gold} from './sun.js';
import {buildingPlot} from './city-map.js';
import {glazing,urbanGlass} from './glazing.js';
import {outlineBook,surveyCode,roofsFromSurvey} from './outline-book.js';
import {Walls,facadeVertex,quad} from './facade-quads.js';
import {releaseScratch} from './scratch.js';
import {gridPosition} from './grid-position.js';
import * as THREE from 'three';

// Coordinates are measured in window bays and storeys, not a repeated tile.
// A single material covers commercial curtain walls, flats, hotels and roof plant.
const facade = new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  uniforms:{...sunlight},vertexShader:facadeVertex,
  fragmentShader: `
    ${glazing}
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
      if(bay.y<0.){
        vec3 eye=normalize(viewDir);
        vec3 n=face*sign(dot(face,eye));
        vec3 p=cameraPosition-viewDir;
        vec2 joint=vec2(p.x+p.z,p.y)*vec2(.72,.95);
        vec2 b=fract(joint),grad=max(fwidth(joint),vec2(.001));
        vec2 seam=(1.-smoothstep(vec2(.0),.012+grad,min(b,1.-b)))*(1.-smoothstep(vec2(.05),vec2(.42),grad));
        float k=.61+.31*dot(n,vec3(-.45,.82,.33));
        float shine=pow(1.-clamp(dot(eye,n),0.,1.),4.);
        vec3 stone=vec3(.010,.016,.025)*k+vec3(.003,.008,.012)*shine;
        if(day>.5)stone=vec3(.272,.257,.228)*(.87+.14*k)+shine*.042;
        float blot=.923+.117*hash(floor(joint));
        stone*=blot*(1.-.33*max(seam.x,seam.y));
        gl_FragColor=vec4(stone,1.);return;
      }
      float seed=info.x, type=info.y, floors=info.z, width=info.w;
      bool shop=type>=10.;bool domestic=type>=8.;if(domestic)type-=shop?10.:8.;
      bool terracotta=type==7.;
      if(terracotta)type=1.;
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
      ${urbanGlass}
      vec3 warm=vec3(1.,.51,.16), silver=vec3(.48,.76,1.);
      vec3 accent=mix(warm,silver,step(.59,scheme));
      if(scheme>.91)accent=vec3(.21,.74,1.);
      else if(scheme<.14)accent=vec3(1.,.31,.19);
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
      if(terracotta)wall=mix(vec3(.064,.027,.017),vec3(.122,.095,.076),band(f.y-.15,.058,fw.y));
      wall*=.67+.55*up+.23*plane-.19*balcony;
      wall+=vec3(.019,.023,.027)*pillar*vertical;
      wall*=1.-strip*(.24+.32*housing)*detail;
      float sheen=.54+.23*sin(dot(view.xz,vec2(31.,19.))+side*8.)+.17*plane;
      vec3 glass=sky*(.15+.22*plane+(.37+.90*fres)*sheen*office);
      glass+=vec3(.032,.020,.013)*max(.0,view.y)*sheen;
      // Broken vertical reflections from neighbouring lit towers.
      float reflected=hash(vec2(floor(bay.x*1.5+view.x*2.),wallKey));
      glass+=office*vec3(.022,.033,.045)*smoothstep(.72,1.,reflected)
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
      float density=.089+.238*id+.056*hotel;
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
      // Interior partitions are viewed through a recessed pane. The far
      // wall shifts relative to the fixed frame as the camera passes by.
      vec2 across=vec2(dot(view.xz,vec2(face.z,-face.x)),view.y);
      vec2 back=f-.18*across/max(.37,abs(dot(face,view)));
      float alcove=smoothstep(.22,.46,max(abs(back.x-.5),abs(back.y-.5)));
      float shelf=band(back.y-.287,.085,fw.y)*step(.38,shutter)*step(.26,back.x);
      intensity*=1.-.48*alcove-.33*shelf;
      vec3 lit=bulb*dim*on*mix(.89,intensity,detail);
      lit=mix(lit,mix(vec3(.84,.60,.37),vec3(.68,.70,.69),office)*density*.321,tiny);
      lit+=lobby*warm*(.026+.18*group)*(.24+.76*step(.38,room));
      // Broad ribbons in the glazing follow the reflected view vector.
      vec3 reflectedRay=reflect(-view,face);
      float tower=hash(vec2(floor(dot(reflectedRay.xz,vec2(44.,57.))),seed));
      float glowBand=smoothstep(.73,.99,tower)*(1.-smoothstep(-.16,.49,reflectedRay.y));
      glass+=office*glowBand*mix(vec3(.046,.028,.012),vec3(.013,.046,.075),id);
      glass+=vec3(.003,.009,.017)*office*smoothstep(-.12,.51,reflectedRay.y);
      vec3 c=mix(wall,glass+lit,pane);
      c+=vec3(.016,.017,.019)*band(f.y-.204,.025,fw.y)*detail*housing;
      c*=1.-balcony*.48*detail*band(f.y-.338,.09,fw.y);
      c*=1.-plant*.49;
      float crown=band(roofDist-.29,.053,fw.y);
      float lightwell=band(endDist-.092,.039,fw.x)*smoothstep(.2,.90,up);
      float cornice=step(.66,id)*tall+office*.36+hotel*.29;
      c+=accent*(crown*cornice*.61+lightwell*(vertical*.49+.17*hotel));
      c+=accent*office*step(.58,scheme)*.13*band(bay.y-2.13,.066,fw.y);
      c+=accent*tall*max(0.,1.-roofDist*.36)*.031*cornice;
      float fins=band(fract((bay.x+.06)/5.)-.012,.009,fw.x*.2);
      float crest=step(.64,id)*office*tall;
      c+=crest*accent*(.36*fins*up+.52*band(roofDist-.52,.038,fw.y));
      // Broader rooftop lighting survives at one-pixel tower widths. The
      // original windows are retained below, with a clustered floor rhythm.
      float roofRibbon=1.-smoothstep(.15,.54+fw.y,abs(roofDist-.41));
      c+=accent*roofRibbon*(.076+.27*cornice)*max(tall,office*.5);
      c+=accent*office*tall*lightwell*.28;
      c+=accent*office*step(.72,id)*smoothstep(.18,.74,group)*.052*plant;
      c+=mix(vec3(.58,.231,.069),silver,id)*tall*step(.61,id)*.074*smoothstep(.6,1.,up)*fins;
      c+=mix(vec3(.047,.021,.008),vec3(.009,.042,.053),scheme)*max(0.,1.-bay.y*.19)*(.36+.66*plane);
      if(domestic){
        float frame=band(abs(f.x-.5)-ww,.012,fw.x)+band(abs(f.y-.523)-wh,.011,fw.y);
        c*=1.-detail*.32*min(1.,frame);
        float door=shop?1.-step(1.,bay.y):0.;
        float open=step(.51,group);
        c*=1.-detail*door*(1.-open)*.68;
        c+=door*mix(vec3(.095,.037,.014),vec3(.018,.047,.069),id)*band(f.y-.839,.07,fw.y);
        c+=door*open*vec3(.67,.34,.143)*band(f.y-.751,.017,fw.y);
        c+=detail*door*(1.-open)*vec3(.013,.012,.011)*band(fract(f.y*26.)-.5,.193,fw.y*26.);
      }
      c*=mix(.76,1.07,smoothstep(.0,.67,up));
      gl_FragColor=vec4(max(c,vec3(.001)),1.);
    }`
});

// These are Earcut's diagonals and winding for both orientations of
// triangles and strictly convex quads, before exchanging y and z.
// Concavity, repeated vertices, holes and larger polygons use Earcut.
const triCCW=[1,2,0],triCW=[1,0,2],quadCCW=[2,3,0,0,1,2],quadCW=[1,0,3,3,2,1];
export function simpleCap(ring){
  const n=ring.length;
  if(n!==3&&n!==4)return null;
  let sign;
  for(let i=0;i<n;i++){
    const a=ring[i],b=ring[(i+1)%n],c=ring[(i+2)%n];
    const turn=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    if(Math.abs(turn)<1e-10||(i&&sign!==(turn>0)))return null;
    sign=turn>0;
  }
  return n===3?(sign?triCCW:triCW):(sign?quadCCW:quadCW);
}

// Each tile is finished before starting the next. Reuse the same
// double precision scratch until gridPosition snaps the finished roof.
class Deck {
  constructor(material,put) {
    this.material=material;this.put=put;
    this.pos=new Float64Array(3072);this.indices=new Uint16Array(6144);
    this.count=0;this.length=0;this.scratch=[];
  }
  reserve(n,indices){
    if(this.count+n>65535)throw new Error('Roof batch exceeds uint16 range');
    const words=3*(this.count+n);
    if(words>this.pos.length){
      const p=new Float64Array(Math.max(this.pos.length*2,words));
      p.set(this.pos);releaseScratch(this.pos);this.pos=p;
    }
    if(this.length+indices>this.indices.length){
      const k=new Uint16Array(Math.max(this.indices.length*2,this.length+indices));
      k.set(this.indices);releaseScratch(this.indices);this.indices=k;
    }
  }
  vertex(x,y,z){
    const i=this.count++*3;
    this.pos[i]=x;this.pos[i+1]=y;this.pos[i+2]=z;
  }
  triangle(a,b,c){
    this.indices[this.length++]=a;this.indices[this.length++]=b;this.indices[this.length++]=c;
  }
  foundation(ring,base,bottom,steps){
    const start=this.count;
    this.reserve(2*ring.length,6*ring.length);
    for(let i=0;i<ring.length;i++){
      const a=ring[i],j=start+2*i,k=start+2*((i+1)%ring.length);
      this.vertex(a[0],steps?steps[i]*.01:bottom,a[1]);this.vertex(a[0],base,a[1]);
      this.triangle(j,k,k+1);this.triangle(j,k+1,j+1);
    }
  }
  roof(rings,top,topAt) {
    const start=this.count,r=rings[0],cap=rings.length===1&&simpleCap(r);
    if(cap){
      this.reserve(r.length,cap.length);
      for(let j=0;j<r.length;j++){
        const p=r[j];
        this.vertex(p[0],topAt?topAt(p[0],p[1]):top,p[1]);
      }
      for(let i=0;i<cap.length;i+=3)this.triangle(start+cap[i],start+cap[i+2],start+cap[i+1]);
      return;
    }
    const pool=this.scratch,pts=[];
    let n=0;
    for(let i=0;i<rings.length;i++){
      const contour=[],ring=rings[i];
      for(let j=0;j<ring.length;j++){
        const q=pool[n]??=new THREE.Vector2(),p=ring[j];
        contour.push(q.set(p[0],p[1]));n++;
      }
      pts.push(contour);
    }
    const tri=THREE.ShapeUtils.triangulateShape(pts[0],pts.slice(1));
    this.reserve(n,tri.length*3);
    for(let i=0;i<pts.length;i++)for(let j=0;j<pts[i].length;j++){
      const p=pts[i][j];
      this.vertex(p.x,topAt?topAt(p.x,p.y):top,p.y);
    }
    for(let i=0;i<tri.length;i++){
      const f=tri[i];
      this.triangle(start+f[0],start+f[2],start+f[1]);
    }
  }
  flush(){
    if(!this.length)return;
    const g=new THREE.BufferGeometry();
    g.setIndex(new THREE.BufferAttribute(this.indices.slice(0,this.length),1));
    const {center,scale}=gridPosition(g,this.pos.subarray(0,this.count*3),128);
    const mesh=this.put(new THREE.Mesh(g,this.material),...center);
    mesh.scale.setScalar(scale);
    mesh.userData.hideInIllustration=this.hidden;
    mesh.userData.noMerge=true;
    this.count=0;this.length=0;
  }
  discard(){
    releaseScratch(this.pos);releaseScratch(this.indices);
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
function crown(ring,x,z,seed,apartment=false) {
  let radius=Infinity,angle=0,longest=0;
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1];
    const len=Math.hypot(dx,dz);if(len<.01)continue;
    const dist=(dx*(z-a[1])-dz*(x-a[0]))/len;
    if(!apartment){
      if(dist>-.98)return null;
      radius=Math.min(radius,-dist);
    }
    if(len>longest){longest=len;angle=Math.atan2(dz,dx);}
  }
  if(!longest)return null;
  // These slab towers often have a re-entrant stair core. A clearance
  // disk stays inside the actual polygon even when a straight supporting
  // line passes through it. Check a small grid only on the two parcels.
  if(apartment){
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
    for(const [u,v] of ring){
      x0=Math.min(x0,u);x1=Math.max(x1,u);z0=Math.min(z0,v);z1=Math.max(z1,v);
    }
    radius=0;
    for(let i=1;i<12;i++)for(let j=1;j<12;j++){
      const a=x0+(x1-x0)*i/12,b=z0+(z1-z0)*j/12;
      if(!inside(ring,a,b))continue;
      let d=Infinity;
      for(let m=0;m<ring.length;m++){
        const [u,v]=ring[m],[U,V]=ring[(m+1)%ring.length],s=U-u,t=V-v;
        const f=Math.max(0,Math.min(1,((a-u)*s+(b-v)*t)/Math.max(1e-8,s*s+t*t)));
        d=Math.min(d,(a-u-s*f)**2+(b-v-t*f)**2);
      }
      if(d>radius){radius=d;x=a;z=b;}
    }
    radius=Math.sqrt(radius);
    if(radius<.98)return null;
  }
  const u=Math.cos(angle),v=Math.sin(angle);
  const point=(a,b)=>[x+u*a-v*b,z+v*a+u*b];
  function rect(w,d,a=0,b=0){
    return [point(a-w,b-d),point(a-w,b+d),point(a+w,b+d),point(a+w,b-d)];
  }
  const w=Math.min(radius*(.56+.043*(seed%6)),5.3);
  return {w,rect,point};
}

export function skylineTile(p){
  return Math.floor((p.x+650)/345)+8*Math.floor((p.z+520)/348);
}
export function skyline(put,mat,housing=false) {
  const solid=new THREE.ShaderMaterial({
    side:THREE.DoubleSide,
    uniforms:{day},vertexShader:`
#ifdef CORNER_BOOK
    ${surveyCode}
    ${roofsFromSurvey}
#endif
    varying vec3 p;void main(){
#ifdef CORNER_BOOK
      vec3 at=roofPoint();
#else
      vec3 at=position;
#endif
      p=(modelMatrix*vec4(at,1.)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(at,1.);
    }`,
    fragmentShader:`uniform float day;varying vec3 p;void main(){
      vec3 n=normalize(cross(dFdx(p),dFdy(p)));
      vec3 v=normalize(cameraPosition-p);
      vec2 q=(abs(n.y)>.5?p.xz:vec2(p.x+p.z,p.y))*vec2(.72,.95);
      vec2 f=min(fract(q),1.-fract(q));
      vec2 fw=max(fwidth(q),vec2(.001));
      vec2 seam=(1.-smoothstep(vec2(.0),.012+fw,f))*(1.-smoothstep(vec2(.05),vec2(.42),fw));
      float light=.61+.31*dot(n,vec3(-.45,.82,.33));
      float sheen=pow(1.-clamp(dot(v,n),0.,1.),4.);
      vec3 c=vec3(.010,.016,.025)*light+vec3(.003,.008,.012)*sheen;
      if(day>.5)c=mix(vec3(.272,.257,.228),vec3(.139,.156,.164),step(.5,n.y))*(.87+.14*light)+sheen*.042;
      c*=1.-.33*max(seam.x,seam.y);
      if(n.y>.94){
        // Per-roof mineral tint, expansion joints, rain patches and
        // maintenance strips. Filter out narrow channels at distance.
        float lot=fract(floor(p.y*4.+.065)*.618034);
        vec2 r=mat2(.186,-.069,.069,.186)*p.xz+lot*.63;
        vec2 df=max(fwidth(r),.001);
        vec2 edge=abs(fract(r)-.5);
        vec2 join=(1.-smoothstep(vec2(.0),.009+df,.5-edge))*(1.-smoothstep(.045,.43,df));
        vec2 s=floor(r)+lot;
        float patina=fract(83.83*fract(dot(s,vec2(.0772,.1053)))*fract(dot(s.yx,vec2(.1357,.0612))));
        float grit=(patina-.5)*(1.-smoothstep(.039,.352,max(df.x,df.y)));
        c*=mix(vec3(.782,.817,.872),vec3(1.653,1.462,1.201),lot)*(.923+.414*grit);
        c*=1.-.29*max(join.x,join.y);
      }
      gl_FragColor=vec4(c,1.);
    }`
  });
  const book=outlineBook(put,facade,solid,quad),caps=new Deck(solid,put);
  const batches=new Map(),tiles=new Map(),deck=new Deck(solid,put);
  function get(m,hidden,tile) {
    const key=m.uuid+'|'+Number(hidden)+'|'+tile;
    if(!batches.has(key))batches.set(key,new Walls(m,hidden,put));
    return batches.get(key);
  }
  function add(p,hidden=false,paint=null,outline) {
    buildingPlot(p,outline);const tile=skylineTile(p);
    const key=tile*2+Number(hidden);
    if(!tiles.has(key))tiles.set(key,{hidden,tile,records:[]});
    tiles.get(key).records.push(p,paint);
  }
  function emit(p,paint,hidden,tile) {
    const {rings,base,bottom,top,x,z}=p, ring=rings[0];
    const wall=get(paint?.material??facade,hidden,tile);
    if(deck.count>56000)deck.flush();
    const seed=Math.imul(p.seed^((p.seed<<13)>>>0),0x9e3779b1)>>>24;
    const apartment=housing&&!paint&&!p.core&&!p.roofProfile&&p.heightMeters>30&&apartmentZone(x,z);
    const type=apartment?1:family(p,seed);
    const garden=gardenHouse(x,z)&&p.heightMeters<19;
    const home=!apartment&&housing&&!paint&&(!p.detailed||garden)&&!p.core&&!p.roofProfile&&type<=1&&p.heightMeters>=7&&p.heightMeters<=31;
    const attic=home&&p.heightMeters>=10&&seed%6!==1;
    const kit=!paint&&(apartment||garden||!p.detailed||p.core)&&rings.length===1&&(apartment||attic||p.heightMeters>32&&seed%8!==0)
      ? crown(ring,x,z,seed,apartment) : null;
    // Waterfront parapets use the recorded eave. District towers already have
    // a 1.3 unit rooftop allowance in their original navigation envelope.
    const raised=p.core&&p.detailed;
    const crownH=kit?attic?Math.min(.657,(top-base)*.131,kit.w*.617)
      :Math.min((top-base)*.105,kit.w*(.34+.13*(seed%5)),raised?1.25:3.9):0;
    const eave=raised?top:top-crownH;
    const highest=eave+crownH;
    const guild=p.zone==='huguang';
    const count=guild?1+Number(p.heightMeters>5):p.corridor?.levels||p.floors||Math.max(1,Math.round((top-base)/1.155));
    const floors=Math.max(1,count-(attic?0:Math.round((top-eave)/1.155)));
    const pitch=(eave-base)/floors;
    // Match the measured street-front window frames in corridor-frontages.
    const style=paint?.style;
    const bay=guild?1.157:p.corridor?(style===6?1.18:style===10?1.38:style===9?1.16:style===11?2.1:1.4):p.detailed?(p.style===4?1.18:1.05):[1.11,1.08,.84,.93,1.23][type];
    const dressed=apartment||home&&!p.brick&&floors>=2&&floors<=10;
    const line=[seed,p.brick?7:paint?.style??(dressed?type+8:type),floors];
    const combine=!p.stepped&&(!paint||guild)&&!p.roofProfile&&base-bottom>.03;
    const shared=!paint&&!p.core&&!p.roofProfile&&
      book.add(caps,rings,base,eave,combine?bottom:base,bay,line,dressed&&housing);
    if(!shared)for(const r of rings)for(let i=0;i<r.length;i++){
      const a=r[i],b=r[(i+1)%r.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if(len<.015)continue;
      const aY=p.roofProfile?p.topAt(...a):eave,bY=p.roofProfile?p.topAt(...b):eave;
      const cols=Math.max(1,Math.round(len/bay));
      wall.quad(a,b,base,aY,bY,cols,(aY-base)/pitch,(bY-base)/pitch,line,combine?bottom:base);

    }
    if(!combine&&base-bottom>.03)for(const r of rings)deck.foundation(r,base,bottom,p.stepped);
    if(!shared)deck.roof(rings,eave,p.roofProfile?p.topAt:null);
    // Place service cores over the eight taller corridor buildings.
    // Retain all window courses and the surveyed parapet height. A
    // clearance disk avoids bridging a re-entrant wall or courtyard.
    const plant=p.corridor&&p.heightMeters>=77&&rings.length===1&&!p.roofProfile
      ?crown(ring,x,z,seed,true):null;
    if(!kit&&!plant)return;
    const panel=plant?get(facade,hidden,tile):wall;
    function cap(foot,low,high,kind){
      if(shared&&book.add(caps,[foot],low,high,low,Infinity,[seed,kind,1]))return;
      for(let i=0;i<foot.length;i++)panel.quad(foot[i],foot[(i+1)%foot.length],low,high,high,1,1,1,[seed,kind,1,1]);
      deck.roof([foot],high);
    }
    if(plant){
      const {w,rect,point}=plant;
      const level=top+Math.min(w*.373,1.196);
      cap(rect(w*.833,w*.409,0,-w*.205),top,level,5);
      cap(rect(w*.364,w*.39,-w*.164,-w*.205),level,level+.453,6);
      for(const dir of [-1,1]){
        const u=w*.431*dir,v=w*.497;
        cap(rect(w*.324,w*.173,u,v),top,top+.353,5);
        for(const side of [-1,1]){
          const ring=[];
          for(let j=0;j<8;j++){
            const a=j*Math.PI*.25;
            ring.push(point(u+w*(side*.151+.121*Math.sin(a)),v+w*.121*Math.cos(a)));
          }
          cap(ring,top+.353,top+.477,5);
        }
      }
      return;
    }
    const {rect,w}=kit;
    if(attic){
       const unit=Math.min(1.82,w);
       cap(rect(unit*.68,unit*.49,-unit*.20),eave,highest,5);
       if(seed%3&&w>.72)cap(rect(unit*.18,unit*.39,unit*.79),eave,eave+crownH*.54,5);
       return;
    }
    const stepped=apartment||crownH>1.08&&seed%4!==0;
    const ledge=stepped?eave+crownH*.58:highest;
    cap(rect(w,w*.63),eave,ledge,seed%4===2?6:5);
    if(stepped){
      cap(rect(w*.52,w*.42,-w*.18),ledge,highest,seed%5===0?6:5);
      if(seed%3===0)cap(rect(w*.134,w*.33,w*.68),ledge,ledge+crownH*.18,5);
    }
  }
  function flush(){
    for(const {hidden,tile,records} of tiles.values()){
      caps.hidden=deck.hidden=hidden;
      for(let i=0;i<records.length;i+=2)emit(records[i],records[i+1],hidden,tile);
      for(const batch of batches.values())batch.flush();
      book.flush(caps);deck.flush();
      batches.clear();
    }
    tiles.clear();
  }
  return {add,flush,finish(){flush();book.finish();caps.discard();deck.discard();}};
}
