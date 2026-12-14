// Resolve conflicts between inferred building edges and the more reliable
// carriageways. All clipping happens at build time on copies of the affected
// building polygons, so the original survey and the runtime stay untouched.
import {inside} from '../src/geography.js';
import {roadEdges} from './side-edges.mjs';
import {roadAt} from '../src/scenic-roads.js';
import {record,waterfrontRecords} from '../src/waterfront-model.js';
import {cityBuildings} from '../data/city-buildings.js';
import {review} from '../data/height-review.js';

// This pass runs only when compiling the offline survey. No lookup table
// or satellite raster is kept in memory once the game starts.
function reviewed(rows,records){
 const changes=new Map(review.map(r=>[r[0],r]));
 const output=rows.map(row=>{
   const [id,rings,meters,method,source,name]=row;
   const change=changes.get(id);if(!change)return row;
   const old=records.get(id);
   if(name||!old||old.name||old.known.length||old.corridor||old.roofProfile||
      source!=='overture-eastasia'||method!=='nearby-size-estimate'||
      change[1]!==meters||old.heightMeters!==meters||change[2]>=meters||change[2]<=0)
      throw Error('Stale height estimate '+id);
   const fixed=[id,rings,change[2],'satellite-screened-estimate',source,name];
   records.set(id,record(...fixed));changes.delete(id);
   return fixed;
 });
 if(changes.size)throw Error('Missing height records '+changes.size);
 return output;
}

// Danzishi's parapet and cantilever sit beyond the painted lanes.
// Include them when checking inferred footprints against the approach.
function reserve(r,s){
 return r.id==='tenglong'&&s<94?1.868:0;
}
function setback(p,small){
 let edge=p.rings[0];
 for(let pass=0;pass<5;pass++){
   let cut,best=pass?.11:.035;
   for(let i=0;i<edge.length;i++){
     const [x,z]=edge[i],[u,v]=edge[(i+1)%edge.length],n=Math.ceil(Math.hypot(u-x,v-z)/.776);
     for(let j=0;j<n;j++){
       const ax=x+(u-x)*j/n,az=z+(v-z)*j/n;
       let near=small(ax,az,p.bottom,p.top)??roadAt(ax,az);
       if(!near||near.height<p.bottom-1.19||near.height>p.top||near.bore>.4)continue;
       const {r,at}=near,depth=r.widthAt(at)*.5+Math.max(.08,reserve(r,at))-near.distance;
       if(depth>best){best=depth;cut=near;}
     }
   }
   if(!cut)break;
   const {r,at}=cut,q=r.sample(at),side=(x,z)=>(x-q.x)*q.fz-(z-q.z)*q.fx;
   const dir=Math.sign(side(p.x,p.z))||1;
   const dist=pt=>dir*side(...pt)-r.widthAt(at)*.5-(reserve(r,at)||(cut.minor?.081:r.link?.67:.51));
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
const area=ring=>Math.abs(ring.reduce((sum,[x,z],i)=>{
 const b=ring[(i+1)%ring.length];return sum+x*b[1]-z*b[0];
},0));
export function fitSurvey(){
 const records=new Map(waterfrontRecords),input=[];
 const small=roadEdges();
 let moved=0,empty=0;
 for(const row of reviewed(cityBuildings,records)){
   const [id,rings,meters,method,source,name]=row,p=records.get(String(id));
   // Preserve mapped landmarks, restored façades, inner courts and
   // named properties. Adjust only modest corner conflicts on OSM blocks.
   const corner=id===809889627||id===1443464983||id==='8d8d64a5-6e11-4a13-a3f2-7d2e9ce0a605';
   // Local alignment at the corridor and campus gates. Keep all
   // property identities and roof metadata on the corrected outline.
   const gate=id===702617716||id===1486264328||id===1486264301||id===1486264344;
   if(!p||p.known.length||p.roofProfile||!gate&&(name||p.name||p.corridor)){input.push(row);continue;}
   const edge=setback(p,small);
   if(gate&&process.env.TRACE)console.log('Gate',id,edge?area(edge)/area(rings[0]):'-',edge?.length);
   if(edge===rings[0]){input.push(row);continue;}
   if(source!=='overture-eastasia'&&!corner&&(!edge||area(edge)<.716*area(rings[0]))||
      rings.length>1&&(!edge||rings.slice(1).some(hole=>hole.some(([x,z])=>!inside(edge,x,z))))){
     input.push(row);continue;
   }
   if(!edge){if(corner)throw Error("Overcut on "+id);records.delete(String(id));empty++;continue;}
   const fixed=[id,[edge,...rings.slice(1)],meters,method,source,name];
   records.set(String(id),record(...fixed));input.push(fixed);moved++;
 }
 console.log('Road clearances:',moved,'adjusted,',empty,'ambiguous fragments left open');
 return {records,input};
}
