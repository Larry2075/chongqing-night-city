// Optional integration checks. The HTML has no Playwright/runtime dependency.
import assert from 'node:assert/strict';
import {shoes} from './test-footing.mjs';
import {transit} from './test-transit.mjs';
import {guotai} from './test-guotai.mjs';
import {venues} from './test-venues.mjs';
import {visits} from '../src/visits.js';
import {starts} from '../src/ground.js';
import {stalls} from '../src/stalls.js';
import {displayCheck} from './test-display.mjs';
import {testSound} from './test-sound.mjs';
import {retryBoot} from './test-boot.mjs';
import {mapChecks} from './test-map.mjs';
import {grid} from './test-grid.mjs';
import {downtown} from './test-downtown.mjs';
import {undergroundRuns} from './test-ring.mjs';
import {riverRuns} from './test-river.mjs';
import {lowerRuns} from './test-lower.mjs';
import {parkChecks} from './test-park.mjs';
import {lifts} from './test-lifts.mjs';
import {junctions} from './test-junctions.mjs';
import {crossBridges} from './test-bridges.mjs';
import {exerciseRoutes} from './test-routes.mjs';
import {tryOrder} from './test-orders.mjs';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const file=new URL('../../重庆街头.html',import.meta.url).href;
const browser=await chromium.launch({
   headless:true,executablePath:process.env.CHROME_PATH||chromium.executablePath(),
   args:['--profile-directory=Profile 1','--enable-webgl','--enable-gpu',
     ...(process.platform==='darwin'?['--use-angle=metal']:[])]
});
const errors=[];
const context=await browser.newContext({offline:true,viewport:{width:1152,height:648},deviceScaleFactor:1});
const page=await context.newPage();
page.setDefaultTimeout(5000);
const ev=(f,arg)=>page.evaluate(f,arg);
const key=key=>page.keyboard.press(key);
const click=step=>page.locator('[data-do="'+step+'"]').click();
const wait=f=>page.waitForFunction(f);
page.on('pageerror',e=>errors.push(e.stack));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,450));});
context.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network '+r.url().slice(0,120));});
async function open(query=''){
 await page.goto(file+query);
 await page.waitForFunction(()=>document.getElementById('status')?.hidden||!!document.getElementById('status')?.onclick,null,{timeout:30000});
 assert(!await page.locator('#status').isVisible(),errors.join('\n')||await page.locator('#status').textContent());
 assert(await ev(()=>document.querySelectorAll('script[type="application/octet-stream"]').length===0));
}
async function jump(category,n){
 await key('m');
 await click('group-'+category);
 await click('site-'+n);
 await click('fly');
}
async function padTest(){
 // Check button edges in a genuinely paused loop, including held Start.
 await ev(()=>{
   const pad=window.fake={index:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({value:0}))};
   Object.defineProperty(navigator,'getGamepads',{value:()=>[pad],configurable:true});
   dispatchEvent(Object.assign(new Event('gamepadconnected'),{gamepad:pad}));
 });
 const set=(b,v)=>ev(async ([b,v])=>{
   if(b!=null)fake.buttons[b].value=v;
   for(let i=0;i<4;i++)await new Promise(requestAnimationFrame);
 },[b,v]);
 const tap=async b=>{await set(b,1);await set(b,0);};
 await set(null,0);await tap(9);assert.equal(await ev(()=>cq.pane.active),0);
 await tap(5);assert.equal(await ev(()=>cq.pane.active),1);
 await tap(13);await tap(0);
 assert.equal(await ev(()=>document.activeElement.dataset.do),'start');
 await tap(1);assert.equal(await ev(()=>cq.pane.active),-1);
 await tap(2);assert.equal(await ev(()=>cq.g.view),1);
 await ev(()=>{dispatchEvent(Object.assign(new Event('gamepaddisconnected'),{gamepad:fake}));delete navigator.getGamepads;});
}
try{
 if(process.env.ORDERS){
    const failed=[];
    for(const model of [1,2]){
       const type=model===2?'bike':'cab';
       if(process.env.MODEL&&type!==process.env.MODEL)continue;
       for(let sequence=0;sequence<7;sequence++){
          if(process.env.SEQ&&!process.env.SEQ.includes(sequence))continue;
          await open('?test=1&still&width=576&'+type);
          let hits=0,success=0;
          for(const {id} of starts){
            try{
               const result=await ev(tryOrder,{id,model,sequence});
               success++;hits+=result.hits;
               if(process.env.VERBOSE)console.log(type,sequence,id,result);
            }catch(err){
               const detail=[type,sequence,id,err.message.split('\n')[0]];
               console.error(detail);failed.push(detail);
            }
          }
          console.log(type,sequence,success+'/'+starts.length,'impact frames',hits);
       }
    }
    assert.deepEqual(failed,[]);assert.deepEqual(errors,[]);
 }else{
 // Test the same direct launch a player gets, including persistence.
 await open();
 assert(await ev(()=>!window.cq&&document.getElementById('where').innerText.includes('嘉滨路')));
 await key('m');await key('q');await click('quality-1');await click('audio-0');await key('Escape');
 await open('?test=1');
 assert.deepEqual(await ev(()=>[cq.g.save.quality,cq.g.save.audio,cq.m.id]),[1,false,'hongya']);
 await key('f');assert(await ev(()=>cq.g.foot));
 await key('c');assert.equal(await ev(()=>cq.g.view),1);
 await key('f');assert(!await ev(()=>cq.g.foot));
 await padTest();
 await key('t');await key('e');assert(await ev(()=>!!cq.g.job?.cab));
 await key('m');await click('cancel');
 await key('t');await key('e');assert(await ev(()=>!!cq.g.job?.errand));
 await key('m');await click('cancel');await key('t');
 await jump(1,visits.filter(v=>!v.cable).findIndex(v=>v.food));
 await key('e');await wait(()=>cq.g.dining);await key('c');
 await ev(()=>{for(let i=0;i<80;i++)cq.simulate(.04,{})});
 assert(await ev(()=>cq.g.dining.done&&cq.g.save.snacks>0));await key('f');
 await jump(2,0);await key('e');await wait(()=>!!cq.g.ride);await key('e');await wait(()=>cq.g.platform?.i===1);
 await jump(3,0);await wait(()=>!!cq.g.boat);await key('c');await key('c');
 assert.equal(await ev(()=>cq.g.view),2);
 await key('m');await click('tab-1');await click('job-0');await click('start');
 assert.equal(await ev(()=>cq.g.job?.def.id),'qian');
 await page.keyboard.down('w');
 await wait(()=>cq.m.speed>1);
 await page.keyboard.up('w');
 const before=await ev(()=>{dispatchEvent(new Event('blur'));return cq.g.time});
 await ev(async()=>{for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)});
 assert.equal(await ev(()=>cq.g.time),before);
 await ev(()=>dispatchEvent(new Event('focus')));
 await page.waitForFunction(t=>cq.g.time>t,before);
 await key('m');await key('q');await click('quality-0');await click('sky-0');
 await key('m');
 await open('?test=1&still');
 assert(await ev(()=>cq.g.save.snacks&&cq.g.save.quality===0&&cq.mode.value===0));
 const driveCount=await ev(()=>{
   const {g,mission,starts,m,simulate}=cq;
   for(const s of starts){
      mission.warp(s.id);simulate(.02,{});
      if(m.id!==s.id||![m.x,m.y,m.z].every(Number.isFinite))throw Error(s.id);
   }
   return starts.length;
 });
 assert.equal(driveCount,starts.length);
 console.log('Offline boot, input, garage, orders, cable car, boat, food, keyboard, simulated gamepad, focus, saves and '+driveCount+' starts OK.');
 assert.deepEqual(errors,[]);
 if(process.env.EXTENDED)console.log('Bridge contact',await ev(crossBridges));
 if(process.env.EXTENDED)console.log('Landmarks',await venues(ev));
 if(process.env.EXTENDED)console.log('Guotai',await guotai(ev));
 if(process.env.EXTENDED)console.log('Metro',await transit(ev));
 if(process.env.EXTENDED)console.log('Junctions',await junctions(ev));
 if(process.env.EXTENDED)console.log('Bridge lifts and park',await lifts(ev));
 if(process.env.EXTENDED)console.log('River park',await parkChecks(ev));
 if(process.env.EXTENDED)console.log('Downtown',await downtown(ev));
 if(process.env.EXTENDED)console.log('Lower deck',await lowerRuns(ev));
 if(process.env.EXTENDED)console.log('River tunnel',await riverRuns(ev));
 if(process.env.EXTENDED)console.log('Driving, sailing and walking',await ev(exerciseRoutes,{
   stops:visits.filter(v=>v.levelGoal!=null).map(({park,place,x,y,z,levelGoal,trail,label})=>({park,place,x,y,z,levelGoal,trail,label})),
   food:stalls.map(({place,name})=>({place,name}))
 }));
 if(process.env.EXTENDED)console.log('Display, exact render and grass',await ev(displayCheck));
 assert.deepEqual(errors,[]);
 }
 if(process.env.EXTENDED||process.env.SHOES){
    // A saved motorcycle draws the rider and releases the static soles
    // during the initial frame. Load a cab before inspecting the binding.
    await open('?test=1&still&hide&cab');
    console.log('Shoe contact',await shoes(ev));
    assert.deepEqual(errors,[]);
 }
 if(process.env.EXTENDED||process.env.RING){
    await open('?test=1&still&place=ring');
    console.log('Underground',await undergroundRuns(ev));
    assert.deepEqual(errors,[]);
 }
 if(process.env.EXTENDED)console.log(await retryBoot(browser,file));
 if(process.env.EXTENDED)console.log('Web Audio',await testSound(browser,file));
 if(process.env.EXTENDED)console.log('Map profiles and multi-touch',await mapChecks(browser,file));
 if(process.env.GRID){
    await open('?test=1&still&hide');
    console.log('Street clearance',await grid(ev));
    assert.deepEqual(errors,[]);
 }
}finally{if(errors.length)console.error(errors);await browser.close();}
