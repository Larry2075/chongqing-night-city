
import {ruiling} from './ruiling.js';
import {scienceGarden} from './science-garden.js';
import {scienceHall} from './science.js';
import {buildTrade} from './trade.js';
import {buildGallery} from './wfc.js';
import {groundPlot} from './plinth.js';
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
  const fabric=skyline(put,mat,district.soil.height);
  const {heritage,corridor}=waterfrontMaterials();
  for(const block of cityBlocks(waterfrontRecords,ordinaryBuilding)){
    for(const p of block) {
      if(p.id===966988452)continue; // East Gate has a walkable arch (dong-stairs).
      if(p.id===1278988189){financeSquare(p,fabric,{district,box,beam,mat,panel});continue;}
      if(p.id!=null&&String(p.id)==='589752618')continue; // modelled separately at the mapped centre
      groundPlot(p,district);
      if(p.id===1430534886)continue; // tower on the podium below
      if(p.id===64902246){
         buildTrade({mat,box,put,beam,panel,district},p,waterfrontRecords.get('1430534886'),fabric);
         continue;
      }
      if(p.id===1423606094){buildGallery({mat,box,put,beam,panel,district},p,fabric);continue;}
      if(p.x> -277&&p.x< -151&&p.z< -12&&p.z> -93&&kuixingBlocks(p,fabric,district))continue;
      const hidden=inside(geo.lands.jiangbei,p.x,p.z);
      // Surveyed frontages and historical masonry keep their custom materials.
      const painted=p.corridor ? corridor[corridorMaterialKey(p.corridor)]
        : p.detailed&&(p.historical||p.heritage||![1,4].includes(p.style)) ? heritage[p.style] : null;
      const high=p.roofProfile ? Math.max(p.top,...p.rings[0].map(pt=>p.topAt(...pt))) : p.top;
      const outline=district.polygon(p.rings,p.bottom,high);
      if(p.id==='r9817953:1'||p.id==='r9817953:0'){
        scienceHall(p,outline,{put,mat,box,beam,panel,district});continue;
      }
      if(p.id===1379109699){
        ruiling(p,{box,beam,put,mat,panel,district});
        fabric.add(p,hidden,corridor.ruiling,outline);
      }else fabric.add(p,hidden,painted,outline);
    }
    fabric.flush();
  }
  fabric.finish();
  scienceGarden({put,mat,box,beam,district});
  buildWaterfront({put,mat,tex,scene,district});
}
