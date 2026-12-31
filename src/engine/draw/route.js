// Where the dead come from and where they want to go. Arrows only before the battle, then just a ring on the ground.
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.DrawParts = DH.ENGINE.DrawParts || {}; // functions shared between the files in this folder

  const GAP = 44; // distance between two arrows
  const RUN = 340; // distance between two bright pulses that run towards the goal

  /** 1 before the first wave, then it fades while the first of them come closer. */
  function hintStrength(state) {
    if (state.waveIndex === 0) return 1;
    if (state.waveIndex > 1) return 0;
    let front = 0;
    state.enemies.forEach(function (e) { front = Math.max(front, e.pathDist); });
    return state.waveSpawnedEnemies > 0 && !state.enemies.length ? 0 : 1 - U.clamp((front - 60) / 260, 0, 1);
  }

  function isOpen(state, index) { return DH.ENGINE.SimParts.isPathOpen(state, index); }

  function drawArrows(ctx, state, path, strength) {
    const end = path.totalLength - 34;
    for (let d = 84; d < end; d += GAP) {
      const pt = U.samplePath(path, d, 0);
      const pulse = Math.pow(0.5 + 0.5 * Math.cos(((d - state.time * 210) / RUN) * Math.PI * 2), 3);
      const size = 1 + pulse * 0.28;
      ctx.save();
      ctx.globalAlpha = strength * (0.5 + pulse * 0.5);
      ctx.translate(pt.x, pt.y);
      ctx.rotate(Math.atan2(pt.dy, pt.dx));
      ctx.scale(size, size);
      ctx.beginPath();
      ctx.moveTo(-9, -11); ctx.lineTo(1, -11); ctx.lineTo(12, 0); ctx.lineTo(1, 11); ctx.lineTo(-9, 11); ctx.lineTo(1, 0);
      ctx.closePath();
      ctx.fillStyle = pulse > 0.5 ? "#ff7a3c" : "#d8432b";
      ctx.strokeStyle = "#2a0f08"; ctx.lineWidth = 2.6; ctx.lineJoin = "round";
      ctx.stroke(); ctx.fill();
      ctx.restore();
    }
  }

  /** The ends of all open paths, each place once. */
  function goals(state) {
    const list = [];
    state.paths.forEach(function (path, i) {
      if (!isOpen(state, i)) return;
      const pt = U.samplePath(path, path.totalLength, 0);
      if (!list.some(function (g) { return U.dist(g.x, g.y, pt.x, pt.y) < 40; })) list.push({ x: pt.x, y: pt.y, main: i === 0 });
    });
    return list;
  }

  /** Below the figures, so nobody is ever covered. */
  function drawRouteGround(ctx, state) {
    const strength = hintStrength(state);
    if (strength > 0.02) state.paths.forEach(function (path, i) { if (isOpen(state, i)) drawArrows(ctx, state, path, strength); });
    const pulse = 0.5 + 0.5 * Math.sin(state.time * 3.4);
    goals(state).forEach(function (g) {
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.fillStyle = "rgba(74, 190, 96, " + (0.14 + 0.16 * strength).toFixed(2) + ")";
      ctx.strokeStyle = "rgba(150, 240, 140, " + (0.45 + 0.4 * strength * pulse).toFixed(2) + ")";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 0, 36, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (strength > 0.02) {
        ctx.globalAlpha = strength * (1 - pulse);
        ctx.beginPath(); ctx.ellipse(0, 0, 36 + pulse * 22, 22 + pulse * 13, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    });
  }

  /** The sign at the goal is only there while the road is still empty. */
  function drawGoalSign(ctx, state) {
    const strength = hintStrength(state);
    if (strength < 0.02) return;
    const goal = goals(state).find(function (g) { return g.main; });
    const name = state.level.sanctuaryLabel;
    ctx.save();
    ctx.globalAlpha = strength;
    ctx.font = "900 15px Segoe UI, sans-serif";
    const w = Math.max(104, ctx.measureText(name).width + 26);
    ctx.translate(U.clamp(goal.x, w / 2 + 8, U.WIDTH - w / 2 - 8), goal.y - 34 + Math.sin(state.time * 3.4) * 3);
    const tip = goal.x - U.clamp(goal.x, w / 2 + 8, U.WIDTH - w / 2 - 8);
    ctx.fillStyle = "#1f5a2c"; ctx.strokeStyle = "#0f1d10"; ctx.lineWidth = 5; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(tip - 10, -4); ctx.lineTo(tip, 13); ctx.lineTo(tip + 10, -4); ctx.closePath(); ctx.stroke(); ctx.fill();
    P.roundRect(ctx, -w / 2, -46, w, 43, 8); ctx.stroke(); ctx.fill();
    ctx.strokeStyle = "#9be58c"; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "#c9f2bf"; ctx.font = "800 10.5px Segoe UI, sans-serif"; ctx.fillText("❤️ BESCHÜTZE", 0, -30);
    ctx.fillStyle = "#ffffff"; ctx.font = "900 15px Segoe UI, sans-serif"; ctx.fillText(name, 0, -12);
    ctx.restore();
  }

  Object.assign(P, { drawRouteGround: drawRouteGround, drawGoalSign: drawGoalSign });
})(window.Deadhold);
