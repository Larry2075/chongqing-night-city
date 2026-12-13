// Explanatory profiles for the optional north-up comparison. This is an
// offline data export. The comparison page itself never loads Three.js.
import {writeFile} from 'node:fs/promises';
import {geo,inside,terrainHeight} from '../src/geography.js';
import {EAST_SCALE,NORTH_SCALE,UNIT,WATER_DATUM} from '../data/site-survey.js';
import {square} from '../src/central-grade.js';
import {jiabinZ} from '../src/bank.js';
import {revision} from '../data/surface.js';

// Centre and two half-sides of a 4480 x 2980 m rectangle, transformed from
// EPSG:32648 into the local WGS84 survey coordinates at the water plane.
// E 650810–655290, N 3270480–3273460. Correct for grid convergence.
const cx=169.0332078244,cz=122.5993963006;
const ex=783.9471260298,ez=-10.7479434327,nx=7.1000731156,nz=521.4501804716;
const det=ex*nz-nx*ez;
function project(x,z){
  const u=(x-cx)*EAST_SCALE,v=(z-cz)*NORTH_SCALE;
  return [Math.round(2240*(1+(u*nz-v*nx)/det))/10,Math.round(1490*(1-(v*ex-u*ez)/det))/10];
}
function height(x,z){
  return inside(geo.lands.peninsula,x,z)?Math.max(0,terrainHeight(x,z))/UNIT+WATER_DATUM:WATER_DATUM;
}
function section(name,view,aim,description,nodes){
  const points=[],marks=[];
  let distance=0;
  for(let i=0;i<nodes.length;i++){
    const [x,z,label]=nodes[i];
    const [a,b]=nodes[Math.max(0,i-1)];
    const run=Math.hypot((x-a)*EAST_SCALE,(z-b)*NORTH_SCALE)/UNIT;
    const n=Math.max(1,Math.ceil(run/8));
    for(let j=i?1:0;j<=(i?n:0);j++){
      const xx=a+(x-a)*j/n,zz=b+(z-b)*j/n;
      points.push([Math.round(distance+run*j/n),Math.round(10*height(xx,zz))/10,...project(xx,zz)]);
    }
    distance+=run;
    if(label)marks.push([points.length-1,label]);
  }
  return {name,view,aim,description,points,marks};
}
const monument=[square.x,square.z,'解放碑'];
const profiles=[
  section('洪崖洞','stairs',2,'嘉滨路贴着江岸，沧白路在崖顶，两处路面相差约 40 米。从这里往西南走，坡面继续抬高。',[
    [0,78,'嘉陵江'],[0,jiabinZ(0),'嘉滨路'],[1.1,-20.2,'沧白路'],monument]),
  section('朝天门','basin',1,'从解放碑向东北看，山脊逐步降到朝天门。瓮城和滨江广场按公开的 196 米与 180 米两层建模。',[
    monument,[321,183,'瓮城层'],[308,203.6,'滨江层'],[347,260,'两江交汇']]),
  section('横穿半岛','relief',1,'剖面从嘉陵江切向长江，北面坡陡，南面逐级下到滨江路。线条展示地面起伏，不包含楼高和桥面。',[
    [0,70,'嘉陵江'],[135,-116,'半岛山脊'],[296,-339,'长江']])
];
const coast=Object.values(geo.lands).map(ring=>'M'+ring.map(p=>project(...p).join(',')).join('L')+'Z').join('');
const output=JSON.stringify({revision,coast,profiles});
await writeFile(new URL('../data/sections.js',import.meta.url),'// © OpenStreetMap contributors, Copernicus DEM. See THIRD_PARTY_NOTICES.md.\nexport const sections='+output+';\n');
for(const r of profiles)console.log(r.name,r.marks.map(([i,k])=>k+' '+r.points[i][1]).join(' / '));
