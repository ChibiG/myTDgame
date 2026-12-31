// Game loop and public interface of the simulation. The rules live in src/engine/sim/
(function (DH) {
  const P = DH.ENGINE.SimParts = DH.ENGINE.SimParts || {}; // functions shared between the files in this folder

  // Large steps (2x speed, slow computers) are split up, so the rules behave the same at every speed.
  const MAX_STEP = 0.02;

  function update(state, dt) {
    if (state.screen !== "playing" || state.paused) return;
    const total = dt * state.speed;
    const ticks = Math.max(1, Math.ceil(total / MAX_STEP - 1e-6));
    for (let i = 0; i < ticks && state.screen === "playing"; i++) tick(state, total / ticks, dt / ticks);
  }

  function tick(state, step, dt) {
    state.time += step;

    if (state.screenShake > 0) state.screenShake = Math.max(0, state.screenShake - dt * 28);
    if (state.hordeFlash > 0) state.hordeFlash = Math.max(0, state.hordeFlash - dt * 1.4);
    if (state.frenzyTimer > 0) state.frenzyTimer = Math.max(0, state.frenzyTimer - step);
    if (state.ammoBuffTimer > 0) state.ammoBuffTimer = Math.max(0, state.ammoBuffTimer - step);
    if (state.neganTributeTimer > 0) state.neganTributeTimer = Math.max(0, state.neganTributeTimer - step);
    if (state.skillCooldowns.scouts > 0) state.skillCooldowns.scouts = Math.max(0, state.skillCooldowns.scouts - step);
    if (state.skillCooldowns.napalm > 0) state.skillCooldowns.napalm = Math.max(0, state.skillCooldowns.napalm - step);

    P.updateNoise(state, step);

    P.updateScavengeSpots(state, step);

    P.updateWaves(state, step);
    P.updateLaneBarriers(state, step);
    P.updateReinforceDrops(state, step);
    P.updateCorpses(state, step);
    P.updateHero(state, step);
    P.updateSoldiers(state, step);
    P.updateTowers(state, step);
    P.updateProjectiles(state, step);
    P.updateEnemyShots(state, step);
    P.updateZones(state, step);
    P.updateAirstrikes(state, step);
    P.updateEnemies(state, step);
    P.updateEvents(state, step);
    P.updateEffects(state, step);
    P.checkOutcome(state);
  }

  DH.ENGINE.Sim = {
    update: update,
    startNextWave: P.startNextWave,
    earlyWaveBonus: P.earlyWaveBonus,
    canCallWave: P.canCallWave,
    killScrap: P.killScrap,
    buildTower: P.buildTower,
    upgradeTower: P.upgradeTower,
    isTierAllowed: P.isTierAllowed,
    isTowerUnlocked: P.isTowerUnlocked,
    isSkillUnlocked: P.isSkillUnlocked,
    isInDark: P.isInDark,
    usableAt: P.usableAt,
    heroInTank: P.heroInTank,
    commandHeroUse: P.commandHeroUse,
    sellTower: P.sellTower,
    setBarricadeRally: P.setBarricadeRally,
    commandHeroMove: P.commandHeroMove,
    commandHeroScavenge: P.commandHeroScavenge,
    lootPreview: P.lootPreview,
    castHeroUltimate: P.castHeroUltimate,
    castGlobalScouts: P.castGlobalScouts,
    castGlobalNapalm: P.castGlobalNapalm,
    getEffectiveTowerStats: P.getEffectiveTowerStats,
    isInRickAura: P.isInHeroLeaderAura,
    isInHeroLeaderAura: P.isInHeroLeaderAura,
    addNoise: P.addNoise,
    noiseSpeedMult: P.noiseSpeedMult,
    grantHeroXp: P.grantHeroXp,
  };
})(window.Deadhold);
