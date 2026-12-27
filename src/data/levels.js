// The first three maps with roads and build pads measured on the images (1280x720). The other nine are in campaign.js
(function (DH) {
  DH.DATA.LEVELS = {
    // ================= HIGHWAY 85 – ATLANTA BLOCKADE =================
    level_1: {
      id: "level_1",
      name: "Highway 85 – Blockade",
      subtitle: "Verlassene Autobahn vor Atlanta",
      specialText: "In Welle 6 zieht eine Herde vorbei. Bleibt der Lärm unter 35%, lässt dich ein großer Teil in Ruhe.",
      special: { herd: { wave: 6, quietNoise: 35, turnDist: 210, exit: { x: 262, y: -40 } } },
      place: 4, // place on the world map (src/data/world.js)
      maxTowerTier: 3, // towers cannot be upgraded further on this map
      theme: "highway",
      mapImage: "map_highway",
      sanctuaryLabel: "ZUFLUCHT",
      sanctuaryY: 350,
      beaconPos: { x: 54, y: 175 },
      startingScrap: 215,
      killScrapMult: 0.7, // few upgrades to buy here, so kills pay less
      mapHpMult: 1.0,
      // The long S-curve favours the defence: later waves gain more HP, the hard modes even more
      waveHpGrowth: 0.12,
      difficultyHpMult: { veteran: 1.1, apocalypse: 1.15 },
      startingLivesNormal: 18,
      startingLivesHard: 12,
      heroSpawn: { x: 615, y: 572 },
      hordePathIndex: 1,

      // Calibrated directly against assets/maps/map_highway.webp
      rawPaths: [
        // Path 0: Main S-curve cracked highway -> Yellow School Bus Barricade
        [
          { x: -24, y: 172 }, { x: 145, y: 174 }, { x: 252, y: 204 },
          { x: 325, y: 270 }, { x: 368, y: 375 }, { x: 422, y: 486 },
          { x: 502, y: 552 }, { x: 632, y: 576 }, { x: 758, y: 556 },
          { x: 826, y: 492 }, { x: 822, y: 416 }, { x: 745, y: 366 },
          { x: 632, y: 322 }, { x: 584, y: 238 }, { x: 636, y: 165 },
          { x: 765, y: 162 }, { x: 880, y: 208 }, { x: 980, y: 292 },
          { x: 1090, y: 348 },
        ],
        // Path 1: Muddy forest flank trail entering bottom-left -> merges onto lower highway
        [
          { x: -20, y: 650 }, { x: 96, y: 608 }, { x: 186, y: 554 },
          { x: 274, y: 558 }, { x: 368, y: 594 }, { x: 498, y: 552 },
          { x: 632, y: 576 }, { x: 758, y: 556 }, { x: 826, y: 492 },
          { x: 822, y: 416 }, { x: 745, y: 366 }, { x: 632, y: 322 },
          { x: 584, y: 238 }, { x: 636, y: 165 }, { x: 765, y: 162 },
          { x: 880, y: 208 }, { x: 980, y: 292 }, { x: 1090, y: 348 },
        ],
      ],

      // Aligned directly onto the hand-painted stone-bordered circles on map_highway.webp!
      buildPads: [
        { id: "pad_1", x: 226, y: 296 },
        { id: "pad_2", x: 315, y: 482 },
        { id: "pad_3", x: 502, y: 185 },
        { id: "pad_4", x: 496, y: 374 },
        { id: "pad_5", x: 570, y: 470 },
        { id: "pad_6", x: 712, y: 470 },
        { id: "pad_7", x: 716, y: 254 },
        { id: "pad_8", x: 874, y: 328 },
        { id: "pad_9", x: 930, y: 534 },
      ],

      scavengeSpots: [
        {
          id: "scav_police", name: "Polizeiwagen #47", type: "police", x: 180, y: 412,
          scrapReward: 55, bonusType: "cooldown", bonusText: "Alle Cooldowns -12s!",
        },
        {
          id: "scav_ambulance", name: "Krankenwagen", type: "ambulance", x: 1020, y: 192,
          scrapReward: 50, bonusType: "heal", bonusText: "Held & Verteidiger voll geheilt!",
        },
        {
          id: "scav_military", name: "Militär-Abwurf", type: "military", x: 1122, y: 492,
          scrapReward: 70, bonusType: "ammo", bonusText: "15s Munitions-Boost (+25% Feuerrate)!",
        },
      ],

      scenery: [],

      laneBarriers: [
        {
          id: "bar_highway_1",
          pathIndex: 1,
          name: "Versteckter Waldweg",
          sprite: "barrier_highway",
          x: 152,
          y: 576,
          unlockWave: 3,
          breachDuration: 16.0,
          breacherCount: 4,
          breacherType: "walker",
          debrisColor: "#6d8c46",
          coverPatches: [
            { sprite: "cover_forest", x: 52, y: 632, h: 118, threshold: 0.78 },
            { sprite: "cover_bramble", x: 148, y: 586, h: 114, threshold: 0.52 },
            { sprite: "cover_forest", x: 254, y: 578, h: 116, threshold: 0.28 },
            { sprite: "cover_bramble", x: 356, y: 598, h: 106, threshold: 0.08 },
          ],
        },
      ],

      waves: DH.DATA.makeWaves([
        ["Erste Vorhut", ["walker", 14, 0.95, 0, 0], ["runner", 5, 0.72, 0, 9.8]],
        ["Blutige Jagd", ["walker", 14, 0.85, 0, 0], ["runner", 9, 0.68, 0, 6.5], ["swat", 2, 2.3, 0, 11.5]],
        [["Geheime Wald-Flanke!", "Neuer Weg!"], ["walker", 14, 0.85, 0, 0], ["runner", 6, 0.72, 0, 6.5], ["crawler", 14, 0.48, 1, 16.5], ["runner", 6, 0.68, 1, 20.5]],
        ["Giftige Gefahr", ["walker", 16, 0.8, 0, 0], ["bloater", 3, 2.4, 0, 7], ["swat", 2, 2.2, 1, 9]],
        ["Krabbler-Flut", ["crawler", 14, 0.48, 0, 0], ["crawler", 8, 0.42, 1, 4.5], ["runner", 11, 0.62, 1, 7.5], ["swat", 4, 2.0, 0, 11.5]],
        [["Die Herde auf der Autobahn", "🧟 Bleib leise!"], ["walker", 30, 0.55, 0, 0, { herd: true }], ["runner", 6, 0.7, 1, 12]],
        ["Zangenangriff", ["crawler", 16, 0.42, 1, 0], ["runner", 14, 0.56, 0, 4], ["swat", 4, 1.9, 0, 9.5], ["swat", 3, 1.9, 1, 11]],
        ["Chemische Herde", ["walker", 18, 0.62, 0, 0], ["swat", 6, 1.7, 1, 6], ["bloater", 4, 2.1, 0, 10.5], ["bloater", 3, 2.1, 1, 12.5]],
        ["Vor dem Sturm", ["crawler", 18, 0.38, 1, 0], ["runner", 16, 0.52, 0, 3.5], ["swat", 8, 1.6, 0, 9], ["bloater", 5, 2.0, 1, 11.5]],
        ["FINALE: DER TRUCKER", ["walker", 16, 0.58, 0, 0], ["runner", 14, 0.54, 1, 4], ["swat", 6, 1.6, 0, 8.5], ["mini_trucker", 1, 1, 0, 13], ["bloater", 4, 2.1, 1, 14]],
      ]),
    },

    // ================= HERSHELS FARM – SCHEUNEN-VERTEIDIGUNG =================
    level_2: {
      id: "level_2",
      name: "Hershels Farm – Scheune",
      subtitle: "Zwei Feldwege und eine verschlossene Scheune",
      specialText: "In Welle 6 bricht die Scheune von innen auf: Beißer laufen von dort zum Farmhaus. Wachtürme lassen sich ab hier spezialisieren.",
      special: { openings: [{ path: 2, wave: 6, alert: "🚪 DIE SCHEUNE BRICHT AUF! Beißer laufen zum Farmhaus!" }] },
      place: 6,
      maxTowerTier: 4,
      theme: "farm",
      mapImage: "map_farm",
      sanctuaryLabel: "SCHEUNE",
      sanctuaryY: 405,
      beaconPos: { x: 54, y: 152 },
      startingScrap: 245,
      mapHpMult: 1.12,
      difficultyHpMult: { apocalypse: 0.95 },
      startingLivesNormal: 18,
      startingLivesHard: 12,
      heroSpawn: { x: 448, y: 375 },
      hordePathIndex: 1,

      // Calibrated directly against assets/maps/map_farm.webp
      rawPaths: [
        // Path 0: Upper farm track -> central crossroads -> upper loop around grassy island -> Red Barn doors!
        [
          { x: -24, y: 148 }, { x: 142, y: 155 }, { x: 256, y: 204 },
          { x: 308, y: 295 }, { x: 446, y: 376 }, { x: 578, y: 292 },
          { x: 698, y: 224 }, { x: 818, y: 238 }, { x: 888, y: 320 },
          { x: 892, y: 424 }, { x: 984, y: 468 }, { x: 1086, y: 454 },
          { x: 1126, y: 404 },
        ],
        // Path 1: Lower farm track -> central crossroads -> lower loop around grassy island -> Red Barn doors!
        [
          { x: -24, y: 552 }, { x: 168, y: 540 }, { x: 278, y: 476 },
          { x: 446, y: 376 }, { x: 532, y: 448 }, { x: 626, y: 542 },
          { x: 765, y: 566 }, { x: 868, y: 514 }, { x: 928, y: 466 },
          { x: 1086, y: 454 }, { x: 1126, y: 404 },
        ],
        // Path 2: Out of the barn, back over the upper loop to the farmhouse (opens in wave 6)
        [
          { x: 1126, y: 404 }, { x: 1086, y: 454 }, { x: 984, y: 468 },
          { x: 892, y: 424 }, { x: 888, y: 320 }, { x: 850, y: 245 },
          { x: 947, y: 180 },
        ],
      ],

      // Aligned directly onto the hand-painted round dirt clearings on map_farm.webp!
      buildPads: [
        { id: "f_pad_1", x: 242, y: 368 },
        { id: "f_pad_2", x: 438, y: 250 },
        { id: "f_pad_3", x: 442, y: 488 },
        { id: "f_pad_4", x: 586, y: 152 },
        { id: "f_pad_5", x: 635, y: 368 },
        { id: "f_pad_6", x: 745, y: 298 },
        { id: "f_pad_7", x: 755, y: 472 },
        { id: "f_pad_8", x: 958, y: 555 },
      ],

      scavengeSpots: [
        {
          id: "f_scav_tractor", name: "Militär-Abwurf", type: "military", x: 350, y: 135,
          scrapReward: 65, bonusType: "ammo", bonusText: "15s Munitions-Boost (+25% Feuerrate)!",
        },
        {
          id: "f_scav_med", name: "Krankenwagen", type: "ambulance", x: 865, y: 165,
          scrapReward: 55, bonusType: "heal", bonusText: "Held & Verteidiger voll geheilt!",
        },
        {
          id: "f_scav_truck", name: "Sheriff-Wagen", type: "police", x: 145, y: 295,
          scrapReward: 65, bonusType: "cooldown", bonusText: "Alle Cooldowns -12s!",
        },
      ],

      scenery: [],

      laneBarriers: [
        {
          id: "bar_farm_1",
          pathIndex: 1,
          name: "Versteckter Süd-Feldweg",
          sprite: "barrier_farm",
          x: 162,
          y: 538,
          unlockWave: 3,
          breachDuration: 16.0,
          breacherCount: 4,
          breacherType: "walker",
          debrisColor: "#c8a052",
          coverPatches: [
            { sprite: "cover_farm", x: 64, y: 552, h: 118, threshold: 0.78 },
            { sprite: "cover_farm", x: 166, y: 540, h: 114, threshold: 0.50 },
            { sprite: "cover_bramble", x: 264, y: 492, h: 108, threshold: 0.24 },
            { sprite: "cover_farm", x: 344, y: 444, h: 98, threshold: 0.08 },
          ],
        },
      ],

      waves: DH.DATA.makeWaves([
        ["Weide-Eindringlinge", ["walker", 15, 0.95, 0, 0], ["runner", 6, 0.75, 0, 8.5]],
        ["Späher-Läufer", ["walker", 14, 0.85, 0, 0], ["runner", 12, 0.65, 0, 6.5], ["swat", 2, 2.4, 0, 12]],
        [["Durchbruch am Süd-Feldweg", "Neuer Weg!"], ["walker", 16, 0.82, 0, 0], ["runner", 6, 0.72, 0, 7.5], ["raider", 4, 2.0, 1, 17]],
        ["Krabbler & SWATs", ["crawler", 16, 0.52, 1, 0], ["swat", 4, 2.5, 0, 7.5]],
        ["Der Brunnen", ["raider", 5, 1.9, 0, 0], ["walker", 12, 0.75, 1, 3], ["mini_well", 1, 1, 0, 10]],
        [["Die Scheune bricht auf", "🚪 Von innen!"], ["runner", 10, 0.7, 0, 0], ["walker", 14, 1.0, 2, 3]],
        ["Gift-Nebel auf der Farm", ["crawler", 14, 0.45, 0, 0], ["bloater", 3, 2.6, 0, 6], ["bloater", 3, 2.6, 1, 8]],
        ["Noch mehr in der Scheune", ["walker", 14, 0.8, 2, 0], ["runner", 6, 0.8, 2, 8], ["raider", 6, 1.7, 1, 4]],
        ["Große Belagerung", ["raider", 6, 1.7, 1, 0], ["swat", 6, 1.9, 0, 5], ["bloater", 4, 2.3, 1, 10]],
        ["FINALE: SCHEUNEN-ALPHA!", ["raider", 5, 1.9, 1, 0], ["swat", 5, 2.0, 0, 5], ["walker", 10, 0.9, 2, 7], ["barn_alpha", 1, 1, 0, 13]],
      ]),
    },

    // ================= WEST GEORGIA GEFÄNGNISHOF =================
    level_3: {
      id: "level_3",
      name: "West Georgia Gefängnishof",
      subtitle: "Die Grippe geht um, und draußen rollt ein Panzer an",
      specialText: "In Welle 3 reißt der Panzer den Südzaun ein. In der letzten Welle kommt er selbst.",
      place: 11,
      maxTowerTier: 4,
      theme: "prison",
      mapImage: "map_prison",
      sanctuaryLabel: "ZELLENBLOCK C",
      sanctuaryY: 345,
      beaconPos: { x: 58, y: 148 },
      startingScrap: 380,
      mapHpMult: 1.32,
      difficultyHpMult: { veteran: 0.94, apocalypse: 0.88 },
      startingLivesNormal: 18,
      startingLivesHard: 12,
      heroSpawn: { x: 960, y: 368 },
      hordePathIndex: 1,

      // Calibrated directly against assets/maps/map_prison.webp
      rawPaths: [
        // Path 0: Upper-left fence breach -> north loop around basketball court -> Cellblock C Gate!
        [
          { x: -20, y: 128 }, { x: 118, y: 168 }, { x: 208, y: 262 },
          { x: 358, y: 274 }, { x: 468, y: 304 }, { x: 568, y: 262 },
          { x: 668, y: 222 }, { x: 810, y: 226 }, { x: 906, y: 276 },
          { x: 956, y: 368 }, { x: 1068, y: 364 }, { x: 1152, y: 326 },
        ],
        // Path 1: Lower-left fence breach -> south loop around basketball court -> Cellblock C Gate!
        [
          { x: -20, y: 565 }, { x: 118, y: 512 }, { x: 234, y: 478 },
          { x: 386, y: 474 }, { x: 496, y: 454 }, { x: 576, y: 512 },
          { x: 686, y: 548 }, { x: 826, y: 540 }, { x: 916, y: 474 },
          { x: 956, y: 368 }, { x: 1068, y: 364 }, { x: 1152, y: 326 },
        ],
      ],

      // Aligned directly onto the hand-painted concrete build rings on map_prison.webp!
      buildPads: [
        { id: "p_pad_1", x: 332, y: 200 },
        { id: "p_pad_2", x: 472, y: 222 },
        { id: "p_pad_3", x: 706, y: 150 },
        { id: "p_pad_4", x: 906, y: 180 },
        { id: "p_pad_5", x: 985, y: 286 },
        { id: "p_pad_6", x: 334, y: 336 },
        { id: "p_pad_7", x: 318, y: 420 },
        { id: "p_pad_8", x: 822, y: 474 },
        { id: "p_pad_9", x: 328, y: 566 },
        { id: "p_pad_10", x: 474, y: 540 },
        { id: "p_pad_11", x: 1036, y: 452 },
      ],

      scavengeSpots: [
        {
          id: "p_scav_swat", name: "SWAT-Streifenwagen", type: "police", x: 730, y: 622,
          scrapReward: 70, bonusType: "cooldown", bonusText: "Alle Cooldowns -12s!",
        },
        {
          id: "p_scav_infirmary", name: "Krankenwagen", type: "ambulance", x: 970, y: 574,
          scrapReward: 60, bonusType: "heal", bonusText: "Held & Verteidiger voll geheilt!",
        },
        {
          id: "p_scav_armory", name: "Hof-Abwurf (Waffen)", type: "military", x: 670, y: 372,
          scrapReward: 80, bonusType: "ammo", bonusText: "15s Munitions-Boost (+25% Feuerrate)!",
        },
      ],

      scenery: [],

      laneBarriers: [
        {
          id: "bar_prison_1",
          pathIndex: 1,
          name: "Verschütteter Süd-Hof",
          sprite: "barrier_prison",
          x: 136,
          y: 506,
          unlockWave: 3,
          breachDuration: 16.0,
          breacherCount: 1,
          breacherType: "governor_tank",
          debrisColor: "#93a3b0",
          coverPatches: [
            { sprite: "cover_prison", x: 52, y: 548, h: 118, threshold: 0.76 },
            { sprite: "cover_prison", x: 146, y: 510, h: 116, threshold: 0.48 },
            { sprite: "cover_prison", x: 248, y: 486, h: 112, threshold: 0.22 },
            { sprite: "cover_prison", x: 344, y: 482, h: 100, threshold: 0.08 },
          ],
        },
      ],

      waves: DH.DATA.makeWaves([
        ["Zaunbruch Nord", ["sick", 12, 0.9, 0, 0], ["runner", 8, 0.68, 0, 8], ["swat", 2, 2.4, 0, 11]],
        ["Fieber im Hof", ["sick", 14, 0.8, 0, 0], ["swat", 6, 2.0, 0, 7]],
        [["Der Panzer rammt den Südzaun", "Neuer Weg!"], ["guard", 6, 1.9, 0, 0], ["walker", 12, 0.78, 0, 5], ["crawler", 14, 0.45, 1, 17]],
        ["Beide Seiten", ["inmate", 14, 0.7, 0, 0], ["sick", 14, 0.7, 1, 4], ["runner", 8, 0.7, 1, 11]],
        ["Aufgeblähter Zellenblock", ["swat", 5, 2.0, 1, 0], ["bloater", 4, 2.4, 0, 6], ["bloater", 3, 2.4, 1, 10]],
        ["Sturmtrupp", ["runner", 14, 0.6, 0, 0], ["guard", 7, 1.6, 1, 5], ["swat", 6, 1.9, 0, 9]],
        ["Ratten-Schwarm", ["crawler", 16, 0.42, 0, 0], ["crawler", 16, 0.36, 1, 4.5], ["sick", 14, 0.6, 0, 8]],
        ["Wärter-Ausbruch", ["guard", 6, 1.7, 1, 0], ["bloater", 4, 2.2, 0, 5], ["mini_riot", 1, 1, 0, 11]],
        ["Welle der Kranken", ["sick", 26, 0.45, 0, 0], ["swat", 7, 1.7, 1, 6]],
        ["Gift & Blei", ["guard", 10, 1.4, 1, 0], ["swat", 6, 1.8, 0, 6], ["bloater", 6, 2.0, 0, 11]],
        ["Von überall", ["inmate", 20, 0.5, 1, 0], ["runner", 18, 0.45, 0, 4], ["guard", 6, 1.6, 0, 11]],
        ["Letzte Vorhut", ["swat", 9, 1.5, 0, 0], ["sick", 18, 0.5, 1, 4], ["bloater", 5, 2.0, 1, 12]],
        ["ENDBOSS: DER GOVERNOR!", ["guard", 8, 1.5, 1, 0], ["swat", 6, 1.8, 0, 5], ["bloater", 4, 2.2, 1, 11], ["governor_tank", 1, 1, 0, 14]],
      ]),
    },
  };

  DH.DATA.LEVEL_1 = DH.DATA.LEVELS.level_1;
})(window.Deadhold);
