// Volume panel: four sliders in steps of 10 %, reachable in the battle and in the main menu
(function (DH) {
  const ROWS = [
    { id: "master", label: "Gesamt" },
    { id: "sfx", label: "Effekte" },
    { id: "music", label: "Musik" },
    { id: "ambient", label: "Umgebung" },
  ];
  let panel = null;
  let changed = null;

  function init(onChange) {
    changed = onChange;
    panel = document.getElementById("sound-panel");
    const rows = document.getElementById("sound-rows");
    ROWS.forEach(function (row) {
      const line = document.createElement("label");
      line.className = "sound-row";
      line.innerHTML = "<span>" + row.label + '</span><input type="range" min="0" max="100" step="10" id="volume-' + row.id + '" />' +
        '<output id="volume-text-' + row.id + '"></output>';
      rows.appendChild(line);
      line.querySelector("input").addEventListener("input", function (ev) {
        DH.ENGINE.Audio.unlock();
        if (DH.ENGINE.Audio.isMuted()) DH.ENGINE.Audio.toggleMute(); // whoever moves a slider wants to hear something
        DH.ENGINE.Audio.setVolume(row.id, Number(ev.target.value) / 10);
        if (row.id === "master" || row.id === "sfx") DH.ENGINE.Audio.play("build");
        changed();
      });
    });
    document.getElementById("btn-sound-mute").addEventListener("click", function () {
      DH.ENGINE.Audio.unlock();
      DH.ENGINE.Audio.toggleMute();
      changed();
    });
    document.getElementById("btn-sound-close").addEventListener("click", close);
    ["btn-mute", "btn-open-sound"].forEach(function (id) {
      document.getElementById(id).addEventListener("click", function () { if (isOpen()) close(); else open(); });
    });
    // A click anywhere else closes the panel
    document.addEventListener("pointerdown", function (ev) {
      if (isOpen() && !ev.target.closest("#sound-panel, #btn-mute, #btn-open-sound")) close();
    });
    sync();
  }

  function isOpen() { return !panel.classList.contains("hidden"); }
  function open() { DH.ENGINE.Audio.unlock(); sync(); panel.classList.remove("hidden"); }
  function close() {
    panel.classList.add("hidden");
    if (panel.contains(document.activeElement)) document.activeElement.blur(); // give the keys back to the game
  }

  function sync() {
    const muted = DH.ENGINE.Audio.isMuted();
    ROWS.forEach(function (row) {
      const pct = DH.ENGINE.Audio.getVolumes()[row.id] * 10;
      const input = document.getElementById("volume-" + row.id);
      input.value = pct;
      input.style.setProperty("--fill", pct + "%");
      document.getElementById("volume-text-" + row.id).textContent = pct + " %";
    });
    panel.classList.toggle("muted", muted);
    document.getElementById("btn-sound-mute").textContent = muted ? "🔇 Ton ist aus: einschalten" : "🔊 Ton ausschalten (M)";
    document.getElementById("btn-mute").textContent = muted ? "🔇" : "🔊";
  }

  DH.UI.SoundPanel = { init: init, sync: sync, close: close, isOpen: isOpen };
})(window.Deadhold);
