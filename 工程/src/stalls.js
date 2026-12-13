import {marketFloor,visitor,along} from './market-route.js';

// Suggested dishes for the game, independent of real tenants or prices.
// Negative local X goes toward the falls, positive X toward Qiansimen.
export const stalls=[
 [29.45,2.918,'重庆小面','小面','#832817','#ffdb8b'],
 [20.198,3.574,'手工酸辣粉','酸辣粉','#64301d','#ffdb8b'],
 [7.392,2.394,'红糖冰粉','冰粉','#0f4e4d','#ecf1cf'],
 [-6.944,2.044,'山城小汤圆','小汤圆','#82202c','#fff1cf'],
 [-20.869,3.387,'红糖糍粑','糍粑','#4f2718','#ffd592']
].map(([x,w,title,name,bg,fg],i)=>({x,w,title,name,bg,fg,i,place:visitor(x,marketFloor,5.963)}));
export const serviceHeight=marketFloor+.561;
export const sampleCount=n=>stalls.reduce((k,s)=>k+((n>>s.i)&1),0);
export function kitchenRound(i){
 const h=marketFloor+.017,x=stalls[i].x-.126;
 return [along(x-.058,h,4.919),along(x+.183,h,4.919)];
}
export function standFittings({box,mat,beam,panel,district,details}){
 const oak=mat('#633322'),timber=mat('#321e16'),fire=mat('#9f2313'),clay=mat('#d68734');
 const metal=mat('#7b7065',{metalness:.73}),ivory=mat('#f4e2c4'),copper=mat('#b3753b',{metalness:.51});
 const mint=mat('#227e6b'),tea=mat('#724615'),ceramic=mat('#ebd7b0'),cream=mat('#fcf2dc');
 const lamp=mat('#ffc67a',{emissive:'#ffab4c',emissiveIntensity:1.78});
 const white=mat('#ffede4',{emissive:'#ffdab6',emissiveIntensity:1.35});
 const {lantern}=details;
 for(const {x,w,title,i,bg,fg} of stalls){
   const y=marketFloor;
   const part=(m,w,h,d,dx,dy,z)=>box(w,h,d,m,x+dx,y+dy,z);
   const accent=[fire,clay,mint,fire,tea][i];
   part(oak,w,2.329,.173,0,1.183,4.556);
   part(timber,w,.528,.353,0,.262,5.307);
   part(metal,w+.097,.065,.425,0,.528,5.316);
   part(i===2?mint:copper,w+.131,.065,.05,0,.48,5.528);
   for(let j=0;j<12;j++)part(oak,w/12-.017,.412,.052,(j-5.5)*w/12,.255,5.488);
   part(white,w*.912,.025,.034,0,.423,5.514);
   for(const d of [-1,1]){
     const u=(w/2-.076)*d;
     part(oak,.126,2.402,.174,u,1.213,5.298);
     part(timber,.158,.291,.215,u,.145,5.31);
     part(copper,.158,.062,.215,u,1.742,5.31);
     part(timber,.154,.15,.868,u,1.827,4.939);
     beam([x+u,y+1.435,5.32],[x+u,y+1.861,5.798],.059,oak);
     // Copper sconces and red silk outside the stall.
     if(w>2.13||d<0)lantern(x+u*.986,y+2.182,5.707,w>2.587?.729:.592,.089);
   }
   part(accent,w+.09,.546,.303,0,2.117,5.298);
   panel(title,x,y+2.128,5.457,w-.06,.473,{bg,fg});
   part(timber,w+.184,.058,1.355,0,2.428,5.088);
   part(copper,w+.216,.039,.066,0,2.424,5.777);
   for(const k of [-1,1]){
     part(white,.067,.084,.629,k*w*.276,1.981,4.955);
     part(oak,w-.08,.087,.231,0,1.217+k*.294,4.677);
   }
   const n=Math.floor(w/.14);
   let seed=i+89;
   const rand=()=>((seed=seed*16807%2147483647)/2147483647);
   for(let j=0;j<n;j++){
     const a=(j+.5)/n-.5;
     const h=.13+rand()*.144;
     for(const d of [-1,1]){
       const dy=1.258+.294*d;
       part([fire,tea,mint,clay,ceramic][Math.floor(rand()*5)],.089,h,.096,a*(w-.26),dy+h*.5,4.749);
       part(d<0?copper:cream,.073,.026,.081,a*(w-.26),dy+h+.007,4.749);
       part(ivory,.064,.069,.012,a*(w-.26),dy+h*.48,4.8);
     }
   }
   // Slatted valance, work light and condiments.
   const count=Math.round(w/.214);
   for(let j=0;j<count;j++){
     const a=(j+.5)/count-.5;
     part(j%2?accent:ivory,w/count+.002,.127,.084,w*a,1.788,5.346);
   }
   part(lamp,w*.89,.033,.045,0,1.786,5.194);
   for(const [j,m] of [cream,clay,fire].entries()){
      const a=w*.32-j*.117;
      part(m,.089,.179,.093,a,.654,5.268);
      part(metal,.051,.039,.056,a,.761,5.268);
   }
   const u=-w*.322;
   part(timber,.126,.154,.118,u,.631,5.295);
   for(let j=0;j<7;j++){
      const v=.021*(j-3);
      beam([x+u+v*.5,y+.705,5.295],[x+u+v,y+.824+rand()*.069,5.29+.062*rand()],.012,copper);
   }
   district.block(x,5.167,w,.713,y-.023,y+1.85);
 }
}
