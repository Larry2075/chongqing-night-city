import {shafts} from './river-route.js';
import {tradeLift} from './trade-plan.js';
import {wfcLift} from './wfc-plan.js';
import * as T from 'three';
import {stationYaw,platforms} from './metro-plan.js';
import {at,liftU,liftV,skyDeck,angle} from './crystal-plan.js';

// Covers the opening while parked. Retract it for the whole trip to keep
// the view unobstructed when the player crosses the top landing.
export function upperLanding(){
 const slide=new T.Mesh(new T.BoxGeometry(1.457,.062,1.338),new T.MeshPhongMaterial({color:0x53515a}));
 slide.position.set(...at(liftU,skyDeck-.031,liftV));slide.rotation.y=angle;
 const covers=new T.Group();covers.add(slide);
 const floor=slide.clone();
 floor.position.set(wfcLift.x,wfcLift.high-.031,wfcLift.z);floor.rotation.y=wfcLift.rotation;
 covers.add(floor);
 const roof=new T.Mesh(new T.BoxGeometry(1.521,.062,1.694),slide.material);
 roof.position.set(tradeLift.x,tradeLift.high-.031,tradeLift.z);roof.rotation.y=tradeLift.rotation;
 covers.add(roof);
 for(const {lift} of platforms){
   const plate=new T.Mesh(new T.BoxGeometry(1.264,.062,1.107),slide.material);
   plate.position.set(lift.x,lift.high-.031,lift.z);plate.rotation.y=stationYaw;
   covers.add(plate);
 }
 const sill=new T.BoxGeometry(1.403,.074,1.333);
 for(const lift of shafts){
   const cap=new T.Mesh(sill,slide.material);
   cap.position.set(lift.x,lift.high-.037,lift.z);cap.rotation.y=lift.rotation;
   covers.add(cap);
 }
 return covers;
}

// Only the moving cabin exists while aboard. Fixed landing slabs and
// guide rails are part of the static street batch.
export function cabinFrame(){
 const parts=[],data=new T.Matrix4(),paint=new T.Color();
 const bar=(x,y,z,w,h,d,c=0x555f6a)=>parts.push([x,y,z,w,h,d,c]);
 bar(0,-.042,0,1.24,.084,1.04,0x453d33);
 bar(0,.997,0,1.24,.06,1.04,0x333e42);
 for(const side of [-1,1]){
   for(const s of [-1,1])bar(side*.589,.5,s*.48,.047,1.0,.051,0x535966);
   bar(0,.096,side*.493,1.2,.192,.047);
   bar(side*.597,.096,0,.023,.192,.954);
   for(const y of [.208,.372,.863]){
     const w=y>.7?.09:.026;
     bar(0,y,side*.474,1.203,w,.034);
     bar(side*.578,y,0,.043,w,.941);
   }
   bar(0,.878,side*.454,1.17,.021,.017,0xffdb95);
   bar(side*.553,.878,0,.019,.021,.924,0xffdb95);
   bar(side*.393,.948,0,.049,.029,.937,0xffdfb3);
   bar(.592,.58,side*.469,.162,.279,.057,0x373e49);
   for(let j=0;j<4;j++)bar(.535+(j%2)*.043,.56+Math.floor(j/2)*.049,side*.435,.025,.03,.017,0xd4ae6d);
 }
 const update=indicator(parts,bar);
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),parts.length);
 for(const [i,[x,y,z,w,h,d,c]] of parts.entries()){
   mesh.setMatrixAt(i,data.makeScale(w,h,d).setPosition(x,y,z));
   mesh.setColorAt(i,paint.setHex(c));
 }
 mesh.indicate=(lift,y)=>update(mesh,lift,y,paint);
 mesh.name='观景梯';return mesh;
}

// A local two-digit display rides with the car. All segments share the
// railings' cube and the existing cabin draw, even during the changeover.
function indicator(parts,bar){
 const start=parts.length;
 bar(.577,.622,0,.039,.202,.359,0x262b31);
 bar(.551,.622,0,.016,.17,.332,0x11161e);
 bar(.542,.708,0,.012,.006,.341,0xe4b269);
 const base=parts.length;
 for(const z of [.017,-.062]){
   for(const h of [.057,0,-.057])bar(.541,.622+h,z,.009,.008,.049);
   for(const side of [-1,1])for(const h of [.029,-.029])bar(.541,.622+h,z+side*.027,.009,.047,.008);
 }
 for(const dir of [-1,1])for(let k=0;k<=3;k++)
    bar(.54,.622+dir*(.049-.011*k),.112,.009,.011,.015+.016*k);
 const digits=[125,24,79,31,58,55,119,25,127,63];
 let last;
 return (mesh,lift,y,color)=>{
   const here=lift.id===wfcLift.id;
   mesh.count=here?parts.length:start;
   if(!here)return;
   const floor=Math.max(1,Math.min(74,1+Math.round((y-wfcLift.low)*73/(wfcLift.high-wfcLift.low))));
   const down=lift.start>lift.end;
   if((down?-floor:floor)===last)return;
   last=down?-floor:floor;
   const light=(i,on)=>mesh.setColorAt(base+i,color.setHex(on?0xffdb96:0x2e3134));
   for(let j=0;j<14;j++){
     const pattern=j<7?floor<10?0:digits[Math.floor(floor/10)]:digits[floor%10];
     light(j,pattern&(1<<(j%7)));
   }
   for(let j=0;j<8;j++)light(j+14,(j<4)===down);
   mesh.instanceColor.needsUpdate=true;
 };
}
