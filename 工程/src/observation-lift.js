import * as T from 'three';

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
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),parts.length);
 for(const [i,[x,y,z,w,h,d,c]] of parts.entries()){
   mesh.setMatrixAt(i,data.makeScale(w,h,d).setPosition(x,y,z));
   mesh.setColorAt(i,paint.setHex(c));
 }
 mesh.name='观景梯';return mesh;
}
