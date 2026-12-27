// 4 Playable Walking Dead Heroes: Rick Grimes, Daryl Dixon (+ Dog), Michonne, Negan (+ Lucille)
(function (DH) {
  DH.DATA.HERO_ORDER = ["rick", "daryl", "michonne", "negan"];

  DH.DATA.HEROES = {
    rick: {
      id: "rick",
      name: "Rick Grimes",
      title: "Der Sheriff / Anführer",
      role: "Allrounder & Aura-Buffer",
      portrait: "assets/portrait_rick.webp",
      accentColor: "#e29b2e",
      maxLevel: 10,

      baseHp: 290,
      hpPerLevel: 24,
      baseArmor: 0.16,
      armorPerLevel: 0.018,
      moveSpeed: 124,

      meleeDamage: 18,
      meleeDmgPerLevel: 2.8,
      meleeRate: 0.92,
      cleaveEveryNth: 3,
      cleaveRadius: 46,

      hasRanged: true,
      rangedWeaponName: "Colt Python",
      meleeWeaponName: "Rote-Griff-Machete",
      meleeStanceLabel: "🔪 MACHETE!",
      rangedStanceLabel: "🔫 COLT PYTHON",
      rangedSprite: "hero_rick",
      meleeSprite: "hero_rick_melee",
      rangedDamage: 18,
      rangedDmgPerLevel: 2.8,
      rangedRate: 1.24,
      rangedRange: 168,
      rangedNoise: 1.6,
      rangedStyle: "revolver",

      autoSkillName: "Colt-Python-Kopfschuss",
      autoSkillCooldown: 9.5,
      headshotMultiplier: 2.3,
      headshotExecThreshold: 0.38,

      hasAura: true,
      auraRadius: 152,
      auraRadiusPerLevel: 7,
      auraAttackSpeedBonus: 0.16,

      ultimateName: "HOLD THE LINE!",
      ultimateIcon: "🤠",
      ultimateCooldown: 34,
      ultimateBuff: { damageTaken: 0.5 },
      ultimateDesc: "Heilt Rick & nahe Verteidiger (+45% HP), 50% Schadensreduktion (5,5s) & 6 Revolver-Schnellschüsse!",

      scavengeTimeBase: 4.2,
      scavengeSpeedMult: 1.35,
      scavengeScrapMult: 1.15,
      respawnTime: 16,
      regenPerSec: 18,

      summary: "Colt Python + Rote-Griff-Machete. Seine Anführer-Aura stärkt Türme & verhindert Barrikaden-Infektion.",
      skills: [
        { id: "rick_gun", stat: "rangedDamage", perRank: 0.25, name: "Colt-Kaliber", icon: "🔫", maxRank: 3, statBadge: "+25% Revolver-Schaden", desc: "Erhöht Ricks Revolver-Schaden pro Stufe spürbar um +25%." },
        { id: "rick_blade", stat: "meleeDamage", perRank: 0.3, name: "Macheten-Wucht", icon: "🔪", maxRank: 3, statBadge: "+30% Nahkampf-Schaden", desc: "Erhöht Ricks Macheten-Schaden pro Stufe massiv um +30%." },
        { id: "rick_aura", stat: "auraSpeed", perRank: 0.1, name: "Anführer-Drill", icon: "⭐", maxRank: 3, statBadge: "+10% Turm-Feuerrate", desc: "Türme in Ricks Aura feuern pro Stufe +10% schneller." },
        { id: "rick_hp", stat: "maxHp", perRank: 90, name: "Überlebenswille", icon: "❤️", maxRank: 3, statBadge: "+90 Max-Leben", desc: "Erhöht Ricks maximales Leben pro Stufe um +90 HP." },
      ],
      quotes: {
        move: ["Los geht's!", "Ich übernehme die Flanke.", "Bleibt dicht zusammen!", "Position halten."],
        skill: ["KOPFSCHUSS!", "Direkt zwischen die Augen!", "Bleib liegen!"],
        ultimate: ["HOLD THE LINE!", "WIR SIND THE WALKING DEAD!", "KEINEN SCHRITT ZURÜCK!"],
        scavenge: ["Gute Vorräte!", "Alles mitnehmen!", "Das rettet uns heute."],
        levelUp: ["Wir werden stärker!", "Aufgerüstet!"],
        horde: ["Verdammt – der Lärm lockt eine Herde an!"],
      },
    },

    daryl: {
      id: "daryl",
      name: "Daryl Dixon",
      title: "Lautloser Fährtenleser",
      role: "Fernkampf-Jäger + Hund Dog",
      portrait: "assets/portrait_daryl.webp",
      accentColor: "#7ab855",
      maxLevel: 10,

      baseHp: 280,
      hpPerLevel: 24,
      baseArmor: 0.14,
      armorPerLevel: 0.018,
      moveSpeed: 138,

      meleeDamage: 18,
      meleeDmgPerLevel: 3,
      meleeRate: 0.80,
      cleaveEveryNth: 3,
      cleaveRadius: 40,

      hasRanged: true,
      rangedWeaponName: "Jagd-Armbrust",
      meleeWeaponName: "Bowie-Jagdmesser",
      meleeStanceLabel: "🗡️ MESSER!",
      rangedStanceLabel: "🏹 ARMBRUST",
      rangedSprite: "hero_daryl",
      meleeSprite: "hero_daryl_melee",
      rangedDamage: 24,
      rangedDmgPerLevel: 3.6,
      rangedRate: 1.02,
      rangedRange: 230,
      rangedNoise: 0, // 100% LAUTLOS!
      rangedStyle: "bolt",
      rangedSlow: 0.22,
      rangedBleedDps: 8,

      hasCompanionDog: true, // Spawns Dog companion!
      dogHp: 145,
      dogDamage: 13,
      dogRespawn: 12,

      autoSkillName: "Gift-Bolzen",
      autoSkillCooldown: 7.5,

      hasAura: false,
      bonusScrapOnKill: 4,

      ultimateName: "SPRENG-BOLZEN!",
      ultimateIcon: "🏹",
      ultimateCooldown: 32,
      ultimateDesc: "Feuert 3 explosive Sprengbolzen auf die stärksten Beißer in Reichweite (massiver AoE + Stun)!",

      scavengeTimeBase: 4.0,
      scavengeSpeedMult: 1.45,
      scavengeScrapMult: 1.32,
      respawnTime: 15,
      regenPerSec: 17,

      summary: "Jagd-Armbrust (0 Lärm) & Bowie-Jagdmesser im Nahkampf + Schäferhund 'Dog'. Findet +32% mehr Plünder-Schrott!",
      skills: [
        { id: "daryl_bow", stat: "rangedDamage", perRank: 0.25, name: "Jagd-Bolzen", icon: "🏹", maxRank: 3, statBadge: "+25% Bolzen-Schaden", desc: "Erhöht Daryls Armbrust-Schaden pro Stufe spürbar um +25%." },
        { id: "daryl_dog", stat: "dogDamage", perRank: 0.45, name: "Kampfhund 'Dog'", icon: "🐕", maxRank: 3, statBadge: "+45% Dog-Schaden", desc: "Daryls treuer Hund beißt pro Stufe +45% härter zu." },
        { id: "daryl_range", stat: "range", perRank: 35, name: "Adlerauge", icon: "🎯", maxRank: 3, statBadge: "+35px Reichweite", desc: "Erhöht Daryls Schussreichweite pro Stufe um +35px." },
        { id: "daryl_loot", stat: "loot", perRank: 0.25, name: "Plünder-Instinkt", icon: "⚙️", maxRank: 3, statBadge: "+25% Plünder-Schrott", desc: "Bringt pro Stufe +25% mehr Schrott aus jedem Wrack." },
      ],
      quotes: {
        move: ["Bin unterwegs.", "Spur ist noch frisch.", "Komm, Dog!", "Leise bleiben."],
        skill: ["Direkt ins Ziel.", "Giftbolzen sitzt!", "Kein Mucks."],
        ultimate: ["FEUER FREI!", "BOMBEN-BOLZEN!", "JAGDSAISON!"],
        scavenge: ["Jackpot.", "Gutes Zeug gefunden.", "Nehm ich mit."],
        levelUp: ["Bereit für mehr.", "Schärfer denn je."],
        horde: ["Herde im Anmarsch – bleibt ruhig!"],
      },
    },

    michonne: {
      id: "michonne",
      name: "Michonne",
      title: "Katana-Kriegerin",
      role: "Hochmobiler Nahkampf-DPS",
      portrait: "assets/portrait_michonne.webp",
      accentColor: "#c95b7e",
      maxLevel: 10,

      baseHp: 305,
      hpPerLevel: 26,
      baseArmor: 0.16,
      armorPerLevel: 0.018,
      dodge: 0.28,
      moveSpeed: 164, // Extrem schnell zu Fuß!

      meleeDamage: 29,
      meleeDmgPerLevel: 4.5,
      meleeRate: 0.68, // Blitzschnelles Katana!
      cleaveEveryNth: 1, // JEDER Hieb trifft bis zu 2 Beißer!
      cleaveRadius: 48,
      cleaveTargets: 2,
      cleaveDamageMult: 1.1,
      engageRange: 90,

      hasRanged: false,
      rangedWeaponName: null,
      meleeWeaponName: "Katana",
      rangedSprite: "hero_michonne",
      meleeSprite: "hero_michonne",
      rangedRange: 0,
      rangedNoise: 0, // Komplett lautlos!

      autoSkillName: "Katana-Wirbelhieb",
      autoSkillCooldown: 6.8,

      hasAura: false,
      stealthScavenge: true,

      ultimateName: "KLINGENSTURM!",
      ultimateIcon: "⚔️",
      ultimateCooldown: 30,
      ultimateBuff: { dodge: 0.8, moveSpeed: 1.35, attackSpeed: 2, armorPierce: 1 },
      ultimateDesc: "5,5s lang 80% Ausweichen, doppeltes Katana-Tempo & 100% Rüstungsdurchschlag + Wirbel-Schlag!",

      scavengeTimeBase: 3.8,
      scavengeSpeedMult: 1.35,
      scavengeScrapMult: 1.15,
      respawnTime: 14,
      regenPerSec: 22,

      summary: "Blitzschnelles Katana (0 Lärm, Flächenhiebe, 28% Ausweichen) & rasendes Lauftempo zum schnellen Flanken-Wechsel.",
      skills: [
        { id: "mich_blade", stat: "meleeDamage", perRank: 0.28, name: "Katana-Schärfe", icon: "⚔️", maxRank: 3, statBadge: "+28% Katana-Schaden", desc: "Erhöht Michonnes Katana-Schaden pro Stufe um +28%." },
        { id: "mich_dodge", stat: "dodge", perRank: 0.1, name: "Kampf-Reflexe", icon: "💨", maxRank: 3, statBadge: "+10% Ausweichen", desc: "Erhöht Michonnes Ausweich-Chance im Nahkampf um +10%." },
        { id: "mich_step", stat: "moveSpeed", perRank: 25, name: "Schattenlauf", icon: "👟", maxRank: 3, statBadge: "+25 Lauftempo", desc: "Michonne flitzt pro Stufe +25 schneller zwischen Flanken." },
        { id: "mich_ult", stat: "ultimateCooldown", perRank: 6, name: "Klingen-Fokus", icon: "⚡", maxRank: 3, statBadge: "-6s Ultimate-CD", desc: "Verkürzt Klingensturm-Cooldown pro Stufe um volle 6 Sekunden." },
      ],
      quotes: {
        move: ["Ich erledige das.", "Schnell & lautlos.", "Aus dem Weg.", "Kein Problem."],
        skill: ["SCHNITT!", "Zu langsam.", "Erledigt."],
        ultimate: ["KLINGENSTURM!", "KEIN ENTKOMMEN!", "NIEMAND KOMMT VORBEI!"],
        scavenge: ["Gesichert.", "Nützliche Beute.", "Weiter geht's."],
        levelUp: ["Die Klinge wird schärfer.", "Stärker."],
        horde: ["Lass sie ruhig kommen."],
      },
    },

    negan: {
      id: "negan",
      name: "Negan",
      title: "Anführer der Saviors",
      role: "Heavy Bruiser & Stun-Tank",
      portrait: "assets/portrait_negan.webp",
      accentColor: "#d63b30",
      maxLevel: 10,

      baseHp: 410, // Höchste HP!
      hpPerLevel: 36,
      baseArmor: 0.28,
      armorPerLevel: 0.024,
      moveSpeed: 114,

      meleeDamage: 32,
      meleeDmgPerLevel: 5,
      meleeRate: 1.12,
      cleaveEveryNth: 2, // Jeder 2. Lucille-Schwung ist ein Flächen-Schlag!
      cleaveRadius: 52,
      engageRange: 90,
      armorShredOnHit: 0.15,

      hasRanged: true,
      rangedWeaponName: "Savior-Pistole",
      meleeWeaponName: "Lucille",
      meleeStanceLabel: "🏏 LUCILLE!",
      rangedStanceLabel: "🔫 PISTOLE",
      prefersMelee: true,
      meleeSound: "baseball",
      rangedSprite: "hero_negan_ranged",
      meleeSprite: "hero_negan",
      rangedDamage: 20,
      rangedDmgPerLevel: 3,
      rangedRate: 1.38,
      rangedRange: 128,
      rangedNoise: 2.2,
      rangedStyle: "revolver",

      autoSkillName: "Lucille-Homerun",
      autoSkillCooldown: 8.0,

      hasIntimidateAura: true, // Reduziert Rüstung & Tempo naher Beißer!
      auraRadius: 140,
      auraRadiusPerLevel: 5,

      ultimateName: "LUCILLE SMASH!",
      ultimateIcon: "🏏",
      ultimateCooldown: 35,
      ultimateDesc: "'Eeny, Meeny, Miny, Moe!' – Massiver AoE-Schlag mit 2,5s Betäubung, Rüstungsbruch & Bonus-Schrott!",

      scavengeTimeBase: 4.4,
      scavengeSpeedMult: 1.15,
      scavengeScrapMult: 1.25,
      respawnTime: 18,
      regenPerSec: 22,

      summary: "Mit 'Lucille' unaufhaltsamer Front-Tank: bricht Rüstung, betäubt Horden & schüchtert Beißer ein!",
      skills: [
        { id: "neg_bat", stat: "meleeDamage", perRank: 0.3, name: "Lucille-Wucht", icon: "🏏", maxRank: 3, statBadge: "+30% Nahkampf-Schaden", desc: "Erhöht Negans Schläger-Schaden pro Stufe massiv um +30%." },
        { id: "neg_armor", stat: "armor", perRank: 0.1, name: "Leder-Panzer", icon: "🛡️", maxRank: 3, statBadge: "+10% Rüstung", desc: "Reduziert erlittenen Schaden pro Stufe um weitere +10%." },
        { id: "neg_tank", stat: "maxHp", perRank: 110, name: "I Am Negan", icon: "❤️", maxRank: 3, statBadge: "+110 Max-Leben", desc: "Erhöht Negans maximales Leben pro Stufe um +110 HP." },
        { id: "neg_stun", stat: "stunTime", perRank: 1, name: "Schock-Wucht", icon: "💫", maxRank: 3, statBadge: "+1,0s Betäubung", desc: "Lucille-Homerun & Smash betäuben pro Stufe +1,0s länger." },
      ],
      quotes: {
        move: ["Lucille ist durstig!", "Na los, zeigt was ihr könnt.", "Ich bin Negan.", "Zeit für Ordnung."],
        skill: ["HOMERUN!", "BÄM! Voll auf die Zwölf!", "Lucille lässt grüßen!"],
        ultimate: ["EENY, MEENY, MINY, MOE!", "LUCILLE HAT HUNGER!", "ZEIT FÜR EINE LEKTION!"],
        scavenge: ["Die Hälfte gehört mir – ach was, ALLES!", "Netter Tribut!"],
        levelUp: ["Oh yeah – das wird spaßig!", "Noch härter!"],
        horde: ["Haha! Das wird eine richtige Party!"],
      },
    },
  };

  // Backwards-compatible alias for Rick
  DH.DATA.HERO_RICK = DH.DATA.HEROES.rick;

  /** Sum of all learned skill ranks that improve one stat (see "stat"/"perRank" in the skill lists above). */
  DH.DATA.heroSkillBonus = function (cfg, ranks, stat) {
    let sum = 0;
    (cfg.skills || []).forEach(function (sk) {
      if (sk.stat === stat) sum += Math.min(sk.maxRank, (ranks && ranks[sk.id]) || 0) * sk.perRank;
    });
    return sum;
  };

  DH.DATA.heroXpForLevel = function (level) {
    return Math.round(460 * Math.pow(1.52, level - 1));
  };
})(window.Deadhold);
