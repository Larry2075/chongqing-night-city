import {packedNormals} from './surface-normals.js';
import {tiledSurface} from './grid-position.js';
import * as THREE from 'three';

// The floating galleries share the original collision volumes and elevation
// datum. Only their visible timberwork steps in and out of the cliff face.
export function buildHongya({scene,mat,tex,district,rnd}) {
  const group=new THREE.Group();
  group.name='洪崖洞 · 戴家巷';
  group.position.y=2.28;
  group.userData.noMerge=true;
  const batches=new Map();
  const cube=new THREE.BoxGeometry(), plane=new THREE.PlaneGeometry();
  const post=new THREE.CylinderGeometry(.5,.5,1,10);
  const transform=new THREE.Object3D(), up=new THREE.Vector3(0,1,0);
  function instance(geometry,material,w,h,d,x,y,z,rotation=0,tint=1){
    let materials=batches.get(geometry);
    if(!materials)batches.set(geometry,materials=new Map());
    let batch=materials.get(material);
    if(!batch)materials.set(material,batch={data:new Float32Array(17*16),count:0});
    if(batch.count*17===batch.data.length){
      const next=new Float32Array(batch.data.length*2);
      next.set(batch.data);batch.data=next;
    }
    transform.position.set(x,y-2.28,z);
    transform.scale.set(w,h,d);
    if(typeof rotation==='number')transform.rotation.set(0,rotation,0);
    else transform.quaternion.copy(rotation);
    transform.updateMatrix();
    transform.matrix.toArray(batch.data,batch.count*17);
    batch.data[batch.count++*17+16]=tint;
  }
  const block=(w,h,d,m,...args)=>instance(cube,m,w,h,d,...args);
  function beam(a,b,size,m,depth=size,tint=1) {
    const delta=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    block(size,delta.length()+size*.18,depth,m,
      (a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,
      new THREE.Quaternion().setFromUnitVectors(up,delta.normalize()),tint);
  }
  function noise(n) {
    const s=Math.sin(31.74*n+3.787)*41724.684;
    return s-Math.floor(s);
  }
  function texture(w,h,paint){
    const map=tex(w,h,paint);
    map.anisotropy=4;
    return map;
  }
  const basic=(map,k=1,options={})=>new THREE.MeshBasicMaterial({
    map,color:new THREE.Color(k,k,k),...options
  });
  function gradient(c,x,y,ex,ey,stops) {
    const g=c.createLinearGradient(x,y,ex,ey);
    stops.forEach(([offset,color])=>g.addColorStop(offset,color));
    return g;
  }
  // Bake the room behind each sash, the light trace along the oiled
  // muntins and the reflection on the outside pane into compact swatches.
  function sash(style) {
    const night=style===0,shop=style>=4;
    return basic(texture(256,256,(c,w,h)=>{
      const colors=[
        ['#263544','#11161c','#19161e'],['#bd6832','#743820','#342126'],
        ['#ffda8a','#d57c33','#693624'],['#ffb355','#9a4522','#361c1a'],
        ['#fff3ce','#b3582a','#3e2724'],['#ffc079','#873724','#261c1f']
      ][style];
      c.fillStyle=gradient(c,0,0,13,h,[[0,'#1c1414'],[.18,colors[0]],[.55,colors[1]],[1,colors[2]]]);
      c.fillRect(0,0,w,h);
      if(!night){
        for(const x of [43,180]){
          const g=c.createRadialGradient(x,67,1,x,72,84);
          g.addColorStop(0,'#fff6c5ee');g.addColorStop(1,'#ff873300');
          c.fillStyle=g;c.fillRect(0,0,w,h);
          if(shop){
            c.fillStyle='#351810';c.fillRect(x,0,2,63);
            c.fillStyle='#ffec95';c.fillRect(x-10,60,22,9);
          }
        }
      }
      for(let i=0;i<22;i++){
        const x=noise(i+style*57)*w,y=shop?111+42*(i%3):149+noise(i)*95;
        c.fillStyle=i%3?'#261315b5':'#58251590';
        c.fillRect(x,y-34*noise(i+4),7+noise(i+9)*23,42);
      }
      if(shop){
        for(const y of [115,161,205]){
          c.fillStyle='#2a110dc5';c.fillRect(0,y,w,9);
          c.fillStyle='#ffc67598';c.fillRect(0,y-2,w,2);
        }
      } else if(style===3){
        c.fillStyle='#2a100e5e';
        for(let i=0;i<103;i+=7)c.fillRect(0,i,w,4);
      }
      c.fillStyle='#13141968';
      c.fillRect(style%2?0:173,0,80,h);
      c.fillStyle=gradient(c,0,0,w,h,[[0,'#acd2ff00'],[.45,'#bedcff1f'],[.46,'#7ba4c900'],[1,'#10122044']]);
      c.fillRect(0,0,w,h);
      const wood=(x,y,a,b)=>{
        c.fillStyle='#231714';c.fillRect(x,y,a,b);
        c.fillStyle=night?'#604e47':'#a45b31';
        c.fillRect(x,y,a,1);c.fillRect(x,y,1,b);
      };
      for(let i=0;i<=4;i++){
        const x=i*64;
        wood(x-4,0,8,h);
        if(i===4)continue;
        if(!shop)for(const a of [21,43])wood(x+a,56,3,143);
        for(const y of [12,202]){
          wood(x+12,y,40,3);wood(x+12,y+24,40,3);
          for(const a of [12,49])wood(x+a,y,3,25);
          wood(x+30,y-10,3,11);wood(x+30,y+24,3,18);
        }
      }
      for(const y of [0,47,194,240,250])wood(0,y,256,8);
    }),[.68,.54,1.08,.78,1.03,.82][style]);
  }
  const windows=Array.from({length:6},(_,i)=>sash(i));
  const fluorescent=mat('#bededc',{emissive:'#b7eeff',emissiveIntensity:1.17});
  const storefrontGlass=basic(texture(256,256,(c,w,h)=>{
    c.fillStyle=gradient(c,0,0,0,h,[[0,'#142128'],[.17,'#a6c8c4'],[.28,'#5b817f'],[.53,'#476476'],[1,'#241d1c']]);
    c.fillRect(0,0,w,h);
    // Interior shelves appear behind the reflections of the waterfront.
    for(let i=0;i<36;i++){
      const x=noise(i*1.17)*w,y=112+36*(i%3),height=9+27*noise(i*2.23);
      c.fillStyle=['#3b2826','#692b1b','#8d6748','#231c1c','#bb8252'][i%5];
      c.fillRect(x,y-height,6+noise(i)*8,height);
    }
    for(const y of [112,148,184]){
      c.fillStyle='#172321';c.fillRect(0,y,w,7);
      c.fillStyle='#bdcee7';c.fillRect(0,y,w,1);
    }
    c.fillStyle='#cceeff';c.fillRect(14,38,99,6);c.fillRect(138,38,99,6);
    c.fillStyle='#13223179';c.fillRect(0,0,71,h);c.fillRect(163,0,57,h);
    c.fillStyle=gradient(c,0,0,w,73,[[0,'#c6faff00'],[.43,'#c6faff45'],[.44,'#c6faff00'],[.81,'#d6faff00'],[.82,'#d6faff31'],[1,'#d6faff00']]);
    c.fillRect(0,0,w,h);
    for(let i=0;i<19;i++){
      const x=noise(8.32*i)*w;
      c.fillStyle=i%4?'#ffa658a3':'#abdaff9e';
      c.fillRect(x,169-x*.11,2+noise(i)*3,2+noise(i)*5);
    }
    c.fillStyle='#2d2321';c.fillRect(0,208,w,48);
    for(const x of [0,127,251]){
      c.fillStyle='#191a21';c.fillRect(x,0,5,h);
      c.fillStyle='#b5c3c6';c.fillRect(x,0,1,h);
    }
  }));
  const grain=texture(96,128,(c,w,h)=>{
    c.fillStyle='#cba989';c.fillRect(0,0,w,h);
    for(let i=0;i<190;i++){
      c.fillStyle=i%4?'#381a1521':'#ffe1a323';
      c.fillRect(noise(i)*w,noise(i+11)*h,1+noise(i+7),noise(i+4)*115);
    }
  });
  const oak=mat('#8e5141',{map:grain,emissive:'#732d16',emissiveIntensity:.23,roughness:.45});
  const dark=mat('#402925',{emissive:'#431d16',emissiveIntensity:.23,roughness:.34});
  const lacquer=mat('#aa4629',{map:grain,emissive:'#983516',emissiveIntensity:.30,roughness:.26});
  const stucco=texture(256,128,(c,w,h)=>{
    c.fillStyle=gradient(c,0,0,0,h,[[0,'#241513'],[.21,'#665445'],[.56,'#ebe0cd'],[.75,'#bea18a'],[1,'#47352e']]);
    c.fillRect(0,0,w,h);
    for(let i=0;i<510;i++){
      c.fillStyle=i%3?'#150d0b0d':'#f5d29112';
      c.fillRect(noise(i)*w,noise(i*1.75)*h,1+noise(i*4)*4,1+noise(i*2.7)*40);
    }
  });
  const plaster=mat('#d7bda1',{map:stucco,emissive:'#b07c41',emissiveMap:stucco,emissiveIntensity:.14});
  const stone=mat('#92867c',{map:grain,roughness:.79,emissive:'#68544b',emissiveIntensity:.24});
  const brass=mat('#cc8645',{metalness:.48,roughness:.3,emissive:'#ff8b32',emissiveIntensity:.34});
  const light=mat('#f0a44d',{emissive:'#ffaf43',emissiveIntensity:2.12});
  const dim=mat('#bd7738',{emissive:'#ff9e36',emissiveIntensity:.91});
  // Only the faded shop lights need individual colours. Keep them
  // separate so shared eave brackets need no per-instance RGB buffer.
  const faded=dim.clone();
  const slate=mat('#403e41',{roughness:.32,emissive:'#38383f',emissiveIntensity:.30});
  // Fine fluting and offset glazed tile joints, repeated in the slope UVs.
  const tileMap=texture(128,128,(c,w,h)=>{
    for(let i=0;i<8;i++){
      const x=i*16;
      c.fillStyle=gradient(c,x,0,x+16,0,[[0,'#1a171c'],[.14,'#726764'],[.26,'#b4b6b8'],[.46,'#404151'],[.55,'#1f2329'],[1,'#554e48']]);
      c.fillRect(x,0,16,h);
      for(let j=0;j<5;j++){
        c.fillStyle='#211718a5';c.fillRect(x,j*32,16,3);
        c.fillStyle='#f8b47477';c.fillRect(x,j*32+3,16,1);
      }
    }
  });
  const tile=mat('#aaa4a1',{map:tileMap,emissive:'#848899',emissiveMap:tileMap,emissiveIntensity:.23,
    side:THREE.DoubleSide,roughness:.32});
  const silk=basic(texture(128,128,(c,w,h)=>{
    c.fillStyle=gradient(c,0,0,0,h,[[0,'#501010'],[.14,'#9c090a'],[.35,'#f40f0c'],[.54,'#ff4413'],[.82,'#b6090d'],[1,'#410913']]);
    c.fillRect(0,0,w,h);
    c.fillStyle='#540b115c';
    for(let x=0;x<w;x+=8)c.fillRect(x,0,1,w);
    for(let y=0;y<h;y+=6)c.fillRect(0,y,w,1);
    c.fillStyle='#ffa433';for(const y of [10,14,111,116])c.fillRect(0,y,w,2);
  }),1.44);
  silk.name='silk';
  silk.userData.noReflection=dark.userData.noReflection=true;
  const tassel=mat('#bf3016',{emissive:'#ff4719',emissiveIntensity:.35});
  const shade=new THREE.LatheGeometry([[-1,.38],[-.89,.68],[-.58,.9],[0,1],[.58,.9],[.89,.68],[1,.38]]
    .map(([y,r])=>new THREE.Vector2(r,y)),16);
  function lantern(x,top,z,s=1,drop=.21) {
    const y=top-drop-.29*s;
    block(.021,drop+.06,.021,dark,x,top-drop/2,z);
    instance(shade,silk,.215*s,.285*s,.215*s,x,y,z,0,.73+noise(x+y)*.45);
    for(const side of [-1,1]){
      instance(post,brass,.228*s,.055*s,.228*s,x,y+side*.295*s,z);
      instance(post,dark,.162*s,.039*s,.162*s,x,y+side*.338*s,z);
    }
    instance(post,dim,.058*s,.094*s,.058*s,x,y-.398*s,z);
    block(.038*s,.182*s,.038*s,tassel,x,y-.522*s,z);
    block(.013*s,.139*s,.012*s,brass,x-.030*s,y-.507*s,z);
  }
  const surface={positions:[],uv:[],indices:[]},eaves=[];
  // A swept hip roof: the pitch steepens near the ridge; the last few
  // courses lift sharply at the corners. The fascia follows the same curve.
  function pitchedRoof(x,y,z,w,d,main=false){
    const rise=Math.min(d*.24,main?3.1:1.86);
    const half=w/2,ridge=half-Math.min(d*.26,w*.235);
    const eave=main?.87:.57;
    const sideCurve=u=>Math.pow(Math.abs(u),Math.max(3,w*.56));
    const point=(u,t,s)=>{
      const corner=sideCurve(u);
      return [x+u*(half+(ridge-half)*t),
        y-.26+rise*(t*.42+.58*t*t)+corner*(eave*(1-t)**2+.22*t*t),
        z+s*(d*.5+corner*.24)*(1-t)];
    };
    function patch(sample,n,m,across,down){
      const start=surface.positions.length/3;
      for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
        const u=i/n,v=j/m,p=sample(u,v);
        surface.positions.push(p[0],p[1]-2.28,p[2]);surface.uv.push(u*across,v*down);
        if(i&&j){
          const a=start+j*(n+1)+i;
          surface.indices.push(a-n-2,a-n-1,a,a-n-2,a,a-1);
        }
      }
    }
    const fascia=(a,b,bright=true)=>{
      const below=([x,y,z],offset)=>[x,y-offset,z];
      beam(a,b,.155,slate,.145);
      beam(below(a,.16),below(b,.16),.15,oak,.125);
      beam(below(a,.085),below(b,.085),bright?.112:.083,bright?light:dim,.18);
      if(bright)eaves.push(a[0],a[1]-2.365,a[2]+.101,b[0],b[1]-2.365,b[2]+.101);
    };
    const n=2*Math.ceil(Math.min(22,w*.82));
    for(const side of [-1,1]){
      patch((u,t)=>point((2*u-1)*side,t,side),n,6,w*.89,d*.4);
      patch((u,t)=>{
        const p=point(side,t,1);
        p[1]-=eave*(1-t)**2*(1-Math.abs(2*u-1)**5);
        p[2]=z+(p[2]-z)*(2*u-1)*side;
        return p;
      },10,6,d*.8,(half-ridge)*.75);
      for(let i=0;i<n;i++){
        const u=i*2/n-1;
        if(side===1&&i%2===0){
          const a=point(u,0,side);
          block(.112,.145,.40,oak,a[0],a[1]-.223,a[2]-.107);
          block(.088,.083,.043,brass,a[0],a[1]-.223,a[2]+.105);
        }
        fascia(point(u,0,side),point(u+2/n,0,side),side===1||z<-25);
      }
      for(let i=0;i<10;i++){
        const edge=u=>[x+side*half,y-.26+eave*Math.abs(u)**5,z+(d*.5+.24)*u];
        fascia(edge(i/5-1),edge((i+1)/5-1),main);
      }
      for(const s of [-1,1]){
        for(let i=0;i<6;i++){
          const a=point(s,i/6,side),b=point(s,(i+1)/6,side);
          beam(a,b,.16,slate);
          a[1]+=.093;b[1]+=.093;
          beam(a,b,.056,main?light:dim);
        }
        const a=point(s,0,side),b=[a[0]+s*.24,a[1]+.31,a[2]+side*.17];
        beam(a,b,.116,slate);beam(b,[b[0]+s*.08,b[1]+.25,b[2]+side*.07],.07,brass);
      }
      const a=point(side,1,1),b=[a[0]+side*.45,a[1]+.12,z],c=[b[0]+side*.25,b[1]+.54,z];
      beam([x,y+rise-.19,z],a,.24,slate);beam(a,b,.22,slate);beam(b,c,.15,brass);
      beam([x,y+rise-.045,z],[a[0],a[1]+.13,z],.064,main?light:dim);
    }
  }
  function rail(x,base,z,width,lit=true){
    const n=Math.ceil(width/1.8),bay=width/n;
    block(width,.096,.1,dark,x,base+.92,z);
    block(width,.074,.075,oak,x,base+.22,z);
    block(width,.027,.041,lit?brass:oak,x,base+.76,z+.038);
    block(width,.027,.034,lit?dim:brass,x,base+.95,z+.049);
    for(let i=0;i<=n;i++){
      const px=x-width/2+i*bay;
      block(.079,1.02,.086,oak,px,base+.51,z);
      block(.112,.046,.112,brass,px,base+1.04,z);
      if(i===n)continue;
      const mid=px+bay*.5;
      block(.085,.085,.072,brass,mid,base+.57,z+.018);
      for(const s of [-1,1])beam([mid,base+.57,z],[mid+s*.173,base+.74,z],.028,oak);
      for(const s of [-1,1]){
        block(.045,.64,.044,oak,mid+s*bay*.33,base+.55,z);
        beam([mid,base+.26,z],[mid+s*bay*.31,base+.86,z],.044,oak);
      }
    }
  }
  function gallery(x,base,front,width,depth,height,hasRoof=true,main=false){
    const z=front-depth/2,top=base+height;
    const bays=Math.max(2,Math.round(width/2.2)),bay=width/bays;
    const street=x===-2&&base<10;
    const deck=front+(main?.82:.63);
    district.block(x,z-.16,width-.32,depth-.45,base+.29,top);
    block(width,.33,depth+deck-front,oak,x,base+.18,z+(deck-front)*.5);
    block(width-.32,height-.36,depth-.45,plaster,x,base+height/2+.17,z-.16);
    block(width+.2,.22,.4,dark,x,top-.17,deck-.2);
    block(width+.1,.14,.15,oak,x,base+.21,deck);
    block(width,.064,.063,main?light:dim,x,base+.28,deck+.075);
    if(!street)rail(x,base+.33,deck,width,main||base>20);
    for(let i=0;i<=bays;i++){
      const px=x-width/2+i*bay,mid=px+bay*.5;
      const overhang=deck-.17;
      instance(post,i%3?oak:lacquer,.19,height,.19,px,base+height*.5,overhang);
      block(.26,.33,.26,dark,px,base+.44,overhang);
      block(.24,.078,.24,brass,px,base+.63,overhang);
      if(!street)beam([px,base-.79,front-.33],[px,base+.13,deck],.123,dark);
      if(i%3===0||hasRoof){
        for(let k=0;k<3;k++){
          block(.33+k*.24,.113,.33+k*.167,k===1?lacquer:oak,px,top-.58+k*.14,overhang+.032*k);
        }
        for(const side of [-1,1])beam([px,top-.92,overhang],[px+side*.51,top-.32,overhang],.09,oak);
      }
      if(i===bays)continue;
      // Keep the city-wide seed sequence independent from the detail pass.
      const r=rnd(),n=noise(i+base*3.97+x),recess=front-.366+n*.22;
      const style=r<.34?0:r<.62?1:r<.83?3:2;
      const w=bay*(n<.16?.64:.85),h=height*(n<.4?.51:.62),cy=base+height*.51;
      block(w+.11,h+.19,recess-front+.47,dark,mid,cy,(front-.47+recess)/2);
      instance(plane,windows[style],w,h,1,mid,cy,recess+.02,0,.57+n*.74);
      block(w+.24,.13,.31,oak,mid,cy-h/2-.056,recess+.048);
      block(w+.13,.097,.19,oak,mid,cy+h/2+.04,recess+.055);
      block(.048,h,.078,dark,mid,cy,recess+.044);
      if(!street && (i%3===0||hasRoof&&n>.70)){
        lantern(mid,top-.23,deck+.028,.84+.31*n,.15+.17*n);
      }
      if(style&&n>.31)block(bay*.78,.031,.044,faded,mid,top-.286,deck-.15,0,.48+n*.44);
    }
    for(const s of [-1,1]) {
      const px=x+s*(width/2-.076);
      for(let p=1;p<depth-.9;p+=1.6){
        const n=rnd();
        instance(plane,windows[n<.44?0:n<.65?1:3],1.28,height*.58,1,px,base+height*.56,front-p,s*Math.PI/2);
        block(.2,height,.15,oak,px,base+height*.5,front-p+.79);
      }
      for(const h of [.46,height-.46])block(.23,.13,depth,dark,px,base+h,z);
    }
    if(hasRoof){
      const count=Math.max(1,Math.ceil(width/18)),span=width/count;
      for(let i=0;i<count;i++){
        const offset=i%2?.19:0;
        // The arched entrance has its own canopy in front of this bay.
        const setback=street&&i===count-1?.39:0;
        pitchedRoof(x-width/2+span*(i+.5),top+offset,z+offset-setback,
          span+(count===1?1.45:.89),depth+2.21+offset*1.6-2*setback,main);
      }
    }else block(width+.46,.27,depth+1.09,dark,x,top,z+.17);
  }

  function lettering(text,x,y,z,width,height,vertical=false,hero=false){
    const n=Array.from(text).length;
    const map=texture(vertical?160:hero?768:512,vertical?512:256,(c,w,h)=>{
      c.translate(w,0);c.scale(-1,1);
      c.font='900 '+(vertical?122:hero?217:160)+'px "STKaiti","Kaiti SC","KaiTi","Songti SC",serif';
      c.textAlign='center';c.textBaseline='middle';
      [...text].forEach((glyph,i)=>{
        const px=vertical?w/2:w*(i+.5)/n,py=vertical?h*(i+.5)/n:h*.54;
        c.lineWidth=9;c.strokeStyle='#531208';c.strokeText(glyph,px,py);
        c.fillStyle=hero?'#ff3616':'#ff7126';c.fillText(glyph,px,py);
      });
    });
    instance(plane,basic(map,hero?2.03:1.48,{alphaTest:.35}),width,height,1,x,y,z);
  }
  function marquee(){
    // A timber sign bay with exposed braces under the main projecting deck.
    const x=-3,y=17.39,z=3.65;
    for(const s of [-1,1]){
      const px=x+s*4.2;
      instance(post,lacquer,.33,5.08,.33,px,y-.85,z-.26);
      block(.49,.25,.51,brass,px,y-2.78,z-.26);
      block(.84,.19,.65,oak,px,y+1.16,z-.25);
      beam([px,y+.46,z-.23],[px+s*.94,y+1.35,z-.23],.16,oak);
      lantern(px+s*.75,y+1.25,z+.13,1.43,.34);
      lantern(px+s*.75,y-.15,z+.13,1.43,.21);
    }
    block(8.3,2.67,.34,dark,x,y,z-.19);
    for(let i=-18;i<=18;i++)block(.076,2.52,.13,oak,x+i*.217,y,z+.012);
    for(const s of [-1,1]){
      block(8.62,.157,.31,lacquer,x,y+s*1.32,z+.059);
      block(8.47,.04,.052,brass,x,y+s*1.23,z+.183);
      block(.084,2.75,.22,brass,x+s*3.99,y,z+.083);
    }
    lettering('洪崖洞',x,y,z+.229,6.76,2.68,false,true);
  }
  function storefront(x,width,upper,level=7.57,depth=4.67){
    // Calibrated street surface lies below the datum break; the lower doors
    // extend to it, while their lintels follow the upper slope.
    const y=upper?level:1.49,z=upper?depth:4.22;
    const count=Math.max(2,Math.round(width/1.56)),bay=width/count;
    block(width,2.57,.28,dark,x,y+1.29,z-.16);
    block(width+.15,.14,.46,stone,x,y+.06,z-.02);
    for(let i=0;i<count;i++){
      const px=x-width/2+bay*(i+.5);
      const n=noise(x*3.5+i),cold=upper?n<.17:n<.71;
      instance(plane,cold?storefrontGlass:windows[n<.82?5:4],bay-.06,1.89,1,px,y+1.044,z+.012,0,.7+.59*n);
      block(.085,2.04,.16,oak,px-bay/2,y+1,z+.012);
      if(cold)block(bay*.77,.047,.052,fluorescent,px,y+1.887,z+.057,0,.48+.65*n);
      if(i===1)for(const side of [-1,1])block(.023,.33,.041,brass,px+side*.055,y+1.08,z+.056);
    }
    block(.12,2.08,.16,oak,x+width/2,y+1,z+.016);
    block(width+.19,.127,.63,oak,x,y+2.596,z+.204);
    block(width+.23,.064,.73,slate,x,y+2.68,z+.23);
    block(width*.9,.029,.043,upper?dim:fluorescent,x,y+2.52,z+.445);
    if(upper)for(const s of [-1,1])lantern(x+s*(width/2-.09),y+2.52,z+.411,.75,.15);
  }
  function shop(){
    const y=7.57,z=4.85;
    block(8.3,3.22,.44,dark,13.52,y+1.62,z-.24);
    for(const [i,x] of [11.25,13.48,15.05,16.62].entries()){
      const w=i===0?2.29:1.52;
      instance(plane,windows[i%2?4:5],w,2.32,1,x,y+1.19,z+.012);
      for(const s of [-1,1])block(.092,2.33,.171,oak,x+s*w*.5,y+1.17,z+.061);
      block(w,.12,.26,stone,x,y+.062,z+.1);
      block(.061,2.23,.1,oak,x,y+1.16,z+.07);
      if(i)block(.062,.21,.05,brass,x+.086,y+1.17,z+.112);
    }
    const fan=new THREE.CircleGeometry(1,18,0,Math.PI);
    instance(fan,windows[1],1.26,1,1,11.25,y+1.93,z+.06);
    for(let i=1;i<8;i++){
      const a=i*Math.PI/8;
      beam([11.25,y+1.93,z+.128],[11.25+1.24*Math.cos(a),y+1.93+Math.sin(a),z+.128],.056,dark);
    }
    block(2.43,.115,.13,oak,11.25,y+1.93,z+.135);
    for(const px of [9.9,12.6]){
      for(let i=0;i<6;i++)block(.41,.299,.44,stone,px,y+.164+i*.31,z+.12,0,.71+.29*noise(px+i));
      block(.58,.169,.52,stone,px,y+1.85,z+.12);
    }
    for(let i=0;i<17;i++){
      const a=(i+.5)*Math.PI/17;
      block(.428,.225,.44,stone,11.25+Math.cos(a)*1.35,y+1.93+Math.sin(a)*1.067,z+.12,
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),a),.71+.36*noise(i*7.35));
    }
    block(4.94,.84,.60,dark,15.12,y+2.42,z+.34);
    for(const s of [-1,1])block(4.94,.042,.067,brass,15.12,y+2.42+s*.39,z+.653);
    lettering('徐鼎盛',15.12,y+2.40,z+.659,2.18,1.08);
    block(.68,2.43,.27,lacquer,9.42,y+1.68,z+.43);
    lettering('徐鼎盛',9.42,y+1.68,z+.575,.72,2.27,true);
    block(8.97,.225,.97,oak,13.35,y+3.25,z+.14);
    block(9.11,.118,.82,slate,13.35,y+3.4,z+.31);
    block(9.01,.046,.059,light,13.35,y+3.32,z+.672);
    for(const [i,px] of [9.03,9.92,12.49,13.17,16.91,17.62].entries())
      lantern(px,y+3.19,z+.621,i%2?.82:.98,.09+.16*noise(px));
  }
  function upperGate(){
    for(const [i,x] of [-10.7,-9,-7.3].entries()){
      instance(plane,windows[i===1?4:3],1.57,2.13,1,x,28.67,-17.912,Math.PI);
      for(const side of [-1,1]){
        block(.112,2.66,.19,oak,x+side*.826,28.84,-17.96);
        block(.043,.35,.067,brass,x+side*.078,28.63,-17.99);
      }
      block(1.58,.103,.21,oak,x,29.75,-18.01);
    }
    for(const x of [-10.94,-7.06]){
      instance(post,lacquer,.235,3.47,.235,x,29.28,-19.06);
      instance(post,stone,.37,.43,.37,x,26.35,-19.06);
      block(.42,.135,.41,brass,x,29.88,-19.06);
      lantern(x,30.99,-19.73,1.1,.12);
    }
    block(4.4,.07,.28,brass,-9,29.96,-19.57);
  }
  function finish(){
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(surface.positions,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(surface.uv,2));
    geometry.setIndex(surface.indices);
    packedNormals(geometry);
    const roof=tiledSurface(new THREE.Mesh(geometry,tile),1024);
    roof.castShadow=roof.receiveShadow=true;
    group.add(roof);
    const trim=new THREE.BufferGeometry();
    trim.setAttribute('position',new THREE.Float32BufferAttribute(eaves,3));
    group.add(new THREE.LineSegments(trim,new THREE.LineBasicMaterial({color:new THREE.Color(1.53,.54,.095)})));
    const color=new THREE.Color();
    for(const [shape,materials] of batches)for(const [m,items] of materials){
      const mesh=new THREE.InstancedMesh(shape,m,items.count);
      for(let i=0;i<items.count;i++){
        const offset=i*17,tint=items.data[offset+16];
        for(let k=0;k<16;k++)mesh.instanceMatrix.array[i*16+k]=items.data[offset+k];
        if(tint!==1)mesh.setColorAt(i,color.setScalar(tint));
      }
      items.data=null;
      mesh.castShadow=mesh.receiveShadow=!m.isMeshBasicMaterial;
      group.add(mesh);
    }
    scene.add(group);
    batches.clear();
    surface.positions.length=surface.uv.length=surface.indices.length=eaves.length=0;
  }
  return {gallery,pitchedRoof,lantern,rail,marquee,shop,storefront,upperGate,finish,dim};
}
