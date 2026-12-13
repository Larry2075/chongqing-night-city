// The scene stops completely while the map is open. Poll only a connected
// pad, with edge detection across both transitions so A cannot also place
// an order immediately after choosing a destination.
export function pausedPad(g,pane){
 let raf=0,last=0,repeat=0;
 const directions=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
 function input(t){
   raf=0;
   if(!g.paused||g.padIndex==null||g.away||document.hidden)return;
   const info=navigator.getGamepads()[g.padIndex];
   if(!info)return;
   const down=i=>info.buttons[i]?.value>.5;
   const x=info.axes[0]||0,y=info.axes[1]||0;
   let keys=0;
   for(const i of [0,1,4,5,9,12,13,14,15])if(down(i))keys|=1<<i;
   if(Math.max(Math.abs(x),Math.abs(y))>.59)keys|=1<<(Math.abs(x)>Math.abs(y)?x<0?14:15:y<0?12:13);
   let edge=keys&~last;
   if(keys!==last)repeat=t+364;
   else if(t>=repeat){edge|=keys&0xf000;repeat=t+139;}
   last=keys;
   if(edge){
      if(edge&514)pane.close();
      else if(edge&48)pane.command(edge&16?'KeyQ':'KeyE');
      else if(edge&1)pane.command('Enter');
      else for(let i=0;i<4;i++)if(edge&(1<<(i+12))){pane.command(directions[i]);break;}
   }
   if(g.paused)raf=requestAnimationFrame(input);
 }
 return ()=>{
   cancelAnimationFrame(raf);last=-1;repeat=0;
   if(g.paused&&g.padIndex!=null&&!g.away&&!document.hidden)raf=requestAnimationFrame(input);
 };
}
