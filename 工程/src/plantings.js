import {localX,localDepth} from './market-route.js';
import {inGap} from './nanbin-bank.js';
import {routes,westJunction,roadAt} from './scenic-roads.js';
import {verge,kerb} from './sidewalks.js';
import {terrainHeight} from './geography.js';
import {cableStops} from './platforms.js';
import {Box3,Vector3} from 'three';

// A crown is packed once at planting time. Avoid one heap object and a
// second list entry for every shrub during the final lighting pass.
export const gardenCell=(x,z)=>Math.round(x/2.05)+2048*Math.round(z/2.05);
let planted=new Set();
export function reservedBeds(){
 const cells=planted;planted=null;
 return cells;
}
const probe=new Vector3();
  const stairs=cableStops.map(({s,board,back})=>{
    const a=board(back),dx=a.x-s.x,dz=a.z-s.z;
    return {s,dx,dz,dy:a.y-s.y,inv:1/(dx*dx+dz*dz)};
  });

export function nursery(reserve=false){
 const tiles=new Map();
 function push(tree){
    if(reserve&&planted)planted.add(gardenCell(tree.x,tree.z));
    if(tree.x>-28&&tree.x<48&&tree.z> -30&&tree.z<36){
       const x=localX(tree.x,tree.z),z=localDepth(tree.x,tree.z),r=tree.rx;
       if(x>-19-r&&x<36+r&&z< -12&&z> -21.52&&tree.y+tree.ry>20.516||
         x>=23.37-r&&x<=35.713+r&&z> -13.62&&z<5.11)return;
    }
    if(tree.x>112&&tree.x<552&&tree.z< -122&&tree.z> -424&&stairs.some(({s,dx,dz,dy,inv})=>{
      const x=tree.x-s.x,z=tree.z-s.z,t=Math.max(0,Math.min(1,(x*dx+z*dz)*inv));
      const y=s.y+dy*t;
      return tree.y+tree.ry>y-.19&&tree.y-tree.ry<y+1.22&&(x-t*dx)**2+(z-t*dz)**2<(.922+tree.rx)**2;
    }))return;
    // The two tunnel mouths project below the landscape. Test vertical
    // clearance directly rather than using the nearest soil surface.
    const t=roadAt(tree.x,tree.z,-1,routes.crossing);
    if(t&&Math.abs(t.bore)<34&&tree.y+tree.ry>t.height&&
       tree.y-tree.ry<t.height+2.43&&t.distance<t.r.widthAt(t.at)*.5+tree.rx*.85)return;
    const k=Math.floor(tree.x/171)+1024*Math.floor(tree.z/171);
    let block=tiles.get(k);
    if(!block)tiles.set(k,block={bounds:new Box3(),used:0,words:new Int16Array(192)});
    if(block.words.length===block.used){
      const next=new Int16Array(2*block.used);
      next.set(block.words);block.words=next;
    }
    const data=block.words;
    let i=block.used;
    data[i++]=Math.round(tree.x*16);data[i++]=Math.round(tree.y*16);data[i++]=Math.round(tree.z*16);
    data[i++]=Math.round(tree.rx*512);data[i++]=Math.round(tree.ry*512);data[i++]=Math.round(tree.rz*512);
    block.used=i;block.bounds.expandByPoint(probe.set(tree.x,tree.y,tree.z));
 }
 return {tiles,push};
}
export const streetTrees=nursery(true),bankTrees=nursery();
export function grove(x,y,z,rx,ry,rz){
 bankTrees.push({x,y,z,rx,ry,rz});
}
export const windTime={value:0};
export function plant(kit){
 const {box,beam,mat,district}=kit;
 const bark=mat('#62564b'),soil=mat('#423932'),coping=mat('#85867e');
 let seed=18349;
 const rand=()=>((seed=seed*48271%2147483647)/2147483647);
 function add(x,y,z,rx,ry,rz=rx){
   if(x> -188.9&&x< -175.8&&z> -98.32&&z< -83.5)return;
   const a=roadAt(x,z);
   if(a&&a.bore<1.53&&Math.abs(a.height-y)<ry+1.37&&a.distance<a.r.widthAt(a.at)*.5+(ry<.59?.19:.12))return;
   streetTrees.push({x,y,z,rx,ry,rz});
 }
 function tree(q,h,r,grate){
   const {x,z,y,heading}=q;
   const u=x+.055*(rand()-.5),v=z+.055*(rand()-.5);
   if(grate){
     box(.397,.023,.531,coping,x,y+.008,z,heading);
     box(.362,.017,.486,soil,x,y+.018,z,heading);
   }
   const fork=y+h*.44;
   beam([x,y-.093,z],[u,fork+.16,v],.102,bark);
   for(let j=0;j<3;j++){
     const turn=heading+2.094*j+rand()*.34;
     const radius=r*(.27+rand()*.21);
     const ax=x+radius*Math.cos(turn),az=z+radius*Math.sin(turn);
     const level=fork+.348*h*(.77+rand()*.38);
     beam([u,fork+j*.046,v],[ax,level,az],.056,bark);
   }
   add(u,y+h*.93,v,r,r*(.81+rand()*.218),r*.934);
 }
 for(const r of [routes.south,routes.north,routes.peninsula,routes.central,routes.crossing,...Object.values(routes).filter(r=>r.link)]){
   for(const side of [-1,1]){
     const delta=r.loop?7.4:r.link?6.92:8.8;
     for(let d=3.75+rand()*delta;d<r.length;d+=delta){
       const path=verge(r,d,side),w=r.widthAt(d)*.5;
       if(path<.79||Math.abs(d-Math.round((d-5.5)/11)*11-5.5)<1.4)continue;
       if(r.id==='crossing'&&Math.abs(d-westJunction)<10||r.id==='north'&&d<10)continue;
       if(r.id==='longmen'&&side<0&&Math.abs(d-465)<3.28||r.id==='xinhua'&&side>0&&Math.abs(d-250)<2.42)continue;
       if(r.id==='south'&&side<0&&(inGap(d,2.3)||inGap(d+1.53,2.3)))continue;
       if(r.id==='south'&&(Math.abs(d-358.75)<9||Math.abs(d-1581)<9))continue;
       if(r.loop&&[138,283,495,526].some(a=>Math.abs(d-a)<4))continue;
       if((r.loop||r.link)&&rand()>.8)continue;
       const q=r.sample(d,side*(w+(path>1.15?path-.318:r.link?.59:.255)));
       q.y+=kerb(r,d);
       if(district.blocked(q.x,q.y+.5,q.z,.283))continue;
       const a=roadAt(q.x,q.z,q.y);
       if(a&&a.r!==r&&a.distance<a.r.widthAt(a.at)*.5+.58)continue;
       if(a?.r===routes.crossing&&Math.abs(a.bore)<34)continue;
       if(terrainHeight(q.x,q.z)>q.y+.29)continue;
       const radius=r.loop||r.link?.671+rand()*.452:.934+rand()*.733;
       tree(q,1.042+radius*.869+rand()*.31,radius,true);
       if(!r.loop&&path>1.16&&rand()>.421){
         const c=r.sample(d+.63,side*(w+path-.303));
         const l=.62+rand()*.83;
         const b=r.sample(d+.62+l*.5,side*(w+path-.302));
         if(district.blocked(b.x,b.y+.24,b.z,.29))continue;
         box(.367,.19,l+.19,coping,b.x,b.y+.143,b.z,b.heading);
         for(let j=0;j<=l;j+=.255){
           const f=r.sample(d+.62+j,side*(w+path-.302));
           add(f.x,f.y+.281,f.z,.219,.17+rand()*.09);
         }
       }
       // The bank-side green belt breaks up exposed retaining slopes
       // without dropping trees on to the lower riverwalk.
       if(r.id==='south'&&side===-1&&d<347)continue;
       if(r.loop||r.link&&rand()>.57||!r.link&&(side!==(r.id==='north'?1:-1)||rand()>.82))continue;
       for(let j=0;j<3;j++){
          const a=r.sample(d+j*1.8,side*(w+path+2.168+rand()*5.68));
          const ground=terrainHeight(a.x,a.z);
          if(ground<1.1||Math.abs(ground-a.y)>4.8||district.blocked(a.x,ground+.45,a.z,.81))continue;
          const radius=.83+rand()*1.51;
          add(a.x,ground+radius*.58,a.z,radius*1.21,radius*.88);
       }
     }
   }
 }
}
