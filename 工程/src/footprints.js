// The metadata is a UTF-8 header. Integer paths follow it in page order.
// Coordinates are exact multiples of .01 units (buildings) or .001 (roads).
// Each path begins at the last path's first point. Repeated short steps
// typically fit in one or two bytes and cannot accumulate float drift.
import {releaseScratch} from './scratch.js';
function paths(bytes,scale){
  const n=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength).getUint32(0,true);
  let k=4+n,firstX=0,firstZ=0;
  if(k>bytes.length)throw Error('Truncated map header');
  const text=new TextDecoder().decode(bytes.subarray(4,k));
  function unsigned(){
    let v=0,b,shift=0;
    do{
      if(k>=bytes.length||shift>28)throw Error('Invalid map coordinate');
      b=bytes[k++];v|=(b&127)<<shift;shift+=7;
    }while(b&128);
    return v>>>0;
  }
  function delta(){
    const d=unsigned();return (d>>>1)^-(d&1);
  }
  function path(){
    const count=unsigned();
    if(!count||count*2>bytes.length-k)throw Error('Invalid map path');
    firstX+=delta();firstZ+=delta();
    let x=firstX,z=firstZ;
    const points=[[x/scale,z/scale]];
    for(let i=1;i<count;i++)points.push([(x+=delta())/scale,(z+=delta())/scale]);
    return points;
  }
  function rings(){
    const count=unsigned();
    if(!count||count*3>bytes.length-k)throw Error('Invalid map footprint');
    return Array.from({length:count},path);
  }
  function finish(){
    if(k!==bytes.length)throw Error('Trailing map data');
    if(typeof window!=='undefined'&&window.cqBin)releaseScratch(bytes);
  }
  return {text,path,rings,finish};
}

export function openNetwork(bytes){
  const stream=paths(bytes,1000),network=JSON.parse(stream.text);
  for(const road of network.roads)road.points=stream.path();
  stream.finish();
  return network;
}

// Raw development data uses the original array. In production, retain
// detailed facades until the shop signs are built. Expand other buildings
// one skyline tile at a time and then drop the complete byte stream.
export const survey={};
export function openSurvey(bytes,target){
  const {text,rings,finish}=paths(bytes,100);
  const [first,...pages]=text.split('\n');
  const [count,rows]=JSON.parse(first);
  for(const r of rows)r[1]=rings();
  Object.assign(target,{count,pages,rings,finish});
  return rows;
}

export function* cityBlocks(records,expand,source=survey){
  if(!source.pages){yield records.values();return;}
  for(const page of source.pages){
    const rows=JSON.parse(page);
    for(let i=0;i<rows.length;i++){
      const entry=rows[i];
      if(typeof entry==='string'){
        rows[i]=records.get(entry);
        if(!rows[i])throw Error('Missing landmark '+entry);
      }else{
        const [seed,height,style]=entry;
        rows[i]=expand(seed,height,style,source.rings());
      }
    }
    yield rows;
  }
  source.finish();
  source.pages=source.rings=source.finish=null;
}
