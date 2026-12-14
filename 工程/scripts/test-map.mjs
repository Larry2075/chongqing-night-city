import assert from 'node:assert/strict';
import {visits} from '../src/visits.js';

// Real input dispatch, including a pinch starting over a marker. No touch
// handlers are called directly and no coordinate is injected into the game.
export async function mapChecks(browser,file){
 const context=await browser.newContext({offline:true,hasTouch:true,isMobile:true,
   viewport:{width:844,height:390},deviceScaleFactor:1});
 const page=await context.newPage(),errors=[];
 page.setDefaultTimeout(5000);
 page.on('pageerror',e=>errors.push(e.stack));
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,120));});
 let taps=0,gestures=0;
 try{
   await page.goto(file+'?test=1&still&width=840');
   await page.waitForFunction(()=>window.cq&&document.getElementById('status').hidden,null,{timeout:30000});
   const client=await context.newCDPSession(page);
   const press=(type,...xy)=>client.send('Input.dispatchTouchEvent',{type,
     touchPoints:xy.map(([x,y,id=0])=>({x,y,id}))});
   const button=key=>page.locator('[data-do="'+key+'"]').first();
   async function center(key){
     const r=await button(key).boundingBox();
     assert(r,'Missing touch target '+key);
     return [r.x+.5*r.width,r.y+.5*r.height];
   }
   const scale=()=>page.locator('#scale').evaluate(e=>parseFloat(e.style.width)/parseFloat(e.textContent));
   await page.keyboard.press('m');
   for(const [width,height] of [[844,390],[390,844]]){
     await page.setViewportSize({width,height});
     await button('group-0').tap();
     const [x,y]=await center('site-7'),gap=Math.min(36,height*.067);
     const before=await scale(),name=await page.locator('#mapSide h2').innerText();
     await press('touchStart',[x-gap,y,0],[x+gap,y,1]);
     for(let i=1;i<=5;i++){
       const k=1+i/5;
       await press('touchMove',[x-k*gap,y,0],[x+k*gap,y,1]);
     }
     await page.waitForFunction(s=>{
       const e=document.getElementById('scale');
       return Math.abs(parseFloat(e.style.width)/parseFloat(e.textContent)/s-2)<.006;
     },before);
     const [a,b]=await center('site-7');
     assert(Math.hypot(a-x,b-y)<1.65,'Pinch changed the centre');
     await press('touchEnd',[x+2*gap,y,1]);
     await press('touchMove',[x-2*gap+31,y-21,0]);
     await press('touchEnd');
     const [u,v]=await center('site-7');
     assert(Math.hypot(u-a-31,v-b+21)<1.65,'Pan after releasing a finger');
     assert.equal(await page.locator('#mapSide h2').innerText(),name);
     gestures++;
     await button('fit').tap();
     const walks=visits.filter(v=>!v.cable),cables=visits.filter(v=>v.cable);
     assert(walks.length>=33&&cables.length===2);
     for(const [i,n] of [14,walks.length,cables.length,5,6,4].entries()){
       await button('group-'+i).tap();
       assert.equal(await page.locator('#markers button').count(),n);
       for(let j=0;j<n;j++){
         const id='site-'+j;
         await page.touchscreen.tap(...await center(id));
         assert.equal(await button(id).getAttribute('aria-pressed'),'true',id);
         const text=await page.locator('#mapSide h2').innerText();
         assert.equal(text,await button(id).getAttribute('aria-label'));
         if(i===1||i===2)assert.equal(text,(i===1?walks:cables)[j].label);
         taps++;
       }
     }
   }
   // The same paired entrances are reachable on a phone and with a mouse.
   for(const [site,id] of [[1,'changbin'],[9,'jiabin']]){
     await button('group-0').tap();
     await button('site-'+site).tap();await button(id).tap();
     assert.equal(await page.evaluate(()=>cq.m.id),id);
     await page.keyboard.press('m');
   }
   await page.setViewportSize({width:1280,height:720});
   await button('group-0').click();
   await button('site-5').click();
   const grade=page.locator('#mapGrade svg');
   await grade.hover();
   assert(await page.locator('#mapSpot').isVisible());
   assert(!(await grade.innerHTML()).includes('NaN'));
   await page.keyboard.press('Escape');
   assert.equal(await page.locator('#mapDraw').count(),0);
   assert.deepEqual(errors,[]);
   return {taps,gestures};
 }finally{await context.close();}
}
