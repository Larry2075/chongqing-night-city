// Rigid plan transform. Elevations are always world heights.
export function frame(x,z,yaw){
 const c=Math.cos(yaw),s=Math.sin(yaw);
 function xy(u,v){return [x+c*u+s*v,z-s*u+c*v];}
 function point(u,v,y){return [x+c*u+s*v,y,z-s*u+c*v];}
 function local([a,b]){return [(a-x)*c-(b-z)*s,(a-x)*s+(b-z)*c];}
 function rect(u,v,w,d){return [xy(u-w/2,v-d/2),xy(u+w/2,v-d/2),xy(u+w/2,v+d/2),xy(u-w/2,v+d/2)];}
 function site(u,v,y){return {x:x+c*u+s*v,y,z:z-s*u+c*v};}
 return {xy,point,local,rect,site,yaw};
}
