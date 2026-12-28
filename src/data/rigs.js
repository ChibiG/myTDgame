// Leg skeletons for the walk animation. All coordinates are percent of the sprite's height, measured from the
// top left corner of the image, so they stay valid when an image is replaced by a larger one of the same drawing.
(function (DH) {
  /**
   * poly:  outline around the leg inside the drawing (everything outside belongs to the body)
   * joints: hip, knee and ankle
   * footTilt: how far the foot is already tilted in the drawing (degrees, positive = toes point down)
   */
  function leg(poly, hip, knee, ankle, footTilt) {
    return { poly: poly, hip: hip, knee: knee, ankle: ankle, footTilt: footTilt || 0 };
  }

  /**
   * Usual case: two legs that meet at the crotch.
   * left/right: outer edge of each leg from the waistband down to the floor, joints: [hip, knee, ankle]
   * topL/topR: optional extra points where the waistband is not a straight line from the outer edge to the crotch
   */
  function biped(crotch, left, jl, right, jr, opt) {
    const o = opt || {};
    const split = [(jl[2][0] + jr[2][0]) / 2, 101];
    return [
      leg((o.topL || []).concat([crotch, split], left.slice().reverse()), jl[0], jl[1], jl[2], o.tiltL),
      leg((o.topR || []).slice().reverse().concat([crotch, split], right.slice().reverse()), jr[0], jr[1], jr[2], o.tiltR),
    ];
  }

  // Leg 0 is nearer to the viewer and is drawn on top
  DH.DATA.RIGS = {
    ally_militia: biped([34, 79],
      [[13, 73], [9, 80], [5, 101]], [[20, 74], [19, 83], [14, 92]],
      [[50, 72.5], [53.5, 77], [57, 84], [62, 90], [62, 101]], [[44, 75], [48, 83], [49, 91]]),
    ally_militia_2: biped([53, 70],
      [[31, 66], [28, 80], [22, 101]], [[40, 68], [36, 79], [34, 89]],
      [[70, 66], [73, 78], [80, 90], [80, 101]], [[63, 69], [69, 80], [70, 89]]),
    ally_militia_3: biped([46, 76],
      [[24, 64], [20, 78], [17, 101]], [[33, 69], [28, 79], [28, 88]],
      [[62, 66], [65, 73], [69, 79], [74, 86], [76, 101]], [[57, 69], [62, 80], [65, 89]]),
    ally_riot: biped([36, 79],
      [[18, 73], [13, 80], [8, 101]], [[24, 74], [24, 84], [17, 92]],
      [[52, 71], [59, 78], [59, 86], [63, 90], [63, 101]], [[46, 74], [53, 83], [52, 91]]),
    ally_scav: biped([38, 79],
      [[15, 77], [10, 83], [5, 101]], [[23, 77], [21, 85], [15, 92]],
      [[50, 71], [59, 78], [59, 86], [64, 92], [64, 101]], [[46, 75], [51, 83], [50, 90]]),
    ally_scout_vet: biped([30, 69],
      [[9, 63], [4, 80], [-1, 101]], [[18, 65], [15, 78], [8, 90]],
      [[46, 62], [52, 72], [54, 85], [59, 92], [59, 101]], [[40, 66], [45, 76], [47, 87]]),

    boss_alpha: biped([50, 69],
      [[24, 79], [20, 86], [15, 101]], [[40, 68], [34, 80], [28, 89]],
      [[69, 63], [73, 70], [74.5, 80], [82, 88], [82, 101]], [[60, 67], [67, 76], [66, 85]],
      { topL: [[33, 82], [38, 78]] }),
    // The club lies across both legs and stays with the body
    boss_juggernaut: [
      leg([[22, 74], [36, 81], [40, 84], [40, 101], [17, 101], [19, 84]], [34, 70], [30, 80], [28, 88]),
      leg([[60, 62], [70, 66], [75, 76], [75, 83], [80, 90], [80, 101], [58, 101], [58, 91], [64, 88], [64.5, 80], [60, 76]],
        [62, 68], [69, 78], [68, 86]),
    ],

    enemy_bloater: biped([54, 83],
      [[21, 68], [19, 80], [16, 101]], [[33, 77], [30, 83], [29, 90]],
      [[77, 71], [79, 78], [82, 88], [82, 101]], [[68, 77], [71, 84], [69, 90]],
      { topL: [[28, 71], [40, 76]], topR: [[62, 76], [72, 70]] }),
    enemy_raider: biped([30, 73],
      [[8, 66], [5, 75], [0, 101]], [[18, 69], [14, 80], [10, 89]],
      [[46, 65], [51, 74], [52, 84], [58, 92], [58, 101]], [[39, 69], [45, 79], [45, 88]]),
    enemy_runner: [
      leg([[24, 70], [24, 62], [50, 63], [60, 72], [74, 84], [74, 101], [42, 101], [37, 76], [31, 74]],
        [34, 67], [53, 74], [52, 87], -20),
      leg([[24, 70], [31, 74], [37, 76], [34, 85], [0, 90], [0, 68], [16, 68]], [31, 70], [28, 79], [14, 75], 95),
    ],
    enemy_runner_d1: [
      leg([[18, 65], [43, 68], [50, 76], [64, 86], [64, 101], [38, 101], [31, 80], [25, 75.5], [20, 75]],
        [30, 70], [44, 78], [47, 89], -20),
      leg([[20, 75], [25, 75.5], [31, 79.5], [29, 90], [-2, 92], [-2, 72], [12, 72]], [27, 72], [24, 83], [11, 77], 95),
    ],
    enemy_runner_d2: [
      leg([[39, 71], [50, 67], [59, 74], [62, 82], [76, 84], [76, 101], [48, 101], [39, 77]],
        [45, 72], [55, 79], [56, 90], -25),
      leg([[20, 62], [28, 67], [39, 71], [39, 76], [28, 88], [-2, 90], [-2, 70], [14, 70]], [31, 71], [25, 81], [13, 76], 95),
    ],
    enemy_runner_d3: [
      leg([[28, 69], [40, 69], [48, 76], [48, 88], [54, 93], [54, 101], [33, 101], [28, 75]], [35, 70], [43, 79], [41, 89]),
      leg([[12, 64], [28, 68], [28, 74], [24, 87], [15, 101], [-1, 101], [-1, 83], [8, 79], [11, 72]],
        [19, 69], [20, 83], [8, 87], 15),
    ],
    enemy_swat: biped([43, 78],
      [[18, 69], [17.5, 78], [13, 86], [13, 101]], [[28, 71], [26, 82], [21, 90]],
      [[58, 68], [66, 76], [66, 86], [70, 93], [70, 101]], [[56, 72], [60, 80], [58, 89]],
      { topL: [[36, 71]], topR: [[51, 70]] }),
    enemy_swat_d1: biped([28, 77],
      [[9, 69], [6, 80], [0, 85], [0, 101]], [[17, 72], [17, 83], [9, 87]],
      [[41, 71.5], [48, 77], [49, 85], [58, 88], [58, 101]], [[39, 73], [43, 80], [44, 86.5]],
      { topL: [[24, 72]], topR: [[36, 71]], tiltR: -18 }),
    enemy_swat_d2: biped([30, 77],
      [[9, 69], [7, 80], [0, 85], [0, 101]], [[17, 72], [17, 83], [9, 87]],
      [[42, 71.5], [48, 78], [49, 85], [58, 88], [58, 101]], [[40, 73], [44, 81], [44, 86.5]],
      { topL: [[24, 72]], topR: [[38, 71]], tiltR: -18 }),
    enemy_swat_d3: biped([31, 75],
      [[11, 70], [8, 79], [0, 84], [0, 101]], [[20, 72], [19, 83], [9, 87]],
      [[44, 70.5], [51, 77], [51, 87], [57, 92], [57, 101]], [[40, 72], [46, 80], [44, 88]]),
    enemy_walker: biped([25, 73],
      [[9, 65], [8, 78], [0, 86], [0, 101]], [[16, 70], [15, 81], [7, 89]],
      [[36, 66], [43, 76], [43, 89], [50, 93], [50, 101]], [[32, 71], [38, 79], [36, 90]]),
    enemy_walker_d1: biped([24, 77],
      [[9, 69], [8, 80], [0, 85], [0, 101]], [[15, 74], [15, 84], [6, 89]],
      [[35.5, 72], [41, 78], [41, 90], [48, 95], [48, 101]], [[32, 74], [38, 80], [35, 91]]),
    enemy_walker_d2: biped([28, 78],
      [[11, 68], [10, 80], [0, 85], [0, 101]], [[18, 74], [17, 85], [6, 89]],
      [[40, 73], [46, 78], [47, 88], [55, 90], [55, 101]], [[37, 75], [43, 80], [41, 91]], { tiltR: -12 }),
    enemy_walker_d3: biped([23, 76],
      [[7, 68], [7, 80], [0, 84], [0, 101]], [[14, 73], [16, 84], [6, 88]],
      [[35, 71.5], [42, 78], [42, 90], [49, 95], [49, 101]], [[31, 73], [38, 80], [35, 90]]),
    enemy_whisperer: [
      leg([[22, 73], [35, 76], [36, 80], [32, 88], [30, 101], [14, 101], [19, 84], [19, 78]], [30, 73], [29, 82], [23, 90]),
      leg([[50, 76], [51, 70], [57, 68], [62, 74], [63, 86], [68, 93], [68, 101], [49, 101], [49, 84]], [54, 72], [59, 80], [56, 88]),
    ],

    hero_daryl: biped([26, 76],
      [[5, 70], [3, 85], [-1, 101]], [[15, 74], [11, 83], [7, 90]],
      [[38, 70], [44, 80], [45, 90], [50, 94], [50, 101]], [[34, 74], [39, 81], [37, 90]]),
    hero_daryl_melee: biped([33, 75],
      [[16, 68], [10, 80], [3, 88], [3, 101]], [[24, 71], [19, 83], [9, 90]],
      [[42, 66], [53, 74], [54, 88], [60, 94], [60, 101]], [[41, 70], [49, 79], [46, 89]]),
    hero_michonne: biped([33, 74],
      [[18.5, 68], [14.5, 77], [13, 81], [5, 95], [5, 101]], [[22, 70], [18, 82], [12, 89]],
      [[43, 70], [50, 76], [51, 88], [57, 94], [57, 101]], [[39, 71], [46, 80], [45, 88]]),
    hero_negan: biped([40, 76],
      [[24.5, 78], [24, 84], [19, 95], [19, 101]], [[32, 74], [29, 83], [27, 90]],
      [[54, 70], [54, 85], [60, 93], [60, 101]], [[47, 74], [48, 82], [48, 89]], { topL: [[30.5, 76], [31, 73]] }),
    hero_negan_ranged: biped([36, 73],
      [[23, 66], [16, 79], [10, 95], [10, 101]], [[29, 69], [23, 80], [18, 89]],
      [[48, 66], [57, 76], [57, 86], [64, 93], [64, 101]], [[44, 69], [51, 79], [51, 89]]),
    hero_rick: biped([30, 78],
      [[9, 72], [7, 88], [5, 101]], [[19, 75], [16, 84], [13, 92]],
      [[42.5, 75], [48, 82], [49, 90], [54, 94], [54, 101]], [[38, 75], [43, 83], [41, 91]]),
    hero_rick_melee: biped([31, 75],
      [[20, 70], [17, 79], [5, 84], [3, 101]], [[25, 73], [17, 83], [9, 91]],
      [[41, 69.5], [51, 76], [51, 90], [59, 95], [59, 101]], [[40, 71], [46, 79], [45, 91]]),

    // Four legs: near hind, near front, far hind, far front
    ally_dog: [
      leg([[12, 70], [30, 73], [27, 81], [21, 84], [21, 101], [6, 101], [9, 78]], [21, 70], [14, 81], [14, 89]),
      leg([[46, 74], [58, 74], [57, 86], [64, 92], [64, 101], [49, 101], [46, 84]], [52, 72], [53, 84], [54, 92]),
      leg([[28, 77], [31, 76], [40, 79.5], [43, 84], [44, 93], [31, 93], [27, 84]], [35, 78], [32, 84], [36, 89]),
      leg([[65, 80], [76, 73], [76, 87], [82, 92], [82, 97], [67, 97]], [71, 77], [70, 84], [71, 90]),
    ],
  };

  // Figures that were painted over an existing one have the same legs
  const SAME_LEGS = {
    enemy_inmate: "enemy_walker",
    enemy_inmate_d1: "enemy_walker_d1",
    enemy_inmate_d2: "enemy_walker_d2",
    enemy_inmate_d3: "enemy_walker_d3",
    enemy_sick: "enemy_walker",
    enemy_sick_d1: "enemy_walker_d1",
    enemy_sick_d2: "enemy_walker_d2",
    enemy_sick_d3: "enemy_walker_d3",
    enemy_guard: "enemy_raider",
    enemy_tracker: "enemy_raider",
    mini_tanker: "enemy_swat",
    mini_colossus: "enemy_bloater",
    mini_trucker: "boss_alpha",
    mini_voss_gun: "enemy_raider",
    mini_voss_axe: "ally_militia_3",
    mini_well: "enemy_bloater",
    mini_riot: "boss_juggernaut",
    mini_arena: "boss_alpha",
    mini_blade: "ally_scav",
    mini_roof: "enemy_runner",
    boss_colonel: "ally_militia_2",
    boss_switchman: "ally_scout_vet",
  };
  Object.keys(SAME_LEGS).forEach(function (key) { DH.DATA.RIGS[key] = DH.DATA.RIGS[SAME_LEGS[key]]; });

  /**
   * How the legs move. Angles in degrees from straight down, positive = forward.
   * swing: thigh swing, bend: knee bend while the leg moves forward, bias: thigh offset (crouched run),
   * sway: rocking of the upper body, limp: how much the second leg drags behind,
   * stride: distance covered by two steps, as a multiple of the figure's height
   */
  DH.DATA.GAITS = {
    walk: { swing: 25, bend: 34, bias: 4, sway: 1.6, limp: 0, stride: 0.7 },
    run: { swing: 36, bend: 68, bias: 8, sway: 2.2, limp: 0, stride: 0.95 },
    shamble: { swing: 20, bend: 20, bias: 3, sway: 4.2, limp: 0.5, stride: 0.6 },
    stomp: { swing: 19, bend: 30, bias: 3, sway: 3.4, limp: 0, stride: 0.55 },
    trot: { swing: 27, bend: 40, bias: 0, sway: 1.8, limp: 0, stride: 1.3 },
  };
})(window.Deadhold);
