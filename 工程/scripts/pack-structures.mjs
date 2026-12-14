import {decks,risers,fills,luminaires,seats,steps,depths} from '../src/structure-data.js';
import {openStructures} from '../src/structure-codec.js';
import assert from 'node:assert/strict';

export function packStructures(){
 const bytes=[];
 function integer(n){
   if(!Number.isSafeInteger(n)||n<0)throw Error('Invalid structural offset '+n);
   while(n>=128){bytes.push(128+n%128);n=Math.floor(n/128);}
   bytes.push(n);
 }
 function column(a,stride=1,second=false){
   integer(a.length);
   for(let j=0;j<stride;j++){
     let prior=0,delta=0;
     for(let i=j;i<a.length;i+=stride){
       const step=a[i]-prior,v=step-(second?delta:0);
       integer(v>=0?2*v:-2*v-1);prior=a[i];delta=step;
     }
   }
 }
 const meta=Buffer.from(JSON.stringify([Object.keys(decks),Object.keys(risers),Object.keys(fills),luminaires]));
 integer(meta.length);
 for(const b of meta)bytes.push(b);
 for(const table of [decks,risers,fills])for(const a of Object.values(table))column(a,1,table===decks);
 column(seats,7);column(steps);column(depths,2);
 const out=Buffer.from(bytes);
 verifyStructures(out);
 return out;
}
export function verifyStructures(bytes){
 const decoded=openStructures(bytes);
 assert.deepEqual(decoded.luminaires,luminaires);
 for(const [name,src] of Object.entries({decks,risers,fills})){
    assert.deepEqual(Object.keys(decoded[name]),Object.keys(src));
    for(const k in src)assert.deepEqual([...decoded[name][k]],src[k]);
 }
 for(const [name,list] of Object.entries({seats,steps,depths}))assert.deepEqual([...decoded[name]],list);
}
