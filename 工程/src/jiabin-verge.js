import {seats} from './quay.js';
import {levels} from '../data/site-survey.js';
import {grove} from './plantings.js';
import {jiabinZ} from './bank.js';

// The platforms use OSM nodes 14246875723 and 14246875724. The planting,
// canopy, fixtures and seating are a fitted interpretation of the verge.
export function jiabinVerge({mat,box,beam,panel,district}){
 const y=levels.jiabin;
 const coping=mat('#918b80'),stone=mat('#645e57'),slate=mat('#444445'),dark=mat('#343433');
 const wood=mat('#9b5b36'),gold=mat('#c99555',{metalness:.66});
 const lamp=mat('#ffebac',{emissive:'#ffb55c',emissiveIntensity:1.63});
 const strip=mat('#ffd790',{emissive:'#ffab41',emissiveIntensity:.98});
 const led=mat('#badfd6',{emissive:'#c6fff9',emissiveIntensity:.65});
 const bronze=mat('#383a39',{metalness:.44}),leaf=mat('#637360');
 function site(x,z,a){
    const c=Math.cos(a),s=Math.sin(a);
    const at=(u,v,d)=>[x+c*u+s*d,y+v,z-s*u+c*d];
    const part=(u,v,d,w,h,l,m)=>box(w,h,l,m,...at(u,v,d),a);
    const obstacle=(u,d,w,l,ht)=>{
       const ring=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([i,j])=>{
          const [p,,q]=at(u+w*.5*i,0,d+l*.5*j);return [p,q];
       });
       district.polygon([ring],y-.06,y+ht);
    };
    function seat(u,d){
       for(const i of [-1,1]){
          part(u+i*.421,.076,d,.075,.183,.203,bronze);
          part(u+i*.421,.208,d-.092,.042,.326,.045,bronze);
          part(u+i*.532,.207,d,.031,.044,.204,bronze);
          part(u+i*.532,.133,d+.081,.029,.152,.032,bronze);
       }
       for(let i=0;i<6;i++)part(u,.165,d+.102-i*.041,1.03,.032,.036,wood);
       for(let i=0;i<3;i++)part(u,.233+i*.047,d-.102,1.03,.038,.038,wood);
       obstacle(u,d,1.059,.236,.414);
       const [x,level,z]=at(u,0,d);
       seats.push({x,y:level,z,yaw:a,street:true,place:'嘉滨路'});
    }
    return {at,part,seat,obstacle};
 }
 // Two small lamps inset into every other bay. The approach to the
 // waterfall to the east and the Dai Jia switchbacks to the west stay open.
 const bed=(ax,bx,n)=>{
    const dz=jiabinZ(bx)-jiabinZ(ax),a=-Math.atan2(dz,bx-ax);
    const l=Math.hypot(bx-ax,dz),w=l/n;
    const {at,part,obstacle}=site(ax,jiabinZ(ax)-5.116,a);
    part(l*.5,-.107,-.469,l+.11,.431,1.26,slate);
    part(l*.5,.129,-.571,l+.132,.189,1.333,dark);
    part(l*.5,.237,.088,l+.09,.046,.209,coping);
    part(l*.5,.214,-.461,l+.13,.031,.97,leaf);
    obstacle(l*.5,-.248,l,.809,.469);
    for(let i=0;i<n;i++){
       const u=w*(i+.5);
       part(u,.109,.116,w-.018,.19,.102,i%2?stone:slate);
       if(!(i%2)){
          part(u,.139,.17,.305,.092,.032,dark);
          part(u,.136,.193,.232,.035,.025,lamp);
       }
       for(let j=0;j<4;j++){
          const dx=u+(.125+j*.25-.5)*w;
          const h=.161+.097*Math.sin(32*dx)**2;
          grove(...at(dx,.269,-.09-.087*Math.sin(dx*7.775)),w*.229,h,.239);
          if(j%2)grove(...at(dx+.044,.374,-.462),w*.31,h*1.63,.381);
       }
       if(i%3===1){
          part(u,.404,-.088,.125,.486,.125,bronze);
          part(u,.637,-.088,.18,.184,.18,strip);
          part(u,.744,-.088,.224,.039,.23,slate);
          for(const k of [-1,1])part(u+.079*k,.637,.006,.016,.201,.023,bronze);
       }
    }
 };
 bed(-57.3,-48.7,6);bed(-48.7,-39.44,7);bed(-39.44,-36,3);
 for(const x of [-52.47,-42.13]){
    const a=-Math.atan(jiabinZ(x+.5)-jiabinZ(x-.5));
    const {seat,part}=site(x,jiabinZ(x)-4.683,a);
    seat(0,0);
    part(0,.049,.102,.916,.018,.027,strip);
 }
 // A slim double-sided wayfinding post, with the dark metal skin recessed
 // behind both illuminated panels. Tile seams end flush with the kerb.
 {
    const x=-46.631,z=jiabinZ(x)-4.473,a=-1.043;
    const {part,at,obstacle}=site(x,z,a);
    part(0,.072,0,.573,.148,.244,slate);
    part(0,.851,0,.411,1.553,.129,dark);
    part(0,1.628,0,.472,.045,.189,gold);
    part(0,.257,.069,.363,.02,.021,lamp);
    for(const v of [-1,1]){
      part(.194*v,.872,0,.018,1.413,.158,gold);
      panel('洪崖洞',...at(0,1.004,v*.069),.356,1.109,{vertical:true,bg:'#802917',fg:'#ffdf9b',angle:a+(v<0?Math.PI:0)});
      if(v>0)beam(at(-.087,.411,.086),at(.087,.411,.086),.023,strip);
      beam(at(.016,.411+v*.063,.086),at(.089,.411,.086),.023,strip);
    }
    obstacle(0,0,.498,.164,1.67);
 }
 // Follow the two opposite platforms. Keep the promenade by the river and
 // especially the flight down to the wharf at x=-64.88 clear.
 for(const [x,z,side] of [[-68.72,-5.03,1],[-65.97,2.69,-1]]){
    const a=-.255+(side<0?Math.PI:0);
    const {at,part,obstacle}=site(x,z,a);
    part(0,.047,0,.231,.126,.149,stone);
    part(0,.548,0,.057,1.108,.067,bronze);
    part(0,.926,0,1.379,.35,.084,bronze);
    part(0,1.1,0,1.403,.028,.096,led);
    for(const v of [-1,1]){
       panel('嘉滨路洪崖洞',...at(0,.924,v*.049),1.337,.308,{angle:a+(v<0?Math.PI:0),bg:'#185451',fg:'#fcf8e6',subtitle:'JIABINLU  HONGYADONG'});
    }
    obstacle(0,0,.102,.103,1.14);
    part(0,.46,0,.342,.521,.049,bronze);
    part(0,.46,.029,.31,.486,.014,coping);
    for(let j=0;j<7;j++){
       part(-.026,.645-j*.058,.037,.188,.013,.009,j===0?leaf:stone);
       part(.11,.645-j*.058,.037,.045,.028,.009,leaf);
    }
 }
 const x=-68.641;
 const {at,part,seat,obstacle}=site(x,jiabinZ(x)-4.738,-.257);
 seat(-.73,.178);seat(.73,.178);
 for(const side of [-1,1]){
   const u=1.59*side;
   part(u,.523,0,.078,1.072,.078,bronze);
   part(u,1.061,.269,.072,.066,.894,bronze);
   beam(at(u,.709,0),at(u,1.068,.46),.049,bronze);
   obstacle(u,0,.092,.097,1.12);
 }
 for(let i=0;i<7;i++)part(0,1.12,i*.116-.117,3.583,.061,.108,i%2?slate:bronze);
 part(0,1.132,.669,3.641,.128,.064,bronze);
 part(0,1.08,.711,3.558,.018,.019,led);
 part(0,.431,-.021,3.113,.743,.055,slate);
 obstacle(0,-.021,3.167,.071,.843);
 panel('嘉滨路洪崖洞',...at(0,.612,.011),1.635,.356,{angle:-.257,bg:'#185451',fg:'#fcf8e6',subtitle:'JIABINLU  HONGYADONG'});
 for(let i=0;i<14;i++)part(-1.428+i*.22,.285,.009,.019,.247,.018,bronze);
}
