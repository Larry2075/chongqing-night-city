import assert from 'node:assert/strict';
import {fitSurvey} from './setbacks.mjs';
import {waterfrontHeightOverrides} from '../src/site-tables.js';
import {ordinaryBuilding} from '../src/waterfront-model.js';
import {cityBlocks,openSurvey,openNetwork} from '../src/footprints.js';
import {geo,inside} from '../src/geography.js';
import {skylineTile} from '../src/skyline.js';

// Counterpart of src/footprints.js. The survey remains human-readable in
// data/. Production uses separate streams for labels and path coordinates.
function writer(scale){
  const bytes=[];
  let firstX=0,firstZ=0;
  function unsigned(n){
    assert.ok(Number.isSafeInteger(n)&&n>=0&&n<=0xffffffff);
    while(n>127){bytes.push(128|(n&127));n>>>=7;}
    bytes.push(n);
  }
  function delta(n){
    assert.equal(n,n|0);
    unsigned(((n<<1)^(n>>31))>>>0);
  }
  function path(points){
    unsigned(points.length);
    let x=firstX,z=firstZ;
    for(const [a,b] of points){
      const u=Math.round(a*scale),v=Math.round(b*scale);
      delta(u-x);delta(v-z);x=u;z=v;
    }
    firstX=Math.round(points[0][0]*scale);firstZ=Math.round(points[0][1]*scale);
  }
  function rings(group){
    unsigned(group.length);
    for(const ring of group)path(ring);
  }
  function finish(text){
    const header=Buffer.from(text),size=Buffer.alloc(4);
    size.writeUInt32LE(header.length);
    return Buffer.concat([size,header,Buffer.from(bytes)]);
  }
  return {path,rings,finish};
}

export function packNetwork(network){
  const w=writer(1000);
  const roads=network.roads.map(({points,...data})=>{
    w.path(points);return data;
  });
  const bytes=w.finish(JSON.stringify({...network,roads}));
  assert.deepStrictEqual(openNetwork(bytes),canonical(network));
  return bytes;
}

const canonical=x=>JSON.parse(JSON.stringify(x));

export function packBlocks(){
  const {input:cityBuildings,records:waterfrontRecords}=fitSurvey();
  // Keep the keys of named, manually adjusted and detailed buildings, plus
  // all OSM records. Anonymous footprints only use the ID to seed windows.
  const short=new Set(),long=[];
  for(const row of cityBuildings){
    const [id,,,,source,name]=row,p=waterfrontRecords.get(String(id));
    if(p&&source==='overture-eastasia'&&id.length===36&&!name&&!p.name&&!p.detailed&&
       !p.known.length&&!p.roofProfile&&!p.corridor&&!waterfrontHeightOverrides[id])short.add(id);
    else long.push(row);
  }
  const blocks=new Map();
  for(const p of waterfrontRecords.values()){
    const key=skylineTile(p)*2+Number(inside(geo.lands.jiangbei,p.x,p.z));
    if(!blocks.has(key))blocks.set(key,[]);
    blocks.get(key).push(p);
  }
  const w=writer(100);
  const full=long.map(([id,rings,...rest])=>{
    w.rings(rings);return [id,null,...rest];
  });
  const lines=[JSON.stringify([waterfrontRecords.size,full])];
  for(const rows of blocks.values()){
    lines.push(JSON.stringify(rows.map(p=>{
      if(!short.has(p.id))return String(p.id);
      w.rings(p.rings);
      return [p.seed,p.heightMeters,p.style];
    })));
  }
  const bytes=w.finish(lines.join('\n'));
  // Parse through the runtime path. If grouping or a height rule changes,
  // stop at build time rather than ship a mismatched navigation envelope.
  const fields=['rings','x','z','base','bottom','top','seed','heightMeters','style','detailed'];
  const tiles={};
  assert.deepStrictEqual(openSurvey(bytes,tiles),canonical(long));
  assert.equal(tiles.count,waterfrontRecords.size);
  const retained=new Map([...waterfrontRecords].filter(([id])=>!short.has(id)));
  const decoded=cityBlocks(retained,ordinaryBuilding,tiles);
  for(const rows of blocks.values()){
    const {value:actual}=decoded.next();
    assert.equal(actual.length,rows.length);
    for(let i=0;i<rows.length;i++){
      const p=rows[i],q=actual[i];
      if(!short.has(p.id))assert.equal(q,p);
      else for(const key of fields)assert.deepStrictEqual(q[key],p[key],p.id+' '+key);
    }
  }
  assert.ok(decoded.next().done);
  assert.equal(tiles.pages,null);
  assert.equal(tiles.rings,null);
  console.log('Verified',waterfrontRecords.size,'footprints,',short.size,'streamed in',blocks.size,'tiles');
  return bytes;
}
