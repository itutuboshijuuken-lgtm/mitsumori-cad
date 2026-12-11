
(function () {
  try {
    var orig = HB.__openRoomContext24;
    if (typeof orig !== "function" || orig.__w631) return;
    var w = function () {
      if (document.getElementById("placeActions24")) return;
      return orig.apply(this, arguments);
    };
    w.__w631 = true;
    HB.__openRoomContext24 = w;
  } catch (e) {}
})();
/* 部屋タップのパネルは「置く物」だけ＋×。タップした場所を覚えて、選んだらそこへ置く */
(function () {
  var ctxAt = null, ctxTime = 0, lastCatClick = 0, lastPut = null, prevLt = null, putAtMine = false;
  function fresh() { return ctxAt && (Date.now() - ctxTime < 180000); }
  function consume() { ctxAt = null; }
  var pendingTap = null, pendingTime = 0;
  document.addEventListener("pointerup", function (e) {
    try {
      if (!e.target || !e.target.closest || !e.target.closest("#planWrap")) return;
      var t = HB.__planT; if (!t || !t.s) return;
      var r = document.getElementById("planWrap").getBoundingClientRect();
      pendingTap = [Math.round((e.clientX - r.left - t.ox) / t.s), Math.round((e.clientY - r.top - t.oy) / t.s)];
      pendingTime = Date.now();
    } catch (er) {}
  }, true);
  function fixPanel() {
    try {
      var p = document.getElementById("placeActions24");
      if (!p) return;
      p.querySelectorAll("button").forEach(function (b) {
        var t = b.textContent.trim();
        if (t === "床を選ぶ" || t === "部屋名") b.style.display = "none";
        if (t === "この部屋に置く") b.textContent = "ここに置く";
      });
      if (!p.querySelector(".xClose631")) {
        p.style.position = "relative";
        var x = document.createElement("button");
        x.type = "button"; x.className = "xClose631"; x.textContent = "×";
        x.setAttribute("aria-label", "閉じる");
        x.style.cssText = "position:absolute;top:5px;right:5px;width:30px;height:30px;min-width:30px;min-height:30px;border-radius:50%;background:#fffdf8;border:1.5px solid #8a6d4f;color:#5a4632;font-size:16px;line-height:1;padding:0;z-index:3";
        x.addEventListener("click", function (ev) { ev.stopPropagation(); consume(); try { closePlaceActions24(); } catch (e) {} });
        p.appendChild(x);
      }
    } catch (e) {}
  }
  document.addEventListener("click", function (e) {
    try {
      var b = e.target && e.target.closest && e.target.closest("#toolCh button, #toolCh2 button, #toolCh3 button, #partCh button");
      if (b) { lastCatClick = Date.now(); if (fresh() && !HB.__putAt) { HB.__putAt = ctxAt; putAtMine = true; } }
    } catch (er) {}
  }, true);
  document.addEventListener("click", function () {
    setTimeout(function () { if (putAtMine) { HB.__putAt = null; putAtMine = false; } }, 60);
  }, false);
  document.addEventListener("pointerdown", function (e) {
    try { if (e.target && e.target.closest && e.target.closest("#planWrap")) consume(); } catch (er) {}
  }, true);
  setInterval(function () {
    if (!ctxAt && pendingTap && (Date.now() - pendingTime < 15000) && document.getElementById("placeActions24")) { ctxAt = pendingTap; ctxTime = Date.now(); }
    fixPanel();
    try {
      var tc3 = document.getElementById("toolCh3");
      var full = (typeof ltTool !== "undefined" && !!ltTool) || (HB.__put && HB.__put.g === "light") || (tc3 && !tc3.hidden);
      document.body.classList.toggle("elecFull631", !!full);
    } catch (e) {}
    try {
      if (!fresh()) { lastPut = HB.__put; prevLt = (typeof ltTool !== "undefined") ? ltTool : null; return; }
      var put = HB.__put;
      if (put && put.fn && put.g !== "light" && put !== lastPut && !put.autoArm && (Date.now() - lastCatClick < 1500)) {
        lastPut = put;
        HB.__putAt = ctxAt;
        try { put.fn(); } catch (e) {}
        HB.__putAt = null; putAtMine = false;
        consume();
        return;
      }
      lastPut = put;
      var lt = (typeof ltTool !== "undefined") ? ltTool : null;
      if (lt && lt !== prevLt && (Date.now() - lastCatClick < 1500)) {
        prevLt = lt;
        try { pushUndo(); } catch (e) {}
        S.lights = S.lights || [];
        var o = { k: lt, x: ctxAt[0], y: ctxAt[1], act: "new" };
        if (lt === "rail") { o.len = 1500; o.dir = "h"; }
        S.lights.push(o);
        try { save(); } catch (e) {}
        try { drawPlan(); } catch (e) {}
        try { toast((LTN[lt] || "照明") + "を付けました"); } catch (e) {}
        consume();
        return;
      }
      prevLt = lt;
    } catch (e) {}
  }, 400);
})();
