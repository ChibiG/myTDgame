// Short notation for waves: ["type", count, interval, path, delay, extra]. The preview text is written automatically.
(function (DH) {
  function groupName(g) {
    const def = DH.DATA.ENEMIES[g.type];
    if (def.isBoss) return "BOSS " + def.name;
    if (def.isMiniBoss) return "Miniboss " + def.name;
    return g.count + "× " + def.name;
  }

  /** Same enemies on several paths are added up, bosses come last. */
  function previewOf(groups) {
    const sums = [];
    groups.forEach(function (g) {
      const known = sums.find(function (s) { return s.type === g.type; });
      if (known) known.count += g.count;
      else sums.push({ type: g.type, count: g.count });
    });
    return sums.map(groupName).join(" → ");
  }

  /** list: [[title, group, group, ...], ...], note: optional text in front of the preview (title as [title, note]) */
  DH.DATA.makeWaves = function (list) {
    return list.map(function (row) {
      const title = Array.isArray(row[0]) ? row[0][0] : row[0];
      const note = Array.isArray(row[0]) ? row[0][1] + " " : "";
      const groups = row.slice(1).map(function (g) {
        return Object.assign({ type: g[0], count: g[1], interval: g[2], path: g[3], delay: g[4] }, g[5]);
      });
      return { title: title, preview: note + previewOf(groups), groups: groups };
    });
  };
})(window.Deadhold);
