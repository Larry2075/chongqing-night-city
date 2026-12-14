// The outside face on the lower square opens into four fanned flights.
// Dimensions between the mapped landings are a game interpretation.
// Each section uses the same lateral rulings in the mesh and in the
// foot-contact solver, even where successive landings are not parallel.
export const crown=[[342.37,185.6],[337,201],[323,210.3],[308,208.4],[294,205.46]];
export const toe=[[355.27,189.52],[348.39,211.94],[328.03,225.74],[305.74,224.48],[292.825,221.34]];
export const stages=[.061,.377,.714];
export const run=.18,steps=15,rise=.06;
export const datum=3.5;
// Reserve straight aisles past planters, lights, rock groups and the bollards.
export const lowPaths=[0,.741,.177,.419];
export function beachStep(i,v){
 const [x,z]=point(i,lowPaths[i],v);
 const descent=Math.max(0,Math.min(7,1+Math.floor((v-1)/.011)));
 return {x,y:stairHeight(v)-descent*rise,z};
}
export function lip(n,v){
  const [x,z]=crown[n];
  return [x+(toe[n][0]-x)*v,z+(toe[n][1]-z)*v];
}
export function point(n,u,v){
  const [x,z]=lip(n,v),[a,b]=lip(n+1,v);
  return [x+u*(a-x),z+u*(b-z)];
}
export function projection(n,x,z){
  const [a,b]=crown[n],[c,d]=crown[n+1];
  const s=toe[n][0]-a,t=toe[n][1]-b;
  const e=c-a,f=d-b,g=toe[n+1][0]-c-s,h=toe[n+1][1]-d-t;
  const i=x-a,j=z-b;
  // Cross(point - left(v), right(v) - left(v)) = 0.
  const A=g*t-h*s,B=i*h-j*g+t*e-s*f,C=i*f-j*e;
  const disc=B*B-4*A*C;
  return disc>0?2*C/(Math.sqrt(disc)-B):0;
}
export function stairHeight(v){
  let step=0;
  for(const start of stages){
    if(v<start)break;
    step+=Math.min(steps,1+Math.floor((v-start)*steps/run));
  }
  return datum-step*rise;
}
export const stagePlan=crown.slice(1).map((p,n)=>[crown[n],p,toe[n+1],toe[n]]);

// Remove only the soil within and just around the stair foundations.
// Outside the toe this becomes a narrow, low flood shelf.
export function embankmentCut(x,z,y){
 if(x<288||x>361||z<180||z>240)return y;
 let h=y;
 for(let n=0;n<4;n++){
   const v=projection(n,x,z);
   if(v<-.05||v>1.95)continue;
   const [a,b]=lip(n,v),[c,d]=lip(n+1,v);
   const w=Math.hypot(c-a,d-b),dist=((x-a)*(c-a)+(z-b)*(d-b))/w;
   const margin=Math.max(-dist,dist-w);
   if(margin>=4.1)continue;
   const cut=Math.max(.33,datum-.102-3.57*Math.max(0,v));
   const k=Math.min(1,Math.max(0,(4.1-margin)/3.36),Math.max(0,(1.95-v)/.85));
   h=Math.min(h,y+(cut-y)*k*k*(3-2*k));
 }
 // Low flood rocks and shallow channels run around the downstream
 // end of the spit. Keep a flat receiving shelf below the toe steps.
 if(x>299&&x<350&&z>218){
   const band=Math.max(0,Math.min(1,(z-228.7)*.46+(x-319)*.096,(x-299)*.29,(350-x)*.224));
   const d=.43*Math.sin(x*.648+z*.312)+.171*Math.sin(2.17*z+.94*x)
     +.105*Math.sin(1.837*x-.17*z)+.129*Math.sin(z*.38-x*.236);
   const gravel=.127+.177*d+.151*d*d;
   h+=band*(.39-h*.37)*gravel;
 }
 return h;
}
export function seedApron(add){
 for(let i=0;i<4;i++)for(let k=0;k<10;k++)
  for(const v of [0,.06,.155,.25,.39,.54,.69,.81,.91,1,1.12,1.38,1.66])add(...point(i,k/10,v));
 for(let row=0;row<16;row++)for(let k=0;k<32;k++){
   const x=300+1.5*k+.4*Math.sin(row*16.3+k*.24),z=221+row*1.45+.368*Math.cos(k*4.18);
   if(Math.hypot(x-325,.881*(z-225))<22.8)add(x,z);
 }
 for(const v of [0,.18,.42,.59,.77,.89,1,1.16])add(...lip(4,v));
}
