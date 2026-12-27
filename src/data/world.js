// World map of the main menu: seasons and the 20 places of the main game along one road (1280x720).
// A level claims a place with its number: "place: 10" in src/data/levels.js. Places without a level are shown as planned.
(function (DH) {
  DH.DATA.SEASONS = [
    { id: 1, name: "Staffel 1", title: "Atlanta", labelPos: { x: 312, y: 238 } },
    { id: 2, name: "Staffel 2", title: "Hershels Farm", labelPos: { x: 420, y: 80 } },
    { id: 3, name: "Staffel 3", title: "Woodbury", labelPos: { x: 790, y: 172 } },
    { id: 4, name: "Staffel 4", title: "Das Gefängnis", labelPos: { x: 1010, y: 160 } },
  ];

  // Five places per season, in the order of the story
  DH.DATA.WORLD_ROUTE = [
    { x: 112, y: 212 }, { x: 214, y: 272 }, { x: 118, y: 356 }, { x: 190, y: 446 }, { x: 288, y: 510 },
    { x: 402, y: 474 }, { x: 442, y: 384 }, { x: 352, y: 306 }, { x: 414, y: 214 }, { x: 534, y: 186 },
    { x: 676, y: 236 }, { x: 640, y: 338 }, { x: 706, y: 432 }, { x: 806, y: 498 }, { x: 904, y: 446 },
    { x: 868, y: 344 }, { x: 930, y: 248 }, { x: 1044, y: 214 }, { x: 1128, y: 306 }, { x: 1108, y: 424 },
  ];

  DH.DATA.placeOf = function (level) { return DH.DATA.WORLD_ROUTE[level.place - 1]; };
  DH.DATA.seasonOf = function (level) { return DH.DATA.SEASONS[Math.floor((level.place - 1) / 5)]; };
})(window.Deadhold);
