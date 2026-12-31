// Projectiles, explosions, particles and floating texts
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.DrawParts = DH.ENGINE.DrawParts || {}; // functions shared between the files in this folder

  function drawProjectiles(ctx, state) {
    state.projectiles.forEach(function (p) {
      const tier = p.towerTier || 1;
      ctx.save();
      ctx.translate(p.x, p.y);
      if (p.style === "shell" || p.style === "mortar") {
        const rad = p.style === "mortar" ? 8.6 : tier >= 3 ? 7.6 : tier === 2 ? 6.4 : 5.2;
        ctx.fillStyle = "#222426";
        ctx.strokeStyle = p.style === "mortar" || tier >= 3 ? "#ff8826" : "#ffb84d";
        ctx.lineWidth = tier >= 3 || p.style === "mortar" ? 2.6 : 2;
        if (tier >= 3 || p.style === "mortar") { ctx.shadowColor = "#ff781c"; ctx.shadowBlur = 8; }
        ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (p.style === "molotov" || p.style === "flame") {
        const rad = p.style === "flame" ? 8.0 : tier >= 3 ? 7.6 : tier === 2 ? 6.5 : 5.4;
        ctx.fillStyle = tier >= 3 ? "#ff5214" : "#ff6b1a";
        ctx.shadowColor = "#ff6b1a"; ctx.shadowBlur = tier >= 3 ? 12 : 8;
        ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff399"; ctx.beginPath(); ctx.arc(0, -1, rad * 0.48, 0, Math.PI * 2); ctx.fill();
      } else if (p.style === "acid") {
        ctx.fillStyle = "#98ff3b"; ctx.shadowColor = "#7be820"; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.arc(0, 0, 6.8, 0, Math.PI * 2); ctx.fill();
      } else if (p.style === "trap") {
        ctx.strokeStyle = tier >= 3 ? "#7ef4ff" : tier === 2 ? "#ffd452" : "#dce6ec";
        ctx.lineWidth = tier >= 3 ? 3.0 : 2.4;
        if (tier >= 2) { ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 6; }
        ctx.beginPath(); ctx.arc(0, 0, tier >= 3 ? 7.2 : 6, 0, Math.PI * 2); ctx.stroke();
      } else if (p.style === "bolt") {
        ctx.rotate(Math.atan2(p.ty - p.y, p.tx - p.x));
        ctx.strokeStyle = "#221a12"; ctx.lineWidth = 4.6;
        ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(9, 0); ctx.stroke();
        ctx.strokeStyle = "#e8d29e"; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(9, 0); ctx.stroke();
      } else {
        ctx.rotate(Math.atan2(p.ty - p.y, p.tx - p.x));
        const col = p.isHeadshot
          ? "#ff4747"
          : p.style === "sniper"
            ? "#fff6a8"
            : tier >= 3
              ? "#ffae38"
              : tier === 2
                ? "#ffd44c"
                : "#ffe88a";
        ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = tier >= 3 || p.style === "sniper" ? 10 : 6;
        ctx.lineWidth = p.isHeadshot || p.style === "sniper" ? 4.2 : tier >= 3 ? 3.5 : tier === 2 ? 2.9 : 2.3;
        ctx.beginPath(); ctx.moveTo(p.style === "sniper" ? -20 : tier >= 3 ? -16 : -13, 0); ctx.lineTo(8, 0); ctx.stroke();
      }
      ctx.restore();
    });
  }

  function drawLightningArcs(ctx, state) {
    state.lightningArcs.forEach(function (arc) {
      const alpha = U.clamp(arc.life / arc.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      // Outer electric glow + bright white core!
      const pts = [];
      for (let i = 0; i < arc.points.length; i++) {
        const pt = arc.points[i];
        if (i > 0) {
          const prev = arc.points[i - 1];
          pts.push({ x: (prev.x + pt.x) / 2 + (Math.random() - 0.5) * 16, y: (prev.y + pt.y) / 2 + (Math.random() - 0.5) * 16 });
        }
        pts.push(pt);
      }
      [
        { col: "#00c8ff", w: 6.5, blur: 14 },
        { col: "#e0faff", w: 2.5, blur: 0 },
      ].forEach(function (pass) {
        ctx.strokeStyle = pass.col; ctx.lineWidth = pass.w;
        ctx.shadowColor = pass.col; ctx.shadowBlur = pass.blur;
        ctx.beginPath();
        pts.forEach(function (pt, idx) { if (idx === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y); });
        ctx.stroke();
      });
      ctx.restore();
    });
  }

  function drawShockwaves(ctx, state) {
    (state.shockwaves || []).forEach(function (sw) {
      const pct = U.clamp(sw.life / sw.maxLife, 0, 1);
      ctx.save();
      ctx.translate(sw.x, sw.y);
      ctx.globalAlpha = pct * 0.88;
      ctx.strokeStyle = sw.color || "#ff9b38";
      ctx.lineWidth = 2 + pct * 7;
      ctx.beginPath();
      ctx.ellipse(0, 0, sw.radius, sw.radius * 0.68, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = pct * 0.32;
      ctx.fillStyle = sw.color || "#ff9b38";
      ctx.beginPath();
      ctx.ellipse(0, 0, sw.radius * 0.72, sw.radius * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  function drawFlyingRagdolls(ctx, state) {
    const Assets = DH.ENGINE.Assets;
    state.dyingEnemies.forEach(function (d) {
      if (!(d.isBlastKill && (!d.bounced || d.z > 1))) return;
      const alpha = U.clamp(d.life / 0.40, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(d.x, d.y + 4);
      const shScale = Math.max(0.35, 1 - d.z / 120);
      ctx.fillStyle = "rgba(16, 12, 8, " + (0.42 * shScale).toFixed(2) + ")";
      ctx.beginPath(); ctx.ellipse(0, 2, 16 * shScale, 7 * shScale, 0, 0, Math.PI * 2); ctx.fill();

      const airImg = Assets && Assets.get(Assets.enemySpriteKey(d.typeId, 3));
      if (airImg) {
        const h = (d.def.spriteH || 44) * 0.94;
        const aspect = airImg.naturalWidth / Math.max(1, airImg.naturalHeight);
        const w = h * aspect;
        ctx.save();
        ctx.translate(0, -d.z - h * 0.42);
        ctx.rotate(d.rot);
        ctx.scale(d.facing < 0 ? -1 : 1, 1);
        ctx.drawImage(P.sharpCopy(airImg, h), -w / 2, -h / 2, w, h);
        ctx.restore();
      }
      ctx.restore();
    });
  }

  function drawDyingEnemies(ctx, state) {
    const Assets = DH.ENGINE.Assets;
    state.dyingEnemies.forEach(function (d) {
      if (d.isBlastKill && (!d.bounced || d.z > 1)) return;
      const elapsed = d.maxLife - d.life;
      const alpha = U.clamp(d.life / 0.40, 0, 1);
      const hasFlat = Assets && Assets.hasDedicatedDeadSprite(d.typeId);
      const fallDur = d.fallDur || 0.24;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(d.x, d.y + 4);

      // Normal Forward Collapse (matching lying-forward dead sprites!) or Landed Blast Corpse
      if (hasFlat && (d.isBlastKill || elapsed >= fallDur)) {
        // Dedicated flat collapsed comic X-eyes death sprite (shifted slightly forward where head lands!)
        const deadImg = Assets.get(Assets.enemyDeadSpriteKey(d.typeId));
        if (deadImg) {
          const deadH = d.typeId === "crawler" ? 18 : d.typeId === "swat" ? 26 : 24;
          const landOffsetX = d.isBlastKill ? 0 : d.facing * (d.slide || 12);
          P.drawSpriteAnchored(ctx, deadImg, landOffsetX, 4, deadH, d.facing < 0, d.lean || 0, 1, 1);
        }
      } else {
        // Smooth forward collapse phase (0 -> fallDur) rotating forward in facing direction!
        const t = U.clamp(elapsed / fallDur, 0, 1);
        const angle = d.fallDir * t * t * (Math.PI * 0.48);
        const img = Assets && Assets.get(Assets.enemySpriteKey(d.typeId, 3));
        if (img) {
          const h = (d.def.spriteH || 44) * 0.96;
          P.drawSpriteAnchored(ctx, img, 0, 4, h, d.facing < 0, angle, 1, 1);
        }
      }
      ctx.restore();
    });
  }

  function drawGibs(ctx, state) {
    state.gibs.forEach(function (g) {
      const alpha = U.clamp(g.life / 0.45, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(g.x, g.y);
      ctx.rotate(g.rot);
      ctx.strokeStyle = "#18130e";
      ctx.lineWidth = 2;
      if (g.kind === "helmet") {
        // Flying SWAT riot helmet!
        ctx.fillStyle = "#1f2732";
        ctx.beginPath(); ctx.arc(0, 0, 6.5, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#5c8bb0";
        ctx.fillRect(-4, -2, 8, 2.5);
      } else if (g.kind === "bone") {
        ctx.fillStyle = "#ece6d5";
        P.roundRect(ctx, -5, -2, 10, 4, 1.5); ctx.fill(); ctx.stroke();
      } else {
        // Severed arm: torn end with bone, bent elbow, hand with fingers
        const limb = function (color, extra) {
          ctx.strokeStyle = color; ctx.lineCap = "round"; ctx.lineJoin = "round";
          ctx.lineWidth = 3.6 + extra;
          ctx.beginPath(); ctx.moveTo(-6.5, 1.5); ctx.lineTo(0, -1.2); ctx.lineTo(6, 0.8); ctx.stroke();
          ctx.lineWidth = 1.3 + extra;
          ctx.beginPath();
          [[10.5, -1.6], [11, 0.9], [9.8, 3.2]].forEach(function (f) { ctx.moveTo(6.5, 0.8); ctx.lineTo(f[0], f[1]); });
          ctx.stroke();
        };
        limb("#18130e", 1.8);
        limb(g.color || "#7c9466", 0);
        ctx.fillStyle = "#7d1512";
        ctx.beginPath(); ctx.moveTo(-5, -1.6); ctx.lineTo(-9.4, 0.2); ctx.lineTo(-7.6, 1.6); ctx.lineTo(-9, 3.6); ctx.lineTo(-4.8, 3.4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#e6dcc6"; ctx.fillRect(-10.4, 1.1, 2.8, 1.5);
      }
      ctx.restore();
    });
  }

  function drawEnemyShots(ctx, state) {
    state.enemyShots.forEach(function (es) {
      const alpha = U.clamp(es.life / es.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = es.isTank ? "#ff8829" : "#ff4242";
      ctx.shadowColor = es.isTank ? "#ff6a00" : "#ff1e1e";
      ctx.shadowBlur = 8;
      ctx.lineWidth = es.isTank ? 5 : 2.6;
      ctx.beginPath(); ctx.moveTo(es.x1, es.y1); ctx.lineTo(es.x2, es.y2); ctx.stroke();
      ctx.restore();
    });
  }

  function drawNoiseRipples(ctx, state) {
    state.noiseRipples.forEach(function (nr) {
      ctx.save();
      ctx.globalAlpha = U.clamp(nr.life / nr.maxLife, 0, 1);
      ctx.strokeStyle = nr.color; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(nr.x, nr.y, nr.radius, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    });
  }

  function drawParticles(ctx, state) {
    state.particles.forEach(function (p) {
      ctx.save();
      ctx.globalAlpha = U.clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      if (p.drop) { // drops are drawn out in the direction they fly
        const speed = Math.hypot(p.vx, p.vy);
        ctx.ellipse(p.x, p.y, p.size * (0.6 + Math.min(1.6, speed / 70)), p.size * 0.5, Math.atan2(p.vy, p.vx), 0, Math.PI * 2);
      } else ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  function drawFloatingTexts(ctx, state) {
    ctx.save();
    ctx.textAlign = "center";
    state.floatingTexts.forEach(function (ft) {
      ctx.globalAlpha = U.clamp(ft.life / ft.maxLife, 0, 1);
      ctx.font = "900 " + ft.size + "px Segoe UI, sans-serif";
      ctx.lineWidth = 3.5; ctx.strokeStyle = "rgba(18, 12, 8, 0.92)";
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    });
    ctx.restore();
  }

  Object.assign(P, {
    drawProjectiles: drawProjectiles,
    drawLightningArcs: drawLightningArcs,
    drawShockwaves: drawShockwaves,
    drawFlyingRagdolls: drawFlyingRagdolls,
    drawDyingEnemies: drawDyingEnemies,
    drawGibs: drawGibs,
    drawEnemyShots: drawEnemyShots,
    drawNoiseRipples: drawNoiseRipples,
    drawParticles: drawParticles,
    drawFloatingTexts: drawFloatingTexts,
  });
})(window.Deadhold);
