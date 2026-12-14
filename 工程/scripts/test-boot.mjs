import assert from 'node:assert/strict';

// Give one fresh document an unavailable decompressor, then retry the
// same offline game via the visible control. The next document uses the
// real browser implementation. No change to the user's saved game.
export async function retryBoot(browser,file){
 const page=await browser.newPage({offline:true,viewport:{width:960,height:540}});
 const errors=[],traffic=[];
 page.on('pageerror',e=>errors.push(e.stack));
 page.on('request',r=>{if(/^https?:/.test(r.url()))traffic.push(r.url())});
 try{
    await page.addInitScript(()=>{
      if(!sessionStorage.getItem('retryTest')){
        sessionStorage.setItem('retryTest','seen');
        delete globalThis.DecompressionStream;
      }
    });
    await page.goto(file+'?test=1&still');
    const button=page.getByRole('button',{name:/点击重试/});
    await button.waitFor({timeout:5000});
    await button.press('Enter');
    await page.waitForFunction(()=>globalThis.cq&&document.getElementById('status').hidden);
    assert(await page.evaluate(()=>!document.querySelector('script[src^="blob:"],script[type="application/octet-stream"]')&&
       !('cqBin' in window||'cqZip' in window)&&Number.isFinite(cq.m.y)));
    assert.deepEqual(errors,[]);assert.deepEqual(traffic,[]);
    return 'offline retry OK';
 }finally{await page.close();}
}
