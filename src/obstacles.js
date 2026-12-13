// At the edge of the district float32 spacing is below 0.4 mm in world units.
// The full set of walls and holes remains available during play.
// Each record has six bounds, an end
// offset and a variable number of rings. The first ring is the outer wall.
// A courtyard stays an opening at every floor, including in the flight test.
export function obstacles(){
  const cells=new Map(),all=[];
  const grid=n=>Math.floor(n/24),key=(i,j)=>i+4096*j;
  let offsets,ids,starts,left,top,width,height;
  let data=new Float32Array(8192),used=0;
  // Most surveyed wall coordinates are multiples of .01 scene units.
  // Two relative Uint16 ordinates fit in one Float32 slot. Keep irregular
  // outlines as floats unless every ordinate round-trips exactly.
  let pairs=new Uint16Array(data.buffer);
  function encodable(v,origin){
    const k=Math.round(v*100);
    return k>=origin&&k-origin<=65535&&Math.fround(k/100)===Math.fround(v);
  }
  function polygon(rings,base,top){
    const start=used;
    let n=7;
    for(const ring of rings)n+=1+2*ring.length;
    if(used+n>data.length){
      const bigger=new Float32Array(Math.max(used+n,2*data.length));
      new Uint16Array(bigger.buffer).set(pairs);data=bigger;pairs=new Uint16Array(data.buffer);
    }
    let west=Infinity,east=-Infinity,north=Infinity,south=-Infinity;
    for(const [x,z] of rings[0]){
      west=Math.min(west,x);east=Math.max(east,x);
      north=Math.min(north,z);south=Math.max(south,z);
    }
    data.set([base,top,west,east,north,south],start);
    const ox=Math.round(data[start+2]*100),oz=Math.round(data[start+4]*100);
    used+=7;
    for(const ring of rings){
      let pack=true;
      for(const [x,z] of ring)if(!encodable(x,ox)||!encodable(z,oz)){pack=false;break;}
      if(pack){
        data[used]=-(used+1+ring.length);used++;
        for(const [x,z] of ring){
          pairs[2*used]=Math.round(x*100)-ox;
          pairs[2*used+1]=Math.round(z*100)-oz;
          used++;
        }
      }else{
        data[used]=used+1+2*ring.length;used++;
        for(const [x,z] of ring){data[used++]=x;data[used++]=z;}
      }
    }
    data[start+6]=used;
    all.push(start);
    // Pad the bucket once so an ordinary body probe needs only one lookup.
    for(let i=grid(west-1);i<=grid(east+1);i++)for(let j=grid(north-1);j<=grid(south+1);j++){
      const k=key(i,j);
      let list=cells.get(k);
      if(!list)cells.set(k,list=[]);
      list.push(start);
    }
  }
  function inside(ring,x,z,ox,oz){
    const packed=data[ring]<0,end=Math.abs(data[ring]),stride=packed?1:2;
    let odd=false;
    for(let i=ring+1,j=end-stride;i<end;j=i,i+=stride){
      const az=packed?Math.fround((oz+pairs[2*i+1])/100):data[i+1];
      const bz=packed?Math.fround((oz+pairs[2*j+1])/100):data[j+1];
      if((az>z)===(bz>z))continue;
      const ax=packed?Math.fround((ox+pairs[2*i])/100):data[i];
      const bx=packed?Math.fround((ox+pairs[2*j])/100):data[j];
      if(x<(bx-ax)*(z-az)/(bz-az)+ax)odd=!odd;
    }
    return odd;
  }
  function solid(i,x,z){
    const ox=Math.round(data[i+2]*100),oz=Math.round(data[i+4]*100);
    if(!inside(i+7,x,z,ox,oz))return false;
    for(let j=Math.abs(data[i+7]);j<data[i+6];j=Math.abs(data[j]))if(inside(j,x,z,ox,oz))return false;
    return true;
  }
  function intersects(x,y,z,r){
    let list,end,start=0;
    if(offsets){
      if(r>1){list=starts;end=starts.length;}
      else{
        const a=grid(x)-left,b=grid(z)-top;
        if(a<0||b<0||a>=width||b>=height)return false;
        const bin=a+b*width;
        start=offsets[bin];end=offsets[bin+1];list=ids;
      }
    }else{
      list=r<=1?cells.get(key(grid(x),grid(z))):all;
      if(!list)return false;
      end=list.length;
    }
    for(let j=start;j<end;j++){
      const i=list===ids?starts[list[j]]:list[j];
      if(y<data[i]||y>data[i+1]||x+r<data[i+2]||x-r>data[i+3]||z+r<data[i+4]||z-r>data[i+5])continue;
      if(solid(i,x,z)||solid(i,x+r,z)||solid(i,x-r,z)||solid(i,x,z+r)||solid(i,x,z-r))return true;
    }
    return false;
  }
  // Compact the sparse construction map to a continuous range per cell.
  // Polygon coordinates (including courtyards) are left untouched.
  function compact(){
    if(offsets||!all.length)return;
    // Copy the raw words, including bit patterns that would be NaNs if
    // interpreted as floats. The Uint16 overlay must stay byte-identical.
    data=new Float32Array(data.buffer.slice(0,used*4));
    pairs=new Uint16Array(data.buffer);
    let right=-Infinity,bottom=-Infinity,size=0;
    left=top=Infinity;
    for(const [k,v] of cells){
      const j=Math.round(k/4096),i=k-4096*j;
      left=Math.min(left,i);top=Math.min(top,j);
      right=Math.max(right,i);bottom=Math.max(bottom,j);
      size+=v.length;
    }
    width=right-left+1;height=bottom-top+1;
    if(width*height>1e6)return;
    offsets=new Uint32Array(width*height+1);
    starts=Uint32Array.from(all);
    ids=all.length<65536?new Uint16Array(size):new Uint32Array(size);
    const ordinal=new Map(all.map((value,i)=>[value,i]));
    let p=0;
    for(let j=0;j<height;j++)for(let i=0;i<width;i++){
      offsets[j*width+i]=p;
      const list=cells.get(key(i+left,j+top));
      if(list)for(const value of list)ids[p++]=ordinal.get(value);
    }
    offsets[width*height]=p;
    cells.clear();all.length=0;
  }
  return {polygon,intersects,compact};
}
