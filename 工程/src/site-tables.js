// Raw modules are also used by the offline checks. The build delivers these
// tables as a single compressed packet and drops it after mesh construction.
export {buildings,streets} from '../data/hongyadong.js';
export {buildingSurvey} from '../data/building-survey.js';
export {corridorBuildingProfiles,corridorRestoredBuildings,corridorStreets} from '../data/hongya-chaotian-survey.js';
export {waterfrontPlaces,waterfrontHeightOverrides,waterfrontRestoredBuildings,waterfrontHeritageZones} from '../data/waterfront-survey.js';
export function discardTables(){}
