import {parts} from '../data/ifs.js';
import {streetTrees} from './plantings.js';
import {UNIT} from '../data/site-survey.js';

// Level 2 is a street. The original envelope contains the entire block,
// including the road, not the footprint of a single office tower.
export function financeSquare(parcel,fabric,{district,box,beam,mat,panel}){
 const deck=22.691,third=24.917,top=deck+.045;
 const chrome=mat('#95a7af',{metalness:.43}),dark=mat('#3c4650');
 const stone=mat('#b7aa93'),bronze=mat('#8a6f4d');
 const amber=mat('#ffda92',{emissive:'#ffbe67',emissiveIntensity:1.92});
 const frost=mat('#e7f5ff',{emissive:'#bee4ff',emissiveIntensity:1.33});
 const glass=mat('#313f48',{emissive:'#ffcea4',emissiveIntensity:.121});
 function edge(a,b){
    const [x,z]=a,dx=b[0]-x,dz=b[1]-z,len=Math.hypot(dx,dz);
    const angle=Math.atan2(-dz,dx);
    function pos(f,y,off=0){
       return [x+dx*f+dz/len*off,y,z+dz*f-dx/len*off];
    }
    const bar=(y,h,d,m,off=0,w=len,t=.5)=>box(w,h,d,m,...pos(t,y,off),angle);
    return {len,pos,bar,angle};
 }
 for(const [id,height,ring] of parts){
   const foundation=id===1278989725,tower=height>0,main=height===300;
   let x=0,z=0;for(const p of ring){x+=p[0]/ring.length;z+=p[1]/ring.length;}
   const base=tower?third:foundation?16.434:deck;
   const high=tower?deck+UNIT*height:foundation?deck:third;
   const bottom=foundation?12.644:base-.035;
   const levels=tower?height===300?59:height===150?30:20:foundation?3:1;
   const shape={...parcel,x,z,id,base,top:high,bottom,rings:[ring],name:tower?'国金中心':'庆云路',
      seed:id,kind:'commercial',style:4,detailed:true,floors:levels,heightMeters:(high-base)/UNIT};
   fabric.add(shape,true);
   // The promenade is above the solid lower mall. The original sloped
   // terrain outside the site remains independent of this walkable deck.
   district.polygon([ring],bottom,high);
   if(foundation){district.terrain(ring,top);continue;}
   for(let i=0;i<ring.length;i++){
     const a=ring[i],b=ring[(i+1)%ring.length],{len,pos,bar,angle}=edge(a,b);
     if(len<.083)continue;
     if(tower){
       // Satin corner mullions, mechanical floors, backlit cornice.
       const light=main?frost:amber;
       bar(high-.53,.974,.105,dark,.054);
       bar(high-.041,.082,.183,light,.108);
       bar(high-.97,.078,.201,light,.116);
       if(len<3.5)continue;
       const h=high-base;
       for(const t of [0,1]){
         beam(pos(t,base,.069),pos(t,high,.069),.155,chrome);
         if(main)beam(pos(t,base+.21,.151),pos(t,high,.151),.065,light);
       }
       for(let j=1;j<=(main?3:1);j++){
          const y=base+h*j/(main?4:2);
          bar(y,.542,.116,dark,.046);
          bar(y+.26,.045,.17,chrome,.087);
          bar(y-.202,.047,.135,frost,.089);
       }
       if(main&&len>12){
         for(let j=1;j<5;j++)bar(high-.98-.31*j,.076,.18,chrome,.086);
         const label=pos(.5,high-3.52,.284);
         bar(high-3.52,1.71,.258,dark,.092,4.017);
         panel('I F S',...label,3.98,1.706,{angle:angle+Math.PI,bg:'#243243',fg:'#fff9dc'});
       }
       continue;
     }
     bar(third-.13,.251,.14,stone,.08);
     bar(third-.272,.041,.166,amber,.114);
     bar(deck+.103,.18,.16,bronze,.073);
     if(len<2.127)continue;
     const bays=Math.max(1,Math.round(len/1.78));
     for(let j=0;j<bays;j++){
       const t=(j+.5)/bays;
       bar(deck+.953,1.611,.042,glass,.057,len/bays-.035,t);
       bar(deck+.983,1.756,.121,bronze,.102,.077,(j+.04)/bays);
       bar(deck+1.587,.073,.098,amber,.111,len/bays-.083,t);
     }
     bar(deck+1.819,.251,.491,dark,.241);
     if(len>7.64){
        const text=['山城里','江北书屋','庆云里','国金中心'][i%4];
        bar(deck+1.612,.489,.147,dark,.514,2.785);
        panel(text,...pos(.5,deck+1.612,.603),2.768,.469,{angle:angle+Math.PI,bg:'#29323b',fg:'#ffeecb'});
     }
   }
 }
 // A low colonnade and evergreens on the upper shopping street.
 for(const side of [-1,1]){
   for(let t=0;t<8;t++){
     const x=-167.47-t*5.69,z=564.2+side*2.16;
     if(t===0||t===1&&side<0||district.blocked(x,top+.344,z,.598))continue;
     box(1.58,.292,.682,stone,x,top+.118,z);
     box(1.434,.266,.54,dark,x,top+.174,z);
     beam([x,top+.255,z],[x,top+1.4,z],.125,bronze);
     streetTrees.push({x,y:top+1.418,z,rx:.827,ry:.774,rz:.797});
     for(const sign of [-1,1])box(.057,.312,.571,amber,x+sign*.581,top+.126,z);
   }
 }
 for(let i=0;i<7;i++){
   const z=532.3+3.6*i,x=-160.89+.21*Math.sin(i*.76);
   if(district.blocked(x,top+.29,z,.342))continue;
   box(.66,.075,2.3,bronze,x,top+.034,z);
   box(.51,.254,2.16,stone,x,top+.17,z);
   box(.47,.026,2.08,amber,x,top+.305,z);
   streetTrees.push({x,y:top+.718,z,rx:.47,ry:.632,rz:1.021});
 }
}
