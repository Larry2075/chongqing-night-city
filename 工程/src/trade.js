import {roof} from './trade-terrace.js';
import {buildingPlot} from './city-map.js';
import {construction,STAIR,SKIRT,WINDOW,COVE,CEILING,REVEAL} from './guotai-surfaces.js';
import {trade,grade,podium,deck,well,span,lip,start,stair,tread,tradeLift} from './trade-plan.js';

// Runtime floor probes share no construction buffers.
const lobbyHeight=(x,z)=>stair(local([x,z])[1]);
const sides=[-1,1],style={bg:'#13232e',fg:'#ffe5af'};
const {point:p,rect,xy,local,yaw:a}=trade;
const slots=(u,v,x,z)=>[xy(u,v),xy(x,v),xy(x,z),xy(u,z)];
function palette({mat}){
 const lit=(color,emissive,emissiveIntensity)=>mat(color,{emissive,emissiveIntensity});
 return {gold:lit('#b38448','#d99257',.184),stone:lit('#b7ab99','#d8aa83',.112),
    bronze:lit('#4f392d','#c47033',.075),shadow:mat('#252939'),black:lit('#122331','#03253d',.275),
    metal:mat('#858d92',{metalness:.72,roughness:.29}),
    pearl:lit('#fbf8df','#fff1cc',1.258),amber:lit('#fbecbc','#ffb362',1.32),
    icy:lit('#b8d6ec','#7fdfff',.843),blue:lit('#20649a','#329bea',.711),
    pink:lit('#c36468','#fc4b73',.782),dark:mat('#1b1d24')};
}
// Northeast mall frontage recessed at street level. The rest of the
// perimeter is carried directly into the fitted footings.
function mall(kit,b,m,site){
 const {bottom,rings:[outline]}=site;
 const {beam,box,panel,district}=kit;
 buildingPlot({...site,heightMeters:(podium-grade)/.35});
 const cap=grade+2.063;
 const i=outline.findIndex((q,j)=>local(q)[1]>7.99&&local(outline[(j+1)%outline.length])[1]>7.99);
 const [x,z]=local(outline[i]),[u,v]=local(outline[(i+1)%outline.length]);
 const front=t=>xy(t,z+(t-x)*(v-z)/(u-x));
 const openings=[front(-span),xy(-span,0),xy(span,0),front(span)];
 if(x>u)openings.reverse();
 const lower=[...outline.slice(0,i+1),...openings,...outline.slice(i+1)],shaft=rect(0,well,1.483,1.438);
 district.polygon([lower],bottom,cap+.07);
 district.polygon([outline,shaft],cap,podium);
 b.floor(outline,podium,STAIR,trade,[shaft]);
 b.floor(outline,cap,CEILING,trade,[shaft]);
 const names=['渝中书店','小 面 馆','茶 室','世 贸 大 厦','花 市'];
 const direction=outline.reduce((sum,[x,z],j)=>{const [u,v]=outline[(j+1)%outline.length];return sum+x*v-u*z;},0)<0?1:-1;
 for(const [j,q] of outline.entries()){
    const t=outline[(j+1)%outline.length];
    const L=Math.hypot(t[0]-q[0],t[1]-q[1]),dx=(t[0]-q[0])/L,dz=(t[1]-q[1])/L;
    const at=(u,y,v)=>[q[0]+dx*u-direction*dz*v,y,q[1]+dz*u+direction*dx*v];
    const yaw=Math.atan2(-dz,dx)+(direction<0?Math.PI:0);
    const part=(x,y,z,w,h,d,c)=>box(w,h,d,c,...at(x,y,z),yaw);
    const edge=(a,c)=>b.wall(xyFrom(a),xyFrom(c),bottom,grade+.037,SKIRT);
    function xyFrom(u){return [q[0]+dx*u,q[1]+dz*u];}
    const bays=Math.max(2,Math.ceil(L/1.746));
    b.wall(q,t,cap,podium-.094,WINDOW);
    for(let k=0;k<7;k++){
       const y=cap+(podium-cap)*(k+.024)/7;
       part(.5*L,y,.017,L+.063,.359,.157,m.stone);
       part(.5*L,y+.191,.064,L,.034,.098,k%2===0?m.gold:m.bronze);
    }
    for(let k=0;k<=bays;k++){
       const d=L*k/bays;
       part(d,(cap+podium)/2,.121,.156,podium-cap+.051,.186,m.metal);
       part(d,(cap+podium)/2,.226,.057,podium-cap+.051,.041,k%2===0?m.icy:m.black);
    }
    part(L*.5,podium-.158,.034,L+.099,.343,.311,m.shadow);
    part(L*.5,podium-.046,.193,L+.111,.076,.061,m.amber);
    const lo=bottom+.064;
    for(const [s,e] of j===i?[[0,Math.abs(span+x)*L/(u-x)],[Math.abs(span-x)*L/(u-x),L]]:[[0,L]]){
       const l=e-s;if(l<.014)continue;
       edge(s,e);
       b.wall(xyFrom(s),xyFrom(e),grade+.01,cap,WINDOW);
       const count=Math.ceil(l/1.67);
       for(let k=0;k<=count;k++){
          const x=s+l*k/count;
          part(x,(lo+cap)/2,.058,.136,cap-lo,.214,m.bronze);
          part(x,(grade+cap)/2,.172,.033,cap-grade,.044,m.gold);
       }
       part((s+e)/2,grade+1.747,.281,l,.199,.718,m.dark);
       part((s+e)/2,grade+1.628,.576,l,.058,.062,m.amber);
       if(l>3){
          const text=names[j===i?(s>0?1:0):j%names.length];
          const w=Math.min(l-.42,2.752);
          part((s+e)/2,grade+1.321,.14,w+.146,.563,.152,m.shadow);
          panel(text,...at((s+e)/2,grade+1.314,.223),w,.476,{angle:yaw,...style});
       }
    }
 }
 // Tall fin sign faces the pedestrian entrance.
 const y=grade+5.441;
 box(6.784,2.981,.577,m.black,...p(0,8.487,y),a);
 box(6.831,.076,.62,m.amber,...p(0,8.498,y+1.459),a);
 panel('重庆世界贸易中心',...p(0,8.801,y),6.177,1.423,{...style,angle:a,subtitle:'CHONGQING   WORLD   TRADE   CENTER'});
}
function lobby(kit,b,m,bottom){
 const {box,panel,district}=kit;
 const part=(x,h,v,w,t,d,c)=>box(w,t,d,c,...p(x,v,grade+h),a);
 const stop=(x,v,w,d,h)=>district.polygon([rect(x,v,w,d)],bottom,grade+h);
 const pad=slots(-span,0,span,lip);
 b.floor(pad,grade,STAIR,trade);
 district.terrain(pad,grade,true);
 district.polygon([pad],bottom,grade-.094);
 const stairs=slots(-span,lip,span,start);
 district.terrain(stairs,lobbyHeight,true);
 for(let k=0;k<5;k++){
    const v=lip+k*tread,h=stair(v+.012);
    b.floor(slots(-span,v,span,v+tread),h,STAIR,trade);
    b.wall(xy(-span,v),xy(span,v),h,h+.0464,k%2?SKIRT:COVE);
    if(k===4)b.wall(xy(-span,start),xy(span,start),bottom,h,SKIRT);
    for(const s of sides)b.wall(xy(s*span,v),xy(s*span,v+tread),bottom,h,SKIRT);
 }
 b.wall(xy(-span,0),xy(span,0),bottom,grade+2.216,REVEAL);
 for(const s of sides){
    const u=span*s;
    b.wall(xy(u,0),xy(u,lip),bottom,grade+2.192,REVEAL);
    for(let j=0;j<=26;j++)part(s*(span-.017),1.002,.174+j*.308,.132,2.041,.049,m.bronze);
    for(const h of [.066,1.24,1.888])part(s*(span-.114),h,4.537,.058,.053,8.684,h>1?m.gold:m.pearl);
    for(let j=0;j<3;j++){
       const v=2.582+2.27*j;
       part(s*(span-.126),.815,v,.094,.789,1.941,m.black);
       panel(['天 台    1 3 1','观 光 电 梯','世 贸 大 厦'][j],...p(s*(span-.186),v,grade+.81),1.903,.728,
          {...style,angle:a-s*Math.PI/2,subtitle:['ROOFTOP  131','SKY  LIFT','WORLD  TRADE  CENTER'][j]});
    }
    part(u,1.039,8.64,.292,2.113,.719,m.bronze);
    part(u,1.062,9.02,.168,2.062,.061,m.amber);
    stop(u,8.64,.312,.743,2.037);
    part(s*.951,1.924,5.161,.061,.083,7.238,m.amber);
 }
 for(let j=0;j<14;j++)part(0,1.989,1.827+j*.512,3.645,.141,.098,m.black);
 part(0,2.074,9.182,4.248,.131,2.014,m.shadow);
 part(0,1.99,10.154,4.276,.063,.102,m.pearl);
 part(0,1.756,8.692,3.42,.592,.347,m.black);
 panel('世贸　·　天台 131',...p(0,8.889,grade+1.76),3.359,.526,{...style,angle:a,subtitle:'262 M    /    ROOFTOP   TERRACE'});
}

function exteriorLift(kit,b,m){
 const {district,box,panel}=kit;
 const high=deck+1.371,cap=grade+2.063;
 const bar=(x,y,v,w,h,d,c)=>box(w,h,d,c,...p(x,v,y),a);
 const stop=(x,v,w,d,lo,hi)=>district.polygon([rect(x,v,w,d)],lo,hi);
 // The car faces the river. The doors open towards the lobby at the
 // bottom, towards the back of the car at the top. No through-slab.
 for(const s of sides){
    const u=s*.756;
    for(const v of [.146,1.458]){
       bar(u,(high+grade)*.5,v,.178,high-grade,.138,m.shadow);
       bar(u+s*.088,(high+grade)*.5,v,.048,high-grade,.052,m.gold);
    }
    bar(u+s*.084,(high+grade)*.5,well,.176,high-grade,1.331,m.metal);
    bar(s*.696,(high+grade)*.5,well,.116,high-grade,.142,m.shadow);
    bar(s*.592,(high+deck)*.5,.043,.082,high-deck,.063,m.amber);
    b.wall(xy(u,1.464),xy(u,.13),cap,podium+.105,REVEAL);
    for(const h of [grade,deck]){
       stop(u,well,.213,1.424,h-.088,h+1.389);
       const dir=h===grade?1:-1;
       bar(u,h+.763,well+dir*.698,.18,1.522,.083,m.gold);
       bar(u,h+.722,well+dir*.747,.127,.283,.05,m.shadow);
       bar(u,h+.722,well+dir*.778,.037,.058,.018,m.pearl);
    }
    bar(s*1.241,grade+1.024,.732,.851,2.062,1.435,m.shadow);
    stop(s*1.241,.732,.868,1.439,grade,cap);
 }
 b.wall(xy(-.736,1.524),xy(.736,1.524),cap,podium+.124,SKIRT);
 b.wall(xy(-.736,.108),xy(.736,.108),cap,podium+.124,COVE);
 stop(0,well,1.477,1.418,cap,deck-.119);
 stop(0,.065,1.58,.217,grade-.023,cap);
 stop(0,1.522,1.58,.157,deck-.02,high);
 for(let k=0;k<=53;k++){
    const y=cap+k*(deck-cap-.731)/53;
    for(const s of sides)bar(s*.767,y,well,.262,k%5?.044:.126,1.376,k%5?m.shadow:m.metal);
    if(k%5===0)for(const s of sides)bar(s*.818,y+.087,1.493,.233,.038,.099,m.icy);
 }
 bar(0,high,well,1.851,.137,1.672,m.black);
 for(const [y,v,d,s] of [[grade,1.483,1,'天 台　↑'],[deck,.033,-1,'邹容路　↓']]){
    bar(0,y+1.302,v,1.682,.329,.151,m.bronze);
    bar(0,y+1.116,v,1.459,.031,.157,m.amber);
    panel(s,...p(0,v+d*.084,y+1.301),1.422,.263,{...style,angle:d>0?a:a+Math.PI});
 }
 district.terrain(rect(0,well,1.515,1.674),deck,false,true);
 district.transfer(tradeLift);
}
// The tower and podium occupy the same parcel. Build a single 8-storey
// plinth. Carry only the six-sided tower to the public terrace.
function tower(kit,m,body,fabric){
 const {district,box,beam,panel}=kit;
 const outline=body.rings[0],eave=deck-.142;
 const records={...body,base:podium,bottom:podium-.031,top:eave,heightMeters:(eave-podium)/.35,
    floors:54,style:4,detailed:true,kind:'commercial'};
 const index=district.polygon(body.rings,podium-.072,eave);
 fabric.add(records,false,null,index);
 for(let i=0;i<outline.length;i++){
    const [x,z]=outline[i],[X,Z]=outline[(i+1)%outline.length];
    const L=Math.hypot(X-x,Z-z),dx=(X-x)/L,dz=(Z-z)/L;
    const at=(f,y,v=0)=>[x+dx*f-dz*v,y,z+dz*f+dx*v];
    const yaw=Math.atan2(-dz,dx),short=L<7;
    const rib=(f,t,w,c,lo=podium,hi=deck)=>box(w,hi-lo,w,c,...at(f,(lo+hi)/2,t),yaw);
    const band=(h,t,d,c,k)=>box(L+.026,t,d,c,...at(.5*L,h,k),yaw);
    const n=short?4:9;
    for(let j=0;j<n;j++){
        const f=L*j/n;
        rib(f,.029,j?.088:.24,j?m.metal:m.black);
        if(j===0)rib(f,.105,.076,m.icy);
        else if(j%3===0)rib(f,.091,.029,m.blue);
    }
    for(const k of [2,16,31,46,51]){
       const h=podium+k*(eave-podium)/54;
       band(h,.438,.232,m.black,.022);
       band(h+.291,.116,.228,m.metal,.041);
       band(h-.197,.069,.247,k===51?m.amber:m.icy,.071);
    }
    for(let j=0;j<3;j++)band(deck-.421-j*.314,.189,.243,j===0?m.icy:m.shadow,.111);
    if(short){
       const y=deck-2.796;
       band(y,2.836,.247,m.black,.113);
       panel('W T C',...at(.5*L,y,.263),L*.831,1.452,{...style,angle:yaw,subtitle:'CHONGQING'});
    }
 }
}
export function buildTrade(kit,site,body,fabric){
 const b=construction(kit.put),m=palette(kit);
 mall(kit,b,m,site);lobby(kit,b,m,site.bottom);tower(kit,m,body,fabric);
 exteriorLift(kit,b,m);roof(kit,m,body);
 b.finish('邹容路 · 世贸裙楼');
}
