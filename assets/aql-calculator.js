// AQL sample-size calculator. Single sampling plans for inspection by attributes (ANSI/ASQ Z1.4 / ISO 2859-1).
(function () {
  var T = {"letters": ["A", "B", "C", "D", "E", "F", "G", "H", "J", "K", "L", "M", "N", "P", "Q", "R"], "nNormal": [2, 3, 5, 8, 13, 20, 32, 50, 80, 125, 200, 315, 500, 800, 1250, 2000], "nReduced": [2, 2, 2, 3, 5, 8, 13, 20, 32, 50, 80, 125, 200, 315, 500, 800], "aqls": [0.065, 0.1, 0.15, 0.25, 0.4, 0.65, 1.0, 1.5, 2.5, 4.0, 6.5], "levels": ["S-1", "S-2", "S-3", "S-4", "I", "II", "III"], "bands": [2, 9, 16, 26, 51, 91, 151, 281, 501, 1201, 3201, 10001, 35001, 150001, 500001], "code": ["AAAAAAB", "AAAAABC", "AABBBCD", "ABBCCDE", "BBCCCEF", "BBCDDFG", "BCDEEGH", "BCDEFHJ", "CCEFGJK", "CDEGHKL", "CDFGJLM", "CDFHKMN", "DEGJLNP", "DEGJMPQ", "DEHKNQR"], "normal": {"A": ["v", "v", "v", "v", "v", "v", "v", "v", "v", "v", "0/1"], "B": ["v", "v", "v", "v", "v", "v", "v", "v", "v", "0/1", "v"], "C": ["v", "v", "v", "v", "v", "v", "v", "v", "0/1", "v", "v"], "D": ["v", "v", "v", "v", "v", "v", "v", "0/1", "v", "v", "1/2"], "E": ["v", "v", "v", "v", "v", "v", "0/1", "v", "v", "1/2", "2/3"], "F": ["v", "v", "v", "v", "v", "0/1", "v", "v", "1/2", "2/3", "3/4"], "G": ["v", "v", "v", "v", "0/1", "v", "v", "1/2", "2/3", "3/4", "5/6"], "H": ["v", "v", "v", "0/1", "v", "v", "1/2", "2/3", "3/4", "5/6", "7/8"], "J": ["v", "v", "0/1", "v", "v", "1/2", "2/3", "3/4", "5/6", "7/8", "10/11"], "K": ["v", "0/1", "v", "v", "1/2", "2/3", "3/4", "5/6", "7/8", "10/11", "14/15"], "L": ["0/1", "v", "v", "1/2", "2/3", "3/4", "5/6", "7/8", "10/11", "14/15", "21/22"], "M": ["v", "v", "1/2", "2/3", "3/4", "5/6", "7/8", "10/11", "14/15", "21/22", "^"], "N": ["v", "1/2", "2/3", "3/4", "5/6", "7/8", "10/11", "14/15", "21/22", "^", "^"], "P": ["1/2", "2/3", "3/4", "5/6", "7/8", "10/11", "14/15", "21/22", "^", "^", "^"], "Q": ["2/3", "3/4", "5/6", "7/8", "10/11", "14/15", "21/22", "^", "^", "^", "^"], "R": ["3/4", "5/6", "7/8", "10/11", "14/15", "21/22", "^", "^", "^", "^", "^"]}, "tightened": {"A": ["v", "v", "v", "v", "v", "v", "v", "v", "v", "v", "v"], "B": ["v", "v", "v", "v", "v", "v", "v", "v", "v", "v", "0/1"], "C": ["v", "v", "v", "v", "v", "v", "v", "v", "v", "0/1", "v"], "D": ["v", "v", "v", "v", "v", "v", "v", "v", "0/1", "v", "1/2"], "E": ["v", "v", "v", "v", "v", "v", "v", "0/1", "v", "v", "v"], "F": ["v", "v", "v", "v", "v", "v", "0/1", "v", "v", "1/2", "2/3"], "G": ["v", "v", "v", "v", "v", "0/1", "v", "v", "1/2", "2/3", "3/4"], "H": ["v", "v", "v", "v", "0/1", "v", "v", "1/2", "2/3", "3/4", "5/6"], "J": ["v", "v", "v", "0/1", "v", "v", "1/2", "2/3", "3/4", "5/6", "8/9"], "K": ["v", "v", "0/1", "v", "v", "1/2", "2/3", "3/4", "5/6", "8/9", "12/13"], "L": ["v", "0/1", "v", "v", "1/2", "2/3", "3/4", "5/6", "8/9", "12/13", "18/19"], "M": ["0/1", "v", "v", "1/2", "2/3", "3/4", "5/6", "8/9", "12/13", "18/19", "^"], "N": ["v", "v", "1/2", "2/3", "3/4", "5/6", "8/9", "12/13", "18/19", "^", "^"], "P": ["v", "1/2", "2/3", "3/4", "5/6", "8/9", "12/13", "18/19", "^", "^", "^"], "Q": ["1/2", "2/3", "3/4", "5/6", "8/9", "12/13", "18/19", "^", "^", "^", "^"], "R": ["2/3", "3/4", "5/6", "8/9", "12/13", "18/19", "^", "^", "^", "^", "^"]}, "reduced": {"A": ["v", "v", "v", "v", "v", "v", "v", "v", "v", "v", "0/1"], "B": ["v", "v", "v", "v", "v", "v", "v", "v", "v", "0/1", "^"], "C": ["v", "v", "v", "v", "v", "v", "v", "v", "0/1", "^", "v"], "D": ["v", "v", "v", "v", "v", "v", "v", "0/1", "^", "v", "0/2"], "E": ["v", "v", "v", "v", "v", "v", "0/1", "^", "v", "0/2", "1/3"], "F": ["v", "v", "v", "v", "v", "0/1", "^", "v", "0/2", "1/3", "1/4"], "G": ["v", "v", "v", "v", "0/1", "^", "v", "0/2", "1/3", "1/4", "2/5"], "H": ["v", "v", "v", "0/1", "^", "v", "0/2", "1/3", "1/4", "2/5", "3/6"], "J": ["v", "v", "0/1", "^", "v", "0/2", "1/3", "1/4", "2/5", "3/6", "5/8"], "K": ["v", "0/1", "^", "v", "0/2", "1/3", "1/4", "2/5", "3/6", "5/8", "7/10"], "L": ["0/1", "^", "v", "0/2", "1/3", "1/4", "2/5", "3/6", "5/8", "7/10", "10/13"], "M": ["^", "v", "0/2", "1/3", "1/4", "2/5", "3/6", "5/8", "7/10", "10/13", "^"], "N": ["v", "0/2", "1/3", "1/4", "2/5", "3/6", "5/8", "7/10", "10/13", "^", "^"], "P": ["0/2", "1/3", "1/4", "2/5", "3/6", "5/8", "7/10", "10/13", "^", "^", "^"], "Q": ["1/3", "1/4", "2/5", "3/6", "5/8", "7/10", "10/13", "^", "^", "^", "^"], "R": ["1/4", "2/5", "3/6", "5/8", "7/10", "10/13", "^", "^", "^", "^", "^"]}};
  function resolve(table, sizes, letter, ai) {
    var i = T.letters.indexOf(letter), cell = table[letter][ai], arrow = "", j = i;
    if (cell === "v") { arrow = "down"; j = i + 1; while (typeof table[T.letters[j]][ai] === "string" && table[T.letters[j]][ai].length === 1) j++; }
    else if (cell === "^") { arrow = "up"; j = i - 1; while (typeof table[T.letters[j]][ai] === "string" && table[T.letters[j]][ai].length === 1) j--; }
    var pl = T.letters[j], ar = table[pl][ai].split("/");
    return { plan: pl, sample: sizes[j], ac: +ar[0], re: +ar[1], arrow: arrow };
  }
  function codeLetter(lot, level) {
    var row = 0;
    for (var k = 0; k < T.bands.length; k++) if (lot >= T.bands[k]) row = k;
    return T.code[row][T.levels.indexOf(level)];
  }
  function plan(lot, level, severity, aql) {
    var letter = codeLetter(lot, level);
    var table = severity === "Tightened" ? T.tightened : severity === "Reduced" ? T.reduced : T.normal;
    var sizes = severity === "Reduced" ? T.nReduced : T.nNormal;
    var r = resolve(table, sizes, letter, T.aqls.indexOf(aql));
    r.letter = letter;
    r.full = r.sample >= lot;
    r.dagger = severity === "Reduced" && r.re > r.ac + 1;
    return r;
  }
  if (typeof module !== "undefined") module.exports = { plan: plan };
  if (typeof document === "undefined") return;

  var $ = function (id) { return document.getElementById(id); };
  var lotEl = $("aql-lot"), lvlEl = $("aql-level"), sevEl = $("aql-sev"), aqlEl = $("aql-aql"), err = $("aql-error");
  function fmt(n) { return n.toLocaleString("en-US"); }
  function update() {
    var raw = lotEl.value.replace(/[,\s]/g, "");
    var lot = Number(raw);
    var bad = raw === "" || !/^\d+$/.test(raw) || lot < 2;
    if (bad) {
      err.textContent = raw === "" ? "" : "Enter a whole-number lot size of 2 or more.";
      ["out-letter","out-sample","out-ac","out-re","out-plan"].forEach(function (id) { $(id).textContent = "\u2014"; });
      $("out-note").textContent = "";
      return;
    }
    err.textContent = "";
    var sev = sevEl.value;
    var r = plan(lot, lvlEl.value, sev, Number(aqlEl.value));
    $("out-letter").textContent = r.letter;
    $("out-sample").textContent = r.full ? fmt(lot) : fmt(r.sample);
    $("out-ac").textContent = r.ac;
    $("out-re").textContent = r.re;
    $("out-plan").textContent = r.arrow ? r.letter + " \u2192 " + r.plan : r.plan;
    var notes = [];
    if (r.arrow) notes.push("The table has an arrow at code letter " + r.letter + " for AQL " + aqlEl.value + ", so the " + (r.arrow === "down" ? "first plan below" : "first plan above") + " is used: code letter " + r.plan + ", sample size " + fmt(r.sample) + ".");
    if (r.full) notes.push("The sample size is equal to or larger than the lot, so inspect every unit in the lot (" + fmt(lot) + ").");
    notes.push(r.ac === 0 ? "Accept the lot if the sample has no defectives. Reject it if it has " + r.re + " or more." : "Accept the lot if the sample has " + r.ac + " or fewer defectives. Reject it if it has " + r.re + " or more.");
    if (r.dagger) notes.push("On reduced inspection, if the number of defectives is more than " + r.ac + " but fewer than " + r.re + ", accept the lot and go back to normal inspection for the next lot.");
    $("out-note").textContent = notes.join(" ");
  }
  [lotEl, lvlEl, sevEl, aqlEl].forEach(function (el) { el.addEventListener("input", update); el.addEventListener("change", update); });
  $("aql-form").addEventListener("reset", function () { setTimeout(update, 0); });
  update();
})();
