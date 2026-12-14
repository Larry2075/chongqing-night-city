import * as T from 'three';
import {threeFaces,boxFaces} from './box-faces.js';
import {sun,day} from './sun.js';

// A short wall needs just an atlas address, midpoint and floor count.
// The drawing program reads the endpoints from the same lattice as the
// structural wall. Windows, shades and rails share its width and pitch.
function cladding(plots,headers){
 return new T.ShaderMaterial({
   uniforms:{plots,headers,day,sun},
   vertexShader:`
    uniform highp isampler2D plots;uniform int headers;
    attribute vec4 address;attribute float part;
    varying vec2 st;varying vec3 N;
    flat varying vec4 detail;
    flat varying vec3 key;
    ${boxFaces}
    ivec4 node(int i){return texelFetch(plots,ivec2(i&255,i>>8),0);}
    void main(){
      int i=int(address.x)+((int(address.w)>>7)<<16);
      ivec4 a=node(i),b=node(i+(a.z<0?a.z:1));
      ivec4 meta=node(headers+(a.z<0?b.z:a.z));
      vec2 from=vec2(a.xy)/128.+address.yz-2048.;
      vec2 run=vec2(b.xy-a.xy)/128.;
      float w=length(run),bays=float((a.w&32767)>>8);
      vec2 tangent=run/w,normal2=vec2(-tangent.y,tangent.x);
      float seed=float(a.w&255),row=mod(address.w,128.);
      float storeys=float(meta.w>>4);
      bool high=storeys>10.;
      float pitch=float(meta.y-meta.x)/(128.*storeys);
      float base=float(meta.x)/128.+row*pitch;
      float last=step(storeys-1.5,row);
      float variant=fract(seed*.61803399),style=fract(seed*.3517);
      float home=fract(variant+floor(row*.571)*.213+tangent.x*.187+.5);
      float end=step(.48,variant);
      float width=clamp(floor(.34*bays),1.,3.)*w/bays;
      float along=end>.5?width*.5:w-width*.5;
      width=width-.152;
      float outer=min(.343,.304*pitch);
      float depth=outer;
      int tag=int(part);
      bool ledge=row>.5&&(variant>.174||high)&&w>3.1;
      bool shade=high||(row>.5||a.w<0)&&home>.52&&style<.84;
      float y=base+.178*pitch;
      float offset=0.;
      if(tag==0){
        if(high&&!ledge){gl_Position=vec4(3.,3.,3.,1.);return;}
        if(!ledge){width=w-.038;along=w*.5;depth=last>.5?.186:.052;}
        y=ledge?y:base+pitch-(last>.5?.061:.027);
        offset=depth*.5-.024;
      }else if(tag==1){
        if(!ledge){gl_Position=vec4(3.,3.,3.,1.);return;}
        y+=pitch*.162;offset=depth-.058;depth=.047;
      }else if(tag==2){
        if(!shade){gl_Position=vec4(3.,3.,3.,1.);return;}
        if(high){
          width=w-.021;along=w*.5;depth=(last>.5||mod(row,5.)<.5)?.153:.078;
          offset=.5*depth-.023;y=base+pitch-(last>.5?.067:.026);
        }else{
          width+=.061;depth*=.966;offset=.5*depth-.026;y=base+.857*pitch;
        }
      }else if(tag==3){
        if(row<.5||home<.228){gl_Position=vec4(3.,3.,3.,1.);return;}
        depth=.193;offset=.071;
        width=.298;along=end>.5?w-.5*w/bays:.5*w/bays;
        y=base+.124*pitch;
      }else if(tag>=5){
        if(!ledge){gl_Position=vec4(3.,3.,3.,1.);return;}
        along+=(tag==5?-.5:.5)*(width-.032);
        y+=pitch*.162;offset=depth*.5-.026;width=.036;
      }else{
        if(variant<.349&&!high){gl_Position=vec4(3.,3.,3.,1.);return;}
        depth=.064;offset=.025;along=end>.5?w-.092:.092;
        width=.039;y=base+.5*pitch;
        if(high){depth=.224;offset=.077;width=.187;}
      }
      float h=tag==4?pitch+.003:tag==3?.19:tag==2?(high&&last>.5?.139:.048):(tag==1||tag>=5)?.331*pitch:ledge?.091:last>.5?.126:.045;
      mat3 frame=mat3(vec3(tangent.x,0.,tangent.y),vec3(0.,1.,0.),vec3(normal2.x,0.,normal2.y));
      vec2 xz=from+tangent*along+normal2*offset;
      vec3 anchor=vec3(xz.x,y,xz.y);
      float side=boxSide(anchor,frame*normal);
      vec3 q=boxCorner(side)*.5;
      st=(tag>=5?q.zy:q.xy)+.5;
      if(tag==2&&!high)q.y-=(q.z+.5)*1.31;
      vec3 p=anchor+frame*(q*vec3(width,h,depth));
      // Withdraw the projecting details into the actual wall before
      // the neighbourhood changes. The sun pass has no perspective eye.
      if(!isOrthographic)p.xz-=normal2*(outer+.072)*smoothstep(62.,82.,distance(from+run*.5,cameraPosition.xz));
      N=frame*(normal*side);
      detail=tag>=5?vec4(1.,depth,variant,style):vec4(high&&(tag==2||tag==4)?7.:part,width,variant,style);
      key=vec3(home,abs(normal.z),row);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
   fragmentShader:`
    varying vec2 st;varying vec3 N;
    flat varying vec4 detail;flat varying vec3 key;
    uniform vec3 sun;uniform float day;
    float band(float x,float t,float a){
      return 1.-smoothstep(t-a,t+a,abs(x));
    }
    void main(){
      float k=detail.x,style=detail.w;
      vec2 fw=max(fwidth(st),.0001);
      vec3 concrete=mix(vec3(.185,.17,.15),vec3(.50,.445,.362),detail.z);
      vec3 m=concrete;
      if(k==1.){
        float r=st.x*detail.y*8.1;
        float v=band(fract(r)-.5,.056,min(.45,fw.x*detail.y*3.21));
        float bar=max(v,step(.905,st.y));
        if(style<.49&&bar<.25)discard;
        vec3 metal=mix(vec3(.079,.069,.071),vec3(.33,.348,.311),key.x);
        m=mix(vec3(.069,.128,.142)*(.61+st.y),metal,bar);
        m*=.82+.18*st.y;
      }else if(k==2.){
        float seam=fract(st.x*15.);
        m=style<.26?vec3(.412,.092,.041):style<.62?vec3(.059,.224,.231):vec3(.067,.146,.293);
        m*=.73+step(.27,seam)*.27;
      }else if(k==3.){
        vec2 u=(st-vec2(.351,.52))*vec2(1.57,1.);
        float d=length(u);
        float fan=1.-smoothstep(.344,.41,d);
        float grate=(.44+.21*sin(d*124.))*(1.-smoothstep(.013,.078,max(fw.x,fw.y)));
        m=mix(vec3(.554,.526,.436),vec3(.071,.085,.091)*(1.+grate),fan*key.y);
        m*=.784+.216*smoothstep(.0,.16,st.y);
        m=mix(m,vec3(.163,.174,.173),key.y*step(.711,st.x)*step(st.x,.933)*step(.15,st.y)*step(st.y,.68));
      }else if(k==4.)m=vec3(.178,.165,.149)*(.77+.27*band(st.y-.32,.032,.016));
      else if(k==7.)m=mix(vec3(.382,.309,.242),vec3(.674,.587,.474),detail.z);
      else m*=mix(.62,1.,smoothstep(.0,.17,st.y));
      float light=.62+.28*N.y+.22*max(.0,dot(sun,N));
      m*=light;
      if(day<.5)m=m*vec3(.086,.107,.149)+vec3(.062,.034,.012)*step(.683,key.x)*max(.0,N.y);
      gl_FragColor=vec4(m,1.);
    }`
 });
}
function template(){
 const box=threeFaces(),g=new T.InstancedBufferGeometry(),idx=[],n=box.attributes.position.count;
 const pieces=7;
 for(const [channel,a] of Object.entries(box.attributes)){
   if(channel==='uv')continue;
   const values=new Int8Array(n*pieces*3);
   for(let i=0;i<pieces;i++)for(let j=0;j<n*3;j++)values[i*n*3+j]=a.array[j]*(channel==='position'?254:127);
   g.setAttribute(channel,new T.BufferAttribute(values,3,true));
 }
 for(let i=0;i<pieces;i++)for(let j of box.index.array)idx.push(j+i*n);
 g.setAttribute('part',new T.BufferAttribute(Uint8Array.from({length:n*pieces},(_,i)=>Math.floor(i/n)),1));
 g.setIndex(idx);
 return g;
}

// Static contour pages are small. Only the floors surrounding the camera
// need to be instantiated, and only when it leaves the previous cell.
let pages=[],batch,eye;
export function addHouses(walls,points,rows,center,put,plots,headers){
 if(!walls.length)return;
 if(!batch){
   const g=template(),a=new T.InstancedBufferAttribute(new Uint16Array(4*5504),4);
   g.setAttribute('address',a.setUsage(T.DynamicDrawUsage));g.instanceCount=0;
   batch=put(new T.Mesh(g,cladding(plots,headers)),0,0,0);
   batch.frustumCulled=false;batch.userData.noMerge=true;batch.userData.noReflection=true;
   batch.name='山城住宅 · 窗台与阳台';
   eye=new T.Vector3(0,-1e4,0);
 }
 const data=new Int16Array(walls.length*4);
 let n=0;
 for(const i of walls){
   const j=4*i,delta=points[j+2],b=delta<0?j+4*delta:j+4;
   const count=rows[4*(delta<0?points[b+2]:delta)+3]>>4;
   const dx=points[j]-points[b],dz=points[j+1]-points[b+1];
   if(dx*dx+dz*dz<300**2)continue;
   if(i>=(1<<25)||count>127)throw Error('Housing contour out of range');
   data[n++]=i;
   data[n++]=(points[j]+points[b])>>1;data[n++]=(points[j+1]+points[b+1])>>1;
   data[n++]=count+((i>>16)<<7);
 }
 if(n)pages.push({x:center.x,z:center.z,data:data.slice(0,n)});
}
export function streetDetail(camera){
 if(!batch||eye.distanceToSquared(camera.position)<6.25)return;
 const g=batch.geometry,a=g.attributes.address;
 eye.copy(camera.position);
 let k=0;
 for(const {data,x,z} of pages){
   const u=(eye.x-x)*128,v=(eye.z-z)*128;
   if(Math.abs(u)>46100||Math.abs(v)>46100)continue;
   for(let j=0;j<data.length;j+=4){
     const dx=u-data[j+1],dz=v-data[j+2];
     if(dx*dx+dz*dz>11008**2)continue;
     const levels=data[j+3]&127;
     if(k+levels>a.count)throw Error('Housing detail range overflow');
     for(let q=0;q<levels;q++)a.setXYZW(k++,data[j]&65535,x+2048,z+2048,q+(data[j+3]&65408));
   }
 }
 g.instanceCount=k;batch.visible=k!==0;
 if(k){a.clearUpdateRanges();a.addUpdateRange(0,4*k);a.needsUpdate=true;}
}
