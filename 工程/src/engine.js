import {neighbors} from './traffic-rules.js';
import {rev} from './dashboard.js';
import {day} from './sun.js';
import {clamp} from './ground.js';
import {UNIT} from '../data/site-survey.js';

// Synthesise the city bed, suspension, road noise and drivetrain from a short
// strip of noise and a handful of periodic voices. Total sample data stays
// under 120 KiB and the context is requested only on a player's first input.
function synthesizer(ctx){
 const master=ctx.createGain();master.gain.value=.0001;
 const compressor=ctx.createDynamicsCompressor();compressor.threshold.value=-11;compressor.ratio.value=6;
 master.connect(compressor);compressor.connect(ctx.destination);
 const hiss=ctx.createBuffer(1,22891,ctx.sampleRate);
 const samples=hiss.getChannelData(0);
 for(let i=0;i<samples.length;i++)samples[i]=(Math.random()-.5)*2;
 const now=()=>ctx.currentTime;
 const gain=(dest=master,level=0)=>{
   const g=ctx.createGain();g.gain.value=level;g.connect(dest);return g;
 };
 const filter=(dest,type,f,q)=>{
   const x=ctx.createBiquadFilter();x.type=type;x.frequency.value=f;x.Q.value=q;x.connect(dest);return x;
 };
 const ramp=(param,value,s=.046)=>param.setTargetAtTime(value,now(),s);
 const stop=(source,until)=>{source.onended=()=>source.disconnect();source.stop(until);};
 const voice=(dest,hz,shape,volume)=>{
   const o=ctx.createOscillator();o.type=shape;o.frequency.value=hz;
   o.connect(gain(dest,volume));o.start();return o;
 };
 const noise=(dest,speed,cyclic=true)=>{
   const v=ctx.createBufferSource();v.buffer=hiss;v.playbackRate.value=speed;v.loop=cyclic;v.connect(dest);return v;
 };
 const bed=(freq,q,speed,kind='bandpass',destination=master)=>{
   const g=gain(destination),f=filter(g,kind,freq,q),n=noise(f,speed);
   n.start(0,Math.random()*.43);return {amp:g.gain,freq:f.frequency,rate:n.playbackRate};
 };
 const exhaust=gain(),motor=filter(exhaust,'lowpass',369,.83);
 const bank=[[.5,.094,'sine'],[1,.153,'triangle'],[2.013,.216,'sine'],[3,.063,'sawtooth'],[4.02,.057,'triangle'],[6.041,.022,'sine']]
    .map(([k,v,w])=>({k,o:voice(motor,43*k,w,v)}));
 const echo=ctx.createDelay(.24),barrel=filter(master,'lowpass',826,.42),verb=gain(barrel);
 echo.delayTime.value=.128;exhaust.connect(echo);echo.connect(verb);
 const wind=bed(444,.77,.79),tread=bed(1381,.77,.834),rain=bed(2891,.29,1.1),ambient=bed(360,.8,.62,'lowpass');
 const slip=bed(1295,8.4,1.23),growl=bed(103,1.38,.628,'bandpass',exhaust);
 const pan=ctx.createStereoPanner();pan.connect(master);
 const other=bed(319,.96,.886,'bandpass',pan),wheel=bed(1643,.55,.861,'bandpass',pan);
 const overtone=gain(pan),hum=voice(overtone,159,'triangle',.24);
 function blip(hz,end,g,d=.14,w='sine',delay=0){
   const t=now()+delay,a=gain(),osc=ctx.createOscillator();
   a.gain.setValueAtTime(.00001,t);a.gain.exponentialRampToValueAtTime(g,t+.013);
   a.gain.exponentialRampToValueAtTime(.0001,t+d);
   osc.type=w;osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(end,t+d);
   osc.connect(a);osc.start(t);stop(osc,t+d+.03);
 }
 function bump(hz,amount,d=.129,q=1.27,delay=0){
   const t=now()+delay,a=gain(),f=filter(a,'bandpass',hz,q),v=noise(f,.93,false);
   a.gain.setValueAtTime(.00001,t);a.gain.exponentialRampToValueAtTime(amount,t+.008);
   a.gain.exponentialRampToValueAtTime(.0001,t+d);v.start(t,Math.random()*.19);
   stop(v,t+d+.01);
 }
 let hornAt=-1;
 function note(kind){
   if(kind==='ceramic'){blip(913,874,.096,.126);blip(1684,1623,.031,.298);return;}
   if(kind==='horn'){
     if(now()-hornAt<.26)return;
     hornAt=now();blip(376,368,.211,.53,'triangle');blip(478,473,.154,.5,'square');blip(752,737,.063,.52);
   }
   if(kind==='door'){
     bump(1062,.54,.085);bump(132,.94,.169,1.05,.121);
     blip(92,39,.181,.132,'sine',.143);
   }
   if(kind==='start')for(const [i,f] of [392,523,659].entries())blip(f,f,.102,.33,'sine',.065*i);
   if(kind==='stop'){blip(783,788,.119,.26);blip(1175,1182,.081,.29,'sine',.056);}
   if(kind==='finish'){
     for(const [i,f] of [523,659,784,1046,1318].entries()){
       blip(f,f,.136,.62,'sine',.087*i);blip(f*2,f*2,.038,.36,'sine',.087*i);
     }
   }
 }
 let last=-1,height=0,step=0,gear=0,shift=-1,collision=0,join=-1;
 // Reuse the motor oscillators as the traction inverter and the existing
 // two noise bands for the flange and rail bed. Joint pairs follow wheel
 // travel, so pausing the game or a stationary train never produces clacks.
 function railSound(a,g){
   const v=a.speed,power=clamp(Math.abs(a.throttle),.037,1),rpm=47+5.8*v;
   for(const {k,o} of bank)ramp(o.frequency,rpm*k,.045);
   const x=clamp(v*.094,0,1);
   ramp(exhaust.gain,.009+x*(.114+.147*power),.091);
   ramp(motor.frequency,322+v*21);ramp(growl.amp,.207);
   ramp(growl.freq,52+v*5);ramp(verb.gain,.171);
   ramp(tread.amp,x*(.084+.0043*v));ramp(tread.freq,364+v*26);
   ramp(wind.amp,.01+.0034*v);ramp(wind.freq,528+v*24);
   ramp(ambient.amp,.063);ramp(slip.freq,1361+v*11);
   ramp(slip.amp,a.brake?x*.036:0);
   ramp(pan.pan,0);ramp(other.amp,0);ramp(wheel.amp,0);
   ramp(overtone.gain,.047*x);ramp(hum.frequency,638+v*22);
   ramp(rain.amp,(1.-day.value)*(1.-g.shelter*.83)*.055);
   const mark=Math.floor(a.run/24);
   if(mark!==join&&v>1.8){
     bump(146,.182*x,.126);bump(186,.124*x,.089,1.05,Math.min(.41,2.18/v));
   }
   join=mark;
 }
 function update(m,p,g,dt){
   const t=now();
   if(g.train){if(t-last>.035){last=t;railSound(g.train,g);}return;}
   if(g.foot){
     const length=dt*Math.hypot(p.vx,p.vz)/UNIT;
     step+=length;
     if(step>(p.h>.017?1e5:length>dt*3.2?1.25:.751)||height>.002&&p.h===0){
        bump(240,.659,.143);bump(928,.133,.099,1.88,.043);step=0;
     }
     height=p.h;
   }
   if(!g.foot&&m.impact>.16&&m.impact>collision+.084){
     bump(233,m.impact*1.34,.324);bump(1174,m.impact*.37,.226,.6);blip(112,39,m.impact*.192,.176);
   }
   collision=m.impact;
   if(t-last<.036)return;last=t;
   const a=g.foot?p:m,sa=g.foot?Math.sin(p.yaw):m.fx,ca=g.foot?Math.cos(p.yaw):m.fz;
   const v=Math.abs(m.speed),load=clamp(m.accel*.117,0,1),tube=g.foot?0:clamp(m.bore*.277,0,1);
   if(m.gear>1&&m.gear!==gear)shift=t;
   gear=m.gear;
   const rpm=rev(m)+.019*Math.sin(t*9.63)+.016*Math.sin(t*17.31);
   const craft=!!g.boat;
   const running=g.foot?.049*Math.exp(-Math.hypot(p.x-m.x,p.y-m.y,p.z-m.z)*.44):1;
   const progress=g.elevator?clamp(g.elevator.d/(g.elevator.duration||3.74),0,1):0;
   const pulley=4*progress*(1-progress);
   const rise=t-shift<.112?.51:1.;
   for(const {k,o} of bank)ramp(o.frequency,Math.max(24,rpm*(craft?26.4:m.bike?42.4:32.6))*k,.061);
   ramp(exhaust.gain,running*(.19+.42*load+.016*v)*rise,.071);
   ramp(motor.frequency,craft?433+v*29+load*181:277+v*21+load*426);ramp(growl.amp,.089+load*.192+v*.0021);
   ramp(growl.freq,m.bike?138+rpm*37:102+rpm*21);
   ramp(verb.gain,tube*.44,.127);
   const rough=m.type&&!craft&&!g.foot;
   ramp(tread.amp,craft?.073+.0069*v:running*v*(rough?.0093+.003*Math.sin(m.distance*3.25):.0049)*(m.air>.034?0:1));
   ramp(tread.freq,craft?1184+v*55+Math.sin(t*5.6)*121:rough?235+v*24+Math.sin(m.distance*.84)*92:690+v*42);
   ramp(wind.amp,running*(v*.0044+.012)+pulley*.093);ramp(wind.freq,456+v*23+pulley*318);
   ramp(slip.amp,craft?.039+v*.004:g.foot?0:m.tyre*(rough?.127:.312));ramp(slip.freq,craft?644+343*Math.cos(t*2.4):rough?485+v*28:1014+215*m.tyre+Math.cos(t*21)*31,.017);
   const weather=(1.-day.value)*(1.-Math.max(tube,g.shelter||0)*.86);
   ramp(rain.amp,weather*(.061+.00064*v));
   ramp(ambient.amp,(.103+weather*.068+g.foot*.037)*(1.-(g.shelter||0)*.51));
   let best=144,car=null;
   for(const o of neighbors){
     const d=(a.x-o.x)**2+(a.z-o.z)**2+2*(a.y-o.y)**2;
     if(d<best){car=o;best=d;}
   }
   if(g.elevator){
     ramp(pan.pan,0);ramp(other.amp,0);ramp(wheel.amp,0);
     ramp(overtone.gain,pulley*.101);ramp(hum.frequency,57+pulley*131);
   }else if(car){
     const d=Math.max(.85,Math.sqrt(best)),nx=(car.x-a.x)/d,nz=(car.z-a.z)/d;
     const rel=clamp((nx*sa+nz*ca)*m.speed-(car.fx*nx+car.fz*nz)*car.speed,-51,51);
     const factor=clamp(1-d/12,0,1)/(1+d*.6);
     ramp(pan.pan,clamp((nx*ca-nz*sa)*1.7,-1,1),.092);
     ramp(other.amp,factor*.316);ramp(other.freq,231+rel*2.7);
     ramp(wheel.amp,factor*Math.min(18,car.speed)*.012);
     ramp(overtone.gain,factor*.28);
     ramp(hum.frequency,77+car.speed*5+rel*.85);
   }else{ramp(other.amp,0);ramp(wheel.amp,0);ramp(overtone.gain,0);}
 }
 return {ctx,update,note,resume(){ctx.resume().catch(()=>{});ramp(master.gain,.448,.16);},pause(){ctx.suspend().catch(()=>{});}};
}

export function soundscape(g){
 let sound,awake=false,bad=false,pending=false;
 const queued=[];
 const allowed=()=>!bad&&g.save.audio&&!g.paused&&!g.away&&!document.hidden;
 // On supported browsers the default output can be opened asynchronously.
 // The first key press must not wait for the audio service to start. A
 // silent context never targets a particular device. Only attach the
 // system default, and keep initial one-shots intact until it is audible.
 function start(defer){
   const options={latencyHint:'interactive',sampleRate:32000};
   if(defer&&AudioContext.prototype.setSinkId)options.sinkId={type:'none'};
   let ctx;
   try{
     ctx=new AudioContext(options);
     sound=synthesizer(ctx);
     sound.resume();awake=true;
     if(options.sinkId&&ctx.sinkId?.type==='none'){
       pending=true;
       ctx.setSinkId('').then(connected,()=>{
         ctx.close().catch(()=>{});
         awake=false;sound=null;
         if(allowed())start(false);
         connected();
       });
     }
   }catch{
     ctx?.close().catch(()=>{});
     pending=awake=false;sound=null;
     if(options.sinkId)start(false);
     else bad=true;
   }
 }
 function connected(){
   pending=false;
   if(awake&&allowed())for(const type of queued)sound.note(type);
   queued.length=0;
 }
 const enable=()=>{
   if(!allowed())return;
   if(!sound)start(true);
   else if(!awake||sound.ctx.state==='suspended'){sound.resume();awake=true;}
 };
 const sync=()=>{
   if(allowed()){if(sound)enable();}
   else if(awake){queued.length=0;sound.pause();awake=false;}
 };
 function note(type){
   if(!awake||!allowed())return;
   if(!pending)sound.note(type);
   else if(queued.length<5&&!queued.includes(type))queued.push(type);
 }
 // Stepping into a landmark automatically can award a stamp before the
 // first interaction. Never try to unlock Web Audio on a simulation tick.
 g.chime=note;
 return {enable,sync,note,update(m,p,dt){if(awake&&sound.ctx.state==='running')sound.update(m,p,g,dt);},status:()=>sound?.ctx.state||'off'};
}
