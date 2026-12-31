// Fair warning: where the next attackers come from, told before they are there
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.SimParts = DH.ENGINE.SimParts || {}; // functions shared between the files in this folder

  const OPENING_GRACE = 12; // seconds between the opening of a way and the first enemy on it; a breach has its own time

  function openingOf(state, pathIndex) {
    return ((state.level.special && state.level.special.openings) || []).find(function (o) { return o.path === pathIndex; });
  }

  /** The wave in which this path is used for the first time, 0 for a path that is open from the start. */
  function openingWave(state, pathIndex) {
    const bar = state.laneBarriers.find(function (b) { return b.pathIndex === pathIndex; });
    if (bar) return bar.unlockWave;
    const opening = openingOf(state, pathIndex);
    return opening ? opening.wave : 0;
  }

  /** "von rechts unten", or the name of the place if the path starts in the middle of the map. */
  function sideText(state, pathIndex) {
    const from = (state.laneBarriers.find(function (b) { return b.pathIndex === pathIndex; }) || openingOf(state, pathIndex) || {}).from;
    if (from) return from;
    const s = U.samplePath(state.paths[pathIndex], 0, 0);
    const side = s.x <= 0 ? "links" : s.x >= U.WIDTH ? "rechts" : "";
    const height = s.y < U.HEIGHT * 0.4 ? "oben" : s.y > U.HEIGHT * 0.6 ? "unten" : "";
    return ["von", side, height].filter(Boolean).join(" ");
  }

  /** Seconds until the first enemy of the running wave steps on this path, null once it is on its way. */
  function secondsToFirst(state, pathIndex) {
    let planned = 0;
    state.level.waves[state.waveIndex - 1].groups.forEach(function (g) { if ((g.path || 0) === pathIndex) planned += g.count; });
    const waiting = state.spawnQueue.filter(function (q) { return q.path === pathIndex && q.waveNum === state.waveIndex; });
    if (!planned || waiting.length < planned) return null;
    return waiting.reduce(function (min, q) { return Math.min(min, q.delay); }, Infinity);
  }

  /** New ways are announced a whole wave ahead, until the first enemy walks there. */
  function newPaths(state) {
    const list = [];
    if (state.waveIndex === 0) return list;
    state.paths.forEach(function (path, i) {
      const wave = openingWave(state, i);
      if (!wave) return;
      if (state.waveIndex === wave - 1) list.push({ path: i, wave: wave, seconds: null });
      else if (state.waveIndex === wave) {
        const seconds = secondsToFirst(state, i);
        if (seconds !== null) list.push({ path: i, wave: wave, seconds: seconds });
      }
    });
    return list;
  }

  function nextGroups(state) {
    return state.waveIndex > 0 && P.canCallWave(state) ? state.level.waves[state.waveIndex].groups : [];
  }

  /** Side paths that are already known and used by the next wave, shown in the pause before it. */
  function nextSidePaths(state) {
    const list = [];
    nextGroups(state).forEach(function (g) {
      if (g.path && list.indexOf(g.path) === -1 && P.isPathOpen(state, g.path)) list.push(g.path);
    });
    return list;
  }

  /** Holes in the roof through which somebody falls in the next or in the running wave. */
  function nextHoles(state) {
    const list = [];
    nextGroups(state).concat(state.spawnQueue).forEach(function (g) {
      if (g.hole !== undefined && list.indexOf(g.hole) === -1) list.push(g.hole);
    });
    return list;
  }

  /** At the beginning of the pause, so there is still time to build. */
  function announceNewPaths(state) {
    const sides = newPaths(state).filter(function (n) { return n.wave === state.waveIndex + 1; })
      .map(function (n) { return sideText(state, n.path); });
    if (!sides.length) return;
    DH.ENGINE.Audio.play("breach_alarm");
    if (DH.UI.showAlert) {
      DH.UI.showAlert("⚠️ Ab Welle " + (state.waveIndex + 1) + " kommen Gegner auch " + sides.join(" und ") + "! Die Pfeile zeigen den neuen Weg.", "horde", 8);
    }
  }

  Object.assign(P, {
    OPENING_GRACE: OPENING_GRACE,
    openingOf: openingOf,
    sideText: sideText,
    newPaths: newPaths,
    nextSidePaths: nextSidePaths,
    nextHoles: nextHoles,
    announceNewPaths: announceNewPaths,
  });
})(window.Deadhold);
