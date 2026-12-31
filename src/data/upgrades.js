// Streamlined Single-Attribute Global Camp Upgrades ("Werkstatt") — 1 Bold Noticeable Stat per Pillar!
(function (DH) {
  const PER_RANK = 0.10;

  function percent(r) { return "+" + Math.round(r * PER_RANK * 100) + " %"; }

  /** One line of the comparison: a tower with the value it really has at this upgrade level. */
  function tower(id, field) {
    const def = DH.DATA.TOWERS[id];
    return { label: def.name, towerId: id, value: function (r) { return Math.round(def[field] * (1 + r * PER_RANK)); } };
  }

  DH.DATA.UPGRADE_PILLARS = [
    {
      id: "up_wt", name: "Wachturm-Kaliber", icon: "🎯", maxRank: 3, costs: [1, 2, 3],
      desc: "Mehr Schaden pro Schuss für Wachtürme, Armbrüste und Scharfschützen.",
      total: percent,
      examples: [tower("watchtower_1", "damage"), tower("crossbow_nest", "damage"), tower("sniper_nest", "damage")],
    },
    {
      id: "up_bar", name: "Barrikaden-Stahl", icon: "🛡️", maxRank: 3, costs: [1, 2, 3],
      desc: "Mehr Leben für jeden Kämpfer an den Barrikaden.",
      total: percent,
      examples: [tower("barricade_1", "soldierHp"), tower("barricade_2", "soldierHp"), tower("barricade_3", "soldierHp")],
      extras: { 2: "Gefallene Kämpfer verwandeln sich nicht mehr." },
    },
    {
      id: "up_chem", name: "Brand- & Gift-Mix", icon: "🔥", maxRank: 3, costs: [1, 2, 3],
      desc: "Mehr Schaden für Feuer, Säure, Fallen und Strom, auch über Zeit.",
      total: percent,
      examples: [tower("chem_1", "damage"), tower("flamethrower", "damage"), tower("tesla_coil", "damage")],
    },
    {
      id: "up_art", name: "Sprengkraft", icon: "💥", maxRank: 3, costs: [1, 2, 3],
      desc: "Mehr Schaden pro Treffer für Geschütze, Miniguns und Rohrmörser.",
      total: percent,
      examples: [tower("artillery_1", "damage"), tower("minigun_nest", "damage"), tower("pipe_mortar", "damage")],
    },
    {
      id: "up_scouts", name: "Späher-Ausbildung", icon: "🪓", maxRank: 3, costs: [1, 2, 3],
      desc: "Mehr Leben für die beiden Späher, die du mit Taste 2 rufst.",
      total: percent,
      examples: [{ label: "Leben je Späher", value: function (r) { return Math.round(DH.DATA.GLOBAL_SKILLS.scouts.hp * (1 + r * PER_RANK)); } }],
    },
    {
      id: "up_napalm", name: "Napalm-Bereitschaft", icon: "✈️", maxRank: 3, costs: [1, 2, 3],
      desc: "Der Napalm-Schlag (Taste 3) ist schneller wieder bereit.",
      total: function (r) { return "−" + r * 5 + " s"; },
      examples: [{ label: "Wieder bereit nach", value: function (r) { return DH.DATA.GLOBAL_SKILLS.napalm.cooldown - r * 5 + " s"; } }],
    },
  ];

  // Legacy alias kept for compatibility
  DH.DATA.UPGRADE_BRANCHES = DH.DATA.UPGRADE_PILLARS;

  DH.DATA.DIFFICULTY_ORDER = ["easy", "normal", "veteran", "apocalypse"];

  DH.DATA.DIFFICULTIES = {
    easy: {
      id: "easy",
      name: "ÜBERLEBENDER",
      tag: "Leicht",
      icon: "🌿",
      lives: 24,
      hpMult: 0.78,
      speedMult: 0.92,
      noiseMult: 0.65,
      startScrapBonus: 55,
    },
    normal: {
      id: "normal",
      name: "NORMAL",
      tag: "Standard",
      icon: "⚔️",
      lives: 18,
      hpMult: 1.0,
      speedMult: 1.0,
      noiseMult: 1.0,
      startScrapBonus: 0,
    },
    veteran: {
      id: "veteran",
      name: "VETERAN",
      tag: "Schwer",
      icon: "🔥",
      lives: 12,
      hpMult: 1.30,
      speedMult: 1.05,
      noiseMult: 1.15,
      startScrapBonus: -15,
      medal: "Medaille 🔥 auf der Weltkarte",
    },
    apocalypse: {
      id: "apocalypse",
      name: "APOKALYPSE",
      tag: "Alptraum",
      icon: "💀",
      lives: 8,
      hpMult: 1.62,
      speedMult: 1.10,
      noiseMult: 1.28,
      startScrapBonus: -25,
      medal: "Medaille 💀 auf der Weltkarte",
    },
  };

  function percent(mult) {
    const p = Math.round((mult - 1) * 100);
    return (p > 0 ? "+" : p < 0 ? "−" : "±") + Math.abs(p) + " %";
  }

  /** What a difficulty changes on this map, compared with NORMAL. "good" is how it is for the player: 1, 0 or -1. */
  DH.DATA.difficultyEffects = function (level, id) {
    const d = DH.DATA.DIFFICULTIES[id];
    const normal = DH.DATA.DIFFICULTIES.normal;
    const hp = d.hpMult * ((level.difficultyHpMult && level.difficultyHpMult[id]) || 1);
    const scrap = d.startScrapBonus;
    return [
      { label: "Deine Leben", value: String(d.lives), good: Math.sign(d.lives - normal.lives) },
      { label: "Gegner-Leben", value: percent(hp), good: Math.sign(1 - hp) },
      { label: "Gegner-Tempo", value: percent(d.speedMult), good: Math.sign(1 - d.speedMult) },
      { label: "Lärm", value: percent(d.noiseMult), good: Math.sign(1 - d.noiseMult) },
      { label: "Startschrott", value: String(level.startingScrap + scrap), good: Math.sign(scrap) },
    ];
  };

  DH.DATA.GLOBAL_SKILLS = {
    scouts: {
      id: "scouts",
      name: "Späher-Trupp",
      hotkey: "2",
      cooldown: 18,
      duration: 22,
      count: 2,
      hp: 118,
      damage: 14,
      attackRate: 0.9,
      armor: 0.16,
      desc: "Ruft 2 temporäre Miliz-Kämpfer an einer beliebigen Straßenstelle (lautlos).",
    },
    napalm: {
      id: "napalm",
      name: "Napalm-Schlag",
      hotkey: "3",
      cooldown: 60,
      radius: 112,
      impactDamage: 170,
      burnDps: 18,
      burnDuration: 5,
      noise: 18,
      desc: "Ein Jet wirft Brandbomben ab, danach brennt der Boden. Erzeugt +18 Lärm!",
    },
  };
})(window.Deadhold);
