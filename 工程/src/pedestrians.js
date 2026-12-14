import {skull} from './portrait.js';
import {packedNormals} from './surface-normals.js';
import * as T from 'three';

// A single articulated mesh for each distance class. Height is in metres.
// Long sleeves, a separate shoe last and a sloped hairline keep silhouettes
// consistent at a distance. Small accessories only appear on the near mesh.
export function figures(){
 const points=[],paint=[],indices=[],distant=[],seams=[];
 // Reindex the *same* posed vertices, UV seams and normals. A pedestrian
 // across the road keeps coat, shoes, hair and every rain-umbrella rib.
 let accessory=false;
 function patch(n,m,kind,part,at){
   const offset=points.length/3;
   for(let y=0;y<m;y++)for(let x=0;x<=n;x++){
     const [u,v,w,t=1]=at(x*Math.PI*2/n,y,x);
     points.push(u,v,w);paint.push(part,kind,Math.min(127,Math.round(t*116)));
     if(x&&y){
       const j=offset+(n+1)*y+x;
       indices.push(j-n-2,j-n-1,j,j-n-2,j,j-1);
     }
   }
   for(let row=0;row<m;row++)seams.push(offset+row*(n+1),n);
   if(accessory)return;
   const sides=kind===8?11:kind===7?9:n===32?16:Math.min(9,Math.max(5,Math.ceil(n*.51)));
   // Preserve knees, elbows, the brim and hems at their exact levels.
   for(let y=0;y<m-1;){
     const stride=kind===8?4:kind===7||kind===0||m>14?3:2;
     const next=kind===4||m<3||kind===1&&part!==0&&y===4?y+1:Math.min(m-1,y+stride);
     const a=offset+(n+1)*y,b=offset+(n+1)*next;
     for(let i=0;i<sides;i++){
       const j=Math.round(i*n/sides),k=Math.round((i+1)*n/sides);
       distant.push(a+j,a+k,b+k,a+j,b+k,b+j);
     }
     y=next;
   }
 }
 function ring(n,kind,part,x,rows){
   patch(n,rows.length,kind,part,(a,i)=>{
     const [y,w,d,z=0,dx=0,shade=1]=rows[i];
     const s=Math.sin(a),c=Math.cos(a);
     const folds=(kind===1?Math.min(1,Math.abs(y-1.19)*6.3):kind===0?.66:0);
     const k=1+folds*(.028*Math.sin(a*5+y*7.21)+.021*Math.sin(3*a-y*52));
     return [w*s*k+x+dx,y+folds*(.006*Math.sin(2*a+y*19)+.003*Math.cos(a*4+y*9)),d*c*k+z,shade];
   });
 }
 for(const s of [-1,1]){
   ring(12,0,s,.096*s,[
     [.095,.058,.067,0,0,.43],[.119,.061,.064],[.138,.072,.07],
     [.148,.079,.075],[.162,.066,.066,0,0,.72],[.184,.075,.078,-.004],[.226,.076,.083,-.011],
     [.29,.077,.091,-.016],[.358,.078,.092,-.011],[.414,.077,.079],
     [.441,.083,.088,.006],[.457,.078,.076,.008,0,.77],[.476,.082,.088,.006],
     [.511,.082,.086,-.004],[.531,.084,.087,-.005],[.56,.091,.097,-.008],
     [.721,.108,.124],[.817,.107,.13],[.892,.103,.129],[.929,.086,.109]]);
   // A curved shoe last with an upturned toe, midsole and lace panel.
   patch(14,8,5,s,(a,j)=>{
      const [y,w,d,k]=[[.004,.056,.134,.5],[.009,.066,.141,.59],[.018,.068,.143,.57],
        [.023,.065,.141,1],[.032,.069,.145,1],[.042,.069,.145,.96],
        [.05,.066,.142,.91],[.052,.051,.135,.76]][j],v=Math.cos(a),u=Math.sin(a);
      const z=Math.tanh(1.38*v)*1.137;
      return [s*.096+w*u*(1.095+.103*v)+s*.009*z,y+.014*Math.max(0,v-.3)**2,d*z+.054,k];
   });
   ring(12,12,s,.096*s,[[.046,.069,.144,.053],[.064,.068,.146,.051],
     [.077,.064,.143,.049],[.087,.061,.129,.035],[.105,.062,.106,.013],
     [.119,.063,.086,.002],[.14,.063,.073,-.008],[.146,.048,.067,-.007]]);
 }
 // Darts, hem and independent shoulder caps.
 ring(20,1,0,0,[[.767,.125,.084,0,0,.39],[.771,.197,.133,-.002,0,.86],
   [.782,.201,.136,-.003],[.797,.201,.138,-.004],[.812,.204,.141,-.004],
   [.823,.211,.149,-.005],[.837,.213,.147,-.003],[.845,.207,.141,-.002,0,.81],
   [.868,.211,.146,-.004],[.894,.207,.143,-.005],[.928,.207,.149,-.004],
   [.961,.201,.144,.003],[.984,.19,.137,.002],[1.023,.189,.14,.004],
   [1.074,.184,.134,.003],[1.149,.191,.134,.006],[1.224,.209,.143,.009],
   [1.294,.218,.131,.009],[1.339,.22,.118,.006],[1.366,.201,.105,.003],
   [1.401,.113,.084],[1.408,.061,.058,0,0,.56]]);
 ring(14,2,0,0,[[1.342,.113,.096],[1.361,.134,.122],[1.385,.132,.126],[1.396,.118,.115,0,0,.863],
   [1.405,.127,.117],[1.424,.118,.112],[1.431,.071,.07,0,0,.736]]);
 ring(12,3,0,0,[[1.368,.077,.06],[1.423,.064,.062,.007],[1.473,.058,.063,.013],[1.521,.062,.064,.019]]);
 for(const s of [-1,1]){
   const k=s<0?2:5;
   ring(12,1,k,s*.199,[
     [.823,.034,.04,.05,.035*s,.35],[.83,.048,.055,.048,.036*s],
     [.845,.05,.056,.046,.037*s],[.856,.05,.056,.044,.037*s],[.868,.058,.067,.042,.038*s],
     [.89,.061,.066,.038,.039*s],[.897,.056,.062,.035,.041*s,.74],[.918,.062,.068,.027,.041*s],
     [.957,.065,.073,.008,.042*s],[.997,.067,.073,-.014,.044*s],
     [1.021,.072,.077,-.024,.046*s],[1.036,.066,.076,-.03,.044*s,.72],
     [1.055,.075,.081,-.034,.043*s],[1.078,.069,.071,-.033,.042*s],
     [1.094,.077,.081,-.032,.041*s],[1.158,.074,.082,-.018,.033*s],
     [1.231,.076,.087,-.002,.022*s],[1.302,.081,.092,.003,.006*s],
     [1.34,.074,.073,.005,-.001*s],[1.367,.061,.055,.002,-.014*s],
     [1.385,.028,.036,.005,-.032*s],[1.392,.008,.012,.005,-.055*s]]);
   ring(8,3,k,s*.232,[[.746,.018,.036,.062],[.762,.026,.045,.057],
     [.784,.032,.047,.064],[.808,.026,.039,.061],[.846,.032,.032,.048]]);
 }
 // Sample the traveller's original head sculpt at an adaptive spacing.
 // The bridge, eyes and lips use smaller intervals than the occiput.
 const contour=[58,66,78,86,96,104,109,120,128,133,137.5,142,150,160,166,172,181,194,212,241,276,303,308];
 patch(32,contour.length,8,0,(a,j)=>{
   const t=(a-Math.PI)/Math.PI;
   const [x,y,z]=skull(t*(1.246+1.895592654*t**4),contour[j]);
   return [x*.001,1.381+y*.001,z*.001];
 });
 patch(30,9,7,0,(a,j)=>{
    const c=Math.cos(a),s=Math.sin(a),v=j*.125;
    const part=1/(1+Math.exp(14*(.53-c)));
    const start=104+62*(c+1)+part*(10+8*s+4*Math.sin(9*a))+19*Math.exp(-((c/.28)**2))-32*Math.exp(-(((c-.27)/.17)**2));
    const lift=Math.sin(v*1.57),puff=Math.sin(v*Math.PI);
    const [x,y,z]=skull(a,start+(307.9-start)*lift);
    const pad=(5.3+10*puff+3.77*Math.cos(7*a+v*.78)+8*Math.max(0,c)*puff)*Math.cos(v*1.57);
    return [(x+s*pad-4*lift-6*puff)*.001,1.381+(y+lift*11+puff*6)*.001,(z+c*pad)*.001,.86+.12*Math.cos(9*a+v)];
 });
 ring(14,7,7,0,[[1.165,.041,.028,-.155],[1.171,.092,.036,-.153],[1.213,.108,.047,-.138],
    [1.287,.11,.053,-.117],[1.38,.104,.074,-.071],[1.479,.093,.068,-.048],
    [1.574,.096,.063,-.031],[1.637,.089,.064,-.021],[1.681,.06,.051,-.012],[1.699,.034,.032,-.006]]);
 ring(16,2,8,0,[[.586,.252,.211],[.597,.252,.21],[.637,.248,.209],[.756,.233,.176],[.877,.199,.151]]);
 ring(14,6,6,0,[[.901,.063,.042,-.139],[.912,.125,.079,-.164],[.942,.148,.083,-.167],
   [.978,.154,.089,-.168],[1.212,.153,.094,-.163],[1.284,.143,.079,-.154],
   [1.339,.108,.046,-.148],[1.36,.063,.018,-.128]]);
 ring(7,10,4,.179,[[1.005,.013,.013,.245],[1.023,.018,.018,.244],[1.155,.018,.018,.239],
    [1.173,.008,.008,.234],[2.099,.007,.007,.061,-.036],[2.126,.012,.012,.055,-.037]]);
 const shape=[[1.824,.616],[1.842,.608],[1.945,.498],[2.032,.292],[2.087,.015],[2.119,0]];
 patch(32,6,4,3,(a,j,i)=>{
   const [y,r]=shape[j],seam=i%4===0;
   const w=r*(seam?1:.962);
   return [.142+w*Math.sin(a),y+(seam?-.022:0)+Math.cos(a)*r*.114,.061+w*Math.cos(a),j===0?.46:seam?.62:1];
 });
 accessory=true;
 // Tiny accessories appear only on the near mesh.

 for(const s of [-1,1]){
   patch(10,5,8,0,(a,j)=>{
      const [r,w]=[[.21,71],[.78,77],[1,85],[.89,87.4],[.05,79]][j];
      const s0=Math.sin(a),c=Math.cos(a);
      return [(w+3*c-1.82*s0)*s*.001,1.532+.029*c*r,.023+r*(.014*s0-.0083*c)];
   });
   const side=s<0?2:5;
   ring(7,3,side,s*.21,[[.756,.008,.01,.111],[.769,.013,.016,.113],[.791,.017,.016,.102],[.821,.008,.01,.078]]);
   for(let j=0;j<4;j++){
     const z=.031+j*.018,y=.706+.0038*(j-2)**2;
     ring(5,3,side,s*.233,[[y,.004,.005,z+.01,-.019*s],[y+.007,.009,.009,z+.007,-.014*s],
       [.741,.012,.011,z],[.761,.012,.009,z]]);
   }
   // Spectacle rims use a toroidal section following the eye socket.
   patch(16,5,10,11,(a,j)=>{
     const b=j*1.571,r=.00225;
     const x=.032+(.026+r*Math.cos(b))*Math.cos(a);
     return [s*x,1.548+(.019+r*Math.cos(b))*Math.sin(a),.132-.113*x+r*Math.sin(b)];
   });
   patch(5,4,10,11,(a,j)=>{
     const [x,y,z]=[[.057,1.555,.125],[.078,1.554,.098],[.082,1.548,.029],[.081,1.542,.012]][j];
     return [x*s+.0023*Math.sin(a),y+.0025*Math.cos(a),z];
   });
   // Hem of each high-top and the tongue on the instep.
   ring(9,5,s,.096*s,[[.087,.036,.014,.114],[.101,.038,.013,.102],[.119,.034,.009,.086]]);
   // Sculpted curtain locks follow the head, clear of the shoulders.
   patch(7,7,7,7,(a,j)=>{
     const [x,y,z,r]=[[.108,1.282,-.043,.004],[.114,1.346,-.026,.022],[.101,1.422,-.005,.027],
        [.09,1.504,.017,.025],[.082,1.582,.034,.021],[.068,1.632,.043,.021],[.038,1.672,.036,.024]][j];
     return [s*x+r*Math.sin(a),y,z+r*Math.cos(a),.84+.113*Math.sin(a*2.2+j*.46)];
   });
   ring(7,11,6,s*.107,[[.953,.018,.018,.126],[1.197,.023,.012,.127],[1.329,.028,.013,.118],
     [1.371,.031,.035,.064],[1.392,.03,.043,-.007],[1.354,.028,.048,-.074],[1.263,.024,.045,-.126]]);

 }
 ring(16,6,9,0,[[1.583,.111,.134,.009],[1.595,.112,.136,.009],[1.612,.115,.138,.008],
    [1.651,.114,.137,.006],[1.683,.102,.126],[1.703,.077,.089],[1.717,.046,.053],[1.723,.006,.007]]);
 ring(11,11,9,0,[[1.586,.099,.086,.106],[1.596,.108,.105,.096],[1.606,.089,.076,.099]]);
 ring(10,7,10,0,[[1.539,.019,.014,-.083],[1.565,.054,.054,-.112],[1.612,.058,.064,-.107],[1.659,.026,.033,-.099]]);
 // Nose bridge and a zipped front pouch with a welted seam.
 patch(6,4,10,11,(a,j)=>{
   const x=(j-1.5)*.0054;
   return [x,1.554+Math.cos(a)*.0026,.1326-.39*Math.abs(x)+.0016*Math.sin(a)];
 });
 ring(12,13,6,0,[[.932,.08,.021,-.231],[.948,.117,.028,-.238],[.972,.13,.03,-.239],
   [1.041,.127,.032,-.239],[1.068,.122,.026,-.236],[1.078,.087,.019,-.231]]);
 ring(8,11,6,0,[[1.331,.091,.014,-.149],[1.377,.053,.011,-.154],[1.38,.021,.01,-.154]]);
 // The resting hood has a folded rim along the collar.
 ring(14,2,12,0,[[1.16,.038,.028,-.131],[1.185,.082,.041,-.137],[1.28,.14,.059,-.14],
   [1.361,.163,.066,-.111],[1.411,.138,.066,-.083],[1.432,.098,.041,-.076]]);
 // The screen, rear camera and bevel share the left wrist joint.
 patch(8,6,14,13,(a,k,i)=>{
   const [x,z]=[[-1,-.8],[-.94,-1],[.94,-1],[1,-.8],[1,.8],[.94,1],[-.94,1],[-1,.8]][i%8];
   const [y,w,t]=[[-.073,.036,0],[-.073,.036,.005],[-.071,.038,.007],[.071,.038,.007],
     [.073,.036,.005],[.073,.036,0]][k];
   return [x*w,y,z*t];
 });
 // Umbrella ribs, slider and end caps.
 for(let j=0;j<8;j++){
   const u=j*Math.PI/4,s=Math.sin(u),c=Math.cos(u);
   patch(5,4,10,3,(a,k)=>{
     const [y,r]=shape[k+1],t=Math.sin(a)*.003;
     return [.142+r*s-t*c,y-.027+r*c*.114+.0039*Math.cos(a),.061+r*c+t*s];
   });
 }
 ring(8,10,4,.148,[[1.949,.011,.011,.091],[1.97,.022,.022,.087],[1.994,.014,.014,.083]]);
 const g=new T.InstancedBufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));
 g.setAttribute('fabric',new T.Int8BufferAttribute(paint,3));
 g.setIndex(indices);packedNormals(g);
 // Weld the two lighting normals along each seam. Split vertices still
 // let the distant mesh address both endpoints of a coarser strip.
 const normal=g.attributes.normal.array;
 for(let j=0;j<seams.length;j+=2){
   const a=3*seams[j],b=a+3*seams[j+1];
   const x=normal[a]+normal[b],y=normal[a+1]+normal[b+1],z=normal[a+2]+normal[b+2];
   const scale=127/(Math.hypot(x,y,z)||1);
   for(let k=0;k<3;k++)normal[a+k]=normal[b+k]=Math.round((normal[a+k]+normal[b+k])*scale);
 }
 g.setAttribute('position',new T.BufferAttribute(Int16Array.from(points,v=>Math.round(v*8192)),3));
 const near=new T.InstancedBufferGeometry();
 for(const [name,a] of Object.entries(g.attributes))near.setAttribute(name,a);
 near.setIndex(g.index);
 g.setIndex(distant);
 return {g,near};
}
