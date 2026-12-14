import assert from 'node:assert/strict';
import {inside} from '../src/geography.js';
import {buildings} from '../src/site-tables.js';
import {art,floor,park,gardens,terraces,plazaSeat} from '../src/guotai-plan.js';
import {theatreFootprint,gateHeight,landing,lip,footWidth,rungs,courses,curtain,crown,gauge,gaugeWidth,rows,stage} from '../src/guotai-weave.js';

export function checkArt(height){
 const shell=buildings.find(b=>b[0]===412612156)[1][0],terrace=buildings.find(b=>b[0]===809713447)[1][0];
 const data=courses(shell.map(art.local));
 const levels=Array.from({length:rows},()=>[]);
 const envelope=[-18.631,-6.259,-5.514,5.514];
 function overlap([a,b,c,d],[x,y,z,w]){
    return Math.min(b,y)-Math.max(a,x)>.001&&Math.min(d,w)-Math.max(c,z)>.001;
 }
 assert.equal(rows,32);assert.ok(Math.abs(crown-stage-51*.35)<.00001);
 assert.ok(data.length>4800);
 let longest=0,shortest=1e3;
 for(let i=0;i<data.length;i+=4){
   const start=data[i]/512,end=data[i+1]/512,d=data[i+2]/512,k=Math.abs(data[i+3])-1;
   const w=gaugeWidth*.5;
   assert.equal(data[i+3]>0,k%2===0);
   const member=k%2===0?[start,end,d-w,d+w]:[d-w,d+w,start,end];
   const y=curtain+k*gauge;
   if(y<floor+3.452&&y+gauge>floor)
      assert(!overlap(member,envelope),'Member blocks gallery '+i/4);
   longest=Math.max(longest,end-start);shortest=Math.min(shortest,end-start);
   levels[k].push(member);
 }
 assert(longest<=98*.35&&shortest>1.2);
 // Sample the first course against the actual slab polygon, then require
 // each succeeding member to overlap the preceding course in both axes.
 const platform=theatreFootprint(shell,art.xy);
 for(const [a,b,c,d] of levels[0]){
    let seated=false;
    for(let u=a;u<=b;u+=.088)if(inside(platform,...art.xy(u,(c+d)*.5))){seated=true;break;}
    assert(seated,'No bearing below base plate');
 }
 for(let j=1;j<rows;j++){
    for(const member of levels[j])assert(levels[j-1].some(w=>overlap(member,w)),'Floating beam on course '+(j+1));
 }
 let treads=0,clearance=Infinity,maxStep=0;
 for(let i=0;i<=600;i++){
    const v=footWidth*(i/300-1);
    for(let j=0;j<rungs;j++)for(const f of [.001,.495,.999]){
       const u=landing+(lip(v)-landing)*(j+f)/rungs;
       const gap=gateHeight(u,v)-height(...art.xy(u,v));
       assert(gap>.005&&Number.isFinite(gap),'East stair terrain breach '+[u,v]);
       clearance=Math.min(clearance,gap);treads++;
    }
    maxStep=Math.max(maxStep,gateHeight(lip(v),v)-height(...art.xy(lip(v),v)));
 }
 assert(maxStep<.106);
 for(const group of gardens){
   const [u,v,l]=group;
   const seat=plazaSeat(group);
   for(const [x,z] of [[seat.x,seat.z],...park.rect(u,v,1.42,l)]){
      assert(inside(terrace,x,z));assert.equal(terraces(park.local([x,z])[1]),seat.y);
   }
 }
 console.log('Guotai',{rows,beams:data.length/4,bytes:data.byteLength,treads,clearance,maxStep});
}
