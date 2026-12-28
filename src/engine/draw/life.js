// Life in the background: fires, smoke, lost walkers, crows, birds, rats, leaves and shadows of clouds.
// Only pictures, driven by the clock of the battle: nothing here can be clicked, shot or stored.
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.DrawParts = DH.ENGINE.DrawParts || {}; // functions shared between the files in this folder

  const CROW_SCARE = 62; // somebody this close makes a crow fly away
  const CROW_AWAY = 24; // seconds until it is back
  const BIRDS_EVERY = 31;
  const BIRDS_FLIGHT = 13;
  const AIR = {
    leaves: { count: 11, size: 3.4, colors: ["#c8792c", "#a8542a", "#d2a23c"], alpha: 0.7, vx: 26, vy: 13 },
    ash: { count: 12, size: 1.7, colors: ["#3a3632", "#6d665d"], alpha: 0.45, vx: 15, vy: -7 },
    dust: { count: 14, size: 1.3, colors: ["#e9dfc2"], alpha: 0.28, vx: 4, vy: -3 },
    fireflies: { count: 12, size: 1.5, colors: ["#e6ff8a"], alpha: 0.85, vx: 5, vy: 2 },
  };

  const crowStates = new WeakMap(); // battle -> since when each crow is in the air
  const DULL_SIZE = 72;
  const DULL_SCALE = 2;
  let dullCanvas = null;
  let glowImage = null;
  let shadeImage = null;

  /** Steady pseudo random number for the n-th thing, so nothing has to be stored. */
  function rnd(n) {
    const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return v - Math.floor(v);
  }

  /** A soft round spot, painted once. */
  function spot(color) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    grad.addColorStop(0, "rgba(" + color + ", 1)");
    grad.addColorStop(0.45, "rgba(" + color + ", 0.42)");
    grad.addColorStop(1, "rgba(" + color + ", 0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    return c;
  }

  function drawGlow(ctx, x, y, rx, ry, alpha) {
    glowImage = glowImage || spot("255, 158, 58");
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = alpha;
    ctx.drawImage(glowImage, x - rx, y - ry, rx * 2, ry * 2);
    ctx.restore();
  }

  function tongue(ctx, x, y, w, h, sway, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.bezierCurveTo(x - w * 0.72, y - h * 0.42, x - w * 0.12 + sway * 0.4, y - h * 0.55, x + sway, y - h);
    ctx.bezierCurveTo(x + w * 0.2 + sway * 0.4, y - h * 0.58, x + w * 0.74, y - h * 0.38, x + w / 2, y);
    ctx.quadraticCurveTo(x, y + w * 0.22, x - w / 2, y);
    ctx.fill();
  }

  function drawFlame(ctx, x, y, h, time) {
    const seed = x * 0.37 + y * 0.11;
    const beat = Math.sin(time * 9 + seed) * 0.5 + Math.sin(time * 15.3 + seed * 2.1) * 0.5;
    const sway = (Math.sin(time * 5.1 + seed) + Math.sin(time * 8.7 + seed * 1.7) * 0.5) * h * 0.09;
    const height = h * (1 + beat * 0.13);
    drawGlow(ctx, x, y - h * 0.35, h * 1.9, h * 1.5, 0.3 + beat * 0.06);
    tongue(ctx, x, y, h * 0.62, height, sway, "rgba(226, 84, 24, 0.95)");
    tongue(ctx, x + h * 0.02, y, h * 0.44, height * 0.72, sway * 0.8, "#f79a2b");
    tongue(ctx, x, y, h * 0.24, height * 0.42, sway * 0.5, "#ffe27a");
    // One spark at a time
    const k = (time * 0.7 + rnd(seed)) % 1;
    ctx.fillStyle = "rgba(255, 190, 90, " + (0.8 * (1 - k)).toFixed(2) + ")";
    ctx.fillRect(x + Math.sin(k * 6 + seed) * h * 0.22, y - h * (0.8 + k * 1.1), 1.5, 1.5);
  }

  function drawSmoke(ctx, x, y, size, time, alpha) {
    ctx.save();
    for (let i = 0; i < 8; i++) {
      const k = (time * 0.07 + i / 8 + rnd(x)) % 1;
      const r = size * (0.32 + k * 0.85);
      const px = x + k * k * size * 3 + Math.sin(k * 7 + i) * 3;
      const py = y - k * size * 5;
      ctx.globalAlpha = alpha * Math.min(1, k * 6) * (1 - k);
      ctx.fillStyle = "#35302d";
      ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#6b645e";
      ctx.beginPath(); ctx.arc(px - r * 0.2, py - r * 0.22, r * 0.68, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  /** To and fro with a rest at both ends: { x, y, moving, facing, walked } */
  function wander(x1, y1, x2, y2, speed, rest, time) {
    const length = U.dist(x1, y1, x2, y2);
    const walk = length / speed;
    const t = time % (2 * (walk + rest));
    const back = t >= walk + rest;
    const part = back ? t - walk - rest : t;
    const k = Math.min(1, part / walk);
    const at = back ? 1 - k : k;
    return { x: U.lerp(x1, x2, at), y: U.lerp(y1, y2, at), moving: k < 1, right: (x2 > x1) !== back, walked: Math.min(part, walk) * speed };
  }

  function drawWalker(ctx, w, index, time) {
    const crawls = !!w[4];
    const at = wander(w[0], w[1], w[2], w[3], crawls ? 3.5 : 6, 5, time + rnd(index + w[0]) * 40);
    const height = crawls ? 30 : 35;
    const sway = Math.sin(time * 1.3 + index) * 0.04;
    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = "#17110b";
    ctx.beginPath(); ctx.ellipse(at.x, at.y + 1, crawls ? 15 : 10, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    const lean = crawls ? (at.right ? 1.22 : -1.22) : sway;
    const reach = crawls && at.moving ? Math.sin(time * 2.4) * 1.6 : 0;
    // Painted apart and darkened: smaller and duller than a real enemy, so nobody aims at it
    dullCanvas = dullCanvas || document.createElement("canvas");
    dullCanvas.width = dullCanvas.height = DULL_SIZE * DULL_SCALE;
    const g = dullCanvas.getContext("2d");
    g.scale(DULL_SCALE, DULL_SCALE);
    P.drawFigure(g, "enemy_walker", at.moving && !crawls ? "shamble" : null, at.walked, DULL_SIZE / 2 + reach - (crawls ? (at.right ? 13 : -13) : 0), DULL_SIZE - 14, height, !at.right, lean, 1, 1);
    g.globalCompositeOperation = "source-atop";
    g.fillStyle = "rgba(38, 42, 40, 0.45)";
    g.fillRect(0, 0, DULL_SIZE, DULL_SIZE);
    ctx.drawImage(dullCanvas, at.x - DULL_SIZE / 2, at.y - DULL_SIZE + 14, DULL_SIZE, DULL_SIZE);
  }

  /** Is somebody close enough to scare the crow? */
  function disturbed(state, x, y) {
    const close = function (u) { return u.alive && Math.abs(u.x - x) < CROW_SCARE && Math.abs(u.y - y) < CROW_SCARE; };
    return close(state.hero) || state.enemies.some(close) || state.soldiers.some(close);
  }

  function drawCrowOnGround(ctx, x, y, time, seed) {
    const cycle = (time * 0.45 + seed) % 1;
    const peck = cycle < 0.4 ? Math.abs(Math.sin(cycle / 0.4 * Math.PI * 3)) : 0;
    ctx.save();
    ctx.translate(x, y);
    if (Math.floor(time * 0.11 + seed * 5) % 2) ctx.scale(-1, 1);
    ctx.fillStyle = "rgba(16, 12, 8, 0.3)";
    ctx.beginPath(); ctx.ellipse(1, 1, 7, 2.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#14110f"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-1, 1); ctx.lineTo(-1, -3); ctx.moveTo(1.5, 1); ctx.lineTo(1.5, -3); ctx.stroke();
    ctx.fillStyle = "#1d1b20";
    ctx.beginPath(); ctx.ellipse(0, -5, 5.6, 3.1, -0.25 + peck * 0.45, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-4, -5); ctx.lineTo(-10, -4 - peck * 3); ctx.lineTo(-4, -2.6); ctx.fill();
    ctx.beginPath(); ctx.arc(5 + peck, -8 + peck * 6, 2.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#4d4740";
    ctx.beginPath(); ctx.moveTo(6.8 + peck, -8.8 + peck * 6); ctx.lineTo(10.4 + peck, -7.4 + peck * 7); ctx.lineTo(6.8 + peck, -7 + peck * 6); ctx.fill();
    ctx.restore();
  }

  function drawFlyingBird(ctx, x, y, size, flap, alpha) {
    const lift = Math.sin(flap) * size * 0.5;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#1d1b20";
    ctx.beginPath();
    ctx.moveTo(-size, -lift);
    ctx.quadraticCurveTo(-size * 0.45, -size * 0.32 - lift * 0.3, 0, -size * 0.1);
    ctx.quadraticCurveTo(size * 0.45, -size * 0.32 - lift * 0.3, size, -lift);
    ctx.quadraticCurveTo(size * 0.4, size * 0.02 - lift * 0.1, 0, size * 0.22);
    ctx.quadraticCurveTo(-size * 0.4, size * 0.02 - lift * 0.1, -size, -lift);
    ctx.fill();
    ctx.restore();
  }

  function crowsOf(state, life) {
    if (!crowStates.has(state)) crowStates.set(state, (life.crows || []).map(function () { return null; }));
    return crowStates.get(state);
  }

  function drawRat(ctx, r, index, time) {
    const pause = 9 + index * 4;
    const at = wander(r[0], r[1], r[2], r[3], 85, pause, time + index * 6.5);
    if (!at.moving) return;
    ctx.save();
    ctx.translate(at.x, at.y + Math.abs(Math.sin(time * 26)) * -1);
    if (!at.right) ctx.scale(-1, 1);
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = "#6b5048"; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(-5, -2); ctx.quadraticCurveTo(-10, -4 + Math.sin(time * 20) * 2, -14, -1); ctx.stroke();
    ctx.fillStyle = "#2f2925";
    ctx.beginPath(); ctx.ellipse(0, -2.4, 5.6, 2.7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(4, -4.4); ctx.lineTo(9.4, -1.6); ctx.lineTo(4, -0.4); ctx.fill();
    ctx.restore();
  }

  function lifeOf(state) { return DH.DATA.LIFE[state.levelId]; }

  /** Below the figures. */
  function drawLifeGround(ctx, state) {
    const life = lifeOf(state);
    if (!life) return;
    const time = state.time;
    if (life.outside) {
      shadeImage = shadeImage || spot("34, 30, 28");
      ctx.save();
      ctx.globalAlpha = 0.15;
      for (let i = 0; i < 3; i++) {
        const w = 420 + i * 90;
        const x = (time * (9 + i * 2) + i * 700) % (U.WIDTH + w * 2) - w;
        ctx.drawImage(shadeImage, x - w / 2, 60 + i * 230 - w * 0.22, w, w * 0.5);
      }
      ctx.restore();
    }
    (life.walkers || []).forEach(function (w, i) { drawWalker(ctx, w, i, time); });
    (life.rats || []).forEach(function (r, i) { drawRat(ctx, r, i, time); });
    (life.flames || []).forEach(function (f) { drawFlame(ctx, f[0], f[1], f[2], time); });
    (life.burning || []).forEach(function (f) { drawFlame(ctx, f[0], f[1], f[2], time); });

    const crows = crowsOf(state, life);
    (life.crows || []).forEach(function (c, i) {
      if (crows[i] !== null && time - crows[i] > CROW_AWAY) crows[i] = null;
      if (crows[i] === null && disturbed(state, c[0], c[1])) crows[i] = time;
      if (crows[i] === null) drawCrowOnGround(ctx, c[0], c[1], time, rnd(c[0]));
    });
  }

  /** Above the figures, below shots and texts. */
  function drawLifeSky(ctx, state) {
    const life = lifeOf(state);
    if (!life) return;
    const time = state.time;
    (life.smoke || []).forEach(function (s) { drawSmoke(ctx, s[0], s[1], 8, time, 0.45); });
    (life.burning || []).forEach(function (f) { drawSmoke(ctx, f[0], f[1] - f[2], 13, time, 0.55); });

    const crows = crowsOf(state, life);
    (life.crows || []).forEach(function (c, i) {
      const gone = crows[i] === null ? 99 : time - crows[i];
      if (gone > 5) return;
      const side = c[0] > U.WIDTH / 2 ? 1 : -1;
      drawFlyingBird(ctx, c[0] + side * gone * 85, c[1] - 6 - gone * 95, 8 + gone, time * 19, Math.min(0.9, (5 - gone) * 0.5));
    });

    if (life.outside) {
      const flight = Math.floor(time / BIRDS_EVERY);
      const t = time % BIRDS_EVERY - 8;
      if (t > 0 && t < BIRDS_FLIGHT) {
        const k = t / BIRDS_FLIGHT;
        const right = rnd(flight) > 0.5;
        const y = 90 + rnd(flight + 9) * 380;
        const count = 3 + Math.floor(rnd(flight + 4) * 4);
        for (let b = 0; b < count; b++) {
          const lag = Math.ceil(b / 2) * 26;
          const x = -60 + k * (U.WIDTH + 260) - lag;
          const by = y + (b % 2 ? -1 : 1) * Math.ceil(b / 2) * 15 - k * 70 + Math.sin(time * 1.4 + b) * 4;
          const bx = right ? x : U.WIDTH - x;
          const glide = Math.sin(time * 0.9 + b) > 0.35 ? 0.25 : 1;
          drawFlyingBird(ctx, bx + 26, by + 74, 6, time * 11 * glide + b, 0.12); // shadow on the ground
          drawFlyingBird(ctx, bx, by, 9, time * 11 * glide + b * 1.7, 0.66);
        }
      }
    }

    const air = AIR[life.air];
    for (let n = 0; n < air.count; n++) {
      const w = U.WIDTH + 60, h = U.HEIGHT + 60;
      const x = (rnd(n) * w + time * air.vx * (0.6 + rnd(n + 40))) % w - 30 + Math.sin(time * 0.8 + n) * 12;
      const y = (((rnd(n + 80) * h + time * air.vy * (0.6 + rnd(n + 20))) % h) + h) % h - 30 + Math.cos(time * 0.7 + n * 2) * 9;
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = air.alpha * (life.air === "fireflies" ? Math.max(0, Math.sin(time * 1.1 + n * 2.3)) : 1);
      ctx.fillStyle = air.colors[n % air.colors.length];
      if (life.air === "leaves") ctx.rotate(time * (0.7 + rnd(n)) + n);
      if (life.air === "fireflies") { ctx.shadowColor = "#d8ff6a"; ctx.shadowBlur = 8; }
      ctx.beginPath();
      ctx.ellipse(0, 0, air.size, life.air === "leaves" ? air.size * (0.25 + 0.3 * Math.abs(Math.sin(time * 1.7 + n))) : air.size, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  Object.assign(P, { drawLifeGround: drawLifeGround, drawLifeSky: drawLifeSky });
})(window.Deadhold);
