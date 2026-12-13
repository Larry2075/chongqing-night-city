import * as T from 'three';

// World-space repeats are recorded after the surveyed-height transforms.
// Only the completed set needs a scene node, bounds or a world matrix.
export function elements(put,geometry,material){
  const data=[];
  function add(x,y,z,w,h,d,yaw=0){
    data.push(x,y,z,w,h,d,yaw);
  }
  function finish(){
    if(!data.length)return;
    const mesh=new T.InstancedMesh(geometry,material,data.length/7);
    const matrix=new T.Matrix4(),scale=new T.Vector3();
    for(let p=0;p<data.length;p+=7){
      matrix.makeRotationY(data[p+6]).scale(scale.set(data[p+3],data[p+4],data[p+5]))
        .setPosition(data[p],data[p+1],data[p+2]);
      mesh.setMatrixAt(p/7,matrix);
    }
    mesh.userData.worldLamp=true;
    data.length=0;
    return put(mesh,0,0,0);
  }
  return {add,finish};
}
