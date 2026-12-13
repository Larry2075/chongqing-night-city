import {approach} from './pickup.js';
import {routes,streetName} from './scenic-roads.js';
import {starts,clamp,angle} from './ground.js';
import {itinerary,leg,planPath} from './directions.js';

// Stands are measured along the road, not nearest pins in the overhead map.
// Bridges, tunnels and level-separated approaches deliberately have none.
const stands={
 peninsula:[[171],[398],[501],[567],[660,'洪崖洞'],[746],[834],[941],[996,'朝天门'],[1134],[1274],[1370,'湖广会馆附近'],[1512],[1724]],
 crossing:[[471],[579],[677],[768]],north:[[55],[190],[287],[399,'北滨二路 1 号点'],[527,'北滨二路 2 号点'],[687,'北滨二路 3 号点'],[874,'北滨二路 4 号点']],
 south:[[162],[315,'龙门浩江边'],[412],[687,'南滨路 1 号点'],[876,'南滨路 2 号点'],[1088,'弹子石'],[1214],[1545,'南滨路 3 号点'],[1687]],
 central:[[31],[113],[214],[321],[429,'解放碑商圈'],[491],[583],[653]],
 cangbai:[[37],[92]],minzu:[[36],[98],[175],[264],[326]],datong:[[47],[131]],
 beiqu:[[92],[215],[349]],xinhua:[[92],[184],[247,'索道北站']],
 longmen:[[125],[238],[379],[466,'索道南站']],wujiang:[[66],[179],[318],[452]],tenglong:[[133],[312],[492],[715],[803]],
 qingyun:[[37],[138],[259,'国金中心'],[313,'庆云路']],
 jianggai:[[76],[231],[450,'溉澜溪站'],[497,'溉澜溪站北口'],[602,'凤澜路']]
};
export function stopsFor(floor){
 const output=[];
 for(const [id,points] of Object.entries(stands)){
   const road=routes[id];
   for(const [s,name] of points)for(const dir of road.loop?[1]:[1,-1]){
     const off=(road.widthAt(s)*.5-.564)*dir;
     const p=road.sample(s,off);p.y+=.031;
     if(!floor.legal(p.x,p.y,p.z,p.heading))continue;
     const at=floor.info(p.x,p.z,p.y,road);
     if(at.road!==road||at.bridge||at.tunnel)continue;
     let wait;
     for(const dz of [0,1.1,-1.2,.44])for(const d of [.402,.579,.264,.177]){
       const q=road.sample(s+dz,off+dir*(.564+d)),h=floor.stand(q.x,q.y+.061,q.z,true,.168);
       if(h!=null&&Math.abs(h-q.y)<.136&&!wait){wait={x:q.x,y:h,z:q.z};break;}
     }
     if(!wait)continue;
     output.push({...p,road,s,dir,off,parking:true,wait,label:name||streetName(road,s)});
   }
 }
 return output;
}
export function streetCost(a,b){
 const plan=itinerary(a,b);
 if(!plan)return Infinity;
 let dist=0,end;
 for(const [road,i,k] of plan){
   const length=leg(road,i,k);
   const dir=Math.sign(length);
   if((!end&&dir!==a.dir)||Math.abs(length)<2)return Infinity;
   const reverse=dir===-1?Math.PI:0;
   if(end&&Math.abs(angle(road.sample(i).heading+reverse-end.heading))>2.6)return Infinity;
   end={heading:road.sample(k).heading+reverse,dir};
   dist+=Math.abs(length);
 }
 return end.dir===b.dir?dist:Infinity;
}
export function dispatch(g,m,p,floor,target,clear,persist){
 const data=g.save;
 let stands;
 function order(){
   if(!m.road){g.notice('回到主路接客','按 R 返回公路，或在地图选择地点。');return;}
   stands??=stopsFor(floor);
   // Pick a reachable passenger in the current direction, then a different
   // destination. Avoid asking a driver to turn around on a divided deck.
   const candidates=[];
   for(const from of stands){
     const dist=streetCost(m,from);
     if(dist>6&&dist<1850)candidates.push({dist,from});
   }
   candidates.sort((a,b)=>a.dist-b.dist);
   for(const {from} of candidates){
     const dest=[];
     for(const to of stands){
       if(to===from||to.label===from.label)continue;
       const d=streetCost(from,to);
       if(d<97||d>1090)continue;
       const ideal=[204,326,175,521,362,686,428][data.rides%7];
       dest.push({to,score:Math.abs(d-ideal)+(to.road===from.road?68:0)});
     }
     if(!dest.length)continue;
     dest.sort((a,b)=>a.score-b.score);
     const to=dest[data.rides%Math.min(3,dest.length)].to;
     const id=starts.find(a=>a.r===m.road.id)?.id||m.road.id;
     const side=m.road.oneWay?0:m.dir*Math.min(m.road.widthAt(m.s)*.33,2.64);
     const distance=Math.round(planPath(from,to,from).distance);
     const origin=[id,m.s,side,m.dir];
     begin({id:'cab',name:'山城出租',from,to,origin,distance,dir:0});return;
   }
   g.notice('这一方向暂无乘客','在前方路口转弯后再接单。',3.4);
 }
 function begin(def){
   g.farewell=null;
   g.job={def,cab:true,passenger:false,elapsed:0,start:0,damage:0,wait:0,quote:0};
   target(def.from);g.chime?.('start');g.hintUntil=0;
   g.notice('接到新订单',def.from.label+'  →  '+def.to.label+'　·　靠边停车接人',3.4);
 }
 function board(job){
   job.swap=null;
   job.passenger=true;job.elapsed=job.wait=0;job.start=m.distance;
   target(job.def.to);g.chime?.('door');
   g.notice('乘客已上车','“师傅，到'+job.def.to.label+'，麻烦了。”',2.9);
 }
 function finish(job){
   const stars=job.damage<13?3:job.damage<39?2:1;
   const reward=job.quote+stars*19;
   data.rides++;data.fare+=job.quote;data.points+=reward;data.runs++;
   persist(data);g.chime?.('finish');
   g.notice('抵达'+job.def.to.label,'★'.repeat(stars)+'　车费 ¥'+job.quote+'　+'+reward+' 积分',5.4);
   g.farewell=job.def.to.wait;
   if(job.swap)g.chime?.('door');
   clear();g.hintUntil=g.time+6;
 }
 function stopped(){
    if(g.foot||m.road!==g.aim.road)return false;
    const t=g.aim,dx=m.x-t.x,dz=m.z-t.z;
    return Math.abs(m.y-t.y)<.74&&Math.abs(dx*t.fx+dz*t.fz)<4.13&&Math.abs(dx*t.fz-dz*t.fx)<1.44;
 }
 function interact(){
   const job=g.job;
   if(stopped()&&Math.abs(m.speed)<.59){if(job.passenger)finish(job);else board(job);return;}
   g.notice(job.passenger?'送往'+job.def.to.label:'接客点 · '+job.def.from.label,'按路线行驶，在金色标记内停稳。',2.34);
 }
 function tick(dt){
   const job=g.job,{passenger,def}=job;
   const ok=stopped()&&Math.abs(m.speed)<.59;
   job.elapsed+=dt;
   if(!ok){job.wait=0;job.swap=null;}
   else{
     if(!job.swap){
       job.swap=approach(m,g.aim,passenger);
       m.accel=m.speed=0;m.brake=1;
     }
     job.wait+=dt;
   }
   if(passenger){
     const penalty=Math.max(0,m.impact-.075)*119+Math.max(0,m.tyre-.54)*5.4;
     job.damage=Math.min(100,job.damage+penalty*dt);
     const travelled=Math.max(0,Math.min(def.distance,m.distance-job.start));
     job.quote=10+Math.floor(travelled*.014);
   }
   if(ok&&job.wait>=job.swap.duration){interact();return;}
   if(g.foot){if(Math.hypot(m.x-p.x,m.y-p.y,m.z-p.z)<1.68){g.interact='上车';g.actionKey='F';}}
   else if(ok)g.interact=job.wait>.36?'快速完成':passenger?'乘客下车':'乘客上车';
   else if(g.path?.distance<45){g.interact='靠边停稳';g.actionKey='空格';}
   g.missionText={title:passenger?'送往'+def.to.label:'接客 · '+def.from.label,
     info:g.foot?'回到出租车':passenger?'舒适度 '+Math.round(100-job.damage)+'%':'目的地　'+def.to.label,
     hint:passenger?'¥'+job.quote:'TAXI',rush:job.damage>=39};
 }
 return {begin,order,interact,tick,stands:()=>stands??=stopsFor(floor)};
}
