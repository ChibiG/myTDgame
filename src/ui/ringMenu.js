// Contextual Kingdom-Rush Radial Ring Menu with Hand-Inked Miniature Tower Sprites!
(function (DH) {
  const U = DH.UTIL;
  let menuEl = null;
  let tooltipEl = null;
  let activeContext = null;

  function init() {
    menuEl = document.getElementById("ring-menu");
    tooltipEl = document.getElementById("game-tooltip");
  }

  function noiseTag(noise) {
    if (!noise || noise <= 0) return { icon: "🔇", text: "Lautlos (0 Lärm)" };
    if (noise <= 3.5) return { icon: "🔉", text: "Leise (" + noise + " Lärm)" };
    if (noise <= 9.5) return { icon: "🔊", text: "Laut (" + noise + " Lärm)" };
    return { icon: "📢", text: "EXTREM LAUT (" + noise + " Lärm!)" };
  }

  function positionMenu(wx, wy) {
    const clampedX = U.clamp(wx, 120, U.WIDTH - 120);
    const clampedY = U.clamp(wy, 120, U.HEIGHT - 135);
    menuEl.style.left = ((clampedX / U.WIDTH) * 100).toFixed(3) + "%";
    menuEl.style.top = ((clampedY / U.HEIGHT) * 100).toFixed(3) + "%";
  }

  function showTooltip(html, anchorX, anchorY) {
    if (!tooltipEl) return;
    tooltipEl.innerHTML = html;
    tooltipEl.classList.remove("hidden");
    const preferLeft = anchorX > U.WIDTH - 375;
    const rawTx = preferLeft ? anchorX - 365 : anchorX + 116;
    const tx = U.clamp(rawTx, 14, U.WIDTH - 262);
    const ty = U.clamp(anchorY - 60, 65, U.HEIGHT - 165);
    tooltipEl.style.left = ((tx / U.WIDTH) * 100).toFixed(2) + "%";
    tooltipEl.style.top = ((ty / U.HEIGHT) * 100).toFixed(2) + "%";
  }

  function hideTooltip() {
    if (tooltipEl) tooltipEl.classList.add("hidden");
  }

  function close(state) {
    activeContext = null;
    if (menuEl) { menuEl.classList.add("hidden"); menuEl.innerHTML = ""; }
    hideTooltip();
    if (state) state.previewRange = null;
  }

  function openForPad(state, pad) {
    if (!menuEl) return;
    activeContext = { type: "pad", id: pad.id, x: pad.x, y: pad.y };
    positionMenu(pad.x, pad.y);
    menuEl.innerHTML = '<div class="ring-circle"></div>';

    const order = DH.DATA.BASE_TOWER_ORDER;
    const radius = 92;

    order.forEach(function (baseKey, idx) {
      const def = DH.DATA.TOWERS[baseKey + "_1"];
      const role = DH.DATA.TOWER_ROLES[baseKey] || { color: "#e8c468", bg: "#2b241c", tag: def.shortName };
      if (!DH.ENGINE.Sim.isTowerUnlocked(state, baseKey)) {
        const pos = -Math.PI / 2 + (Math.PI * 2 * idx) / order.length;
        appendLockedNode(def, role.tag, "Diesen Turm gibt es ab Karte " + DH.DATA.UNLOCKS.towers[baseKey] + ".", pad,
          Math.cos(pos) * radius, Math.sin(pos) * radius);
        return;
      }
      const canAfford = state.scrap >= def.cost;
      const ang = -Math.PI / 2 + (Math.PI * 2 * idx) / order.length;
      const nx = Math.cos(ang) * radius;
      const ny = Math.sin(ang) * radius;
      const nInfo = noiseTag(def.noise);
      const spriteSrc = DH.ENGINE.Assets.towerSpritePath(def.id);

      const btn = document.createElement("button");
      btn.className = "ring-node ring-role-" + baseKey + (canAfford ? "" : " cant-afford");
      btn.style.left = nx.toFixed(1) + "px";
      btn.style.top = ny.toFixed(1) + "px";
      btn.style.borderColor = role.color;
      btn.style.background = "radial-gradient(circle at 35% 25%, " + role.bg + ", #141210)";
      btn.dataset.towerId = def.id;
      btn.innerHTML =
        '<span class="ring-noise-dot">' + nInfo.icon + "</span>" +
        '<img class="ring-sprite" src="' + spriteSrc + '" alt="' + def.shortName + '" />' +
        '<span class="ring-cost">' + def.cost + "</span>" +
        '<span class="ring-role-tag" style="background:' + role.color + '">' + role.tag + "</span>";

      btn.addEventListener("mouseenter", function () {
        state.previewRange = { x: pad.x, y: pad.y, range: def.range, color: role.color };
        showTooltip(
          '<div class="tt-title" style="color:' + role.color + '">' + role.badgeIcon + " " + def.name + " (" + def.cost + " ⚙️)</div>" +
            '<div class="tt-meta">' + nInfo.icon + " " + nInfo.text + " • Reichweite " + def.range + "</div>" +
            '<div class="tt-desc">' + def.desc + "</div>",
          pad.x, pad.y
        );
      });
      btn.addEventListener("mouseleave", function () { state.previewRange = null; hideTooltip(); });
      btn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        if (state.scrap < def.cost) return;
        const built = DH.ENGINE.Sim.buildTower(state, pad.id, def.id);
        if (built) { state.selection = { type: "tower", id: built.id }; close(state); }
      });
      menuEl.appendChild(btn);
    });

    menuEl.classList.remove("hidden");
  }

  function openForTower(state, tower) {
    if (!menuEl) return;
    const def = DH.DATA.TOWERS[tower.defId];
    activeContext = { type: "tower", id: tower.id, x: tower.x, y: tower.y };
    positionMenu(tower.x, tower.y);
    menuEl.innerHTML = '<div class="ring-circle"></div>';

    const radius = 82;
    const nextIds = def.upgradesTo || [];
    if (nextIds.length === 1) {
      appendUpgradeNode(state, tower, DH.DATA.TOWERS[nextIds[0]], 0, -radius, false);
    } else if (nextIds.length === 2) {
      appendUpgradeNode(state, tower, DH.DATA.TOWERS[nextIds[0]], -radius * 0.84, -radius * 0.62, true);
      appendUpgradeNode(state, tower, DH.DATA.TOWERS[nextIds[1]], radius * 0.84, -radius * 0.62, true);
    }

    if (def.isBarricade) {
      const rallyBtn = document.createElement("button");
      rallyBtn.className = "ring-node ring-rally";
      rallyBtn.style.left = (radius * 0.92).toFixed(1) + "px";
      rallyBtn.style.top = (radius * 0.35).toFixed(1) + "px";
      rallyBtn.innerHTML = '<span class="ring-icon">🚩</span><span class="ring-cost">WEGPUNKT</span>';
      rallyBtn.addEventListener("mouseenter", function () {
        showTooltip('<div class="tt-title">Wegpunkt setzen</div><div class="tt-desc">Bestimme, wo deine Überlebenden die Straße blockieren.</div>', tower.x, tower.y);
      });
      rallyBtn.addEventListener("mouseleave", hideTooltip);
      rallyBtn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        state.mode = "rally"; state.modeTowerId = tower.id; close(state);
      });
      menuEl.appendChild(rallyBtn);
    }

    const refund = Math.round(tower.investedScrap * 0.78);
    const sellBtn = document.createElement("button");
    sellBtn.className = "ring-node ring-sell";
    sellBtn.style.left = "0px";
    sellBtn.style.top = radius.toFixed(1) + "px";
    sellBtn.innerHTML = '<span class="ring-icon">💰</span><span class="ring-cost">+' + refund + "</span>";
    sellBtn.addEventListener("mouseenter", function () {
      showTooltip('<div class="tt-title">Turm abbauen (+' + refund + ' ⚙️)</div><div class="tt-desc">Erstattet 78% des investierten Schrotts zurück.</div>', tower.x, tower.y);
    });
    sellBtn.addEventListener("mouseleave", hideTooltip);
    sellBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      DH.ENGINE.Sim.sellTower(state, tower.id);
      state.selection = null;
      close(state);
    });
    menuEl.appendChild(sellBtn);

    menuEl.classList.remove("hidden");
  }

  /** Shows what is not available on this map yet, and when it will be. */
  function appendLockedNode(def, tag, reason, anchor, nx, ny) {
    const node = document.createElement("button");
    node.className = "ring-node ring-locked";
    node.style.left = nx.toFixed(1) + "px";
    node.style.top = ny.toFixed(1) + "px";
    node.innerHTML = '<span class="ring-icon">🔒</span><span class="ring-role-tag">' + tag + "</span>";
    node.addEventListener("mouseenter", function () {
      showTooltip('<div class="tt-title">🔒 ' + def.name + '</div><div class="tt-desc">' + reason + "</div>", anchor.x, anchor.y);
    });
    node.addEventListener("mouseleave", hideTooltip);
    node.addEventListener("click", function (ev) { ev.stopPropagation(); });
    menuEl.appendChild(node);
  }

  function appendUpgradeNode(state, tower, nextDef, nx, ny, isSpec) {
    if (!DH.ENGINE.Sim.isTierAllowed(state, nextDef)) {
      const reason = nextDef.tier === 4
        ? "Diese Spezialisierung gibt es ab Karte " + DH.DATA.UNLOCKS.specs[nextDef.baseType] + "."
        : "Auf dieser Karte sind Türme bis Stufe " + state.level.maxTowerTier + " ausbaubar. Spätere Karten erlauben mehr.";
      appendLockedNode(nextDef, "STUFE " + nextDef.tier, reason, tower, nx, ny);
      return;
    }
    const canAfford = state.scrap >= nextDef.cost && tower.buildTimer <= 0;
    const nInfo = noiseTag(nextDef.noise);
    const spriteSrc = DH.ENGINE.Assets.towerSpritePath(nextDef.id);
    const role = (DH.DATA.TOWER_ROLES && DH.DATA.TOWER_ROLES[nextDef.baseType]) || { color: "#f5be36", bg: "#3a2d12" };
    const tagText = isSpec ? ((DH.DATA.SPEC_TAGS && DH.DATA.SPEC_TAGS[nextDef.id]) || nextDef.shortName) : "STUFE " + nextDef.tier;
    const btn = document.createElement("button");
    btn.className = "ring-node" + (isSpec ? " ring-spec" : "") + (canAfford ? "" : " cant-afford");
    btn.style.left = nx.toFixed(1) + "px";
    btn.style.top = ny.toFixed(1) + "px";
    btn.style.borderColor = role.color;
    btn.style.background = "radial-gradient(circle at 35% 25%, " + role.bg + ", #141210)";
    btn.dataset.towerId = nextDef.id;
    btn.innerHTML =
      '<span class="ring-noise-dot">' + nInfo.icon + "</span>" +
      '<img class="ring-sprite" src="' + spriteSrc + '" alt="' + nextDef.shortName + '" />' +
      '<span class="ring-cost">' + nextDef.cost + "</span>" +
      '<span class="ring-role-tag" style="background:' + role.color + '">' + tagText + "</span>";

    btn.addEventListener("mouseenter", function () {
      state.previewRange = { x: tower.x, y: tower.y, range: nextDef.range, color: "#9bf272" };
      showTooltip(
        '<div class="tt-title">' + (isSpec ? "★ SPEZIALISIERUNG: " : "UPGRADE: ") + nextDef.name + " (" + nextDef.cost + " ⚙️)</div>" +
          '<div class="tt-meta">' + nInfo.icon + " " + nInfo.text + " • Reichweite " + nextDef.range + "</div>" +
          '<div class="tt-desc">' + nextDef.desc + "</div>",
        tower.x, tower.y
      );
    });
    btn.addEventListener("mouseleave", function () { state.previewRange = null; hideTooltip(); });
    btn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      if (state.scrap < nextDef.cost) return;
      if (DH.ENGINE.Sim.upgradeTower(state, tower.id, nextDef.id)) close(state);
    });
    menuEl.appendChild(btn);
  }

  function refreshAffordability(state) {
    if (!activeContext || !menuEl || menuEl.classList.contains("hidden")) return;
    if (activeContext.type === "pad") {
      const pad = state.pads.find(function (p) { return p.id === activeContext.id; });
      if (!pad || pad.towerId) { close(state); return; }
      const nodes = menuEl.querySelectorAll(".ring-node");
      DH.DATA.BASE_TOWER_ORDER.forEach(function (k, idx) {
        if (!nodes[idx]) return;
        nodes[idx].classList.toggle("cant-afford", state.scrap < DH.DATA.TOWERS[k + "_1"].cost);
      });
    } else if (activeContext.type === "tower") {
      const tower = state.towers.find(function (t) { return t.id === activeContext.id; });
      if (!tower) { close(state); return; }
      const nextIds = DH.DATA.TOWERS[tower.defId].upgradesTo || [];
      const nodes = menuEl.querySelectorAll(".ring-node");
      nextIds.forEach(function (nid, idx) {
        if (!nodes[idx]) return;
        nodes[idx].classList.toggle("cant-afford", state.scrap < DH.DATA.TOWERS[nid].cost || tower.buildTimer > 0);
      });
    }
  }

  DH.UI.RingMenu = {
    init: init,
    openForPad: openForPad,
    openForTower: openForTower,
    close: close,
    showTooltip: showTooltip,
    hideTooltip: hideTooltip,
    refreshAffordability: refreshAffordability,
    isOpen: function () { return !!activeContext; },
  };
})(window.Deadhold);
