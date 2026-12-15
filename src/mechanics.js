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


export class ReelingMechanic {
  constructor(fishConfig = {}) {
    this.fish = {
      name: fishConfig.name ?? "Карась",
      weightKg: fishConfig.weightKg ?? 0.6,
      pullPower: fishConfig.pullPower ?? 24,
      struggleChance: fishConfig.struggleChance ?? 0.35,
      reelSpeed: fishConfig.reelSpeed ?? 30,
      tensionGain: fishConfig.tensionGain ?? 34,
      tensionLoss: fishConfig.tensionLoss ?? 30
    };
    this.state = "idle";
    this.isPulling = false;
    this.isStruggling = false;
    this.struggleTimer = 0;
    this.catchProgress = 25;
    this.lineTension = 10;
  }
  start() {
    this.state = "reeling";
    this.isPulling = false;
    this.isStruggling = false;
    this.struggleTimer = 0;
    this.catchProgress = 25;
    this.lineTension = 10;
  }
  setPulling(active) {
    if (this.state === "reeling") this.isPulling = Boolean(active);
  }
  update(dt) {
    if (this.state !== "reeling") return this.getSnapshot();
    const step = Math.max(0, Math.min(Number(dt) || 0, 0.1));
    if (this.isStruggling) {
      this.struggleTimer -= step;
      if (this.struggleTimer <= 0) this.isStruggling = false;
    } else if (Math.random() < this.fish.struggleChance * step) {
      this.isStruggling = true;
      this.struggleTimer = 0.6 + Math.random() * 0.8;
    }
    if (this.isPulling) {
      this.lineTension += this.fish.tensionGain * (this.isStruggling ? 1.7 : 1) * step;
    } else {
      this.lineTension -= this.fish.tensionLoss * (this.isStruggling ? 0.5 : 1) * step;
    }
    this.lineTension = clamp(this.lineTension, 0, 100);
    if (this.lineTension >= 85) {
      this.catchProgress -= this.fish.pullPower * 0.9 * step;
    } else if (this.isPulling) {
      this.catchProgress += this.fish.reelSpeed * (this.isStruggling ? 0.45 : 1) * step;
    } else {
      this.catchProgress -= this.fish.pullPower * (this.isStruggling ? 0.65 : 0.25) * step;
    }
    this.catchProgress = clamp(this.catchProgress, 0, 100);
    if (this.catchProgress >= 100) {
      this.state = "caught";
      this.isPulling = false;
    } else if (this.catchProgress <= 0) {
      this.state = "escaped";
      this.isPulling = false;
    }
    return this.getSnapshot();
  }
  getSnapshot() {
    return {
      state: this.state,
      isPulling: this.isPulling,
      isStruggling: this.isStruggling,
      overTension: this.lineTension >= 85,
      catchProgress: Math.round(this.catchProgress),
      lineTension: Math.round(this.lineTension),
      fish: this.fish
    };
  }
}
function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
