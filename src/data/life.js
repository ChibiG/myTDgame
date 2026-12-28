// Life in the background of each map, positions measured on the map images (1280x720). It never touches the battle.
//   flames:  [x, foot y, height] small fires, on a painted camp fire, torch or barrel
//   burning: [x, foot y, height] flames in the windows of a building, the smoke rises from there
//   smoke:   [x, y] chimney
//   walkers: [x1, y1, x2, y2, crawls] a lost walker far from the road, going to and fro
//   crows:   [x, y] pecks on the ground and flies away when somebody comes close
//   rats:    [x1, y1, x2, y2] runs from cover to cover now and then
//   air:     what drifts through the picture: leaves, ash, fireflies or dust
//   outside: birds and shadows of clouds
(function (DH) {
  DH.DATA.LIFE = {
    atlanta: { outside: true, air: "ash", flames: [[170, 372, 20]], burning: [[436, 62, 24], [464, 50, 22], [352, 78, 20], [72, 482, 18]], walkers: [[770, 110, 830, 165], [250, 690, 420, 668, true]], crows: [[985, 272], [150, 236]] },
    quarry: { outside: false, air: "fireflies", flames: [[262, 152, 30], [640, 500, 32], [1140, 452, 38]], walkers: [[470, 198, 545, 191], [70, 640, 160, 668, true]] },
    lab: { outside: true, air: "ash", burning: [[640, 44, 18]], walkers: [[640, 170, 780, 110], [430, 690, 560, 680, true]], crows: [[140, 232], [470, 430], [380, 530]] },
    level_1: { outside: true, air: "leaves", burning: [[588, 70, 22], [556, 80, 18]], walkers: [[720, 72, 860, 98], [180, 470, 270, 498, true]], crows: [[430, 356], [905, 640]] },
    town: { outside: true, air: "leaves", burning: [[84, 556, 20], [106, 570, 22]], walkers: [[920, 210, 1040, 250], [470, 640, 540, 690, true]], crows: [[585, 516], [880, 436], [1150, 60]] },
    level_2: { outside: true, air: "leaves", smoke: [[1040, 28]], walkers: [[545, 120, 650, 96], [100, 470, 210, 452, true]], crows: [[520, 160], [700, 480], [1090, 560]] },
    cells: { outside: false, air: "dust", flames: [[560, 228, 20]], walkers: [[1060, 440, 1096, 470, true]], rats: [[30, 420, 180, 440], [620, 640, 780, 652], [1010, 285, 1180, 292]] },
    wallcity: { outside: true, air: "leaves", flames: [[434, 346, 20], [473, 293, 20], [554, 270, 20], [615, 283, 20], [655, 310, 20]], smoke: [[190, 540], [1012, 566]], walkers: [[1120, 90, 1180, 150]], crows: [[290, 470], [900, 560]] },
    field: { outside: true, air: "leaves", walkers: [[60, 440, 150, 470], [1120, 640, 1080, 690, true]], crows: [[760, 170], [660, 470], [340, 555], [900, 480]] },
    market: { outside: false, air: "dust", walkers: [[330, 500, 420, 470, true]], rats: [[150, 150, 300, 96], [470, 640, 520, 540], [900, 640, 1010, 560]] },
    level_3: { outside: true, air: "ash", flames: [[716, 78, 20]], walkers: [[90, 82, 165, 92], [40, 610, 130, 660, true]], crows: [[720, 330], [260, 440], [1100, 490]] },
    railyard: { outside: true, air: "ash", burning: [[276, 90, 24], [240, 76, 18]], walkers: [[500, 96, 600, 118], [440, 640, 520, 690, true]], crows: [[620, 560], [860, 480], [1000, 150]] },
  };
})(window.Deadhold);
