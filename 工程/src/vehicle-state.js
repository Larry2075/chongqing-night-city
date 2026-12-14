import {Vector4} from 'three';

// Shared with the wet-road pass and traffic. Negative Y disables an actor.
export const bikeMode={value:0}; // 0 automobile, 1 parked bike, 2 riding
export const interior={value:0};
export const driveFade={value:0};
export const foot=new Vector4(0,-10,0,0);
export const carPosition=new Vector4(0,-10,0,0); // xyz, grade
export const carGround=new Vector4(); // lateral slope, airtime height, suspension offset, loose surface
export const carMotion=new Vector4(0,0,0,0); // heading xz, brake, speed
export let driver=null;
export function setDriver(state){driver=state;}
export const skiff=new Vector4(3000,3000,0,1);
export const propeller=new Vector4();
