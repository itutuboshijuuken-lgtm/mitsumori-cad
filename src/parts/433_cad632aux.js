
(function () {
  var KEY = "gosei-aux-v1", st = {};
  try { st = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { st = {}; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function apply() {
    document.body.classList.toggle("auxOmakase", !!st.omakase);
    document.body.classList.toggle("auxShitae", !!st.shitae);
    document.body.classList.toggle("hasAux632", !!(st.omakase || st.shitae));
  }
  var cmp = document.getElementById("planBarCmp");
  var btn = document.createElement("button");
  btn.type = "button"; btn.id = "auxBtn632"; btn.textContent = "補助";
  if (cmp && cmp.parentNode) cmp.parentNode.insertBefore(btn, cmp.nextSibling);
  var menu = null;
  function closeMenu() { if (menu) { menu.remove(); menu = null; } }
  function openMenu() {
    closeMenu();
    menu = document.createElement("div"); menu.id = "auxMenu632";
    [["omakase", "おまかせ自動配置"], ["shitae", "下絵"]].forEach(function (it) {
      if (!st[it[0]]) return;
      var row = document.createElement("button");
      row.type = "button"; row.className = "auxRow632";
      row.textContent = it[1] + " を出す";
      row.addEventListener("click", function () { delete st[it[0]]; save(); apply(); closeMenu(); });
      menu.appendChild(row);
    });
    if (!menu.children.length) { menu = null; return; }
    document.body.appendChild(menu);
    var r = btn.getBoundingClientRect();
    menu.style.top = (r.bottom + 6) + "px";
    menu.style.left = Math.max(6, Math.min(r.left, window.innerWidth - 196)) + "px";
  }
  
  function within(el, x, y) { if (!el || !el.offsetParent) return false; var r = el.getBoundingClientRect(); if (!(r.width > 0) || !(r.height > 0)) return false; return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }
  function auxHit(e) {
    var xs = document.querySelectorAll(".auxX");
    for (var i = 0; i < xs.length; i++) if (within(xs[i], e.clientX, e.clientY)) return xs[i];
    return null;
  }
  ["pointerdown", "pointerup", "click"].forEach(function (type) {
    document.addEventListener(type, function (e) {
      var x = auxHit(e);
      if (x) {
        e.stopPropagation(); e.preventDefault();
        if (type === "pointerdown") { var n = x.getAttribute("data-aux"); if (n) { st[n] = 1; save(); apply(); closeMenu(); } }
        return;
      }
      if (type === "pointerdown") {
        if (btn.offsetParent && within(btn, e.clientX, e.clientY)) { e.stopPropagation(); e.preventDefault(); if (menu) closeMenu(); else openMenu(); return; }
        if (menu && !menu.contains(e.target)) closeMenu();
      }
    }, true);
  });
  function ensureX(host, name) {
    if (!host || host.querySelector(".auxX")) return;
    var x = document.createElement("span");
    x.className = "auxX"; x.textContent = "×";
    x.setAttribute("role", "button"); x.setAttribute("aria-label", "収納する");
    x.setAttribute("data-aux", name);
    host.appendChild(x);
  }
  function tick() {
    ensureX(document.querySelector("#oak556 .omakaseBar629"), "omakase");
    ensureX(document.querySelector('#planQuick33 [data-w="trace"], #planQuick33 [data-w="tadj"]'), "shitae");
  }
  apply();
  tick();
  setInterval(tick, 600);
})();
