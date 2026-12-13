import {Vector3,Frustum,Matrix4} from 'three';

// A sphere is cheap for Three's coarse pass, but a thin riverfront strip
// or a row of trees can fit a very small fraction of that sphere. Test
// its box once more before requesting the instanced draw. Cube-map faces
// inherit the probe's translation, so camera.position alone is not the eye.
const lens=new Matrix4(),planes=new Frustum(),eye=new Vector3();
let stamp=-1;
export function distanceToTile(renderer,camera,box){
 const frame=renderer.info.render.frame;
 if(frame!==stamp){
   stamp=frame;
   lens.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
   planes.setFromProjectionMatrix(lens);
   eye.setFromMatrixPosition(camera.matrixWorld);
 }
 if(!planes.intersectsBox(box))return Infinity;
 return box.distanceToPoint(eye);
}
