// What lies under the mouse. Click and mouse pointer both ask here, so what lights up is also what gets chosen.
// The areas follow the pictures, not only the spot on the ground where a thing stands.
(function (DH) {
  const U = DH.UTIL;

  const TOWER_HEIGHT = { 1: 76, 2: 84, 3: 93, 4: 100 }; // as drawn in draw/units.js

  // Half width, top and bottom around the position. The sizes are those of the pictures in draw/world.js.
  const LOOT_BOX = {
    police: { half: 54, top: -46, bottom: 24 },
    ambulance: { half: 42, top: -46, bottom: 24 },
    military: { half: 38, top: -42, bottom: 24 },
    prop_backpack: { half: 24, top: -26, bottom: 18 },
    wreck_locker: { half: 36, top: -46, bottom: 24 },
    wreck_medcab: { half: 36, top: -46, bottom: 24 },
  };

  /** 0 = right in the middle, 1 = at the edge, more = missed. */
  function inBox(x, y, cx, cy, box) {
    const middle = cy + (box.top + box.bottom) / 2;
    return Math.max(Math.abs(x - cx) / box.half, Math.abs(y - middle) / ((box.bottom - box.top) / 2));
  }

  function lootDistance(spot, x, y) {
    if (spot.painted) return U.dist(x, y, spot.x, spot.y) / (spot.reach + 5);
    return inBox(x, y, spot.x, spot.y, LOOT_BOX[spot.sprite] || LOOT_BOX[spot.type]);
  }

  function towerDistance(tower, x, y) {
    const height = TOWER_HEIGHT[DH.DATA.TOWERS[tower.defId].tier];
    return inBox(x, y, tower.x, tower.y, { half: 40, top: 24 - height * 0.92, bottom: 29 });
  }

  function padDistance(pad, x, y) { return Math.hypot((x - pad.x) / 40, (y - pad.y) / 30); }

  function overBeacon(state, x, y) {
    const bp = state.level.beaconPos;
    return DH.ENGINE.Sim.canCallWave(state) &&
      (U.dist(x, y, bp.x, bp.y) <= 36 || (Math.abs(x - bp.x) <= 44 && y >= bp.y && y <= bp.y + 47));
  }

  /** The thing whose middle is nearest wins, so neighbours never block each other. */
  function nearest(list, kind, distance, best) {
    list.forEach(function (target) {
      const d = distance(target);
      if (d <= 1 && (!best || d < best.d)) best = { kind: kind, target: target, d: d };
    });
    return best;
  }

  /** Returns { kind, target } or null. kinds: beacon, loot, use, tower, pad, hero, enemy */
  function pick(state, x, y) {
    if (overBeacon(state, x, y)) return { kind: "beacon", target: null };
    let best = nearest(state.scavengeSpots.filter(function (s) { return !s.looted; }), "loot", function (s) { return lootDistance(s, x, y); }, null);
    best = nearest(state.towers, "tower", function (t) { return towerDistance(t, x, y); }, best);
    best = nearest(state.pads.filter(function (p) { return !p.towerId; }), "pad", function (p) { return padDistance(p, x, y); }, best);
    if (best) return best;

    const spot = DH.ENGINE.Sim.usableAt(state, x, y);
    if (spot) return { kind: "use", target: spot };

    // Figures come last: they walk around and must not block what stands still
    const h = state.hero;
    if (h.alive && inBox(x, y, h.x, h.y, { half: 20, top: -54, bottom: 12 }) <= 1) return { kind: "hero", target: h };
    return nearest(state.enemies.filter(function (e) { return e.alive; }), "enemy", function (e) {
      return inBox(x, y, e.x, e.y, { half: Math.max(17, e.def.radius + 6), top: -(e.def.spriteH || 44), bottom: 10 });
    }, null);
  }

  DH.ENGINE.Picking = { pick: pick };
})(window.Deadhold);
