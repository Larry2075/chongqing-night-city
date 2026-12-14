import * as T from 'three';
import {front,rear,lowWater as h,landings,section} from './nanbin-bank.js';
import {streetTrees} from './plantings.js';
import {routes} from './scenic-roads.js';
import {stairRun,rest,stairDepth} from './trails.js';
import {day} from './sun.js';

// A continuous apron, two stone faces and a coping. Tile joints, flood
// marks and warm wall grazers share the same station coordinate as the
// handrails. The fragment shader adds no textures or extra render passes.
export function embankment(){
  return new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{day},vertexShader:`
    attribute vec3 band;
    varying vec3 st,world;
    void main(){
      world=position;st=band;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,fragmentShader:`
    varying vec3 st,world;
    uniform float day;
    float hash(vec2 p){
      vec3 a=fract(p.xyx*vec3(.1361,.1031,.1733));a+=dot(a,a.zxy+19.19);
      return fract(a.z*(a.x+a.y));
    }
    float noise(vec2 p){
      vec2 i=floor(p),a=fract(p);a=a*a*(3.-2.*a);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),a.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),a.x),a.y);
    }
    void main(){
      float u=st.x,v=st.y,x=st.z;
      float height=world.y-${h};
      bool flatTop=x<.5;
      vec2 t=vec2(u,v)*(flatTop?vec2(3.65,5.6):vec2(1.68,3.95));
      t.x+=mod(floor(t.y),2.)*.5;
      vec2 f=abs(fract(t)-.5),aa=clamp(fwidth(t),.008,.09);
      vec2 edge=smoothstep(.47-aa,.482+aa,f);
      float k=.69+.32*hash(floor(t))+.15*noise(t*.44);
      float far=smoothstep(.15,1.17,length(fwidth(t)));
      k*=1.-.45*(1.-far)*max(edge.x,edge.y);
      float grain=hash(floor(vec2(u,v)*64.));
      k+=.32*(grain-.5)*(1.-far);
      float d=abs(mod(u,7.2)-3.6);
      float wet=1.-smoothstep(.1,1.95,world.y+.28*noise(t*.73));
      float lamp,glint=0.;
      vec3 c;
      if(flatTop){
        bool north=x<-.5;
        float r=north?(-x-1.-abs(v)):min(v-${front},${rear}-v);
        float gutter=1.-smoothstep(.024,.033,abs(r-.182));
        float lip=smoothstep(.111,.128,r);
        c=mix(vec3(.161,.124,.086),vec3(.234,.229,.201),lip)*k;
        c*=.49+.51*smoothstep(.001,.51,r);
        c*=1.-gutter*.79;
        float band=abs(fract(u*7.)-.5);
        c+=.064*step(.277,band)*gutter;
        // The upper planting bed extends beyond the lamps' baseline.
        // Use distance on both sides to keep the falloff bounded.
        lamp=exp(-d*d*1.1-abs(north?r:(${rear}-v))*1.21);
        glint=.74*exp(-abs(d-1.2)*17.-max(.0,abs(north?r-.092:v-.84)-.05)*64.);
        if(north&&r<.135)c=mix(c,vec3(.154,.088,.044)*k,.69);
      }else{
        float upper=smoothstep(1.5,1.9,x);
        float tint=.43*noise(vec2(u*.48,v*.14))+.33*grain+.28*hash(floor(t));
        c=mix(vec3(.092,.094,.089),vec3(.329,.274,.191),tint)*k;
        float y=height-.32;
        float cut=smoothstep(.23,.281,abs(d-1.19));
        float ends=1.-smoothstep(2.66,2.92,d);
        float vine=noise(vec2(u*1.54,v*.14))+.26*noise(vec2(u*4.,v*1.83))+.12*(height-2.);
        vec3 leaf=mix(vec3(.014,.06,.023),vec3(.097,.178,.047),grain);
        c=mix(c,leaf,smoothstep(.59,.68,vine)*upper*smoothstep(.37,1.71,height));
        c*=.47+.53*smoothstep(-.1,.78,height);
        c*=1.-wet*.54;
        lamp=upper*exp(-max(.0,y)*.88)*exp(-d*d*4.29/(.22+2.43*max(.0,y)));
        lamp+=.23*upper*exp(-abs(height-.18)*45.)*ends;
        glint=(1.-upper)*exp(-abs(height+.217)*24.)*ends;
        glint+=upper*exp(-abs(y)*31.-max(.0,d-.166)*29.);
        glint+=(1.-cut)*upper*exp(-abs(height-1.62)*87.)*.091;
      }
      c*=mix(vec3(.123,.155,.213),vec3(1.),day);
      c+=(1.-day)*vec3(1.,.467,.143)*(lamp*.28+glint*1.6);
      gl_FragColor=vec4(c,1.);
    }`
  });
}
const point=p=>[p.x,p.y,p.z];
const loc=(s,d,h)=>point(section(s,d,h));
export const seats=[];
export function riverPark({mat,box,beam,put,district,panel}){
  const iron=mat('#405157'),wrought=mat('#695447'),sand=mat('#afa898'),side=mat('#726556');
  const light=mat('#fff6d2',{emissive:'#ffbb6a',emissiveIntensity:1.42});
  const A=7,B=343,step=1.2;
  const p=[],st=[],idx=[],path=[];
  let seed=14029;
  const rnd=()=>((seed=seed*48271%2147483647)/2147483647);
  function faces(s,w,y1,v,y2,a,b,t,prev){
     const j=p.length/3;
     p.push(...loc(s,w,y1),...loc(s,v,y2));
     st.push(s,a,t,s,b,t);
     if(prev)idx.push(j-8,j-7,j,j,j-7,j+1);
  }
  for(let i=0;i<=280;i++){
    const s=A+step*i,q=section(s),cap=Math.min(7.61,5.46+.32*(q.l-5.2));
    faces(s,front,h,rear,h,front,rear,0,i);
    faces(s,front,-.29,front,h,-.29,h,1,i);
    faces(s,rear,h-.09,rear,cap,h-.09,cap,2,i);
    faces(s,rear,cap,q.l+.05,cap,rear,q.l+.05,0,i);
    path.push(loc(s,(rear+front)*.5,h));
    if(i){
      const t=s-step;
      const between=(d,y,w,m)=>beam(loc(t,d,y),loc(s,d,y),w,m);
      if(Math.abs(s-156.4)>.72){
        between(front+.048,h+.36,.044,wrought);
        between(front+.048,h+.153,.023,iron);
        between(front+.048,h+.249,.017,iron);
      }
      between(front+.027,h+.008,.105,sand);
      between(rear-.027,h+.052,.115,side);
      if(i%2===0)between(front+.011,h-.19,.032,light);
      beam(loc(t,rear,Math.min(7.61,5.46+.32*(section(t).l-5.2))),loc(s,rear,cap),.129,sand);
      if(i%6===3){
        const [x,y,z]=loc(s,rear-.053,h+.318);
        box(.11,.056,.358,light,x,y,z,q.yaw);
        beam(loc(s,front+.06,.12),loc(s,front+.06,h-.04),.207,side);
      }
      if(!landings.some(a=>Math.abs(a-s)<2.16)){
        const r=.497+Math.pow(rnd(),2)*1.236;
        if(rnd()>.15){
          const g=section(s,rear+.41+r*.26);
          streetTrees.push({x:g.x,y:cap+r*.34,z:g.z,rx:r*1.071,ry:r*.819,rz:r*1.27});
        }
        if(q.l>6.035&&rnd()>.4){
          const g=section(s,Math.min(q.l-1.73,rear+1.71+rnd()*3.2));
          streetTrees.push({x:g.x,y:cap+.842,z:g.z,rx:1.789,ry:1.534,rz:1.917});
        }
      }
    }
    if(Math.abs(s-155.8)>.19)beam(loc(s,front+.048,h),loc(s,front+.048,h+.356),.046,iron);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('band',new T.Float32BufferAttribute(st,3));g.setIndex(idx);
  const strip=put(new T.Mesh(g,embankment()),0,0,0);
  strip.userData.noMerge=true;
  district.path(path,rear-front-.23,true);
  for(const s of [A,B]){
    beam(loc(s,front,h+.36),loc(s,rear,h+.36),.046,iron);
    beam(loc(s,front,h+.165),loc(s,rear,h+.165),.023,iron);
  }
  // A wall stops the player walking through the splash barrier. Keep the
  // two stair landings above it on independent collision planes.
  const rim=(o1,o2,base,top,lo=0,hi=280)=>{
    const shape=[];
    for(let i=lo;i<hi;i+=2)shape.push(loc(A+step*i,o1,h));
    shape.push(loc(A+step*hi,o1,h),loc(A+step*hi,o2,h));
    for(let i=lo+2*Math.floor((hi-lo-1)/2);i>=lo;i-=2)shape.push(loc(A+step*i,o2,h));
    district.polygon([shape.map(([x,,z])=>[x,z])],base,top);
  };
  rim(front-.075,front+.048,h-.33,h+.51,0,123);
  rim(front-.075,front+.048,h-.33,h+.51,125);
  rim(rear+.027,rear+.248,h-.2,h+2.76);
  for(const s of landings)stairs(s,s>312?-1:1);
  // A stone footing anchors each pair of hardwood seats clear of the
  // riverside through lane. The walkable approach is on the water side.
  const timber=mat('#8e5838'),endgrain=mat('#6a4031');
  for(const station of [19,71,102,138,187,223,251,302]){
    const yaw=section(station).yaw;
    for(const s of [station-.536,station+.536]){
      const item=(d,y,w,t,len,m,tilt=0)=>{
        const q=section(s,d);
        const block=box(w,t,len,m,q.x,h+y,q.z,yaw);
        if(tilt)block.rotateZ(tilt);
      };
      for(const offset of [-.319,.319]){
        const leg=(d,y)=>loc(s+offset,d,h+y);
        beam(leg(2.706,.026),leg(2.929,.027),.044,iron);
        beam(leg(2.719,.018),leg(2.738,.166),.033,iron);
        beam(leg(2.892,.016),leg(2.942,.361),.029,iron);
        beam(leg(2.714,.141),leg(2.932,.143),.029,iron);
      }
      for(let i=0;i<5;i++)item(2.719+i*.042,.166,.037,.025,.841,i%3===1?endgrain:timber);
      for(let i=0;i<3;i++)item(2.885+i*.011,.235+i*.056,.025,.049,.841,i===1?endgrain:timber,-.186);
      const q=section(s,2.823,h);
      seats.push({...q,yaw:yaw-Math.PI*.5});
      const corners=[[.435,2.689],[.435,2.961],[-.435,2.961],[-.435,2.689]];
      district.polygon([corners.map(([u,d])=>{
        const a=section(s+u,d);
        return [a.x,a.z];
      })],h-.01,h+.449);
    }
  }

  function stairs(s,dir){
    const q=section(s),top=routes.south.sample(s).y+.077;
    const centre=stairDepth,left=centre-.474,right=centre+.474;
    const reach=q.l-centre+.328,mid=section(s,centre+reach*.5-.206);
    box(reach+.81,.226,1.34,sand,mid.x,top-.113,mid.z,mid.yaw);
    district.path([loc(s,q.l+.64,top),loc(s,centre,top)],1.08,true);
    const at=(e,d,y)=>loc(s+dir*e,d,y);
    const hand=(a,b,c,d,y,z)=>{
      const x=at(a,c,y),w=at(b,d,z);
      for(const t of [.209,.371])beam([x[0],y+t,x[2]],[w[0],z+t,w[2]],t>.25?.035:.023,wrought);
      beam([x[0],y-.039,x[2]],[x[0],y+.378,x[2]],.046,iron);
    };
    // Carry the upper approach back to the retaining wall, with piers
    // under the intermediate landings. Walls below never block the tread.
    const column=(u,d,base,up,depth)=>{
      if(up<base+.16)return;
      const [x,,z]=at(u,d,0);
      const yaw=section(s+dir*u,d).yaw;
      box(.164,up-base,.199,side,x,(up+base)*.5,z,yaw);
      box(.222,.182,.235,sand,x,base+.082,z,yaw);
      box(.298,.138,depth,side,x,up-.058,z,yaw);
      district.block(x,z,.18,.18,base-.1,up-.133);
    };
    for(const e of [-.473,.473]){
      beam(at(e,left-.062,top-.235),at(e,q.l,top-.235),.162,side);
      column(e,rear-.18,h,top-.218,.232);
      for(let i=rear+2.58;i<q.l-1.63;i+=2.93)column(e,i,h,top-.222,.247);
      for(let d=left+.45;d<q.l;d+=1.122){
        const a=e<0?-.65:.65;
        beam(at(a,d,top-.047),at(a,d,top+.369),.034,iron);
      }
    }
    hand(-.65,-.65,left,q.l,top,top);
    hand(-.65,.65,left,left,top,top);
    hand(.65,.65,q.l,right,top,top);
    const start=at(-.647,q.l-.464,top);
    box(.046,.898,.046,iron,start[0],top+.384,start[2],q.yaw);
    box(.041,.022,.872,iron,start[0],top+.818,start[2],q.yaw);
    panel('亲水步道',start[0],top+.934,start[2],.864,.228,{bg:'#245059',fg:'#f0ebcd',angle:q.yaw+Math.PI*.5});
    const lower=[at(.59,centre,top)];
    let u=.62,v=top;
    function flight(length,count,drop){
      const ds=length/count,dh=drop/count;
      for(let j=0;j<count;j++){
        const w=section(s+(u+(j+.5)*ds)*dir,centre);
        const y=v-dh*(j+.89);
        box(.977,.239,ds+.032,j%2?side:sand,w.x,y-.12,w.z,w.yaw);
        district.treads.box(w.x,y-.0005,w.z,.977,ds+.032,w.yaw);
      }
      const end=u+length;
      const bottom=at(u,centre,v),tip=at(end,centre,v-drop);
      const gx=(tip[0]-bottom[0])*dir,gz=(tip[2]-bottom[2])*dir;
      box(.961,.113,Math.hypot(gx,gz,drop)+.068,side,
        (tip[0]+bottom[0])*.5,v-drop*.5-.252,(tip[2]+bottom[2])*.5,Math.atan2(gx,gz))
        .rotateX(Math.atan2(drop*dir,Math.hypot(gx,gz)));
      if(!drop){
        for(const offset of [left+.109,right-.121])column(u+length*.5,offset,h,v-.286,.396);
        beam(at(u+length*.5,left,v-.313),at(u+length*.5,right,v-.313),.138,side);
      }
      for(const t of [left,right]){
        for(let j=0;j<(count>2?2:1);j++){
          const f=j*.5,g=count>2?f+.5:1;
          hand(u+length*f,u+length*g,t,t,v-drop*f,v-drop*g);
        }
        if(count>2)for(const f of [.25,.75])
          beam(at(u+length*f,t,v-drop*f-.049),at(u+length*f,t,v-drop*f+.362),.031,iron);
        beam(at(u,t,v-.137),at(end,t,v-drop-.137),.172,side);
      }
      beam(at(u,left-.036,v-.193),at(end,left-.036,v-drop-.193),.036,light);
      u=end;v-=drop;
      lower.push(at(u,centre,v));
    }
    for(let i=0;i<4;i++){
      flight(stairRun,21,(top-h)*.25);
      if(i<3)flight(rest,1,0);
    }
    district.path(lower,.88,true);
    for(const t of [left,right])beam(at(u,t,h),at(u,t,h+.384),.047,iron);
    const button=at(u+.84,rear-.062,h+.845);
    panel('南滨路',...button,.945,.281,{bg:'#235554',angle:section(s+dir*u).yaw-Math.PI*.5});
  }
}
