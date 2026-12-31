// Fire: burning ground, burning figures and fireballs. The flames are a short film that is calculated once at the start.
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.DrawParts = DH.ENGINE.DrawParts || {}; // functions shared between the files in this folder

  const FRAMES = 24;
  const W = 56;
  const H = 88;
  const FPS = 20;
  const PUFF = 96;
  const PUFFS = 4;
  let film = null; // one strip per flame shape
  let puffs = null; // { fire: [...], smoke: [...] }
  let embers = null;

  function hash(x, y, z) {
    const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
    return v - Math.floor(v);
  }

  /** Smooth noise that repeats after "period" steps in y, so the film can run in a loop. */
  function noise(x, y, seed, period) {
    const xi = Math.floor(x), yi = Math.floor(y);
    let fx = x - xi, fy = y - yi;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const y0 = ((yi % period) + period) % period, y1 = (y0 + 1) % period;
    return U.lerp(U.lerp(hash(xi, y0, seed), hash(xi + 1, y0, seed), fx), U.lerp(hash(xi, y1, seed), hash(xi + 1, y1, seed), fx), fy);
  }

  function clouds(x, y, seed, period) {
    return noise(x, y, seed, period) * 0.55 + noise(x * 2, y * 2, seed + 5, period * 2) * 0.3 + noise(x * 4, y * 4, seed + 9, period * 4) * 0.15;
  }

  // Heat 0..1 -> color: soot red at the edge, orange, yellow, nearly white in the core
  const HEAT = [[0, 120, 22, 6, 0], [0.16, 168, 36, 8, 0.5], [0.38, 232, 84, 14, 0.88], [0.62, 255, 152, 32, 0.96], [0.82, 255, 216, 96, 1], [1, 255, 246, 200, 1]];

  function heatColor(data, i, heat) {
    let k = 1;
    while (k < HEAT.length - 1 && heat > HEAT[k][0]) k++;
    const a = HEAT[k - 1], b = HEAT[k];
    const t = U.clamp((heat - a[0]) / (b[0] - a[0]), 0, 1);
    for (let c = 0; c < 3; c++) data[i + c] = U.lerp(a[c + 1], b[c + 1], t);
    data[i + 3] = U.lerp(a[4], b[4], t) * 255;
  }

  function paint(w, h, pixel) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d");
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) pixel(img.data, (y * w + x) * 4, x, y);
    g.putImageData(img, 0, 0);
    return c;
  }

  function flameFilm(seed) {
    const period = 4; // noise steps that pass by during one loop
    return paint(W * FRAMES, H, function (data, i, px, py) {
      const frame = Math.floor(px / W);
      const up = 1 - py / H; // 0 = ground, 1 = tip
      const rise = frame / FRAMES * period;
      const x = (px % W) / W * 2 - 1;
      const flow = up * 3.2 - rise;
      const sway = (noise(seed, up * 1.6 - rise, seed + 20, period) - 0.5) * 1.1 * up;
      const width = 0.72 * Math.pow(1 - up, 0.62) * (0.55 + Math.min(1, up * 6) * 0.45);
      const side = Math.abs(x + sway) / Math.max(0.03, width);
      const n = clouds(x * 2.3 + seed * 7, flow, seed, period);
      let heat = 1.25 - side * 0.85 - up * 0.75 + (n - 0.5) * (1.1 + up * 2.2);
      heat *= U.clamp(0.25 + up * 7, 0, 1) * U.clamp(up * 30, 0, 1) * U.clamp((1 - Math.abs(x)) * 6, 0, 1) * U.clamp((1 - up) * 8, 0, 1);
      heatColor(data, i, U.clamp(heat, 0, 1));
    });
  }

  function puff(seed, fire) {
    return paint(PUFF, PUFF, function (data, i, px, py) {
      const x = px / PUFF * 2 - 1, y = py / PUFF * 2 - 1;
      const n = clouds(x * 2.6 + 9, y * 2.6 + 9, seed, 64);
      const edge = 1 - Math.hypot(x, y) + (n - 0.5) * 0.9;
      if (fire) { heatColor(data, i, U.clamp(edge * 1.25 * U.clamp((1 - Math.hypot(x, y)) * 5, 0, 1), 0, 1)); return; }
      const light = 34 + n * 58 - y * 16; // lit from above
      data[i] = light * 1.08; data[i + 1] = light; data[i + 2] = light * 0.94;
      data[i + 3] = U.clamp(edge * 2.4, 0, 1) * U.clamp((1 - Math.hypot(x, y)) * 4, 0, 1) * 235;
    });
  }

  /** Glowing cracks in black ground with a frayed edge. */
  function paintEmbers() {
    return paint(160, 160, function (data, i, px, py) {
      const x = px / 80 - 1, y = py / 80 - 1;
      const n = clouds(x * 4 + 9, y * 4 + 9, 3, 64);
      const inside = U.clamp((1 - Math.hypot(x, y) + (n - 0.5) * 0.7) * 3, 0, 1) * U.clamp((1 - Math.hypot(x, y)) * 6, 0, 1);
      const glow = U.clamp((clouds(x * 7 + 40, y * 7 + 40, 8, 64) - 0.42) * 2.6, 0, 1); // patches of embers
      data[i] = 40 + glow * 200; data[i + 1] = 18 + glow * 72; data[i + 2] = 8 + glow * 8;
      data[i + 3] = inside * (0.55 + glow * 0.3) * 255;
    });
  }

  function prepareFire() {
    if (film) return;
    film = [1, 2, 3].map(flameFilm);
    puffs = { fire: [], smoke: [] };
    for (let i = 0; i < PUFFS; i++) { puffs.fire.push(puff(i + 1, true)); puffs.smoke.push(puff(i + 11, false)); }
    embers = paintEmbers();
  }

  /** One flame standing on (x, y). n = its number, so that no two burn in step. */
  function drawFlameFilm(ctx, x, y, height, time, n) {
    prepareFire();
    const t = time * FPS * (0.85 + (n * 37 % 10) * 0.03) + n * 7.3;
    const frame = Math.floor(t) % FRAMES;
    const w = height * W / H * (1.35 + (n * 13 % 5) * 0.12);
    ctx.save();
    ctx.translate(x, y);
    if (n % 2) ctx.scale(-1, 1);
    ctx.drawImage(film[n % film.length], frame * W, 0, W, H, -w / 2, -height * 0.95, w, height);
    ctx.restore();
  }

  function drawPuff(ctx, kind, n, x, y, r, angle, alpha) {
    if (alpha <= 0.01 || r <= 0) return;
    ctx.save();
    ctx.globalAlpha *= Math.min(1, alpha);
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.drawImage(puffs[kind][n % PUFFS], -r, -r, r * 2, r * 2);
    ctx.restore();
  }

  function strength(z) { return U.clamp(z.life / 1.4, 0, 1) * U.clamp((z.maxLife - z.life) / 0.3, 0, 1); }

  /** Glowing ground below the flames, in the coordinates of the zone. */
  function drawBurningGround(ctx, z, time) {
    prepareFire();
    const power = U.clamp(z.life / 1.4, 0, 1);
    const r = z.radius * 1.06;
    ctx.save();
    ctx.scale(1, 0.7);
    ctx.globalAlpha = power;
    ctx.drawImage(embers, -r, -r, r * 2, r * 2);
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    const a = (0.34 + 0.05 * Math.sin(time * 13) + 0.03 * Math.sin(time * 29)) * power;
    g.addColorStop(0, "rgba(255, 120, 30, " + a + ")");
    g.addColorStop(1, "rgba(255, 70, 10, 0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  /** Adds every flame at its own depth, so the dead walk through the fire and not below it. */
  function addFlames(ctx, drawList, state) {
    state.zones.forEach(function (z, zi) {
      if (z.type !== "napalm" && z.type !== "fire") return;
      const power = strength(z);
      if (power < 0.03) return;
      const count = z.type === "napalm" ? 44 : Math.round(U.clamp(z.radius / 3, 10, 20));
      const base = z.type === "napalm" ? 56 : 38;
      const seed = Math.round(z.x * 3 + z.y * 7);
      for (let i = 0; i < count; i++) {
        const r1 = hash(i, seed, 1), r2 = hash(i, seed, 2);
        const a = i * 2.39996 + r1 * 0.9; // golden angle, a little shaken
        const d = Math.sqrt((i + 0.5) / count) * z.radius * 0.86;
        const x = z.x + Math.cos(a) * d;
        const y = z.y + Math.sin(a) * d * 0.7;
        const middle = 1 - d / z.radius * 0.45; // highest in the middle
        // each flame flares up and sinks again on its own
        const height = base * (0.6 + r2 * 0.75) * middle * (0.86 + 0.14 * Math.sin(state.time * (2 + r1 * 3) + i * 2)) * (0.3 + 0.7 * power);
        drawList.push({ y: y, draw: function () {
          ctx.save();
          ctx.globalAlpha = Math.min(1, power * 1.6) * 0.93;
          drawFlameFilm(ctx, x, y + 3, height, state.time, i + zi * 5);
          ctx.restore();
        } });
      }
      const wisps = z.type === "napalm" ? 9 : 3;
      drawList.push({ y: z.y + z.radius * 0.7, draw: function () {
        for (let i = 0; i < wisps; i++) {
          const k = (state.time * 0.55 + i / wisps) % 1;
          const x = z.x + (hash(i, seed, 4) - 0.5) * z.radius * 1.2 + k * 16;
          const y = z.y + (hash(i, seed, 5) - 0.5) * z.radius * 0.6 - base * 0.7 - k * 62;
          drawPuff(ctx, "smoke", i, x, y, (0.16 + k * 0.24) * Math.min(80, z.radius), k * 1.5 + i, Math.sin(k * Math.PI) * 0.34 * power);
        }
      } });
    });
  }

  /** Billowing ball: glowing at first, then it rises as dark smoke. */
  function drawFireball(ctx, f) {
    prepareFire();
    const t = 1 - f.life / f.maxLife;
    const grow = 1 - Math.pow(1 - Math.min(1, t * 3.2), 3);
    const smoke = U.clamp((t - 0.06) / 0.3, 0, 1) * (1 - U.clamp((t - 0.45) / 0.55, 0, 1));
    const fire = 1 - U.clamp((t - 0.14) / 0.34, 0, 1);
    ctx.save();
    ctx.translate(f.x, f.y - 8 - t * f.size * 1.5);
    const each = function (kind, scale, alpha) {
      for (let i = 0; i < 9; i++) {
        const a = f.seed + i * 2.4;
        const d = i === 0 ? 0 : f.size * (0.5 + 0.2 * Math.sin(f.seed + i * 5)) * grow;
        const r = f.size * (0.66 + 0.16 * Math.sin(f.seed * 3 + i * 7)) * grow * (1 + t * 0.6) * scale;
        drawPuff(ctx, kind, i, Math.cos(a) * d, Math.sin(a) * d * 0.75 - f.size * 0.3 * grow, r, f.seed + i + t * (i % 2 ? 1.2 : -1.2), alpha);
      }
    };
    each("smoke", 1.15, smoke * 0.42);
    each("fire", 1, fire * 0.9);
    ctx.restore();
  }

  Object.assign(P, {
    prepareFire: prepareFire,
    drawFlameFilm: drawFlameFilm,
    drawBurningGround: drawBurningGround,
    addFlames: addFlames,
    drawFireball: drawFireball,
  });
})(window.Deadhold);
