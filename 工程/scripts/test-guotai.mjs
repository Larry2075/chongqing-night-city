import {museum} from '../src/visits.js';
import {gateHeight,lip,rungs,landing,stage} from '../src/guotai-weave.js';
import {gardens,plazaSeat,art,park,bore,soffit,floor,flightHeight,from,tread,steps,flights,stride,mid,parks,nosing,count,terraces} from '../src/guotai-plan.js';
import {transportRoutes} from '../src/transport.js';
import {centralGrade} from '../src/central-grade.js';

export async function guotai(ev){
 const treads=[],southern=[],passage=[];
 for(let i=0;i<flights;i++)for(let j=0;j<steps;j++){
    const u=from+i*stride+(j+.5)*tread;
    for(const z of [-.61,0,.53])treads.push(art.site(u,mid+z,flightHeight(u)));
 }
 for(const start of parks)for(let j=0;j<count;j++){
    const v=start+(j+.5)*nosing;
    for(const x of [-4.1,.05,3.63])treads.push(park.site(x,v,terraces(v)));
 }
 for(const t of [-1.54,-1.176,.12,4.95,6.56,12,15.51,22.78,25.424,31,35.44,41.034,50,58.99,64,66.05]){
    const pt=park.site(.3,t,terraces(t));
    if(t< -1.32)pt.y=centralGrade(pt.x,pt.z)-.055;
    southern.push(pt);
 }
 southern.push(art.site(-24.975,-4.413,floor),art.site(-24.113,.041,floor),museum.place);
 const site={...museum,parking:undefined};
 const gallery=[[-18.058,.149],[-14.782,.209],[-13.27,2.833],[-8.109,3.047],[-8.132,-3.113],
   [-14.404,-3.113],[-14.796,.237],[-18.086,.149]].map(([x,v])=>art.site(x,v,floor));
 const lobby=[];
 for(const v of [-2.418,0,2.118]){
    for(let j=0;j<rungs;j++){
       const u=landing+(lip(v)-landing)*(j+.5)/rungs;
       treads.push(art.site(u,v,gateHeight(u,v)));
    }
    lobby.push([art.site(lip(v)+.44,v,22.746),art.site(landing-.13,v,stage),art.site(10.52,v,stage)]);
 }
 const lane=transportRoutes.find(r=>r.sourcewayId===815777216);
 for(let k=0;k<=144;k++){
    const {p:[x,y,z]}=lane.path.sample(lane.path.length*k/144);
    for(const d of [-1.158,-.631,0,.631,1.158])passage.push(bore.site(bore.local([x,z])[0],d,y));
 }
 const origin=[-.602,.602].map(d=>({...bore.site(-2.316,d,28.846),heading:bore.yaw+Math.PI/2}));
 return ev(({site,treads,southern,passage,origin,soffit,chairs,gallery,lobby})=>{
   const {g,m,person:p,mission,car,action,simulate,floor,district,motor,onFoot,paint}=cq;
   const assert=(ok,n,a=p)=>{if(!ok)throw Error(n+' @ '+[a.x,a.y,a.z].map(x=>x.toFixed(3)).join('/'));};
   const prior=[g.save.model,g.paused];g.paused=false;
   let trips=0,benches=0,cameras=0;
   for(const q of passage){
     const {x,y,z}=q;
     for(let t=.22;t<=1.891;t+=.383)assert(!floor.solid(x,y+t,z,.124),'street blocked',q);
     assert(soffit-y>2.42&&Math.abs(floor.level(x,z,y,false,.08)-y)<.044,'street height',q);
     if(Math.hypot(x+81.66,z+115.27)<10)assert(floor.solid(x,soffit+.012,z,.03),'missing roof',q);
   }
   for(const model of [0,1,2])for(const q of origin){
      g.save.model=model;car.choose(model);mission.warp(q);simulate(0,{});
      let covered=0;
      for(let j=0;j<446&&m.x< -70.9;j++){
        motor.tick(.028,{gas:+(m.speed<9.3),stop:0,turn:0});
        if(m.tunnel){
           covered++;
           if(covered%22===1){
              g.yaw=m.heading;paint(.023,{});
              const t=cq.cam.position;
              assert(t.y<soffit&&!floor.camera(t.x,t.y,t.z),'car camera',t);cameras++;
           }
        }
        assert(m.impact<.005&&m.air<.038,'vehicle '+model,m);
      }
      assert(m.x> -71&&covered>12,'drive through '+model,m);trips++;
   }
   g.save.model=prior[0];car.choose(prior[0]);
   for(const q of treads){
     const h=floor.stand(q.x,q.y,q.z,true,.12);
     assert(h!=null&&Math.abs(h-q.y)<.001,'tread '+h,q);
   }
   function walk(seq){
     for(const q of seq){
       let d=1e3;
       for(let j=0;j<777;j++){
         d=Math.hypot(q.x-p.x,q.z-p.z);if(d<.044)break;
         p.yaw=Math.atan2(q.x-p.x,q.z-p.z);
         simulate(.028,{gas:1,fast:d>.315});
       }
       assert(d<.044,'path towards '+[q.x,q.z]);
       assert(Math.abs(p.y-q.y)<.144,'level '+q.y);p.vx=p.vz=0;
     }
   }
   mission.warp(...site.park);mission.waypoint(site);action('KeyF');simulate(.016,{});
   for(let i=0;i<1499&&g.aim;i++){
      const q=g.path?.guide||site;
      p.yaw=Math.atan2(q.x-p.x,q.z-p.z);simulate(.028,{gas:1,fast:true});
   }
   assert(g.foot&&!g.aim&&Math.abs(p.y-site.y)<.04,'north stair guidance');
   walk([site.place]);
   walk(gallery.slice(0,4));
   assert(g.shelter>.89,'enclosed exhibition');paint(.015,{});
   walk(gallery.slice(4));walk([site.place]);assert(g.shelter<.09,'open court');
   walk(site.trail.slice(0,-1).reverse());
   const s=southern[0];onFoot(s.x,s.y,s.z,0);
   walk(southern);walk([...southern].reverse());
   for(const path of lobby){
      const t=path[0];onFoot(t.x,district.soil.height(t.x,t.z),t.z,0);
      walk(path);walk([...path].reverse());
   }
   for(const q of chairs){
     onFoot(q.x+.422*Math.sin(q.yaw),q.y,q.z+.422*Math.cos(q.yaw),q.yaw+Math.PI);
     simulate(.021,{});action('KeyE');assert(g.seat?.q.place==='国泰广场','sit');
     paint(.022,{});action('KeyC');paint(.012,{});action('KeyE');simulate(.021,{});
     assert(!g.seat&&Math.abs(p.y-q.y)<.003&&floor.stand(p.x,p.y,p.z)!=null,'stand');benches++;
   }
   mission.warp('hongya');simulate(0,{});g.paused=prior[1];
   return {trips,cameras,benches,gallery:gallery.length,east:lobby.length,treads:treads.length,passage:passage.length,upper:southern.length};
 },{site,treads,southern,passage,origin,soffit,gallery,lobby,chairs:gardens.map(plazaSeat)});
}
