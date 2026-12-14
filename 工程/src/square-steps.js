import {levels} from '../data/site-survey.js';
import {highSquare,lowSquare} from './plaza-plan.js';
import {grove} from './plantings.js';
import {gatewayPlan} from './gateway-plan.js';

export function plazaFurniture({box,beam,mat,panel,district},podium){
 const stone=mat('#9e978d'),lip=mat('#c5bba9'),dark=mat('#3e464b'),iron=mat('#515254');
 const flare=mat('#ffcb86',{emissive:'#ffbf6d',emissiveIntensity:1.03});
 const bronze=mat('#967448',{metalness:.63}),seat=mat('#915b37'),timber=mat('#5c4638');
 const lawn=mat('#46533c');
 const upper=levels.square,low=levels.plazaLower;
 function barricade(a,b,level,raised=false,city=false){
   const [x,z]=a,dx=b[0]-x,dz=b[1]-z,L=Math.hypot(dx,dz),n=Math.ceil(L/.794);
   const angle=Math.atan2(-dz,dx),p=(u,h,r=0)=>[x+u*dx-r*dz/L,level+h,z+u*dz+r*dx/L];
   for(const [h,w,m] of [[.019,.142,stone],[.157,.037,iron],[.286,.022,bronze],[.444,.047,dark]])beam(p(0,h),p(1,h),w,m);
   if(raised){
     beam(p(0,-.198),p(1,-.198),.332,lip);
     beam(p(0,-.395),p(1,-.395),.184,dark);
     beam(p(0,-.317,.165),p(1,-.317,.165),.032,flare);
   }
   for(let i=0;i<n;i++){
     box(.041,.419,.047,iron,...p(i/n,.227),angle);
     if(i%4===0){
       box(.155,.415,.156,stone,...p(i/n,.254),angle);
       box(.17,.056,.18,bronze,...p(i/n,.475),angle);
       box(.118,.071,.124,flare,...p(i/n,.398),angle);
     }
   }
   const plan=(u,d)=>{const [a,,b]=p(u,0,d);return [a,b];};
   district.polygon([[plan(0,-.066),plan(1,-.066),plan(1,.066),plan(0,.066)]],level-.139,level+.468);
   if(city){
      for(let k=0;k<L;k+=2.95){
        const f=k/L;
        box(.365,upper-low-.311,.24,stone,...p(f,(low-upper)*.5-.204),angle);
        box(.426,.351,.337,dark,...p(f,low-upper+.137),angle);
        box(.249,.074,.148,flare,...p(f,low-upper+.357,.181),angle);
      }
   }
 }
 const {approach}=gatewayPlan(podium);
 for(let i of [0,2,7,11,12]){
   barricade(highSquare[i],highSquare[(i+1)%highSquare.length],upper,true,true);
 }
 barricade(highSquare[1],approach[6],upper,true);
 barricade(approach[5],highSquare[2],upper,true);
 for(let i of [10,12,13,14]){
   barricade(lowSquare[i],lowSquare[(i+1)%lowSquare.length],low,i<12);
 }
 // No handrail or step through the middle of the guided walking line.
 // Each flight is carried by a stepped retaining wall. The standing
 // surface is the actual height of the tread, including rest landings.
 function stairs(x,z,a,b,width,h0,h1,flights,count,landing,river=false){
   const dy=(h1-h0)/(flights*count),L=Math.hypot(a-x,b-z),dx=(a-x)/L,dz=(b-z)/L;
   const run=(L-landing*(flights-1))/flights,period=run+landing,tread=run/count;
   const yaw=Math.atan2(-dz,dx),half=width*.5;
   const pt=(s,u,h)=>[x+dx*s-dz*u,h,z+dz*s+dx*u];
   const plan=(s,u)=>[x+dx*s-dz*u,z+dz*s+dx*u];
   const segment=(a,b,u,r)=>[plan(a,u-r),plan(b,u-r),plan(b,u+r),plan(a,u+r)];
   const beamAt=(a,b,ya,yb,u,h,w,m)=>beam(pt(a,u,ya+h),pt(b,u,yb+h),w,m);
   const foot=river?-.237:low-.126;
   district.terrain(segment(0,L,0,half),(x1,z1)=>{
     const d=Math.min(L,Math.max(0,(x1-x)*dx+(z1-z)*dz));
     const block=Math.min(flights-1,Math.floor(d/period));
     const i=Math.max(0,Math.min(count,Math.floor((d-period*block)/tread)+(dy>0?1:0)));
     return h0+(block*count+i)*dy;
   },true);
   const rails=river?[-half+.076,half-.076]:[-half+.112,-width*.172,width*.172,half-.112];
   for(let f=0;f<flights;f++){
      const level=h0+count*f*dy,top=level+count*dy,start=f*period,end=start+run;
      for(let j=0;j<count;j++){
        const y=level+dy*(j+(dy>0?1:0)),s=start+tread*(j+.5);
        box(tread+.002,y-foot-.022,width-.012,stone,...pt(s,0,(foot+y-.022)*.5),yaw);
        box(tread+.003,.036,width,iron,...pt(s,0,y-.018),yaw);
        const d=s-Math.sign(dy)*(tread*.5-.012);
        district.treads.box(...pt(s,0,y),tread+.003,width,yaw);
        district.treads.box(...pt(d,0,y+.0045),.018,width-.233,yaw);
        box(.018,.013,width-.233,j===0||j===count-1?bronze:lip,...pt(d,0,y-.002),yaw);
        if(j%3===1)for(const dir of [-1,1])box(.022,.022,.378,flare,...pt(d-.012*Math.sign(dy),dir*(half-.616),y-.032),yaw);
      }
      if(f!==flights-1){
        box(landing+.009,top-foot-.02,width-.012,stone,...pt(end+landing*.5,0,(top+foot-.02)*.5),yaw);
        box(landing+.009,.023,width,lip,...pt(end+landing*.5,0,top-.011),yaw);
        for(let j=1;j<=3;j++)box(.011,.013,width-.3,bronze,...pt(end+j*landing/4,0,top-.002),yaw);
      }
      for(let u of rails){
        const out=Math.abs(u)>half-.2;
        const dir=Math.sign(u);
        const length=out&&f!==flights-1?landing:0;
        for(const [h,w,m] of [[.424,.037,bronze],[.186,.021,iron],...(out?[[.023,.173,stone],[.118,.032,flare]]:[])]){
          beamAt(start,end,level,top,u,h,w,m);
          if(length)beamAt(end,end+length,top,top,u,h,w,m);
        }
        const n=Math.ceil(run/.684);
        for(let i=0;i<=n;i++){
          const y=level+(top-level)*i/n;
          box(.038,.447,.033,iron,...pt(start+i*run/n,u,y+.207),yaw);
        }
        if(out){
           if(length){
             box(.211,.516,.225,lip,...pt(end+landing/2,u,top+.23),yaw);
             box(.222,.091,.242,flare,...pt(end+landing/2,u,top+.468),yaw);
           }
           // Cap the exposed cheek and extend a footing below low water.
           beamAt(start,end,level,top,u+.081*dir,-.14,.16,dark);
           if(length)beamAt(end,end+length,top,top,u+.081*dir,-.14,.16,dark);
        }
        district.polygon([segment(start,end+length,u,out?.079:.022)],foot,Math.max(top,level)+.433);
      }
   }
 }
 stairs(327,198,321,183,9.5,low,upper,4,24,.754);
 stairs(296,201,303,185,6.7,low,upper,4,24,.786);
 stairs(290,202.25,290,222,4.1,low,1.36,3,12,1.071,true);

 // Side seats and low planting never intrude on the approaches.
 function rest(x,z,w,d){
    box(w,.205,d,dark,x,low+.093,z);
    box(w+.049,.062,d+.043,lip,x,low+.206,z);
    box(w-.143,.074,d-.127,lawn,x,low+.256,z);
    for(let i=0;i<w*1.51;i++){
      const t=(i+.5)/Math.ceil(w*1.51);
      grove(x+(w-.456)*(t-.5),low+.34,z+Math.sin(i*37)*d*.171,.404,.346,.419);
    }
    for(let i=0;i<4;i++)box(w*.76,.028,.044,seat,x,low+.164,z+d*.5+.033+i*.05);
    for(const k of [-1,1])box(.091,.147,.198,bronze,x+k*w*.301,low+.071,z+d*.5+.106);
    district.block(x,z+.11,w,d+.231,low,low+.56);
 }
 for(let [x,z,w,d] of [[288.33,185.34,5.78,1.62],[293.9,188.41,3.55,1.1],[302.98,204.99,3.87,1.21],
    [322.88,206.234,3.315,1.171],[330.84,187.63,2.617,1.34],[316.13,198.704,2.248,1.27]]){
    rest(x,z,w,d);
 }
 // Lantern trees on a low granite plinth, with both shoes seated.
 for(const [x,z] of [[281.66,186.31],[287.13,197.17],[294.66,204.48],[306.19,205.83],
      [319.58,207.913],[330.62,200.77],[333.92,185.2],[292.81,182.933]]){
    box(.486,.116,.476,stone,x,low+.047,z);
    box(.288,.327,.276,dark,x,low+.264,z);
    box(.163,.097,.174,bronze,x,low+.474,z);
    box(.074,2.82,.082,iron,x,low+1.734,z);
    box(.28,.086,.27,bronze,x,low+3.13,z);
    for(const dir of [-1,1]){
      beam([x,low+2.72,z],[x+dir*.577,low+3.166,z],.046,iron);
      box(.228,.332,.228,flare,x+dir*.526,low+3.061,z);
      box(.282,.045,.282,dark,x+dir*.526,low+3.244,z);
      box(.23,.04,.23,bronze,x+dir*.526,low+2.891,z);
      for(const k of [-1,1])box(.021,.335,.241,timber,x+dir*.526+k*.086,low+3.061,z);
    }
    district.block(x,z,.296,.298,low,low+3.28);
 }
 for(const x of [310.97,314.27]){
    box(.294,.19,.33,stone,x,low+.078,207.33);
    box(.116,1.771,.133,dark,x,low+.953,207.33);
    district.block(x,207.33,.149,.154,low,low+2.13);
 }
 box(4.218,.795,.136,bronze,312.62,low+1.712,207.33);
 for(const sign of [-1,1])panel('朝天门广场',312.62,low+1.712,207.33+.081*sign,4.153,.721,
      {bg:'#264753',fg:'#ffeacf',angle:sign>0?0:Math.PI,subtitle:'CHAOTIANMEN  SQUARE'});
}
