import assert from 'node:assert/strict';const root=new URL('../',import.meta.url);
const {routes}=await import('../src/scenic-roads.js');
const {riverwalks,lowerQuay}=await import(new URL('src/river-route.js',root));
const {packet,triangles:expected}=await import('../data/surface.js');
const {decodeTerrain}=await import('../src/terrain-tiles.js');
const {inflate}=await import('../src/relief-codec.js');
const {terrainStrips}=await import('../src/terrain-strips.js');
const stripifier=terrainStrips();
// A cyclic rotation preserves winding, an exchange of two vertices does not.
function face(a,b,c){
 return a<b&&a<c?(a*65536+b)*65536+c:b<c?(b*65536+c)*65536+a:(c*65536+a)*65536+b;
}
let renderedIndices=0,tiles=0;
function verifyStrips(indices,points){
 const strip=stripifier.strips(indices,points);
 renderedIndices+=strip?.indices.length??indices.length;
 if(!strip)return;
 tiles++;
 const set=new Set();
 for(let j=0;j<indices.length;j+=3)set.add(face(indices[j],indices[j+1],indices[j+2]));
 assert.equal(set.size*3,indices.length,'Repeating TIN face');
 const a=strip.indices;
 let chain=0,breaks=0;
 for(let i=0;i<a.length;i++){
   if(a[i]===65535){
     assert(chain>=3,'Truncated strip');chain=0;breaks++;continue;
   }
   assert(a[i]<points,'Invalid terrain vertex');
   if(chain>=2){
     const k=chain&1?face(a[i-1],a[i-2],a[i]):face(a[i-2],a[i-1],a[i]);
     assert(set.delete(k),'Reversed or unexpected TIN face');
   }
   chain++;
 }
 assert.equal(set.size,0,'Missing TIN face');
 assert.equal(breaks,strip.restarts);
}
const buckets=new Map();let triangles=0;
for(const {positions,indices,center,scale} of decodeTerrain(inflate(packet))){
 verifyStrips(indices,positions.length/3);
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
stripifier.dispose();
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
// Check all the way to the outside rails. A hill that is clear at the
// centre of a switchback can still protrude through its outer edge.
const {cliffWalk,buildJiabin}=await import('../src/jiabin.js');
const walk=cliffWalk();
let stairTests=0,supports=0;
for(let i=1;i<walk.length;i++){
 const a=walk[i-1],b=walk[i],dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz);
 assert(len>0);
 for(let j=0;j<=180;j++)for(const offset of [-.476,0,.476]){
    const t=j/180,x=a[0]+t*dx-offset*dz/len,z=a[2]+t*dz+offset*dx/len;
    const y=a[1]+t*(b[1]-a[1]),h=renderedHeight(x,z);
    if(h-y>.034)problems.push({name:'戴家巷',i,x,y,z,h});
    stairTests++;
 }
}
let seed=7,streetObstacles=0;
buildJiabin({
 mat:c=>c,box:()=>({rotateX(){},rotateZ(){}}),panel(){},district:{path(){},polygon(rings,base,top){
    assert(Number.isFinite(base)&&Number.isFinite(top)&&base<top);
    assert(rings.length&&rings.every(r=>r.length>=3&&r.every(([x,z])=>Number.isFinite(x)&&Number.isFinite(z))));
    streetObstacles++;
 }},
 rnd:()=>((seed=seed*16807%2147483647)/2147483647),
 beam(a,b,w,m){
    if(m!=='#452d29'||w!==.119||a[0]!==b[0]||a[2]!==b[2])return;
    const [x,y,z]=a,h=renderedHeight(x,z);
    if(y>h)problems.push({name:'戴家巷支柱',x,y,z,h});
    supports++;
 }
});
assert(streetObstacles>=8,'Missing Jiabin street furniture');
assert(supports>=90,'Missing stair posts');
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
console.log(JSON.stringify({triangles,tiles,renderedIndices,roadSamples,stairTests,supports,streetObstacles,problems},null,2));
assert.equal(problems.length,0,'Rendered terrain intrudes into a path or road');

const {revision}=await import('../data/surface.js');
const {terrainRevision}=await import('./refine-terrain.mjs');
assert.equal(revision,await terrainRevision(),'Run npm run mesh to rebuild terrain');
