// Things on the maps that can be searched besides the three vehicles or crates of each level, and what a search can bring.
// "painted" = already part of the map image, only its position is needed. x, y = middle of the thing on the ground (1280x720).
(function (DH) {
  /** list: [[name, x, y, reach of the click, sprite if it is not painted], ...] */
  function spots(levelId, first, others) {
    return [first].concat(others).map(function (p, i) {
      return {
        id: levelId + (i === 0 ? "_trap" : "_hide_" + i), // the old ids, running battles know them
        name: p[0], type: "place", x: p[1], y: p[2], reach: p[3], sprite: p[4], painted: !p[4],
      };
    });
  }

  function backpack(x, y) { return ["Rucksack", x, y, 20, "prop_backpack"]; }

  const HIDEOUTS = {
    atlanta: spots("atlanta", ["Rostiges Auto", 1052, 470, 36], [["Schulbus", 742, 592, 40], backpack(860, 532)]),
    quarry: spots("quarry", ["Altes Auto", 1050, 186, 38], [["Holzkarren", 860, 518, 36], backpack(762, 428)]),
    lab: spots("lab", ["Verlassener Transporter", 1222, 530, 36], [["Kistenstapel", 240, 484, 32], backpack(360, 446)]),
    level_1: spots("level_1", ["Rostiges Auto", 92, 286, 38], [["Kistenstapel", 808, 282, 34], backpack(640, 104)]),
    town: spots("town", ["Rostiges Auto", 334, 392, 38], [["Schule", 394, 556, 34], backpack(944, 226)]),
    level_2: spots("level_2", ["Traktor", 996, 366, 36], [["Schuppen", 1088, 146, 38], backpack(480, 566)]),
    cells: spots("cells", ["Klemmender Spind", 1190, 340, 32, "wreck_locker"], [["Kistenstapel", 820, 146, 32], backpack(1010, 482)]),
    wallcity: spots("wallcity", ["Traktor", 1002, 92, 36], [["Kiste hinter dem Haus", 878, 624, 24], backpack(480, 566)]),
    field: spots("field", ["Rostiges Auto", 690, 84, 40], [["Holzkisten", 860, 96, 32], backpack(420, 456)]),
    market: spots("market", ["Einkaufswagen voller Dosen", 850, 184, 26], [["Kistenstapel", 990, 184, 32], backpack(440, 540)]),
    level_3: spots("level_3", ["Verrosteter Transporter", 56, 372, 42], [["Schuppen", 486, 124, 40], backpack(150, 432)]),
    railyard: spots("railyard", ["Alter Lieferwagen", 724, 112, 38], [["Kistenstapel", 420, 456, 32], backpack(768, 466)]),
  };

  // What a search brings, the same for every spot on every map, rolled only when the hero is done. The chances add up to 1.
  // scrap = share of the lootScrap of the level, noise = how loud the search was
  DH.DATA.LOOT_FINDS = [
    { id: "trap", chance: 0.17, scrap: 0, noise: 45 },
    { id: "empty", chance: 0.15, scrap: 0, noise: 20 },
    { id: "parts", chance: 0.2, scrap: 0.35, noise: 20 },
    { id: "cooldown", chance: 0.16, scrap: 1, noise: 30, text: "Alle Cooldowns -12s!" },
    { id: "heal", chance: 0.16, scrap: 1, noise: 30, text: "Held & Verteidiger voll geheilt!" },
    { id: "ammo", chance: 0.16, scrap: 1, noise: 30, text: "15s Munitions-Boost (+25% Feuerrate)!" },
  ];

  Object.keys(HIDEOUTS).forEach(function (id) {
    const level = DH.DATA.LEVELS[id];
    level.scavengeSpots = level.scavengeSpots.concat(HIDEOUTS[id]);
    level.scavengeSpots.forEach(function (s) {
      s.car = s.type === "place" ? /auto|bus|traktor|transporter|lieferwagen/i.test(s.name) : s.type !== "military" && !s.sprite; // has a horn, the rest clatters
    });
  });
})(window.Deadhold);
