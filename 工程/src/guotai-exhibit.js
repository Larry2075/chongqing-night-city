// A fictional exhibition designed for this walkable gallery. No bitmap
// paintings. All seven inlays and the bronze centrepiece share a batch.
import * as T from 'three';
import {gridPosition} from './grid-position.js';
import {art,floor} from './guotai-plan.js';
import {sunlight} from './sun.js';
import {glazing} from './glazing.js';
const {point:p,yaw:a}=art;
const vertex=`
 attribute vec3 inlay;
 varying vec3 pos;
 varying vec2 uvw;
 flat varying float scene;
 void main(){
   vec4 q=modelMatrix*vec4(position,1.);
   pos=q.xyz;uvw=inlay.xy/4096.;scene=inlay.z;
   gl_Position=projectionMatrix*viewMatrix*q;
 }`;
const fragment=`
 ${glazing}
 varying vec3 pos;
 varying vec2 uvw;
 flat varying float scene;
 float noise1(float x){
    float f=fract(x);
    return mix(towerHash(floor(x)),towerHash(floor(x)+1.),f*f*(3.-2.*f));
 }
 float ridge(float x){
    return .181*noise1(x)+.113*noise1(x*2.87)+.102*noise1(x*4.)
           +.059*noise1(x*8.)+.024*noise1(x*22.)+.011*noise1(x*60.);
 }
 vec3 enamel(vec3 v,vec3 n){
    n*=sign(dot(v,n));
    vec3 l=normalize(vec3(-.35,.824,.477));
    vec3 r=reflect(-v,n);
    float diff=.23+.69*abs(dot(n,l))+.17*n.y;
    float hot=pow(max(0.,dot(l,r)),22.);
    float gold=pow(clamp(1.-abs(r.y-.55)*2.3,0.,1.),4.);
    vec3 hue=scene<9.5?vec3(.533,.139,.043):vec3(.066,.215,.185);
    return hue*diff+vec3(1.,.653,.321)*(.91*hot+.429*gold)+vec3(.411,.523,.62)*pow(max(r.y,.0),7.)*.52;
 }
 vec3 lacquer(){
    vec2 t=uvw;
    float x=t.x,y=t.y,water=.297;
    float key=floor(scene)*17.44;
    float grain=towerHash(dot(floor(t*1147.),vec2(4.468,3.279)));
    float cut=max(fwidth(y),.0014);
    bool reflected=y<water;
    float rip=noise1(303.*y);
    if(reflected){
       x+=.024*rip*(water-y)*7.;
       y=water+(water-y)*1.57;
    }
    float red=step(scene,3.5);
    float sunx=scene<.5?.691:.23+.48*towerHash(key);
    vec3 paper=mix(vec3(.86,.713,.491),vec3(.911,.772,.544),red);
    vec3 ink=mix(vec3(.025,.089,.089),vec3(.158,.033,.009),red);
    vec3 sky=mix(paper,ink,.23*y);
    float k=scene<.5?4.35:1.;
    vec2 solar=vec2((x-sunx)*k,y-.684);
    float sun=1.-smoothstep(.101,.107,length(solar));
    vec3 ore=vec3(.93,.394,.067);
    sky=mix(sky,mix(vec3(.889,.133,.072),vec3(1.,.875,.416),red),sun);
    x*=k;
    vec3 color=sky;
    for(int j=0;j<4;j++){
       float n=float(j),z=key+x*2.33+18.524*n;
       float line=.484-.083*n+ridge(z);
       float below=line-y;
       vec3 verdigris=mix(ink,paper,.75-.196*n);
       float hatch=.044*step(.62,fract(x*147.+noise1(x*97.)*.27+y*4.));
       color=mix(color,verdigris*(.894+hatch+.116*noise1(z*12.1+7.5*y)),smoothstep(-cut,cut,below));
       if(abs(below)<.0045)color=mix(color,ore,.62);
    }
    if(scene<.5||scene==2.||scene==5.){
       float tower=floor(x*22.);
       float size=towerHash(tower+19.05*key);
       float top=.296+.318*size*(.277+.743*noise1(x*.762+key));
       float u=fract(x*22.);
       float mask=step(y,top)*step(.067,u)*step(u,.94);
       vec3 house=mix(ink,vec3(.044,.032,.032),step(u,.377));
       float lit=step(.7,towerHash(tower*11.4+floor(y*63.)));
       color=mix(color,house+ore*step(.5,fract(u*4.))*step(.27,fract(y*63.))*lit*.77,mask);
    }
    if(scene<.5||scene==3.||scene==6.){
       float dx=abs(x-k*.477);
       float arch=.533-dx*dx/(k*.34);
       float deck=.35+.008*x;
       float rib=1.-smoothstep(.004,.007,abs(y-arch));
       float cable=step(.933,fract(x*24.))*step(y,arch)*step(deck,y);
       color=mix(color,ore,max(cable,max(rib,1.-smoothstep(.008,.013,abs(y-deck)))));
       if(y>deck+.006&&y<deck+.012)color=ink;
    }
    if(reflected)color=mix(ink,color,.286+.334*rip)+ore*smoothstep(.851,.914,rip)*.271;
    return color*(.886+.18*grain);
 }
 void main(){
    vec3 normal=normalize(cross(dFdx(pos),dFdy(pos)));
    vec3 eye=normalize(cameraPosition-pos);
    vec3 c;
    if(scene>8.)c=enamel(eye,normal);
    else c=lacquer()*(.741+.243*smoothstep(.0,.6,uvw.y));
    gl_FragColor=vec4(c,1.);
 }`;
export function exhibit({put,panel},m,{part,stop,label}){
 const coords=[],data=[],idx=[];
 function vertexAt(x,h,z,u,v,k){
    coords.push(...p(x,z,floor+h));data.push(Math.round(u*4096),Math.round(v*4096),k);
 }
 function frame(s,id,x,v,w,h,level,title){
    const j=coords.length/3;
    const width=s?w:.079,depth=s?.079:w;
    const place=(u,t,d)=>[x-u*s-d*(1-Math.abs(s)),t,v+u*(1-Math.abs(s))-s*d];
    part(x,level,v,width,h,depth,m.shadow);
    part(...place(0,level,.028),width-.022,h-.049,depth-.022,m.copper);
    part(...place(0,level,.04),width-.032,h-.071,depth-.032,m.wall);
    for(const [u,t] of [[0,0],[1,0],[1,1],[0,1]]){
       vertexAt(...place((u-.5)*(w-.166),level+(t-.5)*(h-.161),.082),u,t,id);
    }
    idx.push(j,j+1,j+2,j+2,j+3,j);
    const by=level-.5*h-.163;
    if(s)panel(title,...p(x,v-s*.021,floor+by),.681,.175,{angle:a+(s>0?Math.PI:0),bg:'#443426',fg:'#ffeed0'});
    else label(title,x-.057,by,v,1.477,.235,'CITY OF TWO RIVERS');
 }
 frame(0,0,-6.358,0,8.795,2.112,1.643,'两 江 入 画');
 const titles=['雾岭','朝天门','桥上','南山','万家灯','渡口'];
 let key=1;
 for(const s of [-1,1]){
    for(let i=0;i<3;i++){
       const x=-8.139-3.081*i;
       frame(s,key,x,s*5.461,1.891,1.973,1.614,titles[key-1]);key++;
    }
    stop(-11.193,s*5.456,8.357,.159,2.62);
 }
 stop(-6.369,0,.164,8.794,2.72);
 // Two patinated bronze bands, widening as they twist out of the stone.
 const u=-11.064;
 part(u,.059,0,1.521,.124,2.463,m.shadow);
 part(u,.137,0,1.469,.064,2.387,m.copper);
 part(u,.197,0,1.438,.091,2.356,m.black);
 stop(u,0,1.495,2.403,2.623);
 label('汇 流',u-.777,.108,0,.623,.171,'CONFLUENCE');
 for(const s of [-1,1]){
    const at=coords.length/3,n=74;
    for(let j=0;j<=n;j++){
       const f=j/n,theta=f*Math.PI*2.43+s*.249;
       const t=theta*.618+s*f*1.27;
       const h=.226+2.29*f;
       const z=s*(.144+Math.sin(theta)*(.487+f*.278));
       const x=u+.333*s*Math.cos(theta)+.12*Math.cos(theta*1.853);
       const width=.102+.152*Math.sin(Math.PI*f)+.089*f;
       for(const [k,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
          vertexAt(x+k*width*Math.cos(t)-b*.031*Math.sin(t),h,z+k*width*Math.sin(t)+b*.031*Math.cos(t),f,k,s>0?9:10);
       }
       const a=at+4*j;
       if(j===0||j===n)idx.push(a,a+1,a+2,a+2,a+3,a);
       if(j)for(let k=0;k<4;k++){
          const p=a+k,q=a+(k+1)%4;idx.push(p-4,p,q,q,q-4,p-4);
       }
    }
 }
 const g=new T.BufferGeometry();
 const {center,scale}=gridPosition(g,coords,1024);
 g.setAttribute('inlay',new T.Int16BufferAttribute(data,3));
 g.setIndex(idx);
 const mat=new T.ShaderMaterial({uniforms:{...sunlight},vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide});
 const obj=put(new T.Mesh(g,mat),...center);obj.scale.setScalar(scale);
 obj.userData.noMerge=true;obj.name='重庆美术馆 · 两江入画';
}
