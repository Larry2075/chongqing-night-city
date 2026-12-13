// Original traveller. All dimensions are in millimetres until the surface
// is sampled, so a crease, nostril or eye never needs a separate draw.
const {sin,cos,exp,abs,PI}=Math;
const tau=2*PI;
const profile=[
 // height, transverse radius, face, occiput
 [58,1,94,89],[61,18,108,63],[66,27,115,43],[72,36,119,32],
 [79,44,120,21],[86,52,117,9],[94,57,121,-4],[99,61,122,-13],
 [104,63,122,-18],[109,65,122,-24],[114,67,120,-29],[120,70,118,-35],
 [124,71,117,-40],[128,72,117,-46],[132,74,118,-51],[137,75,119,-56],
 [142,77,119,-60],[150,78,120,-64],[156,78,119,-66],[162,77,118,-67],
 [168,77,117,-69],[174,76,118,-71],[181,76,119,-73],[187,76,120,-75],
 [194,76,120,-76],[201,76,118,-76],[212,77,117,-75],[227,77,115,-73],
 [241,76,111,-68],[258,72,104,-61],[276,61,91,-51],[290,47,76,-34],
 [303,28,55,-12],[307,11,32,9],[308,.7,22,20]
];
function skull(a,y){
 let i=1;
 while(i+2<profile.length&&profile[i][0]<y)i++;
 const q=profile[i],r=profile[i-1],k=(y-r[0])/(q[0]-r[0]);
 const w=r[1]+k*(q[1]-r[1]),lo=r[3]+k*(q[3]-r[3]),hi=r[2]+k*(q[2]-r[2]);
 const f=cos(a),t=sin(a),x=t*w,u=abs(x);
 // A flatter facial plane lets the skin wrap the cheek and temple.
 const curve=f<0?f:Math.pow(f,.733);
 let z=(lo+hi+curve*(hi-lo))*.5;
 if(f>.093&&y>61&&y<229){
    const bump=(l,h,b,d)=>exp(-(((u-l)/b)**2+((y-h)/d)**2));
    const cheek=5.2*bump(42,150,25,17)+2.7*bump(50,127,19,15);
    const socket=-5.12*bump(32,169,19,13)+2.46*bump(32,167,13,6.4)+3.26*bump(32,185,22,8);
    const ridge=10.7*bump(0,155,7.5,24)+5.24*bump(0,142,9.1,21);
    const tip=12.04*bump(0,137.5,10.59,7.72)+8.09*bump(11.8,132,6.189,6.17);
    const lip=3.67*bump(7,99.5,14,3.6)+3.13*bump(6,108.4,10,3.6)+1.55*bump(4,117,2,6);
    const fold=-1.49*bump(22,107,5.53,10.8)-2.8*bump(29,90,13,13);
    z+=Math.min(1,f*3.)*(cheek+socket+ridge+tip+lip+fold);
 }
 return [x,y,z];
}
const scale=([x,y,z])=>[x*.001,y*.001,z*.001];

export function portrait(grid,layer,skin){
 layer(4);
 // Roughly three times as many samples across the face as the rear.
 grid(skin,60,profile.length-1,(u,v,row)=>{
   const t=(u-.5)*2,a=t*(1.71+1.431592654*Math.pow(t,6));
   return scale(skull(a,profile[row][0]));
 },.19,true);
 for(const side of [-1,1]){
   // A raised outer fold surrounds the recessed concha.
   grid(skin,13,6,(u,v,j)=>{
     const [r,w]=[[.16,73],[.62,76],[.99,81],[1,86],[.86,88],[.59,83],[.047,82]][j];
     const y=cos(tau*u),z=sin(tau*u);
     return scale([side*(w+3.2*y-2.41*z),154+26.4*r*y,26+(12.8*z-6.6*y)*r]);
   },.163,true);
 }
 layer(5);
 // Sweep the hair backwards across the crown, keeping the base in contact
 // with the scalp through the temple, around the ear and into the nape.
 function style(a,v,extra=0){
   const t=cos(a),s=sin(a),r=abs(s);
   const front=1/(1+exp(13*(.526-t)));
   const start=112+60*(t+1)+front*(5.5+6*s+3.34*sin(a*8.5))+
     20*exp(-((t/.25)**2))-17*exp(-(((t-.33)/.146)**2));
   const b=sin(v*1.5707963),o=sin(v*PI);
   const [x,y,z]=skull(a,start+(307.84-start)*b);
   const quiff=Math.max(t,0)*(.83-.36*s);
   const length=(5.2+3.1*o+(14*o+3)*quiff+2.19*sin(11*a)*o+extra)*cos(1.571*v);
   return scale([x+s*length-5*v*v-4*o*quiff,y-1+9*b+quiff*o*18+extra*v,
     z+t*length+3.1*v-3*b]);
 }
 grid('#241d1b',45,10,(u,v)=>style(u*tau,v),.221,true);
 const shades=['#291f1a','#2c221e','#1e1918','#342823','#231a18','#281e19'];
 // Curved tapered locks on the fringe, temples and nape. Each ribbon
 // intersects the cap along both edges so none float free in profile.
 for(let i=0;i<41;i++){
   const a=tau*(i+.253*sin(i*2.62))/41,f=Math.max(0,cos(a));
   const w=.14+.019*sin(47*i)+.044*f;
   const cut=.249+.169*(1+sin(i*31))+.161*f;
   grid(shades[i%6],3,5,(u,k)=>{
     const v=.007+k*cut;
     const t=a+.761*v*f+.117*v+(.123-.021*k)*sin(k*PI)*f+(2*u-1)*w*(1-.62*k);
     const pad=-1.71+(3.311+3.7*f)*sin(PI*u)*sin(PI*k);
     const [x,y,z]=style(t,v,pad);
     return [x,y-.001*(1.4+11.62*f+5.08*sin(14.17*i))*sin(u*PI)*(1.-k)**3,z];
   },.184,false);
 }
 layer(0);
}


// Local-space makeup, shadowing and fine features follow the skin, with
// analytic antialiasing for the normal behind-the-shoulder camera.
export const faceShader=`
 uniform float blink;
 float bell(vec2 d,vec2 w){
   d/=w;return exp2(-1.38*dot(d,d));
 }
 float area(float d,float w){return 1.-smoothstep(-w,w,d);}
 vec3 face(vec3 color,vec3 p,vec3 n,vec3 v,vec3 k){
   vec3 a=p*1000.;
   float x=abs(a.x),y=a.y,z=a.z;
   vec2 u=vec2(x,y);
   vec2 e=u-vec2(32.,167.);
   float pixel=max(.23,.47*length(fwidth(u)));
   float focus=1.-smoothstep(2.,12.,pixel);
   float front=smoothstep(46.,93.,z);
   vec3 tone=color*vec3(1.061,1.014,1.06);
   tone*=mix(vec3(.81,.704,.584),vec3(1.),smoothstep(54.,110.,y));
   tone*=1.-.42*bell(vec2(z,y)-vec2(17.,159.),vec2(8.,16.))*smoothstep(72.,83.,x);
   tone*=.84+.16*smoothstep(8.,81.,z);
   vec3 skin=tone;
   float cheek=bell(u-vec2(48.,146.),vec2(23.,14.));
   skin*=mix(vec3(1.),vec3(1.028,.896,.869),cheek);
   skin*=1.-.233*bell(e,vec2(22.,12.));
   skin*=1.-.138*bell(vec2(x-5.,y-186.),vec2(4.,10.));
   skin*=1.-.173*bell(vec2(x-54.,y-180.),vec2(13.,32.));
   float pore=fract(sin(dot(floor(a*2.46),vec3(8.93,17.764,11.431)))*1731.);
   skin*=1.+(pore-.5)*.083*focus;
   skin*=1.-.164*bell(e-vec2(.4,11.),vec2(21.,6.));
   skin*=1.-.143*bell(u-vec2(11.,149.),vec2(5.,16.));
   skin+=vec3(.046,.024,.014)*bell(u-vec2(0.,152.),vec2(5.,26.));
   skin*=1.-.11*bell(u-vec2(23.,111.),vec2(5.,13.));
   skin*=1.-.27*bell(u-vec2(3.,126.),vec2(13.,4.7));
   skin*=1.-.781*bell(u-vec2(9.,130.+.216*(x-9.)),vec2(4.68,1.66));
   // Short stubble at the jaw. A central notch defines the upper lip.
   float whisker=bell(u-vec2(15.,89.),vec2(41.,19.))+.47*bell(u-vec2(12.,114.),vec2(11.,5.));
   skin*=1.-vec3(.194,.113,.003)*whisker;
   float mouth=103.+.011*x+.0057*x*x+.91*exp(-x*x*.079);
   float h=y-mouth;
   float lips=area(x-23.,pixel+2.);
   float depth=max(0.,1.-x*x/535.);
   float bow=5.47-2.57*exp(-x*x*.043);
   float top=area(h-bow*depth,pixel+1.);
   float base=area(-h-6.34*depth,pixel+1.1);
   skin=mix(skin,skin*mix(vec3(.68,.343,.418),vec3(.981,.584,.682),smoothstep(-1.,2.,-h)),lips*top*base);
   skin*=1.-.712*lips*area(abs(h)-.911,pixel+.633);
   skin*=1.-.225*bell(u-vec2(21.4,106.),vec2(2.63,2.74));
   skin+=vec3(.093,.059,.042)*bell(vec2(x,h+3.1),vec2(10.,1.148));
   skin*=1.-.156*bell(u-vec2(4.,93.),vec2(12.,3.6));
   // Arch, upper lid fold and almond-shaped sclera.
   float b=abs(e.x);
   float ridge=185.8+.125*e.x-.101*max(0.,-e.x)-.428*max(e.x-8.,0.)+.17*sin(x*1.73);
   float brow=area(b-20.,pixel+2.)*area(abs(y-ridge)-(3.24-.081*b),pixel+1.05);
   skin=mix(skin,vec3(.028,.012,.009),brow*(.864+.057*sin(e.x*4.93+(y-x)*.53)));
   float f=sqrt(max(0.,1.-e.x*e.x/212.));
   float high=y-166.9-.091*e.x;
   float lid=mix(4.12,-2.19,blink)*f;
   float lower=-3.24*f+1.1*blink*f;
   float mask=area(b-14.86,pixel+.382);
   skin*=1.-.36*mask*area(abs(high-lid-2.991)-.489,pixel+.696);
   skin*=1.-.202*mask*area(abs(high-lower+1.69)-.493,pixel+.696);
   float eye=area(high-lid,pixel)*area(lower-high,pixel+.33)*mask;
   vec2 aim=e-vec2(-.12,1.02);
   float ir=length(aim);
   vec3 white=vec3(.444,.36,.309)*(1.-.47*smoothstep(.0,4.,high)-.235*(b/15.));
   vec3 iris=mix(vec3(.068,.026,.015),vec3(.009,.007,.006),smoothstep(3.24,5.62,ir));
   iris*=.53-.21*aim.y;
   iris=mix(iris,vec3(.004,.002,.001),area(ir-2.74,pixel));
   vec3 eyeColor=mix(white,iris,area(ir-5.54,pixel+.081));
   vec2 glint=aim-vec2(1.641*sign(a.x),1.246);
   eyeColor+=vec3(1.41,1.21,1.07)*bell(glint,vec2(1.016,.834));
   eyeColor+=vec3(.247,.265,.282)*bell(aim+vec2(1.8*sign(a.x),1.97),vec2(1.144,.642));
   skin=mix(skin,eyeColor,eye);
   skin=mix(skin,vec3(.031,.018,.014),.931*mask*area(abs(high-lid-.26)-.778,pixel+.416));
   skin*=1.-.083*bell(e+vec2(0.,7.65),vec2(13.,3.235));
   tone=mix(tone,skin,front*(.456+.544*focus));
   tone*=1.-.46*bell(vec2(x-82.,y-155.),vec2(6.1,14.1))*smoothstep(12.,22.,z);
   float spec=pow(max(0.,dot(n,normalize(v+k))),34.);
   float key=max(.0,dot(n,k)*.81+.19);
   float sun=day*(.065+.868*key)+.287;
   vec3 diffuse=vec3(.451,.545,.636)*(.807+.314*n.y)+vec3(.716,.652,.564)*sun;
   return tone*diffuse+vec3(.032,.03,.027)*spec;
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
   float cut=fade*max(.32,smoothstep(.054,.078,side));
   c=mix(c,vec3(.102,.058,.044),cut*.431);
   float aa=1.-smoothstep(1.44,4.,fwidth(phase));
   return c*(.628+.586*shade+.147*hair*aa)+vec3(.034,.029,.024)*shine*(1.+.19*aa*hair);
 }
`;
