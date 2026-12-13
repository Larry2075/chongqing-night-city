import {coreHeight, EYE_HEIGHT, BODY_RADIUS, WATER_DATUM, UNIT} from '../data/site-survey.js';
import * as THREE from 'three';
import {square} from './central-grade.js';
import {routes} from './scenic-roads.js';
import {ropeCamera} from './rope-route.js';
import {cliffWalk} from './jiabin.js';
import {bankAngle,onBank,jiabinZ} from './bank.js';
import {terrainHeight} from './geography.js';
import { districtBounds } from './district.js';
import { riverLocations } from './rivers.js';
import { riverArea, qiansimenX } from './river-route.js';
import {frontageViews} from './waterfront.js';

const yellow=routes.crossing.sample(254,4.613);
const stair=cliffWalk();
// Approach the turn from a few steps above. The view opens to Qiansimen.
const [stepX,stepY,stepZ]=stair[10].map((n,i)=>n+(stair[9][i]-n)*.142);
const stepAngle=Math.atan2(stepX-stair[9][0],stepZ-stair[9][2]);
export const locations = {
  jiefang:{label:'解放碑 · 十字金街',description:'民族路口 · 步行至八一路可上车',x:-53.39,y:square.level+.058,z:-176.44,yaw:.608,pitch:.247,mode:'walk',fov:51},
  huang:{label:'黄花园大桥',description:'东望千厮门、洪崖洞和江北嘴',x:yellow.x,y:yellow.y+.076,z:yellow.z,yaw:-1.08,pitch:-.061,mode:'walk',fov:53},
  cable:{label:'长江索道 · 跨江随行',description:'新华路 ⇄ 上新街 · 拖动转头，移动离开索道',...ropeCamera(0),mode:'fly',fov:51},
  basin:{label:'朝天门 · 两江交汇',description:'左侧长江 · 右侧嘉陵江 · 向西南看渝中半岛',x:584,y:186,z:444,yaw:.7501,pitch:-.2274,mode:'fly',fov:50},
  relief:{label:'渝中半岛 · 山脊与江岸',description:'顺半岛看朝天门、嘉陵江与长江的汇流',x:408,y:380,z:463,yaw:.4944,pitch:-.7314,mode:'fly',fov:59},
  eastHill:{label:'南岸上空 · 山城远眺',description:'隔江看东水门、解放碑与江北嘴',x:889,y:251,z:22,yaw:1.63,pitch:-.2539,mode:'fly',fov:36},
  cascade:{label:'洪崖滴翠 · 嘉滨路',description:'临江仰望吊脚楼与崖间落水',x:-36,y:coreHeight(2.28),z:10.8,yaw:-.4008,pitch:.2638,mode:'walk',fov:66},
  stairs:{label:'戴家巷 · 崖壁步道',description:'上行通向老街 · 下行到嘉滨路',x:stepX,y:stepY,z:stepZ,yaw:stepAngle,pitch:-.064,mode:'walk',fov:70},
  river:{x:-12,y:2.28,z:13.07,yaw:-.27,pitch:.21,mode:'walk'},
  alley:{x:-86.35,y:26.06,z:-45.05,yaw:-2.82,pitch:.071,mode:'walk',fov:54},
  cats:{x:-60.26,y:26.06,z:-39.97,yaw:-2.704,pitch:.168,mode:'walk',fov:63},
  upper:{x:-8.5,y:26.06,z:-27.8,yaw:Math.PI-.09,pitch:.179,mode:'walk',fov:62},
  hongyaShop:{label:'洪崖洞 · 临江门头',description:'石拱、横竖招牌与木构廊檐',x:13.8,y:coreHeight(7.57)+1.2,z:10.7,yaw:0,pitch:.13,mode:'fly',fov:65},
  terrace:{x:-10.7,y:7.57,z:6.56,yaw:-.53,pitch:.16,mode:'walk'},
  bridge:{x:qiansimenX(78)-3.12,y:27.25,z:78,yaw:.115,pitch:-.052,mode:'walk'},
  sky:{x:-46,y:86,z:115,yaw:-.41,pitch:-.27,mode:'fly'},
  city:{label:'两江沿岸 · 全域建筑',description:'卫星影像轮廓与地图建筑覆盖',x:-270,y:210,z:520,yaw:-.858,pitch:-.33,mode:'fly',fov:68},
  railView:{label:'千厮门大桥 · 6 号线',description:'上层汽车 · 下层双线轨道',x:21,y:20.2,z:115,yaw:2.137,pitch:-.045,mode:'fly',fov:63},
  archTraffic:{label:'朝天门大桥 · 环线',description:'上层六车道 · 下层环线及双向车道',x:40,y:30,z:870,yaw:Math.PI,pitch:-.08,mode:'fly',fov:63},
  eastTraffic:{label:'东水门大桥 · 6 号线',description:'上层汽车 · 下层双线轨道',x:440,y:27,z:-102,yaw:0,pitch:-.10,mode:'fly',fov:63},
  ...riverLocations
};
for(const key of ['river','alley','cats','upper','terrace','bridge']) locations[key].y=coreHeight(locations[key].y);

for(const key of ['river','upper','terrace','hongyaShop']){
  const loc=locations[key];[loc.x,loc.z]=onBank(loc.x,loc.z);loc.yaw-=bankAngle;
}
locations.river.z=jiabinZ(locations.river.x)+3.64;
for(const key of ['upper','alley','cats']){
  const loc=locations[key];loc.y=terrainHeight(loc.x,loc.z);
}

export function configureWaterfrontLocations(district){
  const regions=[['Jiabin','jiabin','洪崖洞至朝天门 · 临街建筑'],['Changbin','changbin','长滨路 · 江边街景'],['Huguang','huguang','东水门 · 湖广会馆一带'],['Longmen','longmen','南滨路 · 龙门浩街景'],['Museum','museum','南滨路 · 故宫南迁一带'],['Danzishi','danzishi','南滨路 · 弹子石街景'],['Jiangbei','jiangbei','北滨二路 · 江北嘴街景']];
  for(const [key,region,label] of regions){
    const candidates=frontageViews.filter(p=>p.region===region&&p.mode==='walk'&&p.gradeDifference<.7).flatMap(p=>{
      const floors=district.floors(p.x,p.z).filter(y=>Math.abs(y-p.y)<.15).sort((a,b)=>Math.abs(a-p.y)-Math.abs(b-p.y));
      return floors.length&&!district.blocked(p.x,floors[0]+EYE_HEIGHT,p.z,BODY_RADIUS)?[{...p,y:floors[0]}]:[];
    });
    const preferred={Huguang:'huguang',Longmen:'xiahao',Museum:'palace',Danzishi:'danzishi'}[key];
    const score=p=>(preferred&&p.zone!==preferred?180:0)+p.walkDistance+p.gradeDifference*30+(p.width<3?20:0);
    candidates.sort((a,b)=>score(a)-score(b));
    if(candidates.length)locations['waterfront'+key]={...candidates[0],label,description:'近看门窗、店面与沿街建筑'};
  }
  for(const [key,id,label] of [
    ['chaqian',950181634,'朝千路 · 李板凳面'],
    ['haiyun',486221616,'陕西路 · 海韵大厦'],
    ['jiliang',748910914,'陕西路二巷 · 基良广场'],
    ['tianjiao',950181639,'朝千路 · 时代天骄']
  ]){
    const p=frontageViews.find(p=>String(p.id)===String(id)&&!district.blocked(p.x,p.y+EYE_HEIGHT,p.z,BODY_RADIUS)&&(p.mode==='fly'||district.floors(p.x,p.z).some(h=>Math.abs(h-p.y)<.15)));
    if(p)locations[key]={...p,label,description:'独立楼栋立面 · 夜间街景'};
  }
  // Face the entrance instead of the steep retaining wall beside the camera.
  if(locations.haiyun)Object.assign(locations.haiyun,{pitch:.12,fov:60});
  if(locations.waterfrontHuguang){
    Object.assign(locations.waterfrontHuguang,{x:282,y:terrainHeight(282,-166.46),z:-166.46,yaw:-2.408,pitch:.132,fov:62});
  }
  if(locations.tianjiao)Object.assign(locations.tianjiao,{yaw:2.84,pitch:.21,fov:54});
  if(locations.waterfrontMuseum)Object.assign(locations.waterfrontMuseum,{yaw:-.463,pitch:.135,fov:53});
  if(locations.chaqian)locations.waterfrontJiabin=locations.chaqian;
}

export function setupExplore(canvas, root, district, render) {
  configureWaterfrontLocations(district);
  const camera=new THREE.PerspectiveCamera(56,16/9,.12,3600);
  camera.rotation.order='YXZ';
  const eye=EYE_HEIGHT, keys=new Set();
  const modeButtons=[...root.querySelectorAll('[data-mode]')];
  const placeButtons=[...root.querySelectorAll('[data-place]')];
  const sections=[...root.querySelectorAll('[data-section]')];
  const elevation=document.getElementById('where-elevation');
  let currentPlace,hiddenAt=0,position='';
  function openSection(id){
    for(const button of sections){
      const selected=button.getAttribute('aria-controls')===id;
      button.setAttribute('aria-pressed',String(selected));
      document.getElementById(button.getAttribute('aria-controls')).hidden=!selected;
    }
  }
  sections.forEach(button=>button.addEventListener('click',()=>openSection(button.getAttribute('aria-controls'))));
  const help=root.querySelector('#explore-help');
  const whereName=document.querySelector('#where-name'), whereWay=document.querySelector('#where-way');
  const bounds=districtBounds;
  const clamp=THREE.MathUtils.clamp;
  const limits={x:[bounds.west+1,bounds.east-1],z:[bounds.inland+1,bounds.bank],y:[.5,480]};
  const moveKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight',
    'KeyT','Space','KeyQ','KeyE','KeyC','ShiftLeft','ShiftRight','Equal','Minus','NumpadAdd','NumpadSubtract']);
  let active=false, mode='walk', ground, frame, start, last, lastDraw, drag;
  let zoom=56,aspect=16/9;
  let walking,loading,reset=true,third=new URLSearchParams(location.search).has('person');
  const follower=root.querySelector('#person');
  function person(enable){
    third=enable;reset=true;
    follower.setAttribute('aria-pressed',String(third));
    if(!third){walking?.hide();return;}
    if(!walking&&!loading){
      loading=import('./walker.js').then(({createWalker})=>{walking=createWalker(district);}).catch(error=>{
        console.error(error);loading=null;person(false);
        help.textContent='跟随视角加载失败，可以点跟随重试';
      });
    }
  }
  follower.addEventListener('click',()=>{person(!third);canvas.focus({preventScroll:true});});
  function measure(){
    if(!active)return;
    const {width,height}=canvas.getBoundingClientRect();
    if(width<1||height<1)return;
    const ratio=width/height;
    aspect=Math.abs(ratio-16/9)<.005?16/9:clamp(ratio,.42,3.5);
  }
  // Read layout only when the stage changes, never on a movement frame.
  const resize=new ResizeObserver(measure);
  resize.observe(canvas);
  const pointers=new Map();
  let pinchDistance;
  let ride=null,nearLift=null,focusPlace=null,rope=false,ropeYaw=0;
  const cable={};
  const rideButton=root.querySelector('#ride-lift');
  function rideLift(){
    if(!nearLift||ride||mode!=='walk')return;
    const lift=nearLift,to=Math.abs(ground-lift.low)<1?lift.high:lift.low;
    ride={lift,from:ground,to,start:performance.now()};keys.clear();
  }
  rideButton.addEventListener('click',()=>{rideLift();canvas.focus({preventScroll:true});});

  function setMode(value) {
    if (value==='walk' && mode==='fly') {
      const {x,y,z}=camera.position;
      const floor=district.floors(x,z).filter(h=>h<y+.35 && !district.blocked(x,h+eye,z,BODY_RADIUS)).sort((a,b)=>b-a)[0];
      if (floor===undefined) jump('river');
      else { ground=floor; camera.position.y=ground+eye; }
    }
    mode=value;
    if(mode!=='fly')rope=false;
    follower.hidden=mode!=='walk';
    if(mode==='walk')person(third);
    else walking?.hide();
    root.dataset.locomotion=mode;
    modeButtons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mode===mode)));
    const touch=matchMedia('(pointer: coarse)').matches || innerWidth<=650;
    help.textContent=touch ? '按住方向键移动 · 单指转头 · 双指缩放' : mode==='fly' ?
      'WASD 移动 · 拖动转头 · 空格上升 / Q 下降 · 滚轮缩放' :
      'WASD 行走 · Shift 快行 · 拖动转头 · T 跟随 · F 上车 · E 电梯';
  }

  function jump(place) {
    ride=null;
    const local=place&&typeof place==='object';
    const target=local?place:locations[place];focusPlace=target;currentPlace=place;
    for(const button of placeButtons){
      const selected=button.dataset.place===place||locations[button.dataset.place]===target;
      button.setAttribute('aria-pressed',String(selected));
      if(selected)openSection(button.parentElement.id);
    }
    if(target.follow!==undefined)third=target.follow;
    rope=target===locations.cable;
    if(rope){start=performance.now();ropeYaw=target.yaw;}
    mode=target.mode;
    ground=target.y;
    camera.position.set(target.x,target.y+(mode==='walk'?eye:0),target.z);
    camera.rotation.set(target.pitch,target.yaw,0);
    // The original locations frame a pair of eyes. Leave standing room
    // behind the subject at the same gallery, doorway or narrow alley.
    const forward=third&&{cats:1.07,upper:1.45,terrace:1.25,cascade:.74}[place];
    if(forward&&mode==='walk'){
      const x=target.x-forward*Math.sin(target.yaw),z=target.z-forward*Math.cos(target.yaw);
      const h=district.floors(x,z).find(h=>Math.abs(h-ground)<.15&&!district.blocked(x,h+eye,z,BODY_RADIUS));
      if(h!==undefined){ground=h;camera.position.set(x,h+eye,z);}
    }
    zoom=target.fov ?? 56;
    setMode(target.mode);
    paint(performance.now());
  }

  function changeZoom(delta) {
    zoom=clamp(zoom+delta,27,76);
  }
  function move(dt) {
    if(ride)return;
    const forward=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
    const side=Number(keys.has('KeyA')||keys.has('ArrowLeft'))-Number(keys.has('KeyD')||keys.has('ArrowRight'));
    const vertical=Number(keys.has('Space')||keys.has('KeyE'))-Number(keys.has('KeyQ')||keys.has('KeyC'));
    const fast=keys.has('ShiftLeft')||keys.has('ShiftRight');
    if (!forward && !side && (mode==='walk'||!vertical)) return;
    rope=false;
    const angle=camera.rotation.y, magnitude=Math.max(1,Math.hypot(forward,side));
    const distance=dt*(mode==='walk'?(fast?(third?1.65:3.5):.70):(fast?35:16))/magnitude;
    const dx=(side*Math.cos(angle)-forward*Math.sin(angle))*distance;
    const dz=(-forward*Math.cos(angle)-side*Math.sin(angle))*distance;
    const dy=mode==='fly'?vertical*distance:0;
    const position=camera.position;
    function tryStep(x,y,z) {
      x=clamp(x,...limits.x); y=clamp(y,...limits.y); z=clamp(z,...limits.z);
      if(mode==='fly') {
        if(!district.blocked(x,y,z,.38,true)) position.set(x,y,z);
        return;
      }
      const candidates=district.floors(x,z).filter(height=>height-ground<.24 && ground-height<.28);
      candidates.sort((a,b)=>Math.abs(a-ground)-Math.abs(b-ground));
      for(const height of candidates) {
        if(district.blocked(x,height+eye,z,BODY_RADIUS)) continue;
        ground=height;
        position.set(x,ground+eye,z);
        return;
      }
    }
    const steps=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dz))/.08);
    for(let i=0;i<steps;i++) {
      tryStep(position.x+dx/steps,position.y,position.z);
      tryStep(position.x,position.y,position.z+dz/steps);
      if (dy) tryStep(position.x,position.y+dy/steps,position.z);
    }
  }
  function paint(now) {
    if(rope){
      ropeCamera(Math.max(0,now-start)*.001,cable);
      camera.position.set(cable.x,cable.y,cable.z);
      camera.rotation.y+=cable.yaw-ropeYaw;ropeYaw=cable.yaw;
    }
    if(ride){
      const t=Math.min(1,(now-ride.start)/8500),u=t*t*(3-2*t);
      ground=THREE.MathUtils.lerp(ride.from,ride.to,u);
      camera.position.set(ride.lift.x,ground+eye,ride.lift.z);
      if(t===1)ride=null;
    }
    nearLift=mode==='walk' ? district.transfers.find(t=>Math.hypot(camera.position.x-t.x,camera.position.z-t.z)<1.5 && (Math.abs(ground-t.low)<.4||Math.abs(ground-t.high)<.4)) : null;
    if(rideButton.hidden===!!(nearLift||ride))rideButton.hidden=!(nearLift||ride);
    if(rideButton.disabled!==!!ride)rideButton.disabled=!!ride;
    if(ride||nearLift){
      const label=ride?'电梯运行中…':Math.abs(ground-nearLift.low)<.4?'E · 乘电梯上桥':'E · 乘电梯到滨江路';
      if(rideButton.textContent!==label)rideButton.textContent=label;
    }
    const fov=aspect<16/9?Math.min(98,2*THREE.MathUtils.radToDeg(
      Math.atan(Math.tan(THREE.MathUtils.degToRad(zoom*.5))*Math.min(1.59,(16/9)/aspect)))):zoom;
    if(camera.fov!==fov||camera.aspect!==aspect){
      camera.aspect=aspect;camera.fov=fov;
      camera.updateProjectionMatrix();
    }
    const key=[camera.position.x,mode==='walk'?ground:camera.position.y,camera.position.z].map(v=>v.toFixed(3)).join(',');
    if(position!==key+mode+currentPlace){
      position=key+mode+currentPlace;
      canvas.dataset.position=key;
      const nearPreset=rope||focusPlace?.label&&Math.hypot(camera.position.x-focusPlace.x,camera.position.z-focusPlace.z)<3;
      const nearbyFacade=mode==='walk'?frontageViews.find(p=>Math.hypot(p.x-camera.position.x,p.z-camera.position.z)<6&&Math.abs(p.y-ground)<1.2):null;
      const onPlaza=Math.hypot(camera.position.x-square.x,camera.position.z-square.z)<32;
      const [name,directions]=onPlaza&&mode==='walk'?['解放碑 · 十字金街',matchMedia('(pointer:coarse)').matches?'点「山城驾驶」到街口上车':'邹容路接八一路 · 按 F 到街口上车']:nearPreset?[focusPlace.label,focusPlace.description]:nearbyFacade?[nearbyFacade.name,'沿街漫游 · 看门面、屋檐与江景']:riverArea(camera.position.x,camera.position.y,camera.position.z);
      if(name!==whereName.textContent)whereName.textContent=name;
      if(directions!==whereWay.textContent)whereWay.textContent=directions;
      if(whereWay.hidden===!!directions)whereWay.hidden=!directions;
      const level='场景高程约 '+Math.round(WATER_DATUM+(camera.position.y-(mode==='walk'?eye:0))/UNIT)+' 米';
      if(elevation.textContent!==level)elevation.textContent=level;
    }
    const elapsed=Math.max(0,now-start);
    let view=camera;
    if(walking&&third&&mode==='walk'&&!ride){
      view=walking.follow(camera,ground,elapsed*.001,reset);reset=false;
    }else walking?.hide();
    render(view,elapsed);
  }
  function loop(now) {
    if(!active||document.hidden)return;
    move(Math.min(.04,Math.max(0,(now-last)/1000)));
    last=now;
    if(now+.55>=lastDraw){
      const period=1000/30;
      lastDraw+=period*(1+Math.floor((now+.55-lastDraw)/period));
      paint(now);
    }
    frame=requestAnimationFrame(loop);
  }

  window.addEventListener('keydown',event=>{
    if (!active || !moveKeys.has(event.code) || event.metaKey || event.ctrlKey || event.altKey ||
      event.target instanceof HTMLInputElement || event.target instanceof HTMLButtonElement) return;
    event.preventDefault();
    if(event.code==='KeyT'){if(!event.repeat&&mode==='walk')person(!third);return;}
    if(event.code==='KeyE'&&mode==='walk'){rideLift();return;}
    if (event.code==='Equal'||event.code==='NumpadAdd') changeZoom(-3);
    else if(event.code==='Minus'||event.code==='NumpadSubtract') changeZoom(3);
    else keys.add(event.code);
  });
  window.addEventListener('keyup',event=>keys.delete(event.code));
  window.addEventListener('blur',()=>keys.clear());
  document.addEventListener('visibilitychange',()=>{
    if(!active)return;
    if(document.hidden){
      keys.clear();cancelAnimationFrame(frame);hiddenAt=performance.now();
    }else{
      const now=performance.now(),delay=hiddenAt?now-hiddenAt:0;
      start+=delay;
      if(ride)ride.start+=delay;
      hiddenAt=0;last=lastDraw=now;
      cancelAnimationFrame(frame);frame=requestAnimationFrame(loop);
    }
  });
  canvas.addEventListener('pointerdown',event=>{
    if(!active || event.button!==0||pointers.size>=2)return;
    canvas.focus({preventScroll:true});
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    if(pointers.size===2){
      const [a,b]=[...pointers.values()];
      pinchDistance=Math.hypot(a.x-b.x,a.y-b.y);
      drag=undefined;
      return;
    }
    drag={id:event.pointerId,x:event.clientX,y:event.clientY};
  });
  canvas.addEventListener('pointermove',event=>{
    if(!active || !pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    if(pointers.size===2){
      const [a,b]=[...pointers.values()];
      const distance=Math.hypot(a.x-b.x,a.y-b.y);
      changeZoom((pinchDistance-distance)*.12);
      pinchDistance=distance;
      return;
    }
    if(drag?.id!==event.pointerId) return;
    camera.rotation.y+=(event.clientX-drag.x)*.005;
    camera.rotation.x=clamp(camera.rotation.x-(event.clientY-drag.y)*.004,-1.4,1.4);
    drag.x=event.clientX; drag.y=event.clientY;
  });
  canvas.addEventListener('lostpointercapture',event=>{
    pointers.delete(event.pointerId);
    pinchDistance=undefined;
    const remaining=pointers.entries().next().value;
    drag=remaining ? {id:remaining[0],...remaining[1]} : undefined;
  });
  canvas.addEventListener('wheel',event=>{
    if(!active) return;
    event.preventDefault();
    changeZoom(Math.sign(event.deltaY)*3);
  },{passive:false});
  root.querySelectorAll('[data-key]').forEach(button=>{
    button.addEventListener('pointerdown',event=>{
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      keys.add(button.dataset.key);
    });
    button.addEventListener('lostpointercapture',()=>keys.delete(button.dataset.key));
  });
  root.querySelectorAll('[data-zoom]').forEach(button=>button.addEventListener('click',()=>changeZoom(Number(button.dataset.zoom))));
  modeButtons.forEach(button=>button.addEventListener('click',()=>{
    setMode(button.dataset.mode);
    canvas.focus({preventScroll:true});
  }));
  placeButtons.forEach(button=>{button.disabled=!locations[button.dataset.place];button.addEventListener('click',()=>{
    jump(button.dataset.place);
    canvas.focus({preventScroll:true});
  });});

  return {
    point(){
      if(mode!=='walk')return null;
      const {x,z}=camera.position;
      const rejoin=focusPlace?.drive&&Math.hypot(x-focusPlace.x,z-focusPlace.z,ground-focusPlace.y)<5?
        focusPlace.drive:undefined;
      return {x,z,y:ground,yaw:camera.rotation.y,rejoin};
    },
    place:()=>currentPlace,
    start(place) {
      active=true;measure();
      start=last=performance.now();
      lastDraw=last+1000/30;hiddenAt=document.hidden?last:0;
      jump((place?.mode&&Number.isFinite(place.x))||Object.hasOwn(locations,place)?place:'river');
      canvas.focus({preventScroll:true});
      frame=requestAnimationFrame(loop);
    },
    stop() { walking?.hide();ride=null;active=false; drag=undefined; pointers.clear(); pinchDistance=undefined; keys.clear(); cancelAnimationFrame(frame); }
  };
}
