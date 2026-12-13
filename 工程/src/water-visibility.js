import {Vector3} from 'three';

// Query the ordinary depth-tested river draw itself, after all opaque
// streets and walls. Never block the CPU waiting for the GPU. Reuse a
// negative answer only briefly and only for essentially the same view.
export function waterVisibility(renderer,river,target){
  const gl=renderer.getContext();
  const sample=river.length===1&&gl.createQuery();
  if(!sample)return ()=>true;
  const kind=gl.ANY_SAMPLES_PASSED;
  const position=new Vector3(),direction=new Vector3(),axis=new Vector3();
  const testPosition=new Vector3(),testDirection=new Vector3();
  let pending=false,active=false,hidden=false,next=0,frame=0;
  let sampled=-1,testWidth=0,testHeight=0,testFov=0,width=0,height=0,fov=0,last=-1;
  river[0].onBeforeRender=(r,world,view)=>{
    if(pending||frame<next||r.getRenderTarget()!==target)return;
    testPosition.copy(view.position);
    view.getWorldDirection(testDirection);
    testWidth=target.width;testHeight=target.height;
    testFov=view.projectionMatrix.elements[5];
    sampled=frame;
    gl.beginQuery(kind,sample);active=true;
  };
  river[0].onAfterRender=()=>{
    if(!active)return;
    gl.endQuery(kind);active=false;pending=true;
  };
  return view=>{
    ++frame;
    if(pending&&gl.getQueryParameter(sample,gl.QUERY_RESULT_AVAILABLE)){
      const result=gl.getQueryParameter(sample,gl.QUERY_RESULT);
      hidden=result===false||result===0;
      position.copy(testPosition);direction.copy(testDirection);
      width=testWidth;height=testHeight;fov=testFov;
      last=sampled;
      pending=false;next=hidden?frame:frame+6;
    }
    if(!hidden||frame-last>4||width!==target.width||height!==target.height)return true;
    if(Math.abs(fov-view.projectionMatrix.elements[5])>.046||position.distanceToSquared(view.position)>2.25)return true;
    return direction.dot(view.getWorldDirection(axis))<.9991;
  };
}
