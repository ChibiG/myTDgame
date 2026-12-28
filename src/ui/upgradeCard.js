// Shared look of all upgrades: what counts now, what the next level brings and what comes later
(function (DH) {
  /**
   * rows: [{ label, value(rank) }], steps: [{ total, cost, extra }] one per level
   */
  function body(rank, rows, steps) {
    const maxed = rank >= steps.length;
    const table = rows.map(function (row) {
      return '<tr><th scope="row">' + row.label + "</th>" +
        '<td class="up-now">' + row.value(rank) + "</td>" +
        (maxed ? "" : '<td class="up-arrow">➜</td><td class="up-next">' + row.value(rank + 1) + "</td>") + "</tr>";
    }).join("");
    const ladder = steps.map(function (step, i) {
      const cls = i < rank ? "done" : i === rank ? "next" : "later";
      return '<li class="' + cls + '"><b>' + (i < rank ? "✓ " : "") + step.total + "</b>" + (step.cost ? "<span>" + step.cost + "</span>" : "") + "</li>";
    }).join("");
    const extras = steps.map(function (step, i) {
      return step.extra ? '<div class="up-extra' + (i < rank ? " on" : "") + '">' + (i < rank ? "✓ " : "Ab Stufe " + (i + 1) + ": ") + step.extra + "</div>" : "";
    }).join("");
    return '<table class="up-table"><thead><tr><td></td><td>Jetzt</td>' + (maxed ? "" : "<td></td><td>Stufe " + (rank + 1) + "</td>") + "</tr></thead><tbody>" +
      table + "</tbody></table>" + extras + '<ol class="up-ladder">' + ladder + "</ol>";
  }

  DH.UI.UpgradeCard = { body: body };
})(window.Deadhold);
