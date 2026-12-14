// Decode independent differential columns. Footing keys combine two map
// coordinates and are wider than 32 bits, so do not use integer shifts.
export function openStructures(bytes){
 let at=0;
 function read(){
    let v=0,p=1;
    for(;;){
       if(at>=bytes.length||p>2**49)throw Error('Invalid civil works packet');
       const b=bytes[at++];v+=(b&127)*p;
       if(b<128)return v;
       p*=128;
    }
 }
 function column(Type,stride=1,second=false){
   const size=read();
   if(size>bytes.length-at||size%stride)throw Error('Civil works column mismatch');
   const out=new Type(size);
   for(let col=0;col<stride;col++){
      let prior=0,delta=0;
      for(let i=col;i<size;i+=stride){
         const n=read(),step=n%2?-(n+1)/2:n/2;
         delta=second?delta+step:step;
         out[i]=prior+=delta;
      }
   }
   return out;
 }
 const n=read(),[deckIds,riserIds,fillIds,luminaires]=JSON.parse(new TextDecoder().decode(bytes.subarray(at,at+n)));
 at+=n;
 const rows=(keys,diff=false)=>Object.fromEntries(keys.map(k=>[k,column(Uint16Array,1,diff)]));
 const decks=rows(deckIds,true),risers=rows(riserIds),fills=rows(fillIds);
 const seats=column(Int32Array,7),steps=column(Uint16Array),depths=column(Float64Array,2);
 if(at!==bytes.length)throw Error('Unexpected civil works tail');
 return {decks,risers,fills,luminaires,seats,steps,depths};
}
