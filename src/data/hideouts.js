// Things on the maps that can be searched besides the three supply spots: one car (inside: something else noisy) that only
// makes noise, and two inconspicuous places where there may be something or nothing at all.
// "painted" = already part of the map image, only its position is needed. x, y = middle of the thing on the ground (1280x720).
(function (DH) {
  /** list: [[name, x, y, reach of the click, sprite if it is not painted], ...] */
  function spots(levelId, trap, places) {
    return [trap].concat(places).map(function (p, i) {
      return {
        id: levelId + (i === 0 ? "_trap" : "_hide_" + i), name: p[0], type: i === 0 ? "trap" : "hideout",
        x: p[1], y: p[2], reach: p[3], sprite: p[4], painted: !p[4], scrapReward: 0,
        clatters: i === 0 && (levelId === "cells" || levelId === "market"), // no car in there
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

  // What a hideout holds. The chances add up to 1, the rest of the list is only text.
  DH.DATA.HIDEOUT_FINDS = [
    { chance: 0.45, scrap: 0, text: "leer" },
    { chance: 0.4, scrap: 18, text: "ein paar brauchbare Teile" },
    { chance: 0.15, scrap: 38, text: "ein versteckter Vorrat" },
  ];
  DH.DATA.TRAP_NOISE = 40;

  Object.keys(HIDEOUTS).forEach(function (id) {
    const level = DH.DATA.LEVELS[id];
    level.scavengeSpots = level.scavengeSpots.concat(HIDEOUTS[id]);
  });
})(window.Deadhold);
