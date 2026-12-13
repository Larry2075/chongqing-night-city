import {Vector4} from 'three';

// Shared with the wet-road pass and traffic. The vehicle asset itself is
// imported only on demand. Negative Y leaves the standard tour untouched.
export const driveFade={value:0};
export const foot=new Vector4(0,-10,0,0);
export const carPosition=new Vector4(0,-10,0,0); // xyz, grade
export const carMotion=new Vector4(0,0,0,0); // heading xz, brake, speed
export const trafficAhead={gap:Infinity,speed:0};

// A 2D copy of the road centre lines for the driving inset. This is small
// enough to let the scene discard the complete objects after construction.
export let streetLines;
export function keepStreetLines(roads){
  streetLines=new Int16Array(roads.reduce((sum,r)=>sum+1+r.points.length*2,0));
  let i=0;
  for(const r of roads){
    streetLines[i++]=r.points.length;
    for(const [x,z] of r.points){
      streetLines[i++]=Math.round(x*8);
      streetLines[i++]=Math.round(z*8);
    }
  }
}

export let driver=null;
export function setDriver(state){driver=state;trafficAhead.gap=Infinity;}
