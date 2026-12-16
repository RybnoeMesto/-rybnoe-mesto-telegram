// Species-specific fight profiles for the float-fishing simulation.
// Values are original game-balance parameters, not copied from another game.
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

const PROFILES=Object.freeze({
  light:Object.freeze({fightPower:.78,resistance:.78,struggleChance:.14}),
  peaceful:Object.freeze({fightPower:.92,resistance:.92,struggleChance:.18}),
  active:Object.freeze({fightPower:1.12,resistance:1.04,struggleChance:.24}),
  predator:Object.freeze({fightPower:1.32,resistance:1.16,struggleChance:.3}),
  heavy:Object.freeze({fightPower:1.48,resistance:1.32,struggleChance:.27}),
  ocean:Object.freeze({fightPower:1.62,resistance:1.42,struggleChance:.3}),
  giant:Object.freeze({fightPower:1.82,resistance:1.58,struggleChance:.32})
});

const SPECIES=Object.freeze({
  // Small and schooling fish
  plotva:"light",krasnoperka:"light",herring:"light",mackerel:"active",crayfish:"light",
  nile_tilapia:"light",wrasse:"light",alfonsino:"active",flounder:"peaceful",haddock:"peaceful",
  pollock:"active",cod:"active",barbel:"active",eel:"active",rainbow_shark:"active",
  // Familiar freshwater fish
  karas:"peaceful",lin:"peaceful",leshch:"peaceful",karp:"active",silver_carp:"heavy",
  white_amur:"heavy",black_buffalo:"heavy",okun:"active",zander:"predator",trout:"active",
  grayling:"active",shchuka:"predator",taimen:"predator",catfish:"heavy",
  albino_catfish:"heavy",lake_sturgeon:"heavy",russian_sturgeon:"heavy",
  stellate_sturgeon:"heavy",persian_sturgeon:"heavy",white_sturgeon:"heavy",
  atlantic_sturgeon:"heavy",chinese_sturgeon:"heavy",siberian_sturgeon:"heavy",
  sterlet:"active",beluga:"giant",
  // Tropical and African species
  piranha:"predator",megalopiranha:"heavy",arapaima:"giant",black_pacu:"heavy",
  red_bellied_pacu:"active",tambaqui:"heavy",lungfish:"heavy",river_stingray:"heavy",
  green_anaconda:"giant",american_alligator:"giant",nile_perch:"heavy",
  goliath_tigerfish:"heavy",clarias:"heavy",grouper:"heavy",moray:"predator",
  barramundi:"heavy",largemouth_bass:"predator",giant_mekong_catfish:"giant",
  chinese_paddlefish:"giant",siamese_carp:"heavy",giant_freshwater_stingray:"giant",
  gunch:"giant",black_carp:"heavy",siamese_crocodile:"giant",
  // Ocean predators and large species
  tuna:"ocean",marlin:"giant",barracuda:"predator",manta:"giant",
  angel_shark:"heavy",herring_shark:"giant",halibut:"heavy",spiny_dogfish:"predator",
  atlantic_wolffish:"heavy",ling:"heavy",seabass:"predator",salmon:"heavy",
  tiger_shark:"giant",blue_shark:"giant",sand_tiger_shark:"giant",blacktip_shark:"heavy",
  // Prehistoric fish and marine reptiles
  dunkleosteus:"giant",tylosaurus:"giant",gooloogongia:"heavy",ventastega:"active",
  ptychodus:"giant",liopleurodon:"giant",hyneria:"giant",styxosaurus:"giant",
  xiphactinus:"giant",notosaurus:"giant",basilosaurus:"giant",plesiosaur:"giant",
  platecarpus:"heavy",temnodontosaurus:"giant",elasmosaurus:"giant",cryptoclidus:"heavy",
  leptocleidus:"heavy",kronosaurus:"giant",genodus:"heavy",titanichthys:"giant",
  false_paddlefish:"active"
});

export function getFishFightProfile(fish={},weightKg=fish.weightKg){
  const profile=PROFILES[SPECIES[fish.id]||"peaceful"];
  const weight=Math.max(.05,Number(weightKg)||Number(fish.weightKg)||.6);
  const min=Math.max(.05,Number(fish.min)||.1);
  const max=Math.max(min,Number(fish.max)||Math.max(1,min));
  const typical=Math.sqrt(min*max);
  const sizeFactor=clamp(Math.sqrt(weight/typical),.68,1.5);
  return {
    fightPower:Math.max(.5,Number(fish.fightPower)||profile.fightPower*sizeFactor),
    resistance:Math.max(.5,Number(fish.resistance)||profile.resistance*sizeFactor),
    struggleChance:clamp(Number(fish.struggleChance??profile.struggleChance),.05,.65)
  };
}

export const FISH_FIGHT_PROFILE_COUNT=Object.keys(SPECIES).length;
