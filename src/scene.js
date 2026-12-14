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
    this.locationId = ["kamysh","forest","mountain","amazon","ocean"].includes(locationId) ? locationId : "kamysh";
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
    const tip = { x: w * (0.475 + castKick * 0.035 + biteTwitch), y: h * (0.535 + this.bend * 0.105 - castKick * 0.045 + Math.abs(biteTwitch) * 0.5) };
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

    // Distinct finishes for each owned rod; the bend and line geometry stay shared.
    const rodFinish = this.rodId === "carbon"
      ? { grip: ["#182321", "#64736d", "#263a35"], blank: ["#101b1b", "#49645d", "#b7d2c7"], accent: "#a9c9bd" }
      : this.rodId === "master"
        ? { grip: ["#29251b", "#a98a4c", "#554126"], blank: ["#172c26", "#567b5e", "#e0c27a"], accent: "#e7cf8d" }
        : this.rodId === "spinning"
          ? { grip: ["#17211f", "#344b45", "#101b19"], blank: ["#111c20", "#287c83", "#a9e0dc"], accent: "#b5efeb" }
          : this.rodId === "sea"
            ? { grip: ["#17202b", "#536477", "#202d3d"], blank: ["#172536", "#416b91", "#d0e4f2"], accent: "#d9ecf7" }
            : { grip: ["#493a2b", "#c19a68", "#6f5338"], blank: ["#382f25", "#8d7049", "#f0dfb5"], accent: "#f0dfb5" };

    // Individual finish and detailing for the selected rod.
    c.shadowColor = "rgba(3, 15, 13, .55)";
    c.shadowBlur = 7;
    c.strokeStyle = "rgba(10, 23, 18, .72)";
    c.lineWidth = Math.max(5, w * 0.008);
    c.beginPath();
    c.moveTo(sx, sy);
    c.lineTo(grip.x, grip.y);
    c.stroke();
    c.shadowBlur = 0;

    const cork = c.createLinearGradient(sx, sy, grip.x, grip.y);
    cork.addColorStop(0, rodFinish.grip[0]);
    cork.addColorStop(0.45, rodFinish.grip[1]);
    cork.addColorStop(1, rodFinish.grip[2]);
    c.strokeStyle = cork;
    c.lineWidth = Math.max(4, w * 0.006);
    c.beginPath();
    c.moveTo(sx + w * 0.006, sy - h * 0.018);
    c.lineTo(grip.x - w * 0.002, grip.y + h * 0.012);
    c.stroke();

    // Reel foot and a reel body sized for the selected fishing style.
    const reelX = w * 0.188, reelY = h * 0.842;
    const seaReel = this.rodId === "sea";
    const spinningReel = this.rodId === "spinning";
    const reelScale = seaReel ? 1.42 : spinningReel ? 1.12 : 1;
    const reelCenterX = reelX + 17, reelCenterY = reelY + 14;
    const handleAngle = this.state === "reeling" ? this.time / (seaReel ? 145 : 105) : this.state === "casting" ? this.time / 260 : 0;
    c.strokeStyle = seaReel ? "#b9d2e4" : "#d0b17b";
    c.lineWidth = seaReel ? 3.1 : 2.4;
    c.beginPath();
    c.moveTo(reelX - 3, reelY - 8);
    c.lineTo(reelX + (seaReel ? 16 : 12), reelY + 9);
    c.stroke();
    c.fillStyle = seaReel ? "#172b3c" : "#172b27";
    c.strokeStyle = seaReel ? "#c3d9e9" : "#b99a69";
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(reelCenterX, reelCenterY, w * 0.019 * reelScale, h * 0.014 * reelScale, -0.22, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = seaReel ? "#7197b7" : "#a77c4d";
    c.beginPath();
    c.ellipse(reelCenterX, reelCenterY, w * 0.011 * reelScale, h * 0.008 * reelScale, -0.22, 0, Math.PI * 2);
    c.fill();
    // Layered spool lip, fine line grooves and a polished central cap.
    c.strokeStyle = seaReel ? "rgba(220,239,250,.88)" : "rgba(239,218,174,.88)";
    c.lineWidth = 0.8;
    for (let groove = 0; groove < 3; groove++) {
      c.beginPath();
      c.ellipse(reelCenterX, reelCenterY, w * (0.012 + groove * 0.0018) * reelScale, h * (0.0085 + groove * 0.0012) * reelScale, -0.22, 0, Math.PI * 2);
      c.stroke();
    }
    c.fillStyle = seaReel ? "#d6e8f2" : "#ead3a5";
    c.beginPath();
    c.arc(reelCenterX, reelCenterY, 2.1 * reelScale, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = seaReel ? "#d9eaf4" : "#e0c48f";
    c.lineWidth = seaReel ? 2 : 1.6;
    c.beginPath();
    c.moveTo(reelCenterX, reelCenterY);
    c.lineTo(reelCenterX + Math.cos(handleAngle) * 13 * reelScale, reelCenterY + Math.sin(handleAngle) * 11 * reelScale);
    c.stroke();
    const knobX = reelCenterX + Math.cos(handleAngle) * 13 * reelScale;
    const knobY = reelCenterY + Math.sin(handleAngle) * 11 * reelScale;
    c.fillStyle = seaReel ? "#d9eaf4" : "#d0b17b";
    c.beginPath();
    c.arc(knobX, knobY, 2.8 * reelScale, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "rgba(255,255,255,.48)";
    c.lineWidth = 0.75;
    c.beginPath();
    c.arc(knobX - 0.45, knobY - 0.45, 1.5 * reelScale, Math.PI * 1.05, Math.PI * 1.8);
    c.stroke();

    // Tapered carbon blank with a narrow specular edge.
    const blank = c.createLinearGradient(grip.x, grip.y, tip.x, tip.y);
    blank.addColorStop(0, rodFinish.blank[0]);
    blank.addColorStop(0.22, rodFinish.blank[1]);
    blank.addColorStop(0.58, rodFinish.blank[1]);
    blank.addColorStop(1, rodFinish.blank[2]);
    c.strokeStyle = blank;
    c.lineWidth = Math.max(2.1, w * (this.rodId === "sea" ? 0.0045 : this.rodId === "spinning" ? 0.0028 : 0.0032));
    c.beginPath();
    c.moveTo(curve.x0, curve.y0);
    c.bezierCurveTo(curve.x1, curve.y1, curve.x2, curve.y2, curve.x3, curve.y3);
    c.stroke();

    c.strokeStyle = rodFinish.accent;
    c.lineWidth = Math.max(0.7, w * 0.0009);
    c.beginPath();
    c.moveTo(curve.x0, curve.y0 - 1.5);
    c.bezierCurveTo(curve.x1, curve.y1 - 1.5, curve.x2, curve.y2 - 1.2, curve.x3, curve.y3 - 0.6);
    c.stroke();

    // Line guides: the heavy sea blank has larger reinforced rings.
    const guideTs = this.rodId === "sea" ? [0.29, 0.48, 0.65, 0.79, 0.9, 0.975] : [0.34, 0.57, 0.77, 0.91, 0.985];
    for (const t of guideTs) {
      const p = this.rodPoint(t, curve);
      const r = (2.3 - t * 1.15) * (this.rodId === "sea" ? 1.28 : this.rodId === "spinning" ? 0.92 : 1);
      c.strokeStyle = this.rodId === "sea" ? "rgba(205, 225, 239, .96)" : "rgba(224, 210, 174, .88)";
      c.lineWidth = this.rodId === "sea" ? 1.35 : 1;
      c.beginPath();
      c.ellipse(p.x, p.y, r, r * 1.45, -0.24, 0, Math.PI * 2);
      c.stroke();
    }

    // Fine decorative wraps and reinforced guide feet make the blank read as real tackle.
    for (const t of guideTs) {
      const p = this.rodPoint(t, curve);
      c.strokeStyle = this.rodId === "sea" ? "rgba(205,225,239,.82)" : "rgba(225,194,132,.82)";
      c.lineWidth = this.rodId === "sea" ? 1.8 : 1.25;
      c.beginPath();
      c.moveTo(p.x - 2.8, p.y + 2.4);
      c.lineTo(p.x + 2.8, p.y - 2.4);
      c.stroke();
      c.strokeStyle = "rgba(12,23,20,.72)";
      c.lineWidth = 0.7;
      c.beginPath();
      c.moveTo(p.x - 2, p.y + 3.2);
      c.lineTo(p.x + 2, p.y - 1.4);
      c.stroke();
    }

    // A subtle maker's stripe and fine carbon highlights follow the bending blank.
    c.strokeStyle = "rgba(255,255,255,.22)";
    c.lineWidth = Math.max(0.55, w * 0.00055);
    c.beginPath();
    c.moveTo(curve.x0 + 2, curve.y0 - 3);
    c.bezierCurveTo(curve.x1 + 2, curve.y1 - 3, curve.x2 + 2, curve.y2 - 2, curve.x3 + 1, curve.y3 - 1);
    c.stroke();

    // Cork/EVA grip texture and reel seat collars.
    c.strokeStyle = "rgba(245,224,183,.34)";
    c.lineWidth = 0.8;
    for (let i = 1; i <= 5; i++) {
      const t = i / 6;
      const x = sx + (grip.x - sx) * t;
      const y = sy + (grip.y - sy) * t;
      c.beginPath();
      c.moveTo(x - 2.2, y - 3.4);
      c.lineTo(x + 2.2, y + 3.4);
      c.stroke();
    }
    c.strokeStyle = this.rodId === "sea" ? "#c5d9e8" : "#d8bd87";
    c.lineWidth = 1.7;
    c.beginPath();
    c.moveTo(reelX - 2, reelY - 7);
    c.lineTo(reelX + 14, reelY + 8);
    c.stroke();

    // Spool lip and perforated rotor detail catch the light as the handle turns.
    c.strokeStyle = seaReel ? "rgba(220,237,248,.9)" : "rgba(225,205,165,.9)";
    c.lineWidth = 1;
    c.beginPath();
    c.ellipse(reelCenterX, reelCenterY, w * 0.014 * reelScale, h * 0.010 * reelScale, -0.22, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = seaReel ? "rgba(165,197,219,.8)" : "rgba(193,158,105,.8)";
    c.lineWidth = 0.8;
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + handleAngle * 0.12;
      c.beginPath();
      c.moveTo(reelCenterX + Math.cos(a) * 3, reelCenterY + Math.sin(a) * 2.5);
      c.lineTo(reelCenterX + Math.cos(a) * 7, reelCenterY + Math.sin(a) * 5.5);
      c.stroke();
    }

    // The line always starts at the very tip; it slackens gently while waiting.
    if (this.lineVisible || this.state === "casting") {
      const castProgress = this.state === "casting" ? Math.min(1, Math.max(0, (this.time - this.castStarted) / 520)) : 1;
      const castEase = castProgress * castProgress * (3 - 2 * castProgress);
      const fx = w * 0.685 + this.floatSway;
      const fy = h * (0.588 + this.floatDip * 0.028);
      const drawLinePath = () => {
        c.beginPath();
        c.moveTo(tip.x, tip.y);
        if (this.state === "casting") {
          const endX = tip.x + (fx - tip.x) * castEase;
          const endY = tip.y + (fy - tip.y) * castEase - Math.sin(castProgress * Math.PI) * h * 0.12;
          c.quadraticCurveTo(tip.x + (endX - tip.x) * 0.52, Math.min(tip.y, endY) - h * 0.12, endX, endY);
        } else if (this.state === "reeling") {
          const slack = 1 - this.lineTension;
          c.bezierCurveTo(w * (0.53 + slack * 0.035), h * (0.55 + slack * 0.08), w * 0.60, h * 0.64, w * 0.625, h * 0.705);
        } else {
          const slack = 1 - this.lineTension;
          c.bezierCurveTo(w * 0.535, h * (0.49 + slack * 0.085), w * 0.61, h * (0.55 + slack * 0.07), fx, fy);
        }
      };
      // A soft dark edge keeps the fine monofilament readable against bright water.
      c.strokeStyle = "rgba(8, 22, 20, .48)";
      c.lineWidth = 2.1;
      c.shadowColor = "rgba(10, 25, 22, .5)";
      c.shadowBlur = 2;
      drawLinePath();
      c.stroke();
      // Cool, narrow highlight gives the line a glass-like filament appearance.
      c.strokeStyle = this.state === "reeling" ? "rgba(222, 244, 235, .96)" : "rgba(249, 244, 220, .88)";
      c.lineWidth = 0.78;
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
