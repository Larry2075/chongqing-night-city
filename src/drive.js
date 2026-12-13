import {PerspectiveCamera} from 'three';
import {mountActor} from './scene.js';
import {dismount,nearestDeparture,createMotor,departures,angle} from './motor.js';
import {createCar} from './coupe.js';
import {navigator} from './navigator.js';
import {createEngine} from './engine.js';
import {carPosition,carMotion,trafficAhead,setDriver,driveFade} from './vehicle-state.js';
import {UNIT} from '../data/site-survey.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const keysInUse=new Set(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight',
  'Space','ShiftLeft','ShiftRight','KeyJ','KeyR','KeyC','KeyV','KeyF','KeyH','KeyP']);
const byId=id=>document.getElementById(id);
function change(el,val){if(el.textContent!==val)el.textContent=val;}

function dashboard(){
 const hud=byId('drive-hud'),root=byId('drive-controls');
 hud.innerHTML=`
   <div class="compass"><canvas id="inset" aria-label="沿江道路和行车方向"></canvas></div>
   <div class="trip"><strong id="street"></strong><span id="distance"></span></div>
   <div class="speedbox"><span id="driving-mode"></span><strong id="speed"></strong>
     <div class="instrument"><b id="gear"></b><small>km/h</small></div>
     <i><em id="tach"></em></i></div>
   <button type="button" id="junction" hidden title="J · 切换路口方向"></button>
   <span id="drive-note" role="status" hidden></span>`;
 root.innerHTML=`
   <div class="driver-row">
     <select id="depot" aria-label="选择出发地点"></select>
     <button id="cruise" type="button" aria-pressed="false" title="V · 开关自动巡游">自动巡游</button>
     <button id="uturn" type="button" title="R · 原地掉头">掉头</button>
     <button id="lens" type="button" title="C · 切换跟车和车头视角">镜头</button>
     <button id="speaker" type="button" aria-pressed="false" title="引擎、雨声与隧道回声">音效</button>
     <button id="onfoot" type="button" title="F · 在附近步行">下车</button>
     <button id="pause-drive" type="button" title="P · 暂停驾驶">暂停</button>
   </div>
   <div class="pedals">
     <button data-gas="KeyA" type="button" aria-label="向左转">←</button>
     <button data-gas="KeyD" type="button" aria-label="向右转">→</button>
     <button data-gas="Space" type="button">手刹</button>
     <button data-gas="KeyS" type="button">刹 / 倒</button>
     <button data-gas="KeyW" type="button">油门</button>
   </div>
   <p class="keyguide">W 油门 · S 刹车 / 倒车 · A D 转向 · 空格手刹 · Shift 加速 · J 选路 · V 巡游 · F 上下车 · 拖动环视 · H 隐藏仪表</p>`;
 const depot=byId('depot');
 for(const [key,d] of Object.entries(departures))depot.add(new Option(d.title,key));
 const inset=byId('inset');inset.width=inset.height=innerWidth<700?168:288;
 const map=navigator(inset);
 const junction=byId('junction'),touch=matchMedia('(pointer:coarse)').matches;
 const speed=byId('speed'),gear=byId('gear'),street=byId('street'),distance=byId('distance');
 const label=byId('driving-mode'),cruise=byId('cruise'),tach=byId('tach'),note=byId('drive-note');
 function update(m,now,force,paused){
   const kph=Math.abs(m.speed)*3.6,km=m.remaining/UNIT;
   if(!hud.hidden){
     map(m,now,force);
     const v=String(Math.round(kph));
     if(speed.textContent!==v){
       change(speed,v);tach.style.transform='scaleX('+Math.min(1,kph/97)+')';
     }
     change(gear,m.speed<-.035?'R':kph<.14?'N':'D');
     change(label,paused?'已暂停':m.tour?'自动巡游':'手动驾驶');
     change(street,m.name);
     change(distance,m.road.loop?(m.distance/1000).toFixed(2)+' km · 商圈环行':
       (km>999?(km/1000).toFixed(1)+' km':Math.max(0,Math.round(km))+' m')+' · 路段剩余');
     const turn=byId('uturn');
     change(turn,m.road.loop?'回碑旁':'掉头');
     const hint=m.road.loop?'R · 回到解放碑步行街入口':'R · 原地掉头';
     if(turn.title!==hint)turn.title=hint;
     if(depot.value!==m.place)depot.value=m.place;
     const end=m.ended&&!m.tour;
     const choose=!!m.choice&&!paused;
     if(junction.hidden===choose)junction.hidden=!choose;
     if(choose)change(junction,m.choice+(touch?'　点此换向':'　J · 切换方向'));
     const help=paused?'已暂停 · 继续驾驶':end?'本段已走完 · 掉头或切换路线':
       !m.road.loop&&m.remaining<28&&!choose&&!m.turning&&(m.road.id!=='north'||m.dir>0)?'即将驶出模拟路段 · 请掉头':
       m.road.loop&&Math.hypot(m.x+28.4,m.z+206.7)<8?'解放碑步行街 · 下车逛逛':'';
     if(note.hidden!==!help)note.hidden=!help;
     if(help)change(note,help);
   }
   if(cruise.getAttribute('aria-pressed')!==String(m.tour))cruise.setAttribute('aria-pressed',String(m.tour));
 }
 return {root,hud,update,depot};
}

export function setupDrive(canvas,district,render,leave){
 const motor=createMotor(),m=motor.state,car=createCar(),camera=new PerspectiveCamera(54,16/9,.064,3600);
 const {root,hud,update,depot}=dashboard();
 mountActor(car.group);car.group.visible=false;
 const keys=new Set(),first=()=>canvas.focus({preventScroll:true});
 let active=false,frame=0,stamp=0,next=0,time=0,initialized=false,paused=false,engine;
 let yaw=0,grade=0,orbit=0,lift=0,drag,view=0,zoom=0;
 const camModes=['跟车','远景','车头'];
 function measure(){
   if(!active)return;
   const {width,height}=canvas.getBoundingClientRect();
   if(width<1||height<1)return;
   const aspect=width/height;
   camera.aspect=Math.abs(aspect-16/9)<.005?16/9:clamp(aspect,.42,3.5);
   if(paused)paint(0,true);
 }
 new ResizeObserver(measure).observe(canvas);
 function follow(dt,instant){
   const target=m.heading-m.slip*.79;
   const error=angle(target-yaw);
   if(instant||Math.abs(error)>1.85){yaw=target;grade=m.pitch;}
   else{
     yaw+=error*(1-Math.exp(-7.7*dt));
     grade+=(m.pitch-grade)*(1-Math.exp(-6.3*dt));
   }
   if(!drag&&Math.abs(m.speed)>.51){
     orbit*=Math.exp(-3.2*dt);lift*=Math.exp(-2.1*dt);
   }
   // Keep an orbiting camera on this side of a tunnel wall or bridge rail.
   const portal=clamp((m.bore+5)*.25,0,1);
   const close=m.road.id==='crossing'||m.road.id==='arch';
   const gap=m.road.widthAt(m.s)*.5-Math.abs(m.side);
   const yawRange=portal>.001?Math.min(.6,Math.max(.12,gap*.35)):(close?1.28:Math.PI);
   const spin=clamp(orbit,-yawRange,yawRange);
   const a=yaw+spin,fx=Math.sin(a),fz=Math.cos(a);
   const velocity=clamp(Math.abs(m.speed)*.047,0,1);
   const phone=Math.max(0,1.71-camera.aspect);
   car.group.visible=view!==2;
   if(view===2){
     const v=m.heading+spin;
     camera.position.set(m.x+m.fx*.59,m.y+.492+.59*Math.tan(m.pitch),m.z+m.fz*.59);
     camera.lookAt(camera.position.x+Math.sin(v),camera.position.y+Math.tan(grade-.055-lift*.27),camera.position.z+Math.cos(v));
     camera.fov=64+velocity*5+phone*9;
   }else{
     let tail=(view===1?4.24:2.65)+velocity*.29+phone*.35+zoom;
     tail-=portal*(view===1?1.06:.06);
     const base=view===1?1.85:1.032;
     let h=clamp(base+lift+.18*velocity+.23*zoom+.26*phone,.54,2.82-.99*portal);
     if((m.road.loop||Math.abs(spin)>.12)&&!m.tunnel){
       for(let d=1.1;d<tail;d+=.32){
         if(district.blocked(m.x-fx*d,m.y+h*d/tail,m.z-fz*d,.15)){
           tail=Math.max(1.35,d-.27);break;
         }
       }
     }
     h-=tail*Math.tan(grade)*Math.cos(spin);
     camera.position.set(m.x-fx*tail,m.y+h,m.z-fz*tail);
     const lead=view===1?4.8:2.89;
     camera.lookAt(m.x+lead*fx,m.y+.23+lead*Math.tan(grade)*Math.cos(spin),m.z+lead*fz);
     camera.fov=(view===1?55:50.5)+velocity*6.1+phone*11;
   }
   camera.updateProjectionMatrix();
 }
 function paint(dt,force=false){
   motor.tick(dt,keys,trafficAhead);
   time+=dt;
   driveFade.value=m.fade;
   carPosition.set(m.x,m.y,m.z,Math.tan(m.pitch));
   carMotion.set(m.fx,m.fz,m.brake,m.speed);
   car.move(m,time);
   follow(dt,force);render(camera,time*1000);
   update(m,time*1000,force,paused);engine?.update(m);
 }
 function loop(now){
   if(!active||document.hidden||paused)return;
   if(now+.65>=next){
     const dt=clamp((now-stamp)*.001,0,.125);stamp=now;
     const period=1000/30;
     next+=period*(1+Math.floor((now+.65-next)/period));
     paint(dt);
   }
   frame=requestAnimationFrame(loop);
 }
 function resume(){
   cancelAnimationFrame(frame);
   if(!active||document.hidden||paused){engine?.suspend();return;}
   engine?.resume();
   stamp=next=performance.now();
   frame=requestAnimationFrame(loop);
 }
 function pause(){
   paused=!paused;keys.clear();
   change(byId('pause-drive'),paused?'继续':'暂停');
   update(m,time*1000,true,paused);resume();
 }
 function fresh(){
   orbit=lift=0;keys.clear();trafficAhead.gap=Infinity;
   if(paused)pause();
   paint(0,true);
 }
 function depart(spec){
   const key=Object.hasOwn(departures,spec?.key)?spec.key:'qian';
   depot.value=key;motor.depart(key,spec?.s,spec?.dir);m.tour=!!spec?.tour;
   initialized=true;fresh();
 }
 function cruise(){if(paused)pause();m.tour=!m.tour;}
 function turn(){motor.turn();fresh();}
 function lens(){view=(view+1)%3;orbit=lift=zoom=0;change(byId('lens'),camModes[view]);paint(0,true);}
 function exit(){leave(dismount(m,district));}
 function sound(){
   if(engine){engine.close();engine=null;}
   else{engine=createEngine();if(!paused)engine.resume();}
   byId('speaker').setAttribute('aria-pressed',String(!!engine));
 }
 if(!window.AudioContext)byId('speaker').hidden=true;
 for(const [id,action] of Object.entries({cruise,uturn:turn,lens,onfoot:exit,speaker:sound,'pause-drive':pause})){
   byId(id).addEventListener('click',()=>{if(!active)return;action();first();});
 }
 depot.addEventListener('change',()=>{depart({key:depot.value,tour:m.tour});first();});
 root.querySelectorAll('[data-gas]').forEach(button=>{
   button.addEventListener('pointerdown',e=>{
     if(!active)return;
     e.preventDefault();button.setPointerCapture(e.pointerId);
     if(paused)pause();
     keys.add(button.dataset.gas);
   });
   button.addEventListener('lostpointercapture',()=>keys.delete(button.dataset.gas));
 });
 function branch(){if(!paused){motor.branch();update(m,time*1000,true,paused);}}
 byId('junction').addEventListener('click',()=>{if(active)branch();first();});
 const special={KeyJ:branch,KeyC:lens,KeyR:turn,KeyV:cruise,KeyF:exit,KeyP:pause,KeyH:()=>{hud.hidden=!hud.hidden;}};
 window.addEventListener('keydown',e=>{
   // A walking F can activate this controller while bubbling up from document.
   if(e.defaultPrevented||!active||!keysInUse.has(e.code)||e.metaKey||e.ctrlKey||e.altKey||
      e.target.closest('button,a,input,select,summary,[contenteditable]'))return;
   e.preventDefault();
   if(special[e.code]){if(!e.repeat)special[e.code]();return;}
   if(!paused)keys.add(e.code);
 });
 window.addEventListener('keyup',e=>keys.delete(e.code));
 window.addEventListener('blur',()=>{keys.clear();drag=null;});
 document.addEventListener('visibilitychange',()=>{if(active){keys.clear();resume();}});
 canvas.addEventListener('pointerdown',e=>{
   if(!active||drag)return;
   canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY};
 });
 canvas.addEventListener('pointermove',e=>{
   if(!active||drag?.id!==e.pointerId)return;
   orbit=angle(orbit+(e.clientX-drag.x)*.0064);
   lift=clamp(lift+(e.clientY-drag.y)*.0065,-.61,1.52);
   drag.x=e.clientX;drag.y=e.clientY;
   if(paused)paint(0,true);
 });
 canvas.addEventListener('lostpointercapture',()=>{drag=null;});
 canvas.addEventListener('wheel',e=>{
   if(!active)return;e.preventDefault();
   zoom=clamp(zoom+Math.sign(e.deltaY)*.15,-.88,1.14);
   if(paused)paint(0,true);
 },{passive:false});
 return {
   start(spec){
     active=true;setDriver(m);paused=false;root.hidden=hud.hidden=false;
     change(byId('pause-drive'),'暂停');
     measure();
     if(spec&&'point' in spec)spec=nearestDeparture(spec.point,initialized?m:null);
     if(!initialized||spec)depart(spec);else fresh();
     resume();first();
   },
   refresh(){if(active&&paused)paint(0,true);},
   place:()=>({key:depot.value,s:m.s,dir:m.dir,tour:m.tour}),
   stop(){
     if(!active)return;
     active=false;cancelAnimationFrame(frame);keys.clear();drag=null;
     engine?.suspend();root.hidden=hud.hidden=true;
     car.group.visible=false;carPosition.y=-10;driveFade.value=0;setDriver(null);
     m.tour=false;m.speed=0;
   }
 };
}
