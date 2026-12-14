import {crown,stagePlan} from './tidal-plan.js';
import {inside} from './geography.js';

// The two notches in the top slab coincide with the rear of each flight.
// The paved edges at the west stairs and on the river side also meet the
// approaches, instead of ending on the bank halfway down a flight.
export const highSquare=[[339.3,168.6],[330,159],[293,174],[297.975,187.929],[299.858,183.625],
 [306.142,186.375],[304.529,190.062],[317,194],[319.684,192.716],[316.515,184.794],
 [325.485,181.206],[328.418,188.539],[334,182.3]];
export const lowSquare=[[274.304,183.86],[275.696,182.14],[286,179.86],[297,176],[324,172],[340,184],
 ...crown,[292.05,202.25],[287.95,202.25],[282,197.6],[278.4,192.41]];
export function civicDeck(x,z){
 if(x<270||x>358||z<155||z>249)return false;
 // Reserve wing walls, the pavilion and the waterfront stair landings.
 if(x>286&&z>219||x>286&&x<296&&z>200&&z<237||x>330&&x<341&&z>169&&z<184)return true;
 if(inside(highSquare,x,z)||inside(lowSquare,x,z))return true;
 return stagePlan.some(r=>inside(r,x,z));
}
