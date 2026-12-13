import * as T from 'three';
import {waterfrontRecords} from './waterfront-model.js';
import {centralGrade} from './central-grade.js';
import {inside} from './geography.js';
import {dusk} from './atmosphere.js';

// Edges of mapped malls around the pedestrian crossing and Bayi Road.
// Only use the recorded building names. Displays are original light studies.
const faces=[
  [412612144,[3,4,5],4,2,7.4],
  [412612145,[5,6,7,8],6,3,10.2],
  [412612146,[2,3],3,0],
  [412612147,[0,1,2,3,10,11],2,2,8.5],
  [412612153,[1,4,5],5,1,5.0],
  [923829979,[1,2,4],2,2,7.8],
  [1179975775,[1,6],6,0],
  [1446707827,[3],3,0],
  [486221602,[1,3],3,0],
  [230583760,[0,1,2],1,0],
  [439938678,[0,1,2,3],0,0],
  [669062036,[8,12],12,0],
  [64902246,[3,4,5,6,7],5,0],
  [1479510814,[0,2],0,0],
  [1423606094,[2,7],7,0],
  [1479516695,[2,3],3,0]
];
export function arcades({box,put,mat,TICK,panel}){
  const v=[],st=[],tag=[],indices=[];
  const frame=mat('#403735'),bronze=mat('#8c6a47',{metalness:.42,roughness:.26});
  const concrete=mat('#635857');
  const light=mat('#ffe3a5',{emissive:'#ffc579',emissiveIntensity:1.51});
  const pearl=mat('#e6edfd',{emissive:'#ccf3ff',emissiveIntensity:1.25});
  for(const [id,edges,hero,style,rise] of faces){
    const b=waterfrontRecords.get(String(id));
    if(!b)continue;
    const ring=b.rings[0];
    for(const index of edges){
      const [x0,z0]=ring[index],[x1,z1]=ring[(index+1)%ring.length];
      const x=(x0+x1)*.5,z=(z0+z1)*.5,width=Math.hypot(x1-x0,z1-z0);
      let nx=(z0-z1)/width,nz=(x1-x0)/width;
      if(inside(ring,x+nx*.061,z+nz*.061)){nx=-nx;nz=-nz;}
      const yaw=Math.atan2(nx,nz),base=Math.min(centralGrade(x0,z0),centralGrade(x1,z1));
      const pt=(u,y,d)=>[x+nz*u+nx*d,base+y,z-nx*u+nz*d];
      const beam=(u,y,d,w,h,r,m)=>box(w,h,r,m,...pt(u,y,d),yaw);
      const cool=(id+index)%3===1;
      const trim=cool?pearl:light;
      function inset(half,bottom,top,d,layer){
        const k=v.length/3;
        v.push(...pt(-half,bottom,d),...pt(half,bottom,d),...pt(half,top,d),...pt(-half,top,d));
        st.push(1,0,0,0,0,1,1,1);
        for(let i=0;i<4;i++)tag.push(layer,half*2,top-bottom,id%757);
        indices.push(k,k+1,k+2,k,k+2,k+3);
      }
      const w=width-.041;
      inset(w*.5,-.23,2.47,.071,0);
      beam(0,2.67,.074,w,.55,.19,frame);
      beam(0,2.388,.256,w,.093,.521,bronze);
      beam(0,2.332,.481,w,.027,.035,trim);
      beam(0,2.961,.239,w,.041,.371,trim);
      const n=Math.max(2,Math.round(w/1.36));
      for(let j=0;j<=n;j++){
        const u=w*(j/n-.5);
        beam(u,1.167,.133,j%3===0?.19:.061,2.451,.119,j%3===0?concrete:frame);
        if(j<n){
          beam(u+w/(2*n),2.26,.33,.232,.023,.063,trim);
          if(j%3===1)beam(u+w/(2*n),.714,.153,.029,1.255,.074,bronze);
        }
        if(j%3===0)beam(u-.071,1.302,.21,.026,1.929,.041,trim);
      }
      if(index===hero&&b.name&&b.name.length<15){
        const [px,py,pz]=pt(0,2.68,.181);
        panel(b.name,px,py,pz,Math.min(w*.76,b.name.length*.59),.489,
          {angle:yaw,bg:'#332b27',fg:cool?'#f7ffff':'#ffe0a1'});
      }
      if(index===hero&&style){
        const half=Math.min(7.1,w*.48),top=3.31+rise;
        beam(0,(3.21+top)*.5,.092,half*2+.274,top-3.21+.211,.32,frame);
        inset(half,3.31,top,.266,style);
        for(const y of [3.199,top+.088])beam(0,y,.256,half*2+.21,.044,.11,trim);
        for(const side of [-1,1]){
          beam(side*(half+.083),(top+3.31)*.5,.259,.049,rise,.081,bronze);
          for(let j=0;j<3;j++)beam(side*(half-.18-j*.129),top+1.44,.069,
            .033,2.56-j*.55,.113,trim);
        }
      }else{
        const height=Math.min(b.heightMeters*.35*.63,9);
        if(height>3.45)for(let j=1;j<=n;j+=2)beam(w*(j/n-.5),1.5+height*.5,.082,
          .047,height-3,.099,bronze);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(st,2));
  g.setAttribute('panel',new T.Float32BufferAttribute(tag,4));
  g.setIndex(indices);
  v.length=st.length=tag.length=indices.length=0;
  const time={value:0};
  TICK.push((ms,t)=>{time.value=(t??ms)*.001;});
  const material=new T.ShaderMaterial({uniforms:{dusk,time},side:T.DoubleSide,
    vertexShader:`attribute vec4 panel;varying vec2 q;flat varying vec4 data;
    varying vec3 point;
    void main(){
      q=uv;data=panel;point=position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`uniform float dusk,time;
    varying vec2 q;flat varying vec4 data;varying vec3 point;
    float hash(vec2 p){
      vec3 v=fract(p.xyx*vec3(.091,.117,.125));v+=dot(v,v.yzx+33.33);
      return fract((v.x+v.y)*v.z);
    }
    float panelLine(float x,float w){float k=clamp(fwidth(x),.001,.21);return 1.-smoothstep(w-k,w+k,abs(x));}
    vec3 gallery(){
      // Recessed display shelves seen through the street glazing.
      float pitch=data.y/round(data.y/1.36);
      vec3 view=normalize(cameraPosition-point);
      vec3 right=normalize(cross(vec3(0.,1.,0.),normalize(cross(dFdx(point),dFdy(point)))));
      float a=dot(view,right);
      vec2 p=q*data.yz;
      float slot=floor(p.x/pitch);
      float key=hash(vec2(slot,data.w));
      vec3 shade=mix(vec3(.137,.056,.024),vec3(.234,.103,.027),key);
      vec2 back=p+.39*vec2(a,-view.y);
      vec2 cell=fract(back*vec2(2.1,2.42));
      float item=hash(floor(back*vec2(2.1,2.42))+data.w);
      float u=abs(cell.x-.5);
      vec3 wall=shade*(.66+.39*item);
      wall+=vec3(.32,.219,.119)*panelLine(cell.y-.069,.032);
      wall+=vec3(.164,.122,.054)*panelLine(u,.16)*smoothstep(.088,.151,cell.y)*(1.-step(.61*item+.21,cell.y));
      vec3 screen=mix(wall,vec3(.093,.065,.05),step(1.83,p.y));
      screen+=vec3(.172,.126,.068)*panelLine(p.y-2.128,.019);
      float sheen=pow(1.-abs(dot(view,normalize(cross(dFdx(point),dFdy(point))))),2.);
      screen=mix(screen,vec3(.049,.084,.123),.19+.61*sheen);
      screen+=vec3(.029,.048,.069)*(.5+.5*sin(34.*a+point.y*4.));
      return screen;
    }
    vec3 screen(){
      float t=time*.28+data.w;
      vec2 p=(q-.5)*vec2(data.y/data.z,1.);
      vec3 c=vec3(.0);
      if(data.x==1.){
        vec2 a=p-vec2(.16+.12*cos(t),.013);
        float r=length(a),theta=atan(a.y,a.x);
        c=mix(vec3(.136,.005,.027),vec3(.707,.043,.033),q.y);
        for(int j=0;j<7;j++){
          float i=float(j),k=r-.116-i*.063-.062*cos(theta*5.+t+i*.53);
          c+=vec3(.727,.214,.049)*exp(-abs(k)*183.)+vec3(.079,.026,.019)*exp(-abs(k)*20.);
        }
        c+=vec3(1.16,.527,.163)*(1.-smoothstep(.054,.066,r));
      }else if(data.x==2.){
        c=mix(vec3(.804,.238,.109),vec3(.063,.133,.292),q.y);
        c+=vec3(.913,.634,.211)*(1.-smoothstep(.144,.149,length(p-vec2(-.077,.148))));
        for(int j=0;j<5;j++){
          float i=float(j),x=p.x+t*.021+i*1.57;
          float y=.07-.114*i+.103*sin(4.8*x)+.059*sin(12.5*x)+.024*cos(x*25.);
          c=mix(c,mix(vec3(.314,.246,.254),vec3(.017,.039,.082),i*.241),1.-smoothstep(y,y+.012,p.y));
          c+=vec3(.52,.191,.056)*panelLine(p.y-y,.002);
        }
      }else{
        c=mix(vec3(.009,.018,.093),vec3(.046,.249,.326),q.y);
        for(int j=0;j<9;j++){
          float i=float(j),wave=.26*sin(p.x*4.35+t+i*.213)+.074*sin(p.x*9.51-t*1.72)+.02*i-.092;
          c+=vec3(.089,.425,.532)*exp(-abs(p.y-wave)*136.);
        }
        c+=vec3(.3,.216,.164)*pow(hash(floor(p*71.)),33.);
      }
      float led=hash(floor(q*data.yz*48.));
      return c*(.954+.081*led)*(.86-.32*dusk);
    }
    void main(){gl_FragColor=vec4(data.x==0.?gallery():screen(),1.);}`});
  const mesh=put(new T.Mesh(g,material),0,0,0);mesh.userData.noMerge=true;
}
