import {packedNormals} from './surface-normals.js';
import {gridPosition} from './grid-position.js';
import {sunlight} from './sun.js';
import {glazing} from './glazing.js';
import * as THREE from 'three';
import {crystal} from './crystal.js';
import {at,angle} from './crystal-plan.js';
import {towers,corners,yaw,towerCorner,buildBearings,diameter,bearingHeight} from './raffles-plan.js';
import {levels} from '../data/site-survey.js';

// A storey and its bays stay in building coordinates. Reflected ribbons
// follow the camera while partitions, ceiling lights and mullions stay put.
function curtainWall(){
  return new THREE.ShaderMaterial({
    side:THREE.DoubleSide,
    uniforms:{...sunlight},vertexShader:`
      varying vec2 grid;
      varying vec3 sight;
      varying vec3 face;
      varying float height;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        grid=uv*.125;
        sight=cameraPosition-p.xyz;
        height=p.y-${levels.rafflesPodium};
        face=normal;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      ${glazing}
      varying vec2 grid;
      varying vec3 sight;
      varying vec3 face;
      varying float height;
      float rand(vec2 k){
        vec3 p=fract(k.xyx*vec3(.1031,.1030,.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float trim(float x,float w,float aa){
        return clamp((min(x+aa,w)-max(x-aa,-w))/max(.0001,aa*2.),.0,1.);
      }
      void main(){
        vec3 view=normalize(sight),n=normalize(face);
        vec3 ray=reflect(-view,n);
        vec2 cell=floor(grid),f=fract(grid),aa=max(vec2(.0001),.5*fwidth(grid));
        float near=1.-smoothstep(.18,.72,max(aa.x,aa.y));
        float suite=rand(vec2(floor(cell.x*.333),cell.y));
        float pane=rand(cell+13.4);
        float floorLit=rand(vec2(cell.y,66.6));
        float den=.19+.18*floorLit;
        float lit=step(1.-den,suite)*step(.12,pane);
        float mezzanine=step(14.9,mod(cell.y,16.))*step(3.,height);
        float lobby=1.-smoothstep(2.43,2.51,height);
        float crown=smoothstep(1.,37.,height);
        float flute=step(.99,mod(cell.x,2.));
        float facing=abs(dot(view,n));
        float fres=pow(1.-clamp(facing,0.,1.),3.);
        float stripe=rand(vec2(cell.x,.53));
        float x=dot(ray.xz,vec2(.79,.58));
        float innerX=dot(vec2(n.z,-n.x),view.xz)/max(.25,facing);
        float mullion=max(trim(f.x-.031,.027,aa.x),trim(f.x-.964,.018,aa.x));
        float glint=trim(f.x-.032,.009,aa.x);
        vec3 bent=normalize(n+vec3(n.z,0.,-n.x)*((flute-.5)*.038+(.5-f.x)*.014)*near);
        float reflected=rand(vec2(floor(49.*x),12.9));
        float rim=smoothstep(.81,.98,reflected)*smoothstep(-.64,-.28,ray.y)*(1.-smoothstep(-.12,.36,ray.y));
        vec3 sky=mix(vec3(.009,.025,.049),vec3(.033,.087,.125),.5+.47*ray.y);
        sky*=.49+.34*stripe+.22*sin(19.*x)+.71*fres;
        sky+=rim*mix(vec3(.14,.056,.014),vec3(.018,.094,.18),stripe);
        float roomX=f.x-.22*innerX;
        float divider=smoothstep(.39,.52,abs(roomX-.5));
        float blind=smoothstep(.2+pane*.58,.26+pane*.58,f.y)*step(.66,pane);
        float desk=(1.-smoothstep(.21,.30,f.y))*step(.22,roomX);
        vec3 lamp=mix(vec3(1.,.56,.21),vec3(.49,.82,1.),step(.56,floorLit));
        float intensity=.54+.31*f.y-.27*desk-.32*divider-.57*blind;
        intensity+=.78*trim(f.y-.75,.044,aa.y);
        lamp*=lit*(.23+.84*pane)*mix(.65,intensity,near);
        lamp=mix(lamp,vec3(.69,.65,.53)*den*.39,1.-near);
        vec3 c=sky+lamp*(1.-.55*fres);
        float pilaster=trim(f.x-.50,.015,aa.x);
        float horizontal=trim(f.y-.466,.36,aa.y);
        float paneX=trim(f.x-.50,.461,aa.x);
        c=mix(sky*.63,c,mix(.68,paneX*horizontal,near)*(1.-pilaster*.91*near));
        c+=vec3(.048,.081,.125)*trim(f.x-.05,.017,aa.x)*near;
        c+=vec3(.021,.037,.066)*trim(f.y-.912,.031,aa.y);
        float vent=trim(fract(grid.y*5.)-.5,.13,aa.y*5.);
        c=mix(c,sky*.41+vec3(.028,.062,.089)*vent,mezzanine*.91);
        c+=vec3(.035,.088,.146)*mezzanine*trim(f.y-.31,.074,aa.y);
        if(day>.5){
          vec3 reflected=glazing(view,bent,74.1,pane,.13+.75*crown,max(aa.x,aa.y)*2.)*vec3(.522,.849,.944);
          // Bronze blinds and translucent spandrels behind cool, folded panes.
          float interior=step(.4,pane)*near*(1.-fres)*(.14+.11*divider);
          reflected*=1.-interior;
          reflected+=lamp*interior*.107;
          reflected+=vec3(.012,.029,.039)+blind*.063*near;
          reflected*=.86+.21*stripe;
          float full=mix(.776,paneX*horizontal,near)*(1.-.72*pilaster*near);
          c=mix(vec3(.143,.201,.232),reflected,full);
          c+=vec3(.31,.39,.42)*trim(f.x-.04,.022,aa.x)*near;
          c*=1.-.39*mezzanine;
        }
        vec3 fillet=day>.5?vec3(.38,.47,.53):vec3(.052,.091,.121);
        c*=1.-.174*near*trim(f.x-.112,.059,aa.x)*clamp(abs(innerX),.2,1.);
        c=mix(c,fillet*(.74+.22*flute),mullion*near);
        c+=fillet*1.28*near*glint;
        // The two-storey entrance has a continuous sill, soffit louvres,
        // a reflected porch and warm pin lights behind the lower glass.
        if(lobby>.0){
          float slot=trim(fract(height*9.)-.5,.26,aa.y*12.);
          float top=smoothstep(1.96,2.02,height);
          float strip=1.-smoothstep(.017,.032,abs(height-1.947));
          float sill=1.-smoothstep(.123,.141,height);
          float high=1.-smoothstep(.021,.049,abs(height-1.129));
          float led=trim(fract(roomX*.62)-.5,.05,aa.x)*smoothstep(.9,1.42,height);
          vec3 lobbyGlass=mix(sky,vec3(.045,.096,.128),day)+c*.51;
          lobbyGlass+=vec3(1.,.645,.297)*(.022+led*.38)*near*(1.-fres);
          lobbyGlass=mix(lobbyGlass,fillet,min(.9,(mullion+.36*high)*near));
          lobbyGlass=mix(lobbyGlass,fillet*(.38+.36*slot),max(sill,top));
          c=mix(c,lobbyGlass+strip*vec3(1.,.682,.331)*.83*near,lobby*near);
        }
        gl_FragColor=vec4(max(c,vec3(.001)),1.);
      }`
  });
}

// The eight towers share one indexed wall. Quantisation preserves every
// horizontal storey and every facet, including the camber at the corners.
function skin(put,material,points,uv,indices){
  const g=new THREE.BufferGeometry();
  const {center,scale}=gridPosition(g,points,464);
  g.setAttribute('uv',new THREE.Uint16BufferAttribute(uv,2));g.setIndex(indices);
  packedNormals(g);
  const face=put(new THREE.Mesh(g,material),...center);
  face.scale.setScalar(scale);face.userData.noMerge=true;
}

export function buildRaffles(kit){
  const {mat,box,put,beam,district}=kit;
  const glass=curtainWall(),points=[],uv=[],indices=[];
  const alloy=mat('#8795a4',{metalness:.64,roughness:.3,emissive:'#49647e',emissiveIntensity:.28});
  const ivory=mat('#f8f1df',{emissive:'#ffe1ae',emissiveIntensity:1.28});
  const blue=mat('#8dbdda',{emissive:'#85bed9',emissiveIntensity:.78});
  const roof=mat('#283344',{metalness:.33,roughness:.33});
  const beacon=mat('#cd4a37',{emissive:'#ff3723',emissiveIntensity:1.9});
  const base=levels.rafflesPodium,c=Math.cos(yaw),s=Math.sin(yaw);
  const fascia=mat('#525f6a',{metalness:.541}),brass=mat('#be9156',{metalness:.65});
  const dark=mat('#1b2c34'),door=mat('#305665',{emissive:'#376173',emissiveIntensity:.176});
  const lamp=mat('#ffe3b1',{emissive:'#ffc371',emissiveIntensity:1.14});
  function foyer(id,x,z,w,d){
    // Keep each canopy on the garden side. Door axes stop at the closed
    // lobby wall, leaving the main stair, planting beds and lift walkable.
    const turns=[1,0,2,2,0,-1,-1,1][id],rot=yaw+turns*Math.PI/2;
    const r=Math.sin(rot),q=Math.cos(rot),offset=id===5?-3.634:0;
    const front=(turns%2?w:d)/2;
    const p=(u,y,v)=>[x+(offset+u)*q+(front+v)*r,base+y,z-(offset+u)*r+(front+v)*q];
    const bar=(u,y,v,W,H,D,m)=>box(W,H,D,m,...p(u,y,v),rot);
    const col=(u,z,w,d,h)=>{
      const ring=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{
        const [a,,b]=p(u+i*w/2,0,z+j*d/2);return [a,b];
      });
      district.polygon([ring],base-.04,base+h);
    };
    bar(0,.72,.044,4.841,1.46,.194,dark);
    bar(0,1.466,.682,5.584,.138,1.688,fascia);
    bar(0,1.557,.661,5.615,.064,1.742,alloy);
    bar(0,1.382,1.411,5.501,.039,.108,lamp);
    bar(0,.007,.724,4.961,.013,1.418,fascia);
    bar(0,.012,1.403,4.814,.01,.026,brass);
    col(0,.072,4.831,.174,1.49);
    for(let j=-6;j<=6;j++)bar(.421*j,1.377,.69,.251,.045,1.348,j%4===0?brass:dark);
    for(const k of [-1,1]){
      bar(2.46*k,.718,1.235,.133,1.435,.133,brass);
      bar(2.46*k,.157,1.235,.224,.315,.236,fascia);
      bar(2.46*k,1.314,1.235,.231,.128,.24,alloy);
      bar(2.46*k,.873,1.307,.061,.713,.022,lamp);
      col(2.46*k,1.235,.194,.198,1.44);
      for(let j=0;j<4;j++){
        const u=k*(.297+.588*j);
        bar(u,.622,.147,.546,1.122,.032,door);
        bar(u,.593,.165,.534,.073,.022,alloy);
        bar(u,.108,.171,.557,.102,.03,brass);
        bar(.588*j*k,.624,.177,.038,1.179,.042,j===1?brass:fascia);
      }
      bar(k*.103,.573,.211,.033,.376,.053,brass);
      bar(k*2.299,.656,.181,.049,1.142,.046,lamp);
      bar(k*1.653,1.238,.17,1.254,.046,.059,brass);
    }
    const sign=['西区','西区','中庭','中庭','东区','东区','江景','江景'][id];
    kit.panel(sign+'大堂',...p(0,1.224,.228),1.937,.313,
      {angle:rot,bg:'#152c35',fg:'#ffe1ac',subtitle:'LOBBY   /   0'+(id+1)});
  }
  // Small chamfers catch the highlights independently of the broad glass faces.
  towers.forEach(([x,z,h,w,d],id)=>{
    const point=(i,t,edge=0)=>towerCorner(towers[id],i,t,edge);
    const floors=Math.round(h/1.32),segments=8;
    for(let k=0;k<8;k++){
      const u=(id*89+k*23)*8,du=(k%2?2:Math.round((k%4?d:w)*1.14))*8;
      for(let i=0;i<=segments;i++){
        const a=i/segments,b=(i+1)/segments;
        const idx=points.length/3,v=id*128+floors*i;
        points.push(...point(k,a),...point(k+1,a));uv.push(u,v,u+du,v);
        if(i===segments)break;
        indices.push(idx,idx+2,idx+3,idx,idx+3,idx+1);
        beam(point(k,a,.065),point(k,b,.065),k%2?.105:.16,k%2?blue:ivory);
        if(!(k%2)){
          for(let j=1;j<5;j++){
            const fin=t=>point(k,t,.08).map((p,m)=>THREE.MathUtils.lerp(p,point(k+1,t,.08)[m],j/5));
            beam(fin(a),fin(b),.086,alloy);
          }
        }
      }
      for(const t of [.25,.5,.75,.981,1])beam(point(k,t,.08),point(k+1,t,.08),t===1?.22:.11,t===1?ivory:t===.981?blue:alloy);
      if(k%2 && (id===0||id>4))box(.22,.23,.22,beacon,...point(k,1,.02));
    }
    const top=base+h;
    // Close the entire eight-sided ring instead of two overlapping strips.
    // Keep the bearing pads and bridge envelope clear on the middle four.
    const closed=corners.map((_,k)=>{const [a,,b]=point(k,1);return [a,b];});
    kit.solid(closed,top-.11,.108,roof,alloy);
    const dock=id>=1&&id<=4;
    const roofAt=(u,y,v,W,H,D,m)=>box(W,H,D,m,x+1.9+c*u+s*v,top+y,z+3.1-s*u+c*v,yaw);
    const crown=(v,W,D,H,n)=>{
      roofAt(0,H*.5-.018,v,W,H,D,roof);
      for(let j=0;j<=n;j++)roofAt(0,H*j/n,v,W+.117,.056,D+.118,j===n?alloy:fascia);
      for(const d of [-1,1]){
         for(const u of [-.46,0,.46])roofAt(W*u,H*.5,v+d*D*.51,.068,H,.098,alloy);
         roofAt(W*.5*d,H*.5,v,.109,H,.089,alloy);
      }
      roofAt(0,H+.068,v,W*.947,.127,D*.93,alloy);
      const bays=Math.floor(W/1.795);
      for(let j=0;j<bays;j++){
         const x=((j+.5)/bays-.5)*W*.896;
         roofAt(x,H+.149,v,1.234,.07,D*.71,roof);
         for(let k=-2;k<=2;k++)roofAt(x,H+.211,v+k*.134*D,1.252,.071,.19,fascia);
      }
    };
    if(dock){
      crown(5.84,w*.541,2.58,.67,4);
      if(id===1||id===4)crown(-6.638,w*.46,1.25,.51,3);

    }else{
      crown(.13,w*.569,d*.528,1.024,6);
      for(const k of [-1,1]){
        roofAt(0,.109,k*d*.335,w*.577,.222,.569,fascia);
        roofAt(0,.242,k*d*.335,w*.589,.059,.586,alloy);
        const u=k*w*.238;
        roofAt(u,2.04,.422,.053,1.811,.053,alloy);
        roofAt(u,2.942,.422,.127,.109,.116,beacon);
      }
    }
    foyer(id,x,z,w,d);
    // Lean and taper are significant at bridge height. At the upper
    // entries a footprint extruded from the ground would close the last
    // two metres of each passage before the player reaches the door.
    const layers=id>5?8:1;
    for(let k=0;k<layers;k++){
      const ring=corners.map((_,i)=>{
        const [x,,z]=point(i,k?(k+.5)/layers:0);return [x,z];
      });
      district.polygon([ring],base+h*k/layers,base+h*(k+1)/layers);
    }
  });

  skin(put,glass,points,uv,indices);
  crystal(kit);
  const frame=mat('#c9ac89',{emissive:'#ffc57a',emissiveIntensity:.521,metalness:.49,roughness:.28});
  // Bearing seats meet both the supporting roof and the lower girder.
  // A 6/7/7/6 arrangement represents the 26 circular bearings here.
  const bearing=new THREE.CylinderGeometry(diameter*.5,diameter*.5,bearingHeight,16);
  buildBearings({
    plate:(_,w,h,d,m,u,y,v)=>box(w,h,d,m,...at(u,y,v),angle),
    seat:(_,u,y,v)=>put(new THREE.Mesh(bearing,roof),...at(u,y,v))
  },{alloy,roof,frame});
}
