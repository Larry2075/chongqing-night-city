import {circlePlan,collars} from './ring-forks.js';

// Subdivide the open end of each bore at *all* stations of the host.
// Without this fan the two sides of the join round to different positions
// on the signed 16-bit grid. A wheel can fall through a hairline crack.
export function ringMesh(ways=collars(circlePlan())){
 const p=[],uv=[],ix=[],joins=[],fans=new Map();
 function vertex(q,h,station,w,style,blend){
   p.push((q[0]+104)*128,(q[1]+h-16)*1024,(q[2]+242)*128);
   uv.push((style===7?station-1100:station)*31,w*4096,style,blend*1024);
 }
 function cover(a,b,c){
   ix.push(a,b,c,a+2,c+2,b+2);
 }
 const index=v=>((v>>2)*2+(v&1))*3;
 for(const [key,road] of Object.entries(ways)){
   const style=key.endsWith('Join')?7:key==='ring'?0:key==='bypass'?1:key.startsWith('hong')?2:
      key==='qian'||key==='dong'?3:key==='lin'?4:key==='chu'?5:6;
   const rows=road.rows;
   for(let i=0;i<rows.length;i++){
      const row=rows[i],k=p.length/3;
      for(const h of [0,1.625]){
         vertex(row.a,h,row.s,-road.width,style,row.apron||0);
         vertex(row.b,h,row.s,road.width,style,row.apron||0);
      }
      if(!i)continue;
      const a=k-4,b=a+1;
      if(i===1&&road.entry)joins.push([road.entry,a,k,b,rows[0],road.width,style]);
      else cover(a,k,b);
      if(i===rows.length-1&&road.exit)joins.push([road.exit,k+1,b,k,rows[i],road.width,style]);
      else cover(k+1,b,k);
      if(rows[i-1].walls&1)ix.push(a,a+2,k,k,a+2,k+2);
      if(rows[i-1].walls&2)ix.push(b,k+1,b+2,k+1,k+3,b+2);
   }
 }

 const count=p.length/12;
 for(const [port,base,tip,end,row,w,style] of joins){
   const {key,a,b,side,highway}=port;
   const host=highway?ways[key+'Join']:ways.ring;
   const edge=host.rows.filter(q=>q.s>a+.004&&q.s<b-.004);
   const left=(base&1)?row.b:row.a;
   const reverse=Math.hypot(port.to[0]-left[0],port.to[2]-left[2])<.01;
   if(reverse)edge.reverse();
   let prev=base;
   const fan=[index(base),0];
   for(const point of edge){
     const q=side===1?point.b:point.a;
     const t=(reverse?b-point.s:point.s-a)/(b-a);
     const k=p.length/3;
     const u=(base&1?1:-1)*(1-2*t)*w;
     for(const h of [0,1.625])for(let j=0;j<2;j++)vertex(q,h,row.s,u,style,1);
     cover(prev,tip,k);prev=k;
     fan.push(index(k),t);
   }
   cover(prev,tip,end);
   fan.push(index(end),1);
   fans.set(index(base),Float32Array.from(fan));
 }
 if(p.length/3>65535||p.some(v=>Math.abs(v)>32766)||uv.some(v=>Math.abs(v)>32767))
   throw Error('Underground district exceeds grid');
 return {count,fans,ways,xyz:Int16Array.from(p,Math.round),
   chart:Int16Array.from(uv,Math.round),indices:Uint16Array.from(ix)};
}
