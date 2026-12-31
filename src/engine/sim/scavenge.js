// Searching wrecks and hideouts
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.SimParts = DH.ENGINE.SimParts || {}; // functions shared between the files in this folder

  const ALARM_SECONDS = 4;

  /** What the tooltip may tell about a spot. Nobody knows what is in a hideout, and a trap must not give itself away. */
  function lootPreview(state, spot) {
    const known = spot.type !== "hideout" && spot.type !== "trap";
    return {
      known: known,
      scrap: known ? scrapFor(state, spot.scrapReward) : null,
      noise: known ? P.lootNoise(state, spot) : null,
      left: state.scavengeSpots.filter(function (s) { return !s.looted; }).length,
      total: state.scavengeSpots.length,
    };
  }

  function commandHeroScavenge(state, spotId) {
    const h = state.hero;
    if (!h.alive) return false;
    const spot = state.scavengeSpots.find(function (s) { return s.id === spotId && !s.looted; });
    if (!spot) return false;
    h.targetX = spot.x; h.targetY = spot.y + 18;
    h.hasMoveOrder = true;
    h.homeX = spot.x; h.homeY = spot.y + 18;
    h.scavengeTargetId = spot.id;
    h.scavengeProgress = 0;
    h.scavengeDuration = h.cfg.scavengeTimeBase / h.cfg.scavengeSpeedMult;
    P.releaseEngagement(state, h);
    DH.ENGINE.Audio.play("click");
    P.heroSay(state, U.pick(h.cfg.quotes.move));
    return true;
  }

  // The hero has reached the wreck. Only now the noise can wake the first wave, not on the click.
  function beginScavenge(state) {
    if (state.waveIndex > 0) {
      P.heroSay(state, "Mal sehen, was hier drin ist.");
      return;
    }
    P.startNextWave(state, false);
    P.heroSay(state, "Mist – das weckt die Beißer!");
    if (DH.UI.showAlert) {
      DH.UI.showAlert("🔊 Plünder-Alarm! Der Lärm hat WELLE 1 ausgelöst!", "horde", 3.6);
    }
  }

  function completeScavenge(state, spot) {
    spot.looted = true;
    state.stats.scavenged += 1;
    if (spot.type === "trap") springTrap(state, spot);
    else if (spot.type === "hideout") searchHideout(state, spot);
    else lootSupplies(state, spot);
    if (P.addLootNoise(state, spot) && !state.lootWarned) {
      state.lootWarned = true; // explained once per battle
      if (DH.UI.showAlert) DH.UI.showAlert("🔊 Zu schnell geplündert! Jeder weitere Fund kurz danach ist noch lauter. Warte etwa 40 Sekunden.", "horde", 5);
    }
  }

  /** Nothing inside, but everybody has heard it. */
  function springTrap(state, spot) {
    spot.alarm = ALARM_SECONDS;
    state.screenShake = Math.max(state.screenShake, 3);
    P.addFloatingText(state, spot.x, spot.y - 30, "NICHTS ALS LÄRM!", "#ff8a66", 14);
    P.heroSay(state, "Leer – und jetzt weiß jeder, dass ich hier bin!");
    if (DH.UI.showAlert) DH.UI.showAlert("🔊 " + spot.name + ": keine Beute, nur Lärm!", "horde", 3.5);
  }

  function pickFind() {
    let roll = Math.random();
    return DH.DATA.HIDEOUT_FINDS.find(function (f) { roll -= f.chance; return roll < 0; }) || DH.DATA.HIDEOUT_FINDS[0];
  }

  function scrapFor(state, amount) {
    const h = state.hero;
    return Math.round(amount * state.mods.scavengeRewardMult * (h.cfg.scavengeScrapMult || 1) * (1 + P.heroBonus(h, "loot")));
  }

  function searchHideout(state, spot) {
    const find = pickFind();
    if (!find.scrap) {
      P.addFloatingText(state, spot.x, spot.y - 26, "NICHTS GEFUNDEN", "#cfc5b2", 13);
      P.heroSay(state, "Nichts. Zeit verschwendet.");
      return;
    }
    const scrap = scrapFor(state, find.scrap);
    state.scrap += scrap;
    state.stats.scrapEarned += scrap;
    P.grantHeroXp(state, 10, state._saveRef);
    P.addParticles(state, spot.x, spot.y - 8, 12, "#ffd447", 45, 120, 2.5, 5, 0.7);
    P.addFloatingText(state, spot.x, spot.y - 26, "+" + scrap + "⚙️", "#ffe066", 14);
    P.heroSay(state, "Sieh an.");
    DH.ENGINE.Audio.play("scavenge");
    if (DH.UI.showAlert) DH.UI.showAlert("🎒 " + spot.name + ": " + find.text + ", +" + scrap + " Schrott", "info", 3);
  }

  function updateScavengeSpots(state, step) {
    state.scavengeSpots.forEach(function (s) {
      if (!(s.alarm > 0)) return;
      const before = Math.ceil(s.alarm * 2);
      s.alarm = Math.max(0, s.alarm - step);
      if (Math.ceil(s.alarm * 2) === before) return;
      state.noiseRipples.push({ x: s.x, y: s.y, radius: 14, maxRadius: 120, life: 0.7, maxLife: 0.7, color: "rgba(255, 92, 62, 0.62)" });
      DH.ENGINE.Audio.play(s.clatters ? "clatter" : "car_alarm");
    });
  }

  function lootSupplies(state, spot) {
    const h = state.hero;
    const scrapReward = scrapFor(state, spot.scrapReward);
    state.scrap += scrapReward;
    state.stats.scrapEarned += scrapReward;
    P.grantHeroXp(state, 25, state._saveRef);

    if (spot.bonusType === "cooldown") {
      h.ultimateCooldown = Math.max(0, h.ultimateCooldown - 12);
      state.skillCooldowns.scouts = Math.max(0, state.skillCooldowns.scouts - 12);
      state.skillCooldowns.napalm = Math.max(0, state.skillCooldowns.napalm - 12);
    } else if (spot.bonusType === "heal") {
      h.hp = h.maxHp;
      state.soldiers.forEach(function (s) { if (s.alive) s.hp = s.maxHp; });
    } else if (spot.bonusType === "ammo") {
      state.ammoBuffTimer = 15.0;
    }

    // Juicy Loot Fountain burst!
    P.addParticles(state, spot.x, spot.y - 8, 28, "#ffd447", 55, 165, 3, 6.5, 0.9);
    P.addParticles(state, spot.x, spot.y - 10, 12, "#fff3a6", 35, 120, 2.5, 5, 0.65);
    state.noiseRipples.push({
      x: spot.x, y: spot.y, radius: 12, maxRadius: 72,
      life: 0.48, maxLife: 0.48, color: "rgba(255, 214, 72, 0.85)",
    });
    P.addFloatingText(state, spot.x, spot.y - 26, "+" + scrapReward + "⚙️ GEPLÜNDERT!", "#ffe066", 15);
    P.heroSay(state, U.pick(h.cfg.quotes.scavenge));
    DH.ENGINE.Audio.play("scavenge");
    if (DH.UI.showAlert) {
      DH.UI.showAlert("📦 " + spot.name + " geplündert: +" + scrapReward + " Schrott & " + spot.bonusText, "info", 3.5);
    }
  }

  Object.assign(P, {
    commandHeroScavenge: commandHeroScavenge,
    beginScavenge: beginScavenge,
    completeScavenge: completeScavenge,
    lootPreview: lootPreview,
    updateScavengeSpots: updateScavengeSpots,
  });
})(window.Deadhold);
