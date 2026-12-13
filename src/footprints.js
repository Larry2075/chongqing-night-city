// Surveyed building coordinates are exact multiples of 0.01 scene units.
// Accumulate in integers to avoid drift round a closed footprint.
export function restoreRings(rows){
  for(const [,rings] of rows){
    for(let i=0;i<rings.length;i++){
      const steps=rings[i],points=[];
      let x=0,z=0;
      for(let j=0;j<steps.length;j+=2)points.push([(x+=steps[j])/100,(z+=steps[j+1])/100]);
      rings[i]=points;
    }
  }
}
