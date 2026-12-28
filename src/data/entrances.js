// How the scouts arrive. All kinds need the same time until the scouts stand on the road, so none is better than another.
// units: vehicles or animals side by side, offsets from the stopping point. hold: seconds between stopping and the drop.
(function (DH) {
  DH.DATA.ENTRANCES = {
    pickup: { icon: "🚚", sound: "truck", arrive: 0.8, hold: 0.15, stopX: 42, units: [{ x: 0, y: 0 }] },
    motorbikes: { icon: "🏍️", sound: "motorbike", arrive: 0.8, hold: 0.15, stopX: 34, units: [{ x: 0, y: -24 }, { x: 46, y: 18 }] },
    horses: { icon: "🐎", sound: "hooves", arrive: 0.8, hold: 0.15, stopX: 34, units: [{ x: 0, y: -24 }, { x: 52, y: 18 }] },
    helicopter: { icon: "🚁", sound: "helicopter", arrive: 0.55, hold: 0.4, stopX: 30, flies: true, units: [{ x: 0, y: 0 }] },
  };
})(window.Deadhold);
