import {bridgeZ} from './river-route.js';
import {UNIT,EAST_SCALE,NORTH_SCALE} from '../data/site-survey.js';

// The pier at the Jiangbei end is an estimate from the bright projection
// on the upstream side of the deck in two Sentinel-2 passes. Distances
// along the OSM alignment use the same metric correction as the odometer.
const first=-19.8;
function projected(x,d){
  let dx=d*UNIT/EAST_SCALE;
  for(let i=0;i<4;i++){
    const dz=(bridgeZ(x+dx)-bridgeZ(x))*NORTH_SCALE;
    dx=Math.sign(d)*Math.sqrt((d*UNIT)**2-dz*dz)/EAST_SCALE;
  }
  return x+dx;
}
export const archX=d=>projected(first,d);
const second=archX(552);
export const archPiers=[archX(-190),first,second,projected(second,190),271];
// Half-extents of the actual pile caps. The boat reads the same ones.
export const archToes=[[3.044,6.382],[3.951,7.674],[3.079,7.553],[2.192,6.037],[2.192,6.037]];
export const archHalf=6.48; // widen for both playable decks and the outside walk
export const lowerTie=-5.041,upperTie=lowerTie+11.83*UNIT;
export const pivot=lowerTie-40.65*UNIT;

// Pinned ends: the lower parabola rises 128 m. The top is 14 m above it
// at the crown, widens to 73.13 m over the bearings, then flattens out
// along the 700 m end arcs. Solve for the common tangent only once.
const radius=700,end=40.65+11.83,delta=73.13-end;
const centre=276+Math.sqrt(delta*(2*radius-delta));
const ordinate=d=>end+radius-Math.sqrt(radius**2-Math.max(0,centre-d)**2);
function tangent(){
 let a=151,b=201;
 for(let i=0;i<29;i++){
   const d=(a+b)*.5,y=ordinate(d);
   if(2*(142-y)/d<(centre-d)/(end+radius-y))a=d;else b=d;
 }
 return a;
}
const join=tangent(),factor=(142-ordinate(join))/join**2;
export function truss(d){
 const r=Math.abs(d-276),a=276-r;
 const top=pivot+UNIT*(r<join?142-factor*r*r:ordinate(r));
 // The inverted haunch runs for five 16 m panels into each side span.
 const leg=1+Math.max(-1,a/80);
 const bottom=pivot+UNIT*(a>=0?128*(1-(r/276)**2):40.65*(1-leg*(.755+.245*leg)));
 const x=d===742?archPiers[3]:archX(d);
 return {x,d,top,bottom,a};
}

// Read the node progression from Xiang et al., ARCH'10, fig. 2.
// Twelve, fourteen and sixteen metre panels meet at the haunches.
// Use the same nodes for diaphragms, tie gussets, uprights and lamps.
export function trussNodes(){
 const first=[-190,-178,-166,-154,-142,-130,-118,-106,-94,-80,-64,-48,-32,-16,0,
   16,32,48,64,80,94,108];
 for(let d=120;d<276;d+=12)first.push(d);
 return [...first,276,...first.reverse().map(d=>552-d)].map(truss);
}
