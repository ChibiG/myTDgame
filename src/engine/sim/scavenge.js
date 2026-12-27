// Looting wrecks
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.SimParts = DH.ENGINE.SimParts || {}; // functions shared between the files in this folder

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
      P.heroSay(state, "Durchsuche das Wrack!");
      return;
    }
    P.startNextWave(state, false);
    P.heroSay(state, "Mist – das weckt die Beißer!");
    if (DH.UI.showAlert) {
      DH.UI.showAlert("🚗 Plünder-Alarm! Der Lärm am Wrack hat WELLE 1 ausgelöst!", "horde", 3.6);
    }
  }

  function completeScavenge(state, spot) {
    spot.looted = true;
    state.stats.scavenged += 1;
    const h = state.hero;
    const scrapReward = Math.round(spot.scrapReward * state.mods.scavengeRewardMult * (h.cfg.scavengeScrapMult || 1) * (1 + P.heroBonus(h, "loot")));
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
      DH.UI.showAlert("🚗 " + spot.name + " geplündert: +" + scrapReward + " Schrott & " + spot.bonusText, "info", 3.5);
    }
  }

  Object.assign(P, {
    commandHeroScavenge: commandHeroScavenge,
    beginScavenge: beginScavenge,
    completeScavenge: completeScavenge,
  });
})(window.Deadhold);
