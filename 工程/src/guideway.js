import {railFrame,railwayGates,portalWing} from './rail-approach.js';
import {flyoverSkin} from './rail-skin.js';

// In scene units. The line changes from a retaining structure to two
// linked concrete boxes above Hanlan Rd. Offset crossheads clear the
// two hairpins below. Each box bears on a pair of elastomer seats.
export const railPiers=[
 [55.4,0],[66.7,-1.61,7.795],[77,-2.628,6.125],[88.1,-4.928,6.601],
 [97.9,-4.374,8.079],[109.2,-4.361,4.326],[120.4,-4.533,4.021],
 [131.6,-4.818,3.968],[142.4,-4.893,3.91],
 [216.5,-1.363],[227.7,-1.35],[238.9,-1.244],[250.1,-.543],
 [261.3,0],[272.5,0],[283.7,.31],[294.9,1.21],[304.6,-2.891,3.642],
 [317.5,0]
];
export const railSeat=-.918;
export function railSupports(kit,line){
 const {civil,box,beam,mat}=kit;
 const ink=mat('#374049'),slab=mat('#86837e'),iron=mat('#52545b'),panel=mat('#fff6d7',{emissive:'#ffd182',emissiveIntensity:1.26});
 for(const [d,...legs] of railPiers){
   const f=railFrame(line,d),{turn,y,at}=f;
   const left=Math.min(-2.14,legs[0]-.558),right=Math.max(2.14,legs.at(-1)+.558);
   const [x,,z]=at((left+right)*.5);
   const width=right-left,twin=legs.length>1,h=twin?.452:.34;
   const top=y+railSeat-.153;
   const footing=top-h;
   civil.section(x,z,turn,footing,top,width-.21,.723,width,.876);
   civil.section(x,z,turn,top-.075,top+.003,width+.043,.923,width+.043,.923,1);
   for(const u of legs){
     const [a,,b]=at(u);
     civil.column(a,b,turn,footing+.026,twin?.621:.769,.744,twin?1.098:1.391,.823);
     const sign=u>0?1:-1;
     if(twin){
       beam(at(u,footing-y-1.397),at(u-sign*1.817,footing-y+.137),.317,slab,.429);
       box(.782,.072,.776,ink,...at(u,footing-y-1.086),turn);
       box(.469,.121,.328,ink,...at(u-.405*sign,footing-y-1.44),turn);
       box(.329,.038,.236,panel,...at(u-.426*sign,footing-y-1.512),turn);
     }
   }
   for(const sign of [-1,1])for(const v of [.487,1.595]){
     const [u,,w]=at(sign*v);
     civil.bearing(u,w,turn,y+railSeat-.002,.356,.593,.155);
   }
   for(const sign of [-1,1]){
     const u=sign*1.048;
     box(1.57,.126,.272,iron,...at(u,railSeat+.064),turn);
     box(1.31,.096,.326,slab,...at(u,railSeat+.173),turn);
   }
 }
}

export function guideway(kit,line){
 const {civil,mat,put,box,beam,district}=kit;
 const {span,flush}=flyoverSkin(put),{soil}=civil;
 const iron=mat('#515963'),pearl=mat('#cbd5d5'),charcoal=mat('#343945'),red=mat('#bb2826'),
       amber=mat('#fff1c6',{emissive:'#ffdb9b',emissiveIntensity:1.47}),
       cold=mat('#d5f2ff',{emissive:'#9bdcff',emissiveIntensity:1.31});
 const frames=(a,b,gap=3.16)=>{
   const m=Math.ceil((b-a)/gap),v=[];
   for(let i=0;i<=m;i++)v.push(railFrame(line,a+(b-a)*i/m));
   return v;
 };
 function slab(a,b){
   const chain=frames(a,b);
   // Cantilevered maintenance path, two lower flanges and inner webs.
   span(chain,[[-2.237,-.205],[2.237,-.205],[2.237,-.349],[-2.237,-.349]],0,true);
   span(chain,[[-2.207,-.14],[-1.911,-.14],[-1.911,-.224],[-2.207,-.224]],3,true);
   for(const side of [-1,1]){
     span(chain,[[.074,-.33],[2.085,-.33],[2.083,-.447],[1.841,-.52],[1.691,-.848],[1.563,-.925],
       [.553,-.925],[.441,-.824],[.28,-.504],[.074,-.458]].map(([u,h])=>[u*side,h]),0,true);
     span(chain,[[1.551*side,-.926],[.548*side,-.926]],5);
     span(chain,[[2.098*side,-.203],[2.242*side,-.203],[2.242*side,.196],[2.098*side,.196]],3,true);
     span(chain,[[2.246*side,.177],[2.246*side,.046]],2);
   }
   for(let i=1;i<chain.length;i++){
     const f=chain[i],e=chain[i-1];
     for(const side of [-1,1]){
       const u=2.167*side;
       beam(f.at(u,.43),e.at(u,.43),.041,iron);
       beam(f.at(u,.301),e.at(u,.301),.026,iron);
       box(.055,.306,.056,iron,...f.at(u,.302),f.turn);
     }
     const corners=[e.at(-2.22),f.at(-2.22),f.at(2.22),e.at(2.22)].map(([x,,z])=>[x,z]);
     district.polygon([corners],Math.min(e.y,f.y)-.907,Math.max(e.y,f.y)-.139);
   }
 }
 // Grade to the two portals. The retaining skins meet the lowest point
 // at each cross-section, including the steep outer face on the river side.
 function retaining(a,b){
   const chain=frames(a,b,1.87),w=2.176;
   for(const f of chain){
     let h=f.y-1.092;
     for(const u of [-w,-1,0,1,w]){const [x,,z]=f.at(u);h=Math.min(h,soil(x,z)-.334);}
     f.bottom=h-f.y;
   }
   const bottom=f=>f.bottom;
   span(chain,[[-w,-.307],[w,-.307],[w,bottom],[-w,bottom]],1,true);
   for(let i=1;i<chain.length;i++){
     const f=chain[i],e=chain[i-1];
     const corners=[e.at(-w),f.at(-w),f.at(w),e.at(w)].map(([x,,z])=>[x,z]);
     district.polygon([corners],Math.min(e.y+e.bottom,f.y+f.bottom),Math.max(e.y,f.y)-.188);
     if(i%3===1)for(const s of [-1,1]){
       const [x,y,z]=f.at(w*s);
       civil.section(x,z,f.turn,y+f.bottom,y-.341,.264,.48,.204,.34);
     }
   }
 }
 const north=line[1].path.length-8.35;
 slab(4.57,149.48);slab(199.36,north+3.3);
 retaining(3.82,55.12);retaining(321.72,north+4.51);
 railSupports(kit,line);

 function cover(a,b){
   const chain=frames(a,b,2.425);
   for(const s of [-1,1]){
     const u=s*2.164;
     span(chain,[[u,.157],[u,.91]],3);
     span(chain,[[u,.87],[u,1.485]],4);
     span(chain,[[u,1.484],[u,1.731],[s*2.017,2.045],[s*1.672,2.244],[0,2.331]],3);
     span(chain,[[s*2.176,1.619],[s*2.176,1.529]],2);
     span(chain,[[s*2.179,.921],[s*2.179,.852]],5);
     for(let i=0;i<chain.length;i++){
       const f=chain[i],{at,turn}=f;
       box(.094,1.648,.087,iron,...at(u,.944),turn);
       const rib=[[u,1.688],[s*2.057,2.085],[s*1.689,2.28],[0,2.37]];
       for(let j=1;j<rib.length;j++)beam(at(...rib[j-1]),at(...rib[j]),.071,iron);
       if(i%3===0)box(.088,.058,.716,cold,...at(u,.798),turn);
     }
   }
   for(const f of [chain[0],chain.at(-1)]){
     for(const s of [-1,1])box(.198,1.766,.281,pearl,...f.at(2.163*s,.841),f.turn);
     box(4.292,.166,.261,iron,...f.at(0,2.147),f.turn);
     box(3.856,.056,.269,amber,...f.at(0,2.055),f.turn);
   }
 }
 cover(7.248,148.76);cover(317.86,north+1.29);
 // Concrete end walls extend into the hill. Both dark back plates
 // are deeper than half a carriage. No train appears in open air.
 for(const g of railwayGates){
   const A=(u,h,t)=>{const [x,z]=g.at(u,t);return [x,g.y+h,z];};
   if(!g.north){
     // A stepped wing along the back of the pavement. The exposed corner
     // of each footing is measured at the downhill face of the TIN.
     for(const [a,b,u,h] of portalWing){
       const d=(a+b)*.5,l=b-a,w=.714;
       const [x,,z]=A(u-w/2,0,d);
       let toe=g.y+h;
       for(let j=0;j<=6;j++)toe=Math.min(toe,soil(...g.at(u+.032,a+l*j/6)));
       toe-=.394;
       civil.section(x,z,g.turn,toe,g.y+h,w,l+.236,w-.048,l+.217);
       box(w+.126,.079,l+.041,pearl,...A(u-w/2,h,d),g.turn);
       box(.073,.103,l+.037,iron,...A(u-.013,h-.126,d),g.turn);
       const ring=[g.at(u,a),g.at(u,b),g.at(u-w,b),g.at(u-w,a)];
       district.polygon([ring],toe,g.y+h);
       for(let y=h-.425;y+g.y>toe+.207;y-=.703)
         box(.048,.062,.085,charcoal,...A(u-.021,y,d),g.turn);
     }
   }
   for(const sign of [-1,1]){
     const [x,,z]=A(sign*2.391,0,-.592);
     civil.column(x,z,g.turn,g.y+2.646,.584,4.124,.534,4.131);
     box(.197,2.971,.134,charcoal,...A(sign*2.152,1.065,1.478),g.turn);
     box(.31,2.987,.074,pearl,...A(sign*2.449,1.061,1.487),g.turn);
     box(.314,.151,.085,red,...A(sign*2.452,.077,1.501),g.turn);
   }
   box(5.483,.413,5.832,pearl,...A(0,2.544,-1.317),g.turn);
   box(5.651,.128,5.944,iron,...A(0,2.79,-1.305),g.turn);
   box(5.478,.073,.079,red,...A(0,2.615,1.616),g.turn);
   box(4.375,2.73,.24,mat('#0a1016'),...A(0,1.035,-3.91),g.turn);
 }
 flush();
}
