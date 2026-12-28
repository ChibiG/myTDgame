// World map of the main menu: seasons, the 12 places of the main game along one road (1280x720) and what each place unlocks.
// A level claims a place with its number: "place: 6". Places without a level are shown as planned.
(function (DH) {
  const PLACES_PER_SEASON = 3;

  DH.DATA.SEASONS = [
    { id: 1, name: "Staffel 1", title: "Die Stadt", labelPos: { x: 312, y: 238 } },
    { id: 2, name: "Staffel 2", title: "Hershels Farm", labelPos: { x: 420, y: 80 } },
    { id: 3, name: "Staffel 3", title: "Eichenwall", labelPos: { x: 790, y: 172 } },
    { id: 4, name: "Staffel 4", title: "Endstation", labelPos: { x: 1010, y: 160 } },
  ];

  // Three places per season, in the order of the story
  DH.DATA.WORLD_ROUTE = [
    { x: 112, y: 212 }, { x: 118, y: 356 }, { x: 288, y: 510 },
    { x: 442, y: 394 }, { x: 352, y: 296 }, { x: 534, y: 186 },
    { x: 676, y: 236 }, { x: 706, y: 432 }, { x: 904, y: 446 },
    { x: 930, y: 248 }, { x: 1128, y: 306 }, { x: 1186, y: 462 },
  ];

  // New things appear one after the other: number of the map from which on they are available
  DH.DATA.UNLOCKS = {
    towers: { watchtower: 1, barricade: 1, artillery: 2, chem: 3, traps: 4 },
    specs: { watchtower: 6, barricade: 7, chem: 8, traps: 9, artillery: 10 },
    skills: { scouts: 1, napalm: 5 },
    heroes: { rick: 1, daryl: 3, michonne: 7, negan: 13 }, // 13 = reward for beating the last map
  };

  DH.DATA.placeOf = function (level) { return DH.DATA.WORLD_ROUTE[level.place - 1]; };
  DH.DATA.seasonOf = function (level) { return DH.DATA.SEASONS[Math.floor((level.place - 1) / PLACES_PER_SEASON)]; };
})(window.Deadhold);
