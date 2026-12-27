// Sharp sprite copies in screen resolution and walk-cycle frames built from the leg skeletons in src/data/rigs.js.
// Both are created on first use and kept until the canvas changes its size.
(function (DH) {
  const P = DH.ENGINE.DrawParts = DH.ENGINE.DrawParts || {}; // functions shared between the files in this folder

  const FRAMES = 16;
  const OVERSAMPLE = 1.3; // copies are a little larger than needed, so tilting and stretching stays sharp
  const PAD = 0.16; // free border around a walk frame (share of the height) for legs that swing out
  const PAD_BELOW = 0.06; // for toes that point down
  const GROUND = 97; // floor in percent of the sprite height
  const RAD = Math.PI / 180;

  let scale = 1;
  let copies = {};

  /** Pixels per game unit. A new value (window resized) discards all copies. */
  function setDrawScale(s) {
    if (Math.abs(s - scale) < 1e-6) return;
    scale = s;
    copies = {};
  }

  function newCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }

  /** Halving step by step keeps outlines that a single large reduction would blur away. */
  function shrink(img, w, h) {
    let src = img;
    let sw = img.naturalWidth || img.width;
    let sh = img.naturalHeight || img.height;
    while (sw > w * 2 && sh > h * 2) {
      const half = newCanvas(sw / 2, sh / 2);
      const hx = half.getContext("2d");
      hx.imageSmoothingQuality = "low";
      hx.drawImage(src, 0, 0, sw, sh, 0, 0, half.width, half.height);
      src = half; sw = half.width; sh = half.height;
    }
    const out = newCanvas(w, h);
    const ox = out.getContext("2d");
    ox.imageSmoothingQuality = "high";
    ox.drawImage(src, 0, 0, sw, sh, 0, 0, out.width, out.height);
    return out;
  }

  function sharpCopy(img, targetH) {
    const id = img.src + "|" + Math.round(targetH);
    if (!copies[id]) {
      const h = Math.min(img.naturalHeight, targetH * scale * OVERSAMPLE);
      copies[id] = shrink(img, h * img.naturalWidth / img.naturalHeight, h);
    }
    return copies[id];
  }

  /** The battle map in exactly the resolution of the canvas. */
  function mapCopy(img, w, h) {
    const id = "map|" + img.src;
    if (!copies[id]) copies[id] = shrink(img, w, h);
    return copies[id];
  }

  // Angle of a bone, 0 = straight down, positive = pointing forward (right)
  function boneAngle(a, b) { return Math.atan2(b[0] - a[0], b[1] - a[1]); }
  function boneLength(a, b) { return Math.hypot(b[0] - a[0], b[1] - a[1]); }
  function along(p, angle, len) { return [p[0] + Math.sin(angle) * len, p[1] + Math.cos(angle) * len]; }

  /** Position of one leg at phase p: 0..PI on the ground moving back, PI..2*PI swinging forward. */
  function legPose(leg, gait, p, drag) {
    const lift = Math.max(0, -Math.sin(p));
    const thigh = (gait.bias + gait.swing * (1 - drag * 0.35) * Math.cos(p)) * RAD;
    const shin = thigh - (4 + gait.bend * (1 - drag) * lift) * RAD;
    const heelUp = Math.max(0, -Math.cos(p)) * (0.35 + lift * 0.65);
    const toesUp = Math.max(0, Math.cos(p)) * 0.4;
    const foot = (heelUp * gait.swing * 1.1 - toesUp * gait.swing) * RAD;
    const knee = along(leg.hip, thigh, boneLength(leg.hip, leg.knee));
    const ankle = along(knee, shin, boneLength(leg.knee, leg.ankle));
    return { thigh: thigh, shin: shin, foot: foot, knee: knee, ankle: ankle };
  }

  function tracePoly(ctx, poly) {
    poly.forEach(function (pt, i) { if (i === 0) ctx.moveTo(pt[0], pt[1]); else ctx.lineTo(pt[0], pt[1]); });
    ctx.closePath();
  }

  function isClockwise(poly) {
    let sum = 0;
    poly.forEach(function (a, i) {
      const b = poly[(i + 1) % poly.length];
      sum += a[0] * b[1] - b[0] * a[1];
    });
    return sum > 0;
  }

  /** Keeps only the side of a line through a joint that "side" points to; overlap widens it past the line. */
  function clipHalf(ctx, joint, side, overlap) {
    ctx.save();
    ctx.translate(joint[0], joint[1]);
    ctx.rotate(-side); // local +y now points along "side"
    ctx.beginPath();
    ctx.rect(-150, -overlap, 300, 300);
    ctx.restore();
    ctx.clip();
  }

  /** Draws one piece of a leg, turned around its joint and moved to its new place. */
  function drawPiece(ctx, img, w, leg, joint, place, turn, cuts, capRadius) {
    ctx.save();
    ctx.translate(place[0], place[1]);
    ctx.rotate(-turn); // canvas angles run clockwise, bone angles towards the front
    ctx.translate(-joint[0], -joint[1]);

    ctx.beginPath();
    tracePoly(ctx, leg.poly);
    if (capRadius) {
      // rounded top behind the waistband, so no gap opens while the thigh swings
      ctx.moveTo(joint[0] + capRadius, joint[1]);
      ctx.arc(joint[0], joint[1], capRadius, 0, Math.PI * 2, !isClockwise(leg.poly));
    }
    ctx.clip();
    cuts.forEach(function (c) { clipHalf(ctx, c[0], c[1], c[2]); });
    ctx.drawImage(img, 0, 0, w, 100);
    ctx.restore();
  }

  function drawLeg(ctx, img, w, leg, pose) {
    const thigh = boneAngle(leg.hip, leg.knee);
    const shin = boneAngle(leg.knee, leg.ankle);
    const foot = leg.footTilt * RAD;
    // The knee is cut along the bisector of both bones, the ankle along the upper edge of the foot
    const knee = Math.atan2(Math.sin(thigh) + Math.sin(shin), Math.cos(thigh) + Math.cos(shin));
    const ankle = -foot;
    drawPiece(ctx, img, w, leg, leg.ankle, pose.ankle, -pose.foot - ankle, [[leg.ankle, ankle, 1]]);
    drawPiece(ctx, img, w, leg, leg.knee, pose.knee, pose.shin - shin,
      [[leg.knee, knee, 2.5], [leg.ankle, ankle + Math.PI, 1.5]]);
    drawPiece(ctx, img, w, leg, leg.hip, leg.hip, pose.thigh - thigh, [[leg.knee, knee + Math.PI, 1.5]], 5);
  }

  function buildFrame(img, legs, gait, index, targetH) {
    const h = Math.min(img.naturalHeight, targetH * scale * OVERSAMPLE);
    const src = shrink(img, h * img.naturalWidth / img.naturalHeight, h);
    const w = 100 * img.naturalWidth / img.naturalHeight;
    const unit = h / 100;
    const pad = PAD * 100;
    const out = newCanvas((w + pad * 2) * unit, (100 + pad + PAD_BELOW * 100) * unit);
    const ctx = out.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.scale(unit, unit);
    ctx.translate(pad, pad);

    const p = (index / FRAMES) * Math.PI * 2;
    const poses = legs.map(function (leg, i) {
      // Two legs alternate; on four legs the diagonal pairs move together
      const offset = legs.length === 4 ? (i === 0 || i === 3 ? 0 : Math.PI) : i * Math.PI;
      return legPose(leg, gait, p + offset, i === 1 ? gait.limp : 0);
    });

    // The lowest foot stands on the floor: this gives the natural rise and fall of the body
    const lift = Math.min.apply(null, poses.map(function (pose, i) {
      const footHeight = Math.abs(legs[i].footTilt) < 45 ? GROUND - legs[i].ankle[1] : 10;
      return GROUND - footHeight - pose.ankle[1];
    }));
    ctx.translate(0, lift);

    for (let i = legs.length - 1; i >= 0; i--) drawLeg(ctx, src, w, legs[i], poses[i]);

    // Body: everything except the legs, rocking slightly around the hips
    const cx = (legs[0].hip[0] + legs[1].hip[0]) / 2;
    const cy = (legs[0].hip[1] + legs[1].hip[1]) / 2;
    ctx.translate(cx, cy);
    ctx.rotate(Math.sin(p) * gait.sway * RAD);
    ctx.translate(-cx, -cy);
    ctx.beginPath();
    ctx.rect(-pad, -pad, w + pad * 2, 100 + pad * 2);
    ctx.clip();
    legs.forEach(function (leg) {
      ctx.beginPath();
      ctx.rect(-pad, -pad, w + pad * 2, 100 + pad * 2);
      tracePoly(ctx, leg.poly);
      ctx.clip("evenodd");
    });
    ctx.drawImage(src, 0, 0, w, 100);
    return out;
  }

  /**
   * Draws a figure standing on (ax, ay). With a gait it walks: "walked" is the distance covered so far;
   * without one, or for drawings without a skeleton, the drawing itself is shown.
   */
  function drawFigure(ctx, key, gaitName, walked, ax, ay, targetH, flipX, rot, scaleX, scaleY) {
    const img = DH.ENGINE.Assets.get(key);
    if (!img) return false;
    const legs = DH.DATA.RIGS[key];
    if (!gaitName || !legs) return P.drawSpriteAnchored(ctx, img, ax, ay, targetH, flipX, rot, scaleX, scaleY);

    const turn = walked / (DH.DATA.GAITS[gaitName].stride * targetH);
    const index = Math.floor((turn - Math.floor(turn)) * FRAMES) % FRAMES;
    const id = key + "|" + gaitName + "|" + index + "|" + Math.round(targetH);
    if (!copies[id]) copies[id] = buildFrame(img, legs, DH.DATA.GAITS[gaitName], index, targetH);
    const frame = copies[id];
    const drawH = targetH * (1 + PAD + PAD_BELOW);
    const drawW = drawH * frame.width / frame.height;

    ctx.save();
    ctx.translate(ax, ay);
    if (rot) ctx.rotate(rot);
    ctx.scale((flipX ? -1 : 1) * (scaleX || 1), scaleY || 1);
    ctx.drawImage(frame, -drawW / 2, targetH * PAD_BELOW - drawH, drawW, drawH);
    ctx.restore();
    return true;
  }

  Object.assign(P, {
    setDrawScale: setDrawScale,
    sharpCopy: sharpCopy,
    mapCopy: mapCopy,
    drawFigure: drawFigure,
  });
})(window.Deadhold);
