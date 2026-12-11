
(function () {
  var appliedKey = "";
  var fitCache650 = {};   /* CAD-650：この家・階で一度決めた縦フィット（z と中心）を覚える */
  function key() {
    try { return (S.id || "") + "/" + (S.fi || 0) + "/" + (S.edges || []).length + "/" + (S.parts2D || []).length + "/" + (S.tatami || []).length; }
    catch (e) { return ""; }
  }
  function tryFit() {
    try {
      if (typeof HB === "undefined" || !HB.__pageM) return;
      if (document.body.classList.contains("fsDraw")) return;
      if (typeof PV === "undefined" || typeof applyPV !== "function") return;
      var k = key(); if (!k) return;
      if (k === appliedKey) return;
      if (PV.z > 1.01) { appliedKey = k; return; }
      /* CAD-650：選択の流れで PV.z が 1 に戻されても、測り直さない。
         測る瞬間の画面（選択中の寸法や一時的な重なり）で z が変わり、
         タップのたびに図面の大きさが変わるため。決めた値は key ごとに
         覚えておき、戻されたら同じ値を復元する。 */
      var fc = fitCache650[k];
      if (fc) { PV.z = fc.z; PV.cx = fc.cx; PV.cy = fc.cy; appliedKey = k; applyPV(); return; }
      var sv = document.getElementById("plan"); if (!sv) return;
      var card = sv.parentNode; if (!card) return;
      var r0 = sv.getBoundingClientRect(); if (!r0.width || !r0.height) return;
      var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, n = 0;
      for (var i = 0; i < sv.children.length; i++) {
        var c = sv.children[i]; if (!c.getBoundingClientRect) continue;
        var b = c.getBoundingClientRect(); if (!(b.width > 0) || !(b.height > 0)) continue;
        if (b.left < x0) x0 = b.left; if (b.top < y0) y0 = b.top;
        if (b.right > x1) x1 = b.right; if (b.bottom > y1) y1 = b.bottom; n++;
      }
      if (!n || y1 <= y0) return;
      if ((x1 - x0) > r0.width * 0.97 && (y1 - y0) > r0.height * 0.97) return;
      var z = (card.clientHeight - 6) / (y1 - y0);
      z = Math.max(1, Math.min(1.45, z));
      if (z <= 1.01) return;
      appliedKey = k;
      PV.cx = ((x0 + x1) / 2 - r0.left) / r0.width * PV.W;
      PV.cy = ((y0 + y1) / 2 - r0.top) / r0.height * PV.H;
      PV.z = z;
      fitCache650[k] = { z: z, cx: PV.cx, cy: PV.cy };
      applyPV();
    } catch (e) {}
  }
  setInterval(tryFit, 800);
})();
