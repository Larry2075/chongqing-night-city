// Motor, road spray and tunnel resonance. Audio is created on the first
// user gesture only. No samples, downloads or always-running worklets.
export function createEngine(){
 const ctx=new AudioContext();
 const master=ctx.createGain();
 master.gain.value=0;master.connect(ctx.destination);
 const tone=ctx.createBiquadFilter(),drive=ctx.createGain();
 tone.type='lowpass';tone.frequency.value=530;
 tone.connect(drive);drive.connect(master);
 const voices=[[1,.27,'sine'],[2,.105,'triangle'],[3,.041,'sawtooth'],[4.011,.029,'sine']].map(([factor,volume,type])=>{
   const osc=ctx.createOscillator(),amp=ctx.createGain();
   osc.type=type;osc.frequency.value=36*factor;amp.gain.value=volume;
   osc.connect(amp);amp.connect(tone);osc.start();
   return {osc,factor};
 });
 const road=ctx.createBufferSource(),wet=ctx.createBiquadFilter(),rain=ctx.createGain();
 road.buffer=ctx.createBuffer(1,Math.round(ctx.sampleRate*.87),ctx.sampleRate);road.loop=true;
 const noise=road.buffer.getChannelData(0);
 for(let i=0;i<noise.length;i++)noise[i]=(Math.random()-.5)*2;
 wet.type='bandpass';wet.frequency.value=1650;wet.Q.value=.52;
 road.connect(wet);wet.connect(rain);rain.connect(master);road.start();
 const space=ctx.createDelay(.25),echo=ctx.createGain();space.delayTime.value=.098;
 tone.connect(space);space.connect(echo);echo.connect(master);
 const ramp=(node,value,time=.048)=>node.setTargetAtTime(value,ctx.currentTime,time);
 function update(m){
   const v=Math.abs(m.speed),acc=Math.max(0,m.accel),tunnel=Math.max(0,Math.min(1,m.bore*.2));
   const gear=v<8?1:v<15?1.56:v<21?2.07:2.62;
   const rpm=36+v*10.6/gear+acc*3;
   for(const {osc,factor} of voices)ramp(osc.frequency,rpm*factor,.073);
   ramp(tone.frequency,335+v*21+acc*88);
   ramp(drive.gain,.28+acc*.083+v*.012);
   ramp(echo.gain,.31*tunnel,.18);
   ramp(rain.gain,(.026+.0045*v)*(1-.6*tunnel));
   ramp(wet.frequency,1180+v*58);
 }
 return {update,resume(){ctx.resume();ramp(master.gain,.43);},suspend(){ctx.suspend();},close(){ctx.close();}};
}
