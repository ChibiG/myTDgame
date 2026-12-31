// Multi-Map & Multi-Hero Persistence (localStorage) + Game State Factory
(function (DH) {
  const SAVE_KEY = "deadhold_td_save_v2";
  const LEGACY_KEY = "deadhold_td_save_v1";

  function defaultHeroProgress() {
    const prog = {};
    DH.DATA.HERO_ORDER.forEach(function (hid) {
      prog[hid] = { level: 1, xp: 0 };
    });
    return prog;
  }

  function defaultHeroSkills() {
    const sk = {};
    DH.DATA.HERO_ORDER.forEach(function (hid) { sk[hid] = {}; });
    return sk;
  }

  function perLevel(value) {
    const map = {};
    DH.DATA.LEVEL_ORDER.forEach(function (lid) { map[lid] = value; });
    return map;
  }

  function defaultSave() {
    return {
      starsEarned: 0,
      boughtUpgrades: {},
      selectedHero: "rick",
      selectedLevel: DH.DATA.LEVEL_ORDER[0],
      heroProgress: defaultHeroProgress(),
      heroSkills: defaultHeroSkills(),
      levelStars: perLevel(0),
      hardCompleted: perLevel(false),
      apocCompleted: perLevel(false),
      bestWaves: perLevel(0),
      selectedDifficulty: "normal",
      muted: false,
      volume: { master: 10, sfx: 10, music: 10, ambient: 10 }, // steps of 10 %
    };
  }

  function loadSave() {
    try {
      let raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) {
        // Smoothly migrate v1 save if user already played Milestone 1!
        const leg = window.localStorage.getItem(LEGACY_KEY);
        if (leg) {
          const old = JSON.parse(leg);
          const s = defaultSave();
          s.starsEarned = old.starsEarned || 0;
          s.boughtUpgrades = old.boughtUpgrades || {};
          s.heroProgress.rick = { level: old.rickLevel || 1, xp: old.rickXp || 0 };
          s.levelStars.level_1 = old.level1NormalStars || 0;
          s.hardCompleted.level_1 = !!old.level1HardCompleted;
          s.bestWaves.level_1 = old.bestWave || 0;
          writeSave(s);
          return s;
        }
        return defaultSave();
      }
      return normalizeSave(JSON.parse(raw));
    } catch (e) {
      // Keep the unreadable save instead of silently overwriting it with a fresh one
      try {
        const broken = window.localStorage.getItem(SAVE_KEY);
        if (broken) window.localStorage.setItem(SAVE_KEY + "_defekt", broken);
      } catch (ignored) { /* storage not available */ }
      return defaultSave();
    }
  }

  function wholeNumber(v, min, max) {
    const n = Math.floor(Number(v));
    return Number.isFinite(n) ? DH.UTIL.clamp(n, min, max) : min;
  }

  /** Stars come from the maps only, 3 each. Veteran and Apocalypse give a medal on the world map. */
  function starsFromProgress(save) {
    let sum = 0;
    DH.DATA.LEVEL_ORDER.forEach(function (lid) {
      sum += save.levelStars[lid];
    });
    return sum;
  }

  function maxStars() {
    return DH.DATA.LEVEL_ORDER.length * 3;
  }

  /** Builds a valid save from stored or imported data. Unknown fields are dropped, numbers are range-checked. */
  function normalizeSave(parsed) {
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Kein Deadhold-Spielstand");
    const src = parsed;
    const s = defaultSave();
    const part = function (key, id) { return src[key] && typeof src[key] === "object" ? src[key][id] : undefined; };

    DH.DATA.LEVEL_ORDER.forEach(function (lid) {
      s.levelStars[lid] = wholeNumber(part("levelStars", lid), 0, 3);
      s.hardCompleted[lid] = part("hardCompleted", lid) === true;
      s.apocCompleted[lid] = part("apocCompleted", lid) === true;
      s.bestWaves[lid] = wholeNumber(part("bestWaves", lid), 0, DH.DATA.LEVELS[lid].waves.length);
    });
    DH.DATA.HERO_ORDER.forEach(function (hid) {
      const cfg = DH.DATA.HEROES[hid];
      const prog = part("heroProgress", hid) || {};
      s.heroProgress[hid] = { level: wholeNumber(prog.level, 1, cfg.maxLevel), xp: wholeNumber(prog.xp, 0, 1e6) };
      const ranks = part("heroSkills", hid) || {};
      cfg.skills.forEach(function (sk) {
        const rank = wholeNumber(ranks[sk.id], 0, sk.maxRank);
        if (rank > 0) s.heroSkills[hid][sk.id] = rank;
      });
    });
    DH.DATA.UPGRADE_PILLARS.forEach(function (p) {
      const rank = wholeNumber(part("boughtUpgrades", p.id), 0, p.maxRank);
      if (rank > 0) s.boughtUpgrades[p.id] = rank;
    });
    if (DH.DATA.HEROES[src.selectedHero] && isHeroUnlocked(s, src.selectedHero)) s.selectedHero = src.selectedHero;
    if (DH.DATA.LEVELS[src.selectedLevel]) s.selectedLevel = src.selectedLevel;
    if (DH.DATA.DIFFICULTIES[src.selectedDifficulty]) s.selectedDifficulty = src.selectedDifficulty;
    s.muted = src.muted === true;
    Object.keys(s.volume).forEach(function (id) {
      if (part("volume", id) !== undefined) s.volume[id] = wholeNumber(part("volume", id), 0, 10);
    });
    if (src.musicMuted === true && !src.volume) s.volume.music = 0; // older saves only knew music on or off
    // Older saves also hold bonus stars for the hard modes; they keep them
    s.starsEarned = Math.max(wholeNumber(src.starsEarned, 0, maxStars()), starsFromProgress(s));
    if (getSpentStars(s) > s.starsEarned) s.boughtUpgrades = {}; // bought at older, lower prices: hand the stars back
    return s;
  }

  function writeSave(save) {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
        return true;
      }
    } catch (e) {
      // Storage blocked or full: the caller can tell the player
    }
    return false;
  }

  function getSpentStars(save) {
    let spent = 0;
    const b = (save && save.boughtUpgrades) || {};
    (DH.DATA.UPGRADE_PILLARS || []).forEach(function (pillar) {
      const rank = Math.min(pillar.maxRank, Number(b[pillar.id]) || 0);
      for (let i = 0; i < rank; i++) {
        spent += pillar.costs[i] || 1;
      }
    });
    return spent;
  }

  function getAvailableStars(save) {
    return Math.max(0, save.starsEarned - getSpentStars(save));
  }

  function computeModifiers(save) {
    const b = (save && save.boughtUpgrades) || {};
    const rWt = Number(b.up_wt) || 0;
    const rBar = Number(b.up_bar) || 0;
    const rChem = Number(b.up_chem) || 0;
    const rArt = Number(b.up_art) || 0;
    const rScouts = Number(b.up_scouts) || 0;
    const rNapalm = Number(b.up_napalm) || 0;

    return {
      watchtowerNoiseMult: 1.0,
      watchtowerRangeMult: 1.0,
      watchtowerDamageMult: 1 + rWt * 0.10,

      preventBarricadeInfection: rBar >= 2,
      barricadeHpMult: 1 + rBar * 0.10,
      barricadeRespawnMult: 1.0,

      chemDotMult: 1 + rChem * 0.10,
      chemRadiusMult: 1.0,
      decoyAbsorptionBonus: 0.0,

      artilleryNoiseMult: 1.0,
      artilleryDamageMult: 1 + rArt * 0.10,
      artilleryRadiusMult: 1.0,

      scoutHpMult: 1 + rScouts * 0.10,
      napalmCooldownReduction: rNapalm * 5,
      napalmCooldownMult: 1.0,
      napalmDamageMult: 1.0,

      bonusStartScrap: 0,
      scavengeRewardMult: 1.0,
      heroHpMult: 1.0,
      heroXpMult: 1.0,
      heroUltCdMult: 1.0,
    };
  }

  function isLevelUnlocked(save, levelId) {
    const idx = DH.DATA.LEVEL_ORDER.indexOf(levelId);
    if (idx <= 0) return true;
    const stars = (save && save.levelStars) || {};
    // A map that was already beaten stays open, even if new maps were added before it
    return (stars[levelId] || 0) >= 1 || (stars[DH.DATA.LEVEL_ORDER[idx - 1]] || 0) >= 1;
  }

  /** Heroes join during the campaign. Whoever was already levelled up in an older save stays, except the final reward. */
  function isHeroUnlocked(save, heroId) {
    const place = DH.DATA.UNLOCKS.heroes[heroId];
    const order = DH.DATA.LEVEL_ORDER;
    if (place > order.length) return ((save.levelStars || {})[order[order.length - 1]] || 0) >= 1;
    const prog = save.heroProgress && save.heroProgress[heroId];
    return isLevelUnlocked(save, order[place - 1]) || !!(prog && prog.level > 1);
  }

  function getHeroSpentSkillPoints(save, heroId) {
    const map = (save && save.heroSkills && save.heroSkills[heroId]) || {};
    const cfg = DH.DATA.HEROES[heroId];
    const validIds = {};
    if (cfg && cfg.skills) cfg.skills.forEach(function (sk) { validIds[sk.id] = sk.maxRank; });
    let spent = 0;
    Object.keys(map).forEach(function (k) {
      if (validIds[k]) spent += Math.min(validIds[k], map[k] || 0);
    });
    return spent;
  }

  function getHeroAvailableSkillPoints(save, heroId) {
    const prog = (save && save.heroProgress && save.heroProgress[heroId]) || { level: 1 };
    const total = Math.max(0, (prog.level || 1) - 1); // 0 at Lv 1 -> earned +1 on every Level Up (up to 9 pts at Lv 10)!
    return Math.max(0, total - getHeroSpentSkillPoints(save, heroId));
  }

  function computeHeroDerivedStats(cfg, lvl, skills, mods) {
    const bonusHp = DH.DATA.heroSkillBonus(cfg, skills, "maxHp");
    const bonusArmor = DH.DATA.heroSkillBonus(cfg, skills, "armor");
    const bonusDodge = DH.DATA.heroSkillBonus(cfg, skills, "dodge");
    return {
      maxHp: Math.round((cfg.baseHp + (lvl - 1) * cfg.hpPerLevel + bonusHp) * ((mods && mods.heroHpMult) || 1)),
      armor: Math.min(0.75, cfg.baseArmor + (lvl - 1) * cfg.armorPerLevel + bonusArmor),
      dodge: Math.min(0.70, (cfg.dodge || 0) + bonusDodge),
    };
  }

  function computeDogDamage(hero) {
    const bonus = DH.DATA.heroSkillBonus(hero.cfg, hero.skills, "dogDamage");
    return Math.round((hero.cfg.dogDamage + (hero.level - 1) * 2.5) * (1 + bonus));
  }

  function syncHeroLiveStats(state, save) {
    if (!state || !state.hero) return;
    const h = state.hero;
    h.skills = Object.assign({}, (save && save.heroSkills && save.heroSkills[h.heroId]) || {});
    const derived = computeHeroDerivedStats(h.cfg, h.level, h.skills, state.mods);
    const hpGain = Math.max(0, derived.maxHp - h.maxHp);
    h.maxHp = derived.maxHp;
    if (h.alive && hpGain > 0) h.hp = Math.min(h.maxHp, h.hp + hpGain);
    h.armor = derived.armor;
    h.dodge = derived.dodge;
    // Sync Daryl's companion Dog damage live!
    if (h.cfg.hasCompanionDog) {
      const dogDmg = computeDogDamage(h);
      state.soldiers.forEach(function (s) {
        if (s.isCompanionDog) s.damage = dogDmg;
      });
    }
  }

  function createHeroState(heroId, save, mods, spawn) {
    const cfg = DH.DATA.HEROES[heroId] || DH.DATA.HEROES.rick;
    const prog = (save && save.heroProgress && save.heroProgress[cfg.id]) || { level: 1, xp: 0 };
    const skills = Object.assign({}, (save && save.heroSkills && save.heroSkills[cfg.id]) || {});
    const lvl = DH.UTIL.clamp(prog.level || 1, 1, cfg.maxLevel);
    const derived = computeHeroDerivedStats(cfg, lvl, skills, mods);
    return {
      id: "hero_" + cfg.id,
      heroId: cfg.id,
      cfg: cfg,
      skills: skills,
      name: cfg.name,
      level: lvl,
      xp: prog.xp || 0,
      xpNext: DH.DATA.heroXpForLevel(lvl),
      x: spawn.x,
      y: spawn.y,
      homeX: spawn.x,
      homeY: spawn.y,
      targetX: spawn.x,
      targetY: spawn.y,
      hasMoveOrder: false,
      facing: 1,
      facingLockTimer: 0,
      engageSide: 1,
      hp: derived.maxHp,
      maxHp: derived.maxHp,
      armor: derived.armor,
      dodge: derived.dodge,
      alive: true,
      respawnTimer: 0,
      attackCooldown: 0,
      autoSkillCooldown: 2.2,
      ultimateCooldown: 0,
      ultimateBuffTimer: 0,
      rapidShotsLeft: 0,
      rapidShotTimer: 0,
      rapidShotMode: null,
      meleeSwingCount: 0,
      engagedEnemyId: null,
      scavengeTargetId: null,
      scavengeProgress: 0,
      scavengeDuration: 0,
      scavengeFxTimer: 0,
      outOfCombatTimer: 0,
      animPhase: 0,
      speechText: "",
      speechTimer: 0,
      kills: 0,
      lastShotAngle: 0,
      muzzleTimer: 0,
      slashTimer: 0,
      attackAnimTimer: 0,
      hitAnimTimer: 0,
      hitDir: 1,
      isMoving: false,
      combatStance: cfg.hasRanged && cfg.id !== "negan" ? "ranged" : "melee",
      stanceSwapTimer: 0,
      meleeStanceHold: 0,
      stanceLabelCd: 0,
    };
  }

  function createDogSoldier(hero) {
    const cfg = hero.cfg;
    const maxHp = Math.round(cfg.dogHp + (hero.level - 1) * 16);
    const dmg = computeDogDamage(hero);
    return {
      id: "dog_" + DH.UTIL.nextId(),
      towerId: null,
      isScout: false,
      isCompanionDog: true,
      x: hero.x + 24,
      y: hero.y + 10,
      homeX: hero.x + 24,
      homeY: hero.y + 10,
      hp: maxHp,
      maxHp: maxHp,
      damage: dmg,
      attackRate: 0.72,
      armor: 0.14,
      dodge: 0.25,
      immuneInfection: true,
      bonusScrapOnKill: 0,
      style: "dog",
      alive: true,
      respawnTimer: 0,
      respawnTime: cfg.dogRespawn || 11,
      lifeTimer: null,
      attackCooldown: 0.2,
      engagedEnemyId: null,
      engageSide: 1,
      facingLockTimer: 0,
      outOfCombatTimer: 0,
      facing: 1,
      animPhase: 0,
      slashTimer: 0,
      attackAnimTimer: 0,
      hitAnimTimer: 0,
      hitDir: 1,
      isMoving: false,
      jumpTimer: 0,
    };
  }

  /** Where along the hidden path its things stand and where it joins the open road. */
  function coverState(barrier, paths) {
    const U = DH.UTIL;
    const path = paths[barrier.pathIndex];
    const cover = DH.DATA.COVERS[barrier.id];
    let end = path.totalLength;
    for (let d = 0; d < path.totalLength; d += 6) {
      const pt = U.samplePath(path, d, 0);
      if (U.nearestPointOnPaths([paths[0]], pt.x, pt.y).dist < 24) { end = d; break; }
    }
    return {
      end: end,
      front: 0, // so far the attackers have cleared the path
      props: cover.props.map(function (p) { return { def: p, dist: U.nearestPathDist(path, p.x, p.y), fall: 0 }; }),
    };
  }

  function createGameState(levelId, heroId, difficulty, save) {
    const lvl = DH.DATA.LEVELS[levelId] || DH.DATA.LEVELS[DH.DATA.LEVEL_ORDER[0]];
    const mods = computeModifiers(save);
    const paths = lvl.rawPaths.map(function (pts) {
      return DH.UTIL.buildPathData(pts);
    });
    // Support legacy "hard" alias cleanly -> "veteran"
    const diffKey = difficulty === "hard" ? "veteran" : (difficulty || "normal");
    const diffCfg = DH.DATA.DIFFICULTIES[diffKey] || DH.DATA.DIFFICULTIES.normal;
    const isHard = diffCfg.id === "veteran" || diffCfg.id === "apocalypse";
    const startLives = diffCfg.lives;

    const pads = lvl.buildPads.map(function (p) {
      return { id: p.id, x: p.x, y: p.y, towerId: null };
    });

    const scavengeSpots = lvl.scavengeSpots.map(function (s) {
      return Object.assign({}, s, { looted: false, alarm: 0 });
    });

    const laneBarriers = (lvl.laneBarriers || []).map(function (b) {
      return Object.assign({}, b, {
        status: "sealed", // "sealed" -> "breaching" -> "breached"
        breachTimer: 0,
        hpPct: 1,
        shakeTimer: 0,
        slamTimer: 0,
        revealTimer: 0,
        breachers: [],
        cover: coverState(b, paths),
      });
    });

    const hero = createHeroState(heroId || (save && save.selectedHero) || "rick", save, mods, lvl.heroSpawn);
    const soldiers = [];
    if (hero.cfg.hasCompanionDog) {
      soldiers.push(createDogSoldier(hero));
    }

    return {
      screen: "playing",
      levelId: lvl.id,
      heroId: hero.heroId,
      difficulty: diffCfg.id,
      diffCfg: diffCfg,
      isHard: isHard,
      paused: false,
      speed: 1,
      time: 0,
      mods: mods,
      level: lvl,
      paths: paths,

      lives: startLives,
      maxLives: startLives,
      scrap: Math.max(120, lvl.startingScrap + mods.bonusStartScrap + (diffCfg.startScrapBonus || 0)),

      noise: 0,
      noiseGraceTimer: 0,
      noiseWarned: 0, // loudest stage that was already explained in this battle
      lootStreak: 0, // searches in quick succession, each one louder
      lootTimer: 0, // seconds until the streak is forgotten
      noiseLinger: 0, // seconds until the noise fades again
      hordesTriggered: 0,
      frenzyTimer: 0,
      ammoBuffTimer: 0,
      neganTributeTimer: 0,

      waveIndex: 0,
      totalWaves: lvl.waves.length,
      waveActive: false,
      waveIntermissionTimer: 0,
      waveIntermissionMax: 18,
      waveTotalEnemies: 0,
      waveSpawnedEnemies: 0,
      waveKilledEnemies: 0,
      waveLeaks: 0,
      perfectWaveAwarded: false,
      waveTrackers: {},
      spawnQueue: [],

      pads: pads,
      towers: [],
      soldiers: soldiers,
      enemies: [],
      dyingEnemies: [],
      gibs: [],
      shockwaves: [],
      reinforceDrops: [],
      airstrikes: [],
      fireballs: [],
      laneBarriers: laneBarriers,
      events: DH.ENGINE.SimParts.createEventState(lvl),
      projectiles: [],
      enemyShots: [],
      lightningArcs: [],
      zones: [],
      corpses: [],
      decals: [],
      particles: [],
      floatingTexts: [],
      noiseRipples: [],
      hero: hero,
      scavengeSpots: scavengeSpots,

      skillCooldowns: { scouts: 0, napalm: 0 },

      selection: null,
      mode: null,
      modeTowerId: null,
      hoverPadId: null,
      hoverTowerId: null,
      previewRange: null,
      mouseX: 640,
      mouseY: 360,

      screenShake: 0,
      hordeFlash: 0,
      showHitboxes: false,
      stats: {
        kills: 0,
        headshots: 0,
        scrapEarned: 0,
        scavenged: 0,
        hordesSurvived: 0,
      },
      outcome: null,
    };
  }

  DH.ENGINE.State = {
    defaultSave: defaultSave,
    loadSave: loadSave,
    writeSave: writeSave,
    normalizeSave: normalizeSave,
    maxStars: maxStars,
    resetSave: function () {
      const s = defaultSave();
      writeSave(s);
      return s;
    },
    getSpentStars: getSpentStars,
    getAvailableStars: getAvailableStars,
    getHeroSpentSkillPoints: getHeroSpentSkillPoints,
    getHeroAvailableSkillPoints: getHeroAvailableSkillPoints,
    syncHeroLiveStats: syncHeroLiveStats,
    computeHeroDerivedStats: computeHeroDerivedStats,
    isLevelUnlocked: isLevelUnlocked,
    isHeroUnlocked: isHeroUnlocked,
    computeModifiers: computeModifiers,
    createGameState: createGameState,
  };
})(window.Deadhold);
