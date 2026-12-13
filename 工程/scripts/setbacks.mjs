// Resolve conflicts between inferred building edges and the more reliable
// carriageways. All clipping happens at build time on copies of anonymous
// ML outlines, so the original survey and the runtime stay untouched.
import {roadEdges} from './side-edges.mjs';
import {roadAt} from '../src/scenic-roads.js';
import {record,waterfrontRecords} from '../src/waterfront-model.js';
import {cityBuildings} from '../data/city-buildings.js';

function setback(p,small){
 let edge=p.rings[0];
 for(let pass=0;pass<5;pass++){
   let cut,best=pass?.11:.035;
   for(let i=0;i<edge.length;i++){
     const [x,z]=edge[i],[u,v]=edge[(i+1)%edge.length],n=Math.ceil(Math.hypot(u-x,v-z)/1.15);
     for(let j=0;j<n;j++){
       const ax=x+(u-x)*j/n,az=z+(v-z)*j/n;
       let near=small(ax,az,p.bottom,p.top)??roadAt(ax,az);
       if(!near||near.height<p.bottom-1.19||near.height>p.top||near.bore>.4)continue;
       const {r,at}=near,depth=r.widthAt(at)*.5+.08-near.distance;
       if(depth>best){best=depth;cut=near;}
     }
   }
   if(!cut)break;
   const {r,at}=cut,q=r.sample(at),side=(x,z)=>(x-q.x)*q.fz-(z-q.z)*q.fx;
   const dir=Math.sign(side(p.x,p.z))||1;
   const dist=pt=>dir*side(...pt)-r.widthAt(at)*.5-(cut.minor?.081:r.link?.67:.51);
   const next=[];
   for(let i=0;i<edge.length;i++){
     const a=edge[i],b=edge[(i+1)%edge.length],u=dist(a),v=dist(b);
     if(u>=0)next.push(a);
     if((u>=0)!==(v>=0))next.push(a.map((x,k)=>Math.round((x+(b[k]-x)*u/(u-v))*100)/100));
   }
   edge=next.filter(([x,z],i)=>{const before=next[(i+next.length-1)%next.length];return x!==before[0]||z!==before[1]});
   const area=edge.reduce((sum,[x,z],i)=>{const b=edge[(i+1)%edge.length];return sum+x*b[1]-z*b[0]},0);
   if(edge.length<3||Math.abs(area)<.72)return null;
 }
 return edge;
}
export function fitSurvey(){
 const records=new Map(waterfrontRecords),input=[];
 const small=roadEdges();
 let moved=0,empty=0;
 for(const row of cityBuildings){
   const [id,rings,meters,method,source,name]=row,p=records.get(String(id));
   // Three minor-street corner adjustments verified against the road
   // centrelines. A mall, named property or landmark is never cut.
   const corner=id===809889627||id===1443464983||id==='8d8d64a5-6e11-4a13-a3f2-7d2e9ce0a605';
   if(!p||!corner&&(source!=='overture-eastasia'||rings.length!==1)||p.known.length||name||p.name||p.roofProfile||p.corridor){input.push(row);continue;}
   const edge=setback(p,small);
   if(edge===rings[0]){input.push(row);continue;}
   if(!edge){if(corner)throw Error("Overcut on "+id);records.delete(String(id));empty++;continue;}
   const fixed=[id,[edge,...rings.slice(1)],meters,method,source,name];
   records.set(String(id),record(...fixed));input.push(fixed);moved++;
 }
 console.log('Road clearances:',moved,'adjusted,',empty,'ambiguous fragments left open');
 return {records,input};
}
