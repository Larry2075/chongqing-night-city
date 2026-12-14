import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {IntType} from 'three';
import {compactBindingCache} from './binding-cache.mjs';

// Replay the original library and the generated cache against the same
// deterministic vertex-array operations. Compare configured VAOs after
// every draw, including changes to interleaved and instanced attributes.
const source=await readFile(new URL('../node_modules/three/src/renderers/webgl/WebGLBindingStates.js',import.meta.url),'utf8');
function build(code){
 const fn=code.slice(code.indexOf('function WebGLBindingStates('),code.lastIndexOf('export {'));
 return Function('IntType',fn+'\nreturn WebGLBindingStates;')(IntType);
}
function replay(make,max){
 const slots=new Map(),sequence=[];
 let active=0,next=1,buffer=0,pointers=0;
 const record=()=>slots.get(active);
 const gl={
    INT:5124,UNSIGNED_INT:5125,ARRAY_BUFFER:34962,ELEMENT_ARRAY_BUFFER:34963,
    getParameter:()=>max,
    createVertexArray(){
       const k=next++;
       slots.set(k,{index:0,enabled:new Uint8Array(max),rates:new Uint32Array(max),map:[]});
       return k;
    },
    deleteVertexArray(n){assert(slots.delete(n));},
    bindVertexArray(n){active=n;},
    enableVertexAttribArray(k){record().enabled[k]=1;},
    disableVertexAttribArray(k){record().enabled[k]=0;},
    vertexAttribDivisor(k,n){record().rates[k]=n;},
    bindBuffer(t,a){if(t===gl.ARRAY_BUFFER)buffer=a;else record().index=a;},
    vertexAttribPointer(k,...args){pointers++;record().map[k]=[buffer,...args];},
    vertexAttribIPointer(k,...args){this.vertexAttribPointer(k,1,...args);}
 };
 const table=make(gl,{
   update(){},
   get(a){return {buffer:a.data?.id??a.id,type:a.integer?gl.INT:5126,bytesPerElement:4};}
 });
 const geometry={id:19,attributes:{}},object={},material={};
 const prop=(location,locationSize=1)=>({location,locationSize});
 const fields={position:prop(0),tint:prop(2),instanceMatrix:prop(5,4),instanceColor:prop(max-1),inactive:prop(-1)};
 const program={id:1,getAttributes:()=>fields};
 const other={id:1847,getAttributes:()=>({position:prop(1),instanceColor:prop(0)})};
 const attr=(id,itemSize=3,rate=0)=>({id,itemSize,count:25,isInstancedBufferAttribute:!!rate,meshPerAttribute:rate});
 let index=attr(100,1);
 function check(p=program){
    table.setup(object,material,p,geometry,index);
    const state=record();
    sequence.push([active,state.index,pointers,...Array.from(state.enabled,(on,j)=>on?[state.rates[j],state.map[j]]:null)]);
 }
 const a=geometry.attributes;
 a.position=attr(1);
 check();check();check(other);
 a.tint=attr(4,4,2);check();
 object.instanceMatrix=attr(8,16,1);
 object.instanceColor=attr(7,3,9);
 check();check();check(other);
 a.tint=attr(29,4,1);a.tint.integer=true;check();
 object.instanceColor=attr(6,3,1);check();
 a.position={isInterleavedBufferAttribute:true,itemSize:3,offset:2,data:{id:56,stride:7}};
 check();check();
 a.position.data={id:57,stride:9,isInstancedInterleavedBuffer:true,count:4,meshPerAttribute:4};check();
 a.position.data={id:58,stride:5};check();check(other);
 material.wireframe=true;check();
 material.wireframe=false;
 delete a.tint;delete object.instanceColor;delete object.instanceMatrix;check();
 a.tint=attr(91,4);object.instanceColor=attr(39);check();
 index=attr(103,1);check();check();table.reset();check();
 table.releaseStatesOfProgram(other);check(other);
 table.releaseStatesOfGeometry(geometry);check();
 table.dispose();assert.equal(slots.size,0);
 return sequence;
}
for(const n of [16,32,48]){
 assert.deepEqual(replay(build(compactBindingCache(source)),n),replay(build(source),n));
}
console.log('Vertex-array cache matches Three for 16, 32 and 48 attribute slots.');
