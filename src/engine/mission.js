// Running mission: complete snapshot in localStorage, so a battle can be continued after closing the browser
(function (DH) {
  const U = DH.UTIL;
  const KEY = "deadhold_td_mission_v1";
  const VERSION = 1;
  let current = null; // the same snapshot in memory, for browsers that refuse to store it

  // Plain values that are stored and restored one to one
  const STATE_FIELDS = [
    "speed", "time", "lives", "scrap", "noise", "noiseGraceTimer", "noiseWarned", "lootStreak", "lootTimer", "noiseLinger", "hordesTriggered", "frenzyTimer",
    "ammoBuffTimer", "neganTributeTimer", "waveIndex", "waveActive", "waveIntermissionTimer",
    "waveTotalEnemies", "waveSpawnedEnemies", "waveKilledEnemies", "waveLeaks", "waveTrackers",
    "spawnQueue", "events", "corpses", "soldiers", "towers", "skillCooldowns", "airstrikes", "stats",
  ];
  const HERO_FIELDS = [
    "x", "y", "homeX", "homeY", "targetX", "targetY", "hasMoveOrder", "facing", "hp", "alive",
    "respawnTimer", "respawnDuration", "autoSkillCooldown", "ultimateCooldown", "ultimateBuffTimer",
    "scavengeTargetId", "scavengeProgress", "scavengeDuration", "kills", "combatStance", "sickTime",
  ];
  const BARRIER_FIELDS = ["status", "breachTimer", "hpPct", "slamTimer", "breachers"];

  function pick(obj, fields) {
    const out = {};
    fields.forEach(function (f) { if (obj[f] !== undefined) out[f] = obj[f]; });
    return out;
  }

  function withoutTowerRefs(list) {
    return (list || []).map(function (fx) { return { value: fx.value, time: fx.time, tower: null, source: fx.source }; });
  }

  function snapshot(state) {
    return {
      version: VERSION,
      savedAt: Date.now(),
      levelId: state.levelId,
      heroId: state.heroId,
      difficulty: state.difficulty,
      nextId: U.nextId(),
      state: pick(state, STATE_FIELDS),
      hero: pick(state.hero, HERO_FIELDS),
      looted: state.scavengeSpots.filter(function (s) { return s.looted; }).map(function (s) { return s.id; }),
      barriers: state.laneBarriers.map(function (b) { return Object.assign({ id: b.id }, pick(b, BARRIER_FIELDS)); }),
      enemies: state.enemies.filter(function (e) { return e.alive; }).map(function (e) {
        const copy = Object.assign({}, e, {
          engagedBy: null, slows: withoutTowerRefs(e.slows), burns: withoutTowerRefs(e.burns), bleeds: withoutTowerRefs(e.bleeds),
        });
        delete copy.def; // comes from the game data again
        return copy;
      }),
    };
  }

  function restore(data, save) {
    if (!isUsable(data)) return null;
    // Deep copy, so the running game never writes into the snapshot
    const d = JSON.parse(JSON.stringify(data));
    const state = DH.ENGINE.State.createGameState(d.levelId, d.heroId, d.difficulty, save);
    U.reserveIds(d.nextId);
    Object.assign(state, pick(d.state, STATE_FIELDS));
    Object.assign(state.hero, pick(d.hero, HERO_FIELDS));
    state.hero.hp = Math.min(state.hero.hp, state.hero.maxHp);

    state.pads.forEach(function (pad) {
      const tower = state.towers.find(function (t) { return t.padId === pad.id; });
      pad.towerId = tower ? tower.id : null;
    });
    state.events = Object.assign(DH.ENGINE.SimParts.createEventState(state.level), state.events);
    state.soldiers.forEach(function (s) { s.engagedEnemyId = null; });
    state.scavengeSpots.forEach(function (s) { s.looted = d.looted.indexOf(s.id) !== -1; });
    state.laneBarriers.forEach(function (b) {
      const stored = d.barriers.find(function (x) { return x.id === b.id; });
      if (stored) Object.assign(b, pick(stored, BARRIER_FIELDS));
    });
    state.enemies = d.enemies.map(function (e) {
      e.def = DH.DATA.ENEMIES[e.typeId];
      return e;
    });
    state.paused = true;
    return state;
  }

  function isUsable(d) {
    return !!(
      d && d.version === VERSION &&
      DH.DATA.LEVELS[d.levelId] && DH.DATA.HEROES[d.heroId] && DH.DATA.DIFFICULTIES[d.difficulty] &&
      d.state && d.hero && Array.isArray(d.enemies) && Array.isArray(d.looted) && Array.isArray(d.barriers) &&
      Array.isArray(d.state.towers) && Array.isArray(d.state.soldiers) && Array.isArray(d.state.spawnQueue) &&
      d.state.towers.every(function (t) { return DH.DATA.TOWERS[t.defId]; }) &&
      d.enemies.every(function (e) { return DH.DATA.ENEMIES[e.typeId]; })
    );
  }

  /** Stores the running battle together with the hero's experience, so both always match. */
  function store(state, save) {
    if (!state || state.screen !== "playing") return false;
    save.heroProgress[state.heroId] = { level: state.hero.level, xp: state.hero.xp };
    current = JSON.stringify(snapshot(state));
    try {
      window.localStorage.setItem(KEY, current);
    } catch (e) {
      return false;
    }
    return DH.ENGINE.State.writeSave(save);
  }

  function readStored() {
    try { return window.localStorage.getItem(KEY); } catch (e) { return null; }
  }

  /** Has the player already built or fought in this battle? Otherwise nothing is lost by starting anew. */
  function hasProgress(data) {
    return data.state.waveIndex > 0 || data.state.towers.length > 0 || data.looted.length > 0;
  }

  function load() {
    try {
      const d = JSON.parse(readStored() || current);
      return isUsable(d) ? d : null;
    } catch (e) {
      return null;
    }
  }

  /** Takes over the battle from a backup file; without a usable one there is simply no running battle. */
  function importSnapshot(data) {
    clear();
    if (!isUsable(data)) return;
    try { window.localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* storage not available */ }
  }

  function clear() {
    current = null;
    try { window.localStorage.removeItem(KEY); } catch (e) { /* storage not available */ }
  }

  DH.ENGINE.Mission = { store: store, load: load, clear: clear, hasProgress: hasProgress, importSnapshot: importSnapshot, snapshot: snapshot, restore: restore };
})(window.Deadhold);
