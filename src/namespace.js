// Global namespace & shared utility helpers for DEADHOLD (zero-build file:// compatible)
window.Deadhold = window.Deadhold || {
  DATA: {},
  ENGINE: {},
  UI: {},
  UTIL: {},
};

(function (DH) {
  const U = DH.UTIL;

  U.WIDTH = 1280;
  U.HEIGHT = 720;

  U.clamp = function (v, min, max) {
    return v < min ? min : v > max ? max : v;
  };

  U.lerp = function (a, b, t) {
    return a + (b - a) * t;
  };

  U.dist = function (x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return Math.hypot(dx, dy);
  };

  U.distSq = function (x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return dx * dx + dy * dy;
  };

  U.rand = function (min, max) {
    return min + Math.random() * (max - min);
  };

  U.randInt = function (min, max) {
    return Math.floor(U.rand(min, max + 1));
  };

  U.pick = function (arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  };

  /**
   * Precomputes cumulative distances along a polyline path so units move at constant pixel/sec speed.
   */
  U.buildPathData = function (points) {
    const segs = [];
    let total = 0;
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const len = U.dist(a.x, a.y, b.x, b.y);
      segs.push({
        ax: a.x,
        ay: a.y,
        bx: b.x,
        by: b.y,
        len: len,
        startDist: total,
        endDist: total + len,
        nx: len > 0 ? -(b.y - a.y) / len : 0, // perpendicular normal for lane jitter
        ny: len > 0 ? (b.x - a.x) / len : 0,
        dx: len > 0 ? (b.x - a.x) / len : 1,
        dy: len > 0 ? (b.y - a.y) / len : 0,
      });
      total += len;
    }
    return { points, segs, totalLength: total };
  };

  /**
   * Samples position & heading along a built path with lateral lane offset.
   */
  U.samplePath = function (pathData, distance, laneOffset) {
    const d = U.clamp(distance, 0, pathData.totalLength);
    const segs = pathData.segs;
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      if (d <= s.endDist || i === segs.length - 1) {
        const t = s.len > 0 ? U.clamp((d - s.startDist) / s.len, 0, 1) : 0;
        return {
          x: s.ax + (s.bx - s.ax) * t + s.nx * (laneOffset || 0),
          y: s.ay + (s.by - s.ay) * t + s.ny * (laneOffset || 0),
          dx: s.dx,
          dy: s.dy,
        };
      }
    }
    const last = pathData.points[pathData.points.length - 1];
    return { x: last.x, y: last.y, dx: 1, dy: 0 };
  };

  /**
   * Finds nearest point on a set of paths (used to constrain barricade rally points cleanly near roads).
   */
  U.nearestPointOnPaths = function (paths, px, py) {
    let best = { x: px, y: py, dist: Infinity };
    for (let p = 0; p < paths.length; p++) {
      const segs = paths[p].segs;
      for (let i = 0; i < segs.length; i++) {
        const s = segs[i];
        const vx = s.bx - s.ax;
        const vy = s.by - s.ay;
        const lenSq = vx * vx + vy * vy;
        let t = 0;
        if (lenSq > 0) {
          t = U.clamp(((px - s.ax) * vx + (py - s.ay) * vy) / lenSq, 0, 1);
        }
        const cx = s.ax + vx * t;
        const cy = s.ay + vy * t;
        const d = U.dist(px, py, cx, cy);
        if (d < best.dist) {
          best = { x: cx, y: cy, dist: d };
        }
      }
    }
    return best;
  };

  /** Distance along a path at which it comes closest to a point. */
  U.nearestPathDist = function (pathData, x, y) {
    let best = 0;
    let bestDist = Infinity;
    for (let d = 0; d <= pathData.totalLength; d += 8) {
      const pt = U.samplePath(pathData, d, 0);
      const dist = U.dist(x, y, pt.x, pt.y);
      if (dist < bestDist) { bestDist = dist; best = d; }
    }
    return best;
  };

  let lastId = 0;

  U.nextId = function () {
    lastId += 1;
    return lastId;
  };

  /** Makes sure new ids never collide with ids from a restored mission. */
  U.reserveIds = function (upTo) {
    lastId = Math.max(lastId, Number(upTo) || 0);
  };
})(window.Deadhold);
