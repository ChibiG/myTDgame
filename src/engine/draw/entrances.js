// Arrival of the scouts: pickup, motorbikes, horses or helicopter (src/data/entrances.js)
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.DrawParts = DH.ENGINE.DrawParts || {}; // functions shared between the files in this folder

  const HORSE_FRAMES = 8;
  const FLY_HEIGHT = 105;

  function sprite(ctx, key, x, y, h, tilt) {
    const img = DH.ENGINE.Assets.get(key);
    if (img) P.drawSpriteAnchored(ctx, img, x, y, h, false, tilt || 0, 1, 1);
  }

  function shadow(ctx, rx, ry) {
    ctx.fillStyle = "rgba(14, 10, 7, 0.5)";
    ctx.beginPath(); ctx.ellipse(0, 9, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  }

  function headlight(ctx, x, y) {
    const grad = ctx.createLinearGradient(x, 0, x - 88, 0);
    grad.addColorStop(0, "rgba(255, 240, 150, 0.5)");
    grad.addColorStop(1, "rgba(255, 225, 110, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, y - 4); ctx.lineTo(x - 86, y - 20); ctx.lineTo(x - 86, y + 28); ctx.lineTo(x, y + 6);
    ctx.closePath(); ctx.fill();
  }

  /** Streaks behind something fast. */
  function speedLines(ctx, x, strength) {
    ctx.strokeStyle = "rgba(255, 246, 220, " + (0.55 * strength).toFixed(2) + ")";
    ctx.lineWidth = 2; ctx.lineCap = "round";
    for (let i = 0; i < 4; i++) {
      const y = -34 + i * 11;
      ctx.beginPath(); ctx.moveTo(x + (i % 2) * 12, y); ctx.lineTo(x + (i % 2) * 12 + 58 * strength, y); ctx.stroke();
    }
  }

  function skidMarks(ctx, length) {
    ctx.strokeStyle = "rgba(20, 15, 11, 0.42)"; ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-10, 9); ctx.lineTo(-10 + length, 9); ctx.stroke();
  }

  // Every drawing looks to the left with the wheels or hooves at y = 9. m: { speed 0..1, brake 0..1, leaving, aboard, time }
  const DRAW = {
    pickup: function (ctx, m) {
      shadow(ctx, 50, 19);
      if (!m.leaving) headlight(ctx, -34, 0);
      sprite(ctx, "ally_pickup", 0, 18 + Math.sin(m.time * 38) * 1.2, 78, -0.05 * m.brake + 0.04 * m.speed);
      if (m.brake > 0) {
        ctx.fillStyle = "rgba(255, 55, 45, 0.85)";
        ctx.beginPath(); ctx.arc(43, -18, 4.5, 0, Math.PI * 2); ctx.fill();
      }
    },
    motorbikes: function (ctx, m) {
      shadow(ctx, 38, 9);
      if (!m.leaving) headlight(ctx, -26, -18);
      ctx.save();
      // Front wheel up at full speed, nose down when braking. The pivot is the rear wheel, or the front one.
      const pivot = m.brake > 0 ? -25 : 23;
      ctx.translate(pivot, 9);
      ctx.rotate(m.speed * 0.3 - m.brake * 0.14);
      ctx.translate(-pivot, -9 + Math.sin(m.time * 45) * 0.7);
      if (m.aboard) sprite(ctx, "ally_rider", 14, 3, 46, 0.05);
      sprite(ctx, "ally_motorbike", 0, 10, 50);
      sprite(ctx, "ally_rider_vet", -3, 4, 46, -0.05);
      ctx.restore();
    },
    horses: function (ctx, m) {
      shadow(ctx, 38, 9);
      const frame = m.brake > 0 ? 6 : Math.floor(((m.time * 17 + m.index * 3) % HORSE_FRAMES));
      ctx.save();
      ctx.translate(22, 9);
      ctx.rotate(m.brake * 0.42); // rears up when it stops
      ctx.translate(-22, -9);
      sprite(ctx, "ally_horse_" + frame, 0, 15, 82);
      if (m.aboard) sprite(ctx, m.index === 0 ? "ally_rider" : "ally_rider_vet", -2, -3 + Math.sin(m.time * 14 + m.index) * 2, 48, 0.04);
      ctx.restore();
    },
    helicopter: function (ctx, m) {
      ctx.fillStyle = "rgba(14, 10, 7, 0.34)";
      ctx.beginPath(); ctx.ellipse(0, 9, 66, 18, 0, 0, Math.PI * 2); ctx.fill();
      const top = 9 - FLY_HEIGHT + Math.sin(m.time * 7) * 2.5;
      if (m.slide > 0) {
        [-38, -24].forEach(function (x, i) {
          ctx.strokeStyle = "#1b130d"; ctx.lineWidth = 3.4;
          ctx.beginPath(); ctx.moveTo(x, top - 30); ctx.lineTo(x + (i ? 6 : -6), 9); ctx.stroke();
          ctx.strokeStyle = "#c9b182"; ctx.lineWidth = 1.6;
          ctx.stroke();
          if (m.aboard) sprite(ctx, i ? "ally_scout_vet" : "ally_militia", x + (i ? 5 : -5), U.lerp(top + 4, 9, m.slide), 42);
        });
      }
      ctx.save();
      ctx.translate(0, top);
      ctx.rotate(-0.14 * m.speed + 0.06 * m.brake); // nose down in flight
      sprite(ctx, "ally_helicopter", 0, 0, 92);
      const spin = Math.cos(m.time * 34);
      ctx.fillStyle = "rgba(35, 30, 24, 0.2)";
      ctx.beginPath(); ctx.ellipse(-20, -83, 98, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#1b130d"; ctx.lineWidth = 4.5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-20, -76); ctx.lineTo(-20, -84);
      ctx.moveTo(-20 - 96 * spin, -83 - 3 * Math.sin(m.time * 34)); ctx.lineTo(-20 + 96 * spin, -83 + 3 * Math.sin(m.time * 34)); ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(90 + 15 * Math.cos(m.time * 41), -72 + 15 * Math.sin(m.time * 41));
      ctx.lineTo(90 - 15 * Math.cos(m.time * 41), -72 - 15 * Math.sin(m.time * 41)); ctx.stroke();
      ctx.restore();
    },
  };

  function drawReinforceDrop(ctx, drop, state) {
    const kind = DH.DATA.ENTRANCES[drop.kind];
    const leaving = drop.phase === "leave";
    const t = drop.phase === "arrive" ? U.clamp(drop.timer / kind.arrive, 0, 1) : 1;
    // Turns round on the spot before it drives off to the right again
    const turn = leaving ? U.clamp(drop.timer / 0.16, 0, 1) : 0;
    const away = leaving ? U.clamp((drop.timer - 0.16) / 0.3, 0, 1) : 0;
    kind.units.forEach(function (unit, index) {
      const m = {
        time: state.time, index: index, leaving: leaving, aboard: !drop.dropped,
        speed: leaving ? away : U.clamp((0.72 - t) / 0.3, 0, 1),
        brake: drop.phase === "pause" ? 1 : leaving ? 1 - turn : U.clamp((t - 0.72) / 0.2, 0, 1),
        slide: drop.phase === "pause" ? U.clamp(drop.timer / kind.hold, 0.02, 1) : 0,
      };
      ctx.save();
      ctx.translate(drop.x + unit.x, drop.y + unit.y);
      if (!kind.flies && drop.kind !== "horses" && !leaving && m.brake > 0) skidMarks(ctx, m.brake * 70);
      if (leaving) {
        const side = Math.cos(turn * Math.PI);
        ctx.scale(Math.abs(side) < 0.15 ? 0.15 * (side < 0 ? -1 : 1) : side, 1);
      }
      if (m.speed > 0.2 && !kind.flies) speedLines(ctx, 48, m.speed);
      DRAW[drop.kind](ctx, m);
      ctx.restore();
    });
  }

  Object.assign(P, { drawReinforceDrop: drawReinforceDrop });
})(window.Deadhold);
