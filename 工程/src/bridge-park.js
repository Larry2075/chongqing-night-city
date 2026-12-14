import * as T from 'three';
import {day,sun,gold} from './sun.js';
import {streetPaint} from './asphalt.js';
import {UNIT,EAST_SCALE,NORTH_SCALE} from '../data/site-survey.js';
import {court,yaw,lanePoint,circuit,trackRadius,courseHalf,terrace,plazaLevel} from './fuxing-plan.js';
import {seats} from './quay.js';
import {streetTrees} from './plantings.js';

const B=UNIT/Math.hypot(Math.cos(yaw)*EAST_SCALE,Math.sin(yaw)*NORTH_SCALE);
const L=UNIT/Math.hypot(Math.sin(yaw)*EAST_SCALE,Math.cos(yaw)*NORTH_SCALE);

// Signed distances keep the 40 mm court markings sharp without a separate
// texture. The track, nets and both courts share a single indexed draw.
function rubber(){
 return new T.ShaderMaterial({
   uniforms:{day,sun,gold,aggregateMap:streetPaint.aggregateMap},
   side:T.DoubleSide,
   vertexShader:`attribute vec3 coord;varying vec3 local,world;
     void main(){
       world=position;local=coord;
       gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
     }`,
   fragmentShader:`varying vec3 local,world;
    uniform float day,gold;uniform vec3 sun;uniform sampler2D aggregateMap;
    float ink(float x,float w,float fuzz){return 1.-smoothstep(w-fuzz,w+fuzz,x);}
    void main(){
       vec2 p=local.xy;
       float mode=local.z;
       vec2 fw=fwidth(p);
       float edge=.0007+.44*max(fw.x,fw.y);
       vec2 texel=texture2D(aggregateMap,world.xz*.921).rg-.5;
       float lit=max(0.,sun.y);
       float ao=1.,stripe=0.;
       vec3 c;
       if(mode<.5){
         float t=abs(p.y);
         float h=abs(fract((p.x+.003)/${circuit/24.}+.5)-.5);
         float d=min(abs(t-.511),t);
         float finish=abs(p.x-${courseHalf+5.71});
         float mark=min(finish,min(abs(h-.086)*3.35+max(0.,.416-t),d));
         stripe=ink(mark,.011,min(.06,edge));
         float chevron=abs(fract((p.x+.258-1.1*abs(t-.254))/${circuit/6.}+.5)-.5)*${circuit/6.};
         stripe=max(stripe,(1.-smoothstep(.108,.134,abs(t-.254)))*ink(chevron,.043,edge));
         c=mix(vec3(.091,.263,.256),vec3(.488,.121,.071),smoothstep(.552,.59,t));
         c*=.895+.14*step(.00,p.y);
         ao=1.-.167*smoothstep(.49,.72,t);
       }else if(mode<1.5){
         vec2 v=abs(p);
         float outside=max(v.x-3.05,v.y-6.7);
         float side=min(abs(v.x-2.59),abs(v.x-3.05));
         float serving=min(abs(v.y-5.94),abs(v.y-1.98));
         float stroke=min(side,min(serving,min(abs(v.y-6.7),max(v.x,1.98-v.y))));
         stripe=ink(max(stroke,outside),.02,min(.104,edge));
         vec3 court=mix(vec3(.023,.229,.205),vec3(.032,.316,.252),.37+.392*step(1.98,v.y));
         c=mix(court,vec3(.302,.129,.098),smoothstep(.01,.054,outside));
         ao=1.-.23*exp(-v.y*1.76)*step(v.x,3.11);
       }else{
         vec2 mesh=abs(fract(p*vec2(111.,103.)+.5)-.5);
         float line=1.-smoothstep(.042,.122,min(mesh.x,mesh.y));
         if(line<.275||max(fw.x,fw.y)>.018)discard;
         c=vec3(.071,.058,.045);
       }
       c=mix(c,vec3(.876,.897,.829),.931*stripe*(1.-smoothstep(.045,.24,edge)));
       float tone=.897+.42*texel.x+.236*texel.y+.124*lit;
       float bridge=1.-smoothstep(3.2,8.2,abs(world.z-906.1-world.x*.0786));
       vec3 diff=c*ao*tone*(1.-bridge*.316);
       diff*=mix(vec3(1.),vec3(1.1,.923,.73),gold);
       float flood=exp(-length(world.xz-vec2(220.,905.2))*.076);
       gl_FragColor=vec4(mix(diff*vec3(.261,.277,.304)*(1.+flood*.94),diff,day),1.);
    }`
 });
}
export function bridgePark({put,district,civil,box,beam,mat,panel}){
 const iron=mat('#3b4241'),brass=mat('#9c7754'),wood=mat('#965f3c'),
   board=mat('#b57446'),pearl=mat('#f1edda'),concrete=mat('#a8a090'),
   grass=mat('#668340'),black=mat('#333737'),green=mat('#205952'),
   strip=mat('#ffd89b',{emissive:'#ffb864',emissiveIntensity:.93}),
   lamp=mat('#fef0c9',{emissive:'#ffe4bc',emissiveIntensity:1.82});
 const xyz=[],st=[],ix=[];
 const xz=([x,,z])=>[x,z];
 function stripFace(A,U,B,V,C,W,D,X,k){
   const i=xyz.length/3;
   xyz.push(...A,...B,...C,...D);
   st.push(...U,k,...V,k,...W,k,...X,k);
   ix.push(i,i+1,i+2,i+2,i+3,i);
 }
 const C=(u,v,h,w,l,g,m)=>box(w,g,l,m,...court(u,v,h),yaw);
 const footprint=(x,z,w,d)=>[[x-w*.5,z-d*.5],[x+w*.5,z-d*.5],[x+w*.5,z+d*.5],[x-w*.5,z+d*.5]];
 const rect=(u,v,w,l)=>footprint(u,v,w,l).map(p=>xz(court(...p)));
 const stop=(u,v,w,l,h)=>district.polygon([rect(u,v,w,l)],terrace-.24,terrace+h);
 // A closed stadium curve with explicit tangencies. Height and grade
 // agree on both sides of the start stripe, including on the inside lane.
 const loop=[];
 for(let i=0;i<2;i++){
   const base=i*circuit*.5;
   for(let j=0;j<8;j++)loop.push(base+2*courseHalf*j/8);
   for(let j=0;j<40;j++)loop.push(base+2*courseHalf+Math.PI*trackRadius*j/40);
 }
 loop.push(circuit);
 const width=.683;
 district.path(loop.map(s=>lanePoint(s)),width*2,true);
 for(let i=1;i<loop.length;i++){
   const a=loop[i-1],b=loop[i];
   const A=lanePoint(a,-width),B=lanePoint(a,width),D=lanePoint(b,-width),E=lanePoint(b,width);
   stripFace(A,[a,-width],B,[a,width],E,[b,width],D,[b,-width],0);
   // Key both edges into the bank. The surrounding lawn is a separate
   // TIN, fitted to the same plane to within the quantisation tolerance.
   for(const [l,r] of [[A,D],[B,E]]){
     const delta=[0,-.101,0],toe=p=>p.map((x,k)=>x+delta[k]);
     stripFace(l,[a,.684],r,[b,.684],toe(r),[b,.672],toe(l),[a,.672],0);
   }
 }
 // The municipal opening notice describes badminton. Keep both mapped
 // rectangles and the current court use, with a common level apron.
 const run=3.227,half=1.875;
 C(0,0,-.178,7.62,6.494,.349,iron);
 C(0,3.894,-.169,9.584,1.387,.33,concrete);
 C(0,4.727,-.127,1.86,.997,.246,concrete);
 district.terrain(rect(0,0,7.61,6.481),terrace,true);
 district.terrain(rect(0,3.975,9.585,1.563),terrace,true);
 district.terrain(rect(0,4.72,1.855,1.055),terrace,true);
 for(const u of [-half,half]){
   const X=half/B,Z=run/L;
   stripFace(court(u-half,-run),[-X,-Z],court(u+half,-run),[X,-Z],
     court(u+half,run),[X,Z],court(u-half,run),[-X,Z],1);
   const post=3.05*B;
   for(const s of [-1,1]){
     const x=u+s*post;
     C(x,0,.2715,.029,.029,.553,pearl);
     C(x,0,.063,.124,.234,.134,green);
     C(x,0,.161,.033,.033,.07,brass);
     C(x,0,.544,.037,.037,.027,brass);
   }
   const sag=t=>UNIT*(1.524+.026*t*t);
   for(let j=-4;j<4;j++){
     const a=j/4,b=(j+1)/4,v0=sag(a),v1=sag(b);
     const p=(d,h)=>court(u+d*post,0,h);
     stripFace(p(a,v0),[a*post,v0],p(b,v1),[b*post,v1],
       p(b,v1-.267),[b*post,v1-.267],p(a,v0-.267),[a*post,v0-.267],2);
     beam(p(a,v0),p(b,v1),.019,pearl,.013);
   }
   stop(u,0,post*2+.052,.059,.557);
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geometry.setAttribute('coord',new T.Float32BufferAttribute(st,3));
 geometry.setIndex(ix);
 const track=put(new T.Mesh(geometry,rubber()),0,0,0);
 track.name='桥下运动场 · 双打与慢跑道';track.userData.noMerge=true;
 // Lawn steps on the uphill side. Each tread is walkable across the
 // entire length and bears on the sloping ground behind the lower step.
 for(let i=0;i<7;i++){
    const x=4.129+i*.767,h=.119*(i+1);
    C(x,0,h-.301,.787,6.72,.57,concrete);
    C(x+ .04,0,h-.031,.683,6.558,.062,grass);
    C(x-.338,0,h-.022,.123,6.69,.045,concrete);
    C(x-.399,0,h-.061,.014,6.46,.014,strip);
    district.terrain(rect(x,0,.77,6.69),terrace+h,true);
    if(i===1||i===4){
      for(const v of [-1.66,1.66]){
        for(const d of [-.475,.475])C(x,v+d,h+.051,.392,.062,.134,iron);
        for(let j=0;j<5;j++)C(x-.164+.073*j,v,h+.138,.066,1.21,.053,board);
        C(x+.147,v,h+.223,.066,1.21,.077,wood);
        const [X,Y,Z]=court(x,v,h);
        seats.push({x:X,y:Y,z:Z,yaw:yaw-Math.PI/2,street:true,outdoor:true,place:'朝天门大桥公园'});
      }
    }
 }
 // The south edge has a low wall with an illuminated handrail and two
 // pairs of floodlights. Keep the entrance at the far end open.
 for(let j=0;j<=20;j++){
   const u=(j-10)*.379;
   C(u,-run,.211,.031,.033,.43,green);
   if(j%5===0){
     C(u,-run,.894,.063,.064,1.804,green);
     C(u,-run,1.796,.122,.108,.053,brass);
   }
 }
 for(const h of [.068,.214,.408,1.787])C(0,-run,h,7.657,.044,.042,green);
 C(0,-run,.445,7.673,.058,.035,board);
 C(0,-run,.382,7.675,.029,.016,strip);
 stop(0,-run,7.64,.067,.426);
 for(const u of [-3.745,3.745])for(const v of [-3.178,3.194]){
   C(u,v,1.421,.058,.064,2.88,iron);
   C(u,v,.204,.131,.128,.41,concrete);
   for(const dx of [-.162,.162]){
     C(u+dx,v,2.842,.318,.146,.161,iron);
     C(u+dx,v,2.762,.279,.123,.028,lamp);
     C(u+dx,v-Math.sign(v)*.069,2.842,.278,.027,.077,lamp);
   }
   stop(u,v,.109,.109,2.9);
 }
 const ground=(x,z)=>civil.soil(x,z);
 function tree(x,z,r,h){
    const y=ground(x,z);
    if(y<2||district.blocked(x,y+.56,z,.479))return;
    box(.113,h+.301,.107,wood,x,y+h*.5-.118,z);
    for(let j=0;j<3;j++){
       const a=x*.693+z*.218+2.094*j;
       const X=x+Math.sin(a)*r*.401,Z=z+Math.cos(a)*r*.401;
       beam([x,y+h*.441,z],[X,y+h*.887,Z],.061,wood);
       streetTrees.push({x:X,y:y+h+j*.149,z:Z,rx:r*.691,ry:r*.736,rz:r*.787});
    }
    district.block(x,z,.109,.107,y-.17,y+h);
 }
 function bush(x,z,r){
    streetTrees.push({x,z,y:ground(x,z)+r*.44,rx:r,ry:r*.731,rz:r*.964});
 }
 for(let i=0;i<16;i++){
   const u=circuit*(i+.432)/16,[x,,z]=lanePoint(u,2.37);
   const y=ground(x,z);
   if(i===2||i===3)continue;
   box(.119,.42,.111,iron,x,y+.181,z);
   box(.085,.134,.084,lamp,x,y+.428,z);
   box(.127,.032,.122,brass,x,y+.508,z);
   if(i%2&&i!==1){
      const [X,,Z]=lanePoint(u,-2.849);
      tree(X,Z,1.186+.345*Math.sin(i*1.4),2.105);
   }
   for(let j=0;j<5;j++){
      const [X,,Z]=lanePoint(u+.483*j,1.471+.28*Math.sin(i*.8+j));
      if(!(Z<924&&Math.abs(X-219.86)<2))bush(X,Z,.329+.107*Math.cos(i*1.735+j*.493));
   }
 }
 for(const [x,z,r,h] of [[203,911,1.24,2.12],[211,912.56,1.42,2.47],[218,913.73,.83,2.01],
   [227.41,914.43,1.17,2.39],[232.779,911.1,1.02,1.91],[229.77,941.54,1.617,2.28],
   [225.6,943.4,1.742,2.314],[212.362,942.59,1.075,2.639],[201.62,944.34,1.92,2.84],
   [203.64,903.987,1.041,2.146],[212.5,902.76,1.536,2.271],[230.41,906.61,.907,2.48]]){
   tree(x,z,r,h);
 }
 // Wayfinding plaque visible from the entrance path.
 C(-2.23,4.17,.465,1.981,.097,.389,green);
 for(const u of [-2.923,-1.548])C(u,4.17,.176,.062,.061,.397,iron);
 panel('朝天门大桥公园',...court(-2.23,4.224,.472),1.936,.365,
   {angle:yaw,bg:'#19524c',fg:'#f9edcb',subtitle:'羽毛球场　·　健身跑道'});
 // Paved apron on all four sides of the twin south landing.
 const x=247.11,z=916.263;
 box(4.367,.327,4.364,concrete,x,plazaLevel-.169,z);
 district.terrain(footprint(x,z,4.336,4.314),plazaLevel,true);
 for(let i=-3;i<=3;i++)box(.02,.017,.568,brass,x+i*.379,plazaLevel-.002,914.863);
 for(let i=0;i<10;i++){
    const X=245.106+i*.437;
    box(.43,.377,.21,black,X,plazaLevel+.03,918.307);
    box(.427,.044,.251,board,X,plazaLevel+.21,918.307);
    bush(X,918.641,.273);
 }
 for(const u of [-2.081,2.08])for(let j=0;j<9;j++){
    const X=x+u,Z=z-.92+j*.362;
    box(.177,1.124,.362,iron,X,plazaLevel+.29,Z);
    box(.181,.091,.363,concrete,X,plazaLevel+.866,Z);
    box(.187,.031,.345,strip,X,plazaLevel+.146,Z);
 }
}
