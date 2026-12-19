// UI wiring. Pure logic lives in engine.js. State persists to localStorage only (offline, no account).
(function () {
  var KEY = "cbp.build.v1", CAPKEY = "cbp.caps.v1";
  var GROUPS = ENGINE.GROUPS;
  var el = function (id) { return document.getElementById(id); };
  var attrs = loadJSON(KEY), caps = loadJSON(CAPKEY), capsMode = Object.keys(caps).length > 0;

  function loadJSON(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(attrs)); localStorage.setItem(CAPKEY, JSON.stringify(caps)); } catch (e) {} }

  var SAMPLE = { "Three-Point": 84, "Mid-Range": 80, "Free Throw": 75, "Ball Handle": 82, "Speed With Ball": 78,
    "Pass Accuracy": 70, "Driving Dunk": 60, "Close Shot": 55, "Driving Layup": 72, "Standing Dunk": 45, "Post Control": 40,
    "Perimeter Defense": 80, "Steal": 72, "Block": 50, "Interior Defense": 55, "Def Rebound": 60, "Off Rebound": 45,
    "Speed": 85, "Agility": 83, "Vertical": 80, "Strength": 65 };

  function clamp(s) { return Math.max(0, Math.min(99, parseInt(s, 10) || 0)); }

  function buildForm() {
    var html = "";
    Object.keys(GROUPS).forEach(function (g) {
      html += '<div class="grp"><h3>' + g + "</h3>";
      GROUPS[g].forEach(function (a) {
        var v = attrs[a] === undefined ? "" : attrs[a];
        var c = caps[a] === undefined ? "" : caps[a];
        html += '<div class="row"><label>' + a + '</label><span class="inputs">' +
          '<input type="number" inputmode="numeric" min="0" max="99" data-a="' + a + '" value="' + v + '" aria-label="' + a + ' rating">' +
          (capsMode ? '<input type="number" inputmode="numeric" min="0" max="99" data-cap="' + a + '" value="' + c + '" placeholder="cap" class="cap" aria-label="' + a + ' cap">' : '') +
          '</span></div>';
      });
      html += "</div>";
    });
    el("form").innerHTML = html;
    Array.prototype.forEach.call(el("form").querySelectorAll("input"), function (inp) {
      inp.addEventListener("input", function () {
        var val = inp.value.trim();
        if (inp.hasAttribute("data-cap")) {
          var ca = inp.getAttribute("data-cap");
          if (val === "") delete caps[ca]; else caps[ca] = clamp(val);
        } else {
          var a = inp.getAttribute("data-a");
          if (val === "") delete attrs[a]; else attrs[a] = clamp(val);
        }
        save(); render();
      });
    });
  }

  function render() {
    var activeCaps = capsMode ? caps : null;

    var u = ENGINE.unlockedGates(attrs);
    el("unlocked").innerHTML = u.length
      ? u.map(function (n) { return '<span class="pill">' + esc(n) + "</span>"; }).join("")
      : '<div class="empty">Enter attributes to see what you have unlocked.</div>';

    var nb = ENGINE.nextBuy(attrs, activeCaps);
    if (!nb.pick) {
      el("next").innerHTML = u.length
        ? '<span class="empty">Nothing left to buy toward the tracked unlocks.</span>'
        : '<span class="empty">Enter your attributes below to get a recommendation.</span>';
    } else {
      var top = nb.ranked[0];
      el("next").innerHTML = "Raise <b>" + esc(nb.pick) + "</b> &mdash; it is on the path for " +
        top.count + " locked unlock" + (top.count === 1 ? "" : "s") +
        " (" + top.totalGap + " point" + (top.totalGap === 1 ? "" : "s") + " total).";
    }

    var nl = ENGINE.nearestLocked(attrs, activeCaps);
    el("locked").innerHTML = nl.length
      ? nl.map(function (g) {
          var needs = g.need.filter(function (n) { return n.short > 0; })
            .map(function (n) { return n.stat + " +" + n.short + " (to " + n.threshold + ")"; })
            .join(g.mode === "all" ? " and " : " or ");
          var right = g.reachable ? '<span class="gap">' + g.gap + " pt" + (g.gap === 1 ? "" : "s") + '</span>'
            : '<span class="gap unreach">capped out</span>';
          return '<div class="locked' + (g.reachable ? '' : ' dim') + '"><div class="t"><span>' + esc(g.name) + '</span>' +
            right + '</div><div class="need">' + esc(needs) + "</div></div>";
        }).join("")
      : '<div class="empty">No locked gates. Everything is unlocked.</div>';
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]; }); }

  el("sample").addEventListener("click", function () { attrs = Object.assign({}, SAMPLE); save(); buildForm(); render(); });
  el("clear").addEventListener("click", function () { attrs = {}; caps = {}; save(); buildForm(); render(); });
  el("caps").addEventListener("click", function () {
    capsMode = !capsMode;
    el("caps").textContent = capsMode ? "Hide caps" : "Set caps";
    if (!capsMode) { caps = {}; save(); }
    buildForm(); render();
  });
  el("caps").textContent = capsMode ? "Hide caps" : "Set caps";

  buildForm(); render();
})();
