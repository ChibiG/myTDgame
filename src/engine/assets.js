// Image Asset Preloader (12 Maps + Transparent Sprites incl. Tier-3 Upgrades, Pickup, Damage/Death + 4 UI Icons)
(function (DH) {
  const images = {};
  let ready = false;

  const MANIFEST = {
    // Hand-Painted Battle Maps
    map_highway: "assets/maps/map_highway.webp",
    map_atlanta: "assets/maps/map_atlanta.webp",
    map_quarry: "assets/maps/map_quarry.webp",
    map_lab: "assets/maps/map_lab.webp",
    map_town: "assets/maps/map_town.webp",
    map_cells: "assets/maps/map_cells.webp",
    map_wallcity: "assets/maps/map_wallcity.webp",
    map_field: "assets/maps/map_field.webp",
    map_market: "assets/maps/map_market.webp",
    map_railyard: "assets/maps/map_railyard.webp",
    world_map: "assets/maps/world_map.webp",
    map_farm: "assets/maps/map_farm.webp",
    map_prison: "assets/maps/map_prison.webp",

    // 15 Towers + 5 Tier-2 Fortified Upgrades + 5 Heavy Tier-3 Upgrades + Concrete Pad
    tower_watchtower: "assets/sprites/tower_watchtower.webp",
    tower_watchtower_2: "assets/sprites/tower_watchtower_2.webp",
    tower_watchtower_3: "assets/sprites/tower_watchtower_3.webp",
    tower_crossbow: "assets/sprites/tower_crossbow.webp",
    tower_sniper: "assets/sprites/tower_sniper.webp",
    tower_barricade: "assets/sprites/tower_barricade.webp",
    tower_barricade_2: "assets/sprites/tower_barricade_2.webp",
    tower_barricade_3: "assets/sprites/tower_barricade_3.webp",
    tower_riot: "assets/sprites/tower_riot.webp",
    tower_scav: "assets/sprites/tower_scav.webp",
    tower_chem: "assets/sprites/tower_chem.webp",
    tower_chem_2: "assets/sprites/tower_chem_2.webp",
    tower_chem_3: "assets/sprites/tower_chem_3.webp",
    tower_flamethrower: "assets/sprites/tower_flamethrower.webp",
    tower_acid: "assets/sprites/tower_acid.webp",
    tower_artillery: "assets/sprites/tower_artillery.webp",
    tower_artillery_2: "assets/sprites/tower_artillery_2.webp",
    tower_artillery_3: "assets/sprites/tower_artillery_3.webp",
    tower_minigun: "assets/sprites/tower_minigun.webp",
    tower_mortar: "assets/sprites/tower_mortar.webp",
    tower_traps: "assets/sprites/tower_traps.webp",
    tower_traps_2: "assets/sprites/tower_traps_2.webp",
    tower_traps_3: "assets/sprites/tower_traps_3.webp",
    tower_tesla: "assets/sprites/tower_tesla.webp",
    tower_decoy: "assets/sprites/tower_decoy.webp",
    build_pad: "assets/sprites/build_pad.webp",

    // 4 Heroes (+ Melee/Ranged Weapon Stances!) + 4 Allies + Reinforcement Pickup + Props
    hero_rick: "assets/sprites/hero_rick.webp",
    hero_rick_melee: "assets/sprites/hero_rick_melee.webp",
    hero_daryl: "assets/sprites/hero_daryl.webp",
    hero_daryl_melee: "assets/sprites/hero_daryl_melee.webp",
    hero_michonne: "assets/sprites/hero_michonne.webp",
    hero_negan: "assets/sprites/hero_negan.webp",
    hero_negan_ranged: "assets/sprites/hero_negan_ranged.webp",
    ally_militia: "assets/sprites/ally_militia.webp",
    ally_militia_2: "assets/sprites/ally_militia_2.webp",
    ally_militia_3: "assets/sprites/ally_militia_3.webp",
    ally_scout_vet: "assets/sprites/ally_scout_vet.webp",
    ally_riot: "assets/sprites/ally_riot.webp",
    ally_scav: "assets/sprites/ally_scav.webp",
    ally_dog: "assets/sprites/ally_dog.webp",
    ally_pickup: "assets/sprites/ally_pickup.webp",
    ally_motorbike: "assets/sprites/ally_motorbike.webp",
    ally_helicopter: "assets/sprites/ally_helicopter.webp",
    ally_rider: "assets/sprites/ally_rider.webp",
    ally_rider_vet: "assets/sprites/ally_rider_vet.webp",
    ally_horse_0: "assets/sprites/ally_horse_0.webp",
    ally_horse_1: "assets/sprites/ally_horse_1.webp",
    ally_horse_2: "assets/sprites/ally_horse_2.webp",
    ally_horse_3: "assets/sprites/ally_horse_3.webp",
    ally_horse_4: "assets/sprites/ally_horse_4.webp",
    ally_horse_5: "assets/sprites/ally_horse_5.webp",
    ally_horse_6: "assets/sprites/ally_horse_6.webp",
    ally_horse_7: "assets/sprites/ally_horse_7.webp",
    prop_toolbox: "assets/sprites/prop_toolbox.webp",
    prop_satchel: "assets/sprites/prop_satchel.webp",
    prop_firstaid: "assets/sprites/prop_firstaid.webp",
    zone_wire: "assets/sprites/zone_wire.webp",
    zone_wire_2: "assets/sprites/zone_wire_2.webp",
    zone_wire_elec: "assets/sprites/zone_wire_elec.webp",
    zone_nails: "assets/sprites/zone_nails.webp",

    // Rubble as cover for shooters
    barrier_rubble: "assets/sprites/barrier_rubble.webp",

    // Core Enemies + 3 Progressive Damage Stages + Death Poses
    enemy_walker: "assets/sprites/enemy_walker.webp",
    enemy_walker_d1: "assets/sprites/enemy_walker_d1.webp",
    enemy_walker_d2: "assets/sprites/enemy_walker_d2.webp",
    enemy_walker_d3: "assets/sprites/enemy_walker_d3.webp",
    enemy_walker_dead: "assets/sprites/enemy_walker_dead.webp",

    enemy_runner: "assets/sprites/enemy_runner.webp",
    enemy_runner_d1: "assets/sprites/enemy_runner_d1.webp",
    enemy_runner_d2: "assets/sprites/enemy_runner_d2.webp",
    enemy_runner_d3: "assets/sprites/enemy_runner_d3.webp",
    enemy_runner_dead: "assets/sprites/enemy_runner_dead.webp",

    enemy_swat: "assets/sprites/enemy_swat.webp",
    enemy_swat_d1: "assets/sprites/enemy_swat_d1.webp",
    enemy_swat_d2: "assets/sprites/enemy_swat_d2.webp",
    enemy_swat_d3: "assets/sprites/enemy_swat_d3.webp",
    enemy_swat_dead: "assets/sprites/enemy_swat_dead.webp",

    enemy_bloater: "assets/sprites/enemy_bloater.webp",
    enemy_raider: "assets/sprites/enemy_raider.webp",
    enemy_whisperer: "assets/sprites/enemy_whisperer.webp",
    boss_juggernaut: "assets/sprites/boss_juggernaut.webp",
    boss_alpha: "assets/sprites/boss_alpha.webp",
    boss_tank: "assets/sprites/boss_tank.webp",

    // Enemies, minibosses and bosses of the season maps
    enemy_inmate: "assets/sprites/enemy_inmate.webp",
    enemy_inmate_d1: "assets/sprites/enemy_inmate_d1.webp",
    enemy_inmate_d2: "assets/sprites/enemy_inmate_d2.webp",
    enemy_inmate_d3: "assets/sprites/enemy_inmate_d3.webp",
    enemy_inmate_dead: "assets/sprites/enemy_inmate_dead.webp",
    enemy_sick: "assets/sprites/enemy_sick.webp",
    enemy_sick_d1: "assets/sprites/enemy_sick_d1.webp",
    enemy_sick_d2: "assets/sprites/enemy_sick_d2.webp",
    enemy_sick_d3: "assets/sprites/enemy_sick_d3.webp",
    enemy_sick_dead: "assets/sprites/enemy_sick_dead.webp",
    enemy_guard: "assets/sprites/enemy_guard.webp",
    enemy_tracker: "assets/sprites/enemy_tracker.webp",
    mini_tanker: "assets/sprites/mini_tanker.webp",
    mini_colossus: "assets/sprites/mini_colossus.webp",
    mini_trucker: "assets/sprites/mini_trucker.webp",
    mini_voss_gun: "assets/sprites/mini_voss_gun.webp",
    mini_voss_axe: "assets/sprites/mini_voss_axe.webp",
    mini_well: "assets/sprites/mini_well.webp",
    mini_riot: "assets/sprites/mini_riot.webp",
    mini_arena: "assets/sprites/mini_arena.webp",
    mini_blade: "assets/sprites/mini_blade.webp",
    mini_roof: "assets/sprites/mini_roof.webp",
    boss_colonel: "assets/sprites/boss_colonel.webp",
    boss_switchman: "assets/sprites/boss_switchman.webp",

    // Loot: vehicles outside, cabinets inside
    wreck_locker: "assets/sprites/wreck_locker.webp",
    wreck_medcab: "assets/sprites/wreck_medcab.webp",
    prop_backpack: "assets/sprites/prop_backpack.webp",
    wreck_police: "assets/sprites/wreck_police.webp",
    wreck_ambulance: "assets/sprites/wreck_ambulance.webp",
    wreck_military: "assets/sprites/wreck_military.webp",

    // 4 Glossy UI Skill Icons
    skill_scouts: "assets/ui/skill_scouts.webp",
    skill_napalm: "assets/ui/skill_napalm.webp",
    skill_wave: "assets/ui/skill_wave.webp",
    skill_ult: "assets/ui/skill_ult.webp",
  };

  // Ground and objects that hide the side paths, the path of the image is its key
  Object.keys(DH.DATA.COVERS).forEach(function (id) {
    const cover = DH.DATA.COVERS[id];
    cover.props.concat(cover.ground || []).forEach(function (part) { MANIFEST[part.image] = part.image; });
  });

  function preload() {
    if (typeof Image === "undefined") return;
    Object.keys(MANIFEST).forEach(function (key) {
      const img = new Image();
      img.src = MANIFEST[key];
      images[key] = img;
    });
    ready = true;
  }

  function get(key) {
    const img = images[key];
    if (img && img.complete && img.naturalWidth > 0) return img;
    return null;
  }

  function towerSpriteKey(defId) {
    if (!defId) return "tower_watchtower";
    if (defId === "crossbow_nest") return "tower_crossbow";
    if (defId === "sniper_nest") return "tower_sniper";
    if (defId === "riot_wall") return "tower_riot";
    if (defId === "scav_squad") return "tower_scav";
    if (defId === "flamethrower") return "tower_flamethrower";
    if (defId === "acid_lab") return "tower_acid";
    if (defId === "minigun_nest") return "tower_minigun";
    if (defId === "pipe_mortar") return "tower_mortar";
    if (defId === "tesla_coil") return "tower_tesla";
    if (defId === "decoy_mast") return "tower_decoy";
    if (defId === "watchtower_2") return "tower_watchtower_2";
    if (defId === "barricade_2") return "tower_barricade_2";
    if (defId === "chem_2") return "tower_chem_2";
    if (defId === "artillery_2") return "tower_artillery_2";
    if (defId === "traps_2") return "tower_traps_2";
    if (defId === "watchtower_3") return "tower_watchtower_3";
    if (defId === "barricade_3") return "tower_barricade_3";
    if (defId === "chem_3") return "tower_chem_3";
    if (defId === "artillery_3") return "tower_artillery_3";
    if (defId === "traps_3") return "tower_traps_3";
    if (defId.indexOf("watchtower") === 0) return "tower_watchtower";
    if (defId.indexOf("barricade") === 0) return "tower_barricade";
    if (defId.indexOf("chem") === 0) return "tower_chem";
    if (defId.indexOf("artillery") === 0) return "tower_artillery";
    if (defId.indexOf("traps") === 0) return "tower_traps";
    return "tower_watchtower";
  }

  function towerSpritePath(defId) {
    return MANIFEST[towerSpriteKey(defId)] || MANIFEST.tower_watchtower;
  }

  function enemyDamageFamily(typeId) {
    if (typeId === "walker" || typeId === "turned" || typeId === "crawler") return "enemy_walker";
    if (typeId === "runner") return "enemy_runner";
    if (typeId === "swat") return "enemy_swat";
    const def = DH.DATA.ENEMIES[typeId];
    return (def && def.damageFamily) || null;
  }

  function enemySpriteKey(typeId, damageStage) {
    const fam = enemyDamageFamily(typeId);
    if (fam && damageStage >= 1 && damageStage <= 3) {
      return fam + "_d" + damageStage;
    }
    const def = DH.DATA.ENEMIES[typeId];
    if (def && def.sprite) return def.sprite;
    switch (typeId) {
      case "runner": return "enemy_runner";
      case "swat": return "enemy_swat";
      case "bloater": return "enemy_bloater";
      case "raider": return "enemy_raider";
      case "whisperer": return "enemy_whisperer";
      case "juggernaut": return "boss_juggernaut";
      case "barn_alpha": return "boss_alpha";
      case "governor_tank": return "boss_tank";
      default: return "enemy_walker";
    }
  }

  function enemyDeadSpriteKey(typeId) {
    const fam = enemyDamageFamily(typeId);
    if (fam) return fam + "_dead";
    return enemySpriteKey(typeId, 0);
  }

  function soldierSpriteKey(soldier) {
    if (!soldier) return "ally_militia";
    if (soldier.isCompanionDog) return "ally_dog";
    if (soldier.style === "riot_wall") return "ally_riot";
    if (soldier.style === "scav_squad") return "ally_scav";
    if (soldier.style === "barricade_3") return "ally_militia_3";
    if (soldier.style === "barricade_2") return "ally_militia_2";
    if (soldier.style === "scout_vet") return "ally_scout_vet";
    return "ally_militia";
  }

  DH.ENGINE.Assets = {
    MANIFEST: MANIFEST,
    preload: preload,
    get: get,
    towerSpriteKey: towerSpriteKey,
    towerSpritePath: towerSpritePath,
    soldierSpriteKey: soldierSpriteKey,
    enemySpriteKey: enemySpriteKey,
    enemyDeadSpriteKey: enemyDeadSpriteKey,
    hasDedicatedDeadSprite: function (typeId) { return !!enemyDamageFamily(typeId); },
    isReady: function () { return ready; },
  };
})(window.Deadhold);
