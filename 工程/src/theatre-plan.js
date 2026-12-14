// OSM 486221629, © OpenStreetMap contributors. The plan follows the
// measured changes of width. Folds, cross sections, eaves and roof
// ridges are a reconstruction within the 64 m envelope reported by sbp.
import {UNIT} from '../data/site-survey.js';

export const theatreBase=17.64;
export const apronRing=[
 [32.4,292],[41.2,279.23],[63,279.12],[78.6,279.04],[81.7,279.55],[81.7,284.6],
 [102.3,284.6],[102.3,277.55],[109.8,276.46],[123.15,276.61],[136.42,297.72],
 [136.21,314.7],[126.48,330.84],[101.26,331.22],[68.4,330.17],[50.12,324.91],[35.63,310.76]
];
// x, near and far wall, southern eave, apex, northern eave, ridge,
// glazing break. The upper halls rise independently from one podium.
const plan=[
 [38.51,296.72,308.68,7.93,9.71,8.73,303.12,5.42],
 [43.63,290.94,313.79,8.28,10.69,9.21,302.27,5.61],
 [59.7,290.76,313.84,10.74,14.32,12.71,307.82,6.62],
 [61.23,288.08,317.41,12.08,15.36,13.57,307.21,6.99],
 [72.83,288.05,317.54,10.39,11.45,10.68,303.27,6.23],
 [74.11,285.4,320.33,10.46,11.89,10.75,303.1,6.28],
 [83.24,285.4,320.31,13.07,16.28,14.99,309.86,7.43],
 [92.14,285.35,320.3,15.31,64*UNIT,18.53,307.46,8.7],
 [103.93,285.33,320.3,14.49,18.68,15.66,301.68,8.44],
 [106.09,287.84,317.4,13.41,16.07,14.62,301.36,8.15],
 [116.71,287.84,317.39,10.93,13.24,11.97,302.17,7.07],
 [121.58,293.6,313.49,9.24,11.36,10.72,302.49,6.67],
 [125.6,297.79,306.93,8.91,10.61,9.51,301.59,6.25]
];
export const hallShape=()=>{
 const wing=(s,i)=>{
   const [x,z,n,a,,b]=s;
   const k=i?1:-1;
   const rear=i?n:z,inner=302.8+(rear-302.8)*.82;
   const pinch=i?.4:0;
   const shift=x>119?-.39:x<47?.314:0;
   const wall=(scale,y,drift=0)=>[82.1+(x-82.1)*scale+shift, theatreBase+y,
      302.8+(rear-302.8)*scale+k*drift];
   const belt=s[7]+pinch;
   return {
     floor:[82.1+(x-82.1)*.931,theatreBase-.021,inner],
     head:[82.1+(x-82.1)*.931,theatreBase+2.926,inner],
     eave:wall(.963,2.926),sill:wall(1,belt),
     low:wall(.945,belt,-.526),high:wall(.945,belt+.633,-.526),
     lip:wall(.984,belt+.633),crown:wall(.908,i?b:a,-.269+1.41*Math.cos(x*.121+i))
   };
 };
 const south=plan.map(s=>wing(s,0)),north=plan.map(s=>wing(s,1));
 const ridge=plan.map(([x,,,,y,,z])=>[82.1+(x-82.1)*.908+(x>119?-.39:x<47?.314:0),theatreBase+y,z]);
 return {south,north,ridge,perimeter:south.concat(north.slice().reverse())};
};
