// World map of the main menu: places along the road, season signs and the mission panel of a level
(function (DH) {
  const U = DH.UTIL;
  let mapEl = null;
  let overlayEl = null;
  let callbacks = {};

  /** callbacks: save() returns the current save, start(levelId) begins a battle */
  function init(cbs) {
    callbacks = cbs;
    mapEl = document.getElementById("world-map");
    overlayEl = document.getElementById("mission-overlay");
    document.getElementById("btn-mission-close").addEventListener("click", close);
    document.getElementById("btn-play-mission").addEventListener("click", function () {
      callbacks.start(callbacks.save().selectedLevel);
    });
    overlayEl.addEventListener("click", function (ev) { if (ev.target === overlayEl) close(); });
  }

  function mapImage(level) { return DH.ENGINE.Assets.MANIFEST[level.mapImage]; }

  function shortName(level) { return level.name.split("–")[0].trim(); }

  function starText(save, lid) {
    const stars = save.levelStars[lid];
    return "★".repeat(stars) + "☆".repeat(3 - stars);
  }

  function placeAt(el, pos) {
    el.style.left = ((pos.x / U.WIDTH) * 100).toFixed(3) + "%";
    el.style.top = ((pos.y / U.HEIGHT) * 100).toFixed(3) + "%";
    mapEl.appendChild(el);
  }

  function render(save) {
    mapEl.innerHTML = "";
    DH.DATA.SEASONS.forEach(function (season) {
      const sign = document.createElement("div");
      sign.className = "season-sign";
      sign.innerHTML = "<span>" + season.name + "</span><strong>" + season.title + "</strong>";
      placeAt(sign, season.labelPos);
    });

    const levels = DH.DATA.LEVEL_ORDER.map(function (lid) { return DH.DATA.LEVELS[lid]; });
    DH.DATA.WORLD_ROUTE.forEach(function (pos, idx) {
      if (levels.some(function (l) { return l.place === idx + 1; })) return;
      const dot = document.createElement("div");
      dot.className = "place-planned";
      dot.title = "Kommt noch";
      placeAt(dot, pos);
    });

    levels.forEach(function (level) {
      const unlocked = DH.ENGINE.State.isLevelUnlocked(save, level.id);
      const beaten = save.levelStars[level.id] > 0;
      const btn = document.createElement("button");
      btn.className = "place-level" + (!unlocked ? " locked" : beaten ? " beaten" : " next");
      btn.dataset.levelId = level.id;
      btn.disabled = !unlocked;
      btn.title = unlocked ? level.name : "Schließe zuerst die vorherige Karte ab";
      btn.innerHTML =
        '<span class="place-img" style="background-image:url(' + mapImage(level) + ')">' + (unlocked ? "" : "🔒") + "</span>" +
        '<span class="place-stars">' + starText(save, level.id) + (save.apocCompleted[level.id] ? " 💀" : save.hardCompleted[level.id] ? " 🔥" : "") + "</span>" +
        '<span class="place-name">' + shortName(level) + "</span>";
      btn.addEventListener("click", function () {
        DH.ENGINE.Audio.unlock();
        DH.ENGINE.Audio.play("click");
        save.selectedLevel = level.id;
        DH.ENGINE.State.writeSave(save);
        renderMission(save);
        overlayEl.classList.remove("hidden");
      });
      placeAt(btn, DH.DATA.placeOf(level));
    });
    if (isOpen()) renderMission(save);
  }

  function renderMission(save) {
    const level = DH.DATA.LEVELS[save.selectedLevel];
    const season = DH.DATA.seasonOf(level);
    document.getElementById("mission-img").src = mapImage(level);
    document.getElementById("mission-season").textContent = season.name + " · " + season.title;
    document.getElementById("mission-name").textContent = level.name;
    document.getElementById("mission-sub").textContent = level.subtitle;
    document.getElementById("mission-stars").textContent = starText(save, level.id);
    document.getElementById("mission-facts").innerHTML =
      "<li>Beste Welle: <strong>" + save.bestWaves[level.id] + " / " + level.waves.length + "</strong></li>" +
      "<li>Türme ausbaubar bis <strong>Stufe " + level.maxTowerTier + "</strong></li>" +
      "<li>Besonderheit: " + level.specialText + "</li>" +
      "<li>Held: <strong>" + DH.DATA.HEROES[save.selectedHero].name + "</strong> (Stufe " + save.heroProgress[save.selectedHero].level + ")</li>";

    const grid = document.getElementById("difficulty-grid");
    grid.innerHTML = "";
    DH.DATA.DIFFICULTY_ORDER.forEach(function (did) {
      const d = DH.DATA.DIFFICULTIES[did];
      const btn = document.createElement("button");
      btn.className = "diff-btn" + (save.selectedDifficulty === did ? " selected" : "");
      btn.dataset.difficulty = did;
      btn.innerHTML =
        '<div class="diff-btn-top">' + d.icon + " " + d.name + "</div>" +
        '<div class="diff-btn-sub">' + d.tag + "</div>" +
        '<ul class="diff-effects">' + DH.DATA.difficultyEffects(level, did).map(function (e) {
          return '<li class="' + (e.good > 0 ? "easier" : e.good < 0 ? "harder" : "") + '">' + e.label + "<b>" + e.value + "</b></li>";
        }).join("") + "</ul>" +
        '<div class="diff-medal">' + (d.medal || "&nbsp;") + "</div>";
      btn.addEventListener("click", function () {
        save.selectedDifficulty = did;
        DH.ENGINE.State.writeSave(save);
        DH.ENGINE.Audio.play("click");
        renderMission(save);
      });
      grid.appendChild(btn);
    });
  }

  function close() { overlayEl.classList.add("hidden"); }
  function isOpen() { return !overlayEl.classList.contains("hidden"); }

  DH.UI.WorldMap = { init: init, render: render, close: close, isOpen: isOpen, shortName: shortName };
})(window.Deadhold);
