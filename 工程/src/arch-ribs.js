import {archHalf as half,lowerTie,upperTie} from './arch-plan.js';
import {strandCores} from './bridge-details.js';

// The upper rib is continuous across all three spans. The inclined legs
// below the two decks converge on actual pins instead of ending at the
// underside of the road. All joints are shared by neighbouring panels.
export function archRibs({put,beam,box},shop,nodes,p,angle){
 const {run,red,dark,vermilion,steel,copper,filament,lamp,ruby}=shop;
 const ties=[];
 for(let i=0;i<nodes.length;i++){
   const q=nodes[i],r=nodes[i+1];
   const {x,top,bottom,a}=q,u=r?.x;
   const heavy=Math.abs(a)<=48,web=a<80;
   for(const side of [-1,1]){
     const at=(v,h,o=0)=>p(v,side*(half+o),h);
     const plateAt=(h,w,d,m,off)=>box(w,d,.071,m,...at(x,h,off),angle(x));
     const node=(h,large,low=false)=>{
       const off=low?.334:.372,w=large?1.14:.849;
       plateAt(h,w,large?.93:.694,dark,off);
       plateAt(h,w-.143,large?.791:.538,vermilion,off+.048);
       if(large){
         box(.621,.621,.105,red,...at(x,h,off+.041),angle(x)).rotateZ(Math.PI*.25);
         for(const l of [-.361,.361])for(const z of [-.252,.252])
           box(.067,.068,.05,copper,...at(x+l,h+z,off+.106),angle(x));
       }
     };
     if(r){
       const bar=(y,Y,w,h,m,off=0)=>run(at(x,y,off),at(u,Y,off),w,h,m,.13);
       const strut=(y,Y,w,m,o=0)=>beam(at(x,y,o),at(u,Y,o),w,m);
       // Box top chord with a cap flange, drip lip and two lighting runs.
       bar(top,r.top,.703,.661,vermilion);
       bar(top+.317,r.top+.317,.797,.084,red);
       bar(top-.295,r.top-.295,.759,.084,dark);
       bar(top+.234,r.top+.234,.061,.061,ruby,.369);
       bar(top+.324,r.top+.324,.069,.065,filament,-.374);
       if(a> -80||r.a> -80){
         const hollow=a>=64&&r.a>=64;
         const dim=heavy?.774:.634;
         bar(bottom,r.bottom,.643,dim,red);
         bar(bottom-dim*.46,r.bottom-dim*.46,.728,.102,dark);
         bar(bottom-dim*.394,r.bottom-dim*.394,.068,.071,ruby,.369);
         bar(bottom+dim*.465,r.bottom+dim*.465,.726,.087,vermilion);
         if(hollow){
           const up=q.d<276;
           for(const off of [-.209,.209]){
             strut(up?top:bottom,up?r.bottom:r.top,.174,red,off);
           }
         }
       }
       // Follow the drawing's asymmetric inclined webs. The four
       // long diagonals intersect *over* the pin; the short verticals
       // on the sides of that frame support the points of the V.
       if((q.a===-16&&q.d<276)||(q.a===16&&q.d>276)){
         const v=nodes[i+2];
         for(const off of [-.099,.099]){
           const flip=off<0;
           beam(at(x,flip?top:lowerTie,off),at(v.x,flip?lowerTie:v.top,off),.285,red);
           beam(at(x,flip?lowerTie:bottom,off),at(v.x,flip?v.bottom:lowerTie,off),.318,vermilion);
         }
       }else if(Math.min(a,r.a)<64&&Math.max(a,r.a)!==0&&Math.min(a,r.a)!==0){
         const left=q.d<276,outer=Math.min(a,r.a)<0;
         const up=left===outer;
         const toe=outer?lowerTie:Math.max(lowerTie,up?bottom:r.bottom);
         strut(up?toe:top,up?r.top:toe,heavy?.316:.247,red);
       }
     }
     if(a>=64){
       for(const off of [-.209,.209])beam(at(x,bottom,off),at(x,top,off),.19,vermilion);
     }
     if(web&&a<64&&top>upperTie+.385){
       beam(at(x,upperTie),at(x,top),heavy?.43:.308,vermilion);
       beam(at(x,upperTie,.126),at(x,top,.126),.054,ruby);
     }
     if(bottom<lowerTie-.16){
       beam(at(x,bottom),at(x,lowerTie),heavy?.552:.301,red);
       beam(at(x,bottom,.149),at(x,lowerTie,.149),.069,ruby);
     }
     if(top>upperTie+.18)node(top,heavy||i%4===0);
     // Inboard faces are visible from the carriageway. A dark backing,
     // bolted cover and two cheeks connect each web to the top chord.
     if(a<64&&top>.74){
       const bar=heavy?.43:.308,inside=-bar*.51;
       const face=top-.403;
       plateAt(face,.756,.494,dark,inside);
       plateAt(face,.674,.45,red,inside-.048);
       if(top>3.57){
         run(at(x,top-.263,-.031),at(x,top-.263,-.781),.565,.069,dark);
         beam(at(x,top-.631,inside),at(x,top-.246,-.726),.179,vermilion,.133);
       }
       for(const j of [-1,1]){
         box(.038,.58,.267,red,...at(x+.183*j,top-.334,-.181),angle(x));
         box(.039,.039,.028,copper,...at(x+j*.262,face-.159,inside-.089),angle(x));
       }
       // Steel collar below the handrail. All plates stay outside the
       // inner walk and clear of the cantilevered footpath on the river.
       if(top>1.11){
         box(.614,.682,.613,red,...at(x,-.061),angle(x));
         box(.66,.058,.66,dark,...at(x,.225),angle(x));
         box(.593,.069,.598,vermilion,...at(x,.27),angle(x));
         plateAt(.016,.486,.351,dark,-.319);
         plateAt(.016,.406,.303,red,-.361);
       }
     }
     if(a> -80)node(bottom,heavy||a===64,true);
     if(a>=80&&bottom>2.2){
       for(const d of [-.182,.182]){
         const lo=at(x+d,.241),hi=at(x+d,bottom-.341);
         ties.push(...lo,...hi);
         beam(lo,at(x+d,1.076),.127,steel);
         beam(at(x+d,1.01),at(x+d,1.139),.155,copper);
         beam(at(x+d,bottom-.74),at(x+d,bottom-.27),.139,steel);
         beam(at(x+.453*Math.sign(d),-.68),at(x+d,.27),.188,vermilion);
       }
       box(.918,.704,.835,red,...at(x,.052),angle(x));
       box(.843,.107,.765,dark,...at(x,.451),angle(x));
       box(.713,.382,.606,red,...at(x,bottom-.395),angle(x));
     }
   }
   // Crosswind bracing. Diamond struts link the two lattices over the
   // traffic, and continue *below* the lower deck at the inclined legs.
   if(top>3.57){
     run(p(x,-half,top),p(x,half,top),.418,.476,red);
     run(p(x,-half,top-.208),p(x,half,top-.208),.478,.073,dark);
     const brace=(h,k,size)=>{
       const m=p((x+u)*.5,0,(h+k)*.5);
       run(p(x,-half,h),m,size,size,vermilion);
       run(p(u,-half,k),m,size,size,vermilion);
       run(p(x,half,h),m,size,size,vermilion);
       run(p(u,half,k),m,size,size,vermilion);
       box(.423,.207,.673,red,...m,angle(x));
     };
     if(r?.top>3.57)brace(top,r.top,.149);
     if(bottom>4.77&&(i%2===1||a===94)){
       run(p(x,-half,bottom),p(x,half,bottom),.27,.314,red);
       for(let k=0;k<6;k++){
         const v=-half+2*half*k/6,w=-half+2*half*(k+1)/6;
         beam(p(x,v,k%2?top:bottom),p(x,w,k%2?bottom:top),.137,vermilion);
       }
       for(const s of [-1,1])box(.217,.136,.227,lamp,...p(x,s*(half-.684),bottom-.185),angle(x));
     }
     if(r?.bottom>4.77&&bottom>4.77)brace(bottom,r.bottom,.118);
   }
   if(bottom<lowerTie-.63){
     run(p(x,-half,bottom),p(x,half,bottom),.51,.541,vermilion);
     run(p(x,-half,bottom+.176),p(x,half,bottom+.176),.61,.113,red);
     for(const side of [-1,1]){
        beam(p(x,side*half,bottom),p(x,0,lowerTie-.43),.274,red);
        if(r&&r.bottom<lowerTie+.1)
          beam(p(x,side*half,bottom),p(u,0,r.bottom),.205,vermilion);
     }
   }
 }
 strandCores(put,ties,'#805247',.089,true);
}
