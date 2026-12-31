// Stains on the ground: blood, acid and burnt earth. Every shape is painted once and then only stamped onto the map.
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.DrawParts = DH.ENGINE.DrawParts || {}; // functions shared between the files in this folder

  const SIZE = 192; // pixels of one stamp
  const SHAPES = 7; // different shapes of each kind
  const FLAT = 0.62; // the ground is seen at an angle
  const DRY_SECONDS = 7; // fresh blood turns brown
  // rim, body and wet middle of a splatter; the colors darken the ground below and do not cover it
  const SPLATTERS = {
    blood: ["#5e1712", "#8f1f18", "#6b0f0d"],
    dried: ["#6e4638", "#84503f", "#6a3a2e"],
    acid: ["#4f8a1e", "#8fd23a", "#6db32a"],
  };
  const stamps = {}; // kind -> list of canvases

  /** The same numbers for the same shape on every start. */
  function randomFrom(seed) {
    let n = seed * 7919 + 17;
    return function () { n = (n * 16807) % 2147483647; return n / 2147483647; };
  }

  /** Closed line around the middle with soft bulges and a few long fingers. */
  function blob(g, rnd, r, rough, fingers) {
    const n = 26;
    const pts = [];
    const p1 = rnd() * 6.3, p2 = rnd() * 6.3;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2;
      let d = r * (1 + rough * (0.5 * Math.sin(a * 2 + p1) + 0.35 * Math.sin(a * 5 + p2) + (rnd() - 0.5) * 0.7));
      if (rnd() < fingers) d *= 1.25 + rnd() * 0.35;
      pts.push([Math.cos(a) * d, Math.sin(a) * d]);
    }
    g.beginPath();
    for (let i = 0; i <= n; i++) {
      const p = pts[i % n], q = pts[(i + 1) % n];
      const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      if (i === 0) g.moveTo(mx, my); else g.quadraticCurveTo(p[0], p[1], mx, my);
    }
    g.closePath();
  }

  function canvas() {
    const c = document.createElement("canvas");
    c.width = c.height = SIZE;
    const g = c.getContext("2d");
    g.translate(SIZE / 2, SIZE / 2);
    return { image: c, g: g };
  }

  /** A pool with drops that flew mostly to one side. Same shape number = same outline, whatever the color. */
  function paintSplatter(shape, colors) {
    const rnd = randomFrom(shape + 1);
    const c = canvas();
    const g = c.g;
    const side = rnd() * Math.PI * 2;
    const drops = [];
    for (let i = 0; i < 26; i++) {
      const a = side + (rnd() - 0.5) * (i < 17 ? 1.9 : 6.3);
      const d = 36 + Math.pow(rnd(), 1.5) * 50;
      drops.push({ a: a, d: d, r: (1.2 + rnd() * 4.6) * (1.25 - d / 110), long: 1 + rnd() * 1.7 });
    }
    const draw = function (grow) {
      drops.forEach(function (p) {
        g.save();
        g.rotate(p.a); g.translate(p.d, 0);
        g.beginPath(); g.ellipse(0, 0, Math.max(0.4, p.r * p.long + grow), Math.max(0.4, p.r + grow), 0, 0, Math.PI * 2); g.fill();
        g.restore();
      });
    };
    const outline = randomFrom(shape + 50);
    const seeds = [outline() * 1000, outline() * 1000];
    g.fillStyle = colors[0]; blob(g, randomFrom(seeds[0]), 35, 0.3, 0.16); g.fill(); draw(0.9);
    g.fillStyle = colors[1]; g.save(); g.scale(0.93, 0.93); blob(g, randomFrom(seeds[0]), 35, 0.3, 0.16); g.fill(); g.restore(); draw(-0.4);
    // thicker where it has run together
    g.fillStyle = colors[2]; g.globalAlpha = 0.75;
    g.translate(Math.cos(side) * -5, Math.sin(side) * -5);
    blob(g, randomFrom(seeds[1]), 20, 0.4, 0.1); g.fill();
    return c.image;
  }

  /** Burnt earth: soot that thins out to a frayed edge, thrown outwards in streaks, with grey ash in the middle. */
  function paintScorch(shape) {
    const rnd = randomFrom(shape + 90);
    const c = canvas();
    const g = c.g;
    const soft = function (x, y, r, color, alpha) {
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, "rgba(" + color + ", " + alpha + ")");
      grad.addColorStop(0.5, "rgba(" + color + ", " + alpha * 0.55 + ")");
      grad.addColorStop(1, "rgba(" + color + ", 0)");
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    };
    for (let i = 0; i < 46; i++) {
      const a = rnd() * Math.PI * 2;
      const d = Math.sqrt(rnd()) * 54;
      soft(Math.cos(a) * d, Math.sin(a) * d, 14 + rnd() * 22, "38, 27, 20", 0.2);
    }
    for (let i = 0; i < 22; i++) { // streaks
      const a = rnd() * Math.PI * 2;
      const from = 24 + rnd() * 24;
      const to = Math.min(92, from + 16 + rnd() * 34);
      const w = 4 + rnd() * 6;
      g.save();
      g.rotate(a);
      const grad = g.createLinearGradient(from, 0, to, 0);
      grad.addColorStop(0, "rgba(36, 25, 18, 0.24)");
      grad.addColorStop(1, "rgba(36, 25, 18, 0)");
      g.fillStyle = grad;
      g.beginPath(); g.moveTo(from, -w); g.lineTo(to, 0); g.lineTo(from, w); g.fill();
      g.restore();
    }
    for (let i = 0; i < 9; i++) {
      const a = rnd() * Math.PI * 2;
      soft(Math.cos(a) * rnd() * 20, Math.sin(a) * rnd() * 20, 9 + rnd() * 9, "128, 114, 102", 0.2);
    }
    for (let i = 0; i < 40; i++) { // crumbs
      const a = rnd() * Math.PI * 2;
      const d = 14 + rnd() * 66;
      g.fillStyle = rnd() < 0.3 ? "rgba(136, 122, 108, 0.5)" : "rgba(26, 18, 13, 0.6)";
      g.beginPath(); g.ellipse(Math.cos(a) * d, Math.sin(a) * d, 0.8 + rnd() * 1.7, 0.7 + rnd(), a, 0, Math.PI * 2); g.fill();
    }
    return c.image;
  }

  function stamp(kind, seed) {
    if (!stamps[kind]) {
      stamps[kind] = [];
      for (let i = 0; i < SHAPES; i++) stamps[kind].push(kind === "scorch" ? paintScorch(i) : paintSplatter(i, SPLATTERS[kind]));
    }
    return stamps[kind][Math.floor(seed * SHAPES) % SHAPES];
  }

  /** Paints all shapes ahead, so the first shot of a battle does not stutter. */
  function prepareStains() { ["scorch", "blood", "dried", "acid"].forEach(function (kind) { stamp(kind, 0); }); }

  function drawDecals(ctx, state) {
    ctx.save();
    ctx.globalCompositeOperation = "multiply"; // the ground stays visible below
    state.decals.forEach(function (d) {
      const age = d.maxLife - d.life;
      const alpha = U.clamp(d.life / 5, 0, 1);
      const scorch = d.type === "scorch";
      const spread = scorch ? 1 : 0.6 + 0.4 * (1 - Math.pow(1 - Math.min(1, age / 0.5), 3)); // blood runs apart
      const size = d.radius * (scorch ? 2.9 : 4.6) * (scorch ? 1 : 0.8 + 0.45 * ((d.seed * 13) % 1)) * spread;
      const layer = function (kind, a) {
        if (a <= 0.01) return;
        ctx.globalAlpha = a;
        ctx.drawImage(stamp(kind, d.seed), -size / 2, -size / 2, size, size);
      };
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.scale(1, FLAT);
      ctx.rotate(d.seed * 97);
      if (d.type === "blood") {
        const dry = U.clamp((age - 1.5) / DRY_SECONDS, 0, 1);
        layer("blood", alpha * (1 - dry) * 0.95);
        layer("dried", alpha * dry * 0.95);
      } else {
        layer(d.type, alpha * (scorch ? 0.9 : 0.95));
      }
      ctx.restore();
    });
    ctx.restore();
  }

  Object.assign(P, { drawDecals: drawDecals, prepareStains: prepareStains });
})(window.Deadhold);
