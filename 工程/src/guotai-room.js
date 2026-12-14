import {art,floor} from './guotai-plan.js';
import {aperture,rear,lowRoof} from './guotai-weave.js';
import {PANEL,LID,MARBLE,WINDOW} from './guotai-surfaces.js';

const {point:p,rect,xy,yaw:a}=art;
const signs=[-1,1],edge=5.517,back=-6.307,front=-16.051;
const plate={bg:'#291f1f',fg:'#fff0c9'};
export function gallery(kit,b,m,r){
 const {district,panel,box}=kit;
 const part=(u,h,v,w,t,d,c)=>box(w,t,d,c,...p(u,v,floor+h),a);
 const stop=(u,v,w,d,h=3.51)=>district.polygon([rect(u,v,w,d)],floor-.041,floor+h);
 const label=(text,u,h,v,w,t,caption)=>panel(text,...p(u,v,floor+h),w,t,
    {...plate,angle:a-Math.PI/2,subtitle:caption});
 // Join the two cadastral outlines exactly. A constant-X approximation
 // creates thin gaps and overlapping patches at opposite ends of the wall.
 const [x,z]=art.local(r[2]),[X,Z]=art.local(r[3]);
 const left=v=>x+(X-x)*(v-z)/(Z-z);
 const floorPlan=[xy(left(-aperture),-aperture),xy(rear,-aperture),xy(rear,aperture),xy(left(aperture),aperture)];
 b.floor(floorPlan,floor,MARBLE,art);
 district.terrain(floorPlan,floor,true);
 district.polygon([floorPlan],lowRoof-.063,lowRoof+2.11);
 const upper=lowRoof-.024;
 const liner=rect(-12.81,0,13.562,2*aperture);
 b.floor(liner,upper,LID,art);
 part(-12.428,3.536,0,13.881,.118,11.504,m.black);
 b.wall(xy(back,-edge),xy(back,edge),floor,upper,PANEL,-edge,edge);
 stop((back-5.952)/2,0,-5.952-back,2*edge);
 for(const s of signs){
    const z=edge*s;
    b.wall(xy(front,z),xy(back,z),floor,upper,PANEL,front,back);
    stop(-12.321,s*(edge+8.612)/2,12.341,8.612-edge);
    part(-11.241,.048,z-s*.019,10.053,.124,.052,m.shadow);
    part(-11.241,.086,z-s*.047,10.037,.013,.019,m.light);
    for(let i=0;i<5;i++){
       const x=-7.442-i*1.843;
       part(x,3.396,z-s*.613,.227,.161,.112,m.black);
       part(x,3.294,z-s*.613,.16,.055,.089,m.bright);
    }
    // Deep screens to either side of the open doors.
    const post=s*3.524,w=4.187;
    part(front,1.711,post,.31,3.491,w,m.red);stop(front,post,.411,w);
    b.wall(xy(front-.176,s*1.572),xy(front-.176,s*4.982),floor+.122,upper-.53,WINDOW);
    b.wall(xy(front+.166,s*1.571),xy(front+.166,s*4.973),floor+.154,upper-.512,PANEL);
    for(let j=0;j<9;j++){
       const v=s*(1.484+.411*j);
       part(front-.207,1.429,v,.176,2.897,.048,m.shadow);
       part(front-.296,1.429,v,.018,2.912,.018,m.copper);
    }
    for(const u of [-16.572,-18.207]){
       part(u,1.741,s*5.067,.333,3.539,.418,m.ember);
       part(u-.179,1.741,s*5.067,.063,3.54,.037,m.light);
       stop(u,s*5.067,.363,.461);
    }
    part(front-.517,.817,1.391*s,1.248,1.718,.104,m.copper);
    part(front-.529,.864,1.369*s,1.153,1.568,.117,m.red);
    part(front-1.017,.774,1.253*s,.044,.39,.12,m.bright);
    stop(front-.543,1.366*s,1.213,.156,1.726);
    part(-16.173,2.493,3.417*s,.401,.154,3.87,m.ember);
    part(-17.391,1.722,4.937*s,2.697,3.554,.325,m.red);
    stop(-17.391,4.939*s,2.704,.352);
    for(let j=0;j<9;j++)part(-17.469,.184+j*.348,4.774*s,2.457,.156,.062,m.ember);
 }
 part(back-.012,.046,0,.034,.105,2*edge,m.shadow);
 // Sign, bronze canopy and the soffit lights frame a real walk-through.
 part(front,2.592,0,.409,1.816,3.168,m.ember);
 part(front-.736,1.733,0,2.426,.185,5.424,m.shadow);
 part(front-1.939,1.72,0,.116,.198,5.469,m.copper);
 part(front-1.939,1.62,0,.053,.045,5.408,m.bright);
 part(front-.231,2.469,0,.158,1.206,5.326,m.shadow);
 label('重 庆 美 术 馆',front-.332,2.469,0,5.237,1.156,'CHONGQING    ART    MUSEUM');
 district.polygon([rect(front-.732,0,2.478,5.46)],floor+1.63,upper);
 for(let j=-4;j<=4;j++)part(front-.693,1.621,j*.602,1.137,.031,.042,m.bright);
 for(const s of signs)for(const v of [.988,3.317]){
    part(-11.032,3.417,s*v,9.434,.08,.11,m.shadow);
    part(-11.032,3.36,s*v,9.412,.052,.047,m.bright);
 }
 // The stepped red portals reach the plaza. Contact volumes cover the
 // lower timber ends too, leaving the route from the north stair open.
 for(const s of signs){
    for(let i=0;i<3;i++){
       const u=-18.399-i*.438;
       part(u,1.667+i*.141,s*(4.216+i*.513),.326,3.399+i*.282,.315,m.red);
       if(s>0)part(u,3.307+i*.282,0,.326,.332,8.739+i*1.044,m.red);
       if(s>0)part(u,3.152+i*.282,0,.217,.019,8.475+i*1.044,m.light);
       stop(u,s*(4.216+i*.513),.358,.333);
    }
 }
 stop(-19.903,-9.322,3.117,6.911);
 stop(-20.066,7.675,3.036,3.647);
 return {part,stop,label};
}
