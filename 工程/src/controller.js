import {clamp} from './ground.js';
import {icon} from './dashboard.js';

const axis=(n,dead=.115)=>Math.sign(n)*clamp((Math.abs(n)-dead)/(1-dead),0,1);
const symbols={
  menu:icon.pause,walk:icon.walk,drive:icon.wheel,action:icon.parcel,top:icon.arrow,
  brake:'<b>▥</b>',gas:'<b>▥</b>',hand:'<b>Ⓟ</b>',
  cam:'<svg width="22" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="6" width="20" height="15" rx="3"/><path d="M7 6l2-3h6l2 3"/><circle cx="12" cy="13" r="4"/></svg>'
};
const button=(id,sym,label,shortcut='')=>`<button id="${id}" data-short="${shortcut}" aria-label="${label}">${symbols[sym]||''}<span>${label}</span></button>`;
export function controls(g,m,root,action,mouseLook,enable){
 const touch=g.touch;
 const pad={x:0,y:0,gas:0,brake:0,hand:0,boost:false,look:false};
 let stick,layer,last=-1,label='',pointer=-1,hold=new Map();
 let padIndex=-1,held=0,moving=false;
 function sync(){
    if(!touch)return;
    layer.hidden=g.paused;
    if(g.paused)return;
    const scope=g.seat?.q.scope;
    const mode=scope?'scope':g.train?'rail':g.boat?'boat':g.foot;
    if(last!==mode){
      last=mode;
      layer.classList.toggle('pedestrian',g.foot&&!g.train);
      const lab=(id,text,sym)=>{
        const b=layer.querySelector('#'+id);
        b.innerHTML=symbols[sym]+'<span>'+text+'</span>';b.setAttribute('aria-label',text);
      };
      lab('tcView',scope?'变倍':'视角','cam');
      lab('tcDoor',scope?'退出':g.train?'离开':g.boat?'上岸':g.foot?'上车':'下车',g.foot?'drive':'walk');
      lab('tcHand',g.train?'制动':g.boat?'减速':g.foot?'跳跃':'手刹',g.foot?'top':'hand');
      lab('tcFast',g.train?'加速':g.foot?'奔跑':'加速','top');
    }
    const tx=g.interact&&g.actionKey==='E'?g.interact:g.boat&&!g.job?'码头':g.job?'目标':g.train?'回正':g.foot?'互动':g.save.model===1?'接客':g.save.model===2?'跑腿':'接单';
    if(label!==tx){
       label=tx;
       const b=layer.querySelector('#tcUse');
       b.setAttribute('aria-label',tx);
       b.lastChild.textContent=tx.length>5?(g.boat?'靠岸':tx.includes('索道')?'乘索道':tx.includes('电梯')?'乘电梯':tx.slice(0,5)):tx;b.classList.toggle('ready',!!g.interact&&g.actionKey==='E');
    }
 }
 function release(){
    pad.x=pad.y=pad.gas=pad.brake=pad.hand=0;
    pad.boost=pad.look=g.lookPad=g.lookBack=false;pointer=-1;held=-1;
    for(const b of hold.values())b.classList.remove('down');
    hold.clear();
    if(stick)stick.style.transform='';
 }
 function resetButton(e){
   const b=hold.get(e.pointerId);if(!b)return;
   hold.delete(e.pointerId);b.classList.remove('down');
   if(e.pointerId===pointer){pad.x=pad.y=0;pointer=-1;stick.style.transform='';}
   if(b.id==='tcGas')pad.gas=0;
   if(b.id==='tcStop')pad.brake=0;
   if(b.id==='tcHand')pad.hand=0;
   if(b.id==='tcFast')pad.boost=false;
 }
 if(touch){
   document.documentElement.classList.add('mobile');
   layer=document.createElement('div');layer.id='touch';
   layer.innerHTML=`<div class="touchTop">${button('tcView','cam','视角','KeyC')}${button('tcDoor','walk','下车','KeyF')}${button('tcUse','action','接单','KeyE')}${button('tcPause','menu','暂停','Escape')}</div>
   <div id="stickZone"><div id="stick"></div></div>
   <div class="touchCorner">${button('tcReset','','复位','KeyR')}${button('tcHorn','','喇叭','KeyG')}</div>
   <div class="touchPedals">${button('tcHand','hand','手刹')}${button('tcStop','brake','刹车')}${button('tcGas','gas','油门')}${button('tcFast','top','加速')}</div>`;
   root.appendChild(layer);stick=layer.querySelector('#stick');
   const zone=layer.querySelector('#stickZone');
   let centreX,centreY,scale;
   function steer(e){
      if(e.pointerId!==pointer)return;
      let x=(e.clientX-centreX)/scale,y=(centreY-e.clientY)/scale;
      const d=Math.max(1,Math.hypot(x,y));x/=d;y/=d;
      pad.x=axis(x,.053);pad.y=axis(y,.053);
      stick.style.transform=`translate(${x*scale*.82}px,${-y*scale*.82}px)`;
   }
   layer.addEventListener('pointerdown',e=>{
      const b=e.target.closest('button,#stickZone');if(!b||g.paused)return;
      e.preventDefault();e.stopPropagation();enable();
      b.setPointerCapture(e.pointerId);hold.set(e.pointerId,b);b.classList.add('down');
      if(b===zone){
         const r=zone.getBoundingClientRect();centreX=r.left+r.width*.5;centreY=r.top+r.height*.5;scale=r.width*.37;
         pointer=e.pointerId;steer(e);
      }else if(b.dataset.short){return;}
      else if(b.id==='tcGas')pad.gas=1;
      else if(b.id==='tcStop')pad.brake=1;
      else if(b.id==='tcFast')pad.boost=true;
      else if(b.id==='tcHand')pad.hand=1;
   });
   layer.addEventListener('click',e=>{
     const code=e.target.closest('button')?.dataset.short;
     if(code&&!g.paused){e.preventDefault();e.stopPropagation();action(code);sync();}
   });
   layer.addEventListener('pointermove',steer);
   for(const event of ['pointerup','lostpointercapture','pointercancel'])layer.addEventListener(event,resetButton);
   sync();
 }
 window.addEventListener('gamepadconnected',e=>{padIndex=g.padIndex=e.gamepad.index;g.pad=true;held=-1;g.syncPad?.();g.notice('手柄已连接','右扳机加速　左扳机制动　Y 上下车　A 互动',4.5);});
 window.addEventListener('gamepaddisconnected',e=>{if(e.gamepad.index===padIndex){padIndex=-1;g.padIndex=null;g.pad=false;release();g.syncPad?.();}});
 window.addEventListener('blur',release);
 function read(v,dt){
   if(padIndex>=0){
     const padInfo=navigator.getGamepads()[padIndex];
     if(padInfo){
        const btn=n=>padInfo.buttons[n]?.value||0;
        const x=axis(padInfo.axes[0]||0),y=axis(padInfo.axes[1]||0);
        const camX=axis(padInfo.axes[2]||0,.14),camY=axis(padInfo.axes[3]||0,.14);
        if(camX||camY)mouseLook(camX*dt*422,camY*dt*320);
        g.lookPad=!!(camX||camY);
        if(x)pad.x=x;else if(pointer===-1)pad.x=0;
        if(y)pad.y=-y;else if(pointer===-1)pad.y=0;
        const motion=!!(x||y||camX||camY||btn(6)>.05||btn(7)>.05);
        if(motion&&!moving)enable();
        moving=motion;
        v.gas=Math.max(v.gas,btn(7));v.stop=Math.max(v.stop,btn(6));v.hand=Math.max(v.hand,btn(1));v.fast||=btn(5)>.33;
        pad.look=btn(4)>.5;
        let next=0;
        for(const [i,key] of [[0,'KeyE'],[2,'KeyC'],[3,'KeyF'],[9,'Escape'],[10,'KeyG'],[13,'KeyR'],[12,'KeyT'],[15,'KeyN']]){
           if(btn(i)<.5)continue;
           next|=1<<i;
           if(!(held&(1<<i))){enable();action(key);if(g.paused)return {}; }
        }
        held=next;
     }
   }
   if(Math.abs(pad.x)>Math.abs(v.turn))v.turn=pad.x;
   if(g.foot&&!g.train){
     v.gas=Math.max(v.gas,pad.y);
     v.stop=Math.max(v.stop,-pad.y);
   }else{
     v.gas=Math.max(v.gas,pad.gas,pad.boost?1:0);v.stop=Math.max(v.stop,pad.brake);
     if(g.train){v.gas=Math.max(v.gas,pad.y);v.stop=Math.max(v.stop,-pad.y);}
   }
   v.hand=Math.max(v.hand,pad.hand);v.fast||=pad.boost;
   g.lookBack=pad.look;
   sync();return v;
 }
 return {read,release,sync};
}
