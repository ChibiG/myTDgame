// Searching wrecks and hideouts
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.SimParts = DH.ENGINE.SimParts || {}; // functions shared between the files in this folder

  const ALARM_SECONDS = 4;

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

  /** Nobody knows beforehand what a spot holds, not even the game. */
  function rollFind() {
    let roll = Math.random();
    return DH.DATA.LOOT_FINDS.find(function (f) { roll -= f.chance; return roll < 0; }) || DH.DATA.LOOT_FINDS[0];
  }

  function completeScavenge(state, spot) {
    const find = rollFind();
    spot.looted = true;
    state.stats.scavenged += 1;
    if (find.id === "trap") springTrap(state, spot);
    else if (!find.scrap) {
      P.addFloatingText(state, spot.x, spot.y - 26, "NICHTS GEFUNDEN", "#cfc5b2", 13);
      P.heroSay(state, "Nichts. Zeit verschwendet.");
    } else takeLoot(state, spot, find);
    if (P.addLootNoise(state, spot, find.noise) && !state.lootWarned) {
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

  function giveBonus(state, id) {
    const h = state.hero;
    if (id === "cooldown") {
      h.ultimateCooldown = Math.max(0, h.ultimateCooldown - 12);
      state.skillCooldowns.scouts = Math.max(0, state.skillCooldowns.scouts - 12);
      state.skillCooldowns.napalm = Math.max(0, state.skillCooldowns.napalm - 12);
    } else if (id === "heal") {
      h.hp = h.maxHp;
      state.soldiers.forEach(function (s) { if (s.alive) s.hp = s.maxHp; });
    } else if (id === "ammo") {
      state.ammoBuffTimer = 15.0;
    }
  }

  function takeLoot(state, spot, find) {
    const h = state.hero;
    const big = !!find.text; // with a bonus on top
    const scrap = Math.round(state.level.lootScrap * find.scrap * state.mods.scavengeRewardMult * (h.cfg.scavengeScrapMult || 1) * (1 + P.heroBonus(h, "loot")));
    state.scrap += scrap;
    state.stats.scrapEarned += scrap;
    P.grantHeroXp(state, big ? 25 : 10, state._saveRef);
    giveBonus(state, find.id);
    P.addParticles(state, spot.x, spot.y - 8, big ? 28 : 12, "#ffd447", 45, big ? 165 : 120, 2.5, big ? 6.5 : 5, big ? 0.9 : 0.7);
    if (big) {
      state.noiseRipples.push({
        x: spot.x, y: spot.y, radius: 12, maxRadius: 72,
        life: 0.48, maxLife: 0.48, color: "rgba(255, 214, 72, 0.85)",
      });
    }
    P.addFloatingText(state, spot.x, spot.y - 26, "+" + scrap + "⚙️" + (big ? " GEPLÜNDERT!" : ""), "#ffe066", big ? 15 : 14);
    P.heroSay(state, big ? U.pick(h.cfg.quotes.scavenge) : "Sieh an.");
    DH.ENGINE.Audio.play("scavenge");
    if (DH.UI.showAlert) {
      DH.UI.showAlert("🎒 " + spot.name + ": +" + scrap + " Schrott" + (big ? " & " + find.text : ", ein paar brauchbare Teile"), "info", 3.5);
    }
  }

  function updateScavengeSpots(state, step) {
    state.scavengeSpots.forEach(function (s) {
      if (!(s.alarm > 0)) return;
      const before = Math.ceil(s.alarm * 2);
      s.alarm = Math.max(0, s.alarm - step);
      if (Math.ceil(s.alarm * 2) === before) return;
      state.noiseRipples.push({ x: s.x, y: s.y, radius: 14, maxRadius: 120, life: 0.7, maxLife: 0.7, color: "rgba(255, 92, 62, 0.62)" });
      DH.ENGINE.Audio.play(s.car ? "car_alarm" : "clatter");
    });
  }

  Object.assign(P, {
    commandHeroScavenge: commandHeroScavenge,
    beginScavenge: beginScavenge,
    completeScavenge: completeScavenge,
    updateScavengeSpots: updateScavengeSpots,
  });
})(window.Deadhold);
