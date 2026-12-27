// Main Entry Point: Multi-Map & Multi-Hero Input Controller + 60 FPS Game Loop
(function (DH) {
  const U = DH.UTIL;
  let canvas = null;
  let ctx = null;
  let save = null;
  let state = null;
  let lastTime = 0;

  function resizeCanvas() {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const targetW = Math.max(1280, Math.min(2560, Math.round((rect.width || 1280) * dpr)));
    const targetH = Math.round(targetW * 9 / 16);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
  }

  function canvasCoords(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * U.WIDTH,
      y: ((ev.clientY - rect.top) / rect.height) * U.HEIGHT,
    };
  }

  function startGame(levelId, heroId, difficulty) {
    save = DH.ENGINE.State.loadSave();
    state = DH.ENGINE.State.createGameState(levelId || "level_1", heroId || "rick", difficulty || "normal", save);
    state._saveRef = save;
    DH.ENGINE.Renderer.invalidateCache();
    DH.UI.RingMenu.close(state);
    DH.UI.HUD.showGameplayHUD(state);
    DH.UI.HUD.sync(state);
    DH.UI.showAlert(state.level.name + " – Baue Türme & drücke W für Welle 1!", "info", 3.6);
  }

  function returnToTitle() {
    if (state) {
      DH.UI.RingMenu.close(state);
      state.screen = "title";
      state.paused = true;
    }
    save = DH.ENGINE.State.loadSave();
    DH.UI.HUD.showTitle(save);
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

    const bp = state.level.beaconPos || { x: 48, y: 215 };
    if ((state.waveIndex === 0 || state.waveIntermissionTimer > 0) && U.dist(x, y, bp.x, bp.y) <= 32) {
      DH.ENGINE.Sim.startNextWave(state, state.waveIndex > 0);
      return;
    }

    for (let s = 0; s < state.scavengeSpots.length; s++) {
      const spot = state.scavengeSpots[s];
      if (!spot.looted && U.dist(x, y, spot.x, spot.y) <= 36) {
        DH.UI.RingMenu.close(state);
        state.selection = { type: "hero", id: state.hero.id };
        DH.ENGINE.Sim.commandHeroScavenge(state, spot.id);
        return;
      }
    }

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

    for (let s = 0; s < state.scavengeSpots.length; s++) {
      const spot = state.scavengeSpots[s];
      if (!spot.looted && U.dist(x, y, spot.x, spot.y) <= 36) {
        state.selection = { type: "hero", id: state.hero.id };
        DH.ENGINE.Sim.commandHeroScavenge(state, spot.id);
        return;
      }
    }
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

    let overInteractive = !!hoverPad;
    if (!overInteractive) {
      overInteractive =
        state.towers.some(function (t) { return U.dist(x, y, t.x, t.y - 6) <= 32; }) ||
        state.scavengeSpots.some(function (s) { return !s.looted && U.dist(x, y, s.x, s.y) <= 36; });
    }
    canvas.style.cursor = state.mode ? "crosshair" : overInteractive ? "pointer" : "default";
  }

  function handleKeyDown(ev) {
    if (!state || state.screen !== "playing") return;
    const key = ev.key.toLowerCase();

    if (ev.key === "F1") { ev.preventDefault(); DH.UI.HUD.toggleDebugBar(); return; }
    if (key === "escape") {
      const hsModal = document.getElementById("hero-skills-overlay");
      if (hsModal && !hsModal.classList.contains("hidden")) {
        DH.UI.HUD.closeHeroSkills();
        return;
      }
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
      if (state.skillCooldowns.napalm <= 0) {
        DH.UI.RingMenu.close(state);
        state.mode = state.mode === "skill_napalm" ? null : "skill_napalm";
      }
    } else if (key === "w") {
      if (state.waveIndex === 0 || state.waveIntermissionTimer > 0) {
        DH.ENGINE.Sim.startNextWave(state, state.waveIndex > 0);
      }
    } else if (key === "m") {
      const m = DH.ENGINE.Audio.toggleMute();
      const btn = document.getElementById("btn-mute");
      if (btn) btn.textContent = m ? "🔇" : "🔊";
    } else if (key === "h") {
      const help = document.getElementById("help-overlay");
      if (help) {
        const opening = help.classList.contains("hidden");
        help.classList.toggle("hidden");
        state.paused = opening;
      }
    }
  }

  function frame(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTime) / 1000));
    lastTime = ts;

    if (state) {
      DH.ENGINE.Sim.update(state, dt);
      DH.ENGINE.Renderer.render(ctx, state);
      DH.UI.HUD.sync(state);
      if (DH.ENGINE.Audio.updateAmbient) DH.ENGINE.Audio.updateAmbient(state);
    }
    window.requestAnimationFrame(frame);
  }

  window.addEventListener("DOMContentLoaded", function () {
    canvas = document.getElementById("game-canvas");
    ctx = canvas.getContext("2d");
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    DH.ENGINE.Assets.preload();
    save = DH.ENGINE.State.loadSave();

    state = DH.ENGINE.State.createGameState(save.selectedLevel || "level_1", save.selectedHero || "rick", "normal", save);
    state.screen = "title";
    state.paused = true;

    DH.UI.RingMenu.init();
    DH.UI.HUD.init(
      {
        startGame: startGame,
        restartGame: function () {
          startGame(state ? state.levelId : "level_1", state ? state.heroId : "rick", state ? state.difficulty : "normal");
        },
        returnToTitle: returnToTitle,
        getSave: function () { return save; },
        getActiveHeroId: function () { return state ? state.heroId : (save && save.selectedHero) || "rick"; },
        onHeroSkillsChanged: function () {
          if (state && state.screen === "playing") DH.ENGINE.State.syncHeroLiveStats(state, save);
        },
        resetSave: function () { save = DH.ENGINE.State.resetSave(); },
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
          if (cd > 0) return;
          DH.UI.RingMenu.close(state);
          state.mode = state.mode === modeName ? null : modeName;
        },
        callNextWave: function () {
          if (state && (state.waveIndex === 0 || state.waveIntermissionTimer > 0)) {
            DH.ENGINE.Sim.startNextWave(state, state.waveIndex > 0);
          }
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

    canvas.addEventListener("click", function (ev) { const pt = canvasCoords(ev); handleLeftClick(pt.x, pt.y); });
    canvas.addEventListener("contextmenu", function (ev) { ev.preventDefault(); const pt = canvasCoords(ev); handleRightClick(pt.x, pt.y); });
    canvas.addEventListener("mousemove", function (ev) { const pt = canvasCoords(ev); handleMouseMove(pt.x, pt.y); });
    window.addEventListener("keydown", handleKeyDown);

    lastTime = performance.now();
    window.requestAnimationFrame(frame);
  });
})(window.Deadhold);
