// Main menu with hero selection, HUD, workshop, Inspector & End Screen
(function (DH) {
  let alertTimeout = null;
  let els = {};
  let callbacks = {};
  let heroSkillsOpenedFromBattle = false;
  let activeHeroSkillsId = null;

  function cacheElements() {
    const ids = [
      "top-hud", "bottom-hud", "hud-lives", "hud-scrap", "hud-wave", "hud-wave-prog", "hud-diff-badge",
      "btn-start-wave", "start-wave-title", "start-wave-sub",
      "noise-panel", "noise-status", "noise-value", "noise-bar-fill",
      "ammo-buff-pill", "ammo-buff-timer", "countdown-pill", "countdown-time",
      "boss-bar-panel", "boss-name", "boss-hp-text", "boss-fill",
      "btn-speed", "btn-pause", "btn-help", "btn-menu",
      "hero-card", "btn-hud-hero-up", "hero-portrait-img", "hero-name", "hero-lvl-badge", "hero-state-tag",
      "hero-hp-fill", "hero-hp-text", "hero-xp-fill", "hero-xp-text",
      "btn-skill-ultimate", "ult-icon", "ult-name", "btn-skill-scouts", "btn-skill-napalm",
      "inspector-panel", "insp-title", "insp-badge", "insp-stats", "insp-desc",
      "debug-bar", "mode-indicator", "mode-indicator-text", "alert-banner",
      "title-overlay", "title-stars", "hero-overlay", "btn-open-heroes", "btn-heroes-close", "camp-hero-img", "camp-hero-name", "camp-hero-level",
      "camp-hero-points", "hero-select-grid", "hero-select-summary",
      "btn-resume-mission", "btn-open-saves", "saves-overlay", "saves-status",
      "btn-save-export", "btn-save-import", "save-import-file", "btn-saves-close", "btn-open-workshop", "btn-open-hero-skills",
      "workshop-overlay", "ws-stars-avail", "workshop-grid",
      "btn-ws-reset", "btn-ws-reset-save", "btn-ws-close", "btn-ws-resume",
      "hero-skills-overlay", "hs-portrait", "hs-name", "hs-sub", "hs-pts-avail", "hero-skills-grid",
      "btn-hs-reset", "btn-hs-close",
      "help-overlay", "btn-help-close",
      "end-overlay", "end-stars", "end-title", "end-subtitle", "end-stats",
      "btn-end-next", "btn-end-retry", "btn-end-workshop", "btn-end-title",
      "dbg-scrap", "dbg-xp", "dbg-noise", "dbg-heal", "dbg-cd", "dbg-hitboxes",
    ];
    ids.forEach(function (id) { els[id] = document.getElementById(id); });
  }

  function showAlert(text, variant, seconds) {
    if (!els["alert-banner"]) return;
    els["alert-banner"].textContent = text;
    els["alert-banner"].className = variant || "info";
    if (alertTimeout) clearTimeout(alertTimeout);
    alertTimeout = setTimeout(function () {
      els["alert-banner"].classList.add("hidden");
    }, (seconds || 3) * 1000);
  }

  function init(cbs, save) {
    callbacks = cbs;
    cacheElements();

    DH.UI.WorldMap.init({
      save: callbacks.getSave,
      start: function (levelId) {
        DH.ENGINE.Audio.unlock();
        DH.ENGINE.Audio.play("click");
        const s = callbacks.getSave();
        const running = DH.ENGINE.Mission.load();
        if (running && DH.ENGINE.Mission.hasProgress(running) &&
          !window.confirm("Es gibt einen angefangenen Kampf. Neu starten und ihn verwerfen?")) return;
        callbacks.startGame(levelId, s.selectedHero, s.selectedDifficulty);
      },
    });
    els["btn-open-heroes"].addEventListener("click", function () {
      DH.ENGINE.Audio.unlock();
      DH.ENGINE.Audio.play("click");
      els["hero-overlay"].classList.remove("hidden");
    });
    els["btn-heroes-close"].addEventListener("click", function () {
      DH.ENGINE.Audio.play("click");
      els["hero-overlay"].classList.add("hidden");
    });
    els["btn-resume-mission"].addEventListener("click", function () {
      DH.ENGINE.Audio.unlock();
      DH.ENGINE.Audio.play("click");
      callbacks.resumeMission();
    });
    els["btn-open-saves"].addEventListener("click", function () {
      els["saves-status"].textContent = "";
      els["saves-overlay"].classList.remove("hidden");
    });
    els["btn-saves-close"].addEventListener("click", function () { els["saves-overlay"].classList.add("hidden"); });
    els["btn-save-export"].addEventListener("click", exportSave);
    els["btn-save-import"].addEventListener("click", function () { els["save-import-file"].click(); });
    els["save-import-file"].addEventListener("change", importSave);
    els["btn-open-workshop"].addEventListener("click", function () {
      DH.ENGINE.Audio.unlock();
      DH.ENGINE.Audio.play("click");
      openWorkshop(callbacks.getSave());
    });
    els["btn-open-hero-skills"].addEventListener("click", function () {
      DH.ENGINE.Audio.unlock();
      DH.ENGINE.Audio.play("click");
      heroSkillsOpenedFromBattle = false;
      activeHeroSkillsId = null;
      openHeroSkills(callbacks.getSave());
    });
    if (els["btn-hud-hero-up"]) {
      els["btn-hud-hero-up"].addEventListener("click", function (ev) {
        ev.stopPropagation();
        DH.ENGINE.Audio.unlock();
        DH.ENGINE.Audio.play("click");
        heroSkillsOpenedFromBattle = true;
        activeHeroSkillsId = callbacks.getActiveHeroId ? callbacks.getActiveHeroId() : null;
        pauseForOverlay();
        openHeroSkills(callbacks.getSave(), activeHeroSkillsId);
      });
    }
    els["btn-hs-close"].addEventListener("click", function () {
      DH.ENGINE.Audio.play("click");
      closeHeroSkills();
    });
    els["btn-hs-reset"].addEventListener("click", function () {
      const s = callbacks.getSave();
      const hid = activeHeroSkillsId || s.selectedHero || "rick";
      if (!s.heroSkills) s.heroSkills = {};
      s.heroSkills[hid] = {};
      DH.ENGINE.State.writeSave(s);
      if (callbacks.onHeroSkillsChanged) callbacks.onHeroSkillsChanged();
      DH.ENGINE.Audio.play("sell");
      renderHeroSkills(s, hid);
      refreshCampScreen(s);
    });

    els["btn-ws-resume"].addEventListener("click", function () {
      DH.ENGINE.Audio.play("click");
      callbacks.resumeMission();
    });
    els["btn-ws-close"].addEventListener("click", function () {
      DH.ENGINE.Audio.play("click");
      els["workshop-overlay"].classList.add("hidden");
      refreshCampScreen(callbacks.getSave());
    });
    els["btn-ws-reset"].addEventListener("click", function () {
      const s = callbacks.getSave();
      s.boughtUpgrades = {};
      DH.ENGINE.State.writeSave(s);
      DH.ENGINE.Audio.play("sell");
      renderWorkshop(s);
    });
    els["btn-ws-reset-save"].addEventListener("click", function () {
      if (window.confirm("Wirklich alle Sterne, Upgrades und Helden-Level zurücksetzen?")) {
        callbacks.resetSave();
        renderWorkshop(callbacks.getSave());
        refreshCampScreen(callbacks.getSave());
      }
    });

    els["btn-speed"].addEventListener("click", function () { callbacks.toggleSpeed(); });
    els["btn-pause"].addEventListener("click", function () { callbacks.togglePause(); });
    els["btn-help"].addEventListener("click", function () {
      toggleHelp();
    });
    els["btn-help-close"].addEventListener("click", function () {
      toggleHelp();
    });
    els["btn-menu"].addEventListener("click", function () { callbacks.returnToTitle(); });

    els["hero-card"].addEventListener("click", function () { callbacks.selectHero(); });
    els["btn-skill-ultimate"].addEventListener("click", function () { callbacks.castUltimate(); });
    els["btn-skill-scouts"].addEventListener("click", function () { callbacks.enterSkillMode("skill_scouts"); });
    els["btn-skill-napalm"].addEventListener("click", function () { callbacks.enterSkillMode("skill_napalm"); });

    els["btn-end-next"].addEventListener("click", function () {
      els["end-overlay"].classList.add("hidden");
      const s = callbacks.getSave();
      const nextLid = els["btn-end-next"].dataset.nextLevel || DH.DATA.LEVEL_ORDER[0];
      s.selectedLevel = nextLid;
      DH.ENGINE.State.writeSave(s);
      callbacks.startGame(nextLid, s.selectedHero || "rick", s.selectedDifficulty || "normal");
    });
    els["btn-end-retry"].addEventListener("click", function () {
      els["end-overlay"].classList.add("hidden");
      callbacks.restartGame();
    });
    els["btn-end-workshop"].addEventListener("click", function () {
      els["end-overlay"].classList.add("hidden");
      els["title-overlay"].classList.remove("hidden");
      refreshCampScreen(callbacks.getSave());
      openWorkshop(callbacks.getSave());
    });
    els["btn-end-title"].addEventListener("click", function () {
      els["end-overlay"].classList.add("hidden");
      callbacks.returnToTitle();
    });

    els["dbg-scrap"].addEventListener("click", function () { callbacks.debugAction("scrap"); });
    els["dbg-xp"].addEventListener("click", function () { callbacks.debugAction("xp"); });
    els["btn-start-wave"].addEventListener("click", function () { callbacks.startWave(); });
    els["dbg-noise"].addEventListener("click", function () { callbacks.debugAction("noise"); });
    els["dbg-heal"].addEventListener("click", function () { callbacks.debugAction("heal"); });
    els["dbg-cd"].addEventListener("click", function () { callbacks.debugAction("cd"); });
    els["dbg-hitboxes"].addEventListener("click", function () { callbacks.debugAction("hitboxes"); });

    refreshCampScreen(save);
  }

  let pausedBeforeOverlay = false;

  function pauseForOverlay() {
    pausedBeforeOverlay = callbacks.isPaused();
    callbacks.setPaused(true);
  }

  // A battle that was already paused stays paused
  function resumeAfterOverlay() { callbacks.setPaused(pausedBeforeOverlay); }

  function isVisible(id) { return !!els[id] && !els[id].classList.contains("hidden"); }

  function toggleHelp() {
    const opening = !isVisible("help-overlay");
    els["help-overlay"].classList.toggle("hidden", !opening);
    if (opening) pauseForOverlay();
    else resumeAfterOverlay();
  }

  function exportSave() {
    const data = { game: "deadhold", save: callbacks.getSave(), mission: DH.ENGINE.Mission.load() };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "deadhold-spielstand-" + new Date().toISOString().slice(0, 10) + ".json";
    link.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    els["saves-status"].textContent = "✓ Sicherung liegt in deinem Download-Ordner.";
  }

  function importSave() {
    const file = els["save-import-file"].files[0];
    els["save-import-file"].value = "";
    if (!file) return;
    file.text().then(function (text) {
      const data = JSON.parse(text);
      if (!data || data.game !== "deadhold") throw new Error("Kein Deadhold-Spielstand");
      const save = DH.ENGINE.State.normalizeSave(data.save);
      if (!window.confirm("Aktuellen Spielstand durch die Sicherung ersetzen?")) return;
      callbacks.importSave(save, data.mission);
      refreshCampScreen(callbacks.getSave());
      els["saves-status"].textContent = "✓ Spielstand geladen.";
    }).catch(function () {
      els["saves-status"].textContent = "✗ Diese Datei ist kein gültiger Deadhold-Spielstand.";
    });
  }

  function refreshCampScreen(save) {
    const mission = DH.ENGINE.Mission.load();
    els["btn-resume-mission"].classList.toggle("hidden", !mission);
    if (mission) {
      els["btn-resume-mission"].innerHTML = "⏵ ZURÜCK IN DEN KAMPF<small>" +
        DH.UI.WorldMap.shortName(DH.DATA.LEVELS[mission.levelId]) + ", Welle " + mission.state.waveIndex + "</small>";
    }
    const availStars = DH.ENGINE.State.getAvailableStars(save);
    els["title-stars"].textContent = save.starsEarned + " Sterne (" + availStars + " frei)";

    if (!DH.ENGINE.State.isHeroUnlocked(save, save.selectedHero)) save.selectedHero = "rick";
    if (!DH.ENGINE.State.isLevelUnlocked(save, save.selectedLevel)) save.selectedLevel = DH.DATA.LEVEL_ORDER[0];
    DH.UI.WorldMap.render(save);

    // Render 4 Playable Hero Cards with custom comic portraits!
    const heroGrid = els["hero-select-grid"];
    heroGrid.innerHTML = "";
    const activeHeroId = save.selectedHero || "rick";
    DH.DATA.HERO_ORDER.forEach(function (hid) {
      const h = DH.DATA.HEROES[hid];
      const prog = (save.heroProgress && save.heroProgress[hid]) || { level: 1, xp: 0 };
      const availPts = DH.ENGINE.State.getHeroAvailableSkillPoints(save, hid);
      const selected = activeHeroId === hid;
      const unlocked = DH.ENGINE.State.isHeroUnlocked(save, hid);
      const joinsAt = DH.DATA.UNLOCKS.heroes[hid];
      const joinText = joinsAt > DH.DATA.LEVEL_ORDER.length ? "Belohnung nach der letzten Karte" : "Ab Karte " + joinsAt;

      const btn = document.createElement("button");
      btn.className = "hero-pick-card" + (selected ? " selected" : "") + (unlocked ? "" : " locked");
      btn.disabled = !unlocked;
      btn.title = unlocked ? h.name : joinText;
      btn.dataset.heroId = hid;
      btn.innerHTML =
        '<div class="hero-pick-portrait"><img src="' + h.portrait + '" alt="' + h.name + '" />' +
        (availPts > 0 ? '<span class="hero-pt-badge">+' + availPts + " ⚡</span>" : "") +
        '<span class="lvl-badge">' + prog.level + "</span></div>" +
        '<div class="hero-pick-name">' + h.name + "</div>" +
        '<div class="hero-pick-role">' + (unlocked ? h.role : "🔒 " + joinText) + "</div>";

      btn.addEventListener("click", function () {
        save.selectedHero = hid;
        DH.ENGINE.State.writeSave(save);
        DH.ENGINE.Audio.unlock();
        DH.ENGINE.Audio.play("click");
        refreshCampScreen(save);
      });
      heroGrid.appendChild(btn);
    });

    const curHero = DH.DATA.HEROES[activeHeroId] || DH.DATA.HEROES.rick;
    const curProg = (save.heroProgress && save.heroProgress[activeHeroId]) || { level: 1, xp: 0 };
    const curSk = (save.heroSkills && save.heroSkills[activeHeroId]) || {};
    const curPts = DH.ENGINE.State.getHeroAvailableSkillPoints(save, activeHeroId);
    const curSpent = DH.ENGINE.State.getHeroSpentSkillPoints(save, activeHeroId);
    const curLvlNum = curProg.level || 1;
    const mods = DH.ENGINE.State.computeModifiers(save);

    const derived = DH.ENGINE.State.computeHeroDerivedStats(curHero, curLvlNum, curSk, mods);
    const statHp = derived.maxHp;
    const meleeMult = 1 + DH.DATA.heroSkillBonus(curHero, curSk, "meleeDamage");
    const rangedMult = 1 + DH.DATA.heroSkillBonus(curHero, curSk, "rangedDamage");
    const statMelee = Math.round((curHero.meleeDamage + (curLvlNum - 1) * curHero.meleeDmgPerLevel) * meleeMult);
    const statRanged = curHero.hasRanged ? Math.round((curHero.rangedDamage + (curLvlNum - 1) * curHero.rangedDmgPerLevel) * rangedMult) : null;
    const statArmor = Math.round(derived.armor * 100);
    const statDodge = Math.round(derived.dodge * 100);
    const meleeLbl = curHero.meleeWeaponName ? curHero.meleeWeaponName.split("-").pop() : "Nahkampf";
    const rangedLbl = curHero.rangedWeaponName ? curHero.rangedWeaponName.split(" ")[0] : "Fernkampf";

    const sumBox = els["hero-select-summary"];
    sumBox.innerHTML =
      '<div class="hd-stats-row">' +
        '<div class="hd-stat-chip"><span class="hd-stat-lbl">❤️ Leben</span><span class="hd-stat-val">' + statHp + "</span></div>" +
        '<div class="hd-stat-chip"><span class="hd-stat-lbl">🔪 ' + meleeLbl + '</span><span class="hd-stat-val">' + statMelee + "</span></div>" +
        '<div class="hd-stat-chip"><span class="hd-stat-lbl">' + (curHero.hasRanged ? "🎯 " + rangedLbl : "💨 Ausweich.") + '</span><span class="hd-stat-val">' + (curHero.hasRanged ? statRanged : statDodge + "%") + "</span></div>" +
        '<div class="hd-stat-chip"><span class="hd-stat-lbl">🛡️ Rüstung</span><span class="hd-stat-val">' + statArmor + "%</span></div>" +
      "</div>" +
      '<div class="hd-bio">' +
        "<div><strong>" + curHero.name + " (Stufe " + curLvlNum + "):</strong> " + curHero.summary + "</div>" +
        "<div><strong>Ultimate (Q) – " + curHero.ultimateName + ":</strong> " + curHero.ultimateDesc + "</div>" +
      "</div>";

    const miniGrid = document.createElement("div");
    miniGrid.className = "hd-skills-mini";
    (curHero.skills || []).forEach(function (sk) {
      const rank = curSk[sk.id] || 0;
      const maxed = rank >= sk.maxRank;
      const canUp = !maxed && curPts > 0;
      let pips = "";
      for (let p = 0; p < sk.maxRank; p++) pips += '<span class="hd-mini-pip' + (p < rank ? " on" : "") + '"></span>';
      const pill = document.createElement("button");
      pill.className = "hd-skill-pill" + (maxed ? " maxed" : canUp ? " can-up" : "");
      pill.disabled = !canUp;
      pill.title = sk.name + " (" + rank + "/" + sk.maxRank + "): " + sk.desc + (canUp ? " — Klick zum Verbessern!" : "");
      pill.innerHTML =
        '<div class="hd-skill-head"><span class="hd-skill-lbl">' + sk.icon + " " + sk.name + '</span>' +
        '<span class="hd-skill-right">' + pips + (canUp ? '<span class="hd-plus">+</span>' : "") + "</span></div>" +
        '<div class="hd-skill-badge">' + (sk.statBadge || sk.desc) + "</div>";
      pill.addEventListener("click", function () {
        if (!canUp) return;
        if (!save.heroSkills) save.heroSkills = {};
        if (!save.heroSkills[activeHeroId]) save.heroSkills[activeHeroId] = {};
        save.heroSkills[activeHeroId][sk.id] = rank + 1;
        DH.ENGINE.State.writeSave(save);
        DH.ENGINE.Audio.unlock();
        DH.ENGINE.Audio.play("upgrade");
        refreshCampScreen(save);
      });
      miniGrid.appendChild(pill);
    });
    sumBox.appendChild(miniGrid);

    els["btn-open-hero-skills"].textContent = curPts > 0
      ? "⚡ UPGRADES (" + curPts + " frei)"
      : "⚡ UPGRADES (" + curSpent + " aktiv)";
    els["btn-open-hero-skills"].classList.toggle("has-pts", curPts > 0);
    els["camp-hero-img"].src = curHero.portrait;
    els["camp-hero-name"].textContent = curHero.name;
    els["camp-hero-level"].textContent = "Stufe " + curLvlNum;
    els["camp-hero-points"].textContent = "+" + curPts + " ⚡";
    els["camp-hero-points"].classList.toggle("hidden", curPts === 0);
  }

  function showTitle(save) {
    els["top-hud"].classList.add("hidden");
    els["bottom-hud"].classList.add("hidden");
    els["end-overlay"].classList.add("hidden");
    els["title-overlay"].classList.remove("hidden");
    DH.UI.WorldMap.close();
    refreshCampScreen(save);
  }

  function showGameplayHUD(state) {
    els["title-overlay"].classList.add("hidden");
    els["workshop-overlay"].classList.add("hidden");
    els["hero-overlay"].classList.add("hidden");
    DH.UI.WorldMap.close();
    if (els["hero-skills-overlay"]) els["hero-skills-overlay"].classList.add("hidden");
    els["end-overlay"].classList.add("hidden");
    els["top-hud"].classList.remove("hidden");
    els["bottom-hud"].classList.remove("hidden");

    // Bind selected Hero Portrait, Ultimate & Difficulty Badge
    const cfg = state.hero.cfg;
    els["hero-portrait-img"].src = cfg.portrait;
    els["hero-name"].textContent = cfg.name.toUpperCase();
    els["ult-icon"].textContent = cfg.ultimateIcon;
    els["ult-name"].textContent = cfg.ultimateName;
    els["btn-skill-ultimate"].title = cfg.ultimateName + " (Taste Q): " + cfg.ultimateDesc;
    if (els["hud-diff-badge"] && state.diffCfg) {
      els["hud-diff-badge"].textContent = state.diffCfg.icon;
      els["hud-diff-badge"].title = "Schwierigkeit: " + state.diffCfg.name + " (" + state.diffCfg.tag + ")";
    }
  }

  function openWorkshop(save) {
    renderWorkshop(save);
    els["btn-ws-resume"].classList.toggle("hidden", !DH.ENGINE.Mission.load());
    els["workshop-overlay"].classList.remove("hidden");
  }

  function openHeroSkills(save, heroIdOverride) {
    renderHeroSkills(save, heroIdOverride);
    els["hero-skills-overlay"].classList.remove("hidden");
  }

  function closeHeroSkills() {
    if (els["hero-skills-overlay"]) els["hero-skills-overlay"].classList.add("hidden");
    const wasBattle = heroSkillsOpenedFromBattle;
    heroSkillsOpenedFromBattle = false;
    activeHeroSkillsId = null;
    if (wasBattle) {
      resumeAfterOverlay();
    } else {
      refreshCampScreen(callbacks.getSave());
    }
  }

  const PERCENT_STATS = ["rangedDamage", "meleeDamage", "auraSpeed", "dogDamage", "loot", "dodge", "armor"];

  function heroBonusText(sk, rank) {
    const sum = sk.perRank * rank;
    if (sk.stat === "ultimateCooldown") return "−" + sum + " s";
    if (sk.stat === "stunTime") return "+" + sum.toFixed(2).replace(".", ",") + " s";
    return "+" + (PERCENT_STATS.indexOf(sk.stat) !== -1 ? Math.round(sum * 100) + " %" : sum);
  }

  /** The real value of the hero where there is one number for it, otherwise the bonus. */
  function heroSkillRow(h, level, ranks, sk) {
    const mods = DH.ENGINE.State.computeModifiers(callbacks.getSave());
    const withRank = function (rank) { return Object.assign({}, ranks, { [sk.id]: rank }); };
    const derived = function (rank) { return DH.ENGINE.State.computeHeroDerivedStats(h, level, withRank(rank), mods); };
    const damage = function (base, perLevel) {
      return function (rank) { return Math.round((base + (level - 1) * perLevel) * (1 + DH.DATA.heroSkillBonus(h, withRank(rank), sk.stat))); };
    };
    switch (sk.stat) {
      case "rangedDamage": return { label: "Schaden pro Schuss", value: damage(h.rangedDamage, h.rangedDmgPerLevel) };
      case "meleeDamage": return { label: "Schaden pro Schlag", value: damage(h.meleeDamage, h.meleeDmgPerLevel) };
      case "maxHp": return { label: "Leben", value: function (rank) { return derived(rank).maxHp; } };
      case "armor": return { label: "Rüstung", value: function (rank) { return Math.round(derived(rank).armor * 100) + " %"; } };
      case "dodge": return { label: "Ausweichen", value: function (rank) { return Math.round(derived(rank).dodge * 100) + " %"; } };
      case "ultimateCooldown": return { label: "Ultimate bereit nach", value: function (rank) { return h.ultimateCooldown - sk.perRank * rank + " s"; } };
      default: return { label: "Bonus", value: function (rank) { return rank ? heroBonusText(sk, rank) : "keiner"; } };
    }
  }

  function renderHeroSkills(save, heroIdOverride) {
    const hid = heroIdOverride || activeHeroSkillsId || save.selectedHero || "rick";
    const h = DH.DATA.HEROES[hid] || DH.DATA.HEROES.rick;
    const prog = (save.heroProgress && save.heroProgress[hid]) || { level: 1, xp: 0 };
    if (!save.heroSkills) save.heroSkills = {};
    if (!save.heroSkills[hid]) save.heroSkills[hid] = {};
    const spentMap = save.heroSkills[hid];
    const avail = DH.ENGINE.State.getHeroAvailableSkillPoints(save, hid);

    els["hs-portrait"].src = h.portrait;
    els["hs-name"].textContent = h.name.toUpperCase() + " – HELDEN-UPGRADES";
    els["hs-sub"].textContent = "Stufe " + prog.level + "/" + h.maxLevel + " • Ab Stufe 2 bringt jedes Level-Up +1 Skill-Punkt für genau EIN klares Attribut!";
    els["hs-pts-avail"].textContent = avail + " ⚡";
    if (els["btn-hs-close"]) {
      els["btn-hs-close"].textContent = heroSkillsOpenedFromBattle ? "▶ Weiterkämpfen" : "✓ Fertig & Zurück";
    }

    const grid = els["hero-skills-grid"];
    grid.innerHTML = "";
    (h.skills || []).forEach(function (sk) {
      const rank = spentMap[sk.id] || 0;
      const maxed = rank >= sk.maxRank;
      const canBuy = !maxed && avail > 0;
      const steps = [];
      for (let i = 1; i <= sk.maxRank; i++) steps.push({ total: heroBonusText(sk, i) });

      const box = document.createElement("div");
      box.className = "hs-skill-box" + (maxed ? " maxed" : canBuy ? " buyable" : "");
      box.innerHTML = '<div class="hs-skill-name">' + sk.icon + " " + sk.name + "</div>" +
        '<div class="hs-skill-desc">' + sk.desc + "</div>" +
        DH.UI.UpgradeCard.body(rank, [heroSkillRow(h, prog.level, spentMap, sk)], steps);

      const btn = document.createElement("button");
      btn.className = "hs-skill-btn";
      btn.dataset.skillId = sk.id;
      btn.disabled = !canBuy;
      btn.textContent = maxed
        ? "★ MAXIMALSTUFE (" + rank + "/" + sk.maxRank + ")"
        : avail > 0
          ? "+1 VERBESSERN (Stufe " + (rank + 1) + "/" + sk.maxRank + ")"
          : "KEINE SKILL-PUNKTE FREI";
      btn.addEventListener("click", function () {
        if (!canBuy) return;
        spentMap[sk.id] = rank + 1;
        DH.ENGINE.State.writeSave(save);
        if (callbacks.onHeroSkillsChanged) callbacks.onHeroSkillsChanged();
        DH.ENGINE.Audio.play("upgrade");
        renderHeroSkills(save, hid);
        if (!heroSkillsOpenedFromBattle) refreshCampScreen(save);
      });
      box.appendChild(btn);
      grid.appendChild(box);
    });
  }

  function renderWorkshop(save) {
    const avail = DH.ENGINE.State.getAvailableStars(save);
    els["ws-stars-avail"].textContent = avail + " ⭐";
    const grid = els["workshop-grid"];
    grid.innerHTML = "";
    if (!save.boughtUpgrades) save.boughtUpgrades = {};

    (DH.DATA.UPGRADE_PILLARS || []).forEach(function (pillar) {
      const rank = Math.min(pillar.maxRank, Number(save.boughtUpgrades[pillar.id]) || 0);
      const maxed = rank >= pillar.maxRank;
      const nextCost = maxed ? 0 : (pillar.costs[rank] || 1);
      const canBuy = !maxed && avail >= nextCost;

      const card = document.createElement("div");
      card.className = "ws-pillar-card" + (maxed ? " maxed" : canBuy ? " buyable" : "");
      card.dataset.pillarId = pillar.id;
      card.innerHTML =
        '<div class="ws-pillar-title"><span>' + pillar.icon + "</span>" + pillar.name + "<em>Stufe " + rank + "/" + pillar.maxRank + "</em></div>" +
        '<div class="ws-pillar-desc">' + pillar.desc + "</div>" +
        DH.UI.UpgradeCard.body(rank, pillar.examples, pillar.costs.map(function (cost, i) {
          return { total: pillar.total(i + 1), cost: cost + " ⭐", extra: pillar.extras && pillar.extras[i + 1] };
        }));

      const btn = document.createElement("button");
      btn.className = "ws-pillar-btn";
      btn.dataset.pillarId = pillar.id;
      btn.disabled = !canBuy;
      btn.textContent = maxed
        ? "★ VOLL AUSGEBAUT"
        : canBuy ? "Stufe " + (rank + 1) + " kaufen: " + nextCost + " ⭐" : "Stufe " + (rank + 1) + " kostet " + nextCost + " ⭐, du hast " + avail;
      btn.addEventListener("click", function () {
        if (!canBuy) return;
        save.boughtUpgrades[pillar.id] = rank + 1;
        DH.ENGINE.State.writeSave(save);
        DH.ENGINE.Audio.play("upgrade");
        renderWorkshop(save);
      });
      card.appendChild(btn);
      grid.appendChild(card);
    });
  }

  function updateSkillButton(btn, cdRemaining, cdMax, isActiveMode) {
    const overlay = btn.querySelector(".skill-cd-overlay");
    const cdTxt = btn.querySelector(".skill-cd-text");
    btn.classList.toggle("active", !!isActiveMode);
    if (cdRemaining > 0.05) {
      btn.classList.add("on-cd");
      overlay.classList.remove("hidden");
      cdTxt.classList.remove("hidden");
      overlay.style.height = DH.UTIL.clamp((cdRemaining / cdMax) * 100, 0, 100).toFixed(1) + "%";
      cdTxt.textContent = Math.ceil(cdRemaining) + "s";
    } else {
      btn.classList.remove("on-cd");
      overlay.classList.add("hidden");
      cdTxt.classList.add("hidden");
    }
  }

  function sync(state) {
    if (state.screen !== "playing") return;

    els["hud-lives"].textContent = state.lives + "/" + state.maxLives;
    els["hud-scrap"].textContent = Math.floor(state.scrap);
    els["hud-wave"].textContent = state.waveIndex + " / " + state.totalWaves;
    if (els["hud-wave-prog"]) {
      const pct = state.waveTotalEnemies > 0
        ? DH.UTIL.clamp((state.waveKilledEnemies / state.waveTotalEnemies) * 100, 0, 100)
        : 0;
      els["hud-wave-prog"].style.width = pct.toFixed(1) + "%";
    }

    const n = Math.round(state.noise);
    els["noise-value"].textContent = n + "%";
    els["noise-bar-fill"].style.width = n + "%";
    els["noise-panel"].classList.toggle("warn", n >= 50 && n < 80);
    els["noise-panel"].classList.toggle("danger", n >= 80);
    const faster = Math.round((DH.ENGINE.Sim.noiseSpeedMult(state) - 1) * 100);
    els["noise-status"].textContent = faster ? "GEGNER +" + faster + " % TEMPO" : "LEISE";

    if (state.ammoBuffTimer > 0) {
      els["ammo-buff-pill"].classList.remove("hidden");
      els["ammo-buff-timer"].textContent = Math.ceil(state.ammoBuffTimer);
    } else {
      els["ammo-buff-pill"].classList.add("hidden");
    }

    const countdown = state.events.detonated ? null : state.events.countdown;
    els["countdown-pill"].classList.toggle("hidden", countdown === null);
    if (countdown !== null) {
      const left = Math.ceil(countdown);
      els["countdown-time"].textContent = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0");
      els["countdown-pill"].classList.toggle("hot", left <= 30 && Math.floor(state.time * 3) % 2 === 0);
    }

    const boss = state.enemies.find(function (e) { return e.alive && e.def.isBoss; }) ||
      state.enemies.find(function (e) { return e.alive && e.def.isMiniBoss; });
    if (boss) {
      els["boss-bar-panel"].classList.remove("hidden");
      els["boss-name"].textContent = "💀 " + boss.def.name.toUpperCase();
      els["boss-hp-text"].textContent = Math.max(0, Math.round(boss.hp)) + " / " + boss.maxHp;
      els["boss-fill"].style.width = ((Math.max(0, boss.hp) / boss.maxHp) * 100).toFixed(1) + "%";
    } else {
      els["boss-bar-panel"].classList.add("hidden");
    }

    els["btn-speed"].textContent = state.speed + "x";
    els["btn-speed"].classList.toggle("active", state.speed > 1);
    els["btn-pause"].textContent = state.paused ? "▶" : "⏸";
    els["btn-pause"].classList.toggle("active", state.paused);

    const h = state.hero;
    const heroSelected = state.selection && state.selection.type === "hero";
    els["hero-card"].classList.toggle("selected", !!heroSelected);
    els["hero-card"].classList.toggle("dead", !h.alive);
    els["hero-lvl-badge"].textContent = h.level;
    els["hero-state-tag"].textContent = !h.alive
      ? "💫 K.O. " + Math.ceil(h.respawnTimer) + "s"
      : h.scavengeTargetId
        ? "PLÜNDERT..."
        : h.ultimateBuffTimer > 0
          ? "ULTIMATE!"
          : h.engagedEnemyId
            ? "🔪 NAHKAMPF"
            : h.combatStance === "ranged" && h.cfg.hasRanged
              ? "🎯 FERNKAMPF"
              : "BEREIT";
    if (!h.alive) {
      const koPct = DH.UTIL.clamp(1 - h.respawnTimer / Math.max(1, h.respawnDuration || h.cfg.respawnTime || 16), 0, 1);
      els["hero-hp-fill"].style.width = (koPct * 100).toFixed(1) + "%";
      els["hero-hp-text"].textContent = "K.O. – KOMMT IN " + Math.ceil(h.respawnTimer) + "s";
    } else {
      els["hero-hp-fill"].style.width = ((h.hp / h.maxHp) * 100).toFixed(1) + "%";
      els["hero-hp-text"].textContent = Math.round(h.hp) + " / " + h.maxHp;
    }
    const isMax = h.level >= h.cfg.maxLevel;
    els["hero-xp-fill"].style.width = isMax ? "100%" : ((h.xp / h.xpNext) * 100).toFixed(1) + "%";
    els["hero-xp-text"].textContent = isMax ? "MAX LEVEL" : "XP " + h.xp + " / " + h.xpNext;

    if (els["btn-hud-hero-up"] && callbacks.getSave) {
      const saveNow = callbacks.getSave();
      const freePts = DH.ENGINE.State.getHeroAvailableSkillPoints(saveNow, state.heroId);
      if (freePts > 0) {
        els["btn-hud-hero-up"].classList.remove("hidden");
        els["btn-hud-hero-up"].textContent = "⚡ +" + freePts;
      } else {
        els["btn-hud-hero-up"].classList.add("hidden");
      }
    }

    const ultMax = Math.max(10, (h.cfg.ultimateCooldown - DH.DATA.heroSkillBonus(h.cfg, h.skills, "ultimateCooldown")) * state.mods.heroUltCdMult);
    const napalmMax = Math.max(18, (DH.DATA.GLOBAL_SKILLS.napalm.cooldown - (state.mods.napalmCooldownReduction || 0)) * state.mods.napalmCooldownMult);
    updateSkillButton(els["btn-skill-ultimate"], h.alive ? h.ultimateCooldown : h.respawnTimer, ultMax, false);
    updateSkillButton(els["btn-skill-scouts"], state.skillCooldowns.scouts, DH.DATA.GLOBAL_SKILLS.scouts.cooldown, state.mode === "skill_scouts");
    updateSkillButton(els["btn-skill-napalm"], state.skillCooldowns.napalm, napalmMax, state.mode === "skill_napalm");
    els["btn-skill-napalm"].classList.toggle("skill-locked", !DH.ENGINE.Sim.isSkillUnlocked(state, "napalm"));

    if (state.mode) {
      els["mode-indicator"].classList.remove("hidden");
      if (state.mode === "rally") els["mode-indicator-text"].textContent = "🚩 Klicke auf die Straße, um den Wegpunkt zu setzen (Rechtsklick = Abbrechen)";
      else if (state.mode === "skill_scouts") els["mode-indicator-text"].textContent = "🪓 Klicke auf die Straße, um den Späher-Trupp abzusetzen";
      else if (state.mode === "skill_napalm") els["mode-indicator-text"].textContent = "🔥 Klicke das Zielgebiet für den Napalm-Schlag (+" + DH.DATA.GLOBAL_SKILLS.napalm.noise + " Lärm!)";
    } else {
      els["mode-indicator"].classList.add("hidden");
    }

    syncStartButton(state);
    syncInspector(state);
    DH.UI.RingMenu.refreshAffordability(state);
  }

  /** Before the first wave the button starts the battle, between two waves it calls the next one early. */
  function syncStartButton(state) {
    const btn = els["btn-start-wave"];
    const first = state.waveIndex === 0;
    btn.classList.toggle("hidden", !DH.ENGINE.Sim.canCallWave(state));
    btn.classList.toggle("first", first);
    els["start-wave-title"].textContent = first ? "▶ KAMPF STARTEN" : "▶ WELLE " + (state.waveIndex + 1) + " JETZT RUFEN";
    els["start-wave-sub"].textContent = first
      ? "Baue zuerst Türme, dann geht es los"
      : "+" + DH.ENGINE.Sim.earlyWaveBonus(state) + " Schrott · Abklingzeiten −" + Math.ceil(state.waveIntermissionTimer) + " s";
  }

  function syncInspector(state) {
    const panel = els["inspector-panel"];
    if (!state.selection) { panel.classList.add("hidden"); return; }

    if (state.selection.type === "tower") {
      const tower = state.towers.find(function (t) { return t.id === state.selection.id; });
      if (!tower) { panel.classList.add("hidden"); return; }
      const eff = DH.ENGINE.Sim.getEffectiveTowerStats(state, tower);
      const def = eff.def;
      panel.classList.remove("hidden");
      els["insp-title"].textContent = def.icon + " " + def.name;
      els["insp-badge"].textContent = def.tier === 4 ? "Stufe 4" : "Stufe " + def.tier;
      const statsHtml = def.isBarricade
        ? statRow("Soldaten HP", Math.round(def.soldierHp * state.mods.barricadeHpMult)) +
          statRow("Schaden", def.soldierDamage) +
          statRow("Rüstung", Math.round((def.soldierArmor || 0) * 100) + "%") +
          statRow("Lärm", "0 (Lautlos)")
        : statRow("Schaden", eff.damage + (def.damageType === "chem" ? " (Spezial)" : "")) +
          statRow("Feuerrate", (1 / eff.fireRate).toFixed(1) + "/s" + (eff.inRickAura ? " ⚡" : "")) +
          statRow("Reichweite", eff.range) +
          statRow("Lärm/Schuss", eff.noise.toFixed(1) + (eff.mutedByDecoy ? " 🔇" : ""));
      els["insp-stats"].innerHTML = statsHtml + statRow("Kills", tower.kills);
      els["insp-desc"].textContent = tower.stunTimer > 0 ? "Ein Boss hat den Turm kurz lahmgelegt."
        : eff.inRickAura && !def.isBarricade ? "⚡ Schießt schneller, weil " + state.hero.name + " in der Nähe steht. " + def.desc : def.desc;
    } else if (state.selection.type === "hero") {
      const h = state.hero;
      const cfg = h.cfg;
      const sk = h.skills || {};
      const meleeMult = 1 + DH.DATA.heroSkillBonus(cfg, sk, "meleeDamage");
      const rangedMult = 1 + DH.DATA.heroSkillBonus(cfg, sk, "rangedDamage");
      const meleeLbl = cfg.meleeWeaponName ? cfg.meleeWeaponName.split("-").pop() : "Nahkampf";
      const rangedLbl = cfg.rangedWeaponName || "Fernkampf";
      const stanceBadge = h.combatStance === "melee" ? "🔪 " + meleeLbl : "🎯 " + rangedLbl;
      panel.classList.remove("hidden");
      els["insp-title"].textContent = cfg.ultimateIcon + " " + h.name;
      els["insp-badge"].textContent = "Stufe " + h.level + " • " + stanceBadge;
      els["insp-stats"].innerHTML =
        statRow("🔪 " + meleeLbl, Math.round((cfg.meleeDamage + (h.level - 1) * cfg.meleeDmgPerLevel) * meleeMult)) +
        statRow(cfg.hasRanged ? "🎯 " + rangedLbl.split(" ")[0] : "Fernkampf", cfg.hasRanged ? Math.round((cfg.rangedDamage + (h.level - 1) * cfg.rangedDmgPerLevel) * rangedMult) : "Nur Katana") +
        statRow("Rüstung", Math.round(h.armor * 100) + "%") +
        statRow("Kills", h.kills);
      els["insp-desc"].textContent = cfg.summary;
    } else if (state.selection.type === "enemy") {
      const e = state.enemies.find(function (en) { return en.id === state.selection.id && en.alive; });
      if (!e) { panel.classList.add("hidden"); return; }
      panel.classList.remove("hidden");
      els["insp-title"].textContent = "☠️ " + e.def.name;
      els["insp-badge"].textContent = e.def.isBoss ? "BOSS" : e.def.isMiniBoss ? "MINIBOSS" : e.isHordeBonus ? "LÄRM-HERDE" : "Gegner";
      els["insp-stats"].innerHTML =
        statRow("HP", Math.max(0, Math.round(e.hp)) + "/" + e.maxHp) +
        statRow("Rüstung", Math.round(e.armor * 100) + "%") +
        statRow("Tempo", e.def.speed) +
        statRow("Schrott", DH.ENGINE.Sim.killScrap(state, e) + " ⚙️");
      els["insp-desc"].textContent = e.def.desc;
    } else {
      panel.classList.add("hidden");
    }
  }

  function statRow(label, val) {
    return '<div class="insp-stat-item"><span>' + label + ":</span><strong>" + val + "</strong></div>";
  }

  function showEndScreen(state) {
    DH.ENGINE.Mission.clear();
    const save = callbacks.getSave();
    const lid = state.levelId;
    const won = state.outcome === "victory";
    save.bestWaves[lid] = Math.max(save.bestWaves[lid] || 0, state.waveIndex);

    let earnedStarsNow = 0;
    let newStarsAdded = 0;
    const prevStars = (save.levelStars && save.levelStars[lid]) || 0;
    const nextIdx = DH.DATA.LEVEL_ORDER.indexOf(lid) + 1;
    const nextLid = nextIdx > 0 && nextIdx < DH.DATA.LEVEL_ORDER.length ? DH.DATA.LEVEL_ORDER[nextIdx] : null;
    const unlockedNewMap = won && prevStars === 0 && !!nextLid;

    if (won) {
      const ratio = state.lives / state.maxLives;
      earnedStarsNow = ratio >= 0.85 ? 3 : ratio >= 0.45 ? 2 : 1;
      if (earnedStarsNow > (save.levelStars[lid] || 0)) {
        newStarsAdded += earnedStarsNow - (save.levelStars[lid] || 0);
        save.levelStars[lid] = earnedStarsNow;
      }
      if ((state.difficulty === "veteran" || state.difficulty === "apocalypse") && !save.hardCompleted[lid]) {
        save.hardCompleted[lid] = true;
      }
      if (state.difficulty === "apocalypse" && !save.apocCompleted[lid]) {
        save.apocCompleted[lid] = true;
      }
      save.starsEarned = Math.min(DH.ENGINE.State.maxStars(), save.starsEarned + newStarsAdded);
    } else if (state.waveIndex >= 5 && save.starsEarned === 0) {
      save.starsEarned = 1;
      newStarsAdded = 1;
    }

    save.heroProgress[state.heroId] = { level: state.hero.level, xp: state.hero.xp };
    DH.ENGINE.State.writeSave(save);

    if (els["btn-end-next"]) {
      if (won && nextLid && DH.ENGINE.State.isLevelUnlocked(save, nextLid)) {
        els["btn-end-next"].classList.remove("hidden");
        els["btn-end-next"].dataset.nextLevel = nextLid;
        els["btn-end-next"].textContent = "▶ " + DH.UI.WorldMap.shortName(DH.DATA.LEVELS[nextLid]);
      } else {
        els["btn-end-next"].classList.add("hidden");
      }
    }

    els["end-stars"].textContent = won
      ? "⭐".repeat(earnedStarsNow) + "☆".repeat(3 - earnedStarsNow) + (state.difficulty === "apocalypse" ? " 💀" : state.difficulty === "veteran" ? " 🔥" : "")
      : "💀";
    els["end-title"].textContent = won ? "GEBIET GESICHERT!" : "DAS LAGER IST GEFALLEN";
    els["end-subtitle"].textContent = won
      ? (prevStars === 0 && !nextLid
          ? "🏁 HAUPTSPIEL GESCHAFFT! " + DH.DATA.HEROES.negan.name + " schließt sich dir an. +" + newStarsAdded + " Vorrats-Sterne!"
          : unlockedNewMap
          ? "🔓 NEUE KARTE FREIGESCHALTET: " + DH.DATA.LEVELS[nextLid].name + "! +" + newStarsAdded + " Vorrats-Sterne!"
          : newStarsAdded > 0
            ? "Sieg auf '" + state.level.name + "'! +" + newStarsAdded + " Vorrats-Sterne für die Werkstatt!"
            : "Stark verteidigt! Probiere die nächste Karte, Veteran oder einen neuen Helden.")
      : newStarsAdded > 0
        ? "Überrannt in Welle " + state.waveIndex + " – aber du hast 1 Vorrats-Stern für die Werkstatt gerettet!"
        : "In Welle " + state.waveIndex + " waren alle Leben verloren. Baue jede Runde weiter aus!";

    els["end-stats"].innerHTML =
      '<div class="end-stat">Erledigte Gegner<strong>' + state.stats.kills + "</strong></div>" +
      '<div class="end-stat">Kopfschüsse<strong>' + state.stats.headshots + "</strong></div>" +
      '<div class="end-stat">Orte durchsucht<strong>' + state.stats.scavenged + " / " + state.scavengeSpots.length + "</strong></div>" +
      '<div class="end-stat">Lärm-Herden überlebt<strong>' + state.hordesTriggered + "</strong></div>";

    DH.UI.RingMenu.close(state);
    els["end-overlay"].classList.remove("hidden");
  }

  function toggleDebugBar() { els["debug-bar"].classList.toggle("hidden"); }

  DH.UI.HUD = {
    init: init,
    showTitle: showTitle,
    showGameplayHUD: showGameplayHUD,
    closeHeroSkills: closeHeroSkills,
    sync: sync,
    toggleDebugBar: toggleDebugBar,
    toggleHelp: toggleHelp,
    isHelpOpen: function () { return isVisible("help-overlay"); },
    isHeroSkillsOpen: function () { return isVisible("hero-skills-overlay"); },
  };
  DH.UI.showAlert = showAlert;
  DH.UI.showEndScreen = showEndScreen;
})(window.Deadhold);
