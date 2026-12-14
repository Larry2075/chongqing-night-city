import {releaseScratch} from './scratch.js';

// Construction only. The integer ranges belong to the shader encodings.
// A temporary unbounded JS number array can cost four times the final
// size, plus both arrays during a resize. Check *before* narrowing.
export class SectionStore{
 constructor(stride){
    this.stride=stride;this.data=new Int16Array(stride*64);this.used=0;
 }
 put(v){
    if(!Number.isInteger(v)||v< -32768||v>32767)throw Error('Section dimension out of bounds');
    if(this.used===this.data.length){
       const next=new Int16Array(this.used*2);
       next.set(this.data);releaseScratch(this.data);this.data=next;
    }
    this.data[this.used++]=v;
 }
 repeatEnd(n){
    const k=this.used-n;
    // A record starts on a stride boundary. Resizing on the first
    // write would detach the old array, so read the current store for each word.
    if(k<0||n>this.stride)throw Error('Missing joint in section');
    for(let i=k;i<k+n;i++)this.put(this.data[i]);
 }
 finish(){
    if(this.used%this.stride)throw Error('Incomplete section');
    const full=this.data,words=this.used===full.length?full:full.slice(0,this.used);
    if(words!==full)releaseScratch(full);
    this.data=null;return words;
 }
}
