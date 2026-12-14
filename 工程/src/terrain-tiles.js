// All tiles share one snapped lattice. The river and the outer mountain belt
// meet the same mesh. Only one tile needs decoding at a time.
export function* decodeTerrain(bytes,retain,seek){
  let k=0;
  function unsigned(){
    let n=0,s=0,b;
    do{
      if(k>=bytes.length||s>28)throw Error('Invalid relief packet');
      b=bytes[k++];n|=(b&127)<<s;s+=7;
    }while(b&128);
    return n>>>0;
  }
  function read(){
    const n=unsigned();return (n>>>1)^-(n&1);
  }
  const count=seek?1:read(),end=seek?seek.slice(1).concat(bytes.length):Array.from({length:7},unsigned);
  if(!Number.isInteger(count)||count<1||count>1024)throw Error('Relief tile count');
  let offset=k;
  const cursor=seek?seek.slice():end.map((size,j)=>{
    const start=offset;end[j]=offset+=size;return start;
  });
  if(!seek&&offset!==bytes.length)throw Error('Relief stream size');
  for(let t=0;t<count;t++){
    const first=retain&&cursor.slice();
    k=cursor[0];
    const center=[read(),read(),read()],scale=1/read(),n=read(),m=read();
    if(n<1||n>65535||m<3||m%3||m/3>end[5]-cursor[5])throw Error('Relief tile dimensions');
    cursor[0]=k;
    const positions=new Int16Array(n*3),indices=new Uint16Array(m),cover=new Uint8Array(n);
    for(let axis=0;axis<3;axis++){
      k=cursor[axis+1];let value=0;
      for(let i=axis;i<positions.length;i+=3)positions[i]=value+=read();
      cursor[axis+1]=k;
    }
    cover.set(bytes.subarray(cursor[4],cursor[4]+n));cursor[4]+=n;
    // Replay the reversed edge of an earlier triangle, then recover its
    // new neighbour. All back references are local to this Uint16 tile.
    const tags=cursor[5];cursor[5]+=m/3;k=cursor[6];
    let next=0;
    function vertex(age){
      if(age>next)throw Error('Invalid relief vertex');
      return age?next-age:next++;
    }
    for(let i=0;i<m;i+=3){
      const tag=bytes[tags+i/3];
      if(tag){
        const edge=i-(tag>120?tag-120:Math.floor(tag/10));
        if(edge<0||edge>=i)throw Error('Invalid relief edge');
        indices[i]=indices[edge%3===2?edge-2:edge+1];
        indices[i+1]=indices[edge];
        indices[i+2]=vertex(tag>120?unsigned():tag%10);
      }else{
        indices[i]=vertex(unsigned());indices[i+1]=vertex(unsigned());indices[i+2]=vertex(unsigned());
      }
    }
    cursor[6]=k;
    if(next!==n)throw Error('Relief vertex count mismatch');
    const tile={positions,indices,cover,center,scale};
    if(retain&&scale<.01)retain(tile,bytes,first,cursor);
    yield tile;
  }
  if(cursor.some((value,j)=>value!==end[j]))throw Error('Trailing relief packet data');
}
