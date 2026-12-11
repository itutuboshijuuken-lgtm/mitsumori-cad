
/* ---------- CAD-781：土間の角の斜め（隅切り）の形（2026-11-29 Claude/Opus）----------
   記録：S.tatami の土間（fk:"flDoma"）に cut781 = { tl|tr|br|bl: 切る寸法mm }。四角の角を、2辺に沿ってその寸法で切った形。
   KCUT781.poly(o) → 角を切った多角形（左上から時計回り）。立体（Fable）の框・面積の計算もこれを使う。 */
(function(){
  "use strict";
  if (window.KCUT781) return;
  /* CAD-782：角の値は 数字（＝斜め・781の記録）か { t:"c"|"r", v:mm }（斜め／R） */
  function cv(x){ if (x == null) return null; if (typeof x === "number" || typeof x === "string") return +x > 0 ? { t: "c", v: +x } : null; if (typeof x === "object" && +x.v > 0) return { t: x.t === "r" ? "r" : "c", v: +x.v }; return null; }
  function poly(o, seg){
    if (!o) return null; var x0 = Math.min(o.x0, o.x1), x1 = Math.max(o.x0, o.x1), y0 = Math.min(o.y0, o.y1), y1 = Math.max(o.y0, o.y1), c = o.cut781 || {}, mx = Math.min(x1 - x0, y1 - y0) * 0.5, N = seg || 10;
    var D = { tl: [x0, y0, x0 + 1, y0 + 1, 180], tr: [x1, y0, x1 - 1, y0 + 1, 270], br: [x1, y1, x1 - 1, y1 - 1, 0], bl: [x0, y1, x0 + 1, y1 - 1, 90] }, P = [];
    ["tl", "tr", "br", "bl"].forEach(function(k){
      var q = cv(c[k]), C = D[k], sx = C[2] - C[0], sy = C[3] - C[1]; if (!q){ P.push([C[0], C[1]]); return; }
      var a = Math.min(q.v, mx), cx = C[0] + sx * a, cy = C[1] + sy * a;
      if (q.t === "r"){ for (var i = 0; i <= N; i++){ var t = (C[4] + 90 * i / N) * Math.PI / 180; P.push([cx + a * Math.cos(t), cy + a * Math.sin(t)]); } }
      else { var A0 = (C[4]) * Math.PI / 180, A1 = (C[4] + 90) * Math.PI / 180; P.push([cx + a * Math.cos(A0), cy + a * Math.sin(A0)]); P.push([cx + a * Math.cos(A1), cy + a * Math.sin(A1)]); }
    });
    return P;
  }
  /* 角ごとの 斜め・R の長さ（框・見切りの長さ）と、四角のままより増える・減る長さ */
  function info(o){ var c = (o && o.cut781) || {}, x0 = Math.min(o.x0, o.x1), x1 = Math.max(o.x0, o.x1), y0 = Math.min(o.y0, o.y1), y1 = Math.max(o.y0, o.y1), mx = Math.min(x1 - x0, y1 - y0) * 0.5, out = [];
    ["tl", "tr", "br", "bl"].forEach(function(k){ var q = cv(c[k]); if (!q) return; var a = Math.min(q.v, mx), len = q.t === "r" ? Math.PI * a / 2 : Math.SQRT2 * a; out.push({ k: k, t: q.t, v: a, len: len, diff: len - 2 * a }); }); return out; }
  function area(o){ var P = poly(o); if (!P) return 0; var s = 0; for (var i = 0; i < P.length; i++){ var a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2 / 1e6; }
  function at795(x0, y0, x1, y1){ try { var o = (typeof S !== "undefined" && S && S.tatami || []).filter(function(o){ return o && o.cut781 && Object.keys(o.cut781).length && Math.abs(Math.min(o.x0, o.x1) - x0) < 1 && Math.abs(Math.min(o.y0, o.y1) - y0) < 1 && Math.abs(Math.max(o.x0, o.x1) - x1) < 1 && Math.abs(Math.max(o.y0, o.y1) - y1) < 1; })[0]; return o ? poly(o) : null; } catch(e){ return null; } }   /* CAD-795：新しい平面図（S が別の物を指す所）から、その四角の角の形を聞く */
  window.KCUT781 = { v: 2, poly: poly, area: area, cv: cv, info: info, at: at795 };
  /* CAD-783：外形の辺と点を、S を別の名前で使っている所（新しい図面など）からも読めるように */
  function inPoly(p, P){ var c = false, i, j; for (i = 0, j = P.length - 1; i < P.length; j = i++){ if ((P[i][1] > p[1]) !== (P[j][1] > p[1]) && p[0] < (P[j][0] - P[i][0]) * (p[1] - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; } return c; }
  window.OUT783 = { get: function(){ try { if (typeof S === "undefined" || !S || !S.edges || !S.edges.length) return null; return { E: S.edges.slice(), P: pts() }; } catch(e){ return null; } }, inPoly: inPoly };
})();
