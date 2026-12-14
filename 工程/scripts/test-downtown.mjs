import {strict as assert} from 'node:assert';
import {routes} from '../src/scenic-roads.js';
import {transportRoutes} from '../src/transport.js';
import {exercise} from './test-grid.mjs';

// A joined run starts on the through street, passes all the way over
// the kerb and includes a run-out on the far side. No resets at joins.
export async function downtown(ev){
 const trips=[];
 const minor=(id,a=0,b=Infinity)=>{
   const v=transportRoutes.find(r=>r.sourcewayId===Math.abs(id));
   const points=v.path.points.slice();
   if(id<0)points.reverse();
   return points.slice(a,b).map(([x,y,z])=>[x,y+.006,z]);
 };
 const main=(key,from,to)=>{
   const r=routes[key],n=Math.ceil(Math.abs(to-from)/1.413);
   return Array.from({length:n+1},(_,i)=>{
      const p=r.sample(from+(to-from)*i/n);
      return [p.x,p.y+.03,p.z];
   });
 };
 function trip(name,...traces){
    const way=[];
    for(const q of traces.flat()){
      const p=way.at(-1);
      if(!p||Math.hypot(p[0]-q[0],p[2]-q[2])>.21)way.push(q);
    }
    trips.push({id:trips.length,name,kind:'street',way});
 }
 const east=minor(1413835643),west=minor(589450459);
 const junction=(way,[x,,z])=>way.findIndex(([u,,v])=>Math.hypot(x-u,z-v)<.01);
 const fork=junction(east,minor(1413835644)[0]),square=junction(west,east.at(-1));
 const wuyi=minor(59146663),bay=minor(1413835645),cross=junction(wuyi,bay.at(-1));
 assert(fork>0&&square>0&&cross>0);
 trip('八一路 · 五一路',main('central',375,385),bay,wuyi.slice(cross),main('minzu',55.7,69));
 trip('正阳街 · 新华路',main('central',401,411),minor(59146704),west,main('xinhua',190.7,204));
 trip('五一路 · 民族路',main('central',519,531.4),minor(589450457),wuyi,main('minzu',55.7,69));
 trip('筷子街 · 打铜街',main('central',375,385),bay,east.slice(0,fork),minor(1413835644),
       minor(-923828989),main('datong',65.29,78));
 trip('八一路 · 正阳街',bay,east,west.slice(square),main('xinhua',190.7,204));
 trip('来龙巷 · 邹容路',minor(815777215),minor(464062556),minor(59146778),minor(1300942273),
       minor(1499990187),main('central',125,139));
 trip('中华路辅道',main('central',88,101),minor(1300942271),minor(1499990187),minor(831047017));
 trip('邹容支路 · 来龙巷',main('central',50,61),minor(589450464),minor(-464062556),minor(1499990188));
 trip('大同路 · 中华路',minor(59146743),main('central',86,96));
 trip('戴家巷 · 五四路',minor(1430599043),minor(815777215),minor(1499990188));
 trip('沧白路 · 临江路',main('cangbai',95,106),minor(59146744),minor(1531447151));
 let complete=0,error=0;
 for(const reverse of [false,true]){
   const rows=reverse?trips.map(t=>({...t,way:t.way.slice().reverse()})):trips;
   const results=await ev(exercise,{trips:rows,models:[0,1,2]});
   for(const record of results){
     const [,name,,,,arrived,off,delta,air,impact]=record;
     assert(arrived&&!impact&&!air&&delta<=.22&&off<=1.21,
        'Street connection '+name+' '+(reverse?'reverse ':'forward ')+record.join('/'));
     complete++;
     error=Math.max(error,delta);
   }
 }
 assert.equal(complete,66);
 return {complete,error};
}
