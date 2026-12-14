import * as T from 'three';
import {buildingPlot} from './city-map.js';
import {seats} from './quay.js';
import {centralGrade} from './central-grade.js';
import {sunlight} from './sun.js';
import {plan,at,across,cx,cz,turn,angle,grade,viewLevel,crown,wfcLift,lift,door,here,windowSeat,watch} from './wfc-plan.js';
import {cladding,extent,straight,head} from './wfc-skin.js';

const halves=[-1,1],upperLobby=grade+2.053;
const octagon=halves.flatMap((_,j)=>[2*j,2*j+1].flatMap(i=>[turn(i,-straight,extent),turn(i,straight,extent)]));
const rect=(a,b,s,t)=>[plan(a,s),plan(b,s),plan(b,t),plan(a,t)];
function palette({mat}){
 const lit=(base,emissive,emissiveIntensity)=>mat(base,{emissive,emissiveIntensity});
 return {
   shell:lit('#bea78f','#ffcf98',.136),walnut:lit('#683b25','#d47d49',.109),
   bronze:lit('#b1804c','#ffc686',.145),basalt:lit('#272b33','#493e48',.132),
   steel:mat('#52616b',{metalness:.52,roughness:.32}),shine:lit('#b6ccda','#abddfd',.492),
   brass:lit('#eed8ab','#ffbf72',1.73),pearl:lit('#edf8ff','#dceeff',2.172),
   glass:lit('#203644','#c6d8db',.08)
 };
}
const panelStyle={bg:'#202530',fg:'#fbd79e'};
function segment({box},a,b,lo,hi,depth,m,off=0){
 const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);
 box(L+.008,hi-lo,depth,m,a[0]+dx*.5-dz/L*off,(hi+lo)*.5,a[1]+dz*.5+dx/L*off,Math.atan2(-dz,dx));
}
function cut(a,b,v){
 const [u0,v0]=across(a),[u1,v1]=across(b);
 return plan(u0+(u1-u0)*(v-v0)/(v1-v0),v);
}
function baseWalls(kit,list,bottom,surface){
 for(const ring of list){
   kit.district.polygon([ring],bottom,upperLobby);
   for(const [j,p] of ring.entries())segment(kit,p,ring[(j+1)%ring.length],bottom,upperLobby,.062,surface);
 }
}

// The mapped C-shaped commercial parcel shares two sides with the tower.
// Split the lower storey and carry the upper floors over the foyer.
export function buildGallery(kit,p,fabric){
 const {district,box,panel}=kit;
 const {steel,glass,bronze,brass,basalt}=palette(kit);
 const r=p.rings[0],top=grade+13.41;
 const outline=district.polygon(p.rings,upperLobby,top);
 fabric.add({...p,base:upperLobby,bottom:upperLobby,top,style:4,heightMeters:38.31,
   floors:7,detailed:true,core:false},false,null,outline);
 const lead=v=>cut(r[0],r[1],v),back=v=>cut(r[6],r[7],v);
 baseWalls(kit,[
   [lead(-door),...r.slice(1,7),back(-door)],
   [r[0],lead(door),back(door),...r.slice(7)]
 ],p.bottom,glass);
 for(let i=0;i<r.length;i++){
   if(i>=5&&i<=7)continue;
   const a=r[i],b=r[(i+1)%r.length];
   for(const [h,t,d,m] of [[2.115,.253,.21,basalt],[2.236,.047,.262,brass],[5.32,.3,.215,steel],
     [9.92,.19,.199,steel],[13.22,.324,.224,bronze],[13.392,.055,.251,brass]])
      segment(kit,a,b,grade+h-t*.5,grade+h+t*.5,d,m);
 }
 const a=Math.atan2(r[0][0]-r[1][0],r[0][1]-r[1][1]);
 for(const sign of halves){
   const length=sign<0?10.07:13.074;
   for(let v=1.54;v<length;v+=.732){
     const [x,z]=lead(v*sign);
     const y=p.bottom,upper=grade+5.37;
     box(.146,upper-y,.093,bronze,x,(upper+y)*.5,z,a);
   }
   const v=sign*(length+1.67)*.5;
   const [x,z]=lead(v);
   const w=length-1.66;
   box(.237,.55,w,basalt,x,grade+1.736,z,a);
   panel(sign<0?'环球金融中心':'会 仙 楼',x+.132*Math.cos(a),grade+1.74,z-.132*Math.sin(a),3.741,.519,
     {...panelStyle,angle:a+Math.PI/2,subtitle:sign<0?'WORLD  FINANCIAL  CENTER':'SKY  GALLERY   /   74F'});
 }
}

// One material for both polished floors. The skylight near each facet,
// warm reflected ceiling coves and stone joints follow the room geometry.
function paving(kit){
 const positions=[],indices=[];
 function tile(ring,y,hole=[]){
   const parts=[ring];if(hole.length)parts.push(hole);
   const k=positions.length/3;
   const [rim,cut=[]]=parts.map(r=>r.map(([x,z])=>{
      positions.push(x,y,z);return new T.Vector2(x,z);
   }));
   for(const face of T.ShapeUtils.triangulateShape(rim,cut.length?[cut]:[]))for(const i of face)indices.push(k+i);
 }
 tile(octagon,viewLevel,[[lift-.727,-.667],[lift-.727,.667],[lift+.727,.667],[lift+.727,-.667]]);
 tile([[2.34,-door],[11.326,-door],[11.326,door],[2.34,door]],grade);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setIndex(indices);
 const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...sunlight},vertexShader:`
 varying vec3 eye,p;
 void main(){
   p=position;
   vec4 w=modelMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*viewMatrix*w;
   eye=cameraPosition-w.xyz;
 }`,fragmentShader:`
 uniform float day,gold;
 varying vec3 eye,p;
 void main(){
   vec2 q=abs(p.xz);
   bool high=p.y>100.;
   vec2 uv=(p.xz+.013)*2.41;
   vec2 sep=abs(fract(uv+.5)-.5)/max(vec2(.001),fwidth(uv));
   float joint=1.-smoothstep(.27,1.24,min(sep.x,sep.y));
   float noise=fract(dot(floor(uv),vec2(.23617,.633)));
   float grain=sin(8.5*p.x+1.77*sin(5.1*p.z)+2.*noise);
   float pattern=sin(grain*2.6-3.6*p.z+.61*sin(22.*p.x));
   float edge=high?min(8.128-max(q.x,q.y),(13.248-q.x-q.y)*.707):1.4-q.y;
   vec3 view=normalize(eye);
   float fresnel=pow(1.-abs(view.y),3.);
   float cool=exp(-.58*abs(edge));
   vec3 surface=mix(vec3(.076,.068,.063),vec3(.36,.331,.293),day)*(.91+.05*grain+.074*noise+.018*pattern);
   surface*=1.-.217*joint;
   float trim=1.-smoothstep(.005,.016,abs(abs(edge-.835)-.047));
   float strip=1.-smoothstep(.218,.231,abs(edge-.835));
   surface=mix(surface,vec3(.024,.029,.044),strip*.844);
   surface=mix(surface,vec3(.577,.383,.164),trim*.841);
   float glow=exp(-4.7*abs(edge-.553));
   surface+=vec3(1.,.664,.321)*(.072*glow+.26*fresnel*glow);
   vec3 blue=mix(vec3(.052,.092,.136),vec3(.395,.574,.74),day);
   if(high)surface+=mix(blue,vec3(.82,.42,.19),.735*gold)*cool*(.92+1.43*fresnel);
   else surface+=vec3(1.,.623,.344)*(.126*cool+.14*fresnel);
   gl_FragColor=vec4(surface*(.47+.53*smoothstep(.0,.421,edge)),1.);
 }`});
 const mesh=kit.put(new T.Mesh(g,m),cx,0,cz,0,angle);
 mesh.userData.noMerge=true;
}
function room({box,district,panel},h){
 const bar=(u,y,v,w,l,d,m)=>box(w,l,d,m,...at(u,h+y,v),angle);
 const solid=(x,z,w,d,height,start=0)=>district.polygon([rect(x-w/2,x+w/2,z-d/2,z+d/2)],h+start,h+height);
 const text=(str,u,y,v,w,l,subtitle='',rot=1)=>panel(str,...at(u,h+y,v),w,l,{...panelStyle,subtitle,angle:angle+rot*Math.PI*.5});
 return {bar,solid,text};
}
// A curb opposite the entrance is above the cut ground. Match the
// longitudinal fall as well as the crossfall of the street, down to
// the stone joints. Feet query the same inclined plane as the renderer.
function laneRamp({put,district,beam},materials){
 const {shell,steel,bronze}=materials;
 const pt=(t,v)=>[38.158-.11*v-3.817*t,v-8.724];
 const point=(t,v)=>{
    const [u,z]=pt(t,v);return at(u,30.263-.045*v-.301*t,z);
 };
 const ends=[[0,-1.631],[0,1.49],[1,1.49],[1,-1.631]],top=ends.map(q=>point(...q));
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute([...top,...top.map(([x,y,z])=>[x,y-.379,z])].flat(),3));
 g.setIndex([0,1,2,0,2,3,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0]);g.computeVertexNormals();
 put(new T.Mesh(g,shell),0,0,0);
 district.terrain(top.map(([x,,z])=>[x,z]),(x,z)=>{
   const [u,v]=across([x,z]),f=v+8.724;
   return 30.263-.045*f-.301*(38.158-.11*f-u)/3.817;
 },true);
 for(let i=1;i<=7;i++)beam(point(i/8,-1.63),point(i/8,1.49),.013,steel);
 for(const v of [-1.547,1.407,-.127,.127])beam(point(0,v),point(1,v),.023,bronze);
}

function lobby(kit,surfaces,bottom){
 const {district,put,beam,mat}=kit;
 const {shell,walnut,bronze,basalt,brass,glass,steel}=surfaces;
 const {bar,solid,text}=room(kit,grade);
 // The street slopes across the doors. Interpolate a shallow threshold
 // in two planes and use those exact planes again for foot contact.
 const start=11.322,end=14.455,span=end-start;
 const finish=halves.map(s=>centralGrade(...plan(end,door*s))+.054);
 const h0=finish[0]-grade,h1=finish[1]-grade;
 const threshold=(x,z)=>{
    const [u,v]=across([x,z]),t=(u-start)/span,f=(v/door+1)/2;
    return grade+t*h0+Math.min(t,f)*(h1-h0);
 };
 const thresholdPoints=[at(start,grade,-door),at(end,finish[0],-door),at(end,finish[1],door),at(start,grade,door)];
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute([...thresholdPoints,...thresholdPoints.map(([x,,z])=>[x,bottom,z])].flat(),3));
 g.setIndex([0,2,1,0,3,2,0,1,5,0,5,4,3,7,6,3,6,2,1,2,6,1,6,5]);g.computeVertexNormals();
 put(new T.Mesh(g,mat('#92877c',{side:T.DoubleSide})),0,0,0);
 district.terrain(rect(start,end,-door,door),threshold,true);
 district.terrain(rect(2.336,start,-door,door),grade,true);
 bar(6.799,-.194,0,9.035,.362,door*2,basalt);
 for(const s of halves){
   bar(7.44,.908,s*1.351,7.65,1.816,.058,walnut);
   bar(7.44,.386,s*1.31,7.62,.772,.046,shell);
   for(let i=0;i<=15;i++)
     bar(3.63+i*.507,.876,s*1.284,.066,1.752,.056,i%3===0?bronze:walnut);
   for(const y of [.041,.742,1.648])bar(7.422,y,s*1.248,7.687,.033,.024,y>.8?brass:bronze);
   for(let i=0;i<3;i++){
     bar(5.18+2.087*i,1.131,s*1.242,1.227,.581,.036,glass);
     text(['  重  庆  ','  会  仙  楼  ','W F C'][i],5.18+2.087*i,1.131,s*1.214,1.097,.438,
         ['CHONGQING','SKY  GALLERY','339  M'][i],s>0?2:0);
   }
   for(let k=0;k<3;k++)bar(11.288+k*.124,.833,s*1.253,.089,1.666,.171,k===1?brass:bronze);
   bar(7.474,1.825,s*.724,7.977,.048,.093,brass);
   const x=13.112,b=threshold(...plan(x,s*1.331))-grade-.36;
   bar(x,.831+b*.5,s*1.33,.148,1.662-b,.141,bronze);
   solid(x,s*1.33,.173,.18,1.66,b);
   beam(at(11.102,grade+2.672,s*1.24),at(13.537,grade+1.679,s*1.24),.044,steel);
 }
 for(let i=0;i<=19;i++)bar(6.314+i*.388,1.761,0,.072,.128,2.663,walnut);
 bar(7.715,1.947,0,7.862,.206,2.91,basalt);
 bar(12.457,1.64,0,2.901,.12,3.497,basalt);
 bar(13.865,1.597,0,.036,.069,3.542,brass);
 bar(11.351,1.471,0,.205,.342,2.622,bronze);
 text('    会 仙 楼 观 景 台    ',11.461,1.471,0,2.577,.312,'WFC    /    74 F');
}
function liftWell(kit,surfaces){
 const {shell,steel,glass,basalt,bronze,brass}=surfaces;
 const {district}=kit;
 const {bar,text}=room(kit,grade);
 const top=viewLevel-grade;
 const cap=grade+1.796;
 for(const s of halves){
   bar(lift,(top+head)/2,s*.632,1.519,top+head,.103,basalt);
   for(const k of halves){
     bar(lift+k*.397,top/2,s*.573,.074,top,.051,steel);
     bar(lift+k*.321,top/2,s*.568,.018,top,.033,bronze);
   }
   bar(lift+.705,top/2,s*.468,.118,top,.058,bronze);
   bar(lift+.691,top/2,s*.403,.034,top,.023,brass);
 }
 bar(lift-.718,(top+head)/2,0,.083,top+head,1.367,glass);
 bar(lift+.814,(top+1.739)*.5,0,.066,top-1.729,1.376,glass);
 for(let i=1;i<73;i++){
   const y=1.74+(top-1.74)*(i-.5)/72;
   bar(lift+.764,y,0,.048,.088,1.135,i%3===0?bronze:steel);
   if(i%6===0)text((i+1)+'  F',lift+.769,y+.512,0,.706,.309,'',-1);
   else bar(lift+.748,y+.077,0,.043,.024,.371,brass);
 }
 district.polygon([rect(lift-.735,lift+.872,-.697,.697)],cap,viewLevel-.116);
 for(const h of [grade,viewLevel]){
   const {bar:part,solid,text:sign}=room(kit,h);
   for(const s of halves){
     part(lift+.067,.938,s*.983,1.453,1.876,.674,shell);
     solid(lift+.067,s*.983,1.496,.729,1.876);
     part(lift+.783,.928,s*.768,.063,1.856,.16,bronze);
     part(lift+.836,.522,s*.894,.049,.139,.063,basalt);
     part(lift+.866,.535,s*.894,.016,.036,.043,brass);
     part(lift+.813,.702,s*.537,.161,1.404,.105,bronze);
   }
   part(lift+.783,1.597,0,.17,.561,1.424,bronze);
   sign(h===grade?'会 仙 楼  ↑':'民 族 路  ↓',lift+.883,1.471,0,1.16,.251,h===grade?'74 F':'1 F');
   part(lift+.716,1.304,0,.179,.028,1.011,brass);
   solid(lift-.754,0,.077,1.341,1.986);
 }
 district.transfer(wfcLift);
}
function observation(kit,surfaces){
 const {district,put,beam}=kit;
 const {steel,basalt,walnut,bronze,brass,glass,shell}=surfaces;
 const Y=viewLevel;
 const {bar,solid,text}=room(kit,Y);
 const outline=octagon.map(q=>plan(...q));
 district.terrain(outline,Y,false,true);
 // The ceiling and the four panels around the lift are solid as well as
 // visible. The small hatch itself moves with the cabin.
 district.polygon([outline],Y+head-.039,crown);
 for(const t of [-.233,head]){
   const rim=octagon.map(([u,v])=>new T.Vector2(u,-v));
   const shape=new T.Shape(rim);
   if(t<0)shape.holes.push(new T.Path([[lift-.728,-.668],[lift+.728,-.668],[lift+.728,.668],[lift-.728,.668]].map(([u,v])=>new T.Vector2(u,v))));
   const geom=new T.ShapeGeometry(shape);
   geom.rotateX(-Math.PI/2);
   put(new T.Mesh(geom,t<0?steel:shell),cx,Y+t,cz,0,angle);
   const back=geom.clone();back.rotateX(Math.PI);
   put(new T.Mesh(back,t<0?steel:shell),cx,Y+t,cz,0,angle);
 }
 for(const [i,[x,z]] of octagon.entries()){
   const [u,v]=octagon[(i+1)%8],length=Math.hypot(u-x,v-z);
   const nx=(v-z)/length,nz=(x-u)/length;
   const side=(f,d)=>plan(x+(u-x)*f+nx*d,z+(v-z)*f+nz*d);
   const strip=(h,t,d,w,m)=>segment(kit,side(0,d),side(1,d),Y+h-.5*t,Y+h+.5*t,w,m);
   strip(-.085,.254,.036,.123,steel);
   strip(.049,.095,.041,.093,bronze);
   strip(.355,.026,.126,.024,bronze);
   strip(head-.136,.284,.087,.214,bronze);
   strip(head-.212,.154,.403,.617,basalt);
   strip(head-.282,.057,.549,.071,brass);
   strip(head-.136,.283,1.766,.135,basalt);
   const n=i%2?2:5;
   for(let j=0;j<n;j++){
     const [a,b]=side(j/n,.039);
     kit.box(.044,head,.061,steel,a,Y+head/2,b);
     const [m,p]=side((j+.5)/n,.127);
     kit.box(.023,.345,.02,bronze,m,Y+.173,p);
     const [l,o]=side((j+.5)/n,.934);
     kit.box(.079,.041,.079,brass,l,Y+head-.023,o);
   }
   district.polygon([[side(-.032,-.103),side(1.032,-.103),side(1.032,.161),side(-.032,.161)]],Y-.263,Y+head);
 }
 // The lift lobby is within the core, open towards Minzu Road.
 bar(-.412,head*.5,0,5.525,head,5.282,basalt);
 solid(-.412,0,5.546,5.35,head);
 bar(3.082,1.993,0,1.61,.403,5.286,basalt);
 for(const s of halves){
   bar(3.082,.932,s*1.952,1.625,1.888,1.377,walnut);
   solid(3.082,s*1.952,1.655,1.4,head);
   for(const y of [.092,1.58])bar(.371,y,s*2.66,7.122,.042,.038,brass);
   for(let i=0;i<44;i++)bar(-3.141+i*.163,.821,s*2.681,.062,1.418,.079,walnut);
   bar(-.282,.926,s*2.736,3.496,.791,.077,bronze);
   text(s>0?'重 庆　·　会 仙 楼':'环 球 金 融 中 心',-.282,.93,s*2.786,3.386,.691,
    'CHONGQING    /    74F',s<0?2:0);
   text('74 F',3.914,1.127,s*1.942,.866,.424);
 }
 text('会仙楼观景台',-3.191,.986,0,3.264,.694,'W F C',-1);
 for(const s of halves){
    bar(-3.193,.951,s*2.14,.089,1.902,.062,brass);
    for(let i=0;i<=6;i++){
      const t=i/6;
      beam(at(-3.273,Y+1.462,s*(1.74+.71*t)),at(-3.273,Y+.153,s*(2.554-.682*t)),.019,bronze);
    }
 }
 // Furnishings and their interaction coordinates are in the same frame.
 for(const q of [windowSeat,here(1.491,-7.153)]){
   const [u,v]=across([q.x,q.z]);
   const s=Math.sign(v);
   for(const k of halves)bar(u+.707*k,.082,v,.094,.165,.203,basalt);
   for(let k=-2;k<=2;k++)bar(u,.162,v+k*.057,1.792,.039,.052,walnut);
   bar(u,.146,v-.153*s,1.829,.043,.028,bronze);
   solid(u,v,1.78,.235,.176);
   seats.push({...q,sky:true,tower:true,yaw:angle+(s>0?-.322:Math.PI),place:'会仙楼'});
 }
 bar(2.57,.023,6.662,.267,.046,.247,basalt);
 bar(2.57,.293,6.662,.063,.549,.067,bronze);
 for(const s of halves){
    bar(2.57+s*.082,.495,6.662,.037,.142,.112,steel);
    const a=at(2.57+s*.04,Y+.563,6.584),b=at(2.61+s*.04,Y+.524,6.786);
    beam(a,b,.077,steel);
    bar(2.61+s*.04,.523,6.794,.087,.083,.034,glass);
 }
 solid(2.57,6.662,.19,.217,.583);
 seats.push({...watch,scope:true,yaw:.933,place:'会仙楼'});
}

export function buildWfc(kit,rings,bottom){
 const {district}=kit,r=rings[0],s=palette(kit);
 const main=district.polygon(rings,upperLobby,viewLevel-.108);
 buildingPlot({rings,x:cx,z:cz,heightMeters:339},main);
 const lip=v=>cut(r.at(-1),r[0],v);
 baseWalls(kit,[[...r,lip(door),plan(2.351,door),plan(2.351,-door),lip(-door)]],bottom,s.steel);
 cladding(kit,r,s);
 paving(kit);
 lobby(kit,s,bottom);
 laneRamp(kit,s);
 liftWell(kit,s);
 observation(kit,s);
}
