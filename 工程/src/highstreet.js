import {centralGrade} from './central-grade.js';
import {routes} from './scenic-roads.js';

// Fictional tenants of the ground-floor commercial units. The building
// name above them comes from the survey, separately from these signs.
const tenants=[
 ['山城老火锅','重庆老灶　·　鲜切黄牛肉','#791f18','#fff2cb'],
 ['江畔咖啡','RIVER COFFEE','#173c36','#fff2d6'],
 ['雾都小面','豌杂面　·　红烧牛肉面','#eec378','#451e17'],
 ['白茶与花','FLOWER STUDIO','#e0d5c0','#274139'],
 ['南岸书房','NAN AN BOOKS','#44342d','#f2e2c5'],
 ['渝味抄手','现包手工抄手','#8b2922','#ffefb5'],
 ['二十四时便利','24H   MARKET','#136057','#f8fff4'],
 ['两江照相馆','FILM   STUDIO','#24323c','#ffdb94'],
 ['巴渝酸辣粉','手工鲜粉　·　山城小吃','#be472d','#fff8d8'],
 ['青柠冰室','LEMON   TEA','#c0d6af','#234344'],
 ['木棉服饰','KAPOK   STUDIO','#493b3b','#fff0e0'],
 ['糍粑铺子','现打糍粑','#744325','#ffdc8b'],
 ['老街串串','麻辣烫　·　夜宵','#b22d1c','#fef8cf'],
 ['山城棒棒茶','茶馆　·　盖碗茶','#30443c','#f5dab2']
];
export function shops({box,panel,mat}){
 const lead=mat('#332e29'),edge=mat('#937149',{roughness:.4,metalness:.55});
 const white=mat('#eadcc7'),light=mat('#fff5ce',{emissive:'#ffd288',emissiveIntensity:1.69});
 const tints=tenants.map(([, ,color])=>mat(color));
 const fabric=mat('#9b2017',{emissive:'#ff2e07',emissiveIntensity:.711});
 function outfit({id,index,pt:point,yaw,beam:part,w,n,x,z,base}){
   const r=routes.central,s=r.nearest(x,z),foot=r.sample(s);
   const off=Math.hypot(foot.x-x,foot.z-z),close=off<9;
   const bays=Math.max(1,Math.round(n/3.41));
   if(w<2.54||off>56)return;
   const seed=id%487+index*17;
   for(let i=0;i<bays;i++){
     const k=(seed*13+5*i+Math.floor(seed/11))%tenants.length;
     const [title,label,bg,fg]=tenants[k],sign=tints[k];
     const a=Math.round(i*n/bays),b=Math.round((i+1)*n/bays);
     const u=w*((a+b)*.5/n-.5),span=(b-a)*w/n-.094;
     const [ox,,oz]=point(u,0,.29);
     const rise=Math.min(.855,Math.max(-.15,centralGrade(ox,oz)-base));
     const pt=(u,y,d)=>point(u,y+rise,d);
     const beam=(u,y,d,...rest)=>part(u,y+rise,d,...rest);
     const y=1.42+((k+index)%3)*.081;
     beam(u,y,.201,span,.56,.147,lead);
     beam(u,y,.274,span-.065,.491,.011,sign);
     panel(title,...pt(u,y,.291),Math.max(.91,Math.min(span-.09,title.length*.618)),.475,
       {angle:yaw,fg,bg,subtitle:label});
     if(span>2){
       beam(u,y+.296,.233,span,.044,.18,edge);
       beam(u,y-.266,.277,span,.033,.179,light);
     }
     if(!close)continue;
     const j=u+span*.39,h=y-.41;
     if(k%3===0&&span>2.4&&off>2.21){
        // Narrow striped canopy with a scalloped cloth edge.
        const m=Math.ceil(span/.26),unit=span/m;
        for(let v=0;v<m;v++){
          const c=v%4===0?white:sign,d=u+unit*(v+.5-m*.5);
          beam(d,y-.358,.409,unit+.004,.037,.457,c).rotateX(.297);
          beam(d,y-.464,.616,unit,.096,.025,c);
        }
     }else if(k%3===1&&span>2.6&&off>2.29){
        // Box sign projects past the mullion and reads in both directions.
        const a=j;
        beam(a,y+.52,.402,.049,.057,.624,lead);
        beam(a,y+.185,.507,.123,.602,.43,sign);
        for(const side of [-1,1])panel(title.slice(0,2),...pt(a+.066*side,y+.184,.503),.373,.55,
          {vertical:true,angle:yaw+Math.PI*.5*side,bg,fg});
     }
     if((k===0||k===8||k===12||k===5)&&span>2.13){
       for(const side of [-1,1]){
         const l=u+span*.391*side;
         beam(l,h-.024,.361,.019,.358,.019,edge);
         for(let t=-2;t<=2;t++){
           const size=.233-.021*t*t;
           beam(l,h-.12+t*.06,.361,size,.061,size,fabric);
         }
         beam(l,h-.288,.361,.109,.033,.107,edge);
         beam(l,h-.374,.361,.027,.145,.027,sign);
       }
     }
     // Door surrounds, bottom kickplate, handles and the menu by the jamb.
     const g=u-span*.18;
     for(const side of [-1,1]){
       beam(g+side*.354,.602,.184,.033,1.166,.047,lead);
       beam(g+side*.043,.563,.206,.018,.288,.036,edge);
     }
     beam(g,1.185,.191,.735,.028,.05,lead);
     beam(u,.119,.168,span,.19,.038,lead);
     if(span>2.26&&off>2.32){
       beam(j,.55,.177,.403,.536,.034,lead);
       panel(title,...pt(j,.565,.20),.367,.23,{fg,bg,angle:yaw,subtitle:label});
       beam(j,.37,.199,.227,.022,.018,edge);
     }
   }
 }
 return outfit;
}
