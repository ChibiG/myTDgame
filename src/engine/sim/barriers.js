// Hidden side paths: camouflage, breach and open-path checks
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.SimParts = DH.ENGINE.SimParts || {}; // functions shared between the files in this folder

  const REVEAL_SECONDS = 4.5; // so long arrows show the new way

  function isPathOpen(state, pathIndex) {
    const bars = state.laneBarriers || [];
    for (let i = 0; i < bars.length; i++) {
      if (bars[i].pathIndex === pathIndex && bars[i].status !== "breached") return false;
    }
    return P.isSpecialPathOpen(state, pathIndex);
  }

  function nearestOpenPathIndex(state, x, y) {
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < state.paths.length; i++) {
      if (!isPathOpen(state, i)) continue;
      const d = U.nearestPointOnPaths([state.paths[i]], x, y).dist;
      if (d < bestDist - 0.5) { bestDist = d; best = i; }
    }
    return best;
  }

  /** A tank rams what is in front of it and stops there, everybody else tramples the path free on foot. */
  function breachGoal(state, b) {
    if (b.breacherType !== "governor_tank") return Math.min(b.cover.end, 460);
    return Math.max(0, U.nearestPathDist(state.paths[b.pathIndex], b.x, b.y) - 32);
  }

  function beginBarrierBreach(state, b) {
    if (!b || b.status !== "sealed") return;
    b.status = "breaching";
    b.breachTimer = 0;
    b.hpPct = 1;
    b.slamTimer = 0.55;
    b.breachers = [];
    const cnt = b.breacherCount || 4;
    for (let i = 0; i < cnt; i++) {
      b.breachers.push({
        typeId: b.breacherType || "walker",
        lane: (i - (cnt - 1) / 2) * 17,
        back: (i * 37) % 52, // distance behind the front, so they do not walk in line
        x: 0, y: 0, facing: 1,
        animPhase: Math.random() * 40,
        lungeTimer: 0,
      });
    }
    placeBreachers(state, b);
    state.screenShake = Math.max(state.screenShake, 3);
    DH.ENGINE.Audio.play("breach_alarm");
    if (DH.UI.showAlert) {
      DH.UI.showAlert((b.breacherType === "governor_tank" ? "⚠️ Ein Panzer rammt: " : "⚠️ Beißer brechen durch: ") + b.name + ". Noch " + Math.ceil(b.breachDuration) + "s!", "horde", 5.5);
    }
  }

  function placeBreachers(state, b) {
    const path = state.paths[b.pathIndex];
    const goal = breachGoal(state, b);
    const pct = U.clamp(b.breachTimer / b.breachDuration, 0, 1);
    let reach = b.breacherType === "governor_tank" ? Math.min(1, pct * 3) : pct;
    if (b.status === "breached") reach = b.revealTimer / REVEAL_SECONDS; // the tank drives back out
    b.breachers.forEach(function (br) {
      const d = reach * (goal + 60) - 60 - (br.back || 0) * (1 - reach * 0.5);
      const start = U.samplePath(path, 0, br.lane || 0);
      const pt = d >= 0 ? U.samplePath(path, d, br.lane || 0) : { x: start.x + start.dx * d, y: start.y + start.dy * d, dx: start.dx };
      br.animPhase += U.dist(br.x, br.y, pt.x, pt.y) < 40 ? U.dist(br.x, br.y, pt.x, pt.y) : 0;
      if (b.status === "breaching" && Math.abs(pt.x - br.x) > 0.02) br.facing = pt.x > br.x ? 1 : -1;
      br.x = pt.x;
      br.y = pt.y;
    });
  }

  /** Things on the path topple one after the other, each only once. */
  function toppleProps(state, b, step) {
    b.cover.props.forEach(function (p) {
      if (p.fall > 0) { p.fall = Math.min(1, p.fall + step / 0.7); return; }
      if (b.cover.front < p.dist - 14) return;
      p.fall = 0.001;
      P.addParticles(state, p.def.x, p.def.y - 12, 12, b.debrisColor || "#7a944a", 30, 115, 2, 5, 0.6);
      DH.ENGINE.Audio.play("barrier_hit");
    });
  }

  function updateBreach(state, b, step) {
    b.breachTimer += step;
    b.hpPct = U.clamp(1 - b.breachTimer / Math.max(0.5, b.breachDuration), 0, 1);
    // A tank clears everything at the end in one go
    b.cover.front = b.breacherType === "governor_tank" ? 0 : (1 - b.hpPct) * (breachGoal(state, b) + 40);
    placeBreachers(state, b);
    toppleProps(state, b, step);

    b.breachers.forEach(function (br) { if (br.lungeTimer > 0) br.lungeTimer = Math.max(0, br.lungeTimer - step); });
    b.slamTimer -= step;
    if (b.slamTimer <= 0) {
      b.slamTimer = 0.5;
      const br = b.breachers[Math.floor(Math.random() * b.breachers.length)];
      br.lungeTimer = 0.26;
      P.addParticles(state, br.x + br.facing * 12, br.y - 4, 5, b.debrisColor || "#a87e48", 20, 80, 2, 4.5, 0.5);
      if (b.breacherType === "governor_tank" && b.breachTimer > b.breachDuration / 3) DH.ENGINE.Audio.play("barrier_hit");
    }
    if (b.breachTimer >= b.breachDuration) finishBreach(state, b);
  }

  function finishBreach(state, b) {
    b.status = "breached";
    b.hpPct = 0;
    b.revealTimer = REVEAL_SECONDS;
    b.cover.front = b.cover.end + 200;
    toppleProps(state, b, 0);
    // Convert 2 vanguard breachers into real enemies
    const isTank = b.breacherType === "governor_tank";
    const spawnType = b.breacherType === "swat" || isTank ? "walker" : (b.breacherType || "walker");
    for (let k = 0; k < 2; k++) {
      P.spawnEnemy(state, spawnType, b.pathIndex, true, isTank || !b.breachers[k]
        ? { x: b.x - 10 + k * 14, y: b.y + (k === 0 ? -8 : 8) }
        : { x: b.breachers[k].x, y: b.breachers[k].y });
    }
    const at = b.breachers[0];
    P.addParticles(state, at.x, at.y - 10, 22, b.debrisColor || "#a87e48", 40, 150, 3, 6, 0.8);
    P.addParticles(state, at.x, at.y - 6, 12, "#cfc2a8", 25, 95, 4, 8, 0.7);
    state.screenShake = Math.max(state.screenShake, 5);
    DH.ENGINE.Audio.play("barrier_break");
    if (!isTank) b.breachers = [];
    if (DH.UI.showAlert) DH.UI.showAlert("💥 " + b.name + ": Der Weg ist jetzt offen!", "horde", 3.8);
  }

  function updateLaneBarriers(state, step) {
    (state.laneBarriers || []).forEach(function (b) {
      if (b.status === "breaching") updateBreach(state, b, step);
      else if (b.status === "breached") {
        if (b.revealTimer > 0) b.revealTimer = Math.max(0, b.revealTimer - step);
        if (b.revealTimer <= 0) b.breachers = [];
        else placeBreachers(state, b);
        toppleProps(state, b, step);
      }
    });
  }

  Object.assign(P, {
    isPathOpen: isPathOpen,
    nearestOpenPathIndex: nearestOpenPathIndex,
    beginBarrierBreach: beginBarrierBreach,
    updateLaneBarriers: updateLaneBarriers,
  });
})(window.Deadhold);
