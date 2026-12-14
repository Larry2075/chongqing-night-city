// Visible faces of the historic courtyards, indexed in the source
// footprint ring. The roofline archetypes refer to the Huguang survey.
// Exact profiles, ornaments and which run to assign are interpretive.
const edges={
 866088572:{1:3,3:3},866088573:{2:3},
 866088576:{0:4,3:3,4:4},
 866088577:{0:1,3:2,7:4,10:2},
 866088578:{0:2,2:2,3:4},
 866088579:{0:2},
 866088580:{1:2,10:2,11:2},
 866088582:{0:1,1:3,2:4},
 866088585:{3:1,4:3},
 866088586:{2:2,3:4},
 866088587:{2:2},866088588:{4:3},
 866088602:{1:3},866088606:{2:3},866088607:{3:3},
 r11821433:{2:1,6:3},r11821434:{6:3,7:4}
};
function silhouette(kind,t,L){
 const u=Math.abs(t*2-1),b=1-u;
 if(kind===1){
   // Rising spine and two lower whorls, following the slope of the block.
   const hump=(center,width)=>Math.exp(-(((t-center)/width)**2));
   return .316+.43*t+.974*hump(.52,.127)+.372*hump(.129,.057)+.39*hump(.88,.074)
     +.307*(1-t)**14+.396*t**16;
 }
 if(kind===2){
   const scale=Math.min(1,L*.22);
   return .281+scale*(.724*Math.sqrt(Math.max(.0,1-u*u))+.34*Math.cos(u*6.283)*b+.22*u**7);
 }
 return .756+Math.min(.376,L*.056);
}

// One continuous closed profile in the local plane of each building
// edge. The yellow render, sloped tiles, tapered eaves and back of each
// wall use the same 16-bit roof sheet as the inherited hip roofs.
export function enclosure(sheet,district,p){
 const plan=edges[p.id];
 if(!plan)return;
 const ring=p.rings[0],winding=Math.sign(ring.reduce((sum,[x,z],i)=>{
   const [u,v]=ring[(i+1)%ring.length];return sum+x*v-z*u;
 },0));
 for(const key in plan){
   const i=+key,kind=plan[key],a=ring[i],b=ring[(i+1)%ring.length];
   if(!a||!b)throw Error('Missing guild building edge '+p.id+'/'+key);
   const L=Math.hypot(b[0]-a[0],b[1]-a[1]);
   const dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L;
   const pos=(s,y,k)=>[a[0]+dx*s+winding*dz*k,y,a[1]+dz*s-winding*dx*k];
   const H=p.top-p.base,base=p.base;
   if(kind===4){
     gallery(sheet,pos,L,p);
     continue;
   }
   const count=kind===1?Math.ceil(L*3.6):kind===2?Math.ceil(L*3.86):1;
   let prev,crest=0;
   for(let j=0;j<=count;j++){
     const t=j/count,s=t*L,h=H+silhouette(kind,t,L);
     crest=Math.max(crest,h);
     // Normal offset, ordinate, section, material for the outgoing strip.
     const profile=[
       [.081,.042,.042,6],[.081,h-.171,h-.171,3],
       [.122,h-.171,0,7],[.122,h-.119,.048,3],
       [.162,h-.119,0,2],[.162,h-.024,1,1],
       [.047,h+.039,.18,3],[.047,h+.111,.072,4],
       [-.086,h+.117,0,3],[-.086,h+.039,.08,1],
       [-.217,h-.024,.18,2],[-.217,h-.128,0,3],
       [-.157,h-.128,0,6],[-.157,H-.107,H-.107,3],
       [.081,H-.107,H-.107,3]
     ];
     const rows=[];
     for(let k=0;k<profile.length-1;k++){
       const tag=profile[k][3];
       const vertices=[k,k+1].map(id=>{
         const [off,y,v]=profile[id];
         const u=tag===6?2.316*(Math.max(1,Math.round(L/2.316))*t-.5):s-L*.5;
         return sheet.vertex(pos(s,base+y,off),u,tag===6?y:v,tag);
       });
       rows.push(vertices);
       if(prev)sheet.join(prev[k],vertices);
     }
     if(!j||j===count){
       const left=sheet.row([[pos(s,base+.042,.081),0,0],[pos(s,base+h-.048,.081),0,h]],6);
       const right=sheet.row([[pos(s,base+.042,-.157),.24,0],[pos(s,base+h-.048,-.157),.24,h]],6);
       sheet.join(left,right);
       sheet.band(pos(s,base+h-.15,.162),pos(s,base+h-.15,-.217),
                  pos(s,base+h+.038,.162),pos(s,base+h+.038,-.217),3);
       sheet.band(pos(s,base+h,.047),pos(s,base+h,-.086),
                  pos(s,base+h+.111,.047),pos(s,base+h+.111,-.086),4);
     }
     prev=rows;
   }
   const foot=[[0,.08],[L,.08],[L,-.16],[0,-.16]].map(([s,k])=>{
     const [x,,z]=pos(s,0,k);return [x,z];
   });
   district.polygon([foot],base+.07,base+crest+.087);
 }
}

// The lintel and the projecting canopy sit on the same bay divisions
// as the timber screens. Keep the foot passage free of supports.
function gallery(g,pos,L,p){
 const n=Math.max(1,Math.round(L/1.157)),H=p.top-p.base;
 const sill=p.base+H*(p.heightMeters>5?.511:.089);
 function wood(u,v,y,Y,k,l,tag=7){
   const a=pos(u,y,l),b=pos(v,y,l),c=pos(u,Y,l),d=pos(v,Y,l);
   g.band(a,b,c,d,tag);
   g.band(a,b,pos(u,y,k),pos(v,y,k),3);
   g.band(c,d,pos(u,Y,k),pos(v,Y,k),4);
   g.band(a,c,pos(u,y,k),pos(u,Y,k),tag);
   g.band(b,d,pos(v,y,k),pos(v,Y,k),tag);
 }
 wood(0,L,p.base+.051,p.base+.119,0,.113,4);
 wood(0,L,p.top-.145,p.top+.015,0,.161);
 for(let i=0;i<=n;i++){
   const s=i*L/n;
   wood(s-.063,s+.063,p.base+.038,p.base+.211,0,.121,4);
   wood(s-.046,s+.046,p.base+.168,p.top-.083,0,.103);
   for(const [dy,w,k]of [[-.306,.162,.135],[-.246,.249,.213],[-.195,.329,.266]]){
     wood(s-w*.5,s+w*.5,p.top+dy,p.top+dy+.049,0,k,dy===-.246?3:7);
   }
   if(sill-p.base>.46){
     wood(s-.054,s+.054,sill-.282,sill-.14,0,.138);
     wood(s-.109,s+.109,sill-.214,sill-.147,.081,.248);
   }
 }
 if(sill-p.base>.46){
   const y=sill-.138;
   wood(-.024,L+.024,y-.022,y+.071,-.008,.309);
   const row=(z,h,u,tag)=>g.row([[pos(-.074,y+h,z),0,u],[pos(L+.074,y+h,z),L+.148,u]],tag);
   g.join(row(.005,.197,0,1),row(.386,.063,.379,1));
   g.join(row(.386,.063,1,2),row(.386,-.029,0,2));
   g.join(row(.386,-.029,0,3),row(.005,.111,.39,3));
   wood(.049,L-.049,sill+.146,sill+.188,0,.117,4);
 }
}
