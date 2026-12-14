// The paper map is a second projection of the rendered ground, including
// the mountain belt. Keep just one byte per 16-unit square. This is filled
// while the terrain streams past, before the CPU triangles are released.
const W=428,H=280,step=16,X=-3200,Z=-1760;
const relief=new Uint8Array(W*H);
export function mapTerrain(v,t,o,k){
 const x=(o[0]-X)/step-.5,z=(o[2]-Z)/step-.5,s=k/step;
 for(let j=0;j<t.length;j+=3){
   const a=3*t[j],b=3*t[j+1],c=3*t[j+2];
   const p=x+v[a]*s,q=z+v[a+2]*s,u=x+v[b]*s,w=z+v[b+2]*s;
   const h=x+v[c]*s,r=z+v[c+2]*s;
   const l=Math.max(0,Math.ceil(Math.min(p,u,h))),m=Math.min(W-1,Math.floor(Math.max(p,u,h)));
   if(m<l)continue;
   const n=Math.max(0,Math.ceil(Math.min(q,w,r))),last=Math.min(H-1,Math.floor(Math.max(q,w,r)));
   const A=u-p,B=w-q,C=h-p,D=r-q,det=A*D-B*C;
   if(n>last||Math.abs(det)<1e-12)continue;
   for(let i=n;i<=last;i++)for(let j=l;j<=m;j++){
     const v1=((j-p)*D-(i-q)*C)/det,v2=((i-q)*A-(j-p)*B)/det;
     if(Math.min(v1,v2,1-v1-v2)<-1e-6)continue;
     const y=o[1]+(v[a+1]+v1*(v[b+1]-v[a+1])+v2*(v[c+1]-v[a+1]))*k;
     relief[i*W+j]=y<=0?0:Math.min(255,Math.round(y<=80?2*y+1:161+(y-80)*.51));
   }
 }
}
let ink;
function shade(){
 ink=document.createElement('canvas');
 const w=ink.width=W*2,h=ink.height=H*2;
 const c=ink.getContext('2d'),img=c.createImageData(w,h),p=img.data;
 const read=i=>relief[i]>161?161+(relief[i]-161)*3.92:relief[i];
 for(let j=2;j<h-4;j++){
   const v=j*.5,y=v|0,b=v-y;
   for(let i=2;i<w-4;i++){
     const u=i*.5,x=u|0,a=u-x,t=y*W+x;
     const nw=read(t),ne=read(t+1),sw=read(t+W),se=read(t+W+1);
     const dx=(ne-nw)*(1-b)+(se-sw)*b,dz=(sw-nw)*(1-a)+(se-ne)*a;
     const e=nw+a*(ne-nw)+dz*b;
     const slope=Math.sqrt(dx*dx+dz*dz);
     const lit=(dx-dz)*1.514/(1+slope*.041);
     const contour=Math.min(1,Math.abs(e/21-Math.round(e/21))*56/(slope+1));
     const d=Math.min(1,(Math.min(i,j,w-i,h-j)-3)/87);
     const a1=d*(.76+.24*d);
     const q=4*(i+j*w);
     const high=Math.min(1,e*.0044),dry=Math.min(1,e*.23);
     const edge=Math.max(0,-650-X-u*step,X+u*step-1100,-520-Z-v*step,Z+v*step-1450);
     const fade=Math.min(1,edge/492);
     const light=lit+high*7-(1-contour)*11+4*(1-fade);
     p[q]=25-6*fade+dry*(6+light);p[q+1]=71-19*fade+dry*(-25+14*fade+light+5*high);
     p[q+2]=90-23*fade+dry*(-37+15*fade+light-3*high);p[q+3]=a1*255;
   }
 }
 c.putImageData(img,0,0);
}
export function mapBackdrop(c){
 if(!ink)shade();
 c.drawImage(ink,X,Z,W*step,H*step);
}
export function dropBackdrop(){
 if(ink)ink.width=ink.height=0;
 ink=null;
}
