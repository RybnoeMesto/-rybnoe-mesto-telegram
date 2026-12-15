export function rodBendTarget(state, progress = 1, holding = false) {
  if (state === "bite") return 0.58;
  if (state !== "reeling") return 0;
  const pull = 1 - Math.max(0, Math.min(1, progress));
  return holding ? 0.28 + pull * 0.72 : 0.12 + pull * 0.18;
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
    this.rodId = "starter";
    this.locationId = "kamysh";
    this.castStarted = 0;
    this.bend = 0;
    this.lineVisible = false;
    this.floatVisible = false;
    this.floatDip = 0;
    this.floatSway = 0;
    this.lineTension = 0;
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
  }

  setLocation(locationId) {
    const profiles = {
      kamysh: "kamysh", calm_corner: "forest", forest: "forest", lazy_river: "forest",
      mississippi: "forest", nile: "amazon", mekong: "amazon", amazon: "amazon",
      fjord: "ocean", paradise_beach: "ocean", lost_world_2: "ocean",
      small_lake: "mountain", lost_world_1: "mountain", sturgeon_land: "mountain"
    };
    this.locationId = profiles[locationId] || "kamysh";
  }

  setRod(rodId) {
    this.rodId = ["starter", "carbon", "master", "spinning", "sea"].includes(rodId) ? rodId : "starter";
    this.floatVisible = ["starter", "carbon", "master"].includes(this.rodId) && ["waiting", "bite"].includes(this.state);
  }

  setState(state) {
    this.state = state;
    if (state === "casting") this.castStarted = performance.now();
    this.lineVisible = ["waiting", "bite", "reeling"].includes(state);
    this.floatVisible = ["starter", "carbon", "master"].includes(this.rodId) && ["waiting", "bite"].includes(state);
  }

  update(dt, time, progress = 1, holding = false) {
    this.time = time;
    const biteWave = (Math.sin(time / 118) + 1) / 2;
    const reelLoad = this.state === "reeling" ? (holding ? 1 : 0.72) * (0.88 + Math.sin(time / 235) * 0.12) : 0;
    const target = this.state === "bite" ? 0.48 + biteWave * 0.22 : this.state === "reeling" ? rodBendTarget(this.state, progress, holding) * (0.9 + reelLoad * 0.1) : 0;
    const smoothing = 1 - Math.exp(-dt * (this.state === "reeling" ? 7.5 : this.state === "bite" ? 10 : 4.8));
    this.bend += (target - this.bend) * smoothing;
    const swayWave = Math.sin(time / 760) * 1.7 + Math.sin(time / 1270) * 0.8;
    this.floatDip = this.state === "bite" ? 0.55 + biteWave * 1.8 : 0;
    this.floatSway = this.state === "waiting" ? swayWave : this.state === "bite" ? swayWave * 0.18 : 0;
    const tensionTarget = this.state === "reeling" ? (holding ? 1 : 0.68) : this.state === "bite" ? 0.82 + biteWave * 0.16 : this.state === "waiting" ? 0.16 : 0;
    this.lineTension += (tensionTarget - this.lineTension) * (1 - Math.exp(-dt * (this.state === "bite" ? 9 : 5.5)));
  }

  draw() {
    const c = this.ctx;
    c.clearRect(0, 0, this.width, this.height);
    // Keep the uploaded landscape untouched; draw only fishing equipment.
    this.drawRod();
    if (this.rodId !== "spinning" && this.rodId !== "sea" && (this.floatVisible || (this.state === "casting" && this.time - this.castStarted > 390))) this.drawFloat();
    if ((this.rodId === "spinning" || this.rodId === "sea") && (this.lineVisible || this.state === "casting")) this.drawTerminalTackle();
  }

  drawTerminalTackle() {
    const c = this.ctx, w = this.width, h = this.height;
    const castProgress = this.state === "casting" ? Math.min(1, Math.max(0, (this.time - this.castStarted) / 520)) : 1;
    const ease = castProgress * castProgress * (3 - 2 * castProgress);
    const x = w * 0.2 + (this.state === "casting"
      ? w * (0.475 + (0.685 - 0.475) * ease)
      : this.state === "reeling" ? w * 0.625 : w * 0.685 + this.floatSway);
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

  drawRod() {
    const c = this.ctx, w = this.width, h = this.height;
    const sx = w * 0.105, sy = h * 0.935;
    const grip = { x: w * 0.151, y: h * 0.815 };
    const castProgress = this.state === "casting" ? Math.min(1, Math.max(0, (this.time - this.castStarted) / 520)) : 0;
    const castKick = this.state === "casting" ? Math.sin(castProgress * Math.PI) : 0;
    const biteTwitch = this.state === "bite" ? Math.sin(this.time / 118) * 0.008 : 0;
    const tip = {
      x: w * (0.475 + castKick * 0.035 + biteTwitch),
      y: h * (0.535 + this.bend * 0.105 - castKick * 0.045 + Math.abs(biteTwitch) * 0.5)
    };
    const curve = {
      x0: grip.x, y0: grip.y,
      x1: w * (0.245 + castKick * 0.012), y1: h * (0.765 - castKick * 0.012 + this.bend * 0.018),
      x2: w * (0.355 + castKick * 0.024), y2: h * (0.605 - castKick * 0.028 + this.bend * 0.085),
      x3: tip.x, y3: tip.y
    };

    c.save();
    c.translate(w * 0.2, 0);
    c.lineCap = "round";
    c.lineJoin = "round";

    const isSea = this.rodId === "sea";
    const isSpinning = this.rodId === "spinning";
    const isPremium = this.rodId === "master";
    const finish = isSea
      ? { dark: "#101d2a", mid: "#31516c", shine: "#d5e8f3", grip: "#253443", gripLight: "#718493", metal: "#b9d0df" }
      : isSpinning
        ? { dark: "#0c2021", mid: "#17616a", shine: "#c2f0e9", grip: "#182a29", gripLight: "#526b66", metal: "#c3ded8" }
        : isPremium
          ? { dark: "#17251c", mid: "#456a48", shine: "#e5d09a", grip: "#463521", gripLight: "#c49a62", metal: "#d8bd83" }
          : this.rodId === "carbon"
            ? { dark: "#101b1b", mid: "#354f49", shine: "#c3d9cf", grip: "#172522", gripLight: "#6c8076", metal: "#b7c9bd" }
            : { dark: "#29251f", mid: "#80613e", shine: "#f0d8aa", grip: "#6a4b31", gripLight: "#d0a879", metal: "#d8bd8c" };

    // Natural shadow under the rod gives it a solid, three-dimensional profile.
    c.strokeStyle = "rgba(5,12,10,.58)";
    c.lineWidth = Math.max(8, w * 0.014);
    c.beginPath();
    c.moveTo(sx, sy);
    c.lineTo(grip.x, grip.y);
    c.stroke();

    // Ergonomic cork/EVA handle: a shaped grip, not a plain coloured line.
    const gripAngle = Math.atan2(grip.y - sy, grip.x - sx);
    c.save();
    c.translate((sx + grip.x) / 2, (sy + grip.y) / 2);
    c.rotate(gripAngle);
    const gripLength = Math.hypot(grip.x - sx, grip.y - sy);
    const gripWidth = Math.max(7, w * (isSea ? 0.018 : 0.014));
    const gripGradient = c.createLinearGradient(0, -gripWidth, 0, gripWidth);
    gripGradient.addColorStop(0, finish.gripLight);
    gripGradient.addColorStop(.35, finish.grip);
    gripGradient.addColorStop(.72, "#171b17");
    gripGradient.addColorStop(1, "rgba(5,10,9,.9)");
    c.fillStyle = gripGradient;
    c.beginPath();
    c.roundRect(-gripLength * .52, -gripWidth / 2, gripLength * 1.04, gripWidth, gripWidth / 2);
    c.fill();
    c.strokeStyle = "rgba(238,222,190,.45)";
    c.lineWidth = 1;
    for (let i = 0; i < 8; i++) {
      const x = -gripLength * .43 + i * gripLength * .115;
      c.beginPath();
      c.moveTo(x, -gripWidth * .37);
      c.lineTo(x + 1.3, gripWidth * .37);
      c.stroke();
    }
    c.restore();

    // Rear cap and the two machined collars of the reel seat.
    c.strokeStyle = finish.metal;
    c.lineWidth = 2.3;
    c.beginPath();
    c.moveTo(sx - 3, sy + 2);
    c.lineTo(sx + 4, sy - 5);
    c.stroke();
    c.strokeStyle = "rgba(245,235,210,.75)";
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(grip.x - 3, grip.y - 7);
    c.lineTo(grip.x + 3, grip.y + 7);
    c.stroke();

    // Reel stem, foot, body and spool are drawn as separate physical parts.
    const reelX = w * 0.188, reelY = h * 0.842;
    const reelScale = isSea ? 1.48 : isSpinning ? 1.18 : 1.08;
    const reelCenterX = reelX + 18 * reelScale;
    const reelCenterY = reelY + 13 * reelScale;
    const handleAngle = this.state === "reeling"
      ? this.time / (isSea ? 145 : 105)
      : this.state === "casting" ? this.time / 260 : -0.45;

    c.strokeStyle = "rgba(5,12,13,.75)";
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(reelX - 2, reelY - 8);
    c.quadraticCurveTo(reelX + 7, reelY - 1, reelCenterX - 2, reelCenterY - 1);
    c.stroke();

    const body = c.createLinearGradient(reelX, reelY - 9, reelCenterX + 9, reelCenterY + 12);
    body.addColorStop(0, finish.metal);
    body.addColorStop(.28, finish.mid);
    body.addColorStop(.72, "#172522");
    body.addColorStop(1, "#080f10");
    c.fillStyle = body;
    c.strokeStyle = "rgba(220,231,216,.8)";
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(reelX - 5, reelY - 8);
    c.quadraticCurveTo(reelX + 4, reelY - 15, reelX + 13, reelY - 5);
    c.lineTo(reelCenterX + 7, reelCenterY + 5);
    c.quadraticCurveTo(reelCenterX + 5, reelCenterY + 14, reelCenterX - 5, reelCenterY + 12);
    c.lineTo(reelX - 7, reelY + 2);
    c.closePath();
    c.fill();
    c.stroke();

    // Spool axis and the bright, ridged spool lip.
    c.fillStyle = "#10191a";
    c.strokeStyle = finish.metal;
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(reelCenterX, reelCenterY, 10.5 * reelScale, 7.2 * reelScale, -.32, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    const spool = c.createLinearGradient(reelCenterX - 8, reelCenterY - 8, reelCenterX + 8, reelCenterY + 8);
    spool.addColorStop(0, "#dce6dc");
    spool.addColorStop(.2, finish.mid);
    spool.addColorStop(.55, "#263b39");
    spool.addColorStop(1, "#0b1213");
    c.fillStyle = spool;
    c.strokeStyle = "rgba(241,246,231,.88)";
    c.lineWidth = 1.3;
    c.beginPath();
    c.ellipse(reelCenterX, reelCenterY, 7.6 * reelScale, 5.2 * reelScale, -.32, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.strokeStyle = "rgba(235,239,222,.55)";
    c.lineWidth = .65;
    for (let i = -2; i <= 2; i++) {
      c.beginPath();
      c.ellipse(reelCenterX + i * 1.6, reelCenterY, 7.2 * reelScale, 4.8 * reelScale, -.32, 0, Math.PI * 2);
      c.stroke();
    }
    c.fillStyle = finish.metal;
    c.beginPath();
    c.arc(reelCenterX, reelCenterY, 2.6 * reelScale, 0, Math.PI * 2);
    c.fill();

    // Rotor arm, crank and rubber handle; the crank turns during retrieval.
    c.strokeStyle = finish.metal;
    c.lineWidth = 2.1;
    c.beginPath();
    c.moveTo(reelCenterX, reelCenterY);
    c.lineTo(reelCenterX + Math.cos(handleAngle) * 14 * reelScale, reelCenterY + Math.sin(handleAngle) * 11 * reelScale);
    c.stroke();
    const knobX = reelCenterX + Math.cos(handleAngle) * 14 * reelScale;
    const knobY = reelCenterY + Math.sin(handleAngle) * 11 * reelScale;
    c.fillStyle = "#111b1c";
    c.beginPath();
    c.ellipse(knobX, knobY, 3.2 * reelScale, 4.2 * reelScale, handleAngle, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = finish.metal;
    c.lineWidth = .9;
    c.stroke();

    // Tapered rod blank, layered to read as glossy graphite/fibreglass.
    const blankWidth = Math.max(3.1, w * (isSea ? .0062 : .0048));
    c.strokeStyle = "rgba(3,10,10,.72)";
    c.lineWidth = blankWidth + 3;
    c.beginPath();
    c.moveTo(curve.x0, curve.y0);
    c.bezierCurveTo(curve.x1, curve.y1, curve.x2, curve.y2, curve.x3, curve.y3);
    c.stroke();

    const blank = c.createLinearGradient(grip.x, grip.y, tip.x, tip.y);
    blank.addColorStop(0, finish.dark);
    blank.addColorStop(.24, finish.mid);
    blank.addColorStop(.62, finish.dark);
    blank.addColorStop(.88, finish.mid);
    blank.addColorStop(1, finish.shine);
    c.strokeStyle = blank;
    c.lineWidth = blankWidth;
    c.beginPath();
    c.moveTo(curve.x0, curve.y0);
    c.bezierCurveTo(curve.x1, curve.y1, curve.x2, curve.y2, curve.x3, curve.y3);
    c.stroke();

    // Fine reflected stripe along the upper edge of the curved blank.
    c.strokeStyle = "rgba(255,255,255,.62)";
    c.lineWidth = Math.max(.8, w * .00135);
    c.beginPath();
    c.moveTo(curve.x0 + 1.1, curve.y0 - 1.2);
    c.bezierCurveTo(curve.x1 + 1.1, curve.y1 - 1.2, curve.x2 + .8, curve.y2 - .8, curve.x3 + .3, curve.y3 - .35);
    c.stroke();
    c.strokeStyle = "rgba(0,0,0,.42)";
    c.lineWidth = .8;
    c.beginPath();
    c.moveTo(curve.x0 - 1.2, curve.y0 + 1.5);
    c.bezierCurveTo(curve.x1 - 1.2, curve.y1 + 1.5, curve.x2 - .8, curve.y2 + .8, curve.x3 - .4, curve.y3 + .4);
    c.stroke();

    // Properly oriented metal line guides with tiny double-foot bindings.
    const guideTs = isSea ? [.27,.43,.58,.71,.82,.91,.975] : [.3,.48,.64,.78,.89,.975];
    for (const t of guideTs) {
      const p = this.rodPoint(t, curve);
      const before = this.rodPoint(Math.max(0, t - .012), curve);
      const after = this.rodPoint(Math.min(1, t + .012), curve);
      const angle = Math.atan2(after.y - before.y, after.x - before.x) + Math.PI / 2;
      const radius = (isSea ? 4.1 : 3.2) * (1 - t * .48);
      c.save();
      c.translate(p.x, p.y);
      c.rotate(angle);
      c.strokeStyle = "rgba(7,15,15,.85)";
      c.lineWidth = 2.2;
      c.beginPath();
      c.ellipse(0, 0, radius, radius * .62, 0, 0, Math.PI * 2);
      c.stroke();
      c.strokeStyle = finish.metal;
      c.lineWidth = 1.25;
      c.beginPath();
      c.ellipse(0, 0, radius, radius * .62, 0, 0, Math.PI * 2);
      c.stroke();
      c.strokeStyle = "rgba(247,239,211,.8)";
      c.lineWidth = .7;
      c.beginPath();
      c.moveTo(-radius * .72, -radius * .4);
      c.lineTo(-radius * .72, radius * .4);
      c.moveTo(radius * .72, -radius * .4);
      c.lineTo(radius * .72, radius * .4);
      c.stroke();
      c.restore();
    }

    // Reel-seat locking rings and a short decorative winding above the grip.
    c.strokeStyle = finish.metal;
    c.lineWidth = 2;
    for (const t of [.18,.24]) {
      const p = this.rodPoint(t, curve);
      c.beginPath();
      c.arc(p.x, p.y, 3.2, -.8, .8);
      c.stroke();
    }

    // The line starts exactly at the tip and changes slack with the fishing state.
    if (this.lineVisible || this.state === "casting") {
      const castProgress = this.state === "casting" ? Math.min(1, Math.max(0, (this.time - this.castStarted) / 520)) : 1;
      const castEase = castProgress * castProgress * (3 - 2 * castProgress);
      const fx = w * .685 + this.floatSway;
      const fy = h * (.588 + this.floatDip * .028);
      const drawLinePath = () => {
        c.beginPath();
        c.moveTo(tip.x, tip.y);
        if (this.state === "casting") {
          const endX = tip.x + (fx - tip.x) * castEase;
          const endY = tip.y + (fy - tip.y) * castEase - Math.sin(castProgress * Math.PI) * h * .12;
          c.quadraticCurveTo(tip.x + (endX - tip.x) * .52, Math.min(tip.y, endY) - h * .12, endX, endY);
        } else if (this.state === "reeling") {
          const slack = 1 - this.lineTension;
          c.bezierCurveTo(w * (.53 + slack * .035), h * (.55 + slack * .08), w * .60, h * .64, w * .625, h * .705);
        } else {
          const slack = 1 - this.lineTension;
          c.bezierCurveTo(w * .535, h * (.49 + slack * .085), w * .61, h * (.55 + slack * .07), fx, fy);
        }
      };
      c.strokeStyle = "rgba(4,13,14,.72)";
      c.lineWidth = 2;
      c.shadowColor = "rgba(0,0,0,.45)";
      c.shadowBlur = 2;
      drawLinePath();
      c.stroke();
      c.strokeStyle = "rgba(226,244,238,.96)";
      c.lineWidth = .72;
      c.shadowBlur = 0;
      drawLinePath();
      c.stroke();
    }
    c.restore();
  }

  drawFloat() {
    const c = this.ctx;
    const castProgress = this.state === "casting" ? Math.min(1, Math.max(0, (this.time - this.castStarted) / 520)) : 1;
    const castEase = castProgress * castProgress * (3 - 2 * castProgress);
    const x = this.width * 0.2 + (this.state === "casting"
      ? this.width * (0.475 + (0.685 - 0.475) * castEase)
      : this.width * 0.685 + this.floatSway);
    const y = this.state === "casting"
      ? this.height * (0.535 + (0.588 - 0.535) * castEase - Math.sin(castProgress * Math.PI) * 0.12)
      : this.height * (0.588 + this.floatDip * 0.028);
    const pulse = (Math.sin(this.time / 420) + 1) / 2;
    const submerged = this.state === "bite" ? Math.max(0, Math.min(1, (this.floatDip - 0.55) / 1.8)) : 0;
    c.save();

    // Tight, local ripples make the float feel connected to the water surface.
    const surfaceY = this.height * 0.588 + 8;
    c.strokeStyle = "#e8e4c9";
    c.lineWidth = this.state === "bite" ? 1.35 : 1;
    c.globalAlpha = this.state === "bite" ? 0.34 + pulse * 0.22 : 0.12 + pulse * 0.08;
    c.beginPath();
    c.ellipse(x, surfaceY, 7 + pulse * (this.state === "bite" ? 15 : 5), 1.8 + pulse * (this.state === "bite" ? 2.4 : 1.2), 0, 0, Math.PI * 2);
    c.stroke();
    if (this.state === "bite") {
      c.globalAlpha = 0.2 + pulse * 0.22;
      c.beginPath();
      c.ellipse(x, surfaceY, 18 + pulse * 17, 3 + pulse * 2, 0, 0, Math.PI * 2);
      c.stroke();
      // A few tiny displaced droplets accent the first instant of the strike.
      for (let i = 0; i < 3; i++) {
        const phase = (this.time / 180 + i * 0.34) % 1;
        c.globalAlpha = (1 - phase) * 0.32;
        c.fillStyle = "#e8f0df";
        c.beginPath();
        c.arc(x + Math.sin(i * 2.1) * (8 + phase * 10), surfaceY - 2 - phase * 8, 1.1 - phase * 0.45, 0, Math.PI * 2);
        c.fill();
      }
    } else if (this.state === "casting" && castProgress > 0.82) {
      const splash = (castProgress - 0.82) / 0.18;
      c.globalAlpha = (1 - splash) * 0.36;
      c.beginPath();
      c.ellipse(x, surfaceY, 3 + splash * 13, 1 + splash * 3, 0, 0, Math.PI * 2);
      c.stroke();
    }

    // The float sinks and fades beneath the surface.
    c.globalAlpha = 1 - submerged * 0.92;
    c.shadowColor = "rgba(4, 20, 17, .7)";
    c.shadowBlur = 5;
    c.fillStyle = "#eee5ce";
    c.beginPath();
    c.moveTo(x, y - 9);
    c.quadraticCurveTo(x + 3.3, y - 4, x + 2.7, y + 4);
    c.quadraticCurveTo(x + 2, y + 10, x, y + 12);
    c.quadraticCurveTo(x - 2, y + 10, x - 2.7, y + 4);
    c.quadraticCurveTo(x - 3.3, y - 4, x, y - 9);
    c.fill();

    c.shadowBlur = 0;
    c.fillStyle = "#b83f32";
    c.beginPath();
    c.moveTo(x, y - 11);
    c.quadraticCurveTo(x + 2.3, y - 8, x + 2, y - 3);
    c.lineTo(x - 2, y - 3);
    c.quadraticCurveTo(x - 2.3, y - 8, x, y - 11);
    c.fill();

    c.strokeStyle = "#f3e6c9";
    c.lineWidth = 0.9;
    c.beginPath();
    c.moveTo(x, y + 11);
    c.lineTo(x, y + 16);
    c.stroke();
    c.restore();
  }
}
