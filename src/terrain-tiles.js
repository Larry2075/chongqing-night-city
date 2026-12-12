// One indexed surface per district tile. A boundary vertex can occur in two tiles,
// but both copies are sampled from the same source XY. The survey remains unchanged.
export function terrainTiles(points,height) {
  const tiles=new Map();
  for(let i=0;i<points.length;i+=6){
    const cx=Math.floor((points[i]+points[i+2]+points[i+4])/432);
    const cz=Math.floor((points[i+1]+points[i+3]+points[i+5])/432);
    const key=cz*256+cx;
    if(!tiles.has(key))tiles.set(key,{lookup:new Map(),vertices:[],indices:[]});
    const {lookup,vertices,indices}=tiles.get(key);
    for(let j=i;j<i+6;j+=2){
      const x=points[j],z=points[j+1],id=Math.round(x*10000)*33554432+Math.round(z*10000);
      let index=lookup.get(id);
      if(index===undefined){
        index=vertices.length/3;
        lookup.set(id,index);
        vertices.push(x,height(x,z),z);
      }
      indices.push(index);
    }
  }
  return Array.from(tiles.values(),({vertices,indices})=>({
    vertices:new Float32Array(vertices),indices:vertices.length/3>65534?new Uint32Array(indices):new Uint16Array(indices)
  }));
}

export function decodeTerrain(bytes){
  let k=0;
  function read(){
    let n=0,s=0,b;
    do {
      if(k>=bytes.length||s>28)throw Error('Invalid terrain packet');
      b=bytes[k++]; n|=(b&127)<<s; s+=7;
    } while(b&128);
    return (n>>>1)^-(n&1);
  }
  const tiles=[];
  const count=read();
  for(let t=0;t<count;t++){
    const n=read(),m=read(),vertices=new Float32Array(n*3),indices=n>65534?new Uint32Array(m):new Uint16Array(m);
    for(let axis=0;axis<3;axis++){
      let value=0;
      for(let i=axis;i<vertices.length;i+=3)vertices[i]=(value+=read())/10000;
    }
    let index=0;
    for(let i=0;i<m;i++)indices[i]=index+=read();
    tiles.push({vertices,indices});
  }
  return tiles;
}
