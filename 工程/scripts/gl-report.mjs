// Counts explicit GL allocations, excluding the browser surface, resource padding and shader programs.
export function glReport(){
 const gl=WebGL2RenderingContext.prototype,buf=new WeakMap(),tex=new WeakMap(),rbo=new WeakMap(),b={},t={};
 let active=0,render,peak=0,total=0,times=0;
 const buckets={},formats={};
 for(const k of Object.getOwnPropertyNames(gl))if(/^[A-Z]/.test(k)&&typeof gl[k]==='number')formats[gl[k]]=k;
 const key=target=>active+'-'+(target>=34069&&target<=34074?34067:target);
 function add(list,obj,n,group,dim=''){
  if(!obj)return;
  const old=list.get(obj);
  if(old){total-=old.n;buckets[old.group].n-=old.n;buckets[old.group].cnt--;if(old.dim)buckets[old.group].dims[old.dim]--;}
  if(!n){list.delete(obj);return;}
  list.set(obj,{n,group,dim});const v=buckets[group]??={n:0,cnt:0,dims:{}};
  if(dim)v.dims[dim]=(v.dims[dim]||0)+1;
  v.n+=n;v.cnt++;total+=n;times++;peak=Math.max(total,peak);
 }
 function hook(k,f){const orig=gl[k];if(!orig)return;gl[k]=function(...args){f(...args);return orig.apply(this,args)}}
 function bytes(id){
   const fmt=formats[id];
   if([gl.RED,gl.R8,gl.R8UI,gl.ALPHA,gl.LUMINANCE,gl.R8I].includes(id))return 1;
   if([gl.RG,gl.RG8,gl.R16F,gl.R16UI,gl.DEPTH_COMPONENT16,gl.RGBA4,gl.RGB565,gl.RGB5_A1].includes(id))return 2;
   if([gl.RGB,gl.RGB8,gl.SRGB8].includes(id))return 3;
   if([gl.RGBA16F,gl.RGBA16UI,gl.RGBA16I,gl.RG32F,gl.DEPTH32F_STENCIL8].includes(id))return 8;
   if([gl.RGBA32F,gl.RGBA32UI].includes(id))return 16;
   return 4;
 }
 hook('bindBuffer',(target,obj)=>b[target]=obj);
 hook('bufferData',(target,data,usage,start,length)=>{
   const n=typeof data==='number'?data:length?data.BYTES_PER_ELEMENT*length:data?.byteLength||0;
   add(buf,b[target],n,'buf'+(usage===gl.STATIC_DRAW?'Static':'Dynamic')+(target===gl.ELEMENT_ARRAY_BUFFER?'Index':'Attr'));
 });
 hook('deleteBuffer',obj=>add(buf,obj,0));
 hook('activeTexture',unit=>{active=unit});
 hook('bindTexture',(target,obj)=>{t[key(target)]=obj});
 const reserve=(target,levels,format,w,h,d=1)=>{
   const cube=target===gl.TEXTURE_CUBE_MAP||target>=34069&&target<=34074;
   let n=0;
   levels=Math.floor(levels);
   for(let i=0;i<levels;i++)n+=format===36283?Math.ceil(Math.max(1,w>>i)/4)*Math.ceil(Math.max(1,h>>i)/4)*8:format===36493||format===36492||format===36285?Math.ceil(Math.max(1,w>>i)/4)*Math.ceil(Math.max(1,h>>i)/4)*16:Math.max(1,w>>i)*Math.max(1,h>>i)*d*(cube?6:1)*bytes(format);
   const group='tex'+(formats[format]||format);add(tex,t[key(target)],n,group,w+'x'+h+(cube?'x6':'')+(levels>1?'m'+levels:''));
 }
 hook('texStorage2D',reserve);
 hook('texStorage3D',reserve);
 hook('texImage2D',(...args)=>{let [target,level,fmt,w,h]=args;if(level)return;if(args.length===6){w=args[5]?.width||0;h=args[5]?.height||0;}reserve(target,1,fmt,w,h)});
 hook('deleteTexture',obj=>add(tex,obj,0));
 hook('bindRenderbuffer',(a,obj)=>render=obj);
 hook('renderbufferStorage',(a,fmt,w,h)=>add(rbo,render,w*h*bytes(fmt),'rb'+formats[fmt],w+'x'+h));
 hook('renderbufferStorageMultisample',(a,f,fmt,w,h)=>add(rbo,render,f*w*h*bytes(fmt),'rbMulti'+formats[fmt]));
 hook('deleteRenderbuffer',obj=>add(rbo,obj,0));
 window.reportGL=()=>({buckets,total,peak,times});
}
