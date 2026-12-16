const SALTWATER_PATTERN=/сол[её]н|морск|океан|море|лагун|фьорд/i;
const DEEP_WATER_PATTERN=/глубин|открыт|океан|море|морск|фьорд/i;

export const FISHING_MODES=Object.freeze({
  float:Object.freeze({id:"float",name:"Поплавочная ловля",family:"float",minBiteMs:4500,maxBiteMs:9000,water:"freshwater"}),
  spinning:Object.freeze({id:"spinning",name:"Спиннинговая ловля",family:"spinning",minBiteMs:1800,maxBiteMs:4200,water:"any"}),
  trolling:Object.freeze({id:"trolling",name:"Троллинг",family:"trolling",minBiteMs:5000,maxBiteMs:11000,water:"saltwater"})
});

const SALTWATER_SPECIES=new Set([
  "marlin","tuna","barracuda","manta","angel_shark","herring_shark","halibut","spiny_dogfish","alfonsino",
  "atlantic_wolffish","haddock","ling","mackerel","pollock","cod","seabass","grouper","moray","tiger_shark",
  "blue_shark","sand_tiger_shark","blacktip_shark","basilosaurus","plesiosaur","platecarpus",
  "temnodontosaurus","elasmosaurus","cryptoclidus","leptocleidus","kronosaurus","notosaurus","tylosaurus"
]);
const SPINNING_SPECIES=new Set([
  "okun","shchuka","zander","trout","grayling","piranha","arapaima","tuna","marlin","barracuda",
  "taimen","salmon","manta","angel_shark","herring_shark","halibut","spiny_dogfish","alfonsino",
  "atlantic_wolffish","seabass","megalopiranha","dunkleosteus","ptychodus","liopleurodon","hyneria",
  "styxosaurus","xiphactinus","spectacled_caiman","river_stingray","bull_shark","electric_eel",
  "nile_perch","goliath_tigerfish","grouper","moray","tiger_shark","blue_shark","sand_tiger_shark",
  "blacktip_shark","largemouth_bass","giant_freshwater_stingray","rainbow_shark","gunch"
]);
const TROLLING_SPECIES=new Set([
  "tuna","marlin","barracuda","manta","angel_shark","herring_shark","halibut","spiny_dogfish",
  "alfonsino","atlantic_wolffish","haddock","ling","mackerel","pollock","cod","seabass","salmon",
  "grouper","moray","tiger_shark","blue_shark","sand_tiger_shark","blacktip_shark","bull_shark",
  "basilosaurus","plesiosaur","platecarpus","temnodontosaurus","elasmosaurus","cryptoclidus",
  "leptocleidus","kronosaurus","notosaurus","tylosaurus","liopleurodon","styxosaurus"
]);

export function getAvailableFishingModes(location={}) {
  const water=String(location.water||"");
  const saltwater=SALTWATER_PATTERN.test(water);
  const deepWater=DEEP_WATER_PATTERN.test(water);
  const modes=["spinning"];
  if(!saltwater)modes.unshift("float");
  if(saltwater&&deepWater)modes.push("trolling");
  return modes;
}

export function isFishingModeAvailable(location,mode) {
  return getAvailableFishingModes(location).includes(mode);
}

export function getFishPoolForMode(fishPool,mode) {
  if(!Array.isArray(fishPool)||!fishPool.length)return [];
  if(!FISHING_MODES[mode])return [];
  if(mode==="float")return fishPool.filter(fish=>!SALTWATER_SPECIES.has(fish.id));
  const allowed=mode==="spinning"?SPINNING_SPECIES:TROLLING_SPECIES;
  return fishPool.filter(fish=>allowed.has(fish.id));
}

export function getModeBiteDelay(mode,random=Math.random) {
  const config=FISHING_MODES[mode];
  if(!config)throw new TypeError("Unknown fishing mode.");
  const sample=Number(random());
  const value=Number.isFinite(sample)?Math.max(0,Math.min(1,sample)):0;
  return config.minBiteMs+value*(config.maxBiteMs-config.minBiteMs);
}

export function resolveFishingMode(location,requestedMode="float") {
  if(isFishingModeAvailable(location,requestedMode))return requestedMode;
  const available=getAvailableFishingModes(location);
  return available[0]||"float";
}

export function getFishingModeBiteDelay(mode,baitUsed=false,random=Math.random) {
  return getModeBiteDelay(mode,random)*(baitUsed?0.88:1);
}
