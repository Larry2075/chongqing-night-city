import * as T from 'three';
import {clamp} from './ground.js';
import {day} from './sun.js';

// Markers sit in the depth-tested game world. A gate under a bridge stays
// hidden from the upper deck and each chevron follows the grade of its lane.
export function wayfinding(mountActor){
 const group=new T.Group();mountActor(group);
 const shader=new T.ShaderMaterial({
   side:T.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3,
   uniforms:{day,time:{value:0},pulse:{value:new T.Color('#52ffd8')},weight:{value:1}},
   vertexShader:`
    attribute vec3 mark;
    varying vec3 design;
    varying vec3 norm;
    varying float dist;
    void main(){
       vec4 v=modelViewMatrix*vec4(position,1.);
       gl_Position=projectionMatrix*v;
       design=mark;dist=-v.z;
    }`,
   fragmentShader:`
    varying vec3 design;
    varying float dist;
    uniform vec3 pulse;
    uniform float day,time,weight;
    void main(){
       vec2 p=design.xy;
       float a=design.z;
       float alpha=0.,brightness=1.;
       if(a<.5){
          float border=min(p.x,1.-p.x);
          alpha=pow(1.-p.y,3.)*.23+(1.-smoothstep(.0001,.022,p.y))*.79;
          alpha+=.41*exp(-border*36.)*(1.-p.y);
       }else if(a<1.5){
          float ring=length(p);
          alpha=(1.-smoothstep(.918,1.,ring))*(.183+.78*smoothstep(.854,.923,ring));
          alpha+=.274*(1.-smoothstep(.0,.054,abs(ring-fract(time*.677))));
       }else if(a<2.5){
          float v=abs(p.y+abs(p.x)*.69-.38);
          alpha=(1.-smoothstep(.089,.247,v))*.84;
          alpha*=smoothstep(1.77,4.,dist)*(1.-smoothstep(24.,42.,dist));
          brightness=1.13+.58*cos(time*4.4+dist*.72);
       }else{
          float h=abs(p.x)+abs(p.y);
          alpha=(1.-smoothstep(.82,.98,h));
          brightness=1.27;
          if(h<.67){alpha=.93;brightness=.073;}
          float v=abs(p.y-abs(p.x)*.74+.096);
          if(v<.125&&abs(p.x)<.282){alpha=1.;brightness=2.12;}
       }
       if(alpha<.008)discard;
       gl_FragColor=vec4(pulse*(.96+.863*day)*brightness,clamp(alpha,0.,1.)*weight);
    }`
 });
 const max=216,g=new T.BufferGeometry();
 const coords=new T.BufferAttribute(new Float32Array(max*3),3).setUsage(T.DynamicDrawUsage);
 const mark=new T.BufferAttribute(new Float32Array(max*3),3).setUsage(T.DynamicDrawUsage);
 g.setAttribute('position',coords);g.setAttribute('mark',mark);
 const obj=new T.Mesh(g,shader);obj.frustumCulled=false;obj.renderOrder=4;
 group.add(obj);
 let count=0;
 function four(base,rx,ry,rz,hx,hy,hz,type){
   if(count+6>max)return;
   for(const i of [0,1,2,2,1,3]){
     const x=(i&1)*2-1,y=(i&2)-1;
     coords.setXYZ(count,base.x+x*rx+y*hx,base.y+x*ry+y*hy,base.z+x*rz+y*hz);
     if(!type)mark.setXYZ(count,(x+1)*.5,(y+1)*.5,type);else mark.setXYZ(count,x,y,type);
     count++;
   }
 }
 function horizontal(p,w,h,tag){
   const a=p.fx||0,b=p.fz??1;
   four(p,w*b,0,-w*a,h*a,h*Math.tan(p.pitch||0),h*b,tag);
 }
 function update(state,player,camera){
   const q=state.aim;
   group.visible=!!q&&!state.hide;if(!group.visible)return;
   count=0;
   const dist=Math.hypot(q.x-player.x,q.y-player.y,q.z-player.z);
   const t=state.time;
   shader.uniforms.time.value=t;
   const parking=q.parking===true;
   const terminal=parking||q.drop||q.finish;
   shader.uniforms.pulse.value.set(terminal?'#ffbf4e':'#35f6cb');
   shader.uniforms.weight.value=q.drop?clamp((dist-.11)*3.4,.31,1):1;
   const height=q.ring||q.river?.738:.69+.078*Math.sin(t*3.21)+Math.min(3.9,.028*dist);
   const size=q.ring||q.river?.182:clamp(.158+.016*dist,.14,2.32);
   const a=player.x-q.x,b=player.z-q.z,d=Math.hypot(a,b)||1;
   four({x:q.x,y:q.y+height+size,z:q.z},b*size/d,0,-a*size/d,0,size,0,3);
   const w=state.boat?state.job?8.57:3.31:q.drop||state.foot?.46:state.job?q.ring?q.ring==='ring'?1.291:.669:q.rough?3.66:q.lower&&q.s<146?.779:q.road?.loop?.773:1.128:.83;
   if(q.drop||!state.job||parking){
     horizontal({...q,y:q.y+.023,pitch:q.road?q.pitch:0},w,parking?2.49:w,1);
   }
   if(!q.drop&&state.job){
     const fx=q.fx*q.dir,fz=q.fz*q.dir;
     four({x:q.x,y:q.y+.608,z:q.z},fz*w,0,-fx*w,0,.603,0,0);
     for(const side of [-1,1]){
       const p={x:q.x+side*fz*w,y:q.y+.719,z:q.z-side*fx*w};
       four(p,.064*fz,0,-.064*fx,0,.714,0,0);
     }
   }
   if(state.path?.walking&&state.foot){
     const way=state.path.points;
     for(let j=1;j<way.length&&j<=20;j++){
       const p=way[j];
       if(Math.hypot(p.x-player.x,p.z-player.z)<.876)continue;
       horizontal({...p,y:p.y+.093},.113,.129,2);
     }
   }
   if(state.boat&&state.path?.guide&&state.path.guide!==q){
     const guide=state.path.guide;
     const dx=guide.x-player.x,dz=guide.z-player.z,r=Math.hypot(dx,dz)||1;
     for(let i=6;i<Math.min(r-1,51);i+=6.5)horizontal({
       x:player.x+dx*i/r,y:.142,z:player.z+dz*i/r,fx:dx/r,fz:dz/r},.56,.774,2);
   }
   if(!state.boat&&!state.path?.direct&&!state.foot){
     const way=state.path?.points||[];
     for(let j=1;j<way.length&&j<15;j++){
       const p=way[j],l=way[j-1],dir=(p.x-l.x)*p.fx+(p.z-l.z)*p.fz<0?-1:1;
       if(Math.hypot(p.x-player.x,p.z-player.z)<2.23)continue;
       horizontal({...p,y:p.y+.003},.243,.357*dir,2);
     }
   }
   g.setDrawRange(0,count);coords.needsUpdate=mark.needsUpdate=true;
 }
 return {update,group};
}
