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
      weightKg: fishConfig.weightKg ?? 0.6, fightPower: fishConfig.fightPower,
      resistance: fishConfig.resistance,
      struggleChance: fishConfig.struggleChance ?? FISH_FIGHT_CONFIG.struggleChance,
      reelSpeed: fishConfig.reelSpeed
    };
    this.tackle = { rod: tackleConfig.rod || {}, reel: tackleConfig.reel || REEL_FIGHT_CONFIG.default };
    this.forces = calculateFightForces(this.fish, this.tackle.rod, this.tackle.reel);
    this.state = "idle";
    this.isPulling = false;
    this.isStruggling = false;
    this.fightTime = 0;
    this.struggleTimer = 0;
    this.struggleCooldown = 0;
    this.tapTimer = 0;
    this.lastPressTime = null;
    this.tapCadence = 0.55;
    this.overPacing = 0;
    this.struggleDirection = 1;
    this.distanceToShore = 0;
    this.dangerMeter = 8;
    this.fishMarkerX = 8;
    this.markerPhase = 0;
    this.scheduleNextStruggle();
  }
  scheduleNextStruggle() {
    const weight = clamp(this.forces.weightFactor, 0.45, 8);
    const random = Math.max(0, Math.min(1, Number(Math.random()) || 0));
    this.struggleCooldown = (REELING_INPUT_CONFIG.struggleIntervalMin +
      random * (REELING_INPUT_CONFIG.struggleIntervalMax - REELING_INPUT_CONFIG.struggleIntervalMin)) /
      Math.sqrt(weight);
  }
  start() {
    this.state = "reeling";
    this.isPulling = false;
    this.isStruggling = false;
    this.fightTime = 0;
    this.struggleTimer = 0;
    this.scheduleNextStruggle();
    this.tapTimer = 0;
    this.lastPressTime = null;
    this.tapCadence = 0.55;
    this.overPacing = 0;
    this.struggleDirection = 1;
    this.distanceToShore = 0;
    this.dangerMeter = 8;
    this.fishMarkerX = 8;
    this.markerPhase = 0;
  }
  setPulling(active) {
    if (this.state === "reeling") this.isPulling = Boolean(active);
  }
  getOptimalTapInterval() {
    return clamp(0.42 / Math.sqrt(this.forces.weightFactor), 0.1, 0.42);
  }
  press() {
    if (this.state !== "reeling") return;
    const now = this.fightTime;
    if (this.lastPressTime !== null) {
      const interval = Math.max(0.001, now - this.lastPressTime);
      const target = this.getOptimalTapInterval();
      const regularity = Math.exp(-Math.abs(interval - target) / Math.max(0.07, target * 0.8));
      this.tapCadence += (regularity - this.tapCadence) * 0.42;
      const tooFastLimit = target * 0.58;
      this.overPacing = interval < tooFastLimit
        ? clamp((tooFastLimit - interval) / tooFastLimit, 0, 1)
        : Math.max(0, this.overPacing * 0.35);
    } else {
      this.tapCadence = 0.55;
    }
    this.lastPressTime = now;
    this.tapTimer = REELING_INPUT_CONFIG.tapDuration;
  }
  update(dt) {
    if (this.state !== "reeling") return this.getSnapshot();
    const step = Math.max(0, Math.min(Number(dt) || 0, 0.1));
    if (step <= 0) return this.getSnapshot();

    this.fightTime += step;
    const weight = clamp(this.forces.weightFactor, 0.45, 8);
    const tapRatio = clamp(this.tapTimer / REELING_INPUT_CONFIG.tapDuration, 0, 1);
    const tapDrive = tapRatio * tapRatio * (3 - 2 * tapRatio);
    const tapActive = tapDrive > 0.015;
    this.tapTimer = Math.max(0, this.tapTimer - step);
    this.overPacing = Math.max(0, this.overPacing - step * 1.1);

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
          const durationRandom = Math.max(0, Math.min(1, Number(Math.random()) || 0));
          this.struggleTimer = (REELING_INPUT_CONFIG.struggleDurationMin +
            durationRandom * (REELING_INPUT_CONFIG.struggleDurationMax - REELING_INPUT_CONFIG.struggleDurationMin)) *
            clamp(0.8 + weight * 0.12, 0.8, 1.65);
          this.struggleDirection = Math.random() < 0.5 ? -1 : 1;
        } else {
          this.scheduleNextStruggle();
        }
      }
    }

    const active = this.isPulling || tapActive;
    const inputPower = this.isPulling ? 0.72 : tapDrive;
    const cadenceBonus = tapActive ? 0.78 + this.tapCadence * 0.48 : 0.72;
    const resistance = clamp(this.forces.effectiveResistance, 0.45, 8);
    const rodAssist = clamp(this.forces.rodPower, 0.5, 1.9);
    const fishPower = clamp(this.forces.transmittedForce, 0.35, 8);

    if (active) {
      const pullRate = (this.fish.reelSpeed ?? REELING_INPUT_CONFIG.baseShoreSpeed) *
        inputPower * cadenceBonus * rodAssist / Math.sqrt(weight);
      const surgeResistance = this.isStruggling ? 0.62 + weight * 0.035 : 0;
      this.distanceToShore += (pullRate - surgeResistance) * step;

      const steadyLoad = REELING_INPUT_CONFIG.baseDangerGain +
        fishPower * 2.2 + resistance * 1.1;
      const struggleLoad = this.isStruggling
        ? REELING_INPUT_CONFIG.struggleDangerGain + fishPower * 3.2 + resistance * 1.8
        : 0;
      this.dangerMeter += (steadyLoad * inputPower * cadenceBonus +
        struggleLoad + this.overPacing * (this.isStruggling ? 13 : 3)) * step;
    } else {
      this.dangerMeter -= REELING_INPUT_CONFIG.dangerCooling * step;
      // Slack line lets the fish reclaim distance even between its strong runs.
      // Heavier fish reclaim it faster; a surge makes the retreat noticeably stronger.
      const retreatSpeed = 1.35 + resistance * 1.15;
      this.distanceToShore -= retreatSpeed * (this.isStruggling ? 2.15 : 1) * step;
    }

    if (this.isStruggling) {
      this.markerPhase += step * (10 + weight * 1.8);
      this.dangerMeter += (2.2 + fishPower * 1.4) * step;
    } else {
      this.markerPhase *= Math.exp(-5 * step);
    }
    this.dangerMeter = clamp(this.dangerMeter, 0, 100);
    this.distanceToShore = clamp(this.distanceToShore, 0, 100);
    const markerSwing = this.isStruggling
      ? Math.sin(this.markerPhase) * Math.min(18, 5 + weight * 1.8) * this.struggleDirection
      : 0;
    this.fishMarkerX = clamp(this.dangerMeter + markerSwing, 0, 100);

    if (this.dangerMeter >= 100) {
      this.state = "escaped";
      this.isPulling = false;
      this.tapTimer = 0;
    } else if (this.distanceToShore >= 100) {
      this.state = "caught";
      this.isPulling = false;
      this.tapTimer = 0;
    }
    return this.getSnapshot();
  }
  getSnapshot() {
    return {
      state: this.state,
      isPulling: this.isPulling,
      isStruggling: this.isStruggling,
      struggleDirection: this.struggleDirection,
      optimalTapInterval: this.getOptimalTapInterval(),
      tapCadence: this.tapCadence,
      overPacing: this.overPacing,
      distanceToShore: this.distanceToShore,
      dangerMeter: this.dangerMeter,
      fishMarkerX: this.fishMarkerX,
      overTension: this.dangerMeter >= FISH_FIGHT_CONFIG.overTensionThreshold,
      fish: this.fish,
      forces: this.forces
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
