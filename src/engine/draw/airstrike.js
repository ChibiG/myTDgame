// Napalm strike: jet, falling bombs, and fireballs (the burning ground is in fire.js)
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
      // seen from above: hull, swept wings and tail in one outline
      ctx.translate(jetX(s), s.y + 6);
      ctx.scale(1.25, 0.8);
      const half = [[74, 0], [48, 4], [16, 5], [-22, 36], [-38, 36], [-26, 6], [-48, 5], [-66, 17], [-76, 17], [-66, 0]];
      ctx.beginPath();
      half.forEach(function (p) { ctx.lineTo(p[0], p[1]); });
      half.slice().reverse().forEach(function (p) { ctx.lineTo(p[0], -p[1]); });
      ctx.fill();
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

  function drawAirstrikeSky(ctx, state) {
    state.fireballs.forEach(function (f) { P.drawFireball(ctx, f); });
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
    drawAirstrikeSky: drawAirstrikeSky,
  });
})(window.Deadhold);
