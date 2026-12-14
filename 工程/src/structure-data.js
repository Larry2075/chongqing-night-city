// Offline tools use the readable survey tables. The release build replaces
// this module with one lossless, short-lived civil works packet.
export {decks} from '../data/flyovers.js';
export {fills,luminaires,risers,seats} from '../data/bearings.js';
export {depths,steps} from '../data/plinths.js';
export function discardStructures(){}
