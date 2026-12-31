// A walker crawling on its belly: put together from pieces of two walker drawings. It pulls itself forward
// hand over hand, the legs drag behind. All positions in pixels of the drawings, the head is on the right.
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.DrawParts = DH.ENGINE.DrawParts || {}; // functions shared between the files in this folder

  const LYING = { key: "enemy_walker_dead", w: 310, h: 129 };
  const UPRIGHT = { key: "enemy_walker_d1", w: 224, h: 310 };
  const SCALE = 0.13; // game units per pixel
  const GROUND = 124;
  const HIP = [108, 96];
  const NECK = [168, 60];
  const REACH = 104; // furthest and nearest point of a hand in front of its shoulder
  const PULLED = 40;
  const CYCLE = (REACH - PULLED) * 2 * SCALE; // distance covered with one pull of each hand, so a planted hand never slides

  const TORSO = [[98, 40], [128, 40], [128, 10], [172, 20], [182, 50], [180, 129], [106, 129], [112, 96], [98, 62]];
  const FAR_LEG = [[0, 40], [112, 40], [118, 104], [92, 92], [50, 94], [40, 96], [18, 100], [14, 112], [0, 112]];
  const NEAR_LEG = [[14, 129], [12, 108], [20, 99], [42, 93], [52, 93], [92, 90], [118, 98], [118, 129]];
  const HEAD = [[24, 0], [170, 0], [168, 100], [146, 142], [138, 152], [118, 157], [96, 154], [78, 143], [62, 128], [57, 117], [30, 114]];
  const ARM = [[114, 150], [140, 150], [190, 136], [224, 136], [224, 192], [150, 190], [126, 190], [113, 178]];
  const SHOULDER = [122, 168]; // in the drawing of the arm
  const ARM_LENGTH = 88;

  /** One piece: "from" in the drawing comes to "to", turned and stretched along its own x axis. */
  function piece(ctx, sheet, poly, from, to, turn, sx, sy) {
    const img = DH.ENGINE.Assets.get(sheet.key);
    ctx.save();
    ctx.translate(to[0], to[1]);
    ctx.rotate(turn);
    ctx.scale(sx || 1, sy || sx || 1);
    ctx.translate(-from[0], -from[1]);
    ctx.beginPath();
    poly.forEach(function (p) { ctx.lineTo(p[0], p[1]); });
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(P.sharpCopy(img, sheet.h * SCALE * 1.6), 0, 0, sheet.w, sheet.h);
    ctx.restore();
  }

  /** Hand in front of the shoulder at phase p: 0..0.5 planted and pulling, 0.5..1 lifted and reaching out again. */
  function handAt(p) {
    const k = p - Math.floor(p);
    if (k < 0.5) return { x: U.lerp(REACH, PULLED, k * 2), up: 0 };
    const t = (k - 0.5) * 2;
    return { x: U.lerp(PULLED, REACH, t * t * (3 - 2 * t)), up: Math.sin(t * Math.PI) * 26 };
  }

  function drawArm(ctx, shoulder, p) {
    const hand = handAt(p);
    const dx = hand.x;
    const dy = GROUND - 8 - hand.up - shoulder[1];
    piece(ctx, UPRIGHT, ARM, SHOULDER, shoulder, Math.atan2(dy, dx), Math.hypot(dx, dy) / ARM_LENGTH, 0.95);
  }

  /** Belly on (ax, ay). "walked" is the distance covered so far, time only moves the head a little. */
  function drawCrawler(ctx, walked, time, ax, ay, flipX) {
    if (!DH.ENGINE.Assets.get(LYING.key) || !DH.ENGINE.Assets.get(UPRIGHT.key)) return;
    const p = walked / CYCLE;
    const swing = Math.sin(p * Math.PI * 2);
    const chest = -0.2 - 0.05 * Math.abs(swing); // the chest rises with every pull
    const turned = function (pt) {
      const x = pt[0] - HIP[0];
      const y = pt[1] - HIP[1];
      return [HIP[0] + x * Math.cos(chest) - y * Math.sin(chest), HIP[1] + x * Math.sin(chest) + y * Math.cos(chest)];
    };
    ctx.save();
    ctx.translate(ax, ay);
    ctx.scale(flipX ? -SCALE : SCALE, SCALE);
    ctx.translate(-130, -GROUND);
    drawArm(ctx, turned([166, 66]), p + 0.5);
    piece(ctx, LYING, FAR_LEG, HIP, HIP, 0.05 * swing);
    piece(ctx, LYING, NEAR_LEG, HIP, HIP, -0.03 - 0.05 * swing);
    piece(ctx, LYING, TORSO, HIP, HIP, chest);
    piece(ctx, UPRIGHT, HEAD, [74, 134], turned(NECK), 0.1 + 0.06 * swing + 0.03 * Math.sin(time * 1.1), 0.72);
    drawArm(ctx, turned([146, 82]), p);
    ctx.restore();
  }

  Object.assign(P, { drawCrawler: drawCrawler });
})(window.Deadhold);
