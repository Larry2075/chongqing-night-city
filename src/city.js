
import {corridorMaterialKey} from './corridor-frontages.js';
import {inside,geo} from './geography.js';
import {waterfrontRecords,ordinaryBuilding} from './waterfront-model.js';
import {waterfrontMaterials} from './waterfront-textures.js';
import {buildWaterfront} from './waterfront.js';
import {cityBlocks,survey} from './footprints.js';
import {skyline} from './skyline.js';

export const cityStats={buildings:survey.count??waterfrontRecords.size};
export function buildCity({put,mat,district,tex,scene}) {
  const fabric=skyline(put,mat);
  const {heritage,corridor}=waterfrontMaterials();
  for(const block of cityBlocks(waterfrontRecords,ordinaryBuilding)){
    for(const p of block) {
      if(p.id!=null&&String(p.id)==='589752618')continue; // modelled separately at the mapped centre
      const hidden=inside(geo.lands.jiangbei,p.x,p.z);
      // Surveyed frontages and historical masonry keep their custom materials.
      const painted=p.corridor ? corridor[corridorMaterialKey(p.corridor)]
        : p.detailed&&(p.historical||p.heritage||![1,4].includes(p.style)) ? heritage[p.style] : null;
      fabric.add(p,hidden,painted);
      const high=p.roofProfile ? Math.max(p.top,...p.rings[0].map(pt=>p.topAt(...pt))) : p.top;
      district.polygon(p.rings,p.bottom,high);
    }
    fabric.flush();
  }
  buildWaterfront({put,mat,tex,scene,district});
}
