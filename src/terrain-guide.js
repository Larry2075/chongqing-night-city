import {sections} from '../data/sections.js';

const el=id=>document.getElementById(id);
const split=el('split'),probe=el('probe'),focus=el('focus'),satellite=el('satellite');
const pressed=(button,yes)=>button.setAttribute('aria-pressed',String(yes));
let profile,stopButtons=[];
const visits={
  '嘉滨路':['river','洪崖洞山脚'],'沧白路':['upper','沧白路入口'],'解放碑':['jiefang','解放碑'],
  '瓮城层':['plazaUpper','朝天门广场'],'滨江层':['quay','滨江层'],'两江交汇':['basin','两江交汇'],
  '嘉陵江':['bridge','千厮门大桥'],'半岛山脊':['relief','半岛上空'],'长江':['eastHill','南岸']
};
el('coast').setAttribute('d',sections.coast);
el('shore').onclick=()=>{
  const show=el('shore').getAttribute('aria-pressed')!=='true';
  el('coast').style.display=show?'':'none';
  pressed(el('shore'),show);
};
function compare(){
  const v=split.valueAsNumber;
  el('compare').style.setProperty('--split',v+'%');
  document.querySelector('.tag.left').style.opacity=v<23?'0':'1';
  document.querySelector('.tag.right').style.opacity=v>77?'0':'1';
  el('pinname').classList.toggle('after',parseFloat(el('pinname').style.left)>v);
  split.setAttribute('aria-valuetext','卫星影像 '+v+'%，模型 '+(100-v)+'%');
}
split.oninput=compare;
compare();
const summer=satellite.getAttribute('src');
function date(winter){
  pressed(el('summer'),!winter);pressed(el('winter'),winter);
  satellite.src=winter?'./data/s2-20261128-5eb3fab5.webp':summer;
  el('source').textContent='Sentinel-2 · 2026.'+(winter?'11.28':'07.21');
}
el('summer').onclick=()=>date(false);el('winter').onclick=()=>date(true);
const project=([m,h])=>[m/profile.points.at(-1)[0]*312,106-(h-170)*.96];
function position(dot,x,y){
  dot.setAttribute('cx',x);dot.setAttribute('cy',y);
}
function sample(i){
  const row=profile.points[i],[d,h,x,y]=row,[u,v]=project(row);
  el('height').textContent=Math.round(h);
  el('distance').textContent=d.toLocaleString('zh-CN');
  el('cursor').setAttribute('d','M'+u+' 1V114');
  position(el('here'),u,v);position(focus,x,y);
  const name=profile.marks.find(([k])=>k===i)?.[1],pin=el('pinname');
  pin.style.left=x/4.48+'%';pin.style.top=y/2.98+'%';
  pin.textContent=name||Math.round(h)+' 米';
  pin.classList.toggle('after',x/4.48>split.valueAsNumber);
  const [key,label]=visits[name]||[profile.view,profile.name];
  el('visit').href='./index.html?explore=1&light=dusk&place='+key;
  el('cta').textContent='去'+label+'漫游';
  probe.value=d;
  probe.setAttribute('aria-valuetext','沿线 '+d+' 米，模型高程约 '+Math.round(h)+' 米');
  stopButtons.forEach((b,j)=>pressed(b,i===profile.marks[j][0]));
}
probe.oninput=()=>{
  const d=probe.valueAsNumber,p=profile.points;
  let i=p.findIndex(row=>row[0]>=d);
  if(i>0&&d-p[i-1][0]<p[i][0]-d)i--;
  sample(i);
};
probe.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();
  const i=profile.points.findIndex(row=>row[0]===probe.valueAsNumber);
  const dir=e.key==='ArrowLeft'||e.key==='ArrowDown'?-1:1;
  sample(Math.max(0,Math.min(profile.points.length-1,i+dir)));
};
function button(label,action){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=action;
  return b;
}
function path(points){return 'M'+points.map(pair=>pair.map(n=>n.toFixed(2)).join(',')).join('L');}
function select(j){
  profile=sections.profiles[j];
  const {points,description,marks,aim}=profile;
  for(const [i,b] of Array.from(el('tabs').children).entries())pressed(b,i===j);
  const d=path(points.map(project));
  el('line').setAttribute('d',d);
  el('land').setAttribute('d',d+'V118H0Z');
  el('cut').setAttribute('d',path(points.map(row=>row.slice(2))));
  probe.max=points.at(-1)[0];
  el('explain').textContent=description;
  el('dots').replaceChildren(...marks.map(([i])=>{
    const dot=document.createElementNS('http://www.w3.org/2000/svg','circle');
    position(dot,...project(points[i]));dot.setAttribute('r',2.65);return dot;
  }));
  stopButtons=marks.map(([i,name])=>button(name,()=>sample(i)));
  el('stops').replaceChildren(...stopButtons);sample(marks[aim][0]);
}
sections.profiles.forEach(({name},i)=>el('tabs').append(button(name,()=>select(i))));
select(0);
