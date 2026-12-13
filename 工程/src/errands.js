import {visits} from './visits.js';
import {ports} from './harbours.js';
import {streetCost} from './taxi.js';
import {planPath} from './directions.js';
import {starts,metres,spawnPoint} from './ground.js';

// The last leg of a run is on foot. A shop on a terrace may be only
// metres from its kerb in plan, yet several flights of steps above it.
function addresses(stands){
 const out=[];
 function visit(site,label,item,reply,both=true){
   const {park,place,trail}=site;
   for(const dir of both?[park[3],-park[3]]:[park[3]]){
      const p=spawnPoint(park[0],park[1],Math.abs(park[2])*dir,dir);
      // Beacons use the upward chainage frame, even for a reverse leg.
      p.pitch*=dir;p.off=Math.abs(park[2])*dir;
      out.push({...p,label,item,reply,parking:true,walk:{...place,label,trail,drop:true}});
   }
 }
 const spot=s=>visits.find(v=>v.label===s);
 visit(spot('拾阶花园'),'拾阶花园','一捧鲜花','花还带着水珠，正好赶上开业。');
 visit(spot('客运码头观江台'),'客运码头观江台','一杯豆浆','辛苦了，我在这儿等船。');
 visit(spot('魁星楼'),'魁星楼连廊','一台相机','这个角度正好能拍到穿楼的车。');
 visit(spot('南滨亲水步道'),'南滨亲水步道','一盒冰粉','谢谢，爬这趟梯坎不容易。');
 visit(spot('江北嘴江滩公园'),'江北嘴江滩公园','一张演出票','总算赶上了，谢啦！',false);
 visit(spot('索道 · 新华路'),'索道北站','一张明信片','过江之前还能收到，安逸。');
 visit(spot('索道 · 上新街'),'索道南站','一串钥匙','还好你送来了，不用再过一次江。');
 visit(ports[1],'朝天门码头','一件雨衣','谢谢，我马上登船。');
 visit(ports[3],'弹子石码头','一包陈麻花','带给江对岸的朋友，辛苦你了。');
 // Some streets end before the next landmark. Use a verified kerb
 // with a pedestrian approach on the correct side for a local run.
 for(const a of stands){
   if(!['peninsula','north','south','jianggai','qingyun','central','beiqu','wujiang'].includes(a.road.id))continue;
   const label=a.label;
   out.push({...a,item:['一份豌杂面','两碗凉虾','一碗酸辣粉'][Math.floor(a.s)%3],reply:'来得正好，辛苦了。',
     walk:{...a.wait,label,drop:true}});
 }
 return out;
}
export function courier(g,m,p,stands,target,clear,persist,door){
 const data=g.save;
 function order(){
   if(!m.road){g.notice('到主路接单','在主路骑行时按 E 接单。');return;}
   const stops=stands(),dest=addresses(stops),pickup=[];
   for(const from of stops){
      const d=streetCost(m,from);
      if(d>6&&d<1870)pickup.push({from,d});
   }
   pickup.sort((a,b)=>a.d-b.d);
   const ideal=[253,473,342,714,607,281,569][data.parcels%7];
   let pair=null,score=Infinity;
   for(const {from,d} of pickup){
     if(d>score)break;
     for(const to of dest){
       const l=streetCost(from,to);
       if(l<57||l>1320)continue;
       const value=d*1.54+Math.abs(l-ideal)*.65+(to.walk.trail?0:430)+(to.road===from.road?61:0);
       if(value<score){score=value;pair={from,to};}
     }
     if(score<d*1.54+73)break;
   }
   if(!pair){
     g.notice('前面没有取件点','到下个路口转向，再按 E 接单。',3.2);return;
   }
   const from={...pair.from,kerb:true},to={...pair.to,kerb:true};
   const name='山城跑腿';
   const id=starts.find(a=>a.r===m.road.id)?.id||m.road.id;
   const origin=[id,m.s,m.road.oneWay?0:m.dir*Math.min(m.road.widthAt(m.s)*.33,2.61),m.dir];
   const ride=Math.round(planPath(from,to,from).distance);
   const walk=Math.round(planPath(to,to.walk,null,true).distance);
   const goal=Math.ceil(ride/13+walk/3.14+23);
   begin({id:'courier',name,from,to,origin,ride,walk,goal,dir:0});
 }
 function begin(def){
   g.farewell=null;g.job={def,errand:true,elapsed:0,wait:0};
   target(def.from);g.chime?.('start');g.hintUntil=0;
   g.notice('取件 · '+def.from.label,def.to.item+'　→　'+def.to.label+'　·　停稳取件',3.98);
 }
 function near(a){
   const dx=m.x-a.x,dz=m.z-a.z;
   return m.road===a.road&&Math.abs(m.y-a.y)<.43&&Math.abs(a.fx*dx+a.fz*dz)<2.62&&Math.abs(dx*a.fz-dz*a.fx)<1.625;
 }
 function ready(){
   const a=g.aim;
   return g.foot&&Math.abs(a.y-p.y)<.42&&metres(a.x-p.x,a.z-p.z,a.y-p.y)<2.61;
 }
 function load(){
   const j=g.job;
   j.parcel=true;j.elapsed=0;j.wait=0;target(j.def.to);g.chime?.('stop');
   g.notice('已取到'+j.def.to.item,'送往'+j.def.to.label+'　·　到达后步行交付',3.71);
 }
 function finish(j){
   const {def,elapsed}=j;
   const stars=elapsed<=def.goal?3:elapsed<=def.goal*1.48?2:1;
   const bonus=Math.round(26+def.ride*.023+def.walk*.149)+stars*19;
   data.points+=bonus;data.runs++;data.parcels++;
   persist(data);g.chime?.('finish');
   g.farewell={...g.aim,parcel:true};clear();g.hintUntil=g.time+6;
   g.notice('★'.repeat(stars)+'　送达 · +'+bonus+' 积分',def.to.reply+'　按 R 返回摩托',5.2);
 }
 function interact(){
   const j=g.job;
   if(j.parked&&ready()){finish(j);return;}
   if(g.foot)return;
   if(j.parked){door();return;}
   if(!j.parcel&&near(j.def.from)&&Math.abs(m.speed)<.59){load();return;}
   g.notice((j.parcel?'送往':'取件 · ')+g.aim.label,'沿导航行驶，在金色标记内停稳。',2.51);
 }
 function tick(dt){
    const j=g.job,{def}=j,a=g.aim;
    if(j.parcel)j.elapsed+=dt;
    if(!j.parked&&near(a)&&Math.abs(m.speed)<.59){
       if(j.parcel){
          j.parked=true;target(def.to.walk);g.chime?.('stop');
          if(!g.foot)g.notice('已到附近','按 F 下车，沿步行路线找到收件人。',3.26);
       }else if(!g.foot){
          j.wait+=dt;
          if(j.wait>.92){load();return;}
          g.interact='取件';
       }
    }else j.wait=0;
    let info=j.parcel?'靠边停稳后步行交付':'目的地　'+def.to.label;
    if(j.parked){
      info='步行交付　·　'+def.to.item;
      if(ready())g.interact='交给收件人';
      else if(!g.foot){g.interact='下车交付';g.actionKey='F';}
    }else if(g.foot)info='回到摩托车旁，按 F 上车';
    else if(!j.wait&&g.path?.distance<40){g.interact='靠边停稳';g.actionKey='空格';}
    const seconds=def.goal-Math.floor(j.elapsed);
    g.missionText={title:(j.parcel?'送往':'取件 · ')+g.aim.label,info,
      hint:j.parcel?seconds<0?'+'+(-seconds)+' 秒':'★ '+seconds+' 秒':'跑腿',rush:j.parcel&&seconds<12};
 }
 return {begin,order,tick,interact};
}
