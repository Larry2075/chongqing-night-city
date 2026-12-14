import * as T from 'three';
import {mode} from './sun.js';
import {carPosition,driver} from './vehicle-state.js';

export const reflection={value:null};
export const reflectCity={value:0};
// A single low-resolution probe for the driver's glass, chrome and clearcoat.
// Alpha distinguishes actual skyline geometry from the analytical sky.
export function carReflection(R,scene,mobile,exclude){
 const buffer=new T.WebGLCubeRenderTarget(mobile?64:112,{generateMipmaps:false,
   minFilter:T.LinearFilter,magFilter:T.LinearFilter});
 buffer.sequentialFaces=true;
 // Negative FOV and the per-face basis match WebGL cube sample orientation.
 const probe=new T.CubeCamera(.097,416,buffer);
 probe.coordinateSystem=R.coordinateSystem;probe.updateCoordinateSystem();
 reflection.value=buffer.texture;
 const last=new T.Vector3(0,-1000,0);
 let index=-1,side=0,remaining=6,frame=0;
 const masked=[],order=[2,0,5,4,1,3];
 const skip=new URLSearchParams(location.search).has('noenv');
 return function capture(view){
    if(skip||carPosition.y<0||view.position.distanceToSquared(carPosition)>92){reflectCity.value=0;return}
    const d=last.distanceToSquared(carPosition);
    const reset=d>289||index!==mode.value;
    if(d>.003||reset)remaining=6;
    if(!remaining||mobile&&frame++%2===1&&!reset)return;
    index=mode.value;
    probe.position.copy(carPosition);last.copy(probe.position);probe.position.y+=.39;
    probe.updateMatrixWorld();
    // The glass can see the inside of a tunnel, even though the river
    // probe and an above-ground paint reflection can safely omit it.
    for(const obj of exclude)if(obj.visible&&!(driver?.tunnel&&obj.userData.boreWall)){masked.push(obj);obj.visible=false;}
    R.setClearColor(0x000000,0);
    let count=reset?6:1;
    while(count-->0){
      const face=order[side];side=(side+1)%6;
      R.setRenderTarget(buffer,face,0);
      R.render(scene,probe.children[face]);remaining--;
    }
    for(const obj of masked)obj.visible=true;
    masked.length=0;reflectCity.value=1;
 };
}
