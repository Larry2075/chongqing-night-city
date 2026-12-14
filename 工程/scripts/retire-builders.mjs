import {basename} from 'node:path';
import {readFile} from 'node:fs/promises';

// Top-level factories remain reachable through the shared closure even
// though their products are all the game needs. Opt in by source name,
// before minification. An update, visitor or vehicle callback is never
// inferred from a name pattern. Check each list when changing an export.
const once={
  // Road decks, bridge steel and the public space below.
  'bridge-steel':'cableBridges archBridge', 'arch-ribs':'archRibs',
  'arch-support':'archSupports', 'bridge-park':'bridgePark',
  'bridge-details':'strandCores cableClamp', 'bridge-aprons':'approaches',
  'twin-truss':'trussDeck trussSeats', spindle:'spindles',jinshamen:'jinshamen',
  'dong-merge':'dongLandings','dong-stairs':'dongStairs',
  'old-bank':'wallGarden','guild-gate':'hallGate','east-gate':'eastGate',
  'qian-slip':'underpass upperBank', lifts:'buildLifts',
  'lift-glass':'curtain', cuttings:'cuttings', 'lane-sides':'laneSides',
  'scenic-decks':'buildAvenues','road-details':'fringe huanghuayuan roadBoards',
  'road-lamps':'roadLamps', 'ramp-beds':'rampBeds', flyovers:'flyovers',
  duishan:'duishan qiantai uphillLink', danzishi:'eastApproach weiguo',
  'jiabin-verge':'jiabinVerge', 'flower-terrace':'flowerTerrace', beibin:'beibin',
  'ring-mesh':'ringMesh', 'ring-portals':'dressPortals',
  'chaotian-gates':'riverPortals approachRails','chaotian-pass':'throughHill',
  underground:'underground', guideway:'railSupports guideway', 'rail-bed':'trackBeds',
  'rail-crossings':'railPortals','rail-skin':'flyoverSkin',gailanxi:'gailanxi',
  'platform-hall':'platformHall', platforms:'stationPaths', transport:'buildTransport',
  ropeway:'buildRopeway', signals:'signals',
  // Landmarks, individual streets and architecture.
  city:'buildCity', district:'buildDistrict',chongqing:'assemble',
  jiefangbei:'buildSquare', kuixing:'buildKuixing','kuixing-skin':'kuixingSkin',
  'kuixing-blocks':'kuixingBlocks', trade:'buildTrade','trade-terrace':'roof',
  'guotai-art':'guotaiArt', 'guotai-beams':'weave','guotai-plaza':'guotaiPlaza',
  'guotai-room':'gallery','guotai-exhibit':'exhibit',
  ifs:'financeSquare', wfc:'buildGallery buildWfc','wfc-skin':'cladding',
  hongya:'buildHongya', 'hongya-port':'passengerHall', 'market-frame':'marketFrame',
  'market-stairs':'marketStairs', 'market-paving':'marketPaving',
  arcades:'arcades', juxian:'juxian', stalls:'standFittings',
  'gateway-front':'arcadeFront','gateway-park':'gardenWalk',gateway:'gateway',
  raffles:'buildRaffles','raffles-plan':'buildBearings', crystal:'crystal','crystal-skin':'canopy',
  'square-steps':'plazaFurniture', chaotianmen:'chaotianmen',
  theatre:'buildTheatre','theatre-terrace':'theatreTerrace',
  'theatre-approach':'theatreApproach','theatre-loggia':'loggia','theatre-parking':'theatreParking',
  'river-flora':'riverFlora','river-garden':'riverGarden',
  'fire-walls':'enclosure','heritage-roofs':'heritageRoofs','roof-plan':'roofPlan tiledHouse',
  waterfront:'buildWaterfront','waterfront-textures':'waterfrontMaterials',
  'corridor-frontages':'makeCorridorFrontages', 'street-instances':'streetInstances',
  'outline-book':'outlineBook', skyline:'skyline', balconies:'addHouses',
  highstreet:'shops', frontages:'buildFrontages',
  // River, relief and one-time scene assembly.
  rivers:'buildRivers', jiabin:'buildJiabin', escarpment:'buildEscarpment',
  'quay-edge':'quayEdge',quay:'embankment riverPark', terraces:'terraces',
  'north-park':'riverTrail', 'night-details':'buildNightDetails',
  wharf:'harbours', 'tidal-steps':'tidalSteps', 'ferry-landing':'ferryLanding',
  'terrain-surface':'terrainSurface', 'terrain-strips':'terrainStrips',
  gardens:'innerGardens',canopy:'addCanopies',verges:'verges',woodland:'woodland',
  meadow:'meadow',civil:'civilWorks',fixtures:'fixtures',batches:'batchCity',
  horizon:'addHorizon', 'static-storage':'staticStorage',
  passers:'buildPassers', 'park-people':'parkPeople'
};

export function retireBuilders(){
 return {name:'release-city-builders',setup(build){
   const waiting=new Set(Object.keys(once));
   build.onLoad({filter:/[\\/]src[\\/][^\\/]+\.js$/},async ({path})=>{
     const file=basename(path,'.js');
     if(!waiting.has(file))return;
     const source=await readFile(path,'utf8'),names=once[file].split(' ');
     const declared=new Set([...source.matchAll(/^export function\*? (\w+)\(/gm)].map(m=>m[1]));
     for(const name of names)if(!declared.has(name))throw Error('Unknown city builder '+name+' in '+file);
     waiting.delete(file);
     // This assignment must live in the declaring module. Never modify
     // imported bindings, dependency sources or the developer checkout.
     return {contents:source+`\nimport {onBuilt} from './build-phase.js';\nonBuilt(()=>{${names.join('=')}=null;});\n`};
   });
   build.onEnd(result=>{
     if(!result.errors.length&&waiting.size)throw Error('Unvisited modules in construction phase '+[...waiting]);
   });
 }};
}
