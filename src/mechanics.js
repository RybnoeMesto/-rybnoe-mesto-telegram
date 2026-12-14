export function getBiteDelay(baitUsed, random = Math.random) {
  const value = Math.max(0, Math.min(1, Number(random()) || 0));
  return baitUsed ? 3000 + value * 2500 : 4500 + value * 4500;
}

export function advanceReelProgress(progress, deltaSeconds, speed, holding) {
  const current = Math.max(0, Math.min(1, Number(progress) || 0));
  if (!holding) return current;
  const delta = Math.max(0, Number(deltaSeconds) || 0);
  const rate = Math.max(0, Number(speed) || 0);
  return Math.max(0, current - delta * rate);
}

export function calculateCatch(fish, random = Math.random) {
  if (!fish || !Number.isFinite(fish.min) || !Number.isFinite(fish.max) || fish.max <= fish.min || !Number.isFinite(fish.coins) || fish.coins <= 0) {
    throw new TypeError("Некорректные параметры рыбы");
  }
  const value = Math.max(0, Math.min(1, Number(random()) || 0));
  const weight = +(fish.min + value * (fish.max - fish.min)).toFixed(2);
  return { weight, reward: Math.round(weight * fish.coins) };
}

export function dailyQuestProgress(caught) {
  return Math.max(0, Math.min(3, Math.floor(Number(caught) || 0)));
}

export function canClaimDailyQuest(daily) {
  return Boolean(daily && daily.caught >= 3 && daily.claimed !== true);
}

export function partitionFishForSale(inventory, order) {
  const items = Array.isArray(inventory) ? inventory : [];
  const reserved = order && order.claimed !== true
    ? items.filter(fish => fish && fish.sold !== true && fish.location === order.location && (fish.fishId === order.fishId || fish.name === order.fishName))
    : [];
  const reservedSet = new Set(reserved);
  const available = items.filter(fish => fish && fish.sold !== true && !reservedSet.has(fish));
  return { available, reserved };
}

export function sortFishInventory(inventory, mode = "newest") {
  const items = Array.isArray(inventory) ? inventory.filter(Boolean) : [];
  const timestamp = value => {
    if (typeof value === "number" && Number.isFinite(value)) return value;
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : 0;
  };
  return [...items].sort((a, b) => {
    const newest = timestamp(b.at) - timestamp(a.at);
    if (mode === "heaviest") return (Number(b.weight) || 0) - (Number(a.weight) || 0) || newest;
    if (mode === "valuable") return (Number(b.reward) || 0) - (Number(a.reward) || 0) || newest;
    return newest;
  });
}
