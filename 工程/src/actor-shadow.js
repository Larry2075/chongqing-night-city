import {UNIT} from '../data/site-survey.js';

// Relative to the contact under the hips, in scene units. No extra camera,
// skinning pass or depth atlas. The receiver can be a sloping quay or stairs.
export const joints=new Float32Array(15*4);
export function silhouette(poses,sa,ca,air){
 function vertex(k,b,x,y,z,r){
   const a=poses[b].elements;
   const X=a[0]*x+a[4]*y+a[8]*z+a[12];
   const Y=a[1]*x+a[5]*y+a[9]*z+a[13];
   const Z=a[2]*x+a[6]*y+a[10]*z+a[14];
   joints[k*4]=(ca*X+sa*Z)*UNIT;
   joints[k*4+1]=Y*UNIT+air;
   joints[k*4+2]=(ca*Z-sa*X)*UNIT;
   joints[k*4+3]=r*UNIT;
 }
 vertex(0,0,0,.024,-.026,.189);
 vertex(1,0,0,.403,-.008,.21);
 vertex(2,1,0,.176,.022,.117);
 for(let i=0;i<2;i++){
   const k=3+i*6,j=2+i*5;
   vertex(k,j+3,0,.0,0,.084);
   vertex(k+1,j+4,0,0,0,.08);
   vertex(k+2,j+4,0,-1.337,.023,.052);
   vertex(k+3,j+1,0,0,0,.086);
   vertex(k+4,j+2,0,-.073,-.045,.067);
   vertex(k+5,j+2,0,-.083,.143,.066);
 }
}
export const silhouetteShader=`
uniform vec4 joints[15];
float shoeContact(vec3 p,vec3 a,vec3 b){
   vec3 v=b-a;
   vec3 d=p-a-v*clamp(dot(p.xz-a.xz,v.xz)/max(.0001,dot(v.xz,v.xz)),0.,1.);
   float h=abs(d.y);
   return .75*exp(-dot(d.xz,d.xz)/(0.0011+h*.025)-h*15.);
}
float soleShadow(vec3 q){
   float shoes=shoeContact(q,joints[7].xyz,joints[8].xyz)+shoeContact(q,joints[13].xyz,joints[14].xyz);
   vec3 d=q-joints[0].xyz;
   return min(.844,shoes+.19*exp(-dot(d.xz,d.xz)*32.-abs(q.y)*23.));
}
float spanGap(vec2 p,vec3 a,vec3 b){
   vec2 line=b.xy-a.xy;
   float f=clamp(dot(p-a.xy,line)/max(1.e-7,dot(line,line)),0.,1.);
   return length(p-a.xy-f*line)-mix(a.z,b.z,f);
}
vec3 castJoint(int i,vec2 h){
   vec4 p=joints[i];
   return vec3(p.xz-p.y*h,p.w);
}
float silhouetteShadow(vec3 p,vec2 h){
   vec2 q=p.xz-p.y*h;
   vec3 hip=castJoint(0,h),chest=castJoint(1,h),head=castJoint(2,h);
   float edge=spanGap(q,hip,chest);
   edge=min(edge,spanGap(q,vec3(chest.xy,.029),head));
   for(int i=3;i<15;i+=6){
     vec3 shoulder=castJoint(i,h),elbow=castJoint(i+1,h),knee=castJoint(i+3,h),heel=castJoint(i+4,h);
     edge=min(edge,spanGap(q,chest,shoulder));
     edge=min(edge,spanGap(q,shoulder,elbow));
     edge=min(edge,spanGap(q,elbow,castJoint(i+2,h)));
     edge=min(edge,spanGap(q,vec3(mix(hip.xy,shoulder.xy,.16),.042),knee));
     edge=min(edge,spanGap(q,knee,heel));
     edge=min(edge,spanGap(q,heel,castJoint(i+5,h)));
   }
   float penumbra=.005+.013*min(1.,length(p));
   return 1.-smoothstep(-penumbra,penumbra,edge);
}
// The traveller is already lit with interpolated cloth and skin normals.
// Keep the second, depth-derived pass for ambient shadow and environment.
float piece(vec3 p,vec3 a,vec3 b){
   vec3 axis=b-a;
   vec3 q=p-a-axis*clamp(dot(p-a,axis)/max(dot(axis,axis),.00001),0.,1.);
   return length(q);
}
float tailored(vec3 d){
   vec3 a=joints[0].xyz,l=joints[1].xyz,h=joints[2].xyz;
   vec3 up=l-a;
   vec3 q=d-a-up*clamp(dot(d-a,up)/max(dot(up,up),.00001),0.,1.);
   float gap=min(length(q)-.115,length(d-h)-.057);
   gap=min(gap,length(d-joints[4].xyz)-.091);
   gap=min(gap,length(d-joints[10].xyz)-.091);
   for(int i=3;i<15;i+=6){
      gap=min(gap,piece(d,a,joints[i+3].xyz)-.071);
      gap=min(gap,piece(d,joints[i+3].xyz,joints[i+4].xyz)-.039);
      gap=min(gap,piece(d,joints[i+4].xyz,joints[i+5].xyz)-.037);
   }
   return (1.-smoothstep(.0,.014,gap))*smoothstep(-.003,.042,d.y);
}`;
