import * as T from 'three';
import {highSquare} from './plaza-plan.js';
import {point,bearing,rect} from './gateway-plan.js';
import {levels,UNIT} from '../data/site-survey.js';

// The architect gives the clear opening as 7 × 12.8 m, the monument as
// 4 × 12 m. The chamber, gate fittings and interior displays are original.
const [left,right]=highSquare.slice(6,8);
const length=Math.hypot(right[0]-left[0],right[1]-left[1]);
export const gateYaw=Math.atan2(left[1]-right[1],right[0]-left[0]);
const c=Math.cos(gateYaw),s=Math.sin(gateYaw);
const low=levels.plazaLower,top=levels.square;
const radius=3.5*UNIT,spring=12.8*UNIT-radius;
export function gateAt(u,d,h=0){
 const a=u+length/2;
 return [left[0]+c*a+s*d,low+h,left[1]-s*a+c*d];
}
const plan=(u,d)=>{const [x,,z]=gateAt(u,d);return [x,z];};
const rectangle=(a,b,x,z)=>[plan(a,b),plan(x,b),plan(x,z),plan(a,z)];

export function chaotianmen({mat,box,beam,put,panel,solid,tex,district,tile}){
 const iron=mat('#38373a'),black=mat('#281f21'),cap=mat('#aca08e');
 const bronze=mat('#b18954',{metalness:.58}),lip=mat('#89735d');
 const wood=mat('#733725'),stave=mat('#522920'),red=mat('#942c23',{emissive:'#c23417',emissiveIntensity:.459});
 const warm=mat('#ffcb8a',{emissive:'#ffaf54',emissiveIntensity:1.172});
 const pale=mat('#ffe7c5',{emissive:'#ffcea0',emissiveIntensity:.826});
 const stone=mat('#ffffff',{roughness:.79,map:tex(192,192,(ctx,w,h)=>{
   let seed=8137;
   const rand=()=>((seed=seed*16807%2147483647)/2147483647);
   ctx.fillStyle='#504440';ctx.fillRect(0,0,w,h);
   for(let j=0;j<6;j++)for(let i=-1;i<3;i++){
      const x=i*64+(j%2?32:0),y=j*32;
      ctx.fillStyle=['#8c7968','#927e6a','#9f8b74','#8a796b','#7e7164','#a6907a','#837467'][Math.floor(rand()*7)];
      ctx.fillRect(x+.68,y+.54,63.1,31.15);
      ctx.fillStyle='#f2dabb55';ctx.fillRect(x+1,y+.54,62,.93);
      ctx.fillStyle='#42333258';ctx.fillRect(x+2,y+29.9,60,1.26);
      for(let j=0;j<126;j++){
         ctx.fillStyle=j%2?'#f6dbb223':'#4837352b';
         ctx.fillRect(x+rand()*58,y+1+rand()*30,6*rand(),.3+rand()*1.35);
      }
   }
 },[.429,.475])});
 const B=(u,h,d,w,t,l,m)=>box(w,t,l,m,...gateAt(u,d,h),gateYaw);
 const arc=(a,r,d)=>gateAt(r*Math.cos(a),d,spring+r*Math.sin(a));
 const block=(a,b,x,z,h)=>district.polygon([rectangle(a,b,x,z)],low-.045,low+h);

 // Excavate a walkable opening connected to the actual lower pavement.
 // Behind the door leaves the barrel opens onto a small vaulted hall.
 const r=radius,inside=2.037,throat=-2.206,end=-7.389,ceiling=4.788;
 const pocket=[[-r,0],[-r,throat],[-inside,throat],[-inside,end],[inside,end],[inside,throat],[r,throat],[r,0]];
 const wall=[...highSquare.slice(0,7),...pocket.map(p=>plan(...p)),...highSquare.slice(7)];
 solid(wall,2.47,low+ceiling-2.47,stone);
 district.polygon([wall],2.47,low+ceiling);
 solid(highSquare,low+ceiling,top-low-ceiling,tile,stone);
 district.terrain(highSquare,top);district.polygon([highSquare],low+ceiling,top-.042);
 const vault=new T.Shape();
 vault.moveTo(-r,spring);vault.absarc(0,spring,r,Math.PI,0,true);
 vault.lineTo(r,ceiling);vault.lineTo(-r,ceiling);vault.closePath();
 const arch=new T.ExtrudeGeometry(vault,{depth:.024-throat,bevelEnabled:false,curveSegments:14});
 put(new T.Mesh(arch,stone),...gateAt(0,throat),0,gateYaw);
 const stones=[cap,mat('#bbaa90'),mat('#9c8e7b'),mat('#958977'),mat('#ab9477')];
 for(const k of [-1,1]){
   const a=r+.147;
   for(let j=0;j<12;j++)B(k*a,(j+.5)*spring/12,.03,.299,spring/12-.009,.293,stones[(j+2)%5]);
   B(k*a,.166,.047,.473,.333,.346,lip);
   B(k*a,.347,.054,.429,.071,.369,cap);
   B(k*a,spring,.042,.411,.113,.342,cap);
   B(k*(r+.354),spring/2,.016,.049,spring,.147,bronze);
   B(k*(r+.234),.394,.215,.238,.08,.058,warm);
   B(k*1.691,1.026,.055,.073,2.043,.147,lip);
   // Two open door leaves run back along the walls of the archway.
   B(k*(r-.069),1.603,-.983,.137,3.238,1.625,stave);
   for(let m=0;m<7;m++)B(k*(r-.122),1.609,-1.679+m*.232,.05,3.183,.21,wood);
   for(let j=0;j<=6;j++){
     const y=.113+j*.488;
     B(k*(r-.153),y,-.98,.048,j===0||j===6?.146:.079,1.61,iron);
     for(let i=0;i<=5;i++)B(k*(r-.182),y,-.33-.256*i,.038,.051,.047,bronze);
   }
   for(const q of [-.214,-1.712]){
     B(k*(r-.162),1.561,q,.045,3.148,.081,black);
     B(k*(r-.167),1.003,q,.084,.188,.129,bronze);
   }
   block(k*.999,-1.862,k*1.523,.229,3.268);
   // Suspended red lanterns, sconce, tassel and cut stone arch bands.
   const x=k*2.069;
   B(x,3.776,.241,.102,.113,.501,bronze);
   B(x,3.539,.419,.036,.455,.034,black);
   B(x,3.201,.422,.286,.337,.287,red);
   B(x,3.194,.422,.226,.459,.226,warm);
   for(const h of [2.977,3.413])B(x,h,.422,.253,.076,.25,bronze);
   for(let j=-1;j<=1;j++)B(x+j*.042,2.839,.421,.022,.246,.043,red);
   for(const u of [1.083,1.996])B(k*u,.012,-4.479,.072,.021,5.784,bronze);
   B(k*.928,.012,-3.682,.034,.017,7.313,lip);
 }
 const n=23;
 for(let i=0;i<n;i++){
   const a=(i+.5)*Math.PI/n;
   for(const [rr,w,d,w0] of [[r+.147,.298,.249,.028],[r+.361,.089,.137,.034]]){
     const keystone=i===(n-1)/2;
     box(Math.PI*rr/n-.008,w,keystone?d+.113:d,keystone?cap:stones[i%5],...arc(a,rr,w0),gateYaw).rotateZ(a-Math.PI/2);
   }
   for(const d of [-.222,-1.944])beam(arc(i*Math.PI/n,r-.023,d),arc((i+1)*Math.PI/n,r-.023,d),.043,d===-.222?bronze:warm);
 }
 // Sandstone parapet and coping continue across the full mouth.
 B(0,5.392,.069,length,.235,.331,lip);
 B(0,5.329,.244,length,.058,.044,bronze);
 B(0,5.245,.134,length,.048,.156,warm);
 B(0,5.655,-.024,length,.287,.494,stones[3]);
 const half=length/2;
 for(let i=0;i<14;i++){
   const a=length*(i+.5)/14-half;
   B(a,5.955,-.017,.589,.398,.453,stones[i%3]);
   B(a,6.169,-.017,.622,.066,.487,cap);
   B(a,5.731,-.276,.51,.044,.043,bronze);
 }
 district.polygon([rectangle(-half,-.266,half,.236)],top-.078,top+.583);
 for(const x of [-4.67,-2.974,2.974,4.67]){
   B(x,2.523,.035,.218,5.166,.117,lip);
   B(x,.244,.066,.347,.463,.253,stones[2]);
   B(x,.54,.16,.14,.091,.196,warm);
   B(x,4.945,.043,.364,.361,.17,stones[4]);
 }

 // Light wells frame a carved, stepped river silhouette. Author the
 // relief procedurally so the small gallery needs no extra image.
 const back=end+.072;
 B(0,1.531,back,3.748,2.948,.156,black);
 B(0,1.667,back+.077,3.426,2.314,.083,iron);
 for(const k of [-1,1]){
   const q=1.808*k;
   B(q,1.51,back+.129,.054,2.934,.046,bronze);
   B(q*.926,1.63,back+.137,.026,2.231,.031,warm);
   B(k*1.94,1.84,-4.777,.171,3.694,5.143,iron);
   B(k*1.725,3.195,-4.777,.438,.333,5.143,lip);
   B(k*1.619,3.01,-4.777,.14,.081,5.143,warm);
   B(k*1.801,.266,-4.777,.317,.516,5.143,stave);
   B(k*1.774,.537,-4.777,.343,.075,5.143,bronze);
   B(k*1.713,.123,-4.777,.028,.044,5.143,pale);
   block(k*1.593,-7.36,k*2.046,-2.171,3.442);
   for(let i=0;i<=6;i++){
     const v=-2.332-.792*i;
     B(k*1.785,1.788,v,.189,2.797,.133,bronze);
     B(k*1.698,1.728,v,.093,2.212,.064,wood);
     if(i===6)break;
     for(let j=0;j<8;j++)B(k*1.845,1.708,v-.096-.086*j,.059,2.186,.027,lip);
     if(i%2===0){
       B(k*1.69,1.426,v-.421,.239,.438,.153,black);
       B(k*1.572,1.426,v-.421,.061,.326,.103,warm);
     }
   }
 }
 for(let i=0;i<35;i++){
   const x=(i-17)*.089;
   const crest=1.36+.22*Math.sin(2.749*x)+.081*Math.sin(x*9.41)+.126*Math.sin(i*57.536);
   B(x,.5*(crest+.798),back+.138,.089,crest-.798,.045,lip);
   const y=.926+Math.sin(x*3.203)*.136;
   B(x,(y+.676)*.5,back+.172,.088,y-.676,.052,stave);
   B(x,y,back+.201,.087,.036,.021,bronze);
 }
 for(let i=0;i<8;i++){
   const t=Math.sin((i/7)*Math.PI);
   B(.692+i*.091,1.648,back+.172,.089,.725*t+.132,.084,bronze);
   B(.692+i*.091,1.645,back+.233,.072,.693*t+.136,.036,wood);
 }
 for(let i=0;i<=3;i++){
   const v=-2.296-1.526*i;
   B(0,3.624,v,3.491,.18,.184,stave);
   B(0,3.51,v,3.117,.095,.126,bronze);
   B(0,3.434,v,2.68,.034,.081,pale);
 }
 B(0,3.762,-4.792,4.061,.148,5.162,iron);
 B(0,2.335,back+.19,2.519,.55,.091,stave);
 B(0,.598,back+.166,3.357,.061,.057,bronze);
 panel('朝天门',...gateAt(0,back+.247,2.335),2.336,.471,
    {angle:gateYaw,bg:'#492922',fg:'#f5d49b',subtitle:'CHAOTIANMEN    /    180 m'});
 block(-1.91,end,1.91,back+.271,3.69);
 // Bronze setts and a red line of side lights lead out to the wharf.
 for(const k of [-1,1])for(let j=0;j<=7;j++){
    B(k*.772,.005,.34-.961*j,.109,.01,.194,black);
    B(k*.772,.016,.34-.961*j,.051,.012,.141,warm);
 }
 stele({box,beam,district,panel,bronze,lip,iron,cap,black,warm,stave});
}

function stele({box,beam,district,panel,bronze,lip,iron,cap,black,warm,stave}){
 const u=-2.631,t=-21.918,w=4*UNIT,h=12*UNIT,base=levels.square;
 const P=(a,y,v)=>point(u+a,base+y,t-v);
 const B=(a,y,v,W,H,D,m)=>box(W,H,D,m,...P(a,y,v),bearing);
 const lay=(y,H,W,D,m)=>B(0,y,0,W,H,D,m);
 lay(.078,.192,2.086,1.146,lip);
 lay(.174,.023,2.112,1.166,bronze);
 lay(.264,.188,1.828,.954,iron);
 lay(.384,.083,1.731,.864,cap);
 lay(.511,.194,1.547,.791,stave);
 lay((.586+h)/2,h-.586,w,.679,lip);
 for(const k of [-1,1]){
   B(k*.678,2.357,0,.062,3.362,.712,cap);
   B(k*.614,2.314,0,.033,3.309,.716,bronze);
   B(0,2.359,k*.341,1.138,3.32,.069,black);
   B(0,2.359,k*.382,1.076,3.132,.028,bronze);
   panel('古渝雄关',...P(0,2.359,k*.406),1.046,3.086,
      {bg:'#3b2c27',fg:'#e6c395',vertical:true,angle:bearing+(k<0?Math.PI:0)});
   B(0,.532,k*.411,1.191,.035,.072,warm);
   for(const j of [-1,1])B(k*.846,.277,j*.493,.078,.111,.036,bronze);
 }
 lay(h-.149,.073,1.416,.756,bronze);
 lay(h-.059,.119,1.469,.789,cap);
 district.polygon([rect(u-1.042,t-.585,u+1.042,t+.585)],base-.108,base+.341);
 district.polygon([rect(u-.787,t-.408,u+.787,t+.408)],base+.312,base+h);
 for(let j=0;j<48;j++){
   const q=i=>P(1.893*Math.cos(i*Math.PI/24),.003,1.311*Math.sin(i*Math.PI/24));
   beam(q(j),q(j+1),.031,bronze);
 }
}
