import assert from 'node:assert/strict';

// Observe only the browser's internal game mix. No recording, microphone,
// speakers or permissions are needed in this headless test context.
export async function testSound(browser,file){
 const stats=[];
 for(const rejected of [false,true]){
   const p=await browser.newPage({viewport:{width:784,height:441},offline:true});
   try{
     const errors=[];
     p.on('pageerror',e=>errors.push(e.stack));
     await p.addInitScript(fail=>{
       const Native=AudioContext;
       window.audit={contexts:0,horns:0,ready:false};
       window.AudioContext=class extends Native{
         constructor(opts){
           super(opts);
           audit.contexts++;audit.ctx=this;
           audit.peak=()=>{
             const samples=new Float32Array(1024);
             audit.meter.getFloatTimeDomainData(samples);
             return samples.reduce((m,x)=>Math.max(m,Math.abs(x)),0);
           };
           audit.ready=this.sinkId?.type!=='none';
         }
         setSinkId(id){
           if(fail)return Promise.reject(Error('no async output available'));
           return super.setSinkId(id).then(()=>{audit.ready=true});
         }
         createDynamicsCompressor(){
           const mix=super.createDynamicsCompressor();
           audit.meter=this.createAnalyser();mix.connect(audit.meter);return mix;
         }
         createOscillator(){
           const osc=super.createOscillator(),pitch=osc.frequency;
           const set=pitch.setValueAtTime.bind(pitch);
           pitch.setValueAtTime=(hz,t)=>{
             if(hz===376&&audit.ready)audit.horns++;
             return set(hz,t);
           };
           return osc;
         }
       };
     },rejected);
     await p.goto(file+'?test=1&place=jiangtan');
     await p.waitForFunction(()=>window.cq&&document.getElementById('status').hidden);
     assert.equal(await p.evaluate(()=>{
       cq.g.chime('stop');
       return audit.contexts;
     }),0);
     await p.keyboard.press('g');
     await p.waitForFunction(()=>audit.ready&&cq.sound.status()==='running'&&audit.peak()>.0001);
     await p.keyboard.press('v');
     await p.waitForFunction(()=>cq.sound.status()==='suspended');
     await p.keyboard.press('v');
     await p.waitForFunction(()=>cq.sound.status()==='running');
     await p.keyboard.press('m');
     await p.waitForFunction(()=>cq.sound.status()==='suspended');
     await p.keyboard.press('Escape');
     await p.waitForFunction(()=>cq.sound.status()==='running');
     const report=await p.evaluate(()=>[audit.contexts,audit.ctx.sinkId??'',audit.horns]);
     assert.deepEqual(errors,[]);
     assert.equal(report[1],'');assert.equal(report[2],1);
     assert(report[0]===1||rejected&&report[0]===2);
     stats.push(report[0]);
   }finally{await p.close();}
 }
 return {defaultContexts:stats[0],fallbackContexts:stats[1]};
}
