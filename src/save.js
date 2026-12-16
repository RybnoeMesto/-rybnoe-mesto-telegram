export const SAVE_KEY = "rybnoe_mesto_save_v1";

export function createDefaultSave() {
  return {
    coins: 250,
    caught: 0,
    inventory: [],
    stats: { casts: 0, bestWeight: 0 },
    daily: { date: "", caught: 0, claimed: false },
    marketOrder: { date: "", fishId: "karas", location: "kamysh", claimed: false },
    equipment: { rod: "rod01", ownedRods: ["rod01"], bait: 0, selectedBait: "worms", baitStock: { maggots: 0, bloodworms: 0, corn: 0 } },
    location: "kamysh", ownedLocations: ["kamysh"]
  };
}

const finiteNumber = (value, fallback = 0) =>
  Number.isFinite(Number(value)) ? Number(value) : fallback;

export function normalizeSaveData(value) {
  const defaults = createDefaultSave();
  if (!value || typeof value !== "object" || Array.isArray(value)) return defaults;

  const stats = value.stats && typeof value.stats === "object" ? value.stats : {};
  const inventory = Array.isArray(value.inventory)
    ? value.inventory.slice(-500).filter(item => item && typeof item.name === "string").map(item => ({
        name: item.name.slice(0, 40),
        fishId: typeof item.fishId === "string" ? item.fishId.slice(0, 30) : "",
        location: ["kamysh","forest","calm_corner","fjord","small_lake","lost_world_1","amazon","mississippi","nile","paradise_beach","lazy_river","mekong","lost_world_2","sturgeon_land"].includes(item.location) ? item.location : "kamysh",
        weight: Math.max(0, finiteNumber(item.weight)),
        reward: Math.max(0, Math.floor(finiteNumber(item.reward))),
        at: Math.max(0, finiteNumber(item.at)),
        sold: item.sold === true
      }))
    : [];

  return {
    coins: Math.max(0, Math.floor(finiteNumber(value.coins, defaults.coins))),
    caught: Math.max(0, Math.floor(finiteNumber(value.caught))),
    inventory,
    stats: {
      casts: Math.max(0, Math.floor(finiteNumber(stats.casts))),
      bestWeight: Math.max(0, finiteNumber(stats.bestWeight))
    },
    daily: {
      date: typeof value.daily?.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.daily.date) ? value.daily.date : "",
      caught: Math.max(0, Math.floor(finiteNumber(value.daily?.caught))),
      claimed: value.daily?.claimed === true
    },
    location: ["kamysh","forest","calm_corner","fjord","small_lake","lost_world_1","amazon","mississippi","nile","paradise_beach","lazy_river","mekong","lost_world_2","sturgeon_land"].includes(value.location) ? value.location : "kamysh",
    ownedLocations: Array.isArray(value.ownedLocations) ? [...new Set(["kamysh", ...value.ownedLocations.filter(id => ["forest","calm_corner","fjord","small_lake","lost_world_1","amazon","mississippi","nile","paradise_beach","lazy_river","mekong","lost_world_2","sturgeon_land"].includes(id))])] : ["kamysh"],
    marketOrder: {
      date: typeof value.marketOrder?.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.marketOrder.date) ? value.marketOrder.date : "",
      fishId: typeof value.marketOrder?.fishId === "string" ? value.marketOrder.fishId.slice(0, 30) : "karas",
      location: ["kamysh","forest","calm_corner","fjord","small_lake","lost_world_1","amazon","mississippi","nile","paradise_beach","lazy_river","mekong","lost_world_2","sturgeon_land"].includes(value.marketOrder?.location) ? value.marketOrder.location : "kamysh",
      claimed: value.marketOrder?.claimed === true
    },
    equipment: {
      rod: /^rod(0[1-9]|1[0-2])$/.test(value.equipment?.rod || "") && (value.equipment.rod === "rod01" || (Array.isArray(value.equipment?.ownedRods) && value.equipment.ownedRods.includes(value.equipment.rod))) ? value.equipment.rod : "rod01",
      ownedRods: Array.isArray(value.equipment?.ownedRods) ? [...new Set(["rod01", ...value.equipment.ownedRods.filter(id => /^rod(0[1-9]|1[0-2])$/.test(id))])] : ["rod01"],
      bait: Math.min(99, Math.max(0, Math.floor(finiteNumber(value.equipment?.bait)))),
      selectedBait: ["worms","maggots","bloodworms","corn"].includes(value.equipment?.selectedBait) ? value.equipment.selectedBait : "worms",
      baitStock: {
        maggots: Math.min(99, Math.max(0, Math.floor(finiteNumber(value.equipment?.baitStock?.maggots)))),
        bloodworms: Math.min(99, Math.max(0, Math.floor(finiteNumber(value.equipment?.baitStock?.bloodworms)))),
        corn: Math.min(99, Math.max(0, Math.floor(finiteNumber(value.equipment?.baitStock?.corn))))
      }
    }
  };
}

export function loadSave() {
  try {
    const raw = globalThis.localStorage?.getItem(SAVE_KEY);
    return raw ? normalizeSaveData(JSON.parse(raw)) : createDefaultSave();
  } catch {
    return createDefaultSave();
  }
}
