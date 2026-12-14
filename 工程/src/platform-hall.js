import * as T from 'three';
import {day} from './sun.js';
import {stationYaw as yaw,platformPoint as point,stationFloor as H,platforms,aprons,coping,shaftT,shaftU} from './metro-plan.js';

// Narrow in world coordinates. Analytic seams, grout, tactile paving and
// edge arrows stay aligned on both platforms with no tiled image asset.
function terrazzo(put){
 const p=[],uv=[],ix=[];
 for(const {side} of platforms){
   const u=coping(side),k=p.length/3;
   for(const t of [-25.89,25.89])for(const offset of [.005,4.544-Math.abs(u)]){
     p.push(...point(u+offset*side,t,H+.0036));uv.push(offset,t);
   }
   ix.push(k,k+1,k+2,k+3,k+2,k+1);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(ix);
 const m=new T.ShaderMaterial({
   uniforms:{day},side:T.DoubleSide,
   vertexShader:`
    varying vec2 st;varying vec3 world;
    void main(){
      world=position;st=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
    }`,
   fragmentShader:`
    varying vec2 st;varying vec3 world;
    uniform float day;
    float hash2(vec2 p){
      vec3 q=fract(p.xyx*vec3(.103,.087,.091));
      q+=dot(q,q.zyx+33.12);return fract((q.x+q.z)*q.y);
    }
    float bar(float x,float r,float aa){return 1.-smoothstep(r-aa*.65,r+aa*.65,abs(x));}
    void main(){
      float u=st.x,t=st.y;
      vec2 aa=max(vec2(.00016),fwidth(st));
      vec2 tile=st/vec2(.284,.421);
      vec2 seams=abs(fract(tile)-.5)-.5;
      float joint=max(bar(seams.x*.284,.00154,aa.x),bar(seams.y*.421,.00154,aa.y));
      float noise=hash2(floor(st*96.))-.5;
      float grain=hash2(floor(tile))-.5;
      float detail=1.-smoothstep(.017,.063,max(aa.x,aa.y));
      vec3 c=vec3(.448,.448,.437)*(.971+.07*grain+.113*noise*detail);
      c*=1.-.423*joint*detail;
      c=mix(c,vec3(.112,.138,.157),1.-smoothstep(.173-aa.x,.173+aa.x,u));
      c+=vec3(.37,.356,.307)*bar(u-.057,.017,aa.x);
      float stripe=bar(u-.41,.081,aa.x);
      vec3 yellow=vec3(.94,.558,.032);
      vec2 dim=(fract((st-vec2(.41,.0))/.032+.5)-.5)*.032;
      float bump=bar(length(dim),.008,aa.x*.86);
      c=mix(c,yellow*(.84+detail*(.22*bump-.54*bar(length(dim+.003),.009,aa.x)+.14*noise)),stripe);
      float car=clamp(floor(t/6.902)+.5,-2.5,2.5);
      float d=abs(t-car*6.902);
      float delta=min(abs(d-.75),abs(d-2.25));
      float e=abs(delta-.351);
      float arrow=max(bar(e,.012,aa.y)*bar(u-.763,.082,aa.x),
        bar(e-(u-.603)*.83,.014,aa.y)*bar(u-.651,.05,aa.x));
      c=mix(c,vec3(.084,.374,.33),arrow);
      c=mix(c,yellow,bar(delta,.231,aa.y)*bar(u-.194,.022,aa.x));
      float x=abs(fract((t-2.)*.25)-.5);
      float light=smoothstep(0.,.71,u)*(1.-.22*x);
      vec3 view=normalize(cameraPosition-world);
      float near=1.-smoothstep(.122,.265,aa.y);
      float spec=.22*bar(u+view.x*1.4-1.75,.136,.17+aa.x)*smoothstep(.101,.195,x);
      float band=bar(abs(fract(t/4.)-.5),.134,.026+aa.y);
      vec3 lit=c*vec3(.66,.722,.753)*(1.-.184*band*near);
      gl_FragColor=vec4(lit*(.62+light*.335+day*.274)+spec*vec3(1.,.91,.78),1.);
    }`
 });
 const mesh=new T.Mesh(g,m);mesh.name='溉澜溪 · 候车区';mesh.userData.noMerge=true;put(mesh,0,0,0);
}
export function platformHall({put,box,mat,beam,panel,district}){
 const ink=mat('#16222b'),post=mat('#58626a'),slab=mat('#83827b'),green=mat('#196a60'),
   alloy=mat('#a4a9a6'),ivory=mat('#d9ddd8'),red=mat('#bd3628'),
   cyan=mat('#addeda',{emissive:'#79dadd',emissiveIntensity:1.13}),
   lamp=mat('#fff2c7',{emissive:'#ffd890',emissiveIntensity:1.87});
 const B=(u,t,y,w,h,d,m)=>box(w,h,d,m,...point(u,t,y),yaw);
 const rod=(a,b,w,m)=>beam(point(...a),point(...b),w,m);
 const ring=(u,v,a,b)=>[[u,a],[v,a],[v,b],[u,b]].map(([x,t])=>{
   const [X,,Z]=point(x,t);return [X,Z];
 });
 const block=(u,v,a,b,lo,hi)=>district.polygon([ring(u,v,a,b)],lo,hi);
 const deck=(u,v,a,b,h=H)=>district.terrain(ring(u,v,a,b),h,false,true);
 const sign=(text,u,t,h,w,d,theta,bg='#0d222d',subtitle='',fg='#fdfaf2')=>
   panel(text,...point(u,t,h),w,d,{angle:yaw+theta,bg,subtitle,fg});
 block(-4.739,4.739,-26.15,26.15,12.98,H-.006);
 block(-5.04,5.04,-26.68,26.68,18.898,19.853);
 block(coping(-1)-.069,coping(1)+.069,-26.19,26.19,H-.003,19.10);
 terrazzo(put);
 for(const {side,lift} of platforms){
   const s=side,u=s*shaftU,T=shaftT,{low}=lift,signAngle=-s*Math.PI/2;
   const blade=(t,h,w,d,m)=>B(s*4.42,t,h,.103,d,w,m);
   const wall=s*4.521,edge=coping(s),sideMid=(edge+wall)*.5;
   deck(edge,wall,-25.86,25.86);
   block(wall,s*4.76,-26.1,T-.784,H-.027,H+1.66);
   block(wall,s*4.76,T+.784,26.1,H-.027,H+1.66);
   // Brushed steel end gates and outer window frames.
   for(const k of [-1,1]){
     const width=Math.abs(wall-edge),t=k*25.613;
     block(edge,wall,t-.12,t+.12,H-.06,H+1.44);
     for(const v of [.049,.17,.381,.446])B(sideMid,t,H+v,width,.034,.044,post);
     for(let j=0;j<=7;j++)B(edge+(wall-edge)*j/7,t,H+.234,.027,.47,.035,post);
     B(sideMid,t,H+.322,.922,.245,.084,ink);
     sign('禁止通行',sideMid,t-k*.049,H+.322,.875,.202,k>0?Math.PI:0,'#8f2922');
   }
   for(const v of [.266,.629,1.223])for(const k of [-1,1]){
     const a=k<0?-25.7:T+.764,b=k<0?T-.764:25.7;
     B(s*4.53,(a+b)*.5,H+v,.053,.041,b-a,post);
   }
   for(const t of [-22,-10,6,18]){
     // Cantilevered bench fastened to the wall, rounded-looking layered
     // seat strips and individual armrests.
     B(s*4.372,t,H+.132,.17,.037,1.474,post);
     for(const k of [-1,1])B(s*4.323,t+.485*k,H+.078,.061,.156,.077,post);
     for(let j=-3;j<=3;j++){
       B(s*4.312,t+.209*j,H+.164,.189,.028,.201,alloy);
       B(s*4.421,t+.209*j,H+.226,.023,.131,.197,alloy).rotateZ(-s*.108);
     }
     for(const k of [-.734,-.106,.733])B(s*4.315,t+k,H+.213,.167,.082,.017,post);
     block(s*4.155,wall,t-.811,t+.811,H,H+.72);
     blade(t,H+.738,2.018,.564,ivory);
     sign('溉澜溪',s*4.36,t,H+.751,1.903,.44,signAngle,'#f6f4e8','9    GAILANXI','#0d2837');
     blade(t,H+.502,2.026,.083,red);
     B(s*4.301,t,H+.492,.048,.088,1.945,red);
     for(const k of [-.624,0,.624])B(s*4.272,t+k,H+.492,.029,.053,.052,ivory);
   }
   for(const t of [-17.34,-4.28,11.83,22.23]){
     const u=s*3.184,y=H+1.201;
     for(const k of [-.561,.561])B(u+k,t,y+.161,.023,.436,.029,ink);
     B(u,t,y,1.531,.328,.083,ink);
     B(u,t,y-.142,1.537,.033,.085,red);
     B(u,t,y+.143,1.537,.024,.085,alloy);
     const label=s>0?'9　往头塘':'9　往五里店';
     for(const k of [-1,1])sign(label,u,t+k*.047,y+.008,1.488,.251,k<0?Math.PI:0,
        '#071e2b',s>0?'TO TOUTANG':'TO WULIDIAN');
   }
   // Worn expansion joint, a strip of amber markers and alternating
   // alignment arrows at every pair of doors.
   for(const t of [-20.703,-13.804,-6.902,0,6.902,13.804,20.703]){
     B(edge+s*.106,t,H+.004,.18,.008,.054,post);
     B(edge+s*.105,t,H+.009,.115,.005,.014,lamp);
   }
   // The two exterior lift cars have their own door recesses. No floor
   // or cross brace crosses an occupied shaft between the landings.
   district.transfer(lift);
   const L=H-low,k=s*6.285;
   const landing=(a,b,h,w=1.775)=>{
     const d=Math.abs(a-b);
     district.terrain(ring(a,b,T-w*.5,T+w*.5),h,true,true);
     B((a+b)*.5,T,h-.205,d,.41,w,slab);
     B((a+b)*.5,T,h-.028,d+.019,.054,w+.038,alloy);
   };
   for(const [a,b,h] of aprons)if(Math.sign(a)===s)landing(a,b,h);
   block(k,s*6.43,T-.873,T+.873,low-.261,H+1.38);
   for(const t of [T-.792,T+.792]){
     block(4.842*s,k,t-.072,t+.072,low-.281,H+1.32);
     for(const q of [s*4.99,u,s*6.294]){
        B(q,t,low+L*.5+.535,.085,L+1.527,.093,post);
        B(q+s*.044,t,low+L*.5+.505,.023,L+1.41,.029,cyan);
     }
     for(let j=0;j<5;j++){
       const y=low+j*L/5;
       B(u,t,y,1.26,.071,.073,post);
       rod([s*4.991,t,y],[s*6.28,t,y+L/5],.039,post);
     }
     B(u-s*.228,t,H+.133,1.725,.262,.08,alloy);
     B(u-s*.214,t,H+.391,1.757,.036,.054,post);
   }
   for(const y of [low,H]){
     B(u,T,y+1.188,1.66,.158,1.99,post);
     B(u,T,y+1.267,1.709,.044,2.017,red);
     for(const q of [-.441,.441])B(u+s*q,T,y+1.098,.048,.024,1.372,lamp);
     B(u-.751*s,T,y+.997,.079,.242,1.437,ink);
     sign(y===low?'9　溉澜溪站':'出口　江溉大道',u-.797*s,T,y+.997,1.361,.225,signAngle,y===low?'#9d2b22':'#0b534a');
     for(const t of [T-.642,T+.642]){
       B(u-.781*s,t,y+.434,.098,.872,.126,alloy);
       B(u-.845*s,t,y+.415,.042,.149,.076,ink);
       B(u-.871*s,t,y+.426,.018,.029,.031,cyan);
     }
   }
   for(const v of [.286,.435,1.033])B(k,T,H+v,.064,.057,1.55,post);
   B(k,T,H+.121,.094,.243,1.55,alloy);
   B(k,T,(low+H)*.5+.657,.111,L-1.172,.409,green);
   B(k+s*.051,T,(low+H)*.5+.665,.057,L-1.265,.153,lamp);
   // Do not fill the observation shaft with the top landing. The hatch
   // is drawn only while the car is parked.
   deck(wall,k,T-.765,T+.765);
   B(s*4.761,T,H-.062,.575,.124,1.542,ivory);
   B(s*6.251,T,H-.062,.202,.124,1.577,ivory);
   for(const t of [T-.659,T+.659])B(u,t,H-.062,1.338,.124,.282,ivory);
 }
}
