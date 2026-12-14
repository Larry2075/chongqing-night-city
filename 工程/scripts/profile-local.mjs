// Optional desktop measurements for the same offline standalone build.
// Most of the renderer footprint can overlap with the two allocation totals.
import {visits} from '../src/visits.js';
import {stalls} from '../src/stalls.js';
import {glReport} from './gl-report.mjs';
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const b=await chromium.launch({
  executablePath:process.env.CHROME_PATH||chromium.executablePath(),headless:true,
  args:['--profile-directory=Profile 1','--enable-webgl','--enable-gpu','--enable-precise-memory-info',
        ...(process.platform==='darwin'?['--use-angle=metal']:[])]
});
const issues=[];
try{
 const p=await b.newPage({viewport:{width:1440,height:810},deviceScaleFactor:1,offline:true});
 p.on('pageerror',e=>issues.push(e.stack));
 p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url())});
 p.on('console',m=>{if(m.type()==='error')issues.push(m.text())});
 const ev=(fn,arg)=>p.evaluate(fn,arg);
 await p.addInitScript(glReport);
 await p.goto(new URL('../../重庆街头.html?test=1&still',import.meta.url).href);
 await p.waitForFunction(()=>window.cq&&document.getElementById('status').hidden);
 console.log('MiB. stage resolution geometries/textures heap backing JS-total renderer renderer-peak explicit-GL peak-GL allocations');
 const cdp=await p.context().newCDPSession(p),sys=await b.newBrowserCDPSession();
 const size=x=>+(x/1048576).toFixed(2),lines=[];
 let pid=null;
 async function sample(name){
   const extra=await ev(()=>({
     res:[cq.R.domElement.width,cq.R.domElement.height],mem:cq.R.info.memory,shader:cq.R.info.programs.length,
     gl:window.reportGL?.(),doc:document.documentElement.innerHTML.length,
     init:performance.getEntriesByType('navigation')[0].loadEventEnd
   }));
   await cdp.send('HeapProfiler.collectGarbage');
   const {usedSize:heap,backingStorageSize:raw}=await cdp.send('Runtime.getHeapUsage');
   let record={name,heap,raw,total:heap+raw,...extra};
   if(process.env.FOOTPRINT)try{
     if(!pid){
       const {processInfo}=await sys.send("SystemInfo.getProcessInfo");
       pid=processInfo.filter(p=>p.type==='renderer').sort((a,b)=>b.cpuTime-a.cpuTime)[0].id;
     }
     const [idx,phys,peak]=JSON.parse(execFileSync(process.env.FOOTPRINT,[pid]).toString().trim().split('\n')[0]);
     Object.assign(record,{idx,phys,peak});
   }catch(e){console.log(e.message)}
   console.log(name,record.res.join('x'),extra.mem.geometries+'g'+extra.mem.textures+'t',...['heap','raw','total','phys','peak'].map(k=>record[k]==null?'-':size(record[k])),...(extra.gl?[size(extra.gl.total),size(extra.gl.peak),extra.gl.times]:[]));lines.push(record);
 }
 const stops=visits.map(({place,park})=>({place,park}));
 await sample("first");
 for(let t=0;t<Number(process.env.N||1);t++){
   await ev(({t,stalls,stops})=>{
     const {g,m,action,paint,mission,starts,door}=cq;
     g.paused=false;
     for(let i=0;i<starts.length;i++){
        const j=(i+t*6)%starts.length;
        mission.warp(starts[j].id);paint(0,{});
        if(i%3===0){door();paint(.04,{});door();}
        if(i%2===0)action('KeyN');
        for(let k=0;k<3;k++)paint(.03,{gas:1});
     }
     action('KeyC');paint(.03,{});action('KeyC');paint(.03,{});
     action('KeyR');paint(0,{});
     for(let k=0;k<3;k++){
        mission.warp('hongya');action('KeyT');paint(0,{});
        if(g.save.model===0)continue;
        action('KeyE');paint(.04,{});if(g.save.model===2?!g.job?.errand:!g.job?.cab)throw Error('Missing order');
        for(let i=0;i<3;i++){action('KeyC');paint(.04,{gas:.5})}
        mission.clear();g.view=0;
     }
     mission.warp('hongya',709.2,2.064,1);
     for(const s of stalls){
       const {x,y,z}=s.place;cq.onFoot(x,y,z,0);paint(.015,{});
       action('KeyE');paint(.03,{});
       if(!g.dining)throw Error('Missing kitchen '+s.title);
       for(let i=0;i<49;i++)cq.simulate(.04,{});
       action('KeyC');paint(.03,{});action('KeyE');paint(.03,{});
     }
     action('KeyR');paint(0,{});
     for(let i=0;i<cq.ports.length;i++){
        cq.sea.start(cq.ports[i],true);paint(.016,{});cq.sea.navigate(cq.ports[(i+1)%5]);
        for(let f=1;f<=20;f++)cq.simulate(.05,{gas:1,turn:.13});
        paint(.05,{gas:1});action('KeyC');paint(.03,{});action('KeyC');paint(.03,{});
        action('KeyR');paint(0,{});action('KeyE');paint(0,{});action('KeyR');paint(0,{});
     }
     mission.begin(cq.jobs.at(-1),true);paint(0,{});for(let f=0;f<55;f++)cq.simulate(.05,{gas:1});
     paint(.036,{});mission.warp('hongya');paint(.016,{});
     // Exercise assets that do not become resident on a driving tour.
     for(const id of ['beach','bank','ridge','ring','lower','lowerBack']){
        mission.warp(id);paint(.016,{});action('KeyC');paint(.016,{});
     }
     for(let i=0;i<stops.length;i++){
        mission.visit(stops[i]);cq.setTime((t+i)%4);paint(.016,{});
        action('KeyE');paint(.016,{});action('KeyR');
     }
     for(const line of cq.railTrips){
        cq.metro.start(line,!!(t%2));paint(.026,{gas:1});
        action('KeyC');paint(.016,{});action('KeyC');paint(.016,{});
        action('KeyF');paint(.016,{});
     }
     mission.warp('hongya');cq.setTime(0);g.view=0;paint(.016,{});
     g.paused=true;
   },{t,stalls,stops});await sample('tour'+t);
 }
 {
   for(const quality of [1,2,1,2,0,1,0]){
     await ev(q=>{cq.g.save.quality=q;cq.paint(0,{})},quality);
     await sample("switch"+quality);
   }
   const sheet=lines.at(-1).gl.buckets;
   for(const [k,v] of Object.entries(sheet)){
     if(v.n<1400)continue;
     console.log(k,v.cnt,size(v.n),Object.entries(v.dims).filter(([id,n])=>n>0).map(([d,n])=>d+(n>1?'*'+n:'')).join(',').slice(0,210));
   }
 }
 if(process.env.REPORT)writeFileSync(process.env.REPORT,JSON.stringify({lines,issues},null,2));
 assert.deepEqual(issues,[]);
}finally{await b.close()}
