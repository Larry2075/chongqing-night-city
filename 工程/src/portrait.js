// Original traveller. All dimensions are in millimetres until the surface
// is sampled, so a crease, nostril or eye never needs a separate draw.
const {sin,cos,exp,abs,PI}=Math;
const tau=2*PI;
const profile=[
 // height, transverse radius, face, occiput
 [58,1,94,89],[61,18,108,63],[66,27,115,43],[72,36,121,32],
 [79,45,120,21],[86,52,117,9],[91,56,118,1],[94,59,121,-4],[99,61,122,-13],
 [104,63,122,-18],[109,66,122,-24],[114,69,120,-29],[120,70,118,-35],
 [124,71,117,-40],[127,72,117,-45],[129,73,117,-47],[131,74,118,-50],
 [133,74.3,118,-53],[135,74.7,118.4,-55],[137.5,75,119,-56],[140,76,119,-58],
 [142,77,119,-60],[150,78,120,-64],[156,78,119,-66],[160,77,118,-67],[163,77,118,-68],
 [166,77,117,-68],[169,77,117,-69],[172,76,118,-70],[175,76,118,-71],
 [181,76,119,-73],[187,76,120,-75],
 [194,76,120,-76],[201,76,118,-76],[212,77,117,-75],[227,77,115,-73],
 [241,76,111,-68],[258,72,104,-61],[276,61,91,-51],[290,47,76,-34],
 [303,28,55,-12],[307,11,32,9],[308,.7,22,20]
];
// Remove kinks in the jaw and the outer cheeks without filtering small
// features such as nostrils. Account for irregular spacing of the sections.
const profileSkin=profile.map(([y,w,h,z])=>{
 if(y<66||y>279)return [y,w,h,z];
 let total=0,x=0,face=0,back=0;
 for(let i=1;i<profile.length-1;i++){
   const [yy,xx,f,b]=profile[i];
   const wt=exp(-(((y-yy)/10.1)**2))*(profile[i+1][0]-profile[i-1][0]);
   total+=wt;x+=wt*xx;face+=wt*f;back+=wt*b;
 }
 return [y,x/total,face/total,back/total];
});
export function skull(a,y){
 let i=1;
 while(i+1<profile.length&&profile[i][0]<y)i++;
 const q=profileSkin[i],r=profileSkin[i-1],k=(y-r[0])/(q[0]-r[0]);
 const w=r[1]+k*(q[1]-r[1]),lo=r[3]+k*(q[3]-r[3]),hi=r[2]+k*(q[2]-r[2]);
 const f=cos(a),t=sin(a),x=t*w,u=abs(x);
 // A flatter facial plane lets the skin wrap the cheek and temple.
 const curve=f<0?f:Math.pow(f,.733);
 let z=(lo+hi+curve*(hi-lo))*.5;
 if(f>.093&&y>61&&y<229){
    const bump=(l,h,b,d)=>exp(-(((u-l)/b)**2+((y-h)/d)**2));
    const cheek=6.7*bump(46,150,22,16)+1.9*bump(50,127,19,15)-1.84*bump(57,115,14,21);
    const socket=-7.51*bump(32,169,23,14)+4.386*bump(32,167,13,6.4)+5.32*bump(31,185,22,9);
    const ridge=10.3*bump(0,155,8.7,25)+5.24*bump(0,142,8.7,21);
    const tip=14.47*bump(0,136.5,9.39,7.26)+10.19*bump(12.4,133,5.21,5.96)
       -5.83*bump(8.61,130,3.82,2.17)+4.11*bump(0,129,3.91,4.6);
    const lip=4.04*bump(7,99.5,14,3.6)+3.13*bump(6,108.4,10,3.6)+1.55*bump(4,117,2,6);
    const fold=-1.49*bump(22,107,5.53,10.8)-2.8*bump(29,90,13,13);
    z+=Math.min(1,f*3.)*(cheek+socket+ridge+tip+lip+fold);
 }
 return [x,y,z];
}
const scale=([x,y,z])=>[x*.001,y*.001,z*.001];

export function portrait(grid,layer,skin){
 layer(4);
 // Roughly three times as many samples across the face as the rear.
 grid(skin,86,profile.length-1,(u,v,row)=>{
   const t=(u-.5)*2,a=t*(1.196+1.945592654*Math.pow(t,4));
   return scale(skull(a,profile[row][0]));
 },.19,true);
 for(const side of [-1,1]){
   // The helix rolls over the concha with a small lobe below. A
   // branching ridge and tragus break up the inner bowl in side view.
   const rim=[[.08,70.9],[.72,71],[.95,77],[1,81],[.967,85.4],[.884,88],
      [.782,87.1],[.731,84.2],[.645,83.2],[.511,82.9],[.283,80.4],[.019,79.8]];
   grid(skin,34,rim.length-1,(u,v,j)=>{
     const [r,w]=rim[j],a=tau*u,y=cos(a),z=sin(a);
     const lobe=exp(-((y+.8)**2)*21);
     return scale([side*(w+2.63*y-1.66*z+1.47*lobe),
        151+30.2*r*y-r*r*(1.21*z+1.44*y*z),23+(15.6*z*(1+.145*y)-7.51*y)*r]);
   },.177,true);
   const ridge=(points,width)=>{
     grid(skin,8,points.length-1,(u,v,j)=>{
       const [y,z,depth]=points[j],a=points[Math.max(0,j-1)],b=points[Math.min(j+1,points.length-1)];
       const dy=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dy,dz);
       const r=width*(.175+.825*sin(v*PI)**.52);
       return scale([side*(depth+r*cos(tau*u)),y-r*sin(tau*u)*dz/l,z+r*sin(tau*u)*dy/l]);
     },.153,true);
   };
   ridge([[137,31,80],[141,25,81.9],[146,19.4,83.1],[153,16.4,84],[158,16.2,84.7],
      [163,17.4,85],[166.5,20,84.4],[169,25.6,81.6]],2.34);
   ridge([[159,16.6,84.6],[163,14.8,85.3],[167,13.6,85],[172,11.1,82.6]],1.95);
   ridge([[144,33.8,80.3],[147,32.1,81.4],[151.2,30.7,82.5],[154,30.6,81.2],[157,31.3,80]],3.72);
 }
 layer(5);
 // Graduated nape, tapered sides and a loose asymmetric part.
 function style(a,v,pad=0){
   const t=cos(a),s=sin(a);
   const front=1/(1+exp(16*(.57-t)));
   const trace=(2.64*sin(21*a)+1.57*sin(33*a-.2)+2.91*cos(14*a))*(.67-.19*front);
   const start=101+65*(t+1)+front*(10+4*s+1.4*sin(8*a))+trace+
     19*exp(-((t/.22)**2))-31*exp(-(((t-.293)/.143)**2));
   const lift=sin(v*1.5708),swell=sin(v*PI);
   const [x,y,z]=skull(a,start+(307.24-start)*lift);
   const fore=Math.max(t,0)*(.97-.28*s);
   const n=1.35*sin(11*a+1.3*v)+1.08*sin(7*a-2.8*v);
   const side=(1.52+1.13*sin(21*a)+10.38*swell**2+3.21*fore+(10*fore+n)*swell+pad)*cos(1.571*v);
   return [x+s*side-4.9*lift*lift-7.5*swell*fore,
     y+9*lift+fore*swell*(11.4+n)+pad*lift,z+t*side+2.5*v];
 }
 grid('#19191a',106,16,(u,v)=>scale(style(u*tau,v)),.131,true);
 const shades=['#241e1d','#191819','#1e1a19','#262121','#231c1a','#1c1a18'];
 function lock(index,angle,glide,root,end,width,depth,down,over){
   grid(shades[index%6],3,7,(u,v)=>{
     v=v**1.674;
     const r=u*2-1,t=1-v,q=sin(PI*v);
     const sweep=glide*(1.-v)+over*q+(down>10?glide*1.33*Math.sin(t*t*3.08):0);
     const a=angle+sweep+r*width*(.006+.71*Math.sqrt(v)+.441*q);
     const y=root*v+end*t;
     const w=depth*(1.-r*r*.86)*(.092+.411*Math.min(1,v*9)+.655*q)-3.5*v*v;
     const b=style(a,y,w);
     b[1]-=down*t*t*t;
     b[0]+=sin(a)*down*t*t*.153+(down>10?glide*down*t*t*.874:0);
     b[2]+=cos(a)*down*t*t*.289;
     return scale(b);
   },.181,false);
 }
 for(let i=0;i<48;i++){
   const a=tau*(i+.21*sin(i*2.62))/48,f=Math.max(0,cos(a));
   const h=.58+.167*sin(3.47*i);
   const end=(.063+.052*sin(7.38*i))*(1.-f)+f*.135;
   lock(i,a,(-.113+.04*cos(i*14))*(1+f),h,end,.115+.025*sin(i*13),3.9+3*f,3.2+3.42*sin(i*1.77),.041);
 }
 for(let i=0;i<41;i++){
   const phase=i*15.352,k=(i+.29*sin(phase))/40;
   const a=k*2.233-1.137,s=k>.581?1:-1;
   const cut=cos(a*.99),fall=10.6+16.6*cut+6.7*sin(phase/3)+7.91*cos(i*31.79);
   const w=i%5===0?.026:.102+.041*sin(phase);
   lock(i+2,a,s*(.096+.091*cut)+.054*sin(i*13.26),.717+.115*sin(phase),
     .004+.026*(1+sin(phase*2.21)),w,9.7+4.4*cos(phase/3),fall,-.422*s);
 }
 for(let i=0;i<19;i++){
   const a=tau*i/19;
   lock(i,a,-.473,.943,.363+.164*cos(1.63*i),.149,5.3+3.26*sin(i*3.81),0,.075);
 }
 // Thin tapered pieces sit over the part, temple and nape. Keep the
 // roots inside the scalp. The ends lie along the curvature of the head.
 for(let i=0;i<68;i++){
   const a=tau*(i+.451*sin(8.31*i))/68;
   const f=Math.max(0,cos(a)),s=sin(a-.29)>0?1:-1;
   const sweep=(.062+.064*f)*s+.043*sin(3.11*i);
   const h=.16+.084*sin(i*3.5);
   const drop=(6.67+4.17*cos(1.79*i))*(1.+f);
   grid(shades[i%6],2,5,(u,v)=>{
     const r=u*2-1,k=v*v*(3-2*v);
     const angle=a+sweep*(1-k)+(.022+.009*sin(i*7.91))*r*(.026+sin(v*2.62));
     const q=style(angle,v*h,(1-r*r*.77)*(.8+1.9*sin(PI*v))-1.17*k+f*1.37);
     q[1]-=drop*(1-v)**3;
     q[0]+=sin(angle)*drop*(1-v)**2*.174;
     q[2]+=cos(angle)*drop*(1-v)**2*.097;
     return scale(q);
   },.164,false);
 }
 layer(0);
}


// Local-space makeup, shadowing and fine features follow the skin, with
// analytic antialiasing for the normal behind-the-shoulder camera.
export const faceShader=`
 float bell(vec2 d,vec2 w){
   d/=w;return exp2(-1.38*dot(d,d));
 }
 float area(float d,float w){return 1.-smoothstep(-w,w,d);}
 vec3 face(vec3 color,vec3 p,vec3 n,vec3 v,vec3 k,vec4 expression){
   float blink=expression.x,attention=expression.y;
   vec3 a=p*1000.;
   float x=abs(a.x),y=a.y,z=a.z;
   vec2 u=vec2(x,y);
   vec2 e=u-vec2(32.,167.);
   float pixel=max(.23,.47*length(fwidth(u)));
   float focus=1.-smoothstep(2.,12.,pixel);
   float front=smoothstep(39.,87.,z);
   vec3 tone=color*vec3(1.024,.971,1.078);
   tone*=mix(vec3(.81,.704,.584),vec3(1.),smoothstep(54.,110.,y));
   tone*=1.-.42*bell(vec2(z,y)-vec2(17.,159.),vec2(8.,16.))*smoothstep(72.,83.,x);
   tone*=.84+.16*smoothstep(8.,81.,z);
   // Shade under the fringe, behind the ears and inside the helix.
   float ear=smoothstep(75.,82.,x)*bell(vec2(z,y)-vec2(21.,153.),vec2(22.,39.));
   float canal=bell(vec2(z,y)-vec2(25.,151.),vec2(5.9,7.7));
   tone*=1.-vec3(.425,.61,.653)*ear*canal;
   tone*=mix(vec3(1.),vec3(1.13,.947,.948),ear);
   float temple=bell(vec2(z,y)-vec2(62.,178.),vec2(15.,34.))*smoothstep(57.,72.,x);
   float fringe=smoothstep(189.,238.,y+.26*x+6.*sin(a.x*.108))*front;
   tone*=1.-.31*temple-.367*fringe;
   tone*=1.-.14*smoothstep(61.,75.,x)*bell(vec2(z,y)-vec2(18.,151.),vec2(24.,32.));
   vec3 skin=tone;
   float cheek=bell(u-vec2(48.,146.),vec2(23.,14.));
   skin*=mix(vec3(1.),vec3(1.028,.896,.869),cheek);
   skin*=1.-.233*bell(e,vec2(22.,12.));
   skin*=1.-.138*bell(vec2(x-5.,y-186.),vec2(4.,10.));
   skin*=1.-.173*bell(vec2(x-54.,y-180.),vec2(13.,32.));
   vec3 seed=fract(floor(a*1.75)*.1031);
   seed+=dot(seed,seed.yzx+33.33);
   float pore=fract((seed.x+seed.y)*seed.z);
   skin*=1.+(pore-.5)*.177*focus;
   float tint=sin(y*.641+.391*a.x)*sin(z*.323-.219*a.x);
   skin+=vec3(.009,.001,-.002)*tint*focus;
   float freckle=bell(u-vec2(43.,145.),vec2(22.,8.7));
   skin*=1.-.151*freckle*smoothstep(.95,.988,pore)*focus;
   skin*=1.-.081*bell(vec2(x-3.,y-117.),vec2(2.1,7.3));
   skin*=1.-.18*bell(u-vec2(20.,219.),vec2(51.,13.));
   skin*=1.-.22*bell(e-vec2(-8.,5.),vec2(14.,10.));
   skin*=1.-.15*bell(u-vec2(16.,134.),vec2(4.,9.));
   skin*=1.-.185*bell(u-vec2(18.+.63*(123.-y),118.),vec2(2.25,9.));
   skin*=1.-.21*bell(u-vec2(3.,119.),vec2(1.85,5.));
   skin*=1.-.07*bell(u-vec2(18.,114.),vec2(14.,5.));
   skin*=1.-.22*bell(u-vec2(8.86,130.),vec2(7.3,4.75));
   skin*=1.-.164*bell(e-vec2(.4,11.),vec2(21.,6.));
   skin*=1.-.143*bell(u-vec2(11.,149.),vec2(5.,16.));
   skin+=vec3(.046,.024,.014)*bell(u-vec2(0.,152.),vec2(5.,26.));
   skin*=1.-.11*bell(u-vec2(23.,111.),vec2(5.,13.));
   skin*=1.-.27*bell(u-vec2(3.,126.),vec2(13.,4.7));
   skin*=1.-.911*bell(u-vec2(9.,130.+.17*(x-9.)),vec2(4.1,1.75));
   // Short stubble at the jaw. A central notch defines the upper lip.
   float whisker=bell(u-vec2(15.,89.),vec2(41.,19.))+.47*bell(u-vec2(12.,114.),vec2(11.,5.));
   whisker+=.47*bell(u-vec2(49.,106.),vec2(13.,17.));
   whisker*=expression.z;
   skin*=1.-vec3(.258,.153,.081)*whisker;
   skin*=1.-.283*whisker*focus*smoothstep(.796,.847,pore);
   skin*=1.-.34*expression.z*bell(a.xy-vec2(40.3,151.26),vec2(.966,.865));
   float mouth=103.-.018*x+(.0039+.0042*expression.w)*x*x+.83*exp(-x*x*.079)+.43*sin(a.x*.163);
   float h=y-mouth;
   float lips=area(x-24.,pixel+2.);
   float depth=max(0.,1.-x*x/562.);
   float bow=5.47-2.57*exp(-x*x*.043);
   float top=area(h-bow*depth,pixel+1.);
   float base=area(-h-7.21*depth,pixel+1.1);
   skin=mix(skin,skin*mix(vec3(.644,.328,.404),vec3(.913,.554,.574),smoothstep(-1.,2.,-h)),lips*top*base);
   skin*=1.-.783*lips*area(abs(h)-.911,pixel+.633);
   skin*=1.-.457*bell(u-vec2(22.6,105.),vec2(2.63,2.74));
   skin+=vec3(.093,.059,.042)*bell(vec2(x,h+3.1),vec2(10.,1.148));
   skin*=1.-.156*bell(u-vec2(4.,92.),vec2(14.,3.6));
   // Arch, upper lid fold and almond-shaped sclera.
   float b=abs(e.x);
   float ridge=184.2+1.73*expression.w+.136*e.x-.046*max(0.,-e.x)-.42*max(e.x-6.,0.)+.34*sin(x*.303)+.395*sign(a.x);
   float hairLine=sin(e.x*3.423+(y-x)*(.55+.25*sin(.78*x))+.235*sin(7.3*y));
   float brow=area(b-21.87,pixel+3.06)*area(abs(y-ridge)-(3.43+.81*min(1.,expression.z)-.109*b+.42*hairLine),pixel+1.47);
   skin=mix(skin,vec3(.021,.013,.012),brow*(.926+.04*hairLine+.03*pore));
   float f=pow(max(0.,1.-e.x*e.x/220.),.71);
   float high=y-166.36-.097*e.x+.282*sign(a.x);
   float lid=mix(4.71,-2.44,blink)*f;
   float lower=-3.57*f+1.674*blink*f;
   float mask=area(b-15.,pixel+.51);
   skin*=1.-.41*mask*area(abs(high-lid-2.77)-.43,pixel+.745);
   skin*=1.-.153*mask*area(abs(high-lower+2.13)-.652,pixel+.96);
   skin*=1.-.324*mask*area(abs(high-lower)-.444,pixel+.611);
   skin*=1.-.143*bell(e-vec2(1.,-7.62),vec2(14.,2.25));
   float eye=area(high-lid,pixel)*area(lower-high,pixel+.33)*mask*(1.-blink);
   vec2 aim=e-vec2(-.516+attention*sign(a.x),.413);
   float ir=length(aim);
   vec3 white=mix(vec3(.339,.321,.301),vec3(.289,.149,.133),.78*smoothstep(8.8,14.,b));
   white*=1.-.42*smoothstep(-.1,4.,high)-.211*(b/15.);
   vec3 iris=mix(vec3(.087,.031,.014),vec3(.009,.007,.006),smoothstep(3.24,5.62,ir));
   iris*=.717-.134*aim.y+.108*sin(23.*atan(aim.y,aim.x));
   iris=mix(iris,vec3(.004,.002,.001),area(ir-2.74,pixel));
   vec3 eyeColor=mix(white,iris,area(ir-6.11,pixel+.081));
   vec2 glint=aim-vec2(1.641*sign(a.x),1.246);
   eyeColor+=vec3(.92,.88,.81)*bell(glint,vec2(.875,.728));
   eyeColor+=vec3(.247,.265,.282)*bell(aim+vec2(1.8*sign(a.x),1.97),vec2(1.144,.642));
   eyeColor+=vec3(.048,.049,.054)*bell(aim-vec2(-1.,2.79),vec2(4.36,.62));
   eyeColor*=1.-.402*area(abs(high-lid+.711)-.53,pixel+1.);
   skin=mix(skin,eyeColor,eye);
   skin+=vec3(.074,.054,.038)*mask*focus*area(abs(high-lower+.366)-.35,pixel+.36);
   skin=mix(skin,vec3(.031,.018,.014),.931*mask*area(abs(high-lid-.236)-.903,pixel+.416));
   skin*=1.-.083*bell(e+vec2(0.,7.65),vec2(13.,3.235));
   tone=mix(tone,skin,front*(.736+.264*focus));
   tone*=1.-.35*bell(vec2(z,y)-vec2(23.,149.),vec2(8.1,11.1))*smoothstep(76.,83.,x);
   tone*=1.-.251*bell(vec2(z,y)-vec2(-26.,115.),vec2(41.,23.));
   tone*=1.-.46*bell(vec2(x-82.,y-155.),vec2(6.1,14.1))*smoothstep(12.,22.,z);
   float spec=pow(max(0.,dot(n,normalize(v+k))),34.);
   float key=max(.0,dot(n,k)*.81+.19);
   float sun=day*(.028+1.024*key)+.239;
   vec3 diffuse=vec3(.423,.469,.556)*(.746+.321*n.y)+vec3(.843,.753,.664)*sun;
   return tone*diffuse+vec3(.052,.049,.046)*spec;
 }
 vec3 haircut(vec3 c,vec3 p,vec3 n,vec3 v,vec3 k){
   float side=abs(p.x);
   float fade=1.-smoothstep(.138,.216-.316*max(0.,.012-p.z),p.y);
   vec2 st=p.xz-vec2(.0,.021);
   float t=atan(st.x,st.y);
   float flow=t+(.367-p.y)*2.34+sin(t*4.+p.y*21.)*.041;
   float hue=sin(89.*flow-7.*sin(p.y*14.6+5.*flow));
   float phase=flow*391.+sin(t*17.-p.y*23.1)*4.+8.*sin(t*1.96+p.y*13.);
   float hair=sin(phase)+.52*sin(phase*1.236)+.935*hue;
   float shade=.5+.5*dot(n,k);
   float shine=pow(max(.0,dot(n,normalize(.6*v+k))),8.);
   float cut=fade*max(.51,smoothstep(.054,.078,side));
   c=mix(c,vec3(.127,.072,.057),cut*.346);
   float aa=1.-smoothstep(1.44,4.,fwidth(phase));
   vec3 tangent=normalize(vec3(st.x*.38-.017,st.y*.34+.018,st.y*.414)+vec3(.008,-.094,.007));
   float spec=dot(tangent,normalize(.62*v+k));
   float streak=pow(max(0.,1.-spec*spec),16.);
   c+=vec3(.014,.012,.012)*streak*(.751+.106*hair*aa);
   return c*(.628+.586*shade+.147*hair*aa)+vec3(.022,.02,.019)*shine*(1.+.19*aa*hair);
 }
`;
