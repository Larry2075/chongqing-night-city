import {dusk} from './atmosphere.js';
import {flightChapters,flightDuration} from './river-flight.js';

const byId=id=>document.getElementById(id);
const play=byId('play'),playShape=byId('play-shape'),fullscreen=byId('fullscreen');
const viewer=byId('viewer'),scrub=byId('scrub'),timer=byId('timer'),shotName=byId('shot-name');
const status=byId('status'),canvas=byId('gl'),track=document.querySelector('.track');
const tabs={watch:byId('watch-tab'),flight:byId('flight-tab'),explore:byId('explore-tab'),drive:byId('drive-tab')};
const watchNav=byId('watch-chapters'),flightNav=byId('flight-chapters');
const chapters=Array.from(watchNav.querySelectorAll('button'));
const where=byId('where'),exploreControls=byId('explore-controls');
const shortTime=ms=>[Math.floor(ms/60000),Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':');
const watchLabels=['江上 · 洪崖洞夜色','推近 · 戴家巷屋檐','抬升 · 洪崖洞','广角 · 嘉陵江与千厮门大桥'];
const flightStops=['朝天门大桥','两江交汇','东水门大桥','来福士','嘉陵江岸','6 号线过桥','洪崖洞','沿崖回望','两江夜景'];

if(!document.fullscreenEnabled)fullscreen.hidden=true;
fullscreen.addEventListener('click',async()=>{
  if(document.fullscreenElement)await document.exitFullscreen();
  else await viewer.requestFullscreen();
});
document.addEventListener('fullscreenchange',()=>{
  const label=document.fullscreenElement?'退出全屏':'全屏';
  fullscreen.setAttribute('aria-label',label);fullscreen.title=label;
});

try {
  const [{renderScene,renderFlight,renderExplore,district,duration},{setupExplore}]=await Promise.all([
    import('./scene.js'),import('./explore.js')
  ]);
  const explore=setupExplore(canvas,exploreControls,district,renderExplore);
  let driving,loading;
  async function beginDrive(options){
    try{
      status.textContent='正在驶入山城…';status.hidden=false;
      loading??=import('./drive.js');
      const {setupDrive}=await loading;
      if(view!=='drive')return;
      driving??=setupDrive(canvas,district,renderExplore,place=>switchView('explore',place));
      driving.start(options);
      status.hidden=true;
    }catch(error){
      console.error(error);loading=null;
      if(view==='drive'){
        status.textContent='驾驶未能加载，切换到其他模式后可重试。';
        status.hidden=false;
      }
    }
  }
  const savedTime={watch:0,flight:0};
  let view,time=0,playing=false,nextDraw=0,startTime=0,frame,activeChapter,stamp;
  const total=()=>view==='flight'?flightDuration:duration;
  const jump=ms=>{setPlaying(false);seek(ms);};
  const flightButtons=flightChapters.map(([ms,label],i)=>{
    const button=document.createElement('button');
    button.type='button';button.title=label;
    button.textContent=flightStops[i]??label;
    button.dataset.stamp=shortTime(ms);
    button.setAttribute('aria-label',shortTime(ms)+' '+label);
    button.setAttribute('aria-pressed','false');
    button.addEventListener('click',()=>jump(ms));
    flightNav.append(button);
    return button;
  });
  chapters.forEach((button,i)=>{
    button.dataset.stamp=String(i+1).padStart(2,'0');
    button.addEventListener('click',()=>jump(Number(button.dataset.time)));
  });

  function seek(ms){
    time=Math.max(0,Math.min(total(),ms));
    let active,phase;
    if(view==='flight'){
      renderFlight(time);
      const chapter=flightChapters.findLastIndex(([start])=>start<=time);
      active=flightButtons[chapter];phase=flightChapters[chapter][1];
    }else{
      renderScene(time);
      const chapter=time<1250||time>=11250?0:time<4750?1:time<6600?2:3;
      active=chapters[chapter];
      phase=time>=8550&&time<11250?'拉远 · 回望江岸':watchLabels[chapter];
    }
    if(active!==activeChapter){
      activeChapter?.setAttribute('aria-pressed','false');
      active.setAttribute('aria-pressed','true');
      activeChapter=active;
    }
    scrub.value=time;
    scrub.style.setProperty('--played',(100*time/total()).toFixed(2)+'%');
    const second=Math.floor(time/1000);
    if(second!==stamp||shotName.textContent!==phase){
      stamp=second;
      timer.value=shortTime(time)+' / '+shortTime(total());
      if(shotName.textContent!==phase)shotName.textContent=phase;
      scrub.setAttribute('aria-valuetext',shortTime(time)+'，'+phase);
    }
  }
  // Keep the next deadline on a 30 Hz clock. Counting from the last callback
  // drops a refresh whenever the browser presents just under 33.33 ms apart.
  function animate(now){
    if(!playing||document.hidden)return;
    if(now+.55>=nextDraw){
      const elapsed=Math.max(0,now-startTime);
      if(view==='flight'&&elapsed>=total()){
        seek(total());setPlaying(false);return;
      }
      seek(elapsed%total());
      const period=1000/30;
      nextDraw+=period*(1+Math.floor((now+.55-nextDraw)/period));
    }
    frame=requestAnimationFrame(animate);
  }
  function setPlaying(next){
    playing=next;
    cancelAnimationFrame(frame);
    play.setAttribute('aria-label',playing?'暂停':'播放');
    playShape.setAttribute('d',playing?'M7 5h4v14H7zm6 0h4v14h-4z':'M8 5v14l11-7z');
    if(playing&&!document.hidden){
      nextDraw=performance.now();
      startTime=nextDraw-(time>=total()?0:time);
      frame=requestAnimationFrame(animate);
    }
  }
  async function switchView(next,place){
    if(view===next)return;
    if(view in savedTime)savedTime[view]=time;
    setPlaying(false);
    if(next==='drive'&&view==='explore'&&!place)place={point:explore.point()};
    explore.stop();driving?.stop();status.hidden=true;
    view=next;
    const free=view==='explore',drive=view==='drive';
    document.body.dataset.view=view;
    for(const [key,button] of Object.entries(tabs))button.setAttribute('aria-pressed',String(key===view));
    play.hidden=track.hidden=free||drive;
    watchNav.hidden=view!=='watch';
    flightNav.hidden=view!=='flight';
    exploreControls.hidden=where.hidden=!free;
    if(drive)await beginDrive(place);
    else if(free)explore.start(place);
    else{scrub.max=total();seek(savedTime[view]);}
  }

  for(const [key,button] of Object.entries(tabs))button.addEventListener('click',()=>switchView(key));
  play.addEventListener('click',()=>setPlaying(!playing));
  scrub.addEventListener('input',()=>jump(Number(scrub.value)));
  document.addEventListener('keydown',event=>{
    if(view==='explore'&&event.code==='KeyF'&&!event.repeat&&!event.metaKey&&!event.ctrlKey&&!event.altKey&&
      !event.target.closest('input,select,[contenteditable]')){
      event.preventDefault();switchView('drive');return;
    }
    if(view==='explore'||view==='drive'||event.metaKey||event.ctrlKey||event.altKey||
       event.target.closest('button,input,summary,a,[contenteditable]'))return;
    if(event.code==='Space'){event.preventDefault();if(!event.repeat)setPlaying(!playing);}
    if(event.code==='ArrowRight'||event.code==='ArrowLeft'){
      event.preventDefault();jump(time+(event.code==='ArrowRight'?1:-1)*(view==='flight'?5000:1000));
    }
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)cancelAnimationFrame(frame);
    else if(playing)setPlaying(true);
  });
  canvas.addEventListener('webglcontextlost',()=>{
    const state={view,playing,time,place:view==='drive'?driving?.place():explore.place()};
    setPlaying(false);explore.stop();driving?.stop();
    history.replaceState({...history.state,cityResume:state},'');
  });

  const query=new URLSearchParams(location.search);
  const weather=byId('weather');
  function setWeather(value){
    dusk.value=value?1:0;
    weather.querySelector('span').textContent=value?'暮色':'雨夜';
    weather.setAttribute('aria-label',value?'切换到雨夜':'切换到暮色');
    weather.setAttribute('aria-pressed',String(!!value));
    if(view==='watch'||view==='flight')seek(time);
    if(view==='drive')driving?.refresh();
  }
  setWeather(query.get('light')==='dusk');
  weather.addEventListener('click',()=>{
    setWeather(!dusk.value);
    const url=new URL(location.href);
    if(dusk.value)url.searchParams.set('light','dusk');
    else url.searchParams.delete('light');
    history.replaceState(history.state,'',url);
    if(view==='drive'||view==='explore')canvas.focus({preventScroll:true});
  });
  const previous=history.state?.cityResume;
  if(previous&&Object.hasOwn(tabs,previous.view)){
    const {cityResume,...rest}=history.state;
    history.replaceState(rest,'');
    if(previous.view in savedTime)savedTime[previous.view]=previous.time;
    await switchView(previous.view,previous.place);
    if(previous.playing)setPlaying(true);
  }else if(query.has('drive')){
    await switchView('drive',{key:query.get('route'),tour:query.has('tour'),
      s:query.has('s')?Number(query.get('s')):undefined,dir:query.has('reverse')?-1:undefined});
  }else if(query.has('flight')){
    const seconds=Number(query.get('t'));
    if(Number.isFinite(seconds))savedTime.flight=seconds*1000;
    switchView('flight');
  }else if(query.has('explore'))switchView('explore',query.get('place'));
  else{
    switchView('watch');
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)setPlaying(true);
  }
  if(view!=='drive')status.hidden=true;
  [play,scrub,...Object.values(tabs),...chapters].forEach(control=>control.disabled=false);
}catch(error){
  status.textContent='三维场景未能载入。请用支持 WebGL 2 的浏览器打开，或刷新重试。';
  console.error(error);
}
