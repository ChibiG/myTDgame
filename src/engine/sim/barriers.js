// Hidden side paths: camouflage, breach and open-path checks
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.SimParts = DH.ENGINE.SimParts || {}; // functions shared between the files in this folder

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

  /** Distance along a path at which it comes closest to a point. */
  function nearestPathDist(pathData, x, y) {
    let best = 0;
    let bestD = Infinity;
    for (let d = 0; d <= pathData.totalLength; d += 8) {
      const pt = U.samplePath(pathData, d, 0);
      const dd = U.dist(x, y, pt.x, pt.y);
      if (dd < bestD) { bestD = dd; best = d; }
    }
    return best;
  }

  function beginBarrierBreach(state, b) {
    if (!b || b.status !== "sealed") return;
    b.status = "breaching";
    b.breachTimer = 0;
    b.hpPct = 1;
    b.shakeTimer = 0.25;
    b.slamTimer = 0.55;
    b.breachers = [];
    const pathData = state.paths[b.pathIndex] || state.paths[0];
    // The attackers queue up behind the start of the path and line up across it in front of the barrier
    const startPt = U.samplePath(pathData, 0, 0);
    const barrierDist = nearestPathDist(pathData, b.x, b.y);
    const cnt = b.breacherCount || 4;
    for (let i = 0; i < cnt; i++) {
      const slot = (i - (cnt - 1) / 2) * 16;
      const post = U.samplePath(pathData, Math.max(0, barrierDist - 32 - (i % 2) * 12), slot);
      b.breachers.push({
        typeId: b.breacherType || "walker",
        x: startPt.x - startPt.dx * (16 + i * 18) - startPt.dy * slot * 0.7,
        y: startPt.y - startPt.dy * (16 + i * 18) + startPt.dx * slot * 0.7,
        tx: post.x,
        ty: post.y,
        facing: b.x >= post.x ? 1 : -1,
        animPhase: Math.random() * 40,
        lungeTimer: 0,
        arrived: false,
      });
    }
    state.screenShake = Math.max(state.screenShake, 5);
    DH.ENGINE.Audio.play("breach_alarm");
    P.addFloatingText(state, b.x, b.y - 46, "⚠️ VERSTECKTER WEG WIRD FREIGELEGT!", "#ff6e42", 14);
    if (DH.UI.showAlert) {
      DH.UI.showAlert((b.breacherType === "governor_tank" ? "⚠️ ALARM: Ein Panzer rammt '" : "⚠️ ALARM: Beißer brechen '") + b.name + "' auf – " + Math.ceil(b.breachDuration) + "s Zeit für Türme!", "horde", 5.5);
    }
  }

  function updateLaneBarriers(state, step) {
    const bars = state.laneBarriers || [];
    for (let i = 0; i < bars.length; i++) {
      const b = bars[i];
      if (b.shakeTimer > 0) b.shakeTimer = Math.max(0, b.shakeTimer - step);
      if (b.status === "breached") {
        if (b.revealTimer > 0) b.revealTimer = Math.max(0, b.revealTimer - step);
        continue;
      }
      if (b.status !== "breaching") continue;

      b.breachTimer += step;
      b.hpPct = U.clamp(1 - b.breachTimer / Math.max(0.5, b.breachDuration), 0, 1);

      // Peel away hidden-path camouflage cover patches piece-by-piece as zombies tear through!
      const patches = b.coverPatches || [];
      if (!b.clearedPatches) b.clearedPatches = {};
      for (let pk = 0; pk < patches.length; pk++) {
        const pt = patches[pk];
        if (!b.clearedPatches[pk] && b.hpPct <= (pt.threshold || 0)) {
          b.clearedPatches[pk] = true;
          b.shakeTimer = 0.32;
          P.addParticles(state, pt.x, pt.y - 16, 18, b.debrisColor || "#7a944a", 35, 145, 3, 6.5, 0.72);
          P.addParticles(state, pt.x, pt.y - 8, 10, "#bfb096", 20, 85, 3.5, 7, 0.6);
          state.screenShake = Math.max(state.screenShake, 4.5);
          DH.ENGINE.Audio.play("barrier_hit");
        }
      }

      let anyArrived = false;
      for (let j = 0; j < b.breachers.length; j++) {
        const br = b.breachers[j];
        if (br.lungeTimer > 0) br.lungeTimer = Math.max(0, br.lungeTimer - step);
        const d = U.dist(br.x, br.y, br.tx, br.ty);
        if (d > 5) {
          const mv = Math.min(d, 98 * step);
          br.x += ((br.tx - br.x) / d) * mv;
          br.y += ((br.ty - br.y) / d) * mv;
          br.animPhase += mv;
        } else {
          br.arrived = true;
          anyArrived = true;
        }
      }

      if (anyArrived) {
        b.slamTimer -= step;
        if (b.slamTimer <= 0) {
          b.slamTimer = 0.62;
          b.shakeTimer = 0.24;
          for (let j = 0; j < b.breachers.length; j++) {
            if (b.breachers[j].arrived) b.breachers[j].lungeTimer = 0.26;
          }
          P.addParticles(state, b.x - 8, b.y - 10, 7, b.debrisColor || "#a87e48", 30, 115, 2.5, 5.5, 0.52);
          P.addParticles(state, b.x - 4, b.y - 14, 3, "#ffd452", 35, 95, 1.5, 3, 0.3);
          state.noiseRipples.push({
            x: b.x, y: b.y, radius: 14, maxRadius: 68,
            life: 0.42, maxLife: 0.42, color: "rgba(255, 92, 54, 0.72)",
          });
          DH.ENGINE.Audio.play("barrier_hit");
        }
      }

      if (b.breachTimer >= b.breachDuration) {
        b.status = "breached";
        b.hpPct = 0;
        b.revealTimer = 5.5;
        b.breachers = [];

        // Explosive collapse of the barricade!
        P.addShockwave(state, b.x, b.y - 6, 85, "#ff8b3d");
        P.addParticles(state, b.x, b.y - 10, 26, b.debrisColor || "#a87e48", 45, 175, 3, 7, 0.85);
        P.addParticles(state, b.x, b.y - 6, 14, "#cfc2a8", 25, 105, 4, 8, 0.7);
        state.screenShake = Math.max(state.screenShake, 8.5);
        DH.ENGINE.Audio.play("barrier_break");
        P.addFloatingText(state, b.x, b.y - 34, "💥 DURCHBROCHEN! NEUER WEG!", "#ff5942", 16);
        if (DH.UI.showAlert) {
          DH.UI.showAlert("💥 " + b.name.toUpperCase() + " GEFALLEN! Nebenweg ist jetzt offen!", "horde", 3.8);
        }
        // Convert 2 vanguard breachers into real enemies storming through the rubble!
        const spawnType = b.breacherType === "swat" || b.breacherType === "governor_tank" ? "walker" : (b.breacherType || "walker");
        for (let k = 0; k < 2; k++) {
          P.spawnEnemy(state, spawnType, b.pathIndex, true, { x: b.x - 10 + k * 14, y: b.y + (k === 0 ? -8 : 8) });
        }
      }
    }
  }

  Object.assign(P, {
    isPathOpen: isPathOpen,
    nearestOpenPathIndex: nearestOpenPathIndex,
    beginBarrierBreach: beginBarrierBreach,
    updateLaneBarriers: updateLaneBarriers,
  });
})(window.Deadhold);
