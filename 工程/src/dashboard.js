import {focusName} from './wfc-plan.js';
import {walkingPlace} from './visits.js';
import {drawMap,distanceLabel,region} from './city-map.js';
import {metres,clamp} from './ground.js';
import {mode,lighting} from './sun.js';
const pi=Math.PI,tau=2*pi;
const svg=(draw,w=20)=>`<svg viewBox="0 0 24 24" fill="none" width="${w}" height="${w}" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${draw}</svg>`;
export const icon={
 map:svg('<path d="m2 5 6-3 8 3 6-3v17l-6 3-8-3-6 3zm6-3v17m8-14v17"/>'),
 pin:svg('<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',16),
 arrow:svg('<path d="M4 11 12 3l8 8m-8-7v17"/>'),
 clear:svg('<circle cx="12" cy="12" r="5"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4"/>',15),
 rain:svg('<path d="M18 15a5 5 0 1 0-1-10A7 7 0 0 0 4 9a3 3 0 0 0 1 6m4-2-3 7m8-7-3 7m8-3-2 5"/>',16),
 parcel:svg('<path d="m3 7 9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5"/>'),
 wheel:svg('<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="2.5"/><path d="M2 11c7-.2 8 3 9 11m11-11c-7-.2-8 3-9 11M3 8h18"/>'),
 check:svg('<path d="m4 12 5 5L20 6"/>'),
 walk:svg('<circle cx="13" cy="4" r="2"/><path d="m3 22 6-5 2-9-4 2-2 4m6-6 5 4h4m-10 2 5 3 1 5"/>'),
 pause:svg('<path d="M8 5v14M16 5v14" stroke-width="4"/>'),
 star:svg('<path d="m12 2 3 6.6 7 .9-5 5 1.2 7-6.2-3.4-6.2 3.4 1.2-7-5-5 7-.9z"/>')
};
export function rev(m){
 if(m.cruise)return Math.min(7.17,.84+.148*Math.abs(m.speed)+1.34*Math.abs(m.thrust));
 const v=Math.abs(m.speed),low=[0,0,8.7,15.4,21.8,29.2,37.1],high=[1,8.7,15.4,21.8,29.2,37.1,43.2];
 if(v<.05)return .86;
 let gear=m.gear;
 if(gear<1)return 1.19+v*.54;
 let t=(v-low[gear])/(high[gear]-low[gear]);
 return clamp((gear===1?.87:3.5)+(gear===1?5.25:2.82)*t+.444*m.boost,1.,7.85);
}
const speedDial=(c,m,kmh,rpm)=>{
 const w=214,h=185,x=107,y=104;
 c.clearRect(0,0,w,h);
 const start=.822*pi,range=1.37*pi;
 const grad=c.createRadialGradient(x,y,12,x,y,103);
 grad.addColorStop(0,'rgba(4,10,16,.58)');grad.addColorStop(.71,'rgba(4,10,17,.49)');grad.addColorStop(1,'rgba(3,7,15,0)');
 c.fillStyle=grad;c.fillRect(0,0,w,h);
 const arc=(r,a,b,thick,col)=>{
   c.strokeStyle=col;c.lineWidth=thick;
   c.beginPath();c.arc(x,y,r,start+range*a,start+range*b);c.stroke();
 };
 arc(83,0,1,4,'#f9fcff66');
 arc(83,.831,1,4,'#ff7550');
 arc(83,0,rpm/8,4.4,rpm>6.8?'#ff6844':'#56ffd9');
 c.textAlign='center';c.textBaseline='middle';
 c.font='italic 700 10.3px Arial,sans-serif';
 for(let i=0;i<=40;i++){
    const a=start+range*i/40,s=Math.sin(a),k=Math.cos(a);
    const major=i%5===0,r=major?70:75;
    c.beginPath();c.moveTo(x+k*r,y+s*r);c.lineTo(x+k*79,y+s*79);c.lineWidth=major?1.94:1.07;c.strokeStyle=i>=34?'#ff7d63':major?'#ffffff':'#e7f0f0a1';c.stroke();
    if(major){c.fillStyle=i>=34?'#ff836a':'#f6ffff';c.fillText(i/5,x+60.7*k,y+60.7*s);}
 }
 let t=start+range*rpm/8;
 c.save();c.translate(x,y);c.rotate(t);
 c.fillStyle=rpm>6.8?'#ff7551':'#8effe6';c.beginPath();c.moveTo(70,0);c.lineTo(90,-3.72);c.lineTo(90,3.72);c.fill();c.restore();
 c.font='italic 900 56px Arial,sans-serif';
 c.fillStyle='#fff';c.shadowColor='#0007';c.shadowBlur=4;c.shadowOffsetY=2;
 let str=String(kmh);
 const fade='0'.repeat(Math.max(0,3-str.length)),x0=x+45;
 c.textAlign='right';
 c.fillText(str,x0,101);
 c.fillStyle='#ffffff49';c.fillText(fade,x0-c.measureText(str).width,101);
 c.shadowBlur=c.shadowOffsetY=0;
 c.textAlign='center';
 c.fillStyle='#ffffffdf';c.font='italic 700 11px Arial,sans-serif';
 c.fillText('KM/H',x+12,133);
 c.fillStyle=m.brake>.55?'#ff9763':'#66fbd6';c.beginPath();c.roundRect(x-32,124,18,17,4);c.fill();
 c.font='italic 800 12px Arial,sans-serif';c.fillStyle='#10252b';
 c.fillText(m.gear===0||Math.abs(m.speed)<.09?'N':m.gear<0?'R':m.cruise?'D':m.gear,x-23,133.4);
 c.font='600 11px ui-monospace,Consolas,monospace';c.fillStyle='#fff';c.fillText((m.travel*.001).toFixed(2)+' km',x,159);
};
const id=s=>document.getElementById(s);
function say(n,t){if(n.textContent!==t)n.textContent=t;}
const key=(s,l)=>`<span><kbd>${s}</kbd>${l}</span>`;
export function dashboard(g,m,p,floor,action){
 const hud=id('hud');
 hud.innerHTML=`
 <div id="miniPanel">
 <div id="navCue" hidden><i>${icon.arrow}</i><span></span></div>
 <button id="minimap" aria-label="打开地图"><canvas id="radar"></canvas></button>
 <div id="where">${icon.pin}<strong></strong><span></span></div>
 </div>
 <canvas id="dial"></canvas>
 <div id="meter"><span></span><b></b></div>
 <div id="task" hidden><i>${icon.parcel}</i><div><b></b><span></span></div><em></em></div>
 <div id="notices" aria-live="polite"></div>
 <div id="hints"></div><div id="interact" role="status" hidden></div>
 <div id="crosshair" hidden></div>
 ${g.touch?'':`<button id="hudMenu" aria-label="暂停游戏" title="暂停游戏　Esc">${icon.pause}</button>`}
 `;
 id('minimap').onclick=()=>action('KeyM');
 if(id('hudMenu'))id('hudMenu').onclick=()=>action('Escape');
 const mini=id('radar'),dial=id('dial'),meter=id('meter'),where=id('where'),hints=id('hints');
 const task=id('task'),prompt=id('interact'),nav=id('navCue'),notices=id('notices');
 const dpi=Math.min(2.0,Math.max(devicePixelRatio,g.touch?1:1.35)),w=228,h=141;
 const resize=(e,a,b)=>{e.width=Math.round(a*dpi);e.height=Math.round(b*dpi);const c=e.getContext('2d');c.scale(dpi,dpi);return c};
 const c=resize(mini,w,h),d=resize(dial,214,185);
 let last=-8,prevSky=-1,seenHint='',lastSignal='',at=-1,shown=null,stamp=0,prevDial='',stood=false,road;
 function notice(title,sub='',time=3.4){
   notices.replaceChildren();
   const a=document.createElement('strong');a.textContent=title;
   const b=document.createElement('span');b.textContent=sub;
   notices.append(a,b);stamp=g.time+time;
   notices.classList.toggle('tasting',!!g.dining);
   notices.classList.add('show');
 }
 g.notice=notice;
 g.cancelNotice=()=>{stamp=0;notices.classList.remove('show');};
 g.hintUntil=19;
 function keys(){
   const a=g.foot;
   const token=(g.train?'train':g.boat?'boat':a?'walk':'drive')+Number(!!g.help)+Number(!!g.job)+g.save.model+Number(!!g.pad);
   if(token!==seenHint){
     seenHint=token;
     hints.innerHTML=g.train?(g.pad?key('RT / LT','加速 / 制动')+key('X','视角')+key('Y','离开'):
        key('W / S','加速 / 制动')+key('C','视角')+key('F','离开')+key('L','轨道')):g.pad?
       key(a?'L':'RT / LT',a?'移动':'油门 / 刹车')+key('B',a?'跳跃':'手刹')+key('Y',g.boat?'上岸':a?'上车':'下车')+key('X','视角')+key('A','互动')+key('≡','地图')+
       (a||g.boat||g.job?'':key('↑','换车')):
       g.boat?key('WASD','驾驶')+key('⇧','加速')+key('空格','减速')+key('E','靠岸')+key('C','视角')+key('M','码头'):(a?key('WASD','移动')+key('⇧','奔跑')+key('空格','跳跃')+key('← →','转身'):key('WASD','驾驶')+key('空格','手刹'))+
       key('F',a?'上车':'下车')+key('C','视角')+key('M','地图')+(!g.job&&!a?key('E',g.save.model===1?'接客':g.save.model===2?'跑腿':'接单')+key('T','换车'):'');
   }
   hints.classList.toggle('off',!g.help&&(g.time>g.hintUntil||Math.abs(m.speed)>10));
   const txt=g.interact||'';
   const label=g.pad?({E:'A',F:'Y','空格':'B'}[g.actionKey]||'A'):g.actionKey||'E';
   if(lastSignal!==txt+label){
      lastSignal=txt+label;prompt.hidden=!txt;hints.hidden=!!txt;
      prompt.replaceChildren();
      const k=document.createElement('kbd');k.textContent=label;prompt.append(k,txt);
   }
 }
 function update(){
   const cab=!g.boat&&!g.foot&&g.view===2;
   hud.hidden=!!g.hide;if(g.hide&&!cab&&!(g.boat&&g.view===2))return;
   const a=g.boat||(g.foot?p:m);
   if(prevSky!==mode.value){
      prevSky=mode.value;
      meter.firstChild.innerHTML=mode.value===2?icon.rain:icon.clear;
      meter.lastChild.textContent=lighting[mode.value].time;
   }
   if(stamp&&stamp<g.time){stamp=0;notices.classList.remove('show');}
   if(!g.touch)keys();
   dial.hidden=g.foot||cab;
   id('miniPanel').hidden=!!g.train&&g.view===0&&!g.touch;
   id('minimap').hidden=(cab||g.boat&&g.view===2)&&!g.touch&&innerWidth/innerHeight>1.29&&Math.abs(g.orbit)<.393;
   id('crosshair').hidden=!(g.foot&&g.view&&!g.train&&!g.ride&&!g.seat&&!g.dining&&!g.elevator);
   if(!g.foot&&!cab){
      const kmh=Math.round(Math.abs(a.speed)*3.6),rpm=Math.round(20*rev(a))/20;
      const token=kmh+' '+rpm+' '+a.gear+' '+(a.brake>.55)+' '+Math.trunc(a.travel/10)+' '+!!g.boat;
      if(token!==prevDial){prevDial=token;speedDial(d,a,kmh,rpm);}
   }
   if(!g.redraw&&g.time-last<.071&&g.time>=last&&g.foot===stood)return;
   g.redraw=false;last=g.time;stood=g.foot;
   const heading=g.train?g.train.azimuth:g.foot?p.yaw:a.heading;
   const place=g.foot?floor.info(p.x,p.z,p.y):m;
   const zoom=(place.ring||place.name?.startsWith('朝天门隧道 ·'))&&!g.boat?(g.foot?4.32:3.07-.816*Math.min(1,Math.abs(m.speed)/26)):g.train?1.17:g.boat?.654-.202*Math.min(1,Math.abs(a.speed)/30):g.foot?2.98:1.212-Math.min(1,Math.abs(m.speed)/36)*.409;
   const aim=g.aim,route=g.train?.preview||g.path;
   drawMap(c,{w,h,x:a.x,z:a.z,yaw:g.foot?heading:g.yaw,scale:zoom,player:a,heading,
     home:g.foot&&!g.train?m:null,aim,route,cars:!g.boat,boat:!!g.boat,foot:g.foot,save:g.save});
   g.mapTime=g.time;
   const spot=g.foot&&!place.ring&&walkingPlace(p);
   const name=g.train?g.train.site.label:g.boat?g.landing?.label||'江岚快艇':g.dock?g.dock.label+'码头':g.ride?'长江索道':g.platform?g.platform.name+'站':g.elevator?.name?.split(' · ').at(-1)||spot?.label||place.name;
   const zone=place.name?.startsWith('朝天门隧道')?'渝中区':place.ring&&!g.boat?'渝中地下':g.train?g.train.site.zone:g.boat?a.z>0&&a.z<277&&a.x<295?'嘉陵江':'长江':g.dock?g.dock.zone:g.ride?'长江':spot?.zone||(!g.foot&&place.type?['','越野 · 泥土','越野 · 草地','越野 · 砂石'][place.type]:'')||region(place.road?.id,place.s);
   g.walkName=name;
   const shown=g.touch&&name?.startsWith('对山立交')?name.replace('立交 · ','往').replace('方向',''):name;
   if(g.seat?.q.scope){
      say(where.querySelector('strong'),focusName(p,g.view)||'会仙楼望远镜');
      say(where.lastChild,g.view?'3.4 ×':'6.9 ×');
   }else{
      say(where.querySelector('strong'),shown);say(where.lastChild,zone);
   }
   nav.hidden=!aim;
   if(aim){
      const dest=route?.guide||aim;
      const v=Math.atan2(dest.x-a.x,dest.z-a.z)-heading;
      nav.firstChild.style.transform='rotate('+v+'rad)';
      const waypoint=route?.next;
      if(waypoint&&waypoint.distance<196){
        const turn=waypoint.turn==='掉头'?'前方择机掉头':distanceLabel(waypoint.distance)+' '+waypoint.turn;
        if(waypoint.distance<62)nav.firstChild.style.transform='rotate('+waypoint.change+'rad)';
        say(nav.lastChild,turn+' · '+waypoint.name);
      }else say(nav.lastChild,(aim.label||'目的地')+'  ·  '+distanceLabel(route?.distance??metres(aim.x-a.x,aim.z-a.z)));
   }
   const q=g.missionText;
   task.hidden=!q;
   if(q){
      say(task.querySelector('b'),q.title);say(task.querySelector('span'),q.info);say(task.lastChild,q.hint||'');
      task.classList.toggle('rush',!!q.rush);
   }
 }
 return {notice,update,mini};
}
