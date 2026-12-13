import {BoxGeometry,BufferAttribute} from 'three';

// From any point outside a solid box only one face on each axis can
// contribute. Keep Three's +X, +Y and +Z quads. A half turn maps each to
// its opposite, retaining UVs, diagonal, corner order and back-face culling.
export function threeFaces(){
  const cube=new BoxGeometry();
  const index=new Uint16Array(18);
  for(let i=0;i<3;i++)index.set(cube.index.array.subarray(i*12,i*12+6),i*6);
  cube.clearGroups();
  cube.setIndex(new BufferAttribute(index,1));
  return cube;
}
export const boxFaces=`
  float boxSide(vec3 center,vec3 outward){
    vec3 eye=isOrthographic?vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]):cameraPosition-center;
    return dot(outward,eye)<0.?-1.:1.;
  }
  vec3 boxCorner(float s){
    return position*(normal.y>.5?vec3(1.,s,s):vec3(s,1.,s));
  }
`;
export const skewFaces=boxFaces+`
  float frameSide(vec3 center,mat3 basis){
    // Raw columns need not be perpendicular after slope corrections.
    vec3 a=normal.x>.5?basis[1]:normal.y>.5?basis[2]:basis[0];
    vec3 b=normal.x>.5?basis[2]:normal.y>.5?basis[0]:basis[1];
    return boxSide(center,cross(a,b));
  }
`;
