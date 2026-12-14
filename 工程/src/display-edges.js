import * as T from 'three';

// Find edges after lighting, mist, sky, reflections and tone mapping.
// The two sides of a thin cable can have nearly identical raw albedo
// even when their final display colours differ by several stops.
const resolve=`
uniform sampler2D image;
uniform vec2 firstPixel;
uniform vec2 frameSize;
// Every probe is at a pixel centre. Fetch exact texels so shrinking
// the tile cannot perturb a contrast threshold by a rounded half texel.
vec3 tone(ivec2 p){
 int left=max(0,-int(firstPixel.x));
 int right=min(textureSize(image,0).x-1,int(frameSize.x-firstPixel.x)-1);
 return texelFetch(image,ivec2(clamp(p.x,left,right),p.y),0).rgb;
}

float level(vec3 x){return dot(x,vec3(.29,.59,.12));}
float lumaAt(ivec2 v){return level(tone(v));}
float extent(ivec2 mid,ivec2 crossUV,ivec2 stepUV,float midLevel,float limit,out float delta){
 float dist=1.;
 for(int k=0;k<5;k++){
   ivec2 here=mid+int(dist)*stepUV;
   delta=.5*(lumaAt(here)+lumaAt(here+crossUV))-midLevel;
   if(abs(delta)>=limit)return dist;
   dist+=k<2?1.:2.;
 }
 return 10.;
}
vec3 antialias(ivec2 uv,vec3 rgb){
 ivec2 dx=ivec2(1,0),dy=ivec2(0,1);
 vec3 l=tone(uv-dx),r=tone(uv+dx);
 vec3 b=tone(uv-dy),t=tone(uv+dy);
 vec3 m=rgb;
 float L=level(l),R=level(r),B=level(b),T=level(t),M=level(m);
 float hi=max(max(L,R),max(T,B)),lo=min(min(L,R),min(T,B));
 float span=max(M,hi)-min(M,lo);
 if(span<max(.029,.084*hi))return rgb;
 float nw=lumaAt(uv-dx+dy),ne=lumaAt(uv+dx+dy);
 float sw=lumaAt(uv-dx-dy),se=lumaAt(uv+dx-dy);
 float vertical=abs(nw+ne-2.*T)+abs(sw+se-2.*B)+2.*abs(L+R-2.*M);
 float horizontal=abs(nw+sw-2.*L)+abs(ne+se-2.*R)+2.*abs(T+B-2.*M);
 bool isV=vertical>horizontal;
 ivec2 across=isV?dx:dy,along=isV?dy:dx;
 float a=isV?L:B,c=isV?R:T;
 bool positive=abs(c-M)>abs(a-M);
 vec3 toward=positive?(isV?r:t):(isV?l:b);
 float other=positive?c:a,average=(M+other)*.5;
 float limit=max(.008,.27*abs(other-M));
 ivec2 p=across*(positive?1:-1);
 float v1,v2;
 float left=extent(uv,p,along,average,limit,v1),right=extent(uv,p,-along,average,limit,v2);
 float w=.5-min(left,right)/(left+right);
 if((left<right?v1:v2)*(M-average)>0.)w=0.;
 float neighborhood=(2.*(L+R+T+B)+nw+ne+sw+se)/12.;
 float subpixel=smoothstep(.047,.74,abs(neighborhood-M)/span);
 // Preserve the centres of pin lights and narrow lamp posts.
 float line=smoothstep(.29,.55,min(abs(a-M),abs(c-M))/span);
 float blend=max(w,subpixel*subpixel*mix(.61,.389,line));
 vec3 q=mix(m,toward,blend);
 q=mix(q,.25*(l+r+b+t),.106*subpixel+.021);
 return q;
}

void main(){
 ivec2 uv=ivec2(gl_FragCoord.xy-firstPixel);
 gl_FragColor=vec4(antialias(uv,tone(uv)),1.);
}`;

// A single reusable tile holds display colour. Eight extra pixels on
// each side cover every search tap. Even origins preserve the GPU's
// original 2x2 derivative groups, including those at an internal seam.
export function resolveDisplay(R,screen,flat,quad,final,vertexShader){
 const tile=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
 const frameSize=new T.Vector2(),origin=final.uniforms.firstPixel;
 const edge=new T.ShaderMaterial({
   uniforms:{image:{value:tile.texture},firstPixel:origin,frameSize:{value:frameSize}},
   vertexShader,fragmentShader:resolve,depthTest:false,depthWrite:false
 });
 return (w,h)=>{
   const cols=Math.max(1,Math.min(12,Math.round(Math.sqrt(12*w/h))));
   const rows=Math.max(1,Math.ceil(12/cols));
   const sx=2*Math.ceil(w/(2*cols)),sy=2*Math.ceil(h/(2*rows));
   if(tile.width!==sx+16||tile.height!==sy+16){
     tile.setSize(sx+16,sy+16);
   }
   frameSize.set(w,h);
   const clear=R.autoClear;
   R.autoClear=false;
   try{
     for(let y=0;y<h;y+=sy)for(let x=0;x<w;x+=sx){
       origin.value.set(x-8,y-8);
       quad.material=final;R.setRenderTarget(tile);R.render(screen,flat);
       quad.material=edge;R.setRenderTarget(null);
       R.setViewport(x,y,Math.min(sx,w-x),Math.min(sy,h-y));
       R.render(screen,flat);
     }
   }finally{
     R.setViewport(0,0,w,h);R.autoClear=clear;
   }
 };
}
