import assert from 'node:assert/strict';
import {buildBearings,bearingHeight,diameter,towerCorner,towers,corners,soffit} from '../src/raffles-plan.js';
import {base,skyDeck,plan} from '../src/crystal-plan.js';

// Use the same octagonal, tapered roof and steel components as the renderer.
// A vertical line through each seat must run continuously to the timber slab.
const blocks=[],counts=[0,0,0,0],seats=[];
let clearance=Infinity;
buildBearings({
  plate(id,w,h,d,_,u,y,v){
    blocks.push({id,u,v,w,d,lo:y-h/2,hi:y+h/2});
  },
  seat(id,u,y,v){
    counts[id-1]++;
    seats.push({id,u,v,lo:y-bearingHeight/2,hi:y+bearingHeight/2});
  }
},{});
assert.deepEqual(counts,[6,7,7,6]);
for(const {id,u,v,w,d,lo} of blocks){
  if(lo>base)continue;
  const points=corners.map((_,i)=>towerCorner(towers[id],i,1));
  for(const a of [-1,1])for(const b of [-1,1]){
    const [x,z]=plan(u+a*w/2,v+b*d/2);
    for(let i=0;i<points.length;i++){
      const [X,y,Z]=points[i],[px,,pz]=points[(i+1)%points.length];
      assert(Math.abs(y-base)<1e-5&&y>=lo&&lo>y-.015);
      const dx=px-X,dz=pz-Z;
      clearance=Math.min(clearance,((z-Z)*dx-(x-X)*dz)/Math.hypot(dx,dz));
    }
  }
}
assert(Number.isFinite(clearance)&&clearance>.15,'Raffles plinth beyond roof trim '+clearance);
for(const seat of seats){
  const {id,u,v,lo,hi}=seat;
  const beneath=blocks.filter(p=>id===p.id&&Math.abs(u-p.u)<p.w/2&&Math.abs(v-p.v)<p.d/2);
  const stack=[...beneath,seat].sort((a,b)=>a.lo-b.lo);
  assert(stack.some(s=>s.hi>=soffit&&s.lo<=soffit));
  for(const level of [lo,hi]){
    assert(beneath.some(p=>p.lo<=level&&p.hi>=level&&
      p.w>=diameter+2*Math.abs(p.u-u)&&p.d>=diameter+2*Math.abs(p.v-v)),'Bearing cap mismatch');
  }
  let y=base;
  for(const p of stack){
    assert(p.lo<=y,'Unsupported crystal component at '+[id,u,v,p.lo]);
    y=Math.max(y,p.hi);
  }
  assert(y>=skyDeck-.224&&y<skyDeck);
}
console.log('Crystal supports',{seats:seats.length,clearance});
