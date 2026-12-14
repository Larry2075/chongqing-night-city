import {showSection} from './map-section.js';
import {dropBackdrop} from './map-relief.js';
import {railTrips,linePreview} from './metro-trip.js';
import {clearing,trails} from './offroad.js';
import {drawMap,sites,pins,mapBounds,distanceLabel,region} from './city-map.js';
import {ports} from './harbours.js';
import {routeWater} from './water-directions.js';
import {sampleCount,stalls} from './stalls.js';
import {visits} from './visits.js';
import {jobs,formatTime,persist,unlock,planPath,canSave} from './contract.js';
import {icon} from './dashboard.js';
import {clamp,metres,spawnPoint} from './ground.js';
import {lighting,mode,setTime} from './sun.js';
import {finishes} from './enamel.js';
import {routes,roadAt,streetName} from './scenic-roads.js';

const el=n=>document.getElementById(n);
const logo=`<svg width="44" height="32" viewBox="0 0 80 56" fill="none"><path d="m1 48 23-39 7 12-10 17h7L48 3l26 45H44l6-10h6l-8-14-14 24z" fill="currentColor"/></svg>`;
const controls=[
  ['X 或 M → 越野','选江滩、山脊、入口或任意空地'],['W / S','油门、刹车与倒车'],['A / D','左右转向'],['Shift','全力加速或奔跑'],['空格','手刹或跳跃'],
  ['L 或 M → 轨道','驾驶列车，C 切换视角，F 离开'],['F','停车后上下车'],['E','接单、交付、品尝、乘电梯或索道'],['M → 快艇','选码头出发，减速后按 E 靠岸'],['C','切换视角'],['拖动鼠标','环顾或调整步行方向'],['← → / I K','步行时转身、抬头与低头'],
  ['滚轮','拉近或拉远跟车距离'],['B','按住回望'],['G','按喇叭'],['T','停稳后切换跑车、出租车或摩托'],['R','脱困或重试任务'],
  ['N','切换时段与天气'],['H','隐藏与显示界面'],['M / Esc','地图与暂停'],['V','声音开关'],
  ['Q / E','在菜单切换分页，方向键选择'],
  ['手柄','RT / LT 驾驶，左摇杆移动，右摇杆环顾'],
  ['A / B','互动或确认，制动、跳跃或返回'],
  ['X / Y','切换视角、上下车'],
  ['↑ ↓ →','换车、复位、时段'],
  ['菜单键','打开地图，LB / RB 翻页']
];
const tabs=['地图','任务','车库','设置'];
const button=(id,title,style='')=>`<button type="button" class="${style}" data-do="${id}">${title}</button>`;
function toggleRow(label,key,choices,active){
 return `<div class="setting"><strong>${label}</strong><div class="choices">${choices.map(([n,t])=>button(key+'-'+n,t,n===active?'selected':'')).join('')}</div></div>`;
}
const tag=(id,label,hot)=>`<button class="mapdot${hot?' focus':''}" data-do="site-${id}" aria-label="${label}"><span>${icon.pin}</span><b>${label}</b></button>`;
export function menu({g,m,floor,excursions,person,mission,metro,sea,car,preview,refresh,pause,action}){
 const root=el('overlay'),profile=g.save;
 root.setAttribute('role','dialog');root.setAttribute('aria-label','游戏已暂停');root.setAttribute('aria-modal','true');
 let active=0,selected=0,selectedJob,garage=.69,zoom=1,mx=mapBounds.x,mz=mapBounds.z,custom,pt,viewScale=1;
 let fitPoints=true,modeIndex=0,pickList=sites,routePreview=null;
 const panel=()=>el('menuBody');
 function scope(k){
   modeIndex=k;fitPoints=true;pickList=k===0?sites:k===1?visits.filter(v=>!v.cable):k===2?visits.filter(v=>v.cable):k===4?excursions:k===5?railTrips:ports;
   custom=null;selected=nearby();
   zoom=k===0?1:k===1?1.618:k===2?2.164:1.217;
   mx=k===0?mapBounds.x:k===1?208:k===2?319:191;mz=k===0?mapBounds.z:k===1?-47:k===2?-255:82;
 }
 function nearby(list=pickList){
    let d=Infinity,index=0;
    const p=g.boat||(g.foot?person:m);
    for(let j=0;j<list.length;j++){
      const b=list[j],l=(p.x-b.x)**2+(p.z-b.z)**2+3*(p.y-b.y)**2;
      if(l<d){d=l;index=j;}
    }
    return index;
 }
 function close(){
   if(root.hidden)return;
   clearMap();routePreview=null;root.hidden=true;root.replaceChildren();
   g.redraw=true;g.hideBeforeMenu=undefined;pause(false);
 }
 function open(tab=0,group){
   if(!root.hidden){close();return;}
   pause(true);selectedJob=null;
   g.hideBeforeMenu=g.hide;scope(group??(g.train?5:g.boat||g.dock?3:g.ride||g.platform?2:g.foot&&!g.job?1:g.job?.def.rough||m.type?4:0));
   if(modeIndex===5&&g.train)selected=g.train.site.id;
   if(modeIndex===4&&g.aim?.rough)custom=g.aim;
   if(modeIndex===3&&g.boat&&g.aim?.port)selected=g.aim.port.i;
   if(modeIndex===3&&g.boat&&g.job?.def.sea)custom=g.aim;
   if(!modeIndex){
     selected=sites[g.job?.def.index]?g.job.def.index:nearby();
     if(g.aim){fitPoints=false;custom=g.aim;mx=(m.x+custom.x)*.5;mz=(m.z+custom.z)*.5;
       zoom=clamp(905/(Math.max(130,Math.abs(m.x-custom.x),.85*Math.abs(m.z-custom.z))+121),.86,4.3);
     }
   }
   garage=.69;
   root.hidden=false;
   root.innerHTML=`<div class="menuInner"><header><div class="brand">${logo}<b>重庆街头</b></div>
     <div id="sections">${tabs.map((t,i)=>button('tab-'+i,t)).join('')}</div>
     <div id="points"><i>${icon.star}</i>${profile.points} <small>积分</small></div>
     ${button('exit','继续游戏 <kbd>Esc</kbd>','backgame')}</header>
     <div id="menuBody"></div></div>`;
   switchTab(tab);
   el('sections').children[tab].focus({preventScroll:true});
 }
 function updateMap(){
   if(active!==0||!el('mapDraw'))return;
   const map=el('mapDraw'),w=map.clientWidth,h=map.clientHeight;
   if(w*h===0)return;
   const ratio=Math.min(1.54,devicePixelRatio,Math.sqrt(1810000/(w*h)));
   const W=Math.round(w*ratio),H=Math.round(h*ratio);
   if(map.width!==W||map.height!==H){map.width=W;map.height=H;}
   const c=map.getContext('2d',{alpha:false});
   c.setTransform(W/w,0,0,H/h,0,0);
   const factor=Math.min((w-74)/1120,(h-32)/(modeIndex===0?1820:1550));
   const small=w<681||h<470,step=small?19:25;
   const filter=map.parentNode.querySelector('.mapFilter'),tools=map.parentNode.querySelector('.zoomKeys');
   const bounds=n=>[n.offsetLeft-4,n.offsetTop-4,n.offsetLeft+n.offsetWidth+4,n.offsetTop+n.offsetHeight+4];
   const f=bounds(filter),keys=bounds(tools);
   if(fitPoints){
     const xs=pickList.map(p=>p.x),zs=pickList.map(p=>p.z);
     const west=Math.min(...xs),east=Math.max(...xs),north=Math.max(...zs),south=Math.min(...zs);
     const a=step*.97,b=Math.min(Math.max(23,h*.079),42);
     const top=f[3]+a,bottom=b+.5*step,right=Math.max(a,w-keys[0]+a);
     const k=Math.max(.054,Math.min((w-a-right)/Math.max(1,east-west),
       (h-top-bottom)/Math.max(1,north-south),modeIndex===0?1*factor:modeIndex===2?2.61*factor:1.72*factor));
     mx=.5*(east+west+(right-a)/k);
     mz=.5*(south+north+(top-bottom)/k);
     zoom=k/factor;
   }
   const l=viewScale=zoom*factor;
   const p=g.boat||(g.foot?person:m);
   pt=drawMap(c,{w,h,x:mx,z:mz,scale:l,player:p,heading:g.foot?p.yaw:p.heading,boat:!!g.boat,harbours:modeIndex===3,aim:custom||pickList[selected],home:g.foot?m:null,route:routePreview,full:true,cable:modeIndex===2,save:profile});

   const nodes=el('markers').children;
   const anchors=pickList.map(s=>pt(s.x,s.z));
   // Tiny harbour and old-town gaps can be smaller than a finger. Push the
   // keys apart just enough to be selectable. A leader keeps the precise
   // geographic target visible and changing selection never moves the keys.
   const crowded=step+(small?9:11);
   for(let pass=0;pass<36;pass++){
     let settled=true;
     for(let i=0;i<anchors.length;i++){
       const a=anchors[i];
       if(fitPoints){
         a[0]=clamp(a[0],step*.65,w-step*.65);
         a[1]=clamp(a[1],a[0]<f[2]+step*.61?f[3]+step*.66:step*.66,h-step*.66);
         if(a[1]>keys[1]-step*.66)a[0]=Math.min(a[0],keys[0]-step*.66);
       }
       for(let j=i+1;j<anchors.length;j++){
         const b=anchors[j],dx=a[0]-b[0],dy=a[1]-b[1],d=Math.hypot(dx,dy);
         if(d>=crowded-.03)continue;
         const v=.501*(crowded-d)/(d||1),u=v*(d?dx:1),r=v*dy;
         a[0]+=u;a[1]+=r;b[0]-=u;b[1]-=r;settled=false;
       }
     }
     if(settled)break;
   }
   c.lineWidth=1.57;c.strokeStyle='#e2eee7cd';c.fillStyle='#c7ded8';
   for(let i=0;i<anchors.length;i++){
     const [x,y]=pt(pickList[i].x,pickList[i].z),[a,b]=anchors[i];
     if(Math.hypot(x-a,y-b)<step*.58)continue;
     c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke();
     c.beginPath();c.arc(x,y,2.39,0,Math.PI*2);c.fill();
   }
   const busy=anchors.map(([x,y])=>[x-step*.56,y-step*.56,x+step*.56,y+step*.56]);busy.push(f,keys);
   function overlap([x,y,b,d],[i,j,m,n]){
      return Math.max(0,Math.min(b,m)-Math.max(x,i))*Math.max(0,Math.min(d,n)-Math.max(y,j));
   }
   const order=[selected,...pickList.map((s,i)=>i).filter(i=>i!==selected)];
   for(const j of order){
     const n=nodes[j],a=pickList[j],[x,y]=anchors[j];
     n.style.left=x+'px';n.style.top=y+'px';
     n.setAttribute('aria-pressed',String(!custom&&selected===j));
     n.hidden=x<-9||y<0||x>w||y>h+9;
     n.classList.toggle('focus',!custom&&selected===j);
     if(n.hidden)continue;
     const b=n.lastElementChild,len=(small?11:13)*a.label.length+14;
     let best=Infinity,chosen;
     for(let side of [j===8||j===9||j===2?-1:1,j===8||j===9||j===2?1:-1])for(const offset of [0,-.51,.51,-1,1,-1.5,1.5,-2,2,-2.6,2.6]){
       const u=x+(side>0?step*.66:-step*.66-len),v=y+offset*step-step*.475;
       const rect=[u,v,u+len,v+step*.95];
       let penalty=Math.abs(offset)*3+(u<2||v<2||u+len>w-1||v+step>h-3?1500:0);
       for(const area of busy)penalty+=overlap(rect,area);
       if(penalty<best){best=penalty;chosen=rect;}
     }
     const [left,top]=chosen;
     b.style.left=left-x+step*.5+'px';b.style.top=top-y+step*.5+'px';
     b.hidden=(best>51||Math.abs(y-top-step*.475)>step*1.55)&&selected!==j;
     if(!b.hidden&&Math.abs(y-top-step*.475)>step*.81){
       c.strokeStyle=j===selected?'#68ffde':'#cbd6db88';c.lineWidth=1.25;c.beginPath();c.moveTo(x,y);
       c.lineTo(left+(x<left?1:len-4),top+step*.48);c.stroke();
     }
     if(!b.hidden)busy.push(chosen);
   }
   const scaleLength=100*.35*l;
   const unit=scaleLength<26?5:scaleLength>104?.5:1;
   el('scale').style.width=scaleLength*unit+'px';el('scale').textContent=100*unit+' m';
 }
 function clearMap(){
   dropBackdrop();
   const a=el('mapDraw');if(a)a.width=a.height=0;
 }
 function siteCaption(){
   if(active!==0||!el('mapSide'))return;
   const s=custom||pickList[selected],p=g.boat||(g.foot?person:m);
   const def=jobs[selected],target=s.park&&!g.foot?s.parking:s;
   const following=!!custom&&custom===g.aim;
   const course=g.boat&&(s.wharf||s.water?s:sea.closePier(s));
   routePreview=s.rail?linePreview(s.id):course?routeWater(p,course):following?g.path||planPath(p,target,m,g.foot):planPath(p,target,m,g.foot);
   const km=distanceLabel(routePreview.distance);
   const caption=s.rail?'区间':routePreview.water?'水路':routePreview.walking?'步行':routePreview.direct?'直线':s.park?'驾车至附近':'沿路';
   const path=g.job?button('retry','重试任务')+button('cancel','结束任务','danger'):g.aim?button('cancel','取消导航'):'';
   el('mapSide').innerHTML=`<div class="mapDesc">
     <div class="overline">${icon.pin} ${s.zone||region(s.road?.id,s.s)}　·　${caption} ${km}</div>
     <h2>${s.label}</h2>
     ${custom?'':`<p>${s.food?'尝过 '+sampleCount(profile.snacks)+' / '+stalls.length+'　·　靠近摊位按 E':s.description||def.name+'　/　'+def.kind}</p>`}
     <div class="btnPair">${s.rail?button('outbound','往'+s.to.replace('方向',''),'cta')+button('inbound','往'+s.from.replace('方向','')):following?button('exit','继续行程','cta')+button('center','定位玩家'):button('fly',s.rough?'从这里出发':s.wharf?'驾驶快艇':s.cable?'进入站台':s.park?'在此步行':'前往这里','cta')+button('nav',g.boat?s.wharf?'水路导航':'驶向附近码头':'导航标记')}</div>
     ${s.id==='hongya'&&!custom?`<div class="btnPair">${button('ring','洪崖门入口')+button('lap','地下环道赛')}</div>`:''}
     ${s.id==='arch'&&!custom?`<div class="btnPair">${button('lower','下层往南岸')+button('northbound','下层往江北')}</div>`:''}
     ${(s.id==='hongya'||s.id==='marina')&&!custom?`<div class="btnPair">${button('changbin','隧道往长滨路')+button('jiabin','隧道往嘉滨路')}</div>`:''}
     ${g.job&&!following?'<small>切换地点或导航将结束当前任务</small>':''}
     </div>
     <div id="mapGrade"></div>
     <div class="here">
       <div class="overline">${icon.wheel} ${g.job?'进行中':'当前位置'}</div>
       <h3>${g.job?.def.name||(g.train?g.train.site.label:g.boat?'江岚快艇':g.ride?'长江索道':g.foot?g.walkName:m.name)}</h3>
       ${path?'<div class="btnPair">'+path+'</div>':button('center','定位玩家')}
     </div>
     <div class="stats"><span>城市足迹 <b>${profile.seen.length} / ${pins.length}</b></span>
       <span>任务完成 <b>${jobs.filter(x=>profile.records[x.id]).length} / ${jobs.length}</b></span></div>`;
   showSection(el('mapGrade'),el('mapSpot'),routePreview,s,floor.district.soil,(x,z)=>pt(x,z));
 }
 function mapTab(){
   panel().innerHTML=`<div id="mapSide" class="scroller" aria-live="polite"></div>
     <div class="mapViewport">
     <canvas id="mapDraw" aria-label="重庆两江地图，可点击主路设置位置"></canvas>
     <i id="mapSpot" hidden></i>
     <div id="markers">${pickList.map((s,i)=>tag(i,s.label,i===selected)).join('')}</div>
     <div class="mapFilter">${['驾车','步行','长江索道','快艇','越野','轨道'].map((name,i)=>button('group-'+i,name,i===modeIndex?'selected':'')).join('')}</div>
     <div class="zoomKeys">${button('center','◎')+button('plus','＋')+button('minus','−')+button('fit',icon.map)}</div>
     <div id="scale"></div><div class="mapNote">${modeIndex===5?'选行车方向　·　W 发车　·　C 换视角':modeIndex===4?'选入口或点空地出发　·　按 R 脱困':modeIndex===3?'点选码头驾驶快艇　·　减速后按 E 靠岸':modeIndex===2?'选站后进入站台，按 E 乘坐':modeIndex===1?'点选步行地标':'点选起点或主路　·　拖动和缩放地图'}</div>
     <small class="osm">© OpenStreetMap contributors</small></div>`;
   siteCaption();updateMap();
   const a=el('mapDraw'),pad=a.parentNode,fingers=new Map();
   // A pinch leaves the world location between the fingers fixed. Rebase
   // when either finger lifts so the remaining finger can continue to pan.
   let drag,swipe=false;
   function contact(){
     const [u,v=u]=fingers.values(),r=a.getBoundingClientRect();
     return {x:(u.x+v.x-r.width)*.5-r.left,y:(u.y+v.y-r.height)*.5-r.top,
       gap:Math.max(2,Math.hypot(v.x-u.x,v.y-u.y))};
   }
   function origin(){
     if(!fingers.size){drag=null;return;}
     drag={...contact(),mx,mz,zoom,viewScale};
   }
   pad.onpointerdown=e=>{
     const label=e.target.closest('.mapdot');
     if(e.target!==a&&!label||fingers.size===2)return;
     swipe=fingers.size>0;
     fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
     (label||a).setPointerCapture(e.pointerId);origin();
   };
   pad.onpointermove=e=>{
     const p=fingers.get(e.pointerId);
     if(!p)return;
     p.x=e.clientX;p.y=e.clientY;
     const {x,y,gap}=contact();
     if(!swipe&&Math.hypot(x-drag.x,y-drag.y)<5)return;
     swipe=true;fitPoints=false;
     if(fingers.size===2)zoom=clamp(drag.zoom*gap/drag.gap,.78,11);
     const scale=drag.viewScale*zoom/drag.zoom;
     mx=clamp(drag.mx+drag.x/drag.viewScale-x/scale,-650,1100);
     mz=clamp(drag.mz-drag.y/drag.viewScale+y/scale,-520,1450);
     updateMap();
   };
   pad.addEventListener('click',e=>{
     if(swipe&&e.detail&&e.target.closest('.mapdot'))e.stopPropagation();
   },true);
   pad.onpointerup=e=>{
     if(!fingers.delete(e.pointerId))return;
     origin();
     if(!swipe&&e.target===a){
       const r=a.getBoundingClientRect();
       const x=mx+(e.clientX-r.left-r.width*.5)/viewScale,z=mz-(e.clientY-r.top-r.height*.5)/viewScale;
       if(modeIndex===4){
         const point=clearing(floor,x,z,m.heading);
         if(point){custom=point;siteCaption();updateMap();}
         else el('mapSide').querySelector('.overline').textContent='此处无法停车，请选平缓空地';
         return;
       }
       let pick,d=1e10;
       for(const road of Object.values(routes)){
         const s=clamp(road.nearest(x,z),1,road.length-1),q=road.sample(s);
         const dist=Math.hypot(x-q.x,z-q.z);
         if(dist<d){pick={road,s};d=dist;}
       }
       if(modeIndex===0&&d*viewScale<43){
         const {road,s}=pick;
         const base=sites.findIndex(site=>site.road===road),side=road.loop?.49:road.widthAt(s)*.323;
         custom={...spawnPoint(sites[base]?.id||road.id,s,side,1),label:streetName(road,s),off:side};
         siteCaption();updateMap();
       }
     }
   };
   pad.onpointercancel=pad.onlostpointercapture=e=>{
     if(fingers.delete(e.pointerId))origin();
   };
   pad.onwheel=e=>{
     const rect=a.getBoundingClientRect(),dx=(e.clientX-rect.left-rect.width*.5)/viewScale,dz=(e.clientY-rect.top-rect.height*.5)/viewScale;
     fitPoints=false;const k=clamp(zoom*Math.exp(-e.deltaY*.0025),.78,11);
     mx=clamp(mx+dx*(1-zoom/k),-650,1100);mz=clamp(mz-dz*(1-zoom/k),-520,1450);zoom=k;updateMap();e.preventDefault();
   };
 }
 function jobCard(){
   const j=jobs[selectedJob],record=profile.records[j.id];
   el('jobInfo').innerHTML=`<div class="overline">${icon.parcel} ${j.kind}　/　${j.area}</div>
      <h2>${j.name}</h2><p>${j.intro}</p>
      <div class="recordGrid">
      <div><span>路线</span><b>${distanceLabel(j.length)}</b></div><div><span>三星目标</span><b>${formatTime(j.goal)}</b></div>
      <div><span>个人最佳</span><b>${record?formatTime(record.best):'—'}</b></div>
      </div>
      <p class="jobtip">${j.circuit?'青色灯带为主环。看到洪崖门路牌后向右驶入橙色支洞，误入岔路可按 R 重试。':j.rough?'按 W 起步，走哪条线都可以。坡顶收油，按 R 重新起跑。':j.sea?'按 W 起航，按 Shift 加速。转向有惯性，进入浮标前提前收油。':j.drop?'驶入金色标记并刹停，按 F 下车，走到顾客身边按 E 交付。':'通过薄荷绿色检查点，在金色终点冲线。按 Shift 全力加速，按空格拉手刹。'}</p>
      ${button('start',g.job?.def===j?'重新开始':'前往起点并开始','cta')}
      ${g.job?button('cancel','放弃当前任务','danger'):''}`;
   const list=el('jobsList');
   Array.from(list.children).forEach((n,i)=>n.classList.toggle('selected',i===selectedJob));
   list.children[selectedJob].scrollIntoView({block:'nearest',inline:'nearest'});
 }
 function jobTab(){
   // Job indices include a water race and have no one-to-one relationship
   // to walking stops, boat piers or a custom map destination.
   selectedJob??=g.job?.def.index??(g.boat?jobs.findIndex(j=>j.sea):modeIndex===0?selected:modeIndex===4&&trails[selected]?trails[selected].index:nearby(sites));
   panel().innerHTML=`<div id="jobsList" class="scroller">${jobs.map((j,i)=>{
     const r=profile.records[j.id];return button('job-'+i,`<i>${('0'+(i+1)).slice(-2)}</i><b>${j.name}</b><small>${r?'★'.repeat(r.stars):j.kind}</small>`);
   }).join('')}</div><div id="jobInfo" class="scroller" aria-live="polite"></div>`;
   jobCard();
 }
 function garageTab(){
   const f=profile.finish,cab=profile.model===1,bike=profile.model===2;
   const paint=finishes.map((color,i)=>{
      const lock=profile.points<unlock[i];
      return `<button data-do="paint-${i}" aria-label="${color.name}" class="swatch ${f===i?'selected':''}" ${lock?'disabled':''} style="--paint:${color.color}"><i></i><span>${lock?unlock[i]+' 分':color.name}</span></button>`;
   }).join('');
   const desc=['循迹更稳，适合日常穿街。','提升加速性能，出弯反应更快。','后轮更容易滑动，适合练习甩尾。'];
   panel().innerHTML=`<div class="workshop scroller">
      <div class="overline">${icon.wheel}　${cab?'四门轿车　/　营运':bike?'街车　/　双缸':'双门跑车　/　后驱'}</div>
      <h2>${cab?'山城出租':bike?'雾行 RS':'岚影 GT'}</h2>
      ${g.job?.cab||g.job?.errand?'<p>结束订单后可换车。</p>':toggleRow('车型','model',[[0,'跑车'],[1,'出租车'],[2,'摩托']],profile.model)}
      ${cab?`<div class="taxiRecord"><span>接送 <b>${profile.rides} 趟</b></span><span>车费 <b>¥ ${profile.fare}</b></span></div>`:`<div class="paintset">${paint}</div>`}
      ${toggleRow('操控','tune',[[0,'街道'],[1,'运动'],[2,bike?'滑胎':'漂移']],profile.tune)}
      <p>${desc[profile.tune]}  ${cab?'按 E 接客，在标记处停稳。平顺驾驶可以获得更多积分。':bike?'按 E 接跑腿单，靠边取件，下车交付。已送达 '+profile.parcels+' 单。':'完成任务、收集足迹可解锁车漆。'}</p>
      ${button('exit','返回街头','cta')}</div>
      <div class="garageTurn">${button('turnLeft','‹')}<span>${cab?'山城黄':finishes[f].name}</span>${button('turnRight','›')}</div>`;
   preview(garage);
 }
 function settings(){
   panel().innerHTML=`<div class="preferences scroller"><div class="overline">游戏设置</div><h2>画面与声音</h2>
     ${toggleRow('时段','sky',lighting.map((s,i)=>[i,s.name]),mode.value)}
     ${toggleRow('画质','quality',[[1,'省内存'],[0,'均衡'],[2,'精细']],profile.quality)}
     ${toggleRow('声音','audio',[[0,'关闭'],[1,'开启']],Number(profile.audio))}
     ${toggleRow('界面','visible',[[0,'隐藏'],[1,'显示']],Number(!g.hide))}
     <div class="btnPair">${button('full',document.fullscreenElement?'退出全屏':'全屏游戏')}${button('reset',g.boat?'返回出发码头':g.foot?'回到车上':'车辆复位')}</div>
     <details><summary>地图与素材来源</summary><pre id="legal"></pre></details>
     <p class="smallcopy">${canSave?'本地保存成绩与偏好。':'浏览器存储不可用，进度只保留到本次结束。'}地形、街景与部分道路坡度为游戏近似。</p>
     </div><div id="keys" class="scroller"><div class="overline">操作指南</div><h2>玩转山城</h2>
     ${controls.map(([t,n])=>`<div><kbd>${t}</kbd><span>${n}</span></div>`).join('')}
     </div>`;
   el('legal').textContent=el('copyright').content.textContent;
 }
 function switchTab(i){
   clearMap();active=i;
   Array.from(el('sections').children).forEach((n,j)=>n.classList.toggle('selected',i===j));
   root.dataset.tab=i;
   if(i!==2)refresh();
   [mapTab,jobTab,garageTab,settings][i]();
 }
 function handle(code){
    const [name,n]=code.split('-'),k=Number(n);
    if(name==='exit')return close();
    if(name==='tab')return switchTab(k);
    if(name==='group'){clearMap();scope(k);mapTab();return;}
    if(name==='site'){custom=null;selected=k;siteCaption();updateMap();return;}
    if(name==='job'){selectedJob=k;jobCard();return;}
    if(name==='plus'||name==='minus'){fitPoints=false;zoom=clamp(zoom*(name==='plus'?1.38:.725),.78,11);updateMap();return;}
    if(name==='center'||name==='fit'){
      fitPoints=name==='fit';const p=name==='fit'?mapBounds:g.boat||(g.foot?person:m);
      mx=p.x;mz=p.z;zoom=name==='fit'?1:Math.max(zoom,2.3);updateMap();return;
    }
    if(name==='outbound'||name==='inbound'){
       metro.start(pickList[selected],name==='inbound');close();return;
    }
    if(name==='ring'||name==='lap'){
      if(name==='lap')mission.begin(jobs.find(j=>j.circuit),true);
      else mission.warp('ring');
      close();
      if(name==='ring')g.notice('洪崖门入口','按 W 沿右侧入口驶入　·　按 E 开始回环赛',3.63);
      return;
    }
    if(name==='lower'||name==='northbound'){
      const north=name==='northbound';
      mission.warp(north?'lowerBack':'lower');close();
      g.notice('朝天门大桥下层',north?'由谦泰路上桥　·　经对山隧道驶入江北':'按 W 自由驾驶　·　按 E 开始穿山过江',3.28);
      return;
    }
    if(name==='jiabin'||name==='changbin'){
      const j=jobs.find(q=>q.id===name);
      mission.warp(name);close();
      g.notice('朝天门隧道 · '+j.to,'按 W 自由驾驶　·　按 E 开始'+j.name,3.28);
      return;
    }
    if(name==='fly'){
      const p=custom||pickList[selected];
      if(p.rough)mission.warp(p);else if(p.wharf)sea.start(p,true);else if(p.park)mission.visit(p);else if(custom)mission.warp(p.id,p.s,p.off,1);else mission.warp(p.id);
      close();g.notice(p.wharf?p.label+'码头':p.label,p.wharf?'按 W 起航　·　按 M 导航　·　按 E 靠岸':p.cable?'按 E 乘车　·　拖动环顾':p.description||region(p.road?.id,p.s),1.95);return;
    }
    if(name==='nav'){
       if(g.train)metro.exit();
       const p=custom||pickList[selected];
       if(g.boat)sea.navigate(p.wharf?p:sea.closePier(p));
       else if(p.park&&!g.foot)mission.waypoint({...p.parking,label:p.label+'附近',walkTarget:p});
       else mission.waypoint(p);
       close();return;
    }
    if(name==='start'){mission.begin(jobs[selectedJob],true);close();return;}
    if(name==='cancel'){mission.clear();close();return;}
    if(name==='retry'){mission.restart();close();return;}
    if(name==='turnLeft'||name==='turnRight'){garage+=(name==='turnLeft'?-.59:.59);preview(garage);return;}
    if(name==='paint'||name==='tune'||name==='model'){
       if(name==='model'&&!g.job?.cab&&!g.job?.errand){profile.model=k;car.choose(k);g.hintUntil=g.time+8;}
       if(name==='paint'&&profile.points>=unlock[k]){profile.finish=k;car.paint(finishes[k].color);}
       if(name==='tune')profile.tune=k;
       persist(profile);garageTab();return;
    }
    if(name==='reset'){mission.clear();close();action('KeyR');return;}
    if(name==='sky'){profile.sky=k;setTime(k);}
    if(name==='audio'){profile.audio=!!k;}
    if(name==='quality')profile.quality=k;
    if(name==='visible')g.hide=!k;
    if(name==='full'){
       try{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{});}catch{}
    }
    persist(profile);refresh();settings();
 }
 root.onclick=e=>{const t=e.target.closest('[data-do]');if(t)handle(t.dataset.do)};
 function resize(){if(root.hidden)return;if(active===2)preview(garage);else{refresh();if(active===0)updateMap();}}
 window.addEventListener('resize',resize);
 document.addEventListener('fullscreenchange',()=>{if(active===3&&!root.hidden)settings()});
 // Stable control order across portrait/landscape and rebuilt DOM nodes.
 function command(code){
   if(root.hidden)return false;
   if(code==='Escape'||code==='KeyM'){close();return true;}
   const find=q=>root.querySelector(q);
   const focus=e=>{
     if(!e)return;
     e.focus({preventScroll:true});
     const box=e.closest('.scroller');
     if(box){
       const r=e.getBoundingClientRect(),b=box.getBoundingClientRect();
       if(r.top<b.top)box.scrollTop-=b.top-r.top+5;
       if(r.bottom>b.bottom)box.scrollTop+=r.bottom-b.bottom+5;
     }
   };
   const header=()=>el('sections').children[active];
   function turn(n){switchTab((n+4)%4);focus(header());}
   if(code==='KeyQ'||code==='KeyE'){turn(active+(code==='KeyQ'?-1:1));return true;}
   const current=document.activeElement;
   const inHeader=current?.closest('#sections');
   if(code==='Enter'||code==='Space'){
     if(inHeader&&current===header())return command('ArrowDown');
     if(!root.contains(current)){focus(header());return true;}
     const id=current.dataset.do;
     current.click();
     if(!root.hidden){
        if(id?.startsWith('job-'))focus(find('[data-do="start"]'));
        else if(id?.startsWith('site-'))focus(find('#mapSide .cta'));
        else if(id?.startsWith('group-'))focus(find('.mapdot.focus'));
        else if(!current.isConnected)focus(id&&find('[data-do="'+id+'"]')||header());
     }
     return true;
   }
   if(!code.startsWith('Arrow'))return false;
   const horizontal=code==='ArrowLeft'||code==='ArrowRight';
   const step=code==='ArrowUp'||code==='ArrowLeft'?-1:1;
   if(horizontal&&inHeader){turn(active+step);return true;}
   const rows=[[header()]];
   function row(sel){
      const options=Array.from(root.querySelectorAll(sel)).filter(e=>!e.disabled&&!e.hidden&&e.getClientRects().length);
      if(options.length)rows.push(options);
   }
   if(active===0){
     row('.mapFilter button');row('.mapdot');row('.mapDesc button');row('.here button');row('.zoomKeys button');
   }else if(active===1){
     row('#jobsList button');row('#jobInfo button');
   }else{
     for(const group of panel().querySelectorAll('.choices,.paintset,.garageTurn,.btnPair')){
       const choices=Array.from(group.querySelectorAll('button:not(:disabled)'));
       if(choices.length)rows.push(choices);
     }
     row('.workshop .cta,details summary');
   }
   row('header .backgame');
   let i=rows.findIndex(r=>r.includes(current));
   if(i<0)i=0;
   let r=rows[i],j=r.indexOf(current);
   const list=active===1&&i===1;
   if(horizontal&&r.length>1&&!list||list&&!horizontal&&j+step>=0&&j+step<r.length){
      const next=r[(j+step+r.length)%r.length];
      if(next.matches('.mapdot,#jobsList button'))next.click();
      focus(next);
   }else{
      r=rows[(i+step+rows.length)%rows.length];
      focus(r.find(e=>e.matches('.selected,.focus'))||r[0]);
   }
   return true;
 }
 function keyboard(ev){
   if(root.hidden)return false;
   if((!ev.repeat||ev.code.startsWith('Arrow'))&&command(ev.code))ev.preventDefault();
   return true;
 }
 return {open,close,keyboard,command,get active(){return root.hidden?-1:active}};
}
