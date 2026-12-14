import {verge,kerb} from './sidewalks.js';
import {sideEntrance} from './hill-lanes.js';
import {joining} from './scenic-roads.js';

// Render and cut the ground from the same rows and gaps. Extra rows
// (for example, tunnel liners) may reuse the shared scratch space.
export function avenueStrips(surface){
 // Sample each cross section once. Both kerbs and the asphalt use
 // the exact same tangent. Scratch rows are reused across every route.
 let positions=new Float64Array(0),coords=positions,length=0;
 const q0={};
 function reserve(n){
   if(length)throw Error('Unfinished street surface');
   if(n*3>positions.length){
     positions=new Float64Array(n*3);
     coords=new Float64Array(n*3);
   }
 }
 function vertexAt(s,x,h,w){
   positions[length]=q0.x+x*q0.fz;coords[length++]=x;
   positions[length]=q0.y+h;coords[length++]=s;
   positions[length]=q0.z-x*q0.fx;coords[length++]=w;
 }
 function finish(count,mat,precision,breaks){
   if(length>positions.length)throw Error('Street profile overrun');
   if(length)surface(positions.subarray(0,length),coords.subarray(0,length),count,mat,precision,breaks);
   length=0;
 }
 function carriage(r,material,district){
   if(r.loop){
     // Two low kerbs and paving, stitched to the road at every curve.
     const path=[],slices=Math.ceil(r.length/.79);
     reserve((slices+1)*8);
     for(let i=0;i<=slices;i++){
       const s=r.length*i/slices,w=r.widthAt(s)*.5;
       const curb=kerb(r,s),opposite=kerb(r,s,-1),edge=w+verge(r,s,1);
       r.sample(s,0,q0);path.push([q0.x,q0.y+.029,q0.z]);
       vertexAt(s,-edge,-.42,w);vertexAt(s,-edge,opposite,w);
       vertexAt(s,-w,opposite,w);vertexAt(s,-w,.026,w);
       vertexAt(s,w,.026,w);vertexAt(s,w,curb,w);
       vertexAt(s,edge,curb,w);vertexAt(s,edge,-.42,w);
     }
     finish(8,material,128);
     district?.path(path,4.37,true);
   }
   for(let base=0;!r.loop&&base<r.length;base+=184){
     const end=Math.min(r.length,base+184),n=Math.ceil((end-base)/1.42);
     reserve((n+1)*2);
     for(let i=0;i<=n;i++){
       const d=base+(end-base)*i/n;
       const side=r.widthAt(d)/2;
       r.sample(d,0,q0);
       vertexAt(d,-side,.026,side);vertexAt(d,side,.026,side);
     }
     finish(2,material,256);
   }
 }
 function paving(r,material,soil){
   if(!r.loop&&r.id!=='arch'){
     // Low continuous paving. The outer edge closes against the sloping
     // terrain and the inner kerb descends at the two zebra crossings.
     const breaks=[];
     reserve(8*(Math.ceil(r.length/1.52)+3));
     for(const sign of [-1,1]){
       let live=false;
       for(let d=0;d<=r.length+1.52;d+=1.52){
         const s=Math.min(d,r.length),w=r.widthAt(s)*.5;
         const walk=verge(r,s,sign);
         // At a narrow driveway keep the footway, lowered to grade.
         // Cutting the entire paving ribbon can expose the side of the
         // embankment between the two independent sets of stations.
         const apron=!walk&&sideEntrance(r,s,sign)&&!sideEntrance(r,s-4.2,sign)&&!sideEntrance(r,s+4.2,sign)
           &&!joining(r,s,3.6);
         const span=walk||(apron?r.link?.813:r.id==='north'&&sign<0?1.06:1.228:0);
         if(!span){live=false;continue;}
         const top=apron?.024:kerb(r,s,sign);
         r.sample(s,0,q0);
         if(!live&&length)breaks.push(length/12);
         // An elevated walk cantilevers out from the slab. On an
         // embankment carry the outer face down to the slope instead.
         // Negative width encodes the stone depth on the two low edges.
         const rim=(w+span)*sign;
         let toe=.224;
         if(soil){
           const {x,y,z,fx,fz}=q0;
           const fill=y-soil(x,z);
           const edge=y-soil(x+rim*fz,z-rim*fx);
           if(fill<.78&&edge<1.631)toe=Math.max(toe,edge+.251);
         }
         vertexAt(s,(w-.064)*sign,-.123,-.123-top);
         vertexAt(s,(w+.006)*sign,top,w);
         vertexAt(s,rim,top,w);
         vertexAt(s,rim,-toe,-toe-top);
         live=true;
       }
     }
     finish(4,material,32,breaks);
   }
 }
 return {carriage,paving,q0,reserve,vertexAt,finish};
}
