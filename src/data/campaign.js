// The nine maps drawn for seasons 1 to 4 and the order of all twelve maps.
// Paths, pads and wrecks are measured on the images in assets/maps (1280x720).
(function (DH) {
  function points(list) { return list.map(function (p) { return { x: p[0], y: p[1] }; }); }

  function pads(prefix, list) {
    return list.map(function (p, i) { return { id: prefix + "_pad_" + (i + 1), x: p[0], y: p[1] }; });
  }

  /** list: [[name, type, x, y, sprite instead of the vehicle], ...]. The type only says how it looks, not what is inside. */
  function wrecks(prefix, list) {
    return list.map(function (w) {
      return { id: prefix + "_scav_" + w[1], name: w[0], type: w[1], x: w[2], y: w[3], sprite: w[4] };
    });
  }

  /** What hides the path stands in covers.js under the same id. */
  function barrier(id, pathIndex, name, pos, unlockWave, extra) {
    return Object.assign({
      id: id, pathIndex: pathIndex, name: name, x: pos[0], y: pos[1], unlockWave: unlockWave,
      breachDuration: 16.0, breacherCount: 4, breacherType: "walker", debrisColor: "#8d8674",
    }, extra);
  }

  const NEW_LEVELS = [
    // ================= SEASON 1 =================
    {
      id: "atlanta", place: 1, theme: "city", ambience: "city", mapImage: "map_atlanta",
      name: "Atlanta – Innenstadt", subtitle: "Halte die Straße vor dem Kaufhaus",
      specialText: "Im verlassenen Panzer steckt noch eine Granate. Schick deinen Helden hin, wenn viele Beißer beieinander sind.",
      maxTowerTier: 1, sanctuaryLabel: "KAUFHAUS", sanctuaryY: 235, beaconPos: { x: 54, y: 250 }, heroSpawn: { x: 640, y: 526 },
      startingScrap: 210, killScrapMult: 0.8, mapHpMult: 0.63, waveHpGrowth: 0.1, difficultyHpMult: { veteran: 0.8, apocalypse: 0.7 }, hordePathIndex: 0,
      special: { tank: { x: 590, y: 352, range: 640, radius: 92, damage: 260 } },
      rawPaths: [
        points([[-24, 250], [150, 250], [290, 252], [368, 285], [390, 360], [392, 440], [424, 505], [505, 528], [640, 526], [735, 508], [772, 440], [772, 340], [802, 265], [885, 236], [1000, 235], [1110, 235]]),
      ],
      buildPads: pads("a", [[215, 338], [296, 432], [486, 332], [500, 434], [640, 434], [620, 620], [684, 300], [864, 338], [868, 440]]),
      lootScrap: 43,
      scavengeSpots: wrecks("a", [["Streifenwagen", "police", 305, 592], ["Krankenwagen", "ambulance", 962, 474], ["Armeekiste", "military", 1130, 400]]),
      waves: DH.DATA.makeWaves([
        ["Die Straße erwacht", ["walker", 8, 1.5, 0, 0], ["walker", 4, 1.2, 0, 14]],
        ["Mehr aus der Seitenstraße", ["walker", 10, 1.2, 0, 0], ["walker", 5, 1.0, 0, 14]],
        ["Am Boden", ["crawler", 8, 0.7, 0, 0], ["walker", 10, 1.0, 0, 7]],
        ["Dichtes Gedränge", ["walker", 18, 0.8, 0, 0], ["crawler", 6, 0.6, 0, 12]],
        ["Krabbler-Schwarm", ["crawler", 18, 0.5, 0, 0], ["walker", 10, 0.9, 0, 9]],
        ["Die ganze Stadt", ["walker", 22, 0.7, 0, 0], ["crawler", 12, 0.5, 0, 12]],
        ["FINALE: DER PANZER-SOLDAT", ["walker", 16, 0.75, 0, 0], ["crawler", 12, 0.5, 0, 9], ["mini_tanker", 1, 1, 0, 15]],
      ]),
    },
    {
      id: "quarry", place: 2, theme: "forest", ambience: "night", mapImage: "map_quarry",
      name: "Lager am Steinbruch", subtitle: "Nachtangriff auf das Zeltlager",
      specialText: "Es ist Nacht: Türme außerhalb der Lagerfeuer (🌙) haben 12% weniger Reichweite.",
      maxTowerTier: 2, sanctuaryLabel: "LAGER", sanctuaryY: 400, beaconPos: { x: 54, y: 190 }, heroSpawn: { x: 525, y: 425 },
      startingScrap: 250, killScrapMult: 0.75, mapHpMult: 0.86, waveHpGrowth: 0.11, hordePathIndex: 1,
      special: { darkRangeMult: 0.88, lights: [{ x: 1140, y: 440, radius: 270 }, { x: 640, y: 495, radius: 170 }, { x: 262, y: 145, radius: 130 }] },
      rawPaths: [
        points([[-24, 190], [130, 200], [245, 260], [300, 360], [395, 440], [525, 425], [610, 335], [700, 250], [820, 238], [920, 300], [1000, 385], [1115, 400]]),
        points([[-20, 560], [120, 548], [260, 500], [395, 440], [525, 425], [610, 335], [700, 250], [820, 238], [920, 300], [1000, 385], [1115, 400]]),
      ],
      buildPads: pads("q", [[176, 322], [340, 235], [410, 335], [505, 300], [570, 520], [440, 545], [715, 360], [800, 345], [925, 195], [890, 430]]),
      lootScrap: 47,
      scavengeSpots: wrecks("q", [["Jagdhütten-Vorrat", "military", 150, 430], ["Rettungswagen", "ambulance", 590, 225], ["Sheriff-Wagen", "police", 1000, 520]]),
      laneBarriers: [
        barrier("bar_quarry", 1, "Trampelpfad im Wald", [172, 532], 3, { debrisColor: "#5f7a44" }),
      ],
      waves: DH.DATA.makeWaves([
        ["Geräusche im Wald", ["walker", 13, 1.0, 0, 0], ["crawler", 12, 0.6, 0, 10]],
        ["Die ersten Läufer", ["walker", 12, 1.0, 0, 0], ["runner", 4, 1.1, 0, 10], ["crawler", 8, 0.6, 0, 15]],
        [["Sie kommen von unten!", "Neuer Weg!"], ["walker", 12, 0.9, 0, 0], ["walker", 8, 0.9, 1, 17]],
        ["Zwischen den Zelten", ["runner", 8, 0.9, 0, 0], ["walker", 14, 0.8, 1, 4]],
        ["Krabbler im Gras", ["crawler", 20, 0.45, 1, 0], ["walker", 12, 0.8, 0, 5]],
        ["Hetzjagd", ["runner", 14, 0.7, 0, 0], ["crawler", 12, 0.5, 1, 6]],
        ["Von beiden Seiten", ["walker", 16, 0.7, 0, 0], ["walker", 12, 0.75, 1, 3], ["runner", 8, 0.7, 0, 12]],
        ["FINALE: DER LAGER-KOLOSS", ["walker", 16, 0.7, 1, 0], ["runner", 12, 0.65, 0, 6], ["mini_colossus", 1, 1, 0, 13], ["crawler", 10, 0.5, 1, 16]],
      ]),
    },
    {
      id: "lab", place: 3, theme: "forest", ambience: "meadow", mapImage: "map_lab",
      name: "Seuchenzentrum", subtitle: "Der letzte Generator läuft leer",
      specialText: "In der letzten Welle läuft die Selbstzerstörung: Nach 150 Sekunden kostet die Explosion 8 Leben.",
      maxTowerTier: 2, sanctuaryLabel: "LABOR", sanctuaryY: 290, beaconPos: { x: 54, y: 330 }, heroSpawn: { x: 745, y: 548 },
      startingScrap: 290, killScrapMult: 0.75, mapHpMult: 0.92, difficultyHpMult: { veteran: 0.82, apocalypse: 0.75 }, waveHpGrowth: 0.11, hordePathIndex: 1,
      special: { countdown: { seconds: 150, lives: 8, bossDamage: 0.35 } },
      rawPaths: [
        points([[-24, 330], [130, 330], [240, 295], [320, 215], [430, 175], [540, 205], [592, 300], [575, 410], [625, 510], [745, 548], [865, 515], [930, 430], [965, 345], [1050, 300], [1130, 290]]),
        points([[500, 740], [505, 650], [560, 575], [640, 538], [745, 548], [865, 515], [930, 430], [965, 345], [1050, 300], [1130, 290]]),
      ],
      buildPads: pads("l", [[215, 400], [250, 170], [345, 320], [450, 275], [480, 395], [690, 310], [690, 420], [800, 435], [860, 350], [985, 500], [730, 645]]),
      lootScrap: 50,
      scavengeSpots: wrecks("l", [["Armeekiste", "military", 120, 480], ["Streifenwagen", "police", 720, 175], ["Seuchenschutz-Wagen", "ambulance", 1130, 470]]),
      laneBarriers: [
        barrier("bar_lab", 1, "Gesperrte Zufahrt", [512, 634], 3),
      ],
      waves: DH.DATA.makeWaves([
        ["Vor dem Zaun", ["walker", 14, 1.0, 0, 0], ["crawler", 8, 0.6, 0, 10], ["runner", 5, 0.9, 0, 15]],
        ["Gepanzerte Wachen", ["walker", 12, 0.9, 0, 0], ["swat", 2, 3, 0, 9], ["runner", 6, 0.8, 0, 14]],
        [["Die Zufahrt bricht", "Neuer Weg!"], ["runner", 8, 0.8, 0, 0], ["walker", 10, 0.85, 1, 17]],
        ["Laborflügel", ["swat", 4, 2.6, 0, 0], ["walker", 14, 0.8, 1, 4]],
        ["Durch die Zelte", ["crawler", 20, 0.42, 0, 0], ["runner", 10, 0.7, 1, 6]],
        ["Sicherheitsdienst", ["walker", 14, 0.7, 0, 0], ["swat", 5, 2.2, 1, 6]],
        ["Kein Strom mehr", ["runner", 16, 0.6, 0, 0], ["swat", 4, 2.2, 0, 9], ["walker", 10, 0.7, 1, 5]],
        ["Alles auf einmal", ["walker", 18, 0.6, 0, 0], ["swat", 6, 2.0, 1, 6], ["runner", 10, 0.6, 1, 14]],
        [["FINALE: DER JUGGERNAUT", "☢️ 150s bis zur Explosion!"], ["walker", 14, 0.65, 0, 0], ["runner", 12, 0.6, 1, 5], ["swat", 4, 2.0, 0, 10], ["juggernaut", 1, 1, 0, 13]],
      ]),
    },

    // ================= SEASON 2 =================
    {
      id: "town", place: 5, theme: "farm", ambience: "autumn", mapImage: "map_town",
      name: "Kleinstadt – Rosies Bar", subtitle: "Die Voss-Brüder wollen die Vorräte",
      specialText: "Schützen gehen hinter den Trümmern in Deckung: Dort nehmen sie 30% weniger Schaden und bleiben zum Schießen stehen.",
      maxTowerTier: 3, sanctuaryLabel: "KIRCHE", sanctuaryY: 310, beaconPos: { x: 54, y: 330 }, heroSpawn: { x: 742, y: 350 },
      startingScrap: 380, killScrapMult: 0.85, mapHpMult: 1.18, difficultyHpMult: { veteran: 0.95, apocalypse: 0.92 }, waveHpGrowth: 0.115, hordePathIndex: 1,
      special: { cover: { radius: 62, protection: 0.3, holdTime: 5, spots: [{ x: 290, y: 352 }, { x: 590, y: 238 }, { x: 584, y: 520 }, { x: 905, y: 420 }] } },
      rawPaths: [
        points([[-24, 330], [140, 330], [270, 308], [370, 240], [480, 190], [610, 192], [700, 250], [742, 350], [802, 440], [900, 470], [1000, 430], [1062, 350], [1140, 310]]),
        points([[590, 740], [588, 640], [620, 545], [700, 472], [802, 440], [900, 470], [1000, 430], [1062, 350], [1140, 310]]),
      ],
      buildPads: pads("t", [[232, 412], [262, 212], [402, 335], [505, 285], [612, 290], [640, 390], [838, 320], [925, 360], [760, 560], [900, 570], [1070, 480]]),
      lootScrap: 55,
      scavengeSpots: wrecks("t", [["Waffenkiste", "military", 105, 440], ["Sheriff-Wagen", "police", 800, 190], ["Krankenwagen", "ambulance", 500, 470]]),
      laneBarriers: [
        barrier("bar_town", 1, "Verbarrikadierte Südstraße", [588, 632], 3, { debrisColor: "#c8a052" }),
      ],
      waves: DH.DATA.makeWaves([
        ["Ruhige Hauptstraße", ["walker", 14, 0.95, 0, 0], ["runner", 6, 0.8, 0, 9], ["swat", 2, 2.4, 0, 13], ["crawler", 8, 0.5, 0, 15]],
        ["Fremde in der Stadt", ["walker", 12, 0.85, 0, 0], ["raider", 3, 2.4, 0, 7], ["runner", 9, 0.65, 0, 12]],
        [["Schüsse aus dem Süden", "Neuer Weg!"], ["runner", 10, 0.7, 0, 0], ["raider", 4, 2.2, 1, 17]],
        ["Vom Lärm geweckt", ["crawler", 18, 0.42, 0, 0], ["bloater", 3, 2.6, 1, 5]],
        ["In Deckung!", ["raider", 5, 1.9, 0, 0], ["raider", 4, 1.9, 1, 3], ["walker", 12, 0.75, 0, 8]],
        ["Gepanzerte Nachzügler", ["swat", 6, 2.0, 0, 0], ["runner", 12, 0.6, 1, 5]],
        ["Straßenkampf", ["raider", 7, 1.6, 1, 0], ["bloater", 4, 2.3, 0, 4], ["walker", 14, 0.65, 0, 6]],
        ["Die Bar brennt", ["runner", 18, 0.5, 0, 0], ["swat", 6, 1.8, 1, 5]],
        ["Ihre ganze Bande", ["raider", 8, 1.5, 0, 0], ["raider", 6, 1.5, 1, 4], ["swat", 4, 2.0, 0, 11]],
        ["FINALE: DIE VOSS-BRÜDER", ["raider", 6, 1.6, 1, 0], ["runner", 12, 0.55, 0, 3], ["mini_voss_axe", 1, 1, 0, 10], ["mini_voss_gun", 1, 1, 0, 12], ["bloater", 4, 2.2, 1, 12]],
      ]),
    },

    // ================= SEASON 3 =================
    {
      id: "cells", place: 7, theme: "prison", ambience: "hall", mapImage: "map_cells",
      name: "Gefängnis – Zellenblock", subtitle: "Räume Block C für die Überlebenden",
      specialText: "Zellentüren springen auf: In Welle 3 und Welle 6 kommt jeweils ein neuer Weg dazu.",
      maxTowerTier: 4, sanctuaryLabel: "BLOCK C", sanctuaryY: 222, beaconPos: { x: 54, y: 200 }, heroSpawn: { x: 680, y: 490 },
      startingScrap: 500, mapHpMult: 1.32, waveHpGrowth: 0.115, hordePathIndex: 1,
      rawPaths: [
        points([[-24, 200], [150, 200], [275, 202], [348, 250], [362, 340], [366, 420], [425, 480], [540, 490], [680, 490], [770, 475], [820, 415], [824, 325], [855, 255], [935, 220], [1050, 220], [1150, 222]]),
        points([[-20, 520], [120, 518], [260, 500], [425, 480], [540, 490], [680, 490], [770, 475], [820, 415], [824, 325], [855, 255], [935, 220], [1050, 220], [1150, 222]]),
        points([[618, 95], [612, 200], [604, 300], [612, 400], [680, 490], [770, 475], [820, 415], [824, 325], [855, 255], [935, 220], [1050, 220], [1150, 222]]),
      ],
      buildPads: pads("c", [[248, 296], [235, 410], [462, 385], [462, 280], [490, 180], [708, 385], [705, 270], [935, 320], [915, 440], [560, 588], [740, 580]]),
      lootScrap: 67,
      scavengeSpots: wrecks("c", [["Waffenkammer", "military", 120, 330], ["Spind der Wache", "police", 1010, 590, "wreck_locker"], ["Medizinschrank", "ambulance", 1080, 350, "wreck_medcab"]]),
      laneBarriers: [
        barrier("bar_cells_1", 1, "Westflügel", [150, 514], 3, { breacherType: "swat" }),
        barrier("bar_cells_2", 2, "Zellentür 8", [612, 190], 6, { breacherType: "inmate", breacherCount: 3, from: "aus Zellentür 8" }),
      ],
      waves: DH.DATA.makeWaves([
        ["Gang A", ["inmate", 10, 1.1, 0, 0], ["walker", 10, 0.8, 0, 10], ["bloater", 2, 2.2, 0, 13], ["runner", 8, 0.6, 0, 16]],
        ["Alte Wachen", ["inmate", 10, 0.95, 0, 0], ["swat", 4, 2.3, 0, 8], ["runner", 10, 0.55, 0, 13], ["bloater", 2, 2.4, 0, 16]],
        [["Der Westflügel bricht auf", "Neuer Weg!"], ["runner", 12, 0.65, 0, 0], ["inmate", 12, 0.8, 1, 17]],
        ["Zwei Fronten", ["inmate", 14, 0.75, 1, 0], ["swat", 5, 2.0, 0, 4], ["crawler", 12, 0.45, 1, 10]],
        ["Aufgebläht in den Duschen", ["bloater", 5, 2.2, 0, 0], ["runner", 14, 0.55, 1, 5]],
        [["Zellentür 8 springt auf", "Neuer Weg!"], ["inmate", 14, 0.7, 0, 0], ["swat", 5, 1.9, 1, 4], ["inmate", 10, 0.7, 2, 17]],
        ["Von allen Seiten", ["crawler", 16, 0.4, 0, 0], ["inmate", 12, 0.7, 1, 3], ["bloater", 4, 2.2, 2, 8]],
        ["Aufstand", ["inmate", 20, 0.5, 2, 0], ["swat", 8, 1.6, 0, 5]],
        ["Wachablösung", ["swat", 8, 1.6, 0, 0], ["swat", 5, 1.8, 1, 4], ["runner", 14, 0.5, 2, 8]],
        ["Der letzte Trakt", ["inmate", 18, 0.5, 0, 0], ["bloater", 6, 1.9, 1, 4], ["inmate", 12, 0.6, 2, 9]],
        ["FINALE: DER RIOT-WÄRTER", ["inmate", 16, 0.55, 1, 0], ["swat", 7, 1.6, 0, 5], ["mini_riot", 1, 1, 0, 12], ["inmate", 12, 0.55, 2, 12], ["mini_riot", 1, 1, 1, 22]],
      ]),
    },
    {
      id: "wallcity", place: 8, theme: "forest", ambience: "meadow", mapImage: "map_wallcity",
      name: "Eichenwall – Die Arena", subtitle: "Eine heile Kleinstadt mit dunklem Geheimnis",
      specialText: "In Welle 5 öffnet sich die Arena: Die Kampf-Beißer kommen links heraus und laufen über die Südstraße zum Tor.",
      maxTowerTier: 4, sanctuaryLabel: "HAUPTTOR", sanctuaryY: 380, beaconPos: { x: 54, y: 250 }, heroSpawn: { x: 840, y: 475 },
      startingScrap: 570, mapHpMult: 0.96, difficultyHpMult: { veteran: 0.84, apocalypse: 0.76 }, waveHpGrowth: 0.115, hordePathIndex: 1,
      special: { openings: [{ path: 2, wave: 5, from: "aus der Arena", alert: "🏟️ DIE ARENA IST OFFEN! Die Kampf-Beißer brechen aus!" }] },
      rawPaths: [
        points([[-24, 250], [110, 250], [230, 225], [350, 190], [500, 175], [660, 182], [790, 225], [880, 300], [985, 370], [1120, 380]]),
        points([[-20, 500], [120, 505], [260, 540], [420, 566], [600, 566], [740, 540], [840, 475], [905, 405], [985, 370], [1120, 380]]),
        // Out of the arena to the west and along the whole southern street, past the towers there
        points([[490, 385], [400, 384], [285, 388], [205, 425], [172, 480], [215, 528], [290, 547], [420, 566], [600, 566], [740, 540], [840, 475], [905, 405], [985, 370], [1120, 380]]),
      ],
      buildPads: pads("w", [[218, 325], [368, 290], [330, 450], [455, 470], [695, 290], [715, 462], [905, 205], [1020, 280], [1015, 470], [560, 652], [770, 630]]),
      lootScrap: 72,
      scavengeSpots: wrecks("w", [["Wachwagen", "police", 90, 375], ["Labor-Vorrat", "ambulance", 600, 95], ["Waffenlager", "military", 1115, 545]]),
      laneBarriers: [
        barrier("bar_wallcity", 1, "Zugewucherte Südstraße", [160, 516], 3, { debrisColor: "#6d8c46" }),
      ],
      waves: DH.DATA.makeWaves([
        ["Spaziergang im Park", ["walker", 16, 0.8, 0, 0], ["runner", 8, 0.7, 0, 9], ["swat", 3, 2.0, 0, 12], ["inmate", 8, 0.7, 0, 15]],
        ["Die Wache schießt", ["guard", 3, 2.4, 0, 0], ["walker", 14, 0.75, 0, 5], ["swat", 4, 1.9, 0, 11], ["runner", 10, 0.55, 0, 15]],
        [["Durch die Hecke", "Neuer Weg!"], ["guard", 4, 2.0, 0, 0], ["runner", 12, 0.6, 0, 6], ["inmate", 10, 0.75, 1, 17]],
        ["Patrouille", ["guard", 6, 1.8, 1, 0], ["swat", 5, 2.0, 0, 4]],
        [["Die Arena öffnet sich", "Neuer Weg!"], ["guard", 5, 1.8, 0, 0], ["walker", 14, 0.8, 2, 4]],
        ["Versuche aus dem Labor", ["bloater", 5, 2.0, 0, 0], ["bloater", 3, 2.2, 1, 3], ["crawler", 14, 0.45, 2, 8]],
        ["Straßensperre", ["guard", 8, 1.5, 0, 0], ["swat", 6, 1.8, 1, 4]],
        ["Zweite Runde", ["inmate", 14, 0.7, 2, 0], ["runner", 16, 0.5, 0, 4], ["guard", 5, 1.6, 1, 8]],
        ["Ausgangssperre", ["guard", 8, 1.4, 1, 0], ["swat", 7, 1.6, 0, 4], ["bloater", 4, 2.0, 0, 12]],
        ["Volles Haus", ["inmate", 16, 0.6, 2, 0], ["guard", 8, 1.4, 0, 3], ["runner", 14, 0.5, 1, 7]],
        ["FINALE: DER ARENA-BEISSER", ["guard", 7, 1.5, 0, 0], ["swat", 6, 1.6, 1, 3], ["mini_arena", 1, 1, 2, 11], ["walker", 14, 0.7, 2, 13], ["bloater", 4, 2.0, 0, 14]],
      ]),
    },
    {
      id: "field", place: 9, theme: "forest", ambience: "meadow", mapImage: "map_field",
      name: "Sturm auf das Außenfeld", subtitle: "Eichenwall greift das Gefängnis an",
      specialText: "In Welle 4, 7 und 10 heulen zwei Sirenen und treiben den Lärm hoch, bis dein Held sie abschaltet.",
      maxTowerTier: 4, sanctuaryLabel: "BLOCK C", sanctuaryY: 370, beaconPos: { x: 54, y: 182 }, heroSpawn: { x: 910, y: 412 },
      startingScrap: 640, mapHpMult: 1.22, difficultyHpMult: { veteran: 0.9, apocalypse: 0.82 }, waveHpGrowth: 0.115, hordePathIndex: 1,
      special: { sirens: [{ x: 400, y: 190 }, { x: 1060, y: 560 }], sirenWaves: [4, 7, 10], sirenNoise: 4.5 },
      rawPaths: [
        points([[-24, 180], [140, 190], [260, 250], [385, 300], [520, 280], [640, 212], [780, 190], [900, 240], [985, 325], [1080, 365], [1180, 370]]),
        points([[-20, 520], [130, 512], [270, 500], [420, 520], [560, 570], [700, 560], [820, 490], [910, 412], [985, 370], [1080, 365], [1180, 370]]),
      ],
      buildPads: pads("fd", [[230, 350], [355, 398], [475, 380], [600, 328], [575, 462], [700, 452], [755, 290], [860, 340], [1010, 235], [1010, 465], [700, 655]]),
      lootScrap: 77,
      scavengeSpots: wrecks("fd", [["Streifenwagen", "police", 130, 350], ["Sanitätswagen", "ambulance", 470, 170], ["Munitionskisten", "military", 950, 565]]),
      laneBarriers: [
        barrier("bar_field", 1, "Unterer Feldweg", [160, 510], 3, { debrisColor: "#8d9a4c" }),
      ],
      waves: DH.DATA.makeWaves([
        ["Vorposten", ["guard", 4, 2.2, 0, 0], ["walker", 12, 0.8, 0, 6], ["swat", 4, 1.9, 0, 11], ["runner", 12, 0.5, 0, 15]],
        ["Sie testen den Zaun", ["swat", 5, 2.0, 0, 0], ["guard", 5, 1.7, 0, 6], ["inmate", 14, 0.6, 0, 11], ["bloater", 3, 2.0, 0, 17]],
        [["Zweite Kolonne", "Neuer Weg!"], ["runner", 14, 0.55, 0, 0], ["guard", 7, 1.6, 1, 17]],
        [["Sirenen!", "📢"], ["inmate", 18, 0.6, 0, 0], ["walker", 14, 0.65, 1, 4]],
        ["Feuerschutz", ["guard", 9, 1.4, 1, 0], ["bloater", 5, 2.0, 0, 4]],
        ["Durch das Maisfeld", ["runner", 18, 0.45, 1, 0], ["swat", 7, 1.7, 0, 4]],
        [["Sie locken die Toten", "📢"], ["walker", 24, 0.45, 0, 0], ["inmate", 16, 0.6, 1, 4], ["bloater", 4, 2.0, 0, 12]],
        ["Stoßtrupp", ["guard", 10, 1.3, 0, 0], ["swat", 6, 1.7, 1, 3]],
        ["DIE KLINGE", ["guard", 8, 1.3, 1, 0], ["runner", 14, 0.5, 0, 3], ["mini_blade", 1, 1, 0, 9]],
        [["Letzte Warnung", "📢"], ["inmate", 22, 0.45, 1, 0], ["bloater", 6, 1.8, 0, 4], ["guard", 6, 1.5, 0, 12]],
        ["Alles auf den Block", ["swat", 9, 1.4, 0, 0], ["guard", 10, 1.2, 1, 3], ["runner", 14, 0.45, 0, 11]],
        ["FINALE: OBERST HARROW", ["guard", 9, 1.3, 1, 0], ["swat", 6, 1.6, 0, 3], ["colonel", 1, 1, 0, 11], ["inmate", 16, 0.55, 1, 12]],
      ]),
    },

    // ================= SEASON 4 =================
    {
      id: "market", place: 10, theme: "prison", ambience: "hall", mapImage: "map_market",
      name: "Supermarkt Mega-Kauf", subtitle: "Das Dach hält nicht mehr lange",
      specialText: "Beißer brechen durch vier Löcher im Dach. Schatten am Boden zeigen kurz vorher, wo sie landen.",
      maxTowerTier: 4, sanctuaryLabel: "LAGER", sanctuaryY: 250, beaconPos: { x: 54, y: 360 }, heroSpawn: { x: 614, y: 420 },
      startingScrap: 710, mapHpMult: 1.64, difficultyHpMult: { veteran: 0.95, apocalypse: 0.86 }, waveHpGrowth: 0.115, hordePathIndex: 1,
      special: { holes: [{ x: 380, y: 170 }, { x: 612, y: 330 }, { x: 780, y: 542 }, { x: 935, y: 370 }] },
      rawPaths: [
        points([[-24, 360], [100, 360], [205, 352], [275, 295], [300, 215], [380, 170], [500, 170], [588, 212], [612, 310], [614, 420], [665, 510], [775, 542], [885, 510], [930, 420], [942, 320], [1012, 258], [1135, 250]]),
        points([[-20, 560], [120, 562], [280, 562], [430, 560], [560, 548], [665, 520], [775, 542], [885, 510], [930, 420], [942, 320], [1012, 258], [1135, 250]]),
      ],
      buildPads: pads("m", [[176, 262], [395, 262], [500, 285], [290, 460], [420, 460], [515, 395], [708, 412], [712, 300], [835, 300], [1045, 350], [1000, 500]]),
      lootScrap: 78,
      scavengeSpots: wrecks("m", [["Wachschutz-Spind", "police", 80, 250, "wreck_locker"], ["Apotheken-Regal", "ambulance", 895, 150, "wreck_medcab"], ["Campingabteilung", "military", 1145, 350]]),
      laneBarriers: [
        barrier("bar_market", 1, "Verrammelter Notausgang", [150, 562], 3),
      ],
      waves: DH.DATA.makeWaves([
        ["Zwischen den Regalen", ["inmate", 14, 0.8, 0, 0], ["runner", 10, 0.6, 0, 9], ["swat", 5, 1.7, 0, 13], ["raider", 5, 1.6, 0, 17]],
        [["Es knackt im Dach", "🕳️ Von oben!"], ["walker", 16, 0.65, 0, 0], ["walker", 4, 1.2, 0, 8, { hole: 0 }], ["swat", 5, 1.7, 0, 11], ["runner", 10, 0.55, 0, 16]],
        [["Der Notausgang bricht", "Neuer Weg!"], ["swat", 6, 1.8, 0, 0], ["inmate", 14, 0.65, 1, 17]],
        [["Es regnet Beißer", "🕳️ Von oben!"], ["runner", 14, 0.5, 1, 0], ["walker", 6, 1.0, 0, 5, { hole: 0 }], ["walker", 6, 1.0, 0, 8, { hole: 1 }]],
        ["Fremde Plünderer", ["raider", 9, 1.4, 0, 0], ["bloater", 5, 2.0, 1, 4]],
        [["Risse überall", "🕳️ Von oben!"], ["inmate", 18, 0.5, 0, 0], ["walker", 6, 0.9, 0, 6, { hole: 1 }], ["walker", 6, 0.9, 0, 9, { hole: 2 }]],
        ["Durch die Tiefkühlung", ["swat", 9, 1.5, 1, 0], ["crawler", 22, 0.35, 0, 3]],
        [["Die Decke gibt nach", "🕳️ Von oben!"], ["runner", 18, 0.45, 0, 0], ["bloater", 2, 2.5, 0, 6, { hole: 0 }], ["bloater", 2, 2.5, 0, 9, { hole: 1 }], ["inmate", 12, 0.6, 1, 5]],
        ["Ausverkauf", ["raider", 10, 1.3, 1, 0], ["swat", 8, 1.5, 0, 3]],
        [["Kurz vor dem Einsturz", "🕳️ Von oben!"], ["inmate", 20, 0.45, 1, 0], ["walker", 8, 0.7, 0, 4, { hole: 2 }], ["walker", 5, 0.9, 0, 8, { hole: 3 }]],
        ["Letzte Kasse", ["bloater", 8, 1.6, 0, 0], ["swat", 8, 1.4, 1, 4], ["runner", 16, 0.45, 0, 10]],
        [["FINALE: DER DACHSTÜRZER", "🕳️ Von oben!"], ["inmate", 18, 0.5, 1, 0], ["swat", 7, 1.5, 0, 4], ["mini_roof", 1, 1, 0, 11, { hole: 0 }], ["mini_roof", 1, 1, 0, 20, { hole: 1 }], ["walker", 8, 0.8, 0, 13, { hole: 2 }]],
      ]),
    },
    {
      id: "railyard", place: 12, theme: "highway", ambience: "yard", mapImage: "map_railyard",
      name: "Endstation – Güterbahnhof", subtitle: "Am Ende aller Gleise wartet eine Falle",
      specialText: "Ab Welle 3 schießen Scharfschützen von den Waggons. Ein Wachturm in Reichweite zwingt sie in Deckung. Lautsprecher halten den Lärm oben.",
      maxTowerTier: 4, sanctuaryLabel: "BAHNHOF", sanctuaryY: 330, beaconPos: { x: 54, y: 420 }, heroSpawn: { x: 778, y: 320 },
      startingScrap: 880, mapHpMult: 1.66, difficultyHpMult: { veteran: 0.8, apocalypse: 0.68 }, waveHpGrowth: 0.115, hordePathIndex: 1,
      special: {
        snipers: [{ x: 171, y: 548 }, { x: 751, y: 614 }, { x: 1106, y: 537 }],
        sniperWave: 3, sniperRange: 340, sniperDamage: 34, sniperCooldown: 5.5, speakerNoise: 1,
      },
      rawPaths: [
        points([[-24, 420], [120, 410], [240, 355], [330, 268], [440, 202], [590, 190], [715, 232], [778, 320], [855, 398], [960, 418], [1060, 372], [1150, 330]]),
        points([[610, 740], [610, 645], [650, 545], [740, 468], [855, 398], [960, 418], [1060, 372], [1150, 330]]),
      ],
      buildPads: pads("r", [[215, 470], [172, 292], [365, 365], [455, 295], [580, 285], [680, 330], [640, 430], [895, 300], [1000, 310], [800, 560], [960, 520]]),
      lootScrap: 87,
      scavengeSpots: wrecks("r", [["Bahnpolizei-Wagen", "police", 318, 445], ["Lazarettwagen", "ambulance", 500, 500], ["Waffenwaggon", "military", 1196, 462]]),
      laneBarriers: [
        barrier("bar_railyard", 1, "Zugestelltes Südtor", [612, 640], 3, { breacherType: "sick" }),
      ],
      waves: DH.DATA.makeWaves([
        ["Den Gleisen nach", ["sick", 14, 0.8, 0, 0], ["runner", 12, 0.55, 0, 9], ["swat", 6, 1.6, 0, 13], ["inmate", 12, 0.6, 0, 16]],
        ["Empfangskomitee", ["tracker", 4, 2.1, 0, 0], ["walker", 18, 0.6, 0, 5], ["swat", 6, 1.6, 0, 12], ["bloater", 4, 1.9, 0, 17]],
        [["Das Südtor fällt", "🎯 Scharfschützen!"], ["swat", 7, 1.7, 0, 0], ["tracker", 6, 1.7, 1, 17]],
        ["Lautsprecher locken", ["inmate", 20, 0.5, 0, 0], ["sick", 14, 0.65, 1, 4]],
        ["Jagdtrupp", ["tracker", 9, 1.4, 1, 0], ["bloater", 6, 1.8, 0, 4]],
        ["Waggon C", ["swat", 10, 1.4, 0, 0], ["runner", 18, 0.42, 1, 4]],
        ["Fieber", ["sick", 24, 0.45, 0, 0], ["bloater", 6, 1.8, 1, 4]],
        ["Kreuzfeuer", ["tracker", 9, 1.3, 0, 0], ["tracker", 7, 1.4, 1, 3], ["crawler", 18, 0.38, 0, 8]],
        ["Alte Bekannte", ["guard", 10, 1.3, 1, 0], ["inmate", 20, 0.45, 0, 3], ["mini_riot", 1, 1, 0, 12]],
        ["Nachtschicht", ["swat", 11, 1.3, 1, 0], ["sick", 20, 0.45, 0, 4]],
        ["Treibjagd", ["tracker", 12, 1.15, 0, 0], ["runner", 22, 0.38, 1, 4], ["bloater", 5, 1.8, 0, 12]],
        ["Aus der Arena verkauft", ["mini_arena", 1, 1, 1, 0], ["inmate", 22, 0.42, 0, 2], ["tracker", 8, 1.3, 1, 8]],
        ["Vor dem letzten Halt", ["swat", 12, 1.2, 0, 0], ["tracker", 10, 1.2, 1, 3], ["sick", 18, 0.45, 0, 11]],
        ["FINALE: DER WEICHENSTELLER", ["tracker", 9, 1.3, 1, 0], ["swat", 8, 1.4, 0, 3], ["bloater", 5, 1.9, 1, 9], ["switchman", 1, 1, 0, 13], ["sick", 18, 0.5, 1, 15]],
      ]),
    },
  ];

  NEW_LEVELS.forEach(function (level) { DH.DATA.LEVELS[level.id] = Object.assign({ scenery: [], laneBarriers: [] }, level); });

  // The campaign follows the places on the world map
  DH.DATA.LEVEL_ORDER = Object.keys(DH.DATA.LEVELS).sort(function (a, b) {
    return DH.DATA.LEVELS[a].place - DH.DATA.LEVELS[b].place;
  });
  DH.DATA.LEVEL_ORDER.forEach(function (lid, i) { DH.DATA.LEVELS[lid].index = i + 1; });
})(window.Deadhold);
