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
export function crossSections(g,columns,breaks=[],close=false){
  const rows=g.attributes.position.count/columns;
  if(!Number.isInteger(rows)||columns<2)throw Error('Bad cross sections');
  if(columns===2&&!breaks.length){stripIndex(g,null,0);return;}
  if(close&&columns!==4)throw Error('Expected four corners for a footway');
  const sides=close?4:columns-1;
  const caps=close?2*(1+breaks.length):0;
  const restarts=sides*(1+breaks.length)-1+caps;
  const indices=new Uint16Array(sides*rows*2+restarts+caps*4);
  let k=0;
  for(let j=0;j<sides;j++){
    if(j)indices[k++]=65535;
    let cut=0;
    for(let i=0;i<rows;i++){
      if(i===breaks[cut]){indices[k++]=65535;cut++;}
      indices[k++]=columns*i+j;indices[k++]=columns*i+(j+1)%columns;
    }
  }
  if(close){
    // Return to the inner toe under the footpath. Cap each end of
    // every continuous run, including the edges at stair openings.
    const end=row=>{
      indices[k++]=65535;
      for(const j of [0,1,3,2])indices[k++]=4*row+j;
    };
    end(0);
    for(const i of breaks){end(i-1);end(i);}
    end(rows-1);
  }
  if(k!==indices.length)throw Error('Road break out of range');
  stripIndex(g,indices,restarts);
}
