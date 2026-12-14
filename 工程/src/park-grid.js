import {sciencePaths,parkSquare} from '../data/science-paths.js';
import {theatrePaths} from '../data/theatre-paths.js';
import {creekPaths} from '../data/creek-paths.js';
import {parkPaths} from '../data/park-paths.js';

// Keep surface, landscaping and contact on the same path network. A bin
// covers 8 scene units and is padded for overhanging foliage on both sides.
const radius=[.552,.685,.578,.378,1.842,2.627];
const bins=Array.from({length:32*52},()=>[]);
export const parkSegments=[],creekSegments=[],theatreSegments=[],scienceSegments=[];
const col=x=>Math.floor((x+280)/8),row=z=>Math.floor((z-184)/8);
// Shift each park into the same 16-bit range and pack the four bin
// grids into consecutive rows. Outside those bounds no lookup is needed.
const regions=[
 [parkPaths,parkSegments,0,0,0],
 [creekPaths,creekSegments,120,1008,8],
 [theatrePaths,theatreSegments,-352,56,18],
 [sciencePaths,scienceSegments,-128,96,36]
];
for(const [paths,segments,ox,oz,start] of regions)for(const {way,p,kind} of paths){
 let along=0;
 for(let i=1;i<p.length;i++){
   const [x,y,z]=p[i-1],[a,b,c]=p[i],dx=a-x,dz=c-z,d=Math.hypot(dx,dz);
   const s={way,kind,x,y,z,dx,dz,dy:b-y,d,inv:1/(d*d),along,r:radius[kind]};
   segments.push(s);
   const left=col(Math.min(a,x)-4+ox),right=col(Math.max(a,x)+4+ox);
   const low=row(Math.min(c,z)-4-oz),high=row(Math.max(c,z)+4-oz);
   for(let j=low;j<=high;j++)for(let k=left;k<=right;k++)bins[(j+start)*32+k].push(s);
   along+=d;
 }
}
export function parkCell(x,z){
 if(x>=-280&&x< -24&&z>=184&&z<248)return bins[row(z)*32+col(x)];
 if(x>=-152&&x< -3&&z>=280&&z<408)return bins[(row(z-96)+36)*32+col(x-128)];
 if(x>=72&&x<328&&z>=240&&z<384)return bins[(row(z-56)+18)*32+col(x-352)];
 if(x>=-400&&x< -144&&z>=1192&&z<1272)return bins[(row(z-1008)+8)*32+col(x+120)];
}
export function onParkWay(x,z,r){
 if(Math.abs(x-parkSquare.x)<12&&Math.hypot(x-parkSquare.x,z-parkSquare.z)<parkSquare.r+r)return true;
 const list=parkCell(x,z);
 if(!list)return false;
 for(let i=0;i<list.length;i++){
   const s=list[i],u=x-s.x,v=z-s.z;
   const k=Math.max(0,Math.min(1,(u*s.dx+v*s.dz)*s.inv));
   if((u-k*s.dx)**2+(v-k*s.dz)**2<(s.r+r)**2)return true;
 }
 return false;
}

// Per-cell lists of 16-bit indices refer to a single set of metric
// segments. The texture contains only linework, never satellite imagery.
export function parkIndex(){
 const words=Array(4*bins.length).fill(0),ids=new Map();
 for(const [,segments,ox,oz] of regions)for(const s of segments){
   ids.set(s,words.length/4);
   words.push(Math.round((s.x+150+ox)*128),Math.round((s.z-216-oz)*128),
     Math.round(s.dx*128),Math.round(s.dz*128),Math.round(s.r*2048),
     s.kind,Math.round(s.along*64),Math.round(s.d*64));
 }
 for(let i=0;i<bins.length;i++){
   const [,,ox,oz,start]=regions[i>=1152?3:i>=576?2:i>=256?1:0];
   const u=-276-ox+i%32*8,v=188+oz+((i>>5)-start)*8;
   const near=bins[i].filter(s=>{
     const pad=Math.max(5,4.315+s.r);
     return Math.min(s.x,s.x+s.dx)<u+pad&&Math.max(s.x,s.x+s.dx)>u-pad&&
       Math.min(s.z,s.z+s.dz)<v+pad&&Math.max(s.z,s.z+s.dz)>v-pad;
   });
   words[i*4]=words.length/4;words[i*4+1]=near.length;
   for(const s of near)words.push(ids.get(s));
   while(words.length%4)words.push(0);
 }
 const data=new Int16Array(256*Math.ceil(words.length/256));data.set(words);
 return data;
}
