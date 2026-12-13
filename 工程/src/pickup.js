import {UNIT} from '../data/site-survey.js';
import {clamp} from './ground.js';

// Animation uses the taxi's local frame, in metres. The stance is aft
// of the door sweep. Mirror the whole action if the kerb is on the left.
const ease=(x,a,b)=>{
 const u=clamp((x-a)/(b-a),0,1);
 return u*u*(3-2*u);
};
const mix=(a,b,u)=>a+(b-a)*u;
export function approach(m,stop,exit){
 const q=stop.wait,dx=q.x-m.x,dz=q.z-m.z;
 const start=(dx*m.fz-dz*m.fx)/UNIT,side=Math.sign(start)||stop.dir;
 const lateral=Math.max(Math.abs(start),1.43),along=(dx*m.fx+dz*m.fz)/UNIT;
 const d=Math.hypot(lateral-1.58,along+1.19);
 const walk=clamp(d/2.32,.38,2.74),duration=walk+1.44;
 return {exit,side,lateral,along,walk,duration,q};
}

export function motion(m,{swap,wait}){
 const {exit,side,lateral,along,walk,duration,q}=swap;
 const t=exit?duration-wait:wait;
 const step=clamp((t-walk)/1.44,0,1);
 const enter=ease(step,.25,.8);
 const walkU=t/walk,progress=clamp(walkU,0,1);
 const swing=ease(step,.002,.328)*(1-ease(step,.716,1));
 // Slow the last half step, pivot, and duck under the upper door seal.
 const f=progress*(1+.41*(1-progress));
 const h=mix(lateral,1.58,f)+.42*Math.sin(f*Math.PI);
 const across=side*mix(h,.428,enter);
 const alongCar=mix(mix(along,-1.19,f),-.653,ease(step,.19,.59));
 const x=m.x+UNIT*(across*m.fz+alongCar*m.fx);
 const z=m.z+UNIT*(alongCar*m.fz-across*m.fx);
 const base=m.y+Math.tan(m.pitch)*alongCar*UNIT;
 const y=mix(q.y,base,ease(progress,.18,.93));
 const turn=side*(-1.005-.511*ease(step,.08,.41)+1.516*ease(step,.42,.757));
 return {x,y,z,side,enter,step,yaw:m.heading+turn,hinge:side*1.135*swing,
   hiding:step>.744,walking:walkU<1,exit};
}
