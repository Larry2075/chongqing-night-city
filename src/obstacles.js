// Compact, exact collision geometry. Each record has six bounds, an end
// offset and a variable number of rings. The first ring is the outer wall.
// A courtyard stays an opening at every floor, including in the flight test.
export function obstacles(){
  const cells=new Map(),all=[];
  const grid=n=>Math.floor(n/24),key=(i,j)=>i+4096*j;
  let data=new Float64Array(8192),used=0;
  function polygon(rings,base,top){
    const start=used;
    let n=7;
    for(const ring of rings)n+=1+2*ring.length;
    if(used+n>data.length){
      const bigger=new Float64Array(Math.max(used+n,2*data.length));
      bigger.set(data);data=bigger;
    }
    let west=Infinity,east=-Infinity,north=Infinity,south=-Infinity;
    for(const [x,z] of rings[0]){
      west=Math.min(west,x);east=Math.max(east,x);
      north=Math.min(north,z);south=Math.max(south,z);
    }
    data.set([base,top,west,east,north,south,start+n],start);
    used+=7;
    for(const ring of rings){
      data[used]=used+1+2*ring.length;
      used++;
      for(const [x,z] of ring){data[used++]=x;data[used++]=z;}
    }
    all.push(start);
    // Pad the bucket once so an ordinary body probe needs only one lookup.
    for(let i=grid(west-1);i<=grid(east+1);i++)for(let j=grid(north-1);j<=grid(south+1);j++){
      const k=key(i,j);
      let list=cells.get(k);
      if(!list)cells.set(k,list=[]);
      list.push(start);
    }
  }
  function inside(ring,x,z){
    const end=data[ring];
    let odd=false;
    for(let i=ring+1,j=end-2;i<end;j=i,i+=2){
      const ax=data[i],az=data[i+1],bx=data[j],bz=data[j+1];
      if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)odd=!odd;
    }
    return odd;
  }
  function solid(i,x,z){
    if(!inside(i+7,x,z))return false;
    for(let j=data[i+7];j<data[i+6];j=data[j])if(inside(j,x,z))return false;
    return true;
  }
  function intersects(x,y,z,r){
    const nearby=r<=1?cells.get(key(grid(x),grid(z))):all;
    if(!nearby)return false;
    for(const i of nearby){
      if(y<data[i]||y>data[i+1]||x+r<data[i+2]||x-r>data[i+3]||z+r<data[i+4]||z-r>data[i+5])continue;
      if(solid(i,x,z)||solid(i,x+r,z)||solid(i,x-r,z)||solid(i,x,z+r)||solid(i,x,z-r))return true;
    }
    return false;
  }
  return {polygon,intersects,compact(){data=data.slice(0,used);}};
}
