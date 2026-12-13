import {marketFloor as low,balconyFloor as high,cityFloor as top} from './market-route.js';

// Timber posts, bracket sets, balconies and cut stone at the junction of
// the galleries and stair tower. The cuboids go into the same sector pages
// as the street lamps. Lanterns and shaped roofs use the Hongya batches.
export function marketFrame({box,beam,panel,district,details,dark,wood,red,bronze,block,slab,side,light}){
 const {rail,pitchedRoof,storefront,lantern}=details;
 function pillar(x,z,a,b,h=.226){
   const w=h*1.37;
   box(h,b-a,h,wood,x,(a+b)*.5,z);
   box(w,.328,w,block,x,a+.159,z);
   box(w+.019,.083,w+.019,bronze,x,a+.355,z);
   for(let i=0;i<3;i++)box(h+.214*i,.144,h+.119*i,i===1?red:dark,x,b-.418+.137*i,z);
   for(const s of [-1,1])beam([x,b-1.08,z],[x+.848*s,b-.196,z],.108,dark);
   district.block(x,z,h,h,a,b);
 }
 function frieze(x,w,y,z){
   const n=Math.round(w/.277);
   box(w+.06,.412,.146,dark,x,y,z);
   for(const d of [-1,1]){
      box(w,.039,.04,bronze,x,y+.189*d,z+.073);
      box(w,.086,.26,wood,x,y+.263*d,z);
   }
   for(let j=0;j<n;j++){
     const a=x-w/2+w*(j+.5)/n;
     box(.064,.33,.059,wood,a,y,z+.076);
     box(.134,.05,.04,j%4?red:light,a,y,z+.091);
   }
 }
 // The arcade below the projecting timber facade has a continuous
 // rear wall, service bays and glazed windows in the wider openings.
 for(const [x,w,title] of [[-24.31,5.38,'两江游'],[-14.96,2.54,''],[-2.77,6.78,'山城茶铺'],[8.51,3.44,''],[21.98,2.07,'']]){
   storefront(x,w,false);
   if(title)panel(title,x,3.725,4.299,Math.min(2.44,w-.24),.454,{bg:'#46261c',fg:'#ffe4ad'});
   frieze(x,w,3.82,4.17);
 }
 for(const x of [-27.18,-21.35,-16.67,-13.44,-6.564,.812,6.602,10.34,13.87,15.351,20.971,23.112]){
   box(.216,1.781,.442,wood,x,3.101,4.165);
   box(.284,.281,.466,side,x,2.405,4.185);
   box(.301,.059,.486,bronze,x,2.559,4.185);
   beam([x,3.49,4.267],[x,4.035,4.947],.095,dark);
   if(x<21)lantern(x,4.032,4.635,.63,.107);
 }
 district.block(-2.06,3.79,50.97,.939,2.16,4.051);
 // Close the gallery edges against the timber walls. The gaps by the
 // waterfall look into the open air, with guard rails on both sides.
 for(const [x,w,z,y] of [[-22.86,.702,4.905,low],[25.664,4.46,4.894,low],[31.88,2.061,4.894,low],
   [-10.771,16.84,3.085,high],[18.664,30.773,3.07,high]]){
   rail(x,y,z,w,false);
   district.block(x,z,w,.103,y-.131,y+.944);
 }
 for(const y of [low,high]){
   const z=y===low?4.82:2.996;
   district.block(-2.36,z-.087,41.18,.186,y-.13,y+1.571);
 }
 for(const x of [23.463,27.367,31.41]){
    pillar(x,4.592,2.239,low-.17,.172);
    pillar(x,4.642,low-.09,high-.125,.181);
    beam([x,low-2.619,4.592],[x,low-.24,6.731],.127,dark);
    beam([x,high-3.313,4.642],[x,high-.571,3.186],.158,wood);
    if(x<31){
       for(const s of [-1,1])beam([x+1.998+s*1.95,low+4,4.584],[x+1.998-s*1.95,high-1.013,4.584],.131,dark);
    }
 }
 for(const x of [24.18,28.071,31.875]){
    pillar(x,2.797,low+4.058,high-.09,.16);
    box(3.935,.22,2.169,wood,x+1.023,low+4.026,3.718);
    box(3.962,.07,.068,light,x+1.023,low+4.062,4.807);
 }
 for(const x of [24.27,29.07]){
    box(5.14,.239,.482,wood,x+1.939,high-.274,2.824);
    box(5.38,.15,.245,red,x+1.939,high-.506,2.884);
 }
 // Along the upper row, a shaded tea-house overlooks the river.
 for(const [x,w] of [[-16.51,4.537],[-11.76,4.57],[6.11,6.87],[13.027,6.719],[19.81,6.671]]){
    box(w,3.171,1.39,wood,x,high+1.393,2.317);
    storefront(x,w,true,high,3.026);
    if(x>0)panel(x<8?'观江茶座':x<16?'山城旧影':'非遗工坊',x,high+2.196,3.165,2.391,.577,{bg:'#3c251b',fg:'#ffdfa7'});
 }
 for(const [x,w] of [[-14.096,9.68],[7.46,10.56],[18.095,11.1]]){
    pitchedRoof(x,high+2.98,2.374,w,3.05,false);
    box(w,.127,.112,dark,x,high+2.832,3.719);
    box(w,.044,.079,light,x,high+2.832,3.782);
 }
 // Set the heads of the public stair flights into a framed lantern bay.
 for(const x of [29.44,32.14,34.984])pillar(x,-3.229,top-.185,top+2.903,.156);
 box(5.834,.167,1.731,dark,32.164,top+2.909,-3.953);
 pitchedRoof(32.164,top+2.982,-4.167,7.513,3.436);
 for(const x of [30.488,31.319,33.677,34.433])lantern(x,top+2.821,-3.153,.84,.117);
 // A timber screen and sign behind the lower entrance, below the stairs.
 box(3.326,2.51,.16,wood,25.187,3.451,2.121);
 for(let j=0;j<=24;j++)box(.041,2.41,.099,dark,23.573+j*.134,3.45,2.236);
 panel('市集 4F',24.95,3.643,2.31,1.67,.522,{bg:'#642819',fg:'#ffe483',subtitle:'九楼回廊　·　沧白路 11F'});
 for(const h of [2.314,4.692])box(3.423,.109,.271,dark,25.187,h,2.15);
 district.block(25.02,2.156,3.58,.2,2.19,4.65);
 border();
 function border(){
    // Horizontal beams run to the nearest shaft below the overhang.
    for(const [x,y,z,d] of [[25.42,13.014,.72,3.317],[25.42,22.939,-2.891,3.37],
       [34.23,18.761,.96,7.461],[33.72,7.186,3.719,6.13],[34.17,27.068,-8.325,9.781]]){
       box(1.361,.339,d,dark,x,y,z);
       for(let k=-1;k<=1;k+=2)box(.173,.176,d+.036,wood,x+k*.67,y-.134,z);
    }
    for(const x of [-12.161,-4.286,3.711,10.92,17.884]){
       pillar(x,4.558,low+3.51,high-.307,.179);
       beam([x,high-2.735,4.552],[x,high-.191,3.384],.136,dark);
    }
 }
}
