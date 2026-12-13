// Three 0.170.0 allocates three growable arrays of flags plus a property
// bag per attribute per VAO. A city uses well over a thousand VAOs. Keep
// the same upload, attribute layout, dirty checks and disposal path while
// using words for common flags and one very short list of references.
// Restrict the source adaptation to the pinned version and tested region.
export function compactBindingCache(source){
 const start=source.indexOf('function WebGLBindingStates( gl, attributes )');
 const create=source.indexOf('function createBindingState( vao )',start);
 const end=source.indexOf('function vertexAttribPointer(',create);
 const part=source.slice(create,end);
 if(start<0||create<start||end<create||
   !part.includes('attributeDivisors[ attribute ] !== meshPerAttribute')||
   !part.includes('cachedAttribute.data !== geometryAttribute.data')||
   !part.includes('currentState.index = index')||
   !part.includes('gl.disableVertexAttribArray( i )'))throw Error('Check Three binding state implementation');
 return source.slice(0,create)+`
   // This belongs to the binding operation, not to the individual VAO.
   const required = new Uint8Array(maxVertexAttributes);
   function createBindingState(vao) {
     return { object:vao, enabled:0, divided:0, extra:null, attributes:null, index:null };
   }
   // Each state has a fixed linked program. Its active attribute order
   // cannot change. Keep the interleaved data identity alongside the
   // attribute itself, including defaults and per-instance overrides.
   function references(object,geometry,program,cache,save){
     const layout=program.getAttributes();
     let k=0;
     for(const name in layout){
        if(layout[name].location<0)continue;
        let a=geometry.attributes[name];
        if(a===undefined){
           if(name==='instanceMatrix'&&object.instanceMatrix)a=object.instanceMatrix;
           if(name==='instanceColor'&&object.instanceColor)a=object.instanceColor;
        }
        const b=a&&a.data;
        if(save){cache[k]=a;cache[k+1]=b;}
        else if(a!==cache[k]||b!==cache[k+1])return false;
        k+=2;
     }
     return k===cache.length;
   }
   function needsUpdate(object,geometry,program,index){
      const s=currentState;
      return s.index!==index||!s.attributes||!references(object,geometry,program,s.attributes,false);
   }
   function saveCache(object,geometry,program,index){
      const s=currentState;
      if(s.attributes)s.attributes.length=0;else s.attributes=[];
      references(object,geometry,program,s.attributes,true);
      s.index=index;
   }
   function initAttributes(){required.fill(0);}
   function enableAttribute(i){enableAttributeAndDivisor(i,0);}
   function enableAttributeAndDivisor(i,rate){
      const s=currentState;
      required[i]=1;
      // WebGL 2 mandates at least 16 slots. Use an unbounded fallback
      // for additional locations or instance rates greater than one.
      if(i>=30){
        const a=s.extra||(s.extra={});
        if(a[i]===undefined)gl.enableVertexAttribArray(i);
        if(a[i]!==rate)gl.vertexAttribDivisor(i,rate);
        a[i]=rate;return;
      }
      const bit=1<<i;
      if(!(s.enabled&bit)){gl.enableVertexAttribArray(i);s.enabled|=bit;}
      const prev=s.extra&&s.extra[i]!==undefined?s.extra[i]:+(!!(s.divided&bit));
      if(rate!==prev){
         gl.vertexAttribDivisor(i,rate);
         if(rate>1)(s.extra||(s.extra={}))[i]=rate;
         else if(s.extra)delete s.extra[i];
         if(rate===1)s.divided|=bit;else s.divided&=~bit;
      }
   }
   function disableUnusedAttributes(){
      const s=currentState;
      for(let i=0;i<maxVertexAttributes;i++){
         if(required[i])continue;
         if(i>=30){
            if(s.extra&&s.extra[i]!==undefined){gl.disableVertexAttribArray(i);delete s.extra[i];}
         }else if(s.enabled&(1<<i)){
            gl.disableVertexAttribArray(i);s.enabled&=~(1<<i);
         }
      }
   }
 `+source.slice(end);
}
