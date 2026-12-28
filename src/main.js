// Main Entry Point: Multi-Map & Multi-Hero Input Controller + 60 FPS Game Loop
(function (DH) {
  const U = DH.UTIL;
  let canvas = null;
  let ctx = null;
  let save = null;
  let state = null;
  let lastTime = 0;

  let stage = null;
  let layoutKey = "";

  /** Fits the 16:9 stage into the window in whole screen pixels and gives the canvas exactly as many: no blur. */
  function layoutStage() {
    const dpr = window.devicePixelRatio || 1;
    const key = window.innerWidth + "x" + window.innerHeight + "@" + dpr;
    if (key === layoutKey) return;
    layoutKey = key;
    const availW = window.innerWidth * dpr;
    const availH = window.innerHeight * dpr;
    const w = Math.max(640, Math.min(3840, Math.floor(Math.min(availW, availH * 16 / 9) / 16) * 16));
    const h = w * 9 / 16;
    canvas.width = w;
    canvas.height = h;
    stage.style.width = w / dpr + "px";
    stage.style.height = h / dpr + "px";
    stage.style.left = Math.max(0, Math.round((availW - w) / 2)) / dpr + "px";
    stage.style.top = Math.max(0, Math.round((availH - h) / 2)) / dpr + "px";
    // Texts and buttons grow with the stage
    stage.style.setProperty("--ui", U.clamp(w / dpr / 1400, 0.75, 1.8).toFixed(3));
  }

  function canvasCoords(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * U.WIDTH,
      y: ((ev.clientY - rect.top) / rect.height) * U.HEIGHT,
    };
  }

  const AUTOSAVE_SECONDS = 5;
  let autosaveTimer = 0;
  let saveWarningShown = false;

  function saveMission() {
    if (!state || state.screen !== "playing") return;
    const stored = DH.ENGINE.Mission.store(state, save);
    if (!stored && state.waveIndex > 0 && !saveWarningShown) {
      saveWarningShown = true;
      DH.UI.showAlert("⚠️ Der Browser erlaubt kein Speichern. Der Fortschritt geht beim Schließen verloren!", "horde", 6);
    }
  }

  function enterBattle(newState) {
    state = newState;
    state._saveRef = save;
    autosaveTimer = 0;
    state.selection = { type: "hero", id: state.hero.id }; // the hero can move without being selected first
    DH.UI.RingMenu.close(state);
    DH.UI.HUD.showGameplayHUD(state);
    DH.UI.HUD.sync(state);
  }

  function resumeMission() {
    save = DH.ENGINE.State.loadSave();
    const restored = DH.ENGINE.Mission.restore(DH.ENGINE.Mission.load(), save);
    if (!restored) {
      DH.ENGINE.Mission.clear();
      DH.UI.HUD.showTitle(save);
      return;
    }
    restored.paused = false;
    enterBattle(restored);
    DH.UI.showAlert("Weiter geht's!", "info", 2);
  }

  function startGame(levelId, heroId, difficulty) {
    save = DH.ENGINE.State.loadSave();
    DH.ENGINE.Mission.clear();
    enterBattle(DH.ENGINE.State.createGameState(levelId || DH.DATA.LEVEL_ORDER[0], heroId || "rick", difficulty || "normal", save));
    DH.UI.showAlert(state.level.name + ": Baue Türme und klicke unten auf „Kampf starten“. " + state.level.specialText, "info", 9);
  }

  function returnToTitle() {
    if (state) {
      saveMission();
      DH.UI.RingMenu.close(state);
      state.screen = "title";
      state.paused = true;
    }
    save = DH.ENGINE.State.loadSave();
    DH.UI.HUD.showTitle(save);
  }

  /** The skull on the road starts the next wave. */
  function isOverBeacon(x, y) {
    const bp = state.level.beaconPos;
    return DH.ENGINE.Sim.canCallWave(state) && U.dist(x, y, bp.x, bp.y) <= 34;
  }

  /** From the start button and from the skull. */
  function callWave() {
    if (!state || state.screen !== "playing" || !DH.ENGINE.Sim.canCallWave(state)) return;
    DH.ENGINE.Audio.unlock();
    state.paused = false;
    DH.UI.RingMenu.close(state);
    DH.ENGINE.Sim.startNextWave(state, state.waveIndex > 0);
  }

  // An open bag: the only sign that something can be searched
  const LOOT_CURSOR = 'url("data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 36 36"><g stroke="#17100a" stroke-width="2" stroke-linejoin="round">' +
    '<path d="M9 13C3 20 3 32 9 34h18c6-2 6-14 0-21z" fill="#b98a4a"/><path d="M7 9c3-3 19-3 22 0l-3 6H10z" fill="#8a6030"/>' +
    '<ellipse cx="18" cy="9" rx="9" ry="3" fill="#2c1f12"/><path d="M13 9l2-6 4 2 3-3 2 7z" fill="#cfd3d1"/>' +
    '<circle cx="18" cy="24" r="4.6" fill="#ffd447"/></g></svg>') + '") 18 16, pointer';

  let beaconTooltip = false;

  function updateBeaconTooltip(over) {
    if (over) {
      const bonus = DH.ENGINE.Sim.earlyWaveBonus(state);
      DH.UI.RingMenu.showTooltip(
        '<div class="tt-title">☠️ Welle ' + (state.waveIndex + 1) + (state.waveIndex > 0 ? " früher rufen" : " starten") + "</div>" +
        (state.waveIndex > 0 ? '<div class="tt-meta">+' + bonus + " Schrott und kürzere Abklingzeiten</div>" : "") +
        '<div class="tt-desc">' + state.level.waves[state.waveIndex].preview + "</div>",
        state.level.beaconPos.x - 60, state.level.beaconPos.y);
    } else if (beaconTooltip) {
      DH.UI.RingMenu.hideTooltip();
    }
    beaconTooltip = over;
  }

  /** Tank and sirens: a click sends the hero there. */
  function useMapObject(x, y) {
    if (!DH.ENGINE.Sim.commandHeroUse(state, x, y)) return false;
    DH.UI.RingMenu.close(state);
    state.selection = { type: "hero", id: state.hero.id };
    return true;
  }

  /** Wrecks and hideouts: a click sends the hero there to search. */
  function searchAt(x, y) {
    const spot = DH.ENGINE.Sim.lootSpotAt(state, x, y);
    if (!spot) return false;
    DH.UI.RingMenu.close(state);
    state.selection = { type: "hero", id: state.hero.id };
    DH.ENGINE.Sim.commandHeroScavenge(state, spot.id);
    return true;
  }

  function handleLeftClick(x, y) {
    if (!state || state.screen !== "playing") return;
    DH.ENGINE.Audio.unlock();

    if (state.mode === "rally" && state.modeTowerId) {
      DH.ENGINE.Sim.setBarricadeRally(state, state.modeTowerId, x, y);
      state.mode = null; state.modeTowerId = null;
      return;
    }
    if (state.mode === "skill_scouts") {
      DH.ENGINE.Sim.castGlobalScouts(state, x, y);
      state.mode = null;
      return;
    }
    if (state.mode === "skill_napalm") {
      DH.ENGINE.Sim.castGlobalNapalm(state, x, y);
      state.mode = null;
      return;
    }

    if (isOverBeacon(x, y)) {
      callWave();
      return;
    }

    if (searchAt(x, y)) return;

    if (useMapObject(x, y)) return;

    if (state.hero.alive && U.dist(x, y, state.hero.x, state.hero.y - 12) <= 24) {
      DH.UI.RingMenu.close(state);
      state.selection = { type: "hero", id: state.hero.id };
      DH.ENGINE.Audio.play("click");
      return;
    }

    for (let t = 0; t < state.towers.length; t++) {
      const tower = state.towers[t];
      if (U.dist(x, y, tower.x, tower.y - 6) <= 32) {
        state.selection = { type: "tower", id: tower.id };
        DH.UI.RingMenu.openForTower(state, tower);
        DH.ENGINE.Audio.play("click");
        return;
      }
    }

    for (let p = 0; p < state.pads.length; p++) {
      const pad = state.pads[p];
      if (!pad.towerId && U.dist(x, y, pad.x, pad.y) <= 30) {
        state.selection = { type: "pad", id: pad.id };
        DH.UI.RingMenu.openForPad(state, pad);
        DH.ENGINE.Audio.play("click");
        return;
      }
    }

    if (state.selection && state.selection.type === "hero" && !DH.UI.RingMenu.isOpen()) {
      DH.ENGINE.Sim.commandHeroMove(state, x, y);
      return;
    }

    for (let e = 0; e < state.enemies.length; e++) {
      const en = state.enemies[e];
      if (en.alive && U.dist(x, y, en.x, en.y - 10) <= en.def.radius + 8) {
        DH.UI.RingMenu.close(state);
        state.selection = { type: "enemy", id: en.id };
        return;
      }
    }

    DH.UI.RingMenu.close(state);
    state.selection = null;
  }

  function handleRightClick(x, y) {
    if (!state || state.screen !== "playing") return;
    DH.ENGINE.Audio.unlock();

    if (state.mode) { state.mode = null; state.modeTowerId = null; return; }
    if (DH.UI.RingMenu.isOpen()) { DH.UI.RingMenu.close(state); return; }

    if (searchAt(x, y)) return;
    if (useMapObject(x, y)) return;
    state.selection = { type: "hero", id: state.hero.id };
    DH.ENGINE.Sim.commandHeroMove(state, x, y);
  }

  function handleMouseMove(x, y) {
    if (!state || state.screen !== "playing") return;
    state.mouseX = x; state.mouseY = y;

    let hoverPad = null;
    for (let p = 0; p < state.pads.length; p++) {
      if (!state.pads[p].towerId && U.dist(x, y, state.pads[p].x, state.pads[p].y) <= 30) {
        hoverPad = state.pads[p].id; break;
      }
    }
    state.hoverPadId = hoverPad;

    const overBeacon = !state.mode && !DH.UI.RingMenu.isOpen() && isOverBeacon(x, y);
    if (!DH.UI.RingMenu.isOpen()) updateBeaconTooltip(overBeacon);

    let overInteractive = !!hoverPad || overBeacon;
    if (!overInteractive) {
      overInteractive =
        state.towers.some(function (t) { return U.dist(x, y, t.x, t.y - 6) <= 32; }) ||
        !!DH.ENGINE.Sim.usableAt(state, x, y);
    }
    const overLoot = !hoverPad && !overBeacon && DH.ENGINE.Sim.lootSpotAt(state, x, y);
    canvas.style.cursor = state.mode ? "crosshair" : overLoot ? LOOT_CURSOR : overInteractive ? "pointer" : "default";
  }

  function handleKeyDown(ev) {
    if (!state || state.screen !== "playing") return;
    const key = ev.key.toLowerCase();

    // Open windows get the keyboard first, so nothing happens unseen behind them
    if (DH.UI.HUD.isHelpOpen()) {
      if (key === "h" || key === "escape") DH.UI.HUD.toggleHelp();
      if (ev.code === "Space" || key === "tab") ev.preventDefault();
      return;
    }
    if (DH.UI.HUD.isHeroSkillsOpen()) {
      if (key === "escape") DH.UI.HUD.closeHeroSkills();
      if (ev.code === "Space") ev.preventDefault();
      return;
    }
    if (ev.ctrlKey || ev.altKey || ev.metaKey) return; // leave browser shortcuts such as Ctrl+W alone

    if (ev.key === "F1") { ev.preventDefault(); DH.UI.HUD.toggleDebugBar(); return; }
    if (key === "escape") {
      if (DH.UI.SoundPanel.isOpen()) { DH.UI.SoundPanel.close(); return; }
      state.mode = null; state.modeTowerId = null; DH.UI.RingMenu.close(state); state.selection = null; return;
    }
    if (ev.code === "Space") { ev.preventDefault(); state.paused = !state.paused; return; }
    if (key === "tab") { ev.preventDefault(); state.speed = state.speed === 1 ? 2 : 1; return; }
    if (key === "1") {
      DH.UI.RingMenu.close(state); state.mode = null;
      state.selection = { type: "hero", id: state.hero.id };
      DH.ENGINE.Audio.play("click");
    } else if (key === "q") {
      DH.ENGINE.Sim.castHeroUltimate(state);
    } else if (key === "2") {
      if (state.skillCooldowns.scouts <= 0) {
        DH.UI.RingMenu.close(state);
        state.mode = state.mode === "skill_scouts" ? null : "skill_scouts";
      }
    } else if (key === "3") {
      if (state.skillCooldowns.napalm <= 0 && DH.ENGINE.Sim.isSkillUnlocked(state, "napalm")) {
        DH.UI.RingMenu.close(state);
        state.mode = state.mode === "skill_napalm" ? null : "skill_napalm";
      }
    } else if (key === "m") {
      DH.ENGINE.Audio.toggleMute();
      audioChanged();
    } else if (key === "h") {
      DH.UI.HUD.toggleHelp();
    }
  }

  function audioChanged() {
    save.muted = DH.ENGINE.Audio.isMuted();
    save.volume = DH.ENGINE.Audio.getVolumes();
    DH.ENGINE.State.writeSave(save);
    DH.UI.SoundPanel.sync();
  }

  function frame(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTime) / 1000));
    lastTime = ts;
    layoutStage(); // also notices browser zoom and a move to another monitor

    if (state) {
      DH.ENGINE.Sim.update(state, dt);
      DH.ENGINE.Renderer.render(ctx, state);
      DH.UI.HUD.sync(state);
      if (beaconTooltip && !isOverBeacon(state.mouseX, state.mouseY)) updateBeaconTooltip(false);
      autosaveTimer += dt;
      if (autosaveTimer >= AUTOSAVE_SECONDS) {
        autosaveTimer = 0;
        saveMission();
      }
      DH.ENGINE.Audio.updateAmbient(state);
    }
    window.requestAnimationFrame(frame);
  }

  window.addEventListener("DOMContentLoaded", function () {
    canvas = document.getElementById("game-canvas");
    ctx = canvas.getContext("2d");
    stage = document.getElementById("stage-container");
    layoutStage();
    DH.ENGINE.Assets.preload();
    save = DH.ENGINE.State.loadSave();
    DH.ENGINE.Audio.applySettings(save);

    state = DH.ENGINE.State.createGameState(save.selectedLevel, save.selectedHero || "rick", "normal", save);
    state.screen = "title";
    state.paused = true;

    DH.UI.RingMenu.init();
    DH.UI.HUD.init(
      {
        startGame: startGame,
        restartGame: function () {
          startGame(state ? state.levelId : DH.DATA.LEVEL_ORDER[0], state ? state.heroId : "rick", state ? state.difficulty : "normal");
        },
        returnToTitle: returnToTitle,
        resumeMission: resumeMission,
        startWave: callWave,
        audioChanged: audioChanged,
        isPaused: function () { return !!(state && state.paused); },
        importSave: function (imported, mission) {
          save = imported;
          DH.ENGINE.State.writeSave(save);
          DH.ENGINE.Mission.importSnapshot(mission);
          DH.ENGINE.Audio.applySettings(save);
          DH.UI.SoundPanel.sync();
        },
        getSave: function () { return save; },
        getActiveHeroId: function () { return state ? state.heroId : (save && save.selectedHero) || "rick"; },
        onHeroSkillsChanged: function () {
          if (state && state.screen === "playing") DH.ENGINE.State.syncHeroLiveStats(state, save);
        },
        resetSave: function () { DH.ENGINE.Mission.clear(); save = DH.ENGINE.State.resetSave(); audioChanged(); },
        toggleSpeed: function () { if (state) state.speed = state.speed === 1 ? 2 : 1; },
        togglePause: function () { if (state) state.paused = !state.paused; },
        setPaused: function (val) { if (state) state.paused = !!val; },
        selectHero: function () {
          if (!state) return;
          DH.UI.RingMenu.close(state); state.mode = null;
          state.selection = { type: "hero", id: state.hero.id };
          DH.ENGINE.Audio.play("click");
        },
        castUltimate: function () { if (state) DH.ENGINE.Sim.castHeroUltimate(state); },
        enterSkillMode: function (modeName) {
          if (!state) return;
          const cd = modeName === "skill_scouts" ? state.skillCooldowns.scouts : state.skillCooldowns.napalm;
          if (cd > 0 || !DH.ENGINE.Sim.isSkillUnlocked(state, modeName.replace("skill_", ""))) return;
          DH.UI.RingMenu.close(state);
          state.mode = state.mode === modeName ? null : modeName;
        },
        debugAction: function (action) {
          if (!state) return;
          if (action === "scrap") state.scrap += 500;
          else if (action === "xp") DH.ENGINE.Sim.grantHeroXp(state, 150, save);
          else if (action === "noise") DH.ENGINE.Sim.addNoise(state, 45, 640, 360);
          else if (action === "heal") state.lives = state.maxLives;
          else if (action === "cd") {
            state.skillCooldowns.scouts = 0; state.skillCooldowns.napalm = 0; state.hero.ultimateCooldown = 0;
          } else if (action === "hitboxes") {
            state.showHitboxes = !state.showHitboxes;
          }
        },
      },
      save
    );

    DH.UI.SoundPanel.init(audioChanged);
    // Browsers only allow sound after the first click or key
    ["pointerdown", "keydown"].forEach(function (type) {
      window.addEventListener(type, DH.ENGINE.Audio.unlock, { once: true });
    });
    window.addEventListener("pagehide", saveMission);
    document.addEventListener("visibilitychange", function () {
      DH.ENGINE.Audio.setHidden(document.hidden);
      if (document.hidden) saveMission();
    });

    canvas.addEventListener("click", function (ev) { const pt = canvasCoords(ev); handleLeftClick(pt.x, pt.y); });
    canvas.addEventListener("contextmenu", function (ev) { ev.preventDefault(); const pt = canvasCoords(ev); handleRightClick(pt.x, pt.y); });
    canvas.addEventListener("mousemove", function (ev) { const pt = canvasCoords(ev); handleMouseMove(pt.x, pt.y); });
    window.addEventListener("keydown", handleKeyDown);

    lastTime = performance.now();
    window.requestAnimationFrame(frame);
  });
})(window.Deadhold);
