// Draws one frame. The individual elements live in src/engine/draw/
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.DrawParts = DH.ENGINE.DrawParts || {}; // functions shared between the files in this folder

  function render(ctx, state) {
    const Assets = DH.ENGINE.Assets;
    const scaleX = (ctx.canvas && ctx.canvas.width ? ctx.canvas.width : U.WIDTH) / U.WIDTH;
    const scaleY = (ctx.canvas && ctx.canvas.height ? ctx.canvas.height : U.HEIGHT) / U.HEIGHT;

    ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "low"; // the copies already have screen resolution, further smoothing only blurs
    P.setDrawScale(scaleX);
    ctx.save();
    if (state.screenShake > 0.2) {
      ctx.translate((Math.random() - 0.5) * state.screenShake * 1.6, (Math.random() - 0.5) * state.screenShake * 1.6);
    }

    // 1. Hand-Painted 1280x720 Battle Map Background
    const mapImg = Assets && Assets.get(state.level.mapImage);
    if (mapImg) {
      ctx.drawImage(P.mapCopy(mapImg, ctx.canvas.width, ctx.canvas.height), 0, 0, U.WIDTH, U.HEIGHT);
    } else {
      ctx.fillStyle = "#2b3224";
      ctx.fillRect(0, 0, U.WIDTH, U.HEIGHT);
    }

    // 2. Ground Blood/Scorch Decals, Hidden Path Ground Camouflage, Breached Rubble, Path Reveal Arrows, Fallen Zombies & Zones
    P.drawDecals(ctx, state);
    P.drawHiddenPathGroundMask(ctx, state);
    P.drawBreachedRubbleAndArrows(ctx, state);
    P.drawZones(ctx, state);
    P.drawDyingEnemies(ctx, state);
    P.drawEventGround(ctx, state);

    // 3. Interactive Build Pad Markers (blending cleanly into the painted map circles!)
    P.drawBuildPads(ctx, state);

    // 4. Tactical Overlays (Auras, Range Previews, Rally Flag, Targeting Reticles)
    P.drawTacticalOverlays(ctx, state);

    // 5. Turning Infection Corpses ("We Are All Infected")
    P.drawCorpses(ctx, state);

    // 6. Y-Sorted 2.5D Entities (Scavenge Wrecks, Towers, Defenders, Enemies, Bosses, Hero)
    const drawList = [];

    state.scavengeSpots.forEach(function (spot) {
      drawList.push({ y: spot.y + 8, draw: function () { P.drawScavengeSpot(ctx, spot, state); } });
    });
    state.towers.forEach(function (tower) {
      drawList.push({ y: tower.y + 12, draw: function () { P.drawTower(ctx, tower, state); } });
    });
    (state.reinforceDrops || []).forEach(function (drop) {
      drawList.push({ y: drop.y + 10, draw: function () { P.drawReinforceDrop(ctx, drop, state); } });
    });
    (state.laneBarriers || []).forEach(function (bar) {
      if (bar.status === "sealed" || bar.status === "breaching") {
        // Render dense terrain camouflage patches covering the hidden flank path until torn away!
        const patches = bar.coverPatches || [];
        const cleared = bar.clearedPatches || {};
        patches.forEach(function (pt, idx) {
          if (cleared[idx]) return;
          drawList.push({ y: pt.y + 8, draw: function () { P.drawCoverPatch(ctx, pt, bar, state); } });
        });
        if (bar.status === "breaching") {
          (bar.breachers || []).forEach(function (br) {
            drawList.push({ y: br.y + 4, draw: function () { P.drawBreacherZombie(ctx, br); } });
          });
          drawList.push({ y: bar.y + 14, draw: function () { P.drawLaneBarrier(ctx, bar, state); } });
        }
      }
    });
    state.soldiers.forEach(function (sol) {
      if (sol.alive) drawList.push({ y: sol.y + 4, draw: function () { P.drawSoldier(ctx, sol, state); } });
    });
    state.enemies.forEach(function (en) {
      if (en.alive) drawList.push({ y: en.y + 4, draw: function () { P.drawEnemy(ctx, en, state); } });
    });
    if (state.hero.alive) {
      drawList.push({ y: state.hero.y + 5, draw: function () { P.drawHero(ctx, state.hero, state); } });
    } else {
      drawList.push({ y: state.hero.y + 2, draw: function () { P.drawHeroKO(ctx, state.hero, state); } });
    }

    drawList.sort(function (a, b) { return a.y - b.y; });
    for (let i = 0; i < drawList.length; i++) drawList[i].draw();

    // 7. Projectiles, Chain Lightning, Shockwaves, Enemy Gunfire, Flying Blast Ragdolls, Gibs & Juicy VFX
    P.drawProjectiles(ctx, state);
    P.drawLightningArcs(ctx, state);
    P.drawShockwaves(ctx, state);
    P.drawEnemyShots(ctx, state);
    P.drawFlyingRagdolls(ctx, state);
    P.drawGibs(ctx, state);
    P.drawNoiseRipples(ctx, state);
    P.drawEventOverlay(ctx, state);
    P.drawParticles(ctx, state);
    P.drawFloatingTexts(ctx, state);

    // 8. On-Map Pulsing Early-Wave Call Emblem (using illustrated skull icon!)
    P.drawWaveCallBeacon(ctx, state);

    // 9. Horde Alert Red Vignette Flash
    if (state.hordeFlash > 0 || state.frenzyTimer > 0) {
      const alpha = Math.max(state.hordeFlash * 0.42, state.frenzyTimer > 0 ? 0.11 + Math.sin(state.time * 8) * 0.05 : 0);
      const grad = ctx.createRadialGradient(U.WIDTH / 2, U.HEIGHT / 2, U.WIDTH * 0.25, U.WIDTH / 2, U.HEIGHT / 2, U.WIDTH * 0.65);
      grad.addColorStop(0, "rgba(180, 20, 20, 0)");
      grad.addColorStop(1, "rgba(210, 25, 18, " + alpha.toFixed(3) + ")");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, U.WIDTH, U.HEIGHT);
    }

    if (state.showHitboxes) P.drawDebugOverlay(ctx, state);
    ctx.restore();
  }

  DH.ENGINE.Renderer = {
    render: render,
  };
})(window.Deadhold);
