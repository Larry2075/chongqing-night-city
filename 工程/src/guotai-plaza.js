import {buildingPlot} from './city-map.js';
import {seats} from './quay.js';
import {streetTrees} from './plantings.js';
import {construction,clip,STONE,STAIR,SKIRT,WINDOW,COVE,CEILING,REVEAL} from './guotai-surfaces.js';
import {gardens,plazaSeat,art,park,bore,gap,soffit,floor,low,parks,count,nosing,foot,from,mid,inner,outer,first,last,
        top,steps,tread,stride,landing,flights,flightHeight,terraces,rise} from './guotai-plan.js';

// Runtime floor probes share no construction buffers.
const plazaHeight=(x,z)=>terraces(along([x,z]));
const approachHeight=(x,z)=>flightHeight(art.local([x,z])[0]);
const across=p=>bore.local(p)[1],along=p=>park.local(p)[1];
const point=([x,z],h)=>[x,h,z];
const trim=(r,D,start,end)=>clip(clip(r,p=>D(p)-start),p=>end-D(p));
const xy=(a,b,f)=>[a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])];
const halves=[-1,1];
function palette(mat){
 return {iron:mat('#35383b'),ash:mat('#867e72'),wood:mat('#945736'),sand:mat('#c8b69c'),
   gold:mat('#a27443'),black:mat('#242933'),wall:mat('#746557'),red:mat('#8c2921'),
   light:mat('#ffe0ae',{emissive:'#ffbd69',emissiveIntensity:1.22}),
   white:mat('#fdf9e5',{emissive:'#ffe4af',emissiveIntensity:1.541})};
}
const badge={bg:'#28252a',fg:'#ffe4b5'};
const theatreWall=(a,b)=>{
 const [u,v]=art.local(a),[x,z]=art.local(b);
 return Math.abs(u+18.77)<.06&&Math.abs(x+18.26)<.06&&v>9&&z< -12;
};
function rail({beam,box,district},m,a,b,h,y=h){
 const L=Math.hypot(a[0]-b[0],a[1]-b[1]);
 if(L<.01)return;
 const n=Math.ceil(L/.831);
 const edge=(k,t,c)=>beam(point(a,h+k),point(b,y+k),t,c);
 edge(.029,.072,m.ash);edge(.406,.029,m.wood);
 edge(.334,.012,m.iron);edge(.146,.016,m.iron);
 for(let i=0;i<=n;i++){
    const t=i/n,[x,z]=xy(a,b,t);
    box(.027,.393,.032,m.iron,x,h+(y-h)*t+.21,z);
 }
 const dx=(b[0]-a[0])*.037/L,dz=(b[1]-a[1])*.037/L;
 const side=(p,k)=>[p[0]+dz*k,p[1]-dx*k];
 district.polygon([[side(a,1),side(a,-1),side(b,-1),side(b,1)]],Math.min(h,y)-.191,Math.max(h,y)+.431);
}
// Carve the underpass out of the base, not out of the terrace. Only
// this section spans the street. Both adjoining wings reach the ground.
function building(kit,b,m,r,bottom){
 const {district,beam,box,panel}=kit;
 const bands=parks.flatMap(s=>Array.from({length:count},(_,j)=>s+j*nosing));
 const south= -20,north=118;
 const boundaries=[south,...bands,north];
 const cutTop=trim(r,along,36,north);
 district.polygon([cutTop],soffit,floor-.101);
 const passage=trim(r,across,-gap,gap);
 b.floor(passage,soffit,CEILING,bore);
 const shell=halves.map(sign=>clip(r,p=>sign*across(p)-gap));
 for(const piece of shell){
   district.polygon([piece],bottom,low-.103);
   const back=clip(piece,p=>along(p)-35.824);
   if(back.length>=3)district.polygon([back],low-.138,soffit+.156);
 }
 district.terrain(r,plazaHeight,false,true);
 buildingPlot({x:-88.8,z:-113.81,heightMeters:14,rings:[r]});
 const previous=(floor-low)/bands.length;
 for(let j=0;j<boundaries.length-1;j++){
    const t=boundaries[j],end=boundaries[j+1],h=terraces((t+end)*.5);
    const part=trim(r,along,t,end);
    b.floor(part,h,STONE,park);
    const next=j===boundaries.length-2;
    for(let i=0;i<part.length;i++){
      const a=part[i],d=part[(i+1)%part.length];
      const al=along(a),bl=along(d);
      if(Math.abs(al-end)+Math.abs(bl-end)<1e-4)continue;
      if(Math.abs(al-t)+Math.abs(bl-t)<1e-4){
        b.wall(a,d,h-previous,h,STAIR);
        if(end-t>1)beam(point(a,h-.021),point(d,h-.021),.019,m.light);
        continue;
      }
      const middle=xy(a,d,.5),[u,v]=art.local(middle);
      const wall=theatreWall(a,d);
      // Portals are drawn down to their beam. Clip the lower facade
      // separately instead of stretching a strip across both lanes.
      const field=next?soffit:bottom;
      b.wall(a,d,field,h-.137,SKIRT);
      b.wall(a,d,h-.137,h,COVE);
      if(next){
         for(const sign of halves){
            let p=a,q=d;
            const x=sign*across(a)-gap,y=sign*across(d)-gap;
            if(x<0&&y<0)continue;
            if(x<0)p=xy(a,d,x/(x-y));
            if(y<0)q=xy(a,d,x/(x-y));
            b.wall(p,q,bottom,28.578,SKIRT);
            b.wall(p,q,28.578,31.283,WINDOW);
            b.wall(p,q,31.283,soffit,COVE);
            const L=Math.hypot(q[0]-p[0],q[1]-p[1]);
            for(let n=0;n<L;n+=1.633){
               const [xx,zz]=xy(p,q,n/L);
               box(.123,3.013,.123,m.ash,xx,29.922,zz);
            }
         }
      }
      if(wall||Math.max(al,bl)<4.82)continue;
      if(u< -19&&u> -34.53&&v>=13.486){
         const fire=art.local(a),at=art.xy(top,fire[1]+.367);
         rail(kit,m,a,at,h);
         const door=art.xy(last,13.947);rail(kit,m,door,d,h);
      }else rail(kit,m,a,d,h);
    }
 }
 for(const [i,a] of passage.entries()){
   const d=passage[(i+1)%passage.length];
   const [u,v]=bore.local(a),[t,w]=bore.local(d);
   if(Math.abs(w-v)<.001){
      b.wall(a,d,bottom,soffit,REVEAL);
      const off=Math.sign(w),span=(t-u);
      const p=(f,y,k)=>bore.point(u+span*f,w-off*k,y);
      for(const [h,t,mix] of [[29.569,.102,m.ash],[29.704,.026,m.light],[30.065,.165,m.red],[31.097,.057,m.gold]])
         beam(p(0,h,.012),p(1,h,.012),t,mix);
      for(let j=0;j<=8;j++){
        const s=j/8;
        beam(p(s,28.16,.014),p(s,soffit,.014),.146,m.ash);
        beam(p(s,31.321,.062),p(s,31.321,.291),.08,m.white);
      }
   }
 }
 // Parapet signs and strips follow the bearing of each splayed portal.
 const piers=passage.filter(q=>Math.abs(Math.abs(across(q))-gap)<.001);
 for(const dir of halves){
    const [a,b]=piers.filter(q=>dir*(bore.local(q)[0]-11)>0);
    const A=xy(a,b,.5),sign=Math.atan2(a[1]-b[1],b[0]-a[0]);
    const [x,z]=A;
    box(Math.hypot(a[0]-b[0],a[1]-b[1])+.469,.392,.264,m.black,x,31.938,z,sign);
    const k=dir*Math.sign(b[1]-a[1]);
    panel(dir<0?'五 四 路　→':'国 泰 广 场',x-k*.146*Math.sin(sign),31.944,z-k*.146*Math.cos(sign),2.372,.323,
       {...badge,angle:sign,subtitle:dir<0?'WUSI  ROAD':'GUOTAI  PLAZA'});
    for(const p of [a,b])beam(point(p,28.021),point(p,31.766),.179,m.gold);
 }
 for(let i=1;i<=9;i++){
    const u=i*2.323;
    box(.175,.097,gap*2,m.iron,...bore.point(u,0,soffit-.041),bore.yaw);
    for(const s of halves)box(.116,.03,.837,m.white,...bore.point(u,s*.867,soffit-.101),bore.yaw);
 }
}
function approach(kit,b,m,base){
 const {district,box,panel,beam}=kit;
 const {xy,point:p}=art;
 const side=(x,v)=>xy(x,v);
 const plan=[xy(first,14.019),xy(from,14.019),xy(from,inner),xy(last,inner),xy(last,outer),
             xy(from,outer),xy(from,16.643),xy(first,16.643)];
 district.terrain(plan,approachHeight,true);
 function course(a,end,h,v0=inner,v1=outer,front=false){
    const r=[xy(a,v0),xy(a,v1),xy(end,v1),xy(end,v0)];
    b.floor(r,h,STAIR,art);
    b.wall(r[0],r[1],front?h-rise:base,h,SKIRT);
    for(const i of [0,1]){
       const v=i?v1:v0;
       b.wall(xy(a,v),xy(end,v),base,h,SKIRT,a,end);
    }
 }
 course(first,from,foot,14.019,16.643);
 for(let i=0;i<flights;i++){
    const a=from+i*stride,h=foot+i*steps*rise,end=a+tread*steps,y=h+steps*rise;
    for(let k=0;k<steps;k++){
       const t=a+k*tread;
       course(t,t+tread,h+(k+1)*rise,inner,outer,true);
       district.treads.box(...p(t+tread/2,(inner+outer)/2,h+(k+1)*rise),tread,outer-inner,art.yaw);
       if(k===0||k===steps-1)beam(p(t,inner,h+(k+.7)*rise),p(t,outer,h+(k+.7)*rise),.018,m.light);
    }
    const next=i===flights-1?last:end+landing;
    for(const v of [14.138,outer]){
       rail(kit,m,side(a,v),side(end,v),h,y);
       if(v===outer||i<flights-1)rail(kit,m,side(end,v),side(next,v),y);
    }
    course(end,next,y);
    if(i===flights-1){
       b.wall(xy(last,inner),xy(last,outer),base,y,SKIRT);
       rail(kit,m,side(last,13.946),side(last,outer),y);
    }
 }
 // Solid backing under each flight keeps the camera out of the risers.
 for(let j=0;j<flights;j++){
    const u=from+j*stride;
    const r=art.rect(u+stride*.5,mid,stride,2.06);
    district.polygon([r],base,foot+j*steps*rise-.091);
 }
 district.polygon([art.rect((last+top)/2,mid,last-top,1.81)],base,floor-.098);
 const x=from-.517,v=14.216;
 box(.718,.881,.149,m.iron,...p(x,v,foot+.435),art.yaw);
 panel('重庆美术馆  →',...p(x,v+.088,foot+.622),.675,.296,{angle:art.yaw,...badge,subtitle:'CHONGQING  ART  MUSEUM'});
 box(.71,.026,.159,m.light,...p(x,v,foot+.873),art.yaw);
 district.polygon([art.rect(x,v,.704,.142)],foot-.024,foot+.89);
}
export function guotaiPlaza(kit,rings,bottom){
 const b=construction(kit.put),m=palette(kit.mat);
 building(kit,b,m,rings[0],bottom);
 approach(kit,b,m,bottom);
 garden(kit,b,m);
 b.finish();
}

function garden(kit,b,m){
 const {box,panel,district,beam}=kit,{point:p,rect,yaw:a}=park;
 for(const plot of gardens){
    const [u,v,L]=plot,s=Math.sign(u),y=terraces(v);
    const piece=(du,h,dv,w,t,l,c)=>box(w,t,l,c,...p(u-s*du,v+dv,y+h),a);
    piece(0,.107,0,1.405,.251,L,m.wall);
    piece(0,.237,0,1.297,.109,L-.119,m.ash);
    piece(0,.287,0,1.227,.05,L-.215,m.black);
    piece(.677,.057,0,.066,.033,L-.253,m.light);
    district.polygon([rect(u,v,1.412,L)],y-.023,y+.648);
    for(const dir of halves){
       const off=dir*(L*.5-.836),r=L<5?.79:1.034;
       piece(0,.887,off,.137,1.36,.143,m.wood);
       for(const k of halves)beam(p(u,v+off,y+.845),p(u+k*.291,v+off+k*.16,y+1.412),.071,m.wood);
       const [x,,z]=p(u,v+off,y);
       streetTrees.push({x,y:y+1.952,z,rx:r,ry:r*.963,rz:r});
       piece(.857,.081,dir*.629,.272,.163,.067,m.iron);
       piece(.757,.186,dir*.629,.04,.361,.064,m.iron);
    }
    for(let i=.403;i<L-.26;i+=.579){
       for(const h of halves){
          const [x,,z]=p(u+h*.297,v+i-L*.5,y);
          streetTrees.push({x,y:y+.423+.044*Math.sin(i*8+h),z,rx:.363,ry:.221,rz:.379});
       }
    }
    for(let k=0;k<6;k++)piece(.767+k*.041,.164,0,.036,.035,1.543,m.wood);
    for(let k=0;k<3;k++)piece(.756,.229+k*.058,0,.046,.046,1.541,m.wood);
    district.polygon([rect(u-s*.863,v,.279,1.537)],y-.017,y+.387);
    seats.push(plazaSeat(plot));
    // Downward-facing light on a stepped red post, echoing the theatre.
    const x=u-s*.492,z=v+L*.5-.24;
    box(.078,1.88,.133,m.iron,...p(x,z,y+1.168),a);
    box(.076,.271,.128,m.gold,...p(x,z,y+1.996),a);
    box(.596,.073,.124,m.red,...p(x-s*.197,z,y+2.129),a);
    box(.289,.04,.091,m.white,...p(x-s*.287,z,y+2.078),a);
 }
 // Glazed rooflights over the central mall, set on full concrete kerbs.
 for(const [u,v,l] of [[11.492,20.926,4.782],[11.492,28.96,6.31],[10.964,39.521,7.26],[11.894,52,10.67],[-15.31,59.427,3.34]]){
    const y=terraces(v),A=v-l/2,B=v+l/2;
    const h=y+.432,w=1.522;
    box(w*2,.423,l,m.ash,...p(u,v,y+.205),a);
    district.polygon([rect(u,v,2*w,l)],y-.011,y+1.137);
    for(const s of halves){
       const x=u+w*s;
       b.quad(p(x,A,h),p(u,A,h+.64),p(u,B,h+.64),p(x,B,h),WINDOW);
       b.quad(p(x,A,h),p(x,A,h-.033),p(x,B,h-.033),p(x,B,h),COVE);
       for(const z of [A,B])b.quad(p(x,z,h),p(u,z,h+.64),p(u,z,h-.04),p(x,z,h-.04),WINDOW);
       beam(p(x,A,h),p(x,B,h),.063,m.light);
       const n=Math.ceil(l/.65);
       for(let j=0;j<=n;j++){
         const z=A+l*j/n;
         beam(p(x,z,h),p(u,z,h+.64),.057,m.iron);
       }
    }
    beam(p(u,A,h+.64),p(u,B,h+.64),.078,m.gold);
 }
 for(const [u,v,text,sub] of [[-3.583,2.242,'国 泰 广 场','GUOTAI  PLAZA'],[3.519,36.571,'重庆美术馆　↑','CHONGQING  ART  MUSEUM']]){
    const y=terraces(v);
    box(1.116,.971,.166,m.iron,...p(u,v,y+.48),a);
    box(1.122,.093,.174,m.red,...p(u,v,y+.847),a);
    box(1.123,.044,.174,m.light,...p(u,v,y+.972),a);
    panel(text,...p(u,v-.091,y+.616),1.053,.341,{angle:a+Math.PI,...badge,subtitle:sub});
    district.polygon([rect(u,v,1.125,.176)],y-.03,y+1.003);
 }
}
