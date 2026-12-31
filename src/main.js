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
    DH.UI.showAlert(state.level.name + ": Die Pfeile zeigen, wo die Beißer laufen. Baue Türme und klicke unten auf „Kampf starten“. " + state.level.specialText, "info", 9);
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

  let tooltipFor = null; // what the open tooltip belongs to: "beacon" or a spot to search

  function beaconText() {
    const early = state.waveIndex > 0;
    return '<div class="tt-title">☠️ Welle ' + (state.waveIndex + 1) + (early ? " früher rufen" : " starten") + "</div>" +
      (early ? '<div class="tt-meta">+' + DH.ENGINE.Sim.earlyWaveBonus(state) + " Schrott, Abklingzeiten −" + Math.ceil(state.waveIntermissionTimer) + " s</div>" : "") +
      '<div class="tt-desc">' + state.level.waves[state.waveIndex].preview + "</div>";
  }

  /** Supplies show what is inside. A hideout and a noisy trap look the same, one has to try. */
  function lootText(spot) {
    const info = DH.ENGINE.Sim.lootPreview(state, spot);
    return '<div class="tt-title">🎒 ' + spot.name + "</div>" +
      '<div class="tt-meta">' + (info.known ? "+" + info.scrap + " Schrott<br>" + spot.bonusText : "Inhalt unbekannt") + "</div>" +
      '<div class="tt-desc">' + (info.known ? "Lärm +" + info.noise : "Vielleicht Schrott, vielleicht nur Lärm") +
      "<br>Noch " + info.left + " von " + info.total + " Orten nicht durchsucht</div>";
  }

  function updateTooltip(hit) {
    const key = !hit ? null : hit.kind === "beacon" ? "beacon" : hit.kind === "loot" ? hit.target : null;
    if (key) {
      const at = key === "beacon" ? state.level.beaconPos : key;
      DH.UI.RingMenu.showTooltip(key === "beacon" ? beaconText() : lootText(key), at.x - 60, at.y);
    } else if (tooltipFor) {
      DH.UI.RingMenu.hideTooltip();
    }
    tooltipFor = key;
  }

  function selectHero() {
    DH.UI.RingMenu.close(state);
    state.selection = { type: "hero", id: state.hero.id };
  }

  /** Orders to a hero who lies on the ground would vanish without a word. */
  function heroIsDown() {
    if (state.hero.alive) return false;
    DH.UI.showAlert("💫 " + state.hero.name + " ist noch K.O. (" + Math.ceil(state.hero.respawnTimer) + "s)", "info", 1.5);
    return true;
  }

  /** Orders for the hero, the same with the left and the right button. */
  function orderHero(hit, x, y) {
    selectHero();
    if (heroIsDown()) return;
    if (hit && hit.kind === "loot") DH.ENGINE.Sim.commandHeroScavenge(state, hit.target.id);
    else if (!hit || hit.kind !== "use" || !DH.ENGINE.Sim.commandHeroUse(state, x, y)) DH.ENGINE.Sim.commandHeroMove(state, x, y);
  }

  function useMode(x, y) {
    if (state.mode === "rally" && state.modeTowerId) DH.ENGINE.Sim.setBarricadeRally(state, state.modeTowerId, x, y);
    else if (state.mode === "skill_scouts") DH.ENGINE.Sim.castGlobalScouts(state, x, y);
    else if (state.mode === "skill_napalm") DH.ENGINE.Sim.castGlobalNapalm(state, x, y);
    state.mode = null; state.modeTowerId = null;
  }

  function handleLeftClick(x, y) {
    if (!state || state.screen !== "playing") return;
    DH.ENGINE.Audio.unlock();
    if (state.mode) { useMode(x, y); return; }

    const hit = DH.ENGINE.Picking.pick(state, x, y);
    const kind = hit ? hit.kind : "ground";
    updateTooltip(null);
    if (kind === "beacon") { callWave(); return; }
    if (kind === "loot" || kind === "use") { orderHero(hit, x, y); return; }
    if (kind === "tower" || kind === "pad") {
      state.selection = { type: kind, id: hit.target.id };
      if (kind === "tower") DH.UI.RingMenu.openForTower(state, hit.target);
      else DH.UI.RingMenu.openForPad(state, hit.target);
      DH.ENGINE.Audio.play("click");
      return;
    }
    if (kind === "hero") { selectHero(); DH.ENGINE.Audio.play("click"); return; }

    // Next to an open menu a click only closes it, otherwise the hero goes there at once
    if (DH.UI.RingMenu.isOpen()) { selectHero(); return; }
    orderHero(null, x, y);
    if (kind === "enemy") state.selection = { type: "enemy", id: hit.target.id }; // and shows who that is
  }

  function handleRightClick(x, y) {
    if (!state || state.screen !== "playing") return;
    DH.ENGINE.Audio.unlock();

    if (state.mode) { state.mode = null; state.modeTowerId = null; return; }
    if (DH.UI.RingMenu.isOpen()) { DH.UI.RingMenu.close(state); return; }

    const hit = DH.ENGINE.Picking.pick(state, x, y);
    orderHero(hit, x, y);
  }

  function handleMouseMove(x, y) {
    if (!state || state.screen !== "playing") return;
    state.mouseX = x; state.mouseY = y;

    const hit = state.mode ? null : DH.ENGINE.Picking.pick(state, x, y);
    const kind = hit ? hit.kind : null;
    state.hoverPadId = kind === "pad" ? hit.target.id : null;
    state.hoverTowerId = kind === "tower" ? hit.target.id : null;
    if (!DH.UI.RingMenu.isOpen()) updateTooltip(hit);
    canvas.style.cursor = state.mode ? "crosshair" : kind === "loot" ? LOOT_CURSOR : kind ? "pointer" : "default";
  }

  /** The mouse has left the map or the thing under it is gone. */
  function dropStaleTooltip() {
    if (!tooltipFor) return;
    const gone = DH.UI.RingMenu.isOpen() || state.screen !== "playing" ||
      (tooltipFor === "beacon" ? !DH.ENGINE.Sim.canCallWave(state) : tooltipFor.looted);
    if (!gone) return;
    if (DH.UI.RingMenu.isOpen()) tooltipFor = null; // the menu uses the same tooltip
    else updateTooltip(null);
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
      dropStaleTooltip();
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

    // On pressing, not on letting go: a mouse that already moves on would otherwise miss
    canvas.addEventListener("pointerdown", function (ev) {
      if (ev.button !== 0 || ev.ctrlKey) return; // Ctrl+click is the right button on a Mac
      const pt = canvasCoords(ev);
      handleMouseMove(pt.x, pt.y);
      handleLeftClick(pt.x, pt.y);
    });
    canvas.addEventListener("pointerleave", function () {
      if (!state) return;
      state.hoverPadId = null; state.hoverTowerId = null;
      if (tooltipFor) updateTooltip(null);
    });
    // Pulling at a picture instead of pressing the button around it would swallow the click
    stage.addEventListener("dragstart", function (ev) { ev.preventDefault(); });
    canvas.addEventListener("contextmenu", function (ev) { ev.preventDefault(); const pt = canvasCoords(ev); handleRightClick(pt.x, pt.y); });
    canvas.addEventListener("mousemove", function (ev) { const pt = canvasCoords(ev); handleMouseMove(pt.x, pt.y); });
    window.addEventListener("keydown", handleKeyDown);

    lastTime = performance.now();
    window.requestAnimationFrame(frame);
  });
})(window.Deadhold);
