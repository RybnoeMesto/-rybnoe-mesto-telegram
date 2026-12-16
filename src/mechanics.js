export function getBiteDelay(baitUsed, random = Math.random, groundbaitBonus = 1) {
  const value = Math.max(0, Math.min(1, Number(random()) || 0));
  const baseDelay = baitUsed ? 3000 + value * 2500 : 4500 + value * 4500;
  const bonus = Math.max(1, Math.min(1.5, Number(groundbaitBonus) || 1));
  return Math.round(baseDelay / bonus);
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


// Настройки борьбы с рыбой. Все силы условные игровые единицы.
export const FISH_FIGHT_CONFIG = Object.freeze({
  referenceWeightKg: 1,
  weightExponent: 0.5,       // sqrt(weight): рост веса усиливает сопротивление, но не линейно.
  minWeightFactor: 0.45,
  maxWeightFactor: 8,
  basePullPower: 20,
  baseTensionGain: 26,
  baseTensionLoss: 30,
  baseReelSpeed: 27,
  struggleChance: 0.22,
  struggleDurationMin: 0.55,
  struggleDurationMax: 1.25,
  strugglePullMultiplier: 1.65,
  struggleReelMultiplier: 0.48,
  overTensionThreshold: 85,
  escapePressure: 0.72
});

// Можно добавлять/менять отдельные профили по id рыбы.
// fightPower — дополнительная сила вида; resistance — общий множитель сопротивления.
export const FISH_FIGHT_PROFILES = Object.freeze({
  karas: { category: "мелкая", fightPower: 0.82, resistance: 0.82 },
  plotva: { category: "мелкая", fightPower: 0.68, resistance: 0.72 },
  okun: { category: "мелкая", fightPower: 0.95, resistance: 0.9 },
  leshch: { category: "средняя", fightPower: 1.05, resistance: 1.05 },
  shchuka: { category: "крупная", fightPower: 1.3, resistance: 1.22 },
  karp: { category: "крупная", fightPower: 1.2, resistance: 1.18 },
  arapaima: { category: "трофейная", fightPower: 1.55, resistance: 1.5 },
  tuna: { category: "трофейная", fightPower: 1.5, resistance: 1.42 },
  marlin: { category: "трофейная", fightPower: 1.7, resistance: 1.65 },
  beluga: { category: "трофейная", fightPower: 1.65, resistance: 1.6 },
  manta: { category: "трофейная", fightPower: 1.75, resistance: 1.7 }
});

// Характеристики текущей снасти. Эти значения легко вынести в каталог катушек.
// rodPower усиливает подмотку и гасит рывки; reelPower ускоряет подмотку;
// pullReduction снижает долю сопротивления рыбы, передаваемую на леску.
export const ROD_FIGHT_CONFIG = Object.freeze({
  rod01: { rodPower: 0.82 },
  rod02: { rodPower: 0.9 },
  rod03: { rodPower: 0.98 },
  rod04: { rodPower: 1.05 },
  rod05: { rodPower: 1.12 },
  rod06: { rodPower: 1.2 },
  rod07: { rodPower: 1.28 },
  rod08: { rodPower: 1.36 },
  rod09: { rodPower: 1.45 },
  rod10: { rodPower: 1.55 },
  rod11: { rodPower: 1.66 },
  rod12: { rodPower: 1.78 }
});
export const REEL_FIGHT_CONFIG = Object.freeze({
  default: { reelPower: 1, pullReduction: 0.08 }
});

export function calculateFightForces(fish = {}, rod = {}, reel = {}, config = FISH_FIGHT_CONFIG) {
  const weight = Math.max(0.05, Number(fish.weightKg) || 0.6);
  const profile = FISH_FIGHT_PROFILES[fish.id] || {};
  const weightFactor = clamp(
    Math.pow(weight / config.referenceWeightKg, config.weightExponent),
    config.minWeightFactor,
    config.maxWeightFactor
  );
  const fishResistance = weightFactor * (Number(fish.resistance) || profile.resistance || 1);
  const fishPower = Number(fish.fightPower) || profile.fightPower || 1;
  const category = profile.category || (weight < 1 ? "мелкая" : weight < 5 ? "средняя" : weight < 25 ? "крупная" : "трофейная");
  const rodPower = Math.max(0.5, Number(rod.rodPower) || 1);
  const reelPower = Math.max(0.5, Number(reel.reelPower) || 1);
  const pullReduction = clamp(Number(reel.pullReduction) || 0, 0, 0.8);
  const effectiveResistance = fishResistance / (rodPower * (1 + pullReduction * 1.8));
  const effectivePullPower = config.basePullPower * fishPower * weightFactor / (1 + rodPower * 0.42 + pullReduction * 2);
  const retrieveSpeed = config.baseReelSpeed * rodPower * reelPower / Math.max(0.65, fishResistance);
  const transmittedForce = fishPower * weightFactor / (1 + rodPower * 0.65 + pullReduction * 2.4);
  return { category, weightFactor, fishResistance, effectiveResistance, effectivePullPower, retrieveSpeed, transmittedForce, rodPower, reelPower, pullReduction };
}


// Одна шкала опасности и отдельная дистанция до берега.
export const REELING_INPUT_CONFIG = Object.freeze({
  tapDuration: 0.24,
  dangerCooling: 24,
  baseDangerGain: 5.5,
  struggleDangerGain: 7.5,
  baseShoreSpeed: 15,
  struggleIntervalMin: 1.7,
  struggleIntervalMax: 3.1,
  struggleDurationMin: 0.55,
  struggleDurationMax: 1.05,
  markerSmoothing: 10,
  dangerSmoothing: 8
});

export class ReelingMechanic {
  constructor(fishConfig = {}, tackleConfig = {}) {
    this.fish = {
      id: fishConfig.id || "", name: fishConfig.name ?? "Карась",
      weightKg: Math.max(0.05, Number(fishConfig.weightKg) || 0.6),
      fightPower: fishConfig.fightPower, resistance: fishConfig.resistance,
      struggleChance: fishConfig.struggleChance ?? FISH_FIGHT_CONFIG.struggleChance
    };
    this.tackle = { rod: tackleConfig.rod || {}, reel: tackleConfig.reel || REEL_FIGHT_CONFIG.default };
    this.forces = calculateFightForces(this.fish, this.tackle.rod, this.tackle.reel);
    this.state = "idle";
    this.isPulling = false;
    this.isStruggling = false;
    this.fightTime = 0;
    this.struggleTimer = 0;
    this.struggleCooldown = 0;
    this.struggleDirection = 1;
    this.distanceToShore = 0;
    this.dangerMeter = 50;
    this.fishMarkerX = 50;
    this.markerPhase = 0;
    this.lineStress = 0;
    this.lastPressTime = null;
    this.tapCadence = 0.5;
    this.overPacing = 0;
    this.scheduleNextStruggle();
  }
  scheduleNextStruggle() {
    const weight = clamp(this.forces.weightFactor, 0.45, 8);
    const random = Math.max(0, Math.min(1, Number(Math.random()) || 0));
    this.struggleCooldown = (1.6 + random * 1.3) / Math.sqrt(weight);
  }
  start() {
    this.state = "reeling";
    this.isPulling = false;
    this.isStruggling = false;
    this.fightTime = 0;
    this.struggleTimer = 0;
    this.scheduleNextStruggle();
    this.distanceToShore = 0;
    this.dangerMeter = 50;
    this.fishMarkerX = 50;
    this.markerPhase = 0;
    this.lineStress = 0;
    this.lastPressTime = null;
    this.tapCadence = 0.5;
    this.overPacing = 0;
  }
  setPulling(active) {
    // Kept for input compatibility; holding does not reel continuously.
    this.isPulling = Boolean(active) && this.state === "reeling";
  }
  getOptimalTapInterval() {
    return clamp(0.48 / Math.sqrt(this.forces.weightFactor), 0.16, 0.58);
  }
  press() {
    if (this.state !== "reeling") return;
    const now = this.fightTime;
    if (this.lastPressTime !== null) {
      const interval = Math.max(0.001, now - this.lastPressTime);
      const target = this.getOptimalTapInterval();
      const regularity = Math.exp(-Math.abs(interval - target) / Math.max(0.08, target * 0.85));
      this.tapCadence += (regularity - this.tapCadence) * 0.4;
      const tooFastLimit = target * 0.48;
      this.overPacing = interval < tooFastLimit
        ? clamp((tooFastLimit - interval) / tooFastLimit, 0, 1)
        : Math.max(0, this.overPacing * 0.3);
    }
    this.lastPressTime = now;

    const position = clamp(this.fishMarkerX, 0, 100);
    const weight = Math.max(0.45, this.forces.weightFactor);
    const rodAssist = clamp(this.forces.rodPower, 0.5, 1.9);
    if (position <= 58) {
      const quality = clamp(1 - Math.abs(position - 30) / 58, 0.12, 1);
      const cadence = 0.72 + this.tapCadence * 0.38;
      const gain = (3.2 + quality * 5.2) * cadence * rodAssist / Math.sqrt(weight);
      this.distanceToShore += gain;
      this.lineStress = Math.max(0, this.lineStress - 5 - quality * 7);
    } else if (position <= 80) {
      this.distanceToShore += 0.65 * rodAssist / Math.sqrt(weight);
      this.lineStress += (position - 58) * 0.16 + this.overPacing * 5;
    } else {
      this.distanceToShore -= 0.8 + (position - 80) * 0.035;
      this.lineStress += (position - 80) * 0.72 + this.overPacing * 8;
    }
    this.distanceToShore = clamp(this.distanceToShore, 0, 100);
    this.lineStress = clamp(this.lineStress, 0, 100);
    if (this.distanceToShore >= 100) this.state = "caught";
    else if (this.lineStress >= 100) this.state = "escaped";
  }
  update(dt) {
    if (this.state !== "reeling") return this.getSnapshot();
    const step = Math.max(0, Math.min(Number(dt) || 0, 0.1));
    if (!step) return this.getSnapshot();
    this.fightTime += step;
    this.overPacing = Math.max(0, this.overPacing - step * 1.5);
    const weight = clamp(this.forces.weightFactor, 0.45, 8);
    const resistance = clamp(this.forces.effectiveResistance, 0.45, 8);
    const fishPower = clamp(this.forces.transmittedForce, 0.35, 8);

    if (this.isStruggling) {
      this.struggleTimer -= step;
      if (this.struggleTimer <= 0) {
        this.isStruggling = false;
        this.scheduleNextStruggle();
      }
    } else {
      this.struggleCooldown -= step;
      if (this.struggleCooldown <= 0) {
        const chance = clamp(this.fish.struggleChance / FISH_FIGHT_CONFIG.struggleChance, 0, 2);
        if (Math.random() <= chance) {
          this.isStruggling = true;
          this.struggleDirection = Math.random() < 0.5 ? -1 : 1;
          this.struggleTimer = (0.55 + Math.random() * 0.7) * clamp(0.85 + weight * 0.1, 0.85, 1.6);
        } else this.scheduleNextStruggle();
      }
    }

    // The moving marker sweeps across one shared green-yellow-red timing gauge.
    const sweepSpeed = 2.0 + Math.sqrt(weight) * 0.38 + (this.isStruggling ? 1.35 : 0);
    this.markerPhase += step * sweepSpeed;
    const amplitude = clamp(34 + weight * 1.05, 34, 43);
    const surgeOffset = this.isStruggling ? this.struggleDirection * (7 + Math.min(8, weight * 0.8)) : 0;
    const target = clamp(50 + Math.sin(this.markerPhase) * amplitude + surgeOffset, 4, 96);
    const smoothing = 1 - Math.exp(-9 * step);
    this.fishMarkerX += (target - this.fishMarkerX) * smoothing;
    this.dangerMeter = this.fishMarkerX;

    // The fish slowly takes line back between well-timed PULL taps.
    const retreat = 0.38 + resistance * 0.22 + (this.isStruggling ? 1.1 + fishPower * 0.35 : 0);
    this.distanceToShore = clamp(this.distanceToShore - retreat * step, 0, 100);

    if (this.fishMarkerX > 84) this.lineStress += (this.fishMarkerX - 84) * 0.34 * step;
    else this.lineStress = Math.max(0, this.lineStress - (this.fishMarkerX < 60 ? 5.5 : 1.5) * step);
    this.lineStress = clamp(this.lineStress, 0, 100);

    if (this.lineStress >= 100) this.state = "escaped";
    else if (this.distanceToShore >= 100) this.state = "caught";
    return this.getSnapshot();
  }
  getSnapshot() {
    return {
      state: this.state, isPulling: this.isPulling, isStruggling: this.isStruggling,
      struggleDirection: this.struggleDirection,
      optimalTapInterval: this.getOptimalTapInterval(),
      tapCadence: this.tapCadence, overPacing: this.overPacing,
      distanceToShore: this.distanceToShore,
      dangerMeter: this.dangerMeter,
      fishMarkerX: this.fishMarkerX,
      lineStress: this.lineStress,
      overTension: this.fishMarkerX >= 82 || this.lineStress >= 78,
      fish: this.fish, forces: this.forces
    };
  }
}

export const FISHING_CONFIG = Object.freeze({
  background: { nativeScale: true, centerX: 0.5, centerY: 0.5 },
  rod: { anchorX: 0.57, anchorY: 0.98, lengthRatio: 0.44, baseAngle: -2.22, baseBend: 0.24, maxExtraBend: 0.35, castDuration: 0.42, castSwingAngle: 0.28 },
  lineAndFloat: { waterY: 0.63, castTargetX: 0.36, shoreTargetX: 0.49, shoreTargetY: 0.67, floatLerpSpeed: 14, lineLerpSpeed: 16 },
  reeling: { startProgress: 0.5, minProgress: 0, maxProgress: 1, progressLerpSpeed: 18, basePullPerTap: 0.075, minPullPerTap: 0.022, baseFishPullSpeed: 0.11, weightPullFactor: 0.032, maxFishPullSpeed: 0.55, calmDurationMin: 1.4, calmDurationMax: 2.8, surgeDurationMin: 0.75, surgeDurationMax: 1.45, baseSurgeMultiplier: 1.55, weightSurgeBonus: 0.08, maxSurgeMultiplier: 2.4 }
});

export class TapFishingController {
  constructor(fishConfig = {}, tackleConfig = {}) {
    this.fish = { id: fishConfig.id || "", name: fishConfig.name ?? "Карась", weightKg: Math.max(0.05, Number(fishConfig.weightKg) || 0.1) };
    const level = Math.max(1, Number(tackleConfig.rodLevel) || 1);
    this.rodPower = 1 + (level - 1) * 0.45 + Math.pow(Math.max(0, level - 1), 1.15) * 0.1;
    const weight = this.fish.weightKg;
    this.weightFactor = Math.sqrt(weight);
    this.holdPullSpeed = clamp(0.42 * this.rodPower / Math.sqrt(weight), 0.10, 0.68);
    this.tapPullAmount = clamp(0.075 * this.rodPower / (1 + weight * 0.22), 0.025, 0.13);
    this.runSpeed = clamp(0.34 + weight * 0.018, 0.34, 0.95);
    // A stronger rod also limits how quickly the fish can reclaim line.
    this.fishPullSpeed = clamp(this.runSpeed / (1 + (this.rodPower - 1) * 0.12), 0.18, 0.95);
    // Keep explicit names for the two forces used by balancing/tests.
    this.pullStep = this.tapPullAmount;
    this.state = "idle";
    this.progress = FISHING_CONFIG.reeling.startProgress;
    this.displayProgress = this.progress;
    this.isPulling = false;
    this.tapTimer = 0;
    this.isStruggling = false;
    this.struggleDirection = 1;
    this.phaseTimer = 1.8;
    this.surgeMultiplier = 1;
    this.markerPhase = 0;
  }
  start() {
    this.state = "reeling";
    this.progress = FISHING_CONFIG.reeling.startProgress;
    this.displayProgress = this.progress;
    this.isPulling = false;
    this.tapTimer = 0;
    this.isStruggling = false;
    this.markerPhase = 0;
    this.setNextPhase(false);
  }
  setPulling(active) {
    if (this.state === "reeling") this.isPulling = Boolean(active);
  }
  setNextPhase(surge) {
    const cfg = FISHING_CONFIG.reeling;
    this.isStruggling = surge;
    this.phaseTimer = randomRange(surge ? cfg.surgeDurationMin : cfg.calmDurationMin, surge ? cfg.surgeDurationMax : cfg.calmDurationMax);
    if (surge) {
      this.struggleDirection = Math.random() < 0.5 ? -1 : 1;
      this.surgeMultiplier = clamp(cfg.baseSurgeMultiplier + Math.min(this.fish.weightKg * cfg.weightSurgeBonus, 0.85), 1.2, cfg.maxSurgeMultiplier);
    } else this.surgeMultiplier = 1;
  }
  press() {
    if (this.state !== "reeling") return;
    // A short press is a distinct pull impulse; holding the pointer adds
    // continuous force on top of this initial smooth impulse.
    this.tapTimer = 0.26;
  }
  onPullTap() { this.press(); }
  checkOutcome() {
    this.progress = clamp(this.progress, 0, 1);
    if (this.progress >= 1) this.state = "caught";
    else if (this.progress <= 0) this.state = "escaped";
  }
  update(dt) {
    if (this.state !== "reeling") return this.getSnapshot();
    const step = Math.min(Math.max(Number(dt) || 0, 0), 0.05);
    if (!step) return this.getSnapshot();
    this.phaseTimer -= step;
    if (this.phaseTimer <= 0) this.setNextPhase(!this.isStruggling);

    const pulse = clamp(this.tapTimer / 0.26, 0, 1);
    const pulseEase = pulse * pulse * (3 - 2 * pulse);
    this.tapTimer = Math.max(0, this.tapTimer - step);
    const surge = this.isStruggling ? this.surgeMultiplier : 1;
    const fishRun = this.fishPullSpeed * surge * (this.isPulling ? 0.20 : 1);
    const continuousPull = this.isPulling ? this.holdPullSpeed : 0;
    const tapPull = pulseEase * this.tapPullAmount * 3.2;
    // When released, the fish takes line back quickly. Holding steadily
    // counters most of that run; short taps create separate, eased pulls.
    this.progress += (continuousPull + tapPull - fishRun) * step;
    this.checkOutcome();

    const smooth = 1 - Math.exp(-FISHING_CONFIG.reeling.progressLerpSpeed * step);
    this.displayProgress += (this.progress - this.displayProgress) * smooth;
    this.markerPhase += step * (this.isStruggling ? 10 + this.fish.weightKg * 1.8 : 2.2);
    return this.getSnapshot();
  }
  getSnapshot() {
    const dangerMeter = (1 - this.progress) * 100;
    const wobble = this.isStruggling ? Math.sin(this.markerPhase) * Math.min(8, 2 + this.fish.weightKg * 0.4) * this.struggleDirection : 0;
    return {
      state: this.state, isPulling: this.isPulling, isStruggling: this.isStruggling,
      struggleDirection: this.struggleDirection,
      distanceToShore: this.displayProgress * 100,
      dangerMeter,
      fishMarkerX: clamp((1 - this.displayProgress) * 100 + wobble, 0, 100),
      overTension: dangerMeter >= 85,
      progress: this.progress, displayProgress: this.displayProgress,
      fish: this.fish, forces: { rodPower: this.rodPower, holdPullSpeed: this.holdPullSpeed, pullStep: this.pullStep, runSpeed: this.runSpeed, fishPullSpeed: this.fishPullSpeed }
    };
  }
}

function randomRange(min, max) { return min + Math.random() * (max - min); }

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
