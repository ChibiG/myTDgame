// Napalm strike: jet, falling bombs, fireballs and the burning ground
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.DrawParts = DH.ENGINE.DrawParts || {}; // functions shared between the files in this folder

  const JET_SPEED = 1700; // game units per second
  const JET_HEIGHT = 175;
  const FALL_SECONDS = 0.3;
  const INK = "#17100b";

  function shape(ctx, points, fill) {
    ctx.beginPath();
    points.forEach(function (p, i) { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
    ctx.closePath();
    ctx.fillStyle = fill; ctx.fill(); ctx.stroke();
  }

  /** Attack jet from the side, nose to the right. */
  function drawJet(ctx, time) {
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.lineJoin = "round"; ctx.lineCap = "round";
    const flicker = 14 + Math.sin(time * 90) * 7;
    [[1, "rgba(255, 128, 36, 0.85)"], [0.55, "#fff2b0"]].forEach(function (f) {
      ctx.fillStyle = f[1];
      ctx.beginPath(); ctx.moveTo(-60, -7 * f[0]); ctx.lineTo(-62 - (24 + flicker) * f[0], 0); ctx.lineTo(-60, 7 * f[0]); ctx.fill();
    });
    shape(ctx, [[-6, -6], [-34, -30], [-48, -30], [-38, -4]], "#4c5744"); // far wing
    shape(ctx, [[-44, -8], [-64, -36], [-76, -36], [-66, -4]], "#69775a"); // fin
    ctx.beginPath(); // hull
    ctx.moveTo(74, 3);
    ctx.quadraticCurveTo(46, -12, 10, -12); ctx.lineTo(-58, -9); ctx.lineTo(-62, 7); ctx.lineTo(12, 11);
    ctx.quadraticCurveTo(48, 12, 74, 3);
    ctx.closePath();
    ctx.fillStyle = "#77866a"; ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(20, 24, 16, 0.28)";
    ctx.beginPath(); ctx.moveTo(-60, 2); ctx.lineTo(70, 4); ctx.quadraticCurveTo(46, 11, 12, 10); ctx.lineTo(-61, 6); ctx.fill();
    ctx.beginPath(); ctx.moveTo(18, -11); ctx.quadraticCurveTo(28, -23, 42, -17); ctx.quadraticCurveTo(50, -12, 52, -8); ctx.closePath(); // canopy
    ctx.fillStyle = "#9fd4e6"; ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#f1ead6"; // teeth on the nose
    ctx.beginPath(); ctx.moveTo(68, 4); ctx.lineTo(62, 9); ctx.lineTo(58, 5); ctx.lineTo(53, 10); ctx.lineTo(49, 5); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = "#b8321f"; ctx.beginPath(); ctx.arc(57, -3, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2.6;
    shape(ctx, [[14, 3], [-20, 34], [-38, 34], [-24, 3]], "#5d6a50"); // near wing
    shape(ctx, [[-48, 1], [-66, 16], [-76, 16], [-68, 0]], "#5d6a50");
  }

  function jetX(strike) { return strike.x + (strike.time - strike.bombs[2].at + FALL_SECONDS) * JET_SPEED; }
  function jetY(strike) { return Math.max(74, strike.y - JET_HEIGHT); }

  /** On the ground: the shadow of the jet and where it is going to strike. */
  function drawAirstrikeGround(ctx, state) {
    state.airstrikes.forEach(function (s) {
      ctx.save();
      const first = s.bombs[0].at;
      if (s.time < first) {
        ctx.globalAlpha = 0.5 + 0.4 * Math.sin(s.time * 40);
        ctx.strokeStyle = "#ff5a26"; ctx.lineWidth = 3; ctx.setLineDash([9, 7]);
        const r = DH.DATA.GLOBAL_SKILLS.napalm.radius * (1.25 - 0.25 * (s.time / first));
        ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = "rgba(14, 10, 7, 0.34)";
      ctx.beginPath(); ctx.ellipse(jetX(s) - 10, s.y + 6, 68, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(jetX(s) - 14, s.y + 6, 13, 34, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
  }

  function drawBomb(ctx, strike, bomb) {
    const t = (strike.time - bomb.at + FALL_SECONDS) / FALL_SECONDS;
    if (bomb.done || t <= 0) return;
    const fromX = bomb.x - 70;
    ctx.save();
    ctx.translate(U.lerp(fromX, bomb.x, t), U.lerp(jetY(strike) + 16, bomb.y, t * t));
    ctx.rotate(0.25 + t * 0.95);
    ctx.strokeStyle = INK; ctx.lineWidth = 2;
    shape(ctx, [[-9, 0], [-17, -6], [-17, 6]], "#4c5744");
    ctx.beginPath(); ctx.ellipse(0, 0, 12, 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#8a9277"; ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#d8462a"; ctx.fillRect(2, -4.4, 3.5, 8.8);
    ctx.restore();
  }

  /** Billowing ball: bright at first, then it rises as dark smoke. */
  function drawFireball(ctx, f) {
    const t = 1 - f.life / f.maxLife;
    const grow = 1 - Math.pow(1 - Math.min(1, t * 3.2), 3);
    const smoke = U.clamp((t - 0.16) / 0.3, 0, 1);
    const fade = 1 - U.clamp((t - 0.5) / 0.5, 0, 1);
    ctx.save();
    ctx.translate(f.x, f.y - 8 - t * f.size * 1.5);
    const puffs = [];
    for (let i = 0; i < 8; i++) {
      const a = f.seed + i * 2.4;
      const d = i === 0 ? 0 : f.size * (0.42 + 0.2 * Math.sin(f.seed + i * 5)) * grow;
      puffs.push({ x: Math.cos(a) * d, y: Math.sin(a) * d * 0.72 - f.size * 0.3 * grow, r: f.size * (0.4 + 0.14 * Math.sin(f.seed * 3 + i * 7)) * grow * (1 + t * 0.35) });
    }
    const layer = function (color, scale, alpha, dy) {
      if (alpha <= 0.01) return;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      puffs.forEach(function (p) { ctx.moveTo(p.x + p.r * scale, p.y + dy); ctx.arc(p.x, p.y + dy, Math.max(0.1, p.r * scale), 0, Math.PI * 2); });
      ctx.fill();
    };
    layer("#1d1511", 1.1, fade * 0.8, 0); // dark edge, later the smoke
    layer("#5a463a", 0.92, fade * smoke * 0.55, -2);
    layer("#e2461a", 0.98, 1 - smoke, 0);
    layer("#ff9226", 0.74, 1 - smoke, 2);
    layer("#ffe27a", 0.46, 1 - U.clamp(t / 0.3, 0, 1), 4);
    ctx.restore();
  }

  function flame(ctx, h, w, bend, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-w, 0);
    ctx.bezierCurveTo(-w * 1.25, -h * 0.42, -w * 0.1 + bend * 0.3, -h * 0.55, bend, -h);
    ctx.bezierCurveTo(w * 0.35 + bend * 0.4, -h * 0.6, w * 1.3, -h * 0.4, w, 0);
    ctx.quadraticCurveTo(0, w * 0.55, -w, 0);
    ctx.fill();
  }

  /** The glow on the ground; the flames themselves stand between the figures. */
  function drawNapalmGround(ctx, z, time) {
    const alpha = U.clamp(z.life / 1.2, 0, 1);
    const g = ctx.createRadialGradient(0, 0, 6, 0, 0, z.radius);
    const beat = 0.06 * Math.sin(time * 11);
    g.addColorStop(0, "rgba(255, 214, 92, " + (0.62 + beat) * alpha + ")");
    g.addColorStop(0.5, "rgba(244, 96, 24, " + (0.5 + beat) * alpha + ")");
    g.addColorStop(0.82, "rgba(120, 28, 10, " + 0.42 * alpha + ")");
    g.addColorStop(1, "rgba(30, 14, 8, 0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, 0, z.radius, z.radius * 0.72, 0, 0, Math.PI * 2); ctx.fill();
  }

  /** Adds every tongue of fire at its own depth, so the dead walk through the flames and not below them. */
  function addNapalmFlames(ctx, drawList, state) {
    state.zones.forEach(function (z) {
      if (z.type !== "napalm") return;
      const alive = U.clamp(z.life / 1.6, 0, 1) * U.clamp((z.maxLife - z.life) / 0.25, 0, 1);
      for (let i = 0; i < 24; i++) {
        const a = i * 2.39996; // golden angle: evenly spread without a pattern
        const d = Math.sqrt((i + 0.5) / 24) * z.radius * 0.88;
        const x = z.x + Math.cos(a) * d;
        const y = z.y + Math.sin(a) * d * 0.7;
        const beat = 0.72 + 0.2 * Math.sin(state.time * (8 + i % 5) + i * 1.9) + 0.12 * Math.sin(state.time * 17 + i * 4.1);
        const h = (28 + (i * 7) % 24) * beat * alive;
        if (h < 2) continue;
        const w = 7.5 + (i * 5) % 6;
        const bend = Math.sin(state.time * 5 + i * 2.2) * 6;
        drawList.push({ y: y, draw: function () {
          ctx.save();
          ctx.translate(x, y);
          flame(ctx, h * 1.16 + 3, w + 1.8, bend, "rgba(74, 20, 8, 0.75)");
          flame(ctx, h, w, bend, "#f0541c");
          flame(ctx, h * 0.68, w * 0.68, bend * 0.7, "#ffa42e");
          flame(ctx, h * 0.38, w * 0.4, bend * 0.4, "#fff0a0");
          ctx.restore();
        } });
      }
    });
  }

  function drawAirstrikeSky(ctx, state) {
    state.fireballs.forEach(function (f) { drawFireball(ctx, f); });
    state.airstrikes.forEach(function (s) {
      s.bombs.forEach(function (b) { drawBomb(ctx, s, b); });
      const x = jetX(s);
      const y = jetY(s);
      const trail = ctx.createLinearGradient(x - 420, 0, x - 60, 0);
      trail.addColorStop(0, "rgba(240, 236, 226, 0)");
      trail.addColorStop(1, "rgba(240, 236, 226, 0.5)");
      ctx.fillStyle = trail;
      ctx.fillRect(x - 420, y - 4, 360, 8);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.05);
      ctx.scale(1.25, 1.25);
      drawJet(ctx, s.time);
      ctx.restore();
    });
  }

  Object.assign(P, {
    drawAirstrikeGround: drawAirstrikeGround,
    drawNapalmGround: drawNapalmGround,
    addNapalmFlames: addNapalmFlames,
    drawAirstrikeSky: drawAirstrikeSky,
  });
})(window.Deadhold);
