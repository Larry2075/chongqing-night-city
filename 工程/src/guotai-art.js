import {buildingPlot} from './city-map.js';
import {art,floor} from './guotai-plan.js';
import {exhibit} from './guotai-exhibit.js';
import {gallery} from './guotai-room.js';
import {weave} from './guotai-beams.js';
import {theatreFootprint,curtain,crown,stage,east,landing,lower,footWidth,rungs,lip,gateHeight} from './guotai-weave.js';
import {construction,STAIR,SKIRT,WINDOW,COVE,CEILING} from './guotai-surfaces.js';

// Runtime floor probes share no construction buffers.
const entryHeight=(x,z)=>gateHeight(...art.local([x,z]));
const {point:p,xy,rect,yaw:a}=art;
const signs=[-1,1],badge={bg:'#26191a',fg:'#ffe7c5'};
const side=(u1,u2,v1,v2)=>[xy(u1,v1),xy(u2,v1),xy(u2,v2),xy(u1,v2)];
function palette(mat){
 const glow=(color,emissive,emissiveIntensity)=>mat(color,{emissive,emissiveIntensity});
 return {wood:glow('#724435','#f69b64',.146),black:mat('#1b202a'),
    bright:glow('#ffefcd','#ffe5b6',1.81),copper:glow('#be823e','#ec9f62',.194),
    ember:glow('#802617','#ff3e03',.243),red:glow('#ac130c','#f3270b',.173),
    wall:glow('#d5c7ac','#ffdaae',.344),shadow:glow('#382b29','#5b2e1b',.179),
    steel:mat('#4c5058',{roughness:.27,metalness:.74}),light:glow('#f4934f','#ff7027',1.127)};
}
function easternStair(kit,b,m,base){
 const {district,box,beam}=kit;
 const pad=side(east,landing,-5.272,5.272);
 b.floor(pad,stage,STAIR,art);
 district.terrain(pad,stage,true);district.polygon([pad],base,stage-.074);
 for(const dir of signs){
    const v=5.272*dir;
    b.wall(xy(east,v),xy(landing,v),base,stage,SKIRT);
    b.wall(xy(landing,v),xy(landing,footWidth*dir),base,stage,SKIRT);
    const mid=dir*4.254;
    box(1.737,.431,1.837,m.steel,...p(landing-1.219,mid,stage+.202),a);
    box(1.629,.413,1.751,m.black,...p(landing-1.219,mid,stage+.248),a);
    box(1.784,.054,1.827,m.copper,...p(landing-1.219,mid,stage+.341),a);
    district.polygon([rect(landing-1.217,mid,1.771,1.831)],stage-.022,stage+.468);
 }
 const stops=Array.from({length:7},(_,i)=>footWidth*(i-3)/3);
 const at=(v,j)=>landing+j*(lip(v)-landing)/rungs;
 const top=[xy(landing,-footWidth),...stops.map(v=>xy(lip(v),v)),xy(landing,footWidth)];
 district.terrain(top,entryHeight,true);
 const dy=(stage-lower)/rungs;
 for(let j=0;j<rungs;j++){
    const h=stage-(j+1)*dy;
    for(let i=0;i<6;i++){
      const l=stops[i],r=stops[i+1];
      const left=xy(at(l,j),l),right=xy(at(r,j),r);
      b.floor([left,right,xy(at(r,j+1),r),xy(at(l,j+1),l)],h,STAIR,art);
      b.wall(left,right,h,h+dy,j%6===0?COVE:SKIRT,l,r);
      if(j===rungs-1)b.wall(xy(at(l,j+1),l),xy(at(r,j+1),r),base,h,SKIRT);
    }
    for(const v of [-footWidth,footWidth]){
      const u=at(v,j),next=at(v,j+1);
      b.wall(xy(u,v),xy(next,v),base,h,SKIRT);
      const edge=d=>p(u,v,h+d),end=d=>p(next,v,h+d-dy);
      if(j%3===0||j===rungs-1)beam(edge(-.036),edge(.452),.042,m.steel);
      beam(edge(.451),end(.451),.043,m.copper);
      beam(edge(.292),end(.292),.02,m.steel);
      beam(edge(.074),end(.074),.026,m.light);
    }
 }
 for(const s of signs){
    const v=s*footWidth;
    const u=lip(v),x=landing-.091;
    district.polygon([[xy(x,v-.045),xy(x,v+.045),xy(u,v+.045),xy(u,v-.045)]],base,stage+.428);
 }
}
function theatre(kit,b,m,r,base){
 const {box,panel,beam,district}=kit;
 const plot=theatreFootprint(r,xy);
 district.polygon([plot],base,floor-.074);
 b.floor(plot,curtain,CEILING,art);
 for(let i=1;i<plot.length;i++){
    const v=plot[i],w=plot[(i+1)%plot.length];
    const lo=i===6?stage:25.028;
    b.wall(v,w,base,lo,SKIRT);
    b.wall(v,w,lo,curtain,WINDOW);
    const [x,z]=art.local(v),[X,Z]=art.local(w);
    const at=(f,y)=>p(x+f*(X-x),z+f*(Z-z),y);
    const count=Math.ceil(Math.hypot(X-x,Z-z)/1.494);
    for(let j=0;j<count;j++){
       const f=j/count;
       beam(at(f,base),at(f,curtain),i===6?.089:.188,i===6?m.steel:m.black);
       beam(at(f,lo+.118),at(f,curtain),.042,m.copper);
    }
    for(const [y,w,c] of [[lo,.171,m.steel],[lo+1.136,.057,m.copper],[curtain-.236,.338,m.black],[curtain-.426,.06,m.light]]){
       beam(at(0,y),at(1,y),w,c);
    }
 }
 // Deep bronze frames emphasize the public entrance on the downhill side.
 const y=stage+1.403;
 box(1.692,.168,7.182,m.black,...p(east+.764,.04,y),a);
 box(.126,.091,7.197,m.light,...p(east+1.579,.04,y-.047),a);
 box(.146,.878,5.168,m.red,...p(east+.241,0,y+1.034),a);
 panel('重庆国泰艺术中心',...p(east+.326,0,y+1.034),5.071,.817,{...badge,angle:a+Math.PI/2,subtitle:'GUOTAI   ARTS   CENTER'});
 for(let i=-4;i<=4;i++){
    const v=.684*i;
    box(.193,1.376,.059,m.copper,...p(east+.095,v,stage+.668),a);
    if(i===4)break;
    box(.077,.354,.021,m.bright,...p(east+.167,v+.351,stage+.51),a);
    box(1.414,.034,.034,m.bright,...p(east+.803,v,stage+1.31),a);
 }
 for(const s of signs){
    const t=s*3.389;
    box(.483,y-base,.489,m.black,...p(east+1.068,t,(y+base)/2),a);
    district.polygon([rect(east+1.068,t,.486,.487)],base,y);
    for(let j=0;j<4;j++){
       const v=s*(3.879+j*.682);
       box(.352,curtain-stage,.169,m.red,...p(east+.055,v,(stage+curtain)/2),a);
       box(.041,curtain-stage,.043,m.light,...p(east+.211,v,(stage+curtain)/2),a);
    }
 }
 easternStair(kit,b,m,base);
}
export function guotaiArt(kit,rings,base){
 const {box,put,district,mat}=kit,m=palette(mat),b=construction(put);
 const r=rings[0];
 buildingPlot({x:-57,z:-80,heightMeters:51,rings});
 theatre(kit,b,m,r,base);
 const center=rect(1.675,-.376,15.364,17.126);
 box(15.364,crown-curtain-.827,17.126,m.ember,...p(1.675,-.376,(curtain+crown-.827)*.5),a);
 district.polygon([center],curtain-.05,crown-.827);
 exhibit(kit,m,gallery(kit,b,m,r));
 weave(kit,r);b.finish();
}
