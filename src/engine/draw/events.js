// Map specials: tank, countdown, sirens, snipers, cover, dark towers and falling walkers
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.DrawParts = DH.ENGINE.DrawParts || {}; // functions shared between the files in this folder

  function label(ctx, text, x, y, color, size) {
    ctx.font = "900 " + (size || 11) + "px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.lineWidth = 3.5; ctx.lineJoin = "round"; ctx.strokeStyle = "#17100a";
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  function pulseRing(ctx, x, y, rx, color, time) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 5);
    ctx.save();
    ctx.globalAlpha = 0.45 + pulse * 0.45;
    ctx.strokeStyle = color; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(x, y, rx + pulse * 5, (rx + pulse * 5) * 0.52, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  /** Below the figures: hints on the ground. */
  function drawEventGround(ctx, state) {
    const sp = state.level.special;
    if (!sp) return;
    if (sp.tank && !state.events.tankUsed) pulseRing(ctx, sp.tank.x, sp.tank.y + 4, 52, "#ffd447", state.time);
    (sp.sirens || []).forEach(function (s, i) {
      if (state.events.sirens[i]) pulseRing(ctx, s.x, s.y, 34, "#ff5238", state.time);
    });
    if (sp.cover) {
      const img = DH.ENGINE.Assets.get("barrier_rubble");
      sp.cover.spots.forEach(function (c) {
        if (img) P.drawSpriteAnchored(ctx, img, c.x, c.y + 12, 34, false, 0, 1, 1);
      });
    }
    // Shadows announce where the next walkers fall through the roof
    state.spawnQueue.forEach(function (q) {
      if (q.hole === undefined || q.delay > 1.4) return;
      const h = sp.holes[q.hole];
      const grow = 1 - U.clamp(q.delay / 1.4, 0, 1);
      ctx.fillStyle = "rgba(12, 8, 6, " + (0.2 + grow * 0.35).toFixed(2) + ")";
      ctx.beginPath(); ctx.ellipse(h.x, h.y, 10 + grow * 18, 5 + grow * 9, 0, 0, Math.PI * 2); ctx.fill();
    });
  }

  function drawSniper(ctx, state, pos, s) {
    const img = DH.ENGINE.Assets.get("enemy_tracker");
    ctx.save();
    ctx.translate(pos.x, pos.y);
    if (img) {
      // Kept down by a watchtower, only the head looks over the sandbags
      ctx.beginPath(); ctx.rect(-40, -60, 80, s.suppressed ? 58 : 66); ctx.clip();
      P.drawSpriteAnchored(ctx, img, 0, s.suppressed ? 18 : 4, 36, pos.x > U.WIDTH / 2, 0, 1, 1);
    }
    ctx.restore();
    label(ctx, s.suppressed ? "IN DECKUNG" : "🎯", pos.x, pos.y - (s.suppressed ? 26 : 38), s.suppressed ? "#a9d18a" : "#ff6a52", s.suppressed ? 9 : 13);
  }

  /** Above the figures. */
  function drawEventOverlay(ctx, state) {
    const sp = state.level.special;
    if (!sp) return;
    const bob = Math.sin(state.time * 3.2) * 2.5;

    if (sp.tank && !state.events.tankUsed) label(ctx, DH.ENGINE.Sim.heroInTank(state, sp.tank) ? "WARTET AUF 3 GEGNER" : "PANZER · 1 SCHUSS", sp.tank.x, sp.tank.y - 52 + bob, "#ffe07d", 10);
    if (sp.lights) {
      state.towers.forEach(function (t) {
        if (DH.ENGINE.Sim.isInDark(state, t.x, t.y)) label(ctx, "🌙", t.x + 28, t.y + 24, "#cfe0ff", 12);
      });
    }
    (sp.sirens || []).forEach(function (s, i) {
      if (!state.events.sirens[i]) return;
      const wave = (state.time * 1.6) % 1;
      ctx.save();
      ctx.strokeStyle = "rgba(255, 82, 56, " + (0.8 * (1 - wave)).toFixed(2) + ")"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(s.x, s.y - 68, 12 + wave * 34, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      const p = state.events.sirenProgress[i];
      if (p > 0) P.drawMiniHpBar(ctx, s.x, s.y - 98, 46, 6, p, "#9ed478");
      else label(ctx, "SIRENE · HELD HIERHER", s.x, s.y - 96 + bob, "#ff9a80", 10);
    });
    if (sp.snipers && state.waveIndex >= sp.sniperWave) {
      sp.snipers.forEach(function (pos, i) { drawSniper(ctx, state, pos, state.events.snipers[i]); });
    }
    if (state.events.countdown !== null && !state.events.detonated) {
      const left = Math.ceil(state.events.countdown);
      const hot = left <= 30;
      ctx.save();
      ctx.fillStyle = hot && Math.floor(state.time * 3) % 2 ? "rgba(178, 26, 18, 0.95)" : "rgba(26, 18, 12, 0.92)";
      ctx.strokeStyle = "#ffd447"; ctx.lineWidth = 2.4;
      P.roundRect(ctx, U.WIDTH / 2 - 122, 112, 244, 32, 7); ctx.fill(); ctx.stroke();
      label(ctx, "☢️ SELBSTZERSTÖRUNG " + Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0"), U.WIDTH / 2, 133, "#ffe9ae", 14);
      ctx.restore();
    }
  }

  Object.assign(P, { drawEventGround: drawEventGround, drawEventOverlay: drawEventOverlay });
})(window.Deadhold);
