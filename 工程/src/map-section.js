import {clamp,metres} from './ground.js';
import {UNIT} from '../data/site-survey.js';
import {distanceLabel} from './city-map.js';

// Distance along the selected lane (including its changes of level), not
// the screen projection. Compare with the actual soil below a bridge or
// above a tunnel. A straight-line walking hint does not describe a path.
export function section(route,site,soil){
 const {points,direct,water,distance}=route;
 if(water)return;
 let path=points,name=site.rail?'轨道':'路线',marker;
 if(direct)return;
 if(distance<26){
   if(!site.road?.sample||!Number.isFinite(site.s))return;
   const road=site.road;
   const lo=Math.max(0,site.s-248),hi=Math.min(road.length,site.s+248);
   path=Array.from({length:129},(_,i)=>road.sample(lo+(hi-lo)*i/128));
   marker=(site.s-lo)/(hi-lo);
   name='附近路段';
 }
 if(!path||path.length<2)return;
 const d=new Float64Array(path.length);
 for(let i=1;i<d.length;i++){
   const a=path[i-1],b=path[i];
   const dx=b.x-a.x,dz=b.z-a.z,dy=b.y-a.y;
   d[i]=d[i-1]+(site.rail?Math.hypot(dx,dz,dy)/UNIT:metres(dx,dz,dy));
 }
 const length=d.at(-1);
 if(!(length>1&&Number.isFinite(length)))return;
 if(marker!=null){
   const t=marker*128,k=Math.min(127,Math.floor(t));
   marker=(d[k]+(t-k)*(d[k+1]-d[k]))/length;
 }
 const out=[],count=196;
 let max=6,high=-Infinity,low=Infinity,j=1;
 for(let i=0;i<=count;i++){
   const range=length*i/count;
   while(j+1<path.length&&d[j]<range)j++;
   const f=clamp((range-d[j-1])/(d[j]-d[j-1]||1),0,1);
   const at=k=>path[j-1][k]*(1-f)+path[j][k]*f;
   const x=at('x'),y=at('y')/UNIT,z=at('z');
   const ground=Math.max(0,soil.height(x,z)||0)/UNIT;
   max=Math.max(max,y,ground);high=Math.max(high,y);low=Math.min(low,y);
   out.push({x,y,z,ground,range});
 }
 return {length,marker,name,out,count,max,low,high};
}
// Scrubbing a profile locates the same position on the orthographic map.
// The plot and its samples live only for the selected destination.
export function showSection(elem,overlay,route,site,soil,project){
 const data=section(route,site,soil);
 if(!data){elem.hidden=true;return;}
 const {length,marker,name,out,count,max,low,high}=data;
 const Y=h=>+(62-h*54/max).toFixed(2);
 const curve=key=>'M'+out.map((p,i)=>+(i/count*264).toFixed(2)+','+Y(p[key])).join(' ');
 const A=Math.round(low),B=Math.round(high);
 const height=(A===B?A:A+'–'+B)+' m';
 elem.innerHTML=`<div><strong>${name}起伏</strong><span>高出江面 ${height}</span></div>
   <svg viewBox="0 0 264 66" preserveAspectRatio="none" role="img" aria-label="${name}高出江面 ${height}，沿线 ${distanceLabel(length)}">
   <defs><linearGradient id="ridgeTone" x2="0" y2="1"><stop stop-color="#a5b8ab" stop-opacity=".49"/><stop offset="1" stop-color="#516e63" stop-opacity=".17"/></linearGradient></defs>
   <path d="M0 8H264 M0 35H264 M66 8V62 M132 8V62 M198 8V62" stroke="#a3c4bf3b" stroke-dasharray="3 4"/>
   <path d="${curve('ground')} L264,62H0Z" fill="url(#ridgeTone)"/>
   <path d="${curve('ground')}" stroke="#90a4a0" fill="none"/>
   <path d="M0 62H264" stroke="#5fafce" stroke-width="1.7"/>
   <path d="${curve('y')}" stroke="#5df7d0" stroke-linejoin="round" stroke-width="2.1" fill="none"/>
   <g fill="#fff" stroke="#123e41" stroke-width="1.3" visibility="hidden"><path stroke="#ebffff" stroke-width=".93" d="M0 4V62"/><circle r="3.7"/></g></svg>
   <div><small><i></i>${name}　<i></i>地面</small><small>${distanceLabel(length)}</small></div>`;
 const track=elem.querySelector('svg'),cursor=track.querySelector('g');
 const text=elem.querySelector('span'),initial=text.textContent;
 function point(k,live){
   overlay.hidden=!live;
   text.textContent=initial;
   if(k==null){cursor.setAttribute('visibility','hidden');return;}
   const p=out[Math.round(k*count)];
   cursor.setAttribute('visibility','visible');
   cursor.setAttribute('transform','translate('+k*264+' 0)');
   cursor.lastElementChild.setAttribute('cy',Y(p.y));
   if(live){
     const [x,y]=project(p.x,p.z);
     overlay.style.transform=`translate(${x}px,${y}px)`;
     text.textContent=distanceLabel(p.range)+'  ·  高出江面 '+Math.round(p.y)+' m';
   }
 }
 track.onpointermove=e=>{
   const b=track.getBoundingClientRect();
   point(clamp((e.clientX-b.left)/b.width,0,1),true);
 };
 track.onpointerdown=e=>{track.setPointerCapture(e.pointerId);track.onpointermove(e);};
 track.onpointercancel=track.onpointerleave=()=>point(marker,false);
 point(marker,false);
}
