// Background fitting and scene layout controls.
export const BACKGROUND_CONFIG = Object.freeze({
  fit: "native",        // Draw the source image at naturalWidth × naturalHeight (1:1).
  scale: 1,             // Never scale, stretch, cover, contain, or crop the source artwork.
  position: "center",   // Center the unscaled image in the scene viewport.
  repeat: "no-repeat"   // Leave the surrounding scene background visible outside the image.
});

// Fishing-scene tuning. Coordinates are normalized to the current viewport.
// Rod placement: tune these four values to move, scale and rotate the rod.
// Screen-space fishing equipment layout. Adjust these values to tune the scene.
// First-person fishing layout. All screen coordinates are normalized (0..1).
export const ROD_ANCHOR_X = 0.56;           // Handle emerges above the lower control panel.
export const ROD_ANCHOR_Y = 0.96;
export const ROD_TIP_X = 0.50;             // Tip rests above the water, slightly left of the handle.
export const ROD_TIP_Y = 0.57;
export const ROD_SPRITE_ORIENTATION_DEG = -2.5; // Fine rotation for the guide-ring side.
export const ROD_IDLE_BEND_X = 0.018;       // Visible natural bow toward the left.
export const ROD_IDLE_BEND_Y = 0.018;       // Natural bow slightly down toward water.
export const ROD_LOAD_BEND_X = 0.045;       // Stronger leftward flex under load.
export const ROD_LOAD_BEND_Y = 0.052;       // Stronger downward flex under load.
export const ROD_CURVE_POWER = 2.15;        // Flex increases toward the thin tip.
export const ROD_ART_BUTT_X = 0.145;
export const ROD_ART_BUTT_Y = 0.875;
export const ROD_ART_TIP_X = 0.865;
export const ROD_ART_TIP_Y = 0.115;
export const LINE_LENGTH_RATIO = 0.135;     // Short hanging line: 13.5% of screen height.
export const LINE_RETRIEVE_SHORE_X = 0.565;
export const LINE_RETRIEVE_SHORE_Y = 0.82;
export const LINE_RETRIEVE_EASE = 1.0;
export const LINE_RETRIEVE_SMOOTH_RATE = 3.8; // Visual follow speed; gameplay progress is unchanged.
export const LINE_RETRIEVE_SHORE_DIRECTION_X = LINE_RETRIEVE_SHORE_X;
export const LINE_RETRIEVE_SHORE_DIRECTION_Y = LINE_RETRIEVE_SHORE_Y;
export const CAST_DURATION_MS = 760;
export const CAST_SWING_ANGLE_DEG = -7.5; // Small forward/upward swing around the fixed handle.
export const CAST_RETURN_POWER = 1.0; // 1 = smooth sine return to the original pose.
export const FIGHT_GAUGE_POSITION = Object.freeze({ top: 0.835, width: 0.78 });

export const CATCH_SPLASH_CONFIG = Object.freeze({ durationMs: 760, rings: 3, particles: 9, maxRadius: 46, verticalStretch: 0.28, color: "rgba(232,248,244,.9)" });

export const FISHING_SCENE_CONFIG = Object.freeze({
  waterBounds: Object.freeze({ left: 0.035, right: 0.965, top: 0.515, bottom: 0.985 }),
  // Rod artwork is scaled to stay inside the visible water frame on portrait and landscape screens.
  rod: Object.freeze({
    sourceAngle: Math.atan2(ROD_ART_TIP_Y - ROD_ART_BUTT_Y, ROD_ART_TIP_X - ROD_ART_BUTT_X)
  }),
  // Compact leader: distance is the smaller of these viewport-relative limits.
  line: Object.freeze({ lengthRatio: LINE_LENGTH_RATIO, tensionSag: 0.018, castArc: 0.10 }),
  // Small, crisp float; all dimensions are scaled together.
  float: Object.freeze({ scale: 0.40, bodyWidth: 1.5, stemHeight: 2.5 }),
  ripples: Object.freeze({ idlePeriod: 1850, bitePeriod: 560, retrievePeriod: 690, idleRadius: 17, biteRadius: 25, retrieveRadius: 29, idleAlpha: 0.16, biteAlpha: 0.34, retrieveAlpha: 0.30 })
});

export function rodBendTarget(state, progress = 1, holding = false) {
  if (state === "bite") return 0.58;
  if (state !== "reeling") return 0;
  const pull = 1 - Math.max(0, Math.min(1, progress));
  return holding ? 0.28 + pull * 0.72 : 0.12 + pull * 0.18;
}
export function rodBendFromFilteredLoad(state, bendDrive, filteredTension) {
  const drive = Math.max(0, Number(bendDrive) || 0);
  const tension = clamp01(filteredTension);
  const loadFactor = state === "reeling" || state === "hookset" ? 0.62 + tension * 0.72 : 1;
  return Math.min(1.35, drive * loadFactor);
}

const clamp01 = value => Math.max(0, Math.min(1, Number(value) || 0));
export function castProgressAt(time, startedAt = 0) {
  return clamp01((Number(time) - Number(startedAt)) / CAST_DURATION_MS);
}
export function sceneTensionTarget(state, externalTension, holding = false, biteWave = 0) {
  // Fish-provided tension belongs only to an active retrieve. Never let the
  // previous fish's load leak into waiting, bite, hookset, or idle visuals.
  if (state === "reeling" && Number.isFinite(externalTension)) return clamp01(externalTension);
  if (state === "reeling") return holding ? 1 : 0.42;
  if (state === "hookset") return 1;
  if (state === "bite") return 0.82 + clamp01(biteWave) * 0.16;
  if (state === "waiting") return 0.12;
  return 0;
}
export function smoothSceneValue(current, target, deltaSeconds, rate) {
  const dt = Math.max(0, Math.min(0.1, Number(deltaSeconds) || 0));
  const speed = Math.max(0, Number(rate) || 0);
  const from = Number.isFinite(current) ? current : 0;
  const to = Number.isFinite(target) ? target : from;
  return from + (to - from) * (1 - Math.exp(-dt * speed));
}
export function rodRenderStripCount(viewportWidth) {
  // Scale the curved-rod tessellation to the viewport: enough slices to keep
  // the silhouette smooth, without spending 220 draw calls on every frame.
  const width = Math.max(1, Number(viewportWidth) || 800);
  return Math.max(128, Math.min(176, Math.round(width * 0.18)));
}

export function retrieveLineProgress(progress) {
  // visualReelProgress is already low-pass filtered frame by frame.
  // Applying a second smoothstep here adds unnecessary lag to the line endpoint.
  return clamp01(progress) * LINE_RETRIEVE_EASE;
}

// Cast animation is a rigid-body swing around the stationary handle.
// No scale, length, or cast-specific bend is applied to the rod artwork.
export function castRodMotion(progress) {
  const t = clamp01(progress);
  // Return a canonical positive zero at both endpoints for a stable neutral pose.
  if (t === 0 || t === 1) return { angle: 0 };
  const swing = Math.pow(Math.sin(Math.PI * t), CAST_RETURN_POWER);
  return { angle: CAST_SWING_ANGLE_DEG * Math.PI / 180 * swing };
}

export class FishingScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.time = 0;
    const weatherDate = new Date();
    this.weather = ["clear", "cloudy", "rain"][(weatherDate.getDate() + weatherDate.getMonth()) % 3];
    this.state = "idle";
    this.rodId = "rod01";
    this.rodImage = new Image();
    this.rodCanvas = null;
    this.rodAlignedMeta = null;
    this.rodImage.decoding = "async";
    this.rodImage.onload = () => this.prepareRodArtwork(this.rodImage);
    this.rodImage.src = "./assets/rods/rod-01.png";
    this.locationId = "kamysh";
    this.castStarted = 0;
    this.bend = 0;
    this.visualBendDrive = 0;
    this.lineVisible = false;
    this.floatVisible = false;
    this.floatDip = 0;
    this.floatSink = 0;
    this.floatSway = 0;
    this.lineTension = 0;
    this.visualReelProgress = 0;
    this.visualTension = 0;
    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = this.width + "px";
    this.canvas.style.height = this.height + "px";
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const gauge = document.getElementById("gaugeWrap");
    if (gauge) {
      gauge.style.left = "50%";
      gauge.style.top = (this.height * FIGHT_GAUGE_POSITION.top) + "px";
      gauge.style.bottom = "auto";
      gauge.style.width = Math.min(this.width * FIGHT_GAUGE_POSITION.width, 420) + "px";
      gauge.style.transform = "translateX(-50%)";
    }
  }

  resetForLocation() {
    this.state="idle";this.bend=0;this.visualBendDrive=0;this.lineVisible=false;this.floatVisible=false;
    this.floatDip=0;this.floatSink=0;this.floatSway=0;this.lineTension=0;
    this.visualReelProgress=0;this.visualTension=0;
    this.externalTension=0;this.reelProgress=0;this.castStarted=0;this.castTarget=null;
    this.catchSplash=null;
  }

  setLocation(locationId) {
    const profiles = {
      kamysh: "kamysh", calm_corner: "forest", forest: "forest", lazy_river: "forest",
      mississippi: "forest", nile: "amazon", mekong: "amazon", amazon: "amazon",
      fjord: "ocean", paradise_beach: "ocean", lost_world_2: "ocean",
      small_lake: "mountain", lost_world_1: "mountain", sturgeon_land: "mountain"
    };
    this.resetForLocation();
    this.locationId = profiles[locationId] || "kamysh";
  }

  prepareRodArtwork(image, setActive = true) {
    if (!image || !image.naturalWidth || !image.naturalHeight) return;
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, 0, 0);
    const width = canvas.width, height = canvas.height;
    const pixels = ctx.getImageData(0, 0, width, height);
    const data = pixels.data;
    const corners = [0, (width - 1) * 4, (height - 1) * width * 4, (height * width - 1) * 4];
    const bg = [0, 1, 2].map(channel => corners.reduce((sum, offset) => sum + data[offset + channel], 0) / corners.length);
    const cornerSpread = Math.max(...corners.map(offset => Math.hypot(data[offset] - bg[0], data[offset + 1] - bg[1], data[offset + 2] - bg[2])));

    // Knock out the sampled studio background everywhere, not just at the outer edge.
    // This also clears white islands trapped inside rod rings, guides and narrow gaps.
    if (cornerSpread < 64) {
      for (let p = 0; p < data.length; p += 4) {
        const distance = Math.hypot(data[p] - bg[0], data[p + 1] - bg[1], data[p + 2] - bg[2]);
        if (distance >= 78) continue;
        const matte = Math.max(0, Math.min(1, (distance - 18) / 60));
        const alpha = (data[p + 3] / 255) * matte;
        if (alpha < 0.035) {
          data[p + 3] = 0;
          continue;
        }
        // Remove the white matte from partially covered edge pixels to prevent halos.
        for (let channel = 0; channel < 3; channel++) {
          const foreground = (data[p + channel] - bg[channel] * (1 - alpha)) / alpha;
          data[p + channel] = Math.max(0, Math.min(255, Math.round(foreground)));
        }
        data[p + 3] = Math.round(alpha * 255);
      }
      ctx.putImageData(pixels, 0, 0);
    }

    // Remove the rope and hook baked into the source illustration; the live line and float are drawn separately.
    const cleaned = ctx.getImageData(0, 0, width, height);
    const axisX = ROD_ART_TIP_X - ROD_ART_BUTT_X, axisY = ROD_ART_TIP_Y - ROD_ART_BUTT_Y;
    const axisLength2 = axisX * axisX + axisY * axisY;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const nx = x / width, ny = y / height;
      const t = Math.max(0, Math.min(1, ((nx - ROD_ART_BUTT_X) * axisX + (ny - ROD_ART_BUTT_Y) * axisY) / axisLength2));
      const distance = Math.hypot(nx - (ROD_ART_BUTT_X + axisX * t), ny - (ROD_ART_BUTT_Y + axisY * t));
      const allowed = 0.067 * (0.62 + 0.38 * Math.sin(Math.PI * t));
      if (distance > allowed) cleaned.data[(y * width + x) * 4 + 3] = 0;
    }
    ctx.putImageData(cleaned, 0, 0);
    // Tight alpha bounds with a small transparent safety margin around the silhouette.
    const finalPixels = ctx.getImageData(0, 0, width, height).data;
    let minX = width, minY = height, maxX = -1, maxY = -1;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      if (finalPixels[(y * width + x) * 4 + 3] > 18) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    let resultCanvas = canvas;
    if (maxX >= minX && maxY >= minY) {
      const pad = Math.max(3, Math.round(Math.min(width, height) * 0.006));
      minX = Math.max(0, minX - pad);
      minY = Math.max(0, minY - pad);
      maxX = Math.min(width - 1, maxX + pad);
      maxY = Math.min(height - 1, maxY + pad);
      resultCanvas = document.createElement("canvas");
      resultCanvas.width = maxX - minX + 1;
      resultCanvas.height = maxY - minY + 1;
      const resultCtx = resultCanvas.getContext("2d");
      resultCtx.imageSmoothingEnabled = true;
      resultCtx.imageSmoothingQuality = "high";
      resultCtx.drawImage(canvas, minX, minY, resultCanvas.width, resultCanvas.height, 0, 0, resultCanvas.width, resultCanvas.height);
    }
    const cropX = maxX >= minX ? minX : 0;
    const cropY = maxY >= minY ? minY : 0;
    // Align each source illustration to its actual butt-to-tip axis before
    // bending. This makes the strips true cross-sections of the blank.
    const sourceButtX = ROD_ART_BUTT_X * width - cropX;
    const sourceButtY = ROD_ART_BUTT_Y * height - cropY;
    const axisDX = (ROD_ART_TIP_X - ROD_ART_BUTT_X) * width;
    const axisDY = (ROD_ART_TIP_Y - ROD_ART_BUTT_Y) * height;
    const sourceLength = Math.hypot(axisDX, axisDY);
    const sourceAngle = Math.atan2(axisDY, axisDX);
    const diagonal = Math.ceil(Math.hypot(resultCanvas.width, resultCanvas.height));
    const aligned = document.createElement("canvas");
    aligned.width = diagonal * 2 + 16;
    aligned.height = diagonal * 2 + 16;
    const alignedCtx = aligned.getContext("2d");
    alignedCtx.imageSmoothingEnabled = true;
    alignedCtx.imageSmoothingQuality = "high";
    const alignedButtX = aligned.width / 2;
    const alignedButtY = aligned.height / 2;
    alignedCtx.translate(alignedButtX, alignedButtY);
    alignedCtx.rotate(-sourceAngle);
    alignedCtx.drawImage(resultCanvas, -sourceButtX, -sourceButtY);

    const alignedPixels = alignedCtx.getImageData(0, 0, aligned.width, aligned.height).data;
    let ax0 = aligned.width, ay0 = aligned.height, ax1 = -1, ay1 = -1;
    for (let y = 0; y < aligned.height; y++) for (let x = 0; x < aligned.width; x++) {
      if (alignedPixels[(y * aligned.width + x) * 4 + 3] > 18) {
        if (x < ax0) ax0 = x;
        if (x > ax1) ax1 = x;
        if (y < ay0) ay0 = y;
        if (y > ay1) ay1 = y;
      }
    }
    let finalArtwork = aligned;
    if (ax1 >= ax0 && ay1 >= ay0) {
      const alignedPad = Math.max(2, Math.round(Math.min(aligned.width, aligned.height) * 0.001));
      ax0 = Math.max(0, ax0 - alignedPad);
      ay0 = Math.max(0, ay0 - alignedPad);
      ax1 = Math.min(aligned.width - 1, ax1 + alignedPad);
      ay1 = Math.min(aligned.height - 1, ay1 + alignedPad);
      finalArtwork = document.createElement("canvas");
      finalArtwork.width = ax1 - ax0 + 1;
      finalArtwork.height = ay1 - ay0 + 1;
      const finalCtx = finalArtwork.getContext("2d");
      finalCtx.imageSmoothingEnabled = true;
      finalCtx.imageSmoothingQuality = "high";
      finalCtx.drawImage(aligned, ax0, ay0, finalArtwork.width, finalArtwork.height, 0, 0, finalArtwork.width, finalArtwork.height);
    }
    if (setActive) {
      this.rodCanvas = finalArtwork;
      this.rodAlignedMeta = { buttX: alignedButtX - ax0, buttY: alignedButtY - ay0, sourceLength };
    }
    return finalArtwork;
  }
  setRod(rodId) {
    this.rodId = /^rod(0[1-9]|1[0-2])$/.test(rodId) ? rodId : "rod01";
    this.rodCanvas = null;
    this.rodAlignedMeta = null;
    const fileNumber = this.rodId.slice(3);
    const image = new Image();
    image.decoding = "async";
    image.onload = () => { this.rodImage = image; this.prepareRodArtwork(image); };
    image.src = "./assets/rods/rod-" + fileNumber + ".png";
    this.floatVisible = ["waiting", "bite", "hookset", "reeling"].includes(this.state);
  }

  setState(state) {
    this.state = state;
    if (state === "casting") {
      this.castStarted = performance.now();
      const tip=this.getRodTip();
      this.castTarget={x:tip.x-this.width*.018,y:tip.y+this.height*LINE_LENGTH_RATIO};
    }
    if (state === "hookset") this.visualTension = Math.max(this.visualTension, .85);
    this.lineVisible = ["waiting", "bite", "hookset", "reeling"].includes(state);
    this.floatVisible = ["waiting", "bite", "hookset", "reeling"].includes(state);
  }

  update(dt, time, progress = 1, holding = false) {
    this.time = time;
    const step = Math.max(0, Math.min(0.1, Number(dt) || 0));
    const biteWave = (Math.sin(time / 118) + 1) / 2;
    const tensionTarget = sceneTensionTarget(this.state, this.externalTension, holding, biteWave);

    // Visual values deliberately lag behind the gameplay values. This keeps
    // the rod, line and float moving continuously without changing catch logic.
    const retrieving = this.state === "reeling" || this.state === "hookset";
    this.visualReelProgress = smoothSceneValue(
      this.visualReelProgress,
      retrieving ? clamp01(this.reelProgress) : 0,
      step,
      retrieving ? LINE_RETRIEVE_SMOOTH_RATE : 5.2
    );
    this.visualTension = smoothSceneValue(this.visualTension, tensionTarget, step, 4.6);
    // The line and rod must react to the same filtered fish load; separate
    // easing rates made the line tighten before the rod visibly bent.
    this.lineTension = this.visualTension;

    const fishLoad = this.visualTension;
    const bendDriveTarget = this.state === "bite" ? 0.48 + biteWave * 0.22
      : this.state === "hookset" ? 0.62
        : this.state === "reeling" ? rodBendTarget(this.state, progress, holding)
          : 0;
    // Smooth the player's pull separately, then apply the already-filtered
    // fish load once. This avoids filtering the same tension twice, which
    // made the rod visibly lag behind the line.
    this.visualBendDrive = smoothSceneValue(this.visualBendDrive, bendDriveTarget, step,
      this.state === "bite" ? 8.5 : this.state === "reeling" || this.state === "hookset" ? 4.6 : 4.0);
    this.bend = rodBendFromFilteredLoad(this.state, this.visualBendDrive, fishLoad);

    const swayWave = Math.sin(time / 760) * 1.7 + Math.sin(time / 1270) * 0.8;
    this.floatDip = this.state === "bite" ? 0.55 + biteWave * 1.8 : 0;
    const sinkTarget = this.state === "reeling" ? (holding ? this.height * 0.075 : this.height * 0.025)
      : this.state === "hookset" ? this.height * 0.035 : 0;
    this.floatSink = smoothSceneValue(this.floatSink, sinkTarget, step, holding ? 3.8 : 2.4);
    this.floatSway = this.state === "waiting" ? swayWave : this.state === "bite" ? swayWave * 0.18 : 0;
  }

  draw() {
    const c = this.ctx;
    c.clearRect(0, 0, this.width, this.height);
    // Keep the uploaded landscape untouched; draw only fishing equipment.
    this.drawRod();
    this.drawFishingLine();
    this.drawCatchSplash();
    if (this.rodId !== "spinning" && this.rodId !== "sea" && this.floatVisible && ["waiting","bite","hookset","reeling"].includes(this.state)) this.drawFloat();
    if ((this.rodId === "spinning" || this.rodId === "sea") && (this.lineVisible || this.state === "casting")) this.drawTerminalTackle();
  }

  drawTerminalTackle() {
    const c = this.ctx, w = this.width, h = this.height;
    const castProgress = this.state === "casting" ? Math.min(1, Math.max(0, (this.time - this.castStarted) / CAST_DURATION_MS)) : 1;
    const ease = castProgress * castProgress * (3 - 2 * castProgress);
    const x = this.state === "casting"
      ? w * (0.475 + (0.685 - 0.475) * ease)
      : this.state === "reeling" ? w * 0.625 : w * 0.685 + this.floatSway;
    const y = this.state === "casting"
      ? h * (0.535 + (0.588 - 0.535) * ease - Math.sin(castProgress * Math.PI) * 0.12)
      : this.state === "reeling" ? h * 0.705 : h * 0.588 + this.floatDip * 0.028;
    c.save();
    c.translate(x, y);
    if (this.rodId === "spinning") {
      // A small reflective spoon lure that gently rolls during the retrieve.
      c.rotate(Math.sin(this.time / 155) * 0.22 + (this.state === "reeling" ? -0.18 : 0));
      c.shadowColor = "rgba(0,0,0,.45)";
      c.shadowBlur = 4;
      const metal = c.createLinearGradient(-4, -9, 4, 9);
      metal.addColorStop(0, "#eff8f2");
      metal.addColorStop(0.45, "#6c9da0");
      metal.addColorStop(1, "#d5e8dc");
      c.fillStyle = metal;
      c.strokeStyle = "#e7f1e7";
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(0, -10);
      c.quadraticCurveTo(7, -3, 2, 7);
      c.quadraticCurveTo(-1, 11, -4, 5);
      c.quadraticCurveTo(-7, -3, 0, -10);
      c.fill();
      c.stroke();
      c.shadowBlur = 0;
      c.strokeStyle = "#d9d4b9";
      c.lineWidth = 1.2;
      c.beginPath();
      c.arc(0, -10, 2.2, Math.PI, 0);
      c.moveTo(0, 8);
      c.lineTo(0, 12);
      c.lineTo(-3, 15);
      c.moveTo(0, 12);
      c.lineTo(3, 15);
      c.stroke();
    } else {
      // Sea rig: a compact sinker with two short leaders, never a float.
      c.strokeStyle = "rgba(235,239,229,.9)";
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(0, -2);
      c.lineTo(-7, 5);
      c.moveTo(0, 1);
      c.lineTo(7, 8);
      c.stroke();
      c.fillStyle = "#9eabb0";
      c.strokeStyle = "#e0e7e7";
      c.beginPath();
      c.ellipse(0, 0, 3.2, 6, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.strokeStyle = "#e9dfc5";
      c.beginPath();
      c.moveTo(-7, 5); c.lineTo(-9, 8); c.lineTo(-6, 10);
      c.moveTo(7, 8); c.lineTo(9, 11); c.lineTo(6, 13);
      c.stroke();
    }
    c.restore();
  }

  drawWaterLight() {
    const c = this.ctx, w = this.width, h = this.height;
    c.save();
    for (let i = 0; i < 13; i++) {
      const x = (i * 113 + this.time * (0.012 + (i % 3) * 0.004)) % (w + 100) - 50;
      const y = h * (0.555 + (i % 6) * 0.052);
      const length = 20 + (i % 4) * 12;
      c.globalAlpha = 0.07 + (Math.sin(this.time / 650 + i) + 1) * 0.035;
      c.strokeStyle = this.locationId === "ocean" ? "#c8e8f0" : this.locationId === "amazon" ? "#b5d99b" : i % 3 === 0 ? "#f2dfb7" : "#d7e5d2";
      c.lineWidth = i % 4 === 0 ? 1.8 : 1;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + length * 0.45, y - 1.8, x + length, y);
      c.stroke();
    }
    // Each location has its own water movement: current, alpine shimmer, or ocean swell.
    if (this.locationId === "ocean") {
      for (let i = 0; i < 7; i++) {
        const y = h * (0.59 + i * 0.055);
        const drift = (this.time * (0.018 + i * 0.002)) % (w + 180);
        c.globalAlpha = 0.12 + (i % 3) * 0.035;
        c.strokeStyle = i % 2 ? "#c9eaf0" : "#f4edda";
        c.lineWidth = 1.4 + (i % 2) * 0.6;
        c.beginPath();
        c.moveTo(drift - 180, y);
        c.bezierCurveTo(drift - 95, y - 8, drift - 25, y + 8, drift + 55, y);
        c.bezierCurveTo(drift + 110, y - 5, drift + 145, y + 3, drift + 180, y);
        c.stroke();
      }
    } else if (this.locationId === "forest") {
      for (let i = 0; i < 8; i++) {
        const y = h * (0.62 + i * 0.045);
        const x = (this.time * (0.025 + i * 0.002) + i * 173) % (w + 100) - 50;
        c.globalAlpha = 0.12 + (i % 3) * 0.025;
        c.strokeStyle = "#d1e7d0";
        c.lineWidth = 1.2;
        c.beginPath();
        c.moveTo(x - 38, y - 5);
        c.quadraticCurveTo(x, y + 5, x + 44, y);
        c.stroke();
      }
    } else if (this.locationId === "mountain") {
      for (let i = 0; i < 10; i++) {
        const x = (i * 127 + this.time * (0.01 + (i % 3) * 0.004)) % (w + 40) - 20;
        const y = h * (0.58 + (i % 6) * 0.06);
        const shimmer = (Math.sin(this.time / 310 + i * 2) + 1) / 2;
        c.globalAlpha = 0.08 + shimmer * 0.17;
        c.fillStyle = "#e3f4f0";
        c.beginPath();
        c.ellipse(x, y, 2 + shimmer * 5, 1, -0.08, 0, Math.PI * 2);
        c.fill();
      }
    } else if (this.locationId === "amazon") {
      for (let i = 0; i < 8; i++) {
        const x = (i * 161 + this.time * (0.014 + (i % 2) * 0.009)) % (w + 60) - 30;
        const y = h * (0.60 + (i % 5) * 0.07);
        c.globalAlpha = 0.12 + (Math.sin(this.time / 470 + i) + 1) * 0.055;
        c.strokeStyle = "#c4e0a2";
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(x - 13, y);
        c.quadraticCurveTo(x, y - 3, x + 16, y + 1);
        c.stroke();
      }
    }
    // Slow concentric ripples give the lake a little more life.
    for (let i = 0; i < 4; i++) {
      const phase = (this.time / (2100 + i * 260) + i * 0.27) % 1;
      const x = w * (0.24 + i * 0.19);
      const y = h * (0.64 + (i % 2) * 0.105);
      c.globalAlpha = (1 - phase) * 0.13;
      c.strokeStyle = this.locationId === "ocean" ? "#d6edf0" : "#d9e5cf";
      c.lineWidth = 1;
      c.beginPath();
      c.ellipse(x, y, 5 + phase * 34, 1.5 + phase * 5, 0, 0, Math.PI * 2);
      c.stroke();
    }
    // Tiny reflected highlights drift across the surface.
    for (let i = 0; i < 9; i++) {
      const x = (i * 149 + this.time * (0.008 + (i % 2) * 0.006)) % (w + 30) - 15;
      const y = h * (0.61 + (i % 5) * 0.064);
      c.globalAlpha = 0.09 + (Math.sin(this.time / 530 + i * 1.7) + 1) * 0.045;
      c.fillStyle = "#f0e7c9";
      c.beginPath();
      c.ellipse(x, y, 7 + (i % 3) * 3, 0.8, 0, 0, Math.PI * 2);
      c.fill();
    }
    // Fine broken reflections create a richer, less flat water surface.
    const reflectionColor = this.locationId === "ocean" ? "#d8f3f5"
      : this.locationId === "amazon" ? "#d5e8a9"
      : this.locationId === "mountain" ? "#f0f5e8" : "#f4e7c7";
    for (let band = 0; band < 5; band++) {
      const centerY = h * (0.60 + band * 0.073);
      const drift = (this.time * (0.012 + band * 0.004) + band * 97) % (w + 150) - 75;
      const spread = w * (0.045 + band * 0.012);
      const shimmer = (Math.sin(this.time / (270 + band * 63) + band) + 1) / 2;
      c.globalAlpha = 0.035 + shimmer * 0.075;
      c.strokeStyle = reflectionColor;
      c.lineWidth = 1 + shimmer * 1.4;
      c.beginPath();
      c.moveTo(drift - spread, centerY);
      c.bezierCurveTo(drift - spread * .45, centerY - 2 - shimmer * 2, drift + spread * .3, centerY + 2, drift + spread, centerY);
      c.stroke();
      c.globalAlpha *= .65;
      c.beginPath();
      c.moveTo(drift - spread * .62, centerY + 4);
      c.quadraticCurveTo(drift, centerY + 2, drift + spread * .58, centerY + 4);
      c.stroke();
    }
    // A restrained reflection column follows the sun angle.
    if (this.weather === "clear") {
      const reflectionX = w * (this.locationId === "ocean" ? .74 : this.locationId === "mountain" ? .66 : .81);
      const reflection = c.createLinearGradient(reflectionX - w * .09, 0, reflectionX + w * .09, 0);
      reflection.addColorStop(0, "rgba(255,255,255,0)");
      reflection.addColorStop(.5, reflectionColor + "13");
      reflection.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = reflection;
      c.fillRect(reflectionX - w * .09, h * .55, w * .18, h * .43);
    }
    c.restore();
  }


  drawAtmosphere() {
    const c = this.ctx, w = this.width, h = this.height;
    const now = new Date();
    const hour = now.getHours() + now.getMinutes() / 60;
    let tint = "rgba(0,0,0,0)";
    if (hour < 6 || hour >= 21) tint = "rgba(12,20,48,.48)";
    else if (hour < 8) tint = "rgba(226,150,91,.19)";
    else if (hour >= 18) tint = "rgba(217,127,73,.18)";
    else if (hour >= 14) tint = "rgba(255,224,168,.045)";
    c.save();
    if (tint !== "rgba(0,0,0,0)") { c.fillStyle = tint; c.fillRect(0, 0, w, h); }
    if (this.weather === "cloudy") {
      const shade = c.createLinearGradient(0, 0, 0, h * .62);
      shade.addColorStop(0, "rgba(44,59,65,.25)");
      shade.addColorStop(1, "rgba(44,59,65,0)");
      c.fillStyle = shade; c.fillRect(0, 0, w, h * .62);
    }
    if (this.weather === "rain") {
      c.strokeStyle = "rgba(218,231,226,.28)"; c.lineWidth = 1;
      for (let i = 0; i < 42; i++) {
        const x = (i * 83 + this.time * .19) % (w + 40) - 20;
        const y = (i * 137 + this.time * .62) % (h * .72);
        c.beginPath(); c.moveTo(x, y); c.lineTo(x - 5, y + 13); c.stroke();
      }
      c.fillStyle = "rgba(28,48,51,.09)"; c.fillRect(0, 0, w, h);
    }

    // Location-specific cinematic depth: soft horizon haze and moving sunbeams.
    const light = this.locationId === "ocean" ? "#b8e7ef"
      : this.locationId === "mountain" ? "#e5f0ed"
      : this.locationId === "amazon" ? "#d7edaa"
      : this.locationId === "forest" ? "#d8e9c8" : "#f4e4b9";
    const horizon = c.createLinearGradient(0, h * .36, 0, h * .68);
    horizon.addColorStop(0, "rgba(255,255,255,0)");
    horizon.addColorStop(.48, light + "18");
    horizon.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = horizon;
    c.fillRect(0, h * .34, w, h * .36);

    if (this.weather === "clear") {
      const beamX = w * (this.locationId === "ocean" ? .77 : this.locationId === "mountain" ? .69 : .82);
      const beam = c.createRadialGradient(beamX, h * .23, 2, beamX, h * .23, w * .62);
      beam.addColorStop(0, light + "20");
      beam.addColorStop(.42, light + "0b");
      beam.addColorStop(1, light + "00");
      c.fillStyle = beam;
      c.fillRect(0, 0, w, h * .72);
    }
    c.restore();
  }

  drawAmbientLife() {
    const c = this.ctx, w = this.width, h = this.height;
    c.save();

    // Distant birds glide slowly across the open sky.
    for (let i = 0; i < 4; i++) {
      const travel = (this.time * (0.006 + i * 0.0015) + i * w * 0.29) % (w + 80);
      const x = travel - 40;
      const y = h * (0.16 + (i % 3) * 0.065) + Math.sin(this.time / 900 + i) * 3;
      const wing = Math.sin(this.time / 210 + i * 1.8) * 3.2;
      c.globalAlpha = 0.32 + (i % 2) * 0.12;
      c.strokeStyle = this.weather === "rain" ? "#dce7e4" : "#23352f";
      c.lineWidth = 1.6;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(x - 6, y + wing);
      c.quadraticCurveTo(x - 2, y - 1, x, y);
      c.quadraticCurveTo(x + 3, y - 1, x + 7, y + wing * 0.7);
      c.stroke();
    }

    // Small insects and fireflies bring the forest and tropical banks to life.
    if (this.locationId === "forest" || this.locationId === "amazon" || this.locationId === "kamysh") {
      const hour = new Date().getHours();
      const dusk = hour < 6 || hour >= 19;
      for (let i = 0; i < 12; i++) {
        const x = (i * 137 + Math.sin(this.time / (700 + i * 19)) * 18 + w * ((i * 0.173) % 1)) % w;
        const y = h * (0.36 + (i % 6) * 0.055) + Math.sin(this.time / 580 + i) * 5;
        const pulse = (Math.sin(this.time / 330 + i * 2.1) + 1) / 2;
        c.globalAlpha = (dusk ? 0.22 : 0.055) + pulse * (dusk ? 0.5 : 0.08);
        c.fillStyle = this.locationId === "amazon" ? "#d9f49a" : "#f6e6a8";
        c.shadowColor = c.fillStyle;
        c.shadowBlur = dusk ? 8 : 2;
        c.beginPath();
        c.arc(x, y, dusk ? 1.1 + pulse * 1.1 : 0.7, 0, Math.PI * 2);
        c.fill();
      }
    }

    // Dragonflies hover close to the reeds at the first lake.
    if (this.locationId === "kamysh") {
      for (let i = 0; i < 2; i++) {
        const x = w * (0.12 + i * 0.72) + Math.sin(this.time / 520 + i) * 13;
        const y = h * (0.48 + i * 0.035) + Math.cos(this.time / 430 + i) * 5;
        c.globalAlpha = 0.55;
        c.strokeStyle = "#d9e5d0";
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(x - 7, y - 2); c.lineTo(x + 7, y + 2);
        c.moveTo(x - 3, y - 5); c.lineTo(x + 3, y + 5);
        c.stroke();
        c.fillStyle = "#9ebcaa";
        c.beginPath(); c.arc(x, y, 1.4, 0, Math.PI * 2); c.fill();
      }
    }
    c.restore();
  }

  drawForegroundDetails() {
    const c = this.ctx, w = this.width, h = this.height;
    c.save();
    c.lineCap = "round";
    // Subtle near-shore plants frame the view without covering the fishing action.
    const plantColor = this.locationId === "amazon" ? "#183f2d"
      : this.locationId === "mountain" ? "#526b4c"
      : this.locationId === "ocean" ? "#557c78" : "#304b32";
    const highlight = this.locationId === "amazon" ? "#86a85a"
      : this.locationId === "mountain" ? "#a2b28a"
      : this.locationId === "ocean" ? "#b7d8d3" : "#a0a36a";
    const clusters = this.locationId === "ocean"
      ? [{x:0.035,y:.94,n:5},{x:.94,y:.95,n:4}]
      : [{x:.025,y:.97,n:8},{x:.13,y:.985,n:5},{x:.88,y:.985,n:5},{x:.975,y:.97,n:8}];
    for (let k=0;k<clusters.length;k++) {
      const cluster=clusters[k], baseX=w*cluster.x, baseY=h*cluster.y;
      for(let i=0;i<cluster.n;i++) {
        const side = k < clusters.length/2 ? 1 : -1;
        const sway = Math.sin(this.time/680+i*1.7+k)*w*.003;
        const height = h*(.035 + (i%4)*.012);
        const x = baseX + side*(i%3)*w*.009 + sway;
        const y = baseY - (i%3)*h*.008;
        c.globalAlpha = .26 + (i%3)*.055;
        c.strokeStyle = i%3===0 ? highlight : plantColor;
        c.lineWidth = this.locationId==="ocean" ? 1.7 : 2.1+(i%2)*.7;
        c.beginPath();
        c.moveTo(x,y);
        if(this.locationId==="ocean") {
          c.quadraticCurveTo(x+side*height*.25,y-height*.5,x+side*height*.42,y-height);
        } else {
          c.quadraticCurveTo(x+side*height*.22+sway,y-height*.55,x+side*height*.34,y-height);
        }
        c.stroke();
        if(this.locationId==="kamysh" || this.locationId==="forest" || this.locationId==="amazon") {
          c.globalAlpha=.22;
          c.fillStyle=highlight;
          c.beginPath();
          c.ellipse(x+side*height*.34,y-height,2.2,Math.max(4,height*.12),side*.3,0,Math.PI*2);
          c.fill();
        }
      }
    }
    c.restore();
  }

  rodPoint(t, p) {
    const u = 1 - t;
    return {
      x: u*u*u*p.x0 + 3*u*u*t*p.x1 + 3*u*t*t*p.x2 + t*t*t*p.x3,
      y: u*u*u*p.y0 + 3*u*u*t*p.y1 + 3*u*t*t*p.y2 + t*t*t*p.y3
    };
  }

  getRodPose() {
    const w=Math.max(1,this.width),h=Math.max(1,this.height),artwork=this.rodCanvas;
    const castProgress=this.state==="casting"?castProgressAt(this.time,this.castStarted):0;
    const castMotion=this.state==="casting"?castRodMotion(castProgress):{angle:0};
    const anchorX=w*ROD_ANCHOR_X,anchorY=h*ROD_ANCHOR_Y;
    const rodRank=Math.max(1,Math.min(12,Number(String(this.rodId||"rod01").slice(3))||1));
    const rodFlexFactor=1.18-(rodRank-1)*0.045;
    const load=Math.max(0,Math.min(1,(Number(this.bend)||0)*rodFlexFactor));
    const retrieve=clamp01(this.visualReelProgress);
    const totalFlex=Math.min(1.35,load);
    const flexX=ROD_IDLE_BEND_X+ROD_LOAD_BEND_X*totalFlex;
    const flexY=ROD_IDLE_BEND_Y+ROD_LOAD_BEND_Y*totalFlex;
    const swayX=(this.state==="idle"||this.state==="waiting")?Math.sin(this.time/1050)*w*.0025:0;
    const swayY=(this.state==="idle"||this.state==="waiting")?Math.sin(this.time/1250)*h*.0018:0;
    const lift=this.state==="reeling"||this.state==="hookset"?retrieve*h*.025:0;
    let tipX=w*ROD_TIP_X-w*flexX+swayX;
    let tipY=h*ROD_TIP_Y+h*flexY-lift+swayY;
    // Two control points create a visible bow, not a straight stick.
    // Fish load bends the middle and tip farther left and down.
    const p={
      x0:anchorX,y0:anchorY,
      x1:anchorX+(tipX-anchorX)*.28+w*(.026+flexX*.30),
      y1:anchorY+(tipY-anchorY)*.28-h*.012,
      x2:anchorX+(tipX-anchorX)*.72+w*(.030+flexX*.72),
      y2:anchorY+(tipY-anchorY)*.72+h*(.018+flexY*.30),
      x3:tipX,y3:tipY
    };
    // Rotate the complete rod path around its handle. This preserves the
    // source artwork scale and rod length throughout the cast.
    if (castMotion.angle) {
      const cos=Math.cos(castMotion.angle),sin=Math.sin(castMotion.angle);
      for (const pair of [["x0","y0"],["x1","y1"],["x2","y2"],["x3","y3"]]) {
        const x=p[pair[0]]-anchorX,y=p[pair[1]]-anchorY;
        p[pair[0]]=anchorX+x*cos-y*sin;
        p[pair[1]]=anchorY+x*sin+y*cos;
      }
      tipX=p.x3; tipY=p.y3;
    }
    const dx=tipX-anchorX,dy=tipY-anchorY;
    const angle=Math.atan2(dy,dx);
    if(!artwork||!artwork.width||!artwork.height)return {fallback:true,baseX:anchorX,baseY:anchorY,tipX,tipY,angle,path:p,load};
    const aligned=this.rodAlignedMeta||{buttX:artwork.width*.08,buttY:artwork.height*.5,sourceLength:artwork.width*.84};
    const buttX=aligned.buttX,buttY=aligned.buttY,sourceLength=aligned.sourceLength;
    const scale=(h*.43)/sourceLength;
    return {artwork,scale,anchorX,anchorY,buttX,buttY,tipX,tipY,angle,path:p,load,sourceLength,
      sourceAngle:ROD_SPRITE_ORIENTATION_DEG*Math.PI/180};
  }
  getRodTip() {
    const pose = this.getRodPose();
    return { x: pose.tipX, y: pose.tipY };
  }

  getFloatPosition() {
    const castProgress=this.state==="casting"?castProgressAt(this.time,this.castStarted):1;
    const ease=castProgress*castProgress*(3-2*castProgress),tip=this.getRodTip();
    const lineLength=this.height*LINE_LENGTH_RATIO;
    const liveLanding={x:tip.x-this.width*.018,y:tip.y+lineLength};
    if(this.state==="casting")return {x:tip.x+(liveLanding.x-tip.x)*ease,
      y:tip.y+(liveLanding.y-tip.y)*ease-Math.sin(castProgress*Math.PI)*this.height*.055,castProgress,castEase:ease};

    // Freeze the actual cast/bite point. Rod movement must not drag the
    // water contact sideways while the player is retrieving the fish.
    const landing=this.castTarget||liveLanding;
    if(this.state==="reeling"||this.state==="hookset"){
      const pull=retrieveLineProgress(this.visualReelProgress);
      const shoreX=this.width*LINE_RETRIEVE_SHORE_DIRECTION_X,shoreY=this.height*LINE_RETRIEVE_SHORE_DIRECTION_Y;
      return {
        x:landing.x+(shoreX-landing.x)*pull,
        y:landing.y+(shoreY-landing.y)*pull,
        castProgress,castEase:ease
      };
    }
    const bob=this.state==="bite"?(Math.sin(this.time/92)*4+Math.max(0,Math.sin(this.time/165))*5):0;
    return {
      x:landing.x+(this.state==="waiting"?Math.sin(this.time/760)*1.2:0),
      y:landing.y+(this.state==="waiting"?Math.sin(this.time/530)*1.1:0)+bob-this.floatDip*1.5,
      castProgress,castEase:ease
    };
  }

  triggerCatchSplash(point = null) {
    const position = point || { x: this.width * .53, y: this.height * .68 };
    this.catchSplash = { x: position.x, y: position.y, startedAt: performance.now() };
  }

  drawCatchSplash() {
    if (!this.catchSplash) return;
    const cfg = CATCH_SPLASH_CONFIG;
    const elapsed = performance.now() - this.catchSplash.startedAt;
    if (elapsed >= cfg.durationMs) { this.catchSplash = null; return; }
    const progress = Math.max(0, elapsed / cfg.durationMs);
    const fade = 1 - progress;
    const c = this.ctx, x = this.catchSplash.x, y = this.catchSplash.y;
    c.save();
    c.lineWidth = 1.8;
    c.strokeStyle = cfg.color;
    for (let i = 0; i < cfg.rings; i++) {
      const phase = Math.min(1, progress * 1.35 + i * .17);
      const radius = 5 + phase * cfg.maxRadius * (1 - i * .13);
      c.globalAlpha = fade * (1 - i * .18);
      c.beginPath();
      c.ellipse(x, y + 3, radius, radius * cfg.verticalStretch, 0, 0, Math.PI * 2);
      c.stroke();
    }
    for (let i = 0; i < cfg.particles; i++) {
      const angle = (Math.PI * 2 * i) / cfg.particles;
      const travel = progress * (15 + (i % 4) * 5);
      const px = x + Math.cos(angle) * travel;
      const py = y - Math.abs(Math.sin(angle)) * travel - progress * (8 + (i % 3) * 3);
      c.globalAlpha = fade * .85;
      c.fillStyle = i % 2 ? "#d9f5ee" : "#ffffff";
      c.beginPath();
      c.arc(px, py, Math.max(.7, 2.1 * fade), 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  drawRod() {
    const c=this.ctx,pose=this.getRodPose(),artwork=pose.artwork;
    if(artwork&&artwork.width&&artwork.height){
      const strips=rodRenderStripCount(this.width),stripWidth=pose.sourceLength/strips;
      c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality="high";
      c.shadowColor="rgba(0,0,0,.24)";c.shadowBlur=3;c.shadowOffsetY=2;
      for(let i=0;i<strips;i++){
        const sx=pose.buttX+i*stripWidth,sw=Math.min(stripWidth+1.1,artwork.width-sx);
        if(sw<=0)continue;
        const centerX=sx+sw*.5;
        const t=Math.max(0,Math.min(1,(centerX-pose.buttX)/pose.sourceLength));
        const point=this.rodPoint(t,pose.path);
        const epsilon=.0025;
        const before=this.rodPoint(Math.max(0,t-epsilon),pose.path);
        const after=this.rodPoint(Math.min(1,t+epsilon),pose.path);
        const tangent=Math.atan2(after.y-before.y,after.x-before.x);
        c.save();c.translate(point.x,point.y);
        c.rotate(tangent);
        c.scale(pose.scale,pose.scale);
        c.drawImage(artwork,sx,0,sw,artwork.height,
          -sw*.5,-pose.buttY,sw,artwork.height);
        c.restore();
      }
      c.restore();
    }else{
      const p=pose.path;
      c.save();c.strokeStyle="#263d37";c.lineWidth=Math.max(4,this.width*.009);c.lineCap="round";
      c.beginPath();c.moveTo(p.x0,p.y0);c.bezierCurveTo(p.x1,p.y1,p.x2,p.y2,p.x3,p.y3);c.stroke();c.restore();
    }
  }

  drawFishingLine(){
    if(this.rodId==="spinning"||this.rodId==="sea")return;
    if(!this.lineVisible&&this.state!=="casting")return;
    const c=this.ctx,w=this.width,h=this.height,tip=this.getRodTip(),float=this.getFloatPosition();
    const tension=Math.max(0,Math.min(1,this.lineTension));
    const slack=(1-tension)*Math.min(h*FISHING_SCENE_CONFIG.line.tensionSag,Math.hypot(float.x-tip.x,float.y-tip.y)*.10);
    c.save();c.beginPath();c.moveTo(tip.x,tip.y);
    if(this.state==="casting"){
      c.quadraticCurveTo((tip.x+float.x)*.5,Math.min(tip.y,float.y)-h*FISHING_SCENE_CONFIG.line.castArc,float.x,float.y);
    }else{
      const retrieving=this.state==="reeling"||this.state==="hookset";
      if(retrieving){
        // During retrieval draw one direct segment from the live rod tip
        // to the fixed bite point's smooth shoreward position.
        c.lineTo(float.x,float.y);
      }else{
        const dx=float.x-tip.x,dy=float.y-tip.y;
        const sag=slack*(this.state==="bite"?.22:1);
        c.bezierCurveTo(tip.x+dx*.32,tip.y+dy*.25+sag,
          tip.x+dx*.72,tip.y+dy*.72+sag*.35,float.x,float.y);
      }
    }
    c.strokeStyle="rgba(231,244,239,.94)";c.lineWidth=1;c.lineCap="round";
    c.shadowColor="rgba(0,0,0,.35)";c.shadowBlur=2;c.stroke();
    if(["waiting","bite","hookset","reeling"].includes(this.state)){
      // Stable contact ripples only; no sideways bubble drift during retrieval.
      const ringCfg=FISHING_SCENE_CONFIG.ripples,period=this.state==="bite"?ringCfg.bitePeriod:ringCfg.retrievePeriod;
      const contactPhase=(this.time%period)/period;
      for(let i=0;i<3;i++){
        const phase=(contactPhase+i/3)%1,radius=2.5+phase*(this.state==="bite"?ringCfg.biteRadius:ringCfg.retrieveRadius);
        c.globalAlpha=(1-phase)*(this.state==="bite"?.38:.18);
        c.strokeStyle="#e7f2e8";c.lineWidth=1;
        c.beginPath();c.ellipse(float.x,float.y+2,radius,radius*.20,0,0,Math.PI*2);c.stroke();
      }
    }
    c.restore();
  }

  drawFloat() {
    const c=this.ctx,{x,y,castProgress}=this.getFloatPosition();
    const floatCfg=FISHING_SCENE_CONFIG.float,ringCfg=FISHING_SCENE_CONFIG.ripples;
    const bite=this.state==="bite",pulse=(Math.sin(this.time/360)+1)/2;
    const surfaceY=y+6-(this.floatSink||0);
    c.save();
    // Expanding, fading rings at the float; faster and stronger during a bite.
    const ringCount=bite?3:2;
    for(let i=0;i<ringCount;i++){
      const period=bite?ringCfg.bitePeriod:ringCfg.idlePeriod;
      const phase=((this.time+(i*period/ringCount))%period)/period;
      const radius=3+phase*(bite?ringCfg.biteRadius:ringCfg.idleRadius);
      c.globalAlpha=(1-phase)*(bite?ringCfg.biteAlpha:ringCfg.idleAlpha);
      c.strokeStyle="#e7f2e8";c.lineWidth=bite?1.25:1;
      c.beginPath();c.ellipse(x,surfaceY,radius,radius*.18,0,0,Math.PI*2);c.stroke();
    }
    if(bite){
      c.globalAlpha=.28+pulse*.22;c.fillStyle="#f0f5e7";
      for(let i=0;i<3;i++){const a=this.time/95+i*2.1;c.beginPath();c.arc(x+Math.cos(a)*9,surfaceY-3+Math.sin(a)*3,1.1,0,Math.PI*2);c.fill();}
    }
    if(this.state==="casting"&&castProgress>.88){
      const splash=(castProgress-.88)/.12;c.globalAlpha=(1-splash)*.42;
      c.strokeStyle="#f3f7ed";c.beginPath();c.ellipse(x,surfaceY,4+splash*18,1+splash*4,0,0,Math.PI*2);c.stroke();
    }
    const dip=(bite?Math.max(0,Math.sin(this.time/92))*8:0)+(this.state==="reeling"||this.state==="hookset"?this.floatSink*.12:0);
    c.globalAlpha=1-(bite?Math.max(0,Math.sin(this.time/92))*.38:0)-Math.min(.38,(this.floatSink||0)/Math.max(1,this.height*.075)*.38);
    c.shadowColor="rgba(4,20,17,.7)";c.shadowBlur=5;
    c.translate(x,y);c.scale(floatCfg.scale,floatCfg.scale);
    c.fillStyle="#eee5ce";c.beginPath();
    c.moveTo(0,-9+dip);c.quadraticCurveTo(3.3,-4+dip,2.7,4+dip);
    c.quadraticCurveTo(2,10+dip,0,12+dip);c.quadraticCurveTo(-2,10+dip,-2.7,4+dip);
    c.quadraticCurveTo(-3.3,-4+dip,0,-9+dip);c.fill();
    c.shadowBlur=0;c.fillStyle="#b83f32";c.beginPath();
    c.moveTo(0,-11+dip);c.quadraticCurveTo(2.3,-8+dip,2,-3+dip);
    c.lineTo(-2,-3+dip);c.quadraticCurveTo(-2.3,-8+dip,0,-11+dip);c.fill();
    c.strokeStyle="#f3e6c9";c.lineWidth=.9;c.beginPath();c.moveTo(0,11+dip);c.lineTo(0,11+floatCfg.stemHeight+dip);c.stroke();
    c.restore();
  }
}