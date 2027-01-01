(function () {
  "use strict";
  // Action Priority grid for design and process FMEAs (AIAG-VDA logic).
  // Bands ascending: S 1, 2-3, 4-6, 7-8, 9-10; O 1, 2-3, 4-5, 6-7, 8-10; D 1, 2-4, 5-6, 7-10.
  var AP = [
    [["L","L","L","L"],["L","L","L","L"],["L","L","L","L"],["L","L","L","L"],["L","L","L","L"]],
    [["L","L","L","L"],["L","L","L","L"],["L","L","L","L"],["L","L","L","L"],["L","L","M","M"]],
    [["L","L","L","L"],["L","L","L","L"],["L","L","L","M"],["L","M","M","M"],["M","M","H","H"]],
    [["L","L","L","L"],["L","L","M","M"],["M","M","M","H"],["M","H","H","H"],["H","H","H","H"]],
    [["L","L","L","L"],["L","L","M","H"],["M","H","H","H"],["H","H","H","H"],["H","H","H","H"]]
  ];
  var S_BANDS = ["1", "2-3", "4-6", "7-8", "9-10"];
  var O_BANDS = ["1", "2-3", "4-5", "6-7", "8-10"];
  var D_BANDS = ["1", "2-4", "5-6", "7-10"];
  function sb(s) { return s === 1 ? 0 : s <= 3 ? 1 : s <= 6 ? 2 : s <= 8 ? 3 : 4; }
  function ob(o) { return o === 1 ? 0 : o <= 3 ? 1 : o <= 5 ? 2 : o <= 7 ? 3 : 4; }
  function db(d) { return d === 1 ? 0 : d <= 4 ? 1 : d <= 6 ? 2 : 3; }
  function actionPriority(s, o, d) { return AP[sb(s)][ob(o)][db(d)]; }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { actionPriority: actionPriority, AP: AP };
  }
  if (typeof document === "undefined") return;

  var $ = function (id) { return document.getElementById(id); };
  var sEl = $("fmea-s"), oEl = $("fmea-o"), dEl = $("fmea-d");
  if (!sEl) return;
  var NAMES = { H: "High", M: "Medium", L: "Low" };
  var MEANING = {
    H: "High Action Priority. The team needs to act: improve prevention or detection, or change the design or process. If no action is taken, write down why the current controls are adequate.",
    M: "Medium Action Priority. The team should act to improve prevention or detection, or, if the company allows it, write down why the current controls are adequate.",
    L: "Low Action Priority. The team could act to improve prevention or detection."
  };
  function fill(sel, def) {
    for (var i = 1; i <= 10; i++) {
      var op = document.createElement("option");
      op.value = String(i); op.textContent = String(i);
      if (i === def) op.selected = true;
      sel.appendChild(op);
    }
  }
  if (sEl.options.length === 0) { fill(sEl, 7); fill(oEl, 4); fill(dEl, 5); }

  function update() {
    var s = Number(sEl.value), o = Number(oEl.value), d = Number(dEl.value);
    var ap = actionPriority(s, o, d);
    var rpn = s * o * d;
    var out = $("out-ap");
    out.textContent = ap + " (" + NAMES[ap] + ")";
    out.className = "ap-" + ap.toLowerCase();
    $("out-rpn").textContent = String(rpn);
    $("out-bands").textContent = "S " + S_BANDS[sb(s)] + ", O " + O_BANDS[ob(o)] + ", D " + D_BANDS[db(d)];
    var notes = [MEANING[ap]];
    if (s >= 9) notes.push("Severity is 9 or 10. It is common practice to have management review effects this serious, including the actions taken, at least when the Action Priority is High or Medium.");
    if (s === 1) notes.push("Severity 1 means no noticeable effect, so the Action Priority is Low whatever the Occurrence and Detection.");
    else if (o === 1) notes.push("Occurrence 1 means the cause is prevented by design, so the Action Priority is Low.");
    $("out-note").textContent = notes.join(" ");
  }
  [sEl, oEl, dEl].forEach(function (el) { el.addEventListener("change", update); el.addEventListener("input", update); });
  $("fmea-form").addEventListener("reset", function () { setTimeout(update, 0); });
  update();
})();
