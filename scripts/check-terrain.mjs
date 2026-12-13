import assert from 'node:assert/strict';const root=new URL('../',import.meta.url);
const {routes}=await import('../src/scenic-roads.js');
const {riverwalks,lowerQuay}=await import(new URL('src/river-route.js',root));
const {packet,triangles:expected}=await import('../data/surface.js');
const {decodeTerrain}=await import('../src/terrain-tiles.js');
const {inflate}=await import('../src/relief-codec.js');
const buckets=new Map();let triangles=0;
for(const {positions,indices,center,scale} of decodeTerrain(inflate(packet))){
 for(let i=0;i<indices.length;i+=3){
 const t=[];
 for(let j=i;j<i+3;j++){
  const k=3*indices[j];
  t.push([positions[k]*scale+center[0],positions[k+1]*scale+center[1],positions[k+2]*scale+center[2]]);
 }
 triangles++;
 if(scale>.01)continue;
 const xs=t.map(p=>p[0]),zs=t.map(p=>p[2]);
 for(let x=Math.floor(Math.min(...xs)/14);x<=Math.floor(Math.max(...xs)/14);x++)for(let z=Math.floor(Math.min(...zs)/14);z<=Math.floor(Math.max(...zs)/14);z++){const key=x+','+z;if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(t);}
}
}
assert.equal(triangles,expected,'Incomplete terrain');
function renderedHeight(x,z){
 let h=-Infinity;
 for(const [a,b,c] of buckets.get(Math.floor(x/14)+','+Math.floor(z/14))||[]){
   const den=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);
   if(Math.abs(den)<1e-10)continue;
   const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/den;
   const v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/den,w=1-u-v;
   if(Math.min(u,v,w)>=-1e-6)h=Math.max(h,u*a[1]+v*b[1]+w*c[1]);
 }
 return h;
}
const problems=[];
for(const [name,path] of Object.entries({...riverwalks,lowerQuay})){
 let max=-Infinity,worst=null;
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],steps=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/.5);
  for(let j=0;j<=steps;j++){
   const [x,y,z]=a.map((v,k)=>v+(b[k]-v)*j/steps);
   const h=renderedHeight(x,z);
   if(h-y>max){max=h-y;worst={x,y,z,h};}
  }
 }
 if(max>.12)problems.push({name,max,worst});
}
// Intersect the actual, simplified triangle mesh, including road edges.
// The tunnel section intentionally has a hill above the carriageway.
let roadSamples=0;
for(const r of Object.values(routes)){
 let max=-Infinity,worst=null,clips=0;
 for(let s=0;s<r.length;s+=.24)for(const side of [0,.15,-.15,.34,-.34,.45,-.45,.49,-.49]){
   const {x,y,z,tunnel}=r.sample(s,r.widthAt(s)*side);
   if(tunnel)continue;
   const h=renderedHeight(x,z);
   if(h-y>max){max=h-y;worst={x,y,z,h,s,side};}
   if(h-y>.026)clips++;
   roadSamples++;
 }
 if(clips)problems.push({name:r.id,max,worst,clips});
}
console.log(JSON.stringify({triangles,roadSamples,problems},null,2));
assert.equal(problems.length,0,'Rendered terrain intrudes into a path or road');

// Keep the lightweight, independently loaded elevation guide in sync.
{
  const {sections}=await import('../data/sections.js');
  const {revision}=await import('../data/surface.js');
  assert.equal(sections.revision,revision,'Rebuild the guide with npm run mesh');
  const anchors=[[170,187,227,257],[257,196,180,170],[170,270,170]];
  assert.equal(sections.profiles.length,anchors.length);
  for(const [k,{name,points,marks}] of sections.profiles.entries()){
    assert.equal(points[0][0],0);
    for(const [i,[distance,h,x,z]] of points.entries()){
      if(i)assert.ok(distance>points[i-1][0],name+' has a non-increasing distance');
      assert.ok(h>=170&&h<=310&&x>=0&&x<=448&&z>=0&&z<=298,name+' lies outside the guide');
    }
    assert.deepEqual(marks.map(([i])=>Math.round(points[i][1])),anchors[k],name+' elevation changed');
  }
}
