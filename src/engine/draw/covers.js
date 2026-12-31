// Hidden side paths: the ground that covers them, the things on it, and how both disappear during a breach
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.DrawParts = DH.ENGINE.DrawParts || {}; // functions shared between the files in this folder

  const STEP = 7; // the ground is cleared in small patches along the path
  const HALF_WIDTH = 62;
  let worn = null; // ground piece of the running breach with its cleared part cut out

  function noise(n) {
    const s = Math.sin(n * 127.1) * 43758.5453;
    return s - Math.floor(s);
  }

  /** Cuts out the patches between two distances. The same distance always gives the same ragged shape. */
  function wearDown(state, b, ground, from, to) {
    const path = state.paths[b.pathIndex];
    const g = worn.canvas.getContext("2d");
    g.setTransform(worn.scale, 0, 0, worn.scale, -ground.x * worn.scale, -ground.y * worn.scale);
    g.globalCompositeOperation = "destination-out";
    for (let i = Math.ceil(from / STEP); i * STEP < to; i++) {
      const pt = U.samplePath(path, i * STEP, 0);
      for (let k = 0; k < 7; k++) {
        const side = (noise(i * 7 + k) - 0.5) * 2 * HALF_WIDTH;
        const along = (noise(i + k * 31) - 0.5) * 80;
        const x = pt.x - pt.dy * side + pt.dx * along;
        const y = pt.y + pt.dx * side + pt.dy * along;
        const r = 14 + noise(i * 5 + k) * 20;
        const grad = g.createRadialGradient(x, y, r * 0.35, x, y, r);
        grad.addColorStop(0, "rgba(0, 0, 0, 0.85)");
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
        g.fillStyle = grad;
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      }
    }
  }

  function wornGround(ctx, state, b, ground, img) {
    const scale = ctx.canvas.width / U.WIDTH;
    if (!worn || worn.barrier !== b || worn.scale !== scale || worn.front > b.cover.front) {
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(ground.w * scale);
      canvas.height = Math.ceil(ground.h * scale);
      canvas.getContext("2d").drawImage(P.sharpCopy(img, ground.h), 0, 0, canvas.width, canvas.height);
      worn = { barrier: b, scale: scale, canvas: canvas, front: 0 };
    }
    if (b.cover.front > worn.front) {
      wearDown(state, b, ground, worn.front, b.cover.front);
      worn.front = b.cover.front;
    }
    return worn.canvas;
  }

  function drawHiddenGround(ctx, state) {
    state.laneBarriers.forEach(function (b) {
      const ground = DH.DATA.COVERS[b.id].ground;
      // What is left after the breach fades away
      const alpha = b.status === "breached" ? U.clamp(b.revealTimer - 3.5, 0, 1) : 1;
      const img = ground && alpha > 0 && DH.ENGINE.Assets.get(ground.image);
      if (!img) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.drawImage(b.cover.front > 0 ? wornGround(ctx, state, b, ground, img) : P.sharpCopy(img, ground.h), ground.x, ground.y, ground.w, ground.h);
      ctx.restore();
    });
  }

  /** Objects on the hidden path. When the attackers reach them, they fall over once and are gone. */
  function drawCoverProp(ctx, prop) {
    const def = prop.def;
    const img = DH.ENGINE.Assets.get(def.image);
    if (!img) return;
    const fall = prop.fall * prop.fall;
    ctx.save();
    ctx.globalAlpha = 1 - U.clamp((prop.fall - 0.6) / 0.4, 0, 1);
    P.drawSpriteAnchored(ctx, img, def.x, def.y + def.foot, def.h, false, fall * 1.35, 1, 1 - fall * 0.25);
    ctx.restore();
  }

  function addCoverToDrawList(ctx, drawList, b) {
    b.cover.props.forEach(function (prop) {
      const standing = b.status !== "breached" && prop.fall === 0;
      if (!standing && !(prop.fall > 0 && prop.fall < 1)) return;
      drawList.push({ y: prop.def.y, draw: function () { drawCoverProp(ctx, prop); } });
    });
    b.breachers.forEach(function (br) {
      drawList.push({ y: br.y + 4, draw: function () { P.drawBreacherZombie(ctx, br); } });
    });
  }

  /** Small sign at the head of the attackers: the ring runs out until the path is open. */
  function drawBreachTimer(ctx, state) {
    state.laneBarriers.forEach(function (b) {
      if (b.status !== "breaching") return;
      const pt = U.samplePath(state.paths[b.pathIndex], Math.max(34, Math.min(b.cover.front, b.cover.end)), 0);
      const x = U.clamp(pt.x, 24, U.WIDTH - 24);
      const y = U.clamp(pt.y - 58, 24, 612); // above the buttons at the bottom
      ctx.save();
      ctx.fillStyle = "rgba(24, 16, 11, 0.86)";
      ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.18)"; ctx.lineWidth = 3;
      ctx.stroke();
      ctx.strokeStyle = "#ff7a45";
      ctx.beginPath(); ctx.arc(x, y, 14, -Math.PI / 2, -Math.PI / 2 + b.hpPct * Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#ffe9cf"; ctx.font = "800 12px Segoe UI, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(String(Math.max(1, Math.ceil(b.breachDuration - b.breachTimer))), x, y + 0.5);
      ctx.restore();
    });
  }

  /** A few faint arrows show the way for a moment after the breach. */
  function drawRevealArrows(ctx, state) {
    state.laneBarriers.forEach(function (b) {
      if (b.status !== "breached" || b.revealTimer <= 0) return;
      const path = state.paths[b.pathIndex];
      ctx.save();
      ctx.strokeStyle = "#ffe2b0"; ctx.lineWidth = 2.4; ctx.lineCap = "round"; ctx.lineJoin = "round";
      const end = b.cover.end;
      for (let d = 30 + (state.time * 60) % 64; d < end; d += 64) {
        const pt = U.samplePath(path, d, 0);
        ctx.save();
        ctx.globalAlpha = 0.5 * U.clamp(b.revealTimer / 1.5, 0, 1) * Math.sin((d / end) * Math.PI);
        ctx.translate(pt.x, pt.y);
        ctx.rotate(Math.atan2(pt.dy, pt.dx));
        ctx.beginPath(); ctx.moveTo(-5, -6); ctx.lineTo(4, 0); ctx.lineTo(-5, 6); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    });
  }

  /** Painted things that stand in front of a road: the same piece of the map once more, over the figures behind it. */
  function addForegroundToDrawList(ctx, drawList, state, mapImg) {
    (state.level.foreground || []).forEach(function (piece) {
      drawList.push({ y: piece.y, draw: function () {
        ctx.save();
        ctx.beginPath();
        piece.outline.forEach(function (p) { ctx.lineTo(p[0], p[1]); });
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(P.mapCopy(mapImg, ctx.canvas.width, ctx.canvas.height), 0, 0, U.WIDTH, U.HEIGHT);
        ctx.restore();
      } });
    });
  }

  Object.assign(P, {
    addForegroundToDrawList: addForegroundToDrawList,
    drawHiddenGround: drawHiddenGround,
    addCoverToDrawList: addCoverToDrawList,
    drawBreachTimer: drawBreachTimer,
    drawRevealArrows: drawRevealArrows,
  });
})(window.Deadhold);
