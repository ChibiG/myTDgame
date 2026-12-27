// Drawing helpers used by several files
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.DrawParts = DH.ENGINE.DrawParts || {}; // functions shared between the files in this folder

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /**
   * Draws a sprite image anchored at bottom-center (ax, ay) scaled cleanly to targetH preserving aspect ratio.
   */
  function drawSpriteAnchored(ctx, img, ax, ay, targetH, flipX, rot, scaleX, scaleY) {
    if (!img) return false;
    const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
    const drawH = targetH;
    const drawW = drawH * aspect;

    ctx.save();
    ctx.translate(ax, ay);
    if (rot) ctx.rotate(rot);
    ctx.scale((flipX ? -1 : 1) * (scaleX || 1), scaleY || 1);
    ctx.drawImage(P.sharpCopy(img, targetH), -drawW / 2, -drawH, drawW, drawH);
    ctx.restore();
    return true;
  }

  /**
   * 3-Phase Disney Melee Swing Curve:
   *   0..26%  Anticipation coil back (squash + rear lean)
   *  26..58%  Explosive snap strike forward (lunge + stretch)
   *  58..100% Elastic follow-through & recovery
   */
  function evalSwingAnim(timer, maxDur, facing) {
    if (!timer || timer <= 0) return { lungeX: 0, tilt: 0, sqX: 1, sqY: 1 };
    const p = U.clamp(1 - timer / Math.max(0.01, maxDur), 0, 1);
    const f = facing || 1;
    if (p < 0.26) {
      const u = Math.sin((p / 0.26) * (Math.PI * 0.5));
      return {
        lungeX: -4.2 * u * f,
        tilt: -0.14 * u * f,
        sqX: 1 + 0.07 * u,
        sqY: 1 - 0.06 * u,
      };
    } else if (p < 0.58) {
      const u = (p - 0.26) / 0.32;
      const e = 1 - Math.pow(1 - u, 3);
      return {
        lungeX: U.lerp(-4.2, 10.5, e) * f,
        tilt: U.lerp(-0.14, 0.21, e) * f,
        sqX: U.lerp(1.07, 0.93, e),
        sqY: U.lerp(0.94, 1.07, e),
      };
    }
    const u = (p - 0.58) / 0.42;
    const e = 1 - Math.cos(u * (Math.PI * 0.5));
    return {
      lungeX: U.lerp(10.5, 0, e) * f,
      tilt: U.lerp(0.21, 0, e) * f,
      sqX: U.lerp(0.93, 1.0, e),
      sqY: U.lerp(1.07, 1.0, e),
    };
  }

  function drawMiniHpBar(ctx, x, y, w, h, pct, fillCol) {
    const p = U.clamp(pct, 0, 1);
    ctx.fillStyle = "#140f0c";
    ctx.fillRect(x - w / 2 - 1.5, y - 1.5, w + 3, h + 3);
    ctx.fillStyle = "#4d1717";
    ctx.fillRect(x - w / 2, y, w, h);
    ctx.fillStyle = fillCol;
    ctx.fillRect(x - w / 2, y, w * p, h);
  }

  Object.assign(P, {
    roundRect: roundRect,
    drawSpriteAnchored: drawSpriteAnchored,
    evalSwingAnim: evalSwingAnim,
    drawMiniHpBar: drawMiniHpBar,
  });
})(window.Deadhold);
