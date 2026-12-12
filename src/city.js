import {corridorRestoredBuildings} from '../data/hongya-chaotian-survey.js';
import {corridorMaterials,corridorMaterialKey} from './corridor-frontages.js';
import {cityBuildings} from '../data/city-buildings.js';
import {waterfrontRestoredBuildings} from '../data/waterfront-survey.js';
import {inside,geo} from './geography.js';
import {waterfrontRecords} from './waterfront-model.js';
import {waterfrontMaterials} from './waterfront-textures.js';
import {buildWaterfront} from './waterfront.js';
import {skyline,surveyedFacade} from './skyline.js';

export const cityStats={buildings:cityBuildings.length+waterfrontRestoredBuildings.length+corridorRestoredBuildings.length};
export function buildCity({put,mat,district,tex,scene}) {
  const fabric=skyline(put,mat);
  const heritage=waterfrontMaterials(tex).map(surveyedFacade),corridor=corridorMaterials(tex);
  for(const key of Object.keys(corridor))corridor[key]=surveyedFacade(corridor[key]);
  for(const p of waterfrontRecords.values()) {
    const hidden=inside(geo.lands.jiangbei,p.x,p.z);
    // Surveyed frontages and historical masonry keep their custom materials.
    const painted=p.corridor ? corridor[corridorMaterialKey(p.corridor)]
      : p.detailed&&(p.historical||p.heritage||![1,4].includes(p.style)) ? heritage[p.style] : null;
    fabric.add(p,hidden,painted);
    const high=p.roofProfile ? Math.max(p.top,...p.rings[0].map(pt=>p.topAt(...pt))) : p.top;
    district.polygon(p.rings,p.bottom,high);
  }
  fabric.flush();
  buildWaterfront({put,mat,tex,scene,district});
}
