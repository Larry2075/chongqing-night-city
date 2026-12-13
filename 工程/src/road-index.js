import {BufferAttribute} from 'three';

// WebGL 2 restarts a 16-bit triangle strip at 0xffff. A gap is a real
// break between pieces, never a hidden triangle dragged across a crossing.
// Save the number of restarts so Three's statistics count drawn faces.
export function stripIndex(g,indices,restarts){
  if(indices){
    if(g.attributes.position.count>65535)throw Error('Oversized street strip');
    g.setIndex(new BufferAttribute(indices,1));
  }
  g.streetStrip=true;
  g.restarts=restarts;
}

// Each row is a cross section of the road. For a two-edge ribbon we can
// use the vertex buffer directly. Kerbs and tunnels share the intermediate
// vertices of their strips. Breaks are the first row after a missing verge.
export function crossSections(g,columns,breaks=[]){
  const rows=g.attributes.position.count/columns;
  if(!Number.isInteger(rows)||columns<2)throw Error('Bad cross sections');
  if(columns===2&&!breaks.length){stripIndex(g,null,0);return;}
  const restarts=(columns-1)*(1+breaks.length)-1;
  const indices=new Uint16Array((columns-1)*rows*2+restarts);
  let k=0;
  for(let j=0;j<columns-1;j++){
    if(j)indices[k++]=65535;
    let cut=0;
    for(let i=0;i<rows;i++){
      if(i===breaks[cut]){indices[k++]=65535;cut++;}
      indices[k++]=columns*i+j;indices[k++]=columns*i+j+1;
    }
  }
  if(k!==indices.length)throw Error('Road break out of range');
  stripIndex(g,indices,restarts);
}
