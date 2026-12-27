// 3 Hand-Painted Kingdom-Rush-Style Campaign Maps with Pixel-Calibrated Roads & Build Pads (1280x720)
(function (DH) {
  DH.DATA.LEVEL_ORDER = ["level_1", "level_2", "level_3"];

  DH.DATA.LEVELS = {
    // ================= MAP 1: HIGHWAY 85 – ATLANTA BLOCKADE =================
    level_1: {
      id: "level_1",
      index: 1,
      name: "Highway 85 – Blockade",
      subtitle: "Verlassene Autobahn vor Atlanta • 10 Wellen",
      place: 1, // place on the world map (src/data/world.js)
      maxTowerTier: 2, // towers cannot be upgraded further on this map
      theme: "highway",
      mapImage: "map_highway",
      sanctuaryLabel: "ZUFLUCHT",
      sanctuaryY: 350,
      beaconPos: { x: 54, y: 175 },
      startingScrap: 215,
      killScrapMult: 0.7, // few upgrades to buy here, so kills pay less
      mapHpMult: 1.0,
      // The long S-curve favours the defence: later waves gain more HP, the hard modes even more
      waveHpGrowth: 0.18,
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

      waves: [
        {
          title: "Erste Vorhut",
          preview: "14× Beißer → 5× schnelle Läufer (sofort Türme bauen!)",
          groups: [
            { type: "walker", count: 8, interval: 1.15, path: 0, delay: 0 },
            { type: "walker", count: 6, interval: 0.78, path: 0, delay: 7.0 },
            { type: "runner", count: 5, interval: 0.72, path: 0, delay: 9.8 },
          ],
        },
        {
          title: "Blutige Jagd",
          preview: "14× Beißer → 9× Läufer → 2× gepanzerte SWATs!",
          groups: [
            { type: "walker", count: 14, interval: 0.85, path: 0, delay: 0 },
            { type: "runner", count: 9, interval: 0.68, path: 0, delay: 6.5 },
            { type: "swat", count: 2, interval: 2.3, path: 0, delay: 11.5 },
          ],
        },
        {
          title: "Geheime Wald-Flanke!",
          preview: "Beißer & Läufer (Autobahn) → 16s Durchbruch im Wald!",
          groups: [
            { type: "walker", count: 14, interval: 0.85, path: 0, delay: 0 },
            { type: "runner", count: 6, interval: 0.72, path: 0, delay: 6.5 },
            { type: "crawler", count: 14, interval: 0.48, path: 1, delay: 16.5 },
            { type: "runner", count: 6, interval: 0.68, path: 1, delay: 20.5 },
          ],
        },
        {
          title: "Gefängnis-Riot-Trupp",
          preview: "16× Beißer → 8× Läufer → 5× SWATs auf beiden Wegen!",
          groups: [
            { type: "walker", count: 10, interval: 0.82, path: 0, delay: 0 },
            { type: "walker", count: 6, interval: 0.75, path: 1, delay: 4.5 },
            { type: "runner", count: 8, interval: 0.65, path: 1, delay: 8.0 },
            { type: "swat", count: 3, interval: 2.2, path: 0, delay: 9.5 },
            { type: "swat", count: 2, interval: 2.2, path: 1, delay: 12.0 },
          ],
        },
        {
          title: "Krabbler-Flut",
          preview: "22× Krabbler → 11× Läufer → 4× SWAT-Spitze",
          groups: [
            { type: "crawler", count: 14, interval: 0.48, path: 0, delay: 0 },
            { type: "crawler", count: 8, interval: 0.42, path: 1, delay: 4.5 },
            { type: "runner", count: 11, interval: 0.62, path: 1, delay: 7.5 },
            { type: "swat", count: 4, interval: 2.0, path: 0, delay: 11.5 },
          ],
        },
        {
          title: "Giftige Gefahr",
          preview: "14× Beißer → 10× Läufer → 5× Aufgeblähte!",
          groups: [
            { type: "walker", count: 14, interval: 0.78, path: 0, delay: 0 },
            { type: "runner", count: 10, interval: 0.66, path: 1, delay: 5.0 },
            { type: "bloater", count: 3, interval: 2.4, path: 0, delay: 9.0 },
            { type: "bloater", count: 2, interval: 2.4, path: 1, delay: 11.5 },
          ],
        },
        {
          title: "Zangenangriff",
          preview: "16× Krabbler → 14× Läufer → 7× SWAT-Durchbruch",
          groups: [
            { type: "crawler", count: 16, interval: 0.42, path: 1, delay: 0 },
            { type: "runner", count: 14, interval: 0.56, path: 0, delay: 4.0 },
            { type: "swat", count: 4, interval: 1.9, path: 0, delay: 9.5 },
            { type: "swat", count: 3, interval: 1.9, path: 1, delay: 11.0 },
          ],
        },
        {
          title: "Chemische Herde",
          preview: "18× Beißer → 6× SWAT → 7× Aufgeblähte!",
          groups: [
            { type: "walker", count: 18, interval: 0.62, path: 0, delay: 0 },
            { type: "swat", count: 6, interval: 1.7, path: 1, delay: 6.0 },
            { type: "bloater", count: 4, interval: 2.1, path: 0, delay: 10.5 },
            { type: "bloater", count: 3, interval: 2.1, path: 1, delay: 12.5 },
          ],
        },
        {
          title: "Vor dem Sturm",
          preview: "18× Krabbler → 16× Läufer → 8× SWAT + 6× Aufgeblähte",
          groups: [
            { type: "crawler", count: 18, interval: 0.38, path: 1, delay: 0 },
            { type: "runner", count: 16, interval: 0.52, path: 0, delay: 3.5 },
            { type: "swat", count: 8, interval: 1.6, path: 0, delay: 9.0 },
            { type: "bloater", count: 6, interval: 2.0, path: 1, delay: 11.5 },
          ],
        },
        {
          title: "FINALE: DER JUGGERNAUT",
          preview: "Massen-Vorhut → SWAT & Aufgeblähte → BOSS Juggernaut!",
          groups: [
            { type: "walker", count: 16, interval: 0.58, path: 0, delay: 0 },
            { type: "runner", count: 14, interval: 0.54, path: 1, delay: 4.0 },
            { type: "swat", count: 7, interval: 1.6, path: 0, delay: 8.5 },
            { type: "bloater", count: 5, interval: 2.1, path: 1, delay: 11.0 },
            { type: "juggernaut", count: 1, interval: 1.0, path: 0, delay: 14.5 },
          ],
        },
      ],
    },

    // ================= MAP 2: HERSHELS FARM – SCHEUNEN-VERTEIDIGUNG =================
    level_2: {
      id: "level_2",
      index: 2,
      name: "Hershels Farm – Scheune",
      subtitle: "Zwei Feldwege & Savior-Plünderer • 10 Wellen",
      place: 10,
      maxTowerTier: 3,
      theme: "farm",
      mapImage: "map_farm",
      sanctuaryLabel: "SCHEUNE",
      sanctuaryY: 405,
      beaconPos: { x: 54, y: 152 },
      startingScrap: 245,
      mapHpMult: 1.20,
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

      waves: [
        { title: "Weide-Eindringlinge", preview: "15× Beißer + 6× Läufer (Nordweg)", groups: [{ type: "walker", count: 15, interval: 0.95, path: 0, delay: 0 }, { type: "runner", count: 6, interval: 0.75, path: 0, delay: 8.5 }] },
        { title: "Späher-Läufer", preview: "14× Beißer → 12× Läufer + 2× SWAT!", groups: [{ type: "walker", count: 14, interval: 0.85, path: 0, delay: 0 }, { type: "runner", count: 12, interval: 0.65, path: 0, delay: 6.5 }, { type: "swat", count: 2, interval: 2.2, path: 0, delay: 12.0 }] },
        { title: "Savior-Durchbruch!", preview: "Beißer (Nord) → 16s Durchbruch am Süd-Feldweg!", groups: [{ type: "walker", count: 16, interval: 0.82, path: 0, delay: 0 }, { type: "runner", count: 6, interval: 0.72, path: 0, delay: 7.5 }, { type: "raider", count: 5, interval: 2.1, path: 1, delay: 16.5 }, { type: "runner", count: 6, interval: 0.68, path: 1, delay: 19.0 }] },
        { title: "Krabbler & SWATs", preview: "16× Krabbler → 4× gepanzerte SWATs", groups: [{ type: "crawler", count: 16, interval: 0.52, path: 1, delay: 0 }, { type: "swat", count: 4, interval: 2.5, path: 0, delay: 7.5 }] },
        { title: "Plünderer-Überfall", preview: "Läufer → Saviors → Aufgeblähte!", groups: [{ type: "runner", count: 8, interval: 0.85, path: 1, delay: 0 }, { type: "raider", count: 3, interval: 2.0, path: 0, delay: 6.0 }, { type: "raider", count: 3, interval: 2.0, path: 1, delay: 8.5 }, { type: "bloater", count: 3, interval: 2.8, path: 0, delay: 12.5 }] },
        { title: "Gepanzerter Sturm", preview: "12× Beißer → Saviors → 6× SWAT", groups: [{ type: "walker", count: 12, interval: 0.72, path: 1, delay: 0 }, { type: "raider", count: 4, interval: 1.9, path: 0, delay: 7.0 }, { type: "swat", count: 3, interval: 2.2, path: 0, delay: 11.0 }, { type: "swat", count: 3, interval: 2.2, path: 1, delay: 13.0 }] },
        { title: "Gift-Nebel auf der Farm", preview: "14× Krabbler → 6× Aufgeblähte!", groups: [{ type: "crawler", count: 14, interval: 0.45, path: 0, delay: 0 }, { type: "bloater", count: 3, interval: 2.6, path: 0, delay: 6.0 }, { type: "bloater", count: 3, interval: 2.6, path: 1, delay: 9.0 }] },
        { title: "Flüsterer im Kornfeld!", preview: "Läufer-Schwarm → Flüsterer-Verstärkung", groups: [{ type: "runner", count: 10, interval: 0.68, path: 0, delay: 0 }, { type: "whisperer", count: 2, interval: 3.0, path: 0, delay: 5.5 }, { type: "runner", count: 6, interval: 0.6, path: 1, delay: 8.0 }, { type: "whisperer", count: 1, interval: 2.5, path: 1, delay: 10.0 }] },
        { title: "Große Scheunen-Belagerung", preview: "Saviors → Flüsterer → SWAT + Aufgeblähte", groups: [{ type: "raider", count: 6, interval: 1.7, path: 1, delay: 0 }, { type: "whisperer", count: 2, interval: 2.6, path: 1, delay: 6.5 }, { type: "swat", count: 6, interval: 1.8, path: 0, delay: 9.0 }, { type: "bloater", count: 4, interval: 2.3, path: 0, delay: 13.5 }] },
        { title: "FINALE: SCHEUNEN-ALPHA!", preview: "Vorhut → Saviors & SWAT → BOSS Herden-Alpha!", groups: [{ type: "raider", count: 5, interval: 1.9, path: 1, delay: 0 }, { type: "whisperer", count: 3, interval: 2.8, path: 1, delay: 5.5 }, { type: "swat", count: 5, interval: 2.0, path: 0, delay: 9.0 }, { type: "bloater", count: 3, interval: 2.6, path: 0, delay: 12.5 }, { type: "barn_alpha", count: 1, interval: 1.0, path: 0, delay: 15.5 }] },
      ],
    },

    // ================= MAP 3: WEST GEORGIA GEFÄNGNISHOF =================
    level_3: {
      id: "level_3",
      index: 3,
      name: "West Georgia Gefängnishof",
      subtitle: "Flüsterer, SWATs & Der Governor im Panzer • 12 Wellen",
      place: 20,
      maxTowerTier: 4,
      theme: "prison",
      mapImage: "map_prison",
      sanctuaryLabel: "ZELLENBLOCK C",
      sanctuaryY: 345,
      beaconPos: { x: 58, y: 148 },
      startingScrap: 380,
      mapHpMult: 1.40,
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
          breacherCount: 4,
          breacherType: "swat",
          debrisColor: "#93a3b0",
          coverPatches: [
            { sprite: "cover_prison", x: 52, y: 548, h: 118, threshold: 0.76 },
            { sprite: "cover_prison", x: 146, y: 510, h: 116, threshold: 0.48 },
            { sprite: "cover_prison", x: 248, y: 486, h: 112, threshold: 0.22 },
            { sprite: "cover_prison", x: 344, y: 482, h: 100, threshold: 0.08 },
          ],
        },
      ],

      waves: [
        { title: "Zaunbruch Nord", preview: "18× Beißer → 8× Läufer + 2× SWAT!", groups: [{ type: "walker", count: 18, interval: 0.85, path: 0, delay: 0 }, { type: "runner", count: 8, interval: 0.68, path: 0, delay: 7.5 }, { type: "swat", count: 2, interval: 2.3, path: 0, delay: 11.5 }] },
        { title: "Gefängnis-Wachen", preview: "16× Beißer → 6× SWAT-Spitze (Nord-Zaun)", groups: [{ type: "walker", count: 16, interval: 0.80, path: 0, delay: 0 }, { type: "runner", count: 8, interval: 0.65, path: 0, delay: 6.5 }, { type: "swat", count: 6, interval: 2.0, path: 0, delay: 9.0 }] },
        { title: "Süd-Tor Durchbruch!", preview: "Saviors (Nord) → 16s Durchbruch am Süd-Hof!", groups: [{ type: "raider", count: 6, interval: 1.9, path: 0, delay: 0 }, { type: "walker", count: 12, interval: 0.78, path: 0, delay: 5.0 }, { type: "crawler", count: 16, interval: 0.45, path: 1, delay: 16.5 }, { type: "raider", count: 4, interval: 1.9, path: 1, delay: 20.0 }] },
        { title: "Flüsterer im Hof", preview: "Beißer → Läufer → 3× Flüsterer", groups: [{ type: "walker", count: 12, interval: 0.82, path: 0, delay: 0 }, { type: "runner", count: 6, interval: 0.78, path: 1, delay: 7.0 }, { type: "whisperer", count: 2, interval: 2.8, path: 0, delay: 10.5 }, { type: "whisperer", count: 1, interval: 2.5, path: 1, delay: 12.5 }] },
        { title: "Aufgeblähter Zellenblock", preview: "4× SWAT → 5× Aufgeblähte!", groups: [{ type: "swat", count: 4, interval: 2.2, path: 1, delay: 0 }, { type: "bloater", count: 3, interval: 2.6, path: 0, delay: 7.5 }, { type: "bloater", count: 2, interval: 2.6, path: 1, delay: 10.5 }] },
        { title: "Sturmtrupp", preview: "10× Läufer → 6× Saviors → 6× SWAT", groups: [{ type: "runner", count: 10, interval: 0.68, path: 0, delay: 0 }, { type: "raider", count: 6, interval: 1.7, path: 1, delay: 6.5 }, { type: "swat", count: 6, interval: 1.9, path: 0, delay: 11.5 }] },
        { title: "Ratten-Schwarm", preview: "24× Krabbler → 4× Flüsterer-Tempo!", groups: [{ type: "crawler", count: 12, interval: 0.42, path: 0, delay: 0 }, { type: "crawler", count: 12, interval: 0.36, path: 1, delay: 4.5 }, { type: "whisperer", count: 2, interval: 2.4, path: 0, delay: 7.0 }, { type: "whisperer", count: 2, interval: 2.4, path: 1, delay: 8.5 }] },
        { title: "Juggernaut-Ausbruch!", preview: "Saviors & Aufgeblähte → Juggernaut-Mini-Boss!", groups: [{ type: "raider", count: 4, interval: 2.0, path: 1, delay: 0 }, { type: "bloater", count: 4, interval: 2.4, path: 0, delay: 6.0 }, { type: "juggernaut", count: 1, interval: 1.0, path: 0, delay: 11.5 }] },
        { title: "Flüsterer-Horde", preview: "16× Läufer → 6× SWAT → 5× Flüsterer", groups: [{ type: "runner", count: 16, interval: 0.55, path: 0, delay: 0 }, { type: "swat", count: 6, interval: 1.8, path: 1, delay: 7.0 }, { type: "whisperer", count: 3, interval: 2.3, path: 0, delay: 11.0 }, { type: "whisperer", count: 2, interval: 2.4, path: 1, delay: 13.0 }] },
        { title: "Gift & Blei", preview: "8× Saviors → 6× SWAT → 6× Aufgeblähte", groups: [{ type: "raider", count: 8, interval: 1.5, path: 1, delay: 0 }, { type: "swat", count: 6, interval: 1.8, path: 0, delay: 7.5 }, { type: "bloater", count: 6, interval: 2.1, path: 0, delay: 12.5 }] },
        { title: "Letzte Vorhut", preview: "6× SWAT → 4× Flüsterer → Scheunen-Alpha!", groups: [{ type: "swat", count: 6, interval: 1.8, path: 0, delay: 0 }, { type: "whisperer", count: 4, interval: 2.2, path: 0, delay: 7.5 }, { type: "barn_alpha", count: 1, interval: 1.0, path: 1, delay: 12.5 }] },
        { title: "ENDBOSS: DER GOVERNOR!", preview: "Saviors & SWAT → Flüsterer → PANZER-ENDBOSS!", groups: [{ type: "raider", count: 8, interval: 1.6, path: 1, delay: 0 }, { type: "swat", count: 6, interval: 2.0, path: 0, delay: 6.5 }, { type: "bloater", count: 4, interval: 2.5, path: 1, delay: 11.0 }, { type: "whisperer", count: 3, interval: 2.6, path: 0, delay: 13.5 }, { type: "governor_tank", count: 1, interval: 1.0, path: 0, delay: 16.5 }] },
      ],
    },
  };

  DH.DATA.LEVEL_1 = DH.DATA.LEVELS.level_1;
})(window.Deadhold);
