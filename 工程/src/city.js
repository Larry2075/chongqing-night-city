
import {financeSquare} from './ifs.js';
import {corridorMaterialKey} from './corridor-frontages.js';
import {inside,geo} from './geography.js';
import {waterfrontRecords,ordinaryBuilding} from './waterfront-model.js';
import {waterfrontMaterials} from './waterfront-textures.js';
import {buildWaterfront} from './waterfront.js';
import {cityBlocks,survey} from './footprints.js';
import {kuixingBlocks} from './kuixing-blocks.js';
import {skyline} from './skyline.js';

export const cityStats={buildings:survey.count??waterfrontRecords.size};
export function buildCity({put,mat,district,tex,scene,box,beam,panel}) {
  const fabric=skyline(put,mat);
  const {heritage,corridor}=waterfrontMaterials();
  for(const block of cityBlocks(waterfrontRecords,ordinaryBuilding)){
    for(const p of block) {
      if(p.id===1278988189){financeSquare(p,fabric,{district,box,beam,mat,panel});continue;}
      if(p.id!=null&&String(p.id)==='589752618')continue; // modelled separately at the mapped centre
      if(p.x> -277&&p.x< -151&&p.z< -12&&p.z> -93&&kuixingBlocks(p,fabric,district))continue;
      const hidden=inside(geo.lands.jiangbei,p.x,p.z);
      // Surveyed frontages and historical masonry keep their custom materials.
      const painted=p.corridor ? corridor[corridorMaterialKey(p.corridor)]
        : p.detailed&&(p.historical||p.heritage||![1,4].includes(p.style)) ? heritage[p.style] : null;
      const high=p.roofProfile ? Math.max(p.top,...p.rings[0].map(pt=>p.topAt(...pt))) : p.top;
      const outline=district.polygon(p.rings,p.bottom,high);
      fabric.add(p,hidden,painted,outline);
    }
    fabric.flush();
  }
  fabric.finish();
  buildWaterfront({put,mat,tex,scene,district});
}
