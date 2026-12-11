
/* ===== CAD-432（Opus）：間取りの編集画面（#plan、②間取りの時だけ）を見やすくする。翔伍がOKした提案（2026-11-20）。
   1) 寸法は2段だけ大きく：全体＋区切り（外壁の角と間仕切りの位置）。字は拡大縮小しても同じ大きさ（画面で13〜14px）。910の小さな数字の列・小さな寸法は画面では出さない（印刷の図面集は今まで通り）。
   2) 選んでいる間仕切りは、両側の壁までの寸法をオレンジの丸で大きく出す。
   3) 910の点を薄く出す（止まる所が見える）。
   4) 部屋は名前を大きく、広さは畳で（1畳＝1.62㎡、②寸法の画面と同じ）。1㎡未満の小さな所の数字は出さない。
   5) 新築・増築の間仕切りは図面らしい黒い線（内装リフォームの「新設＝オレンジ」は残す）。
   表示だけ。保存データ・見積・印刷用の図面には触らない。 */
(function(){
  "use strict";
  var NS = "http://www.w3.org/2000/svg", busy = false, lastSig = "", narrowKey = "";
  var css = document.createElement("style");
  css.textContent = "body.v432 #plan #dim424,body.v432 #plan .h432,body.v432 #plan #dimChain426{display:none!important}";   /* CAD-645：外周チェーン（小さい寸法）と view432 の大きい寸法が同じ寸法を二重に出し、tidyPlanLabels の回避が終わらなかった。二重を止める */
  document.head.appendChild(css);
  function on(){ return false; }   /* CAD-656（翔伍の指示 2026-11-26）：間取りの「絵のこだわり」を解除。view432の後付け表示（大きい寸法・字の隠し・数字の拡大・910の点）を止め、描いたまま出す。見積・保存データ・室内図・立体図には触らない */
  function el(tag, at, txt){ var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); if (txt != null) e.textContent = txt; return e; }
  var HIDE_FILL = ["rgb(194, 87, 26)", "rgb(30, 58, 138)", "rgb(138, 150, 163)"], HIDE_STROKE = ["#8a96a3", "#c2571a"];   /* CAD-442：#1E3A8A は外周の線にも使われていたので隠さない */
  function apply(){
    if (busy) return; busy = true;
    try {
      var sv = document.getElementById("plan"); if (!sv) return;
      var old = sv.querySelector("#v432"); if (old) old.remove();
      if (!on()){ document.body.classList.remove("v432"); return; }
      document.body.classList.add("v432");
      var sig0 = sig();
      var ctm = sv.getScreenCTM(); if (!ctm || !ctm.a) return;
      var k = 1 / ctm.a;                                  /* 画面1pxが図面の何単位か */
      var a = toMM([0, 0]), c = toMM([100, 100]), sx = 100 / (c[0] - a[0]), sy = 100 / (c[1] - a[1]);
      var P = function(x, y){ return [(x - a[0]) * sx, (y - a[1]) * sy]; };
      var b = bbox(), O0 = P(b.x0, b.y0), O1 = P(b.x1, b.y1);
      /* 小さな寸法・面積の字を隠す（印刷用の図面は別の部品なので影響なし） */
      sv.querySelectorAll("text").forEach(function(t){
        if (t.closest("#v432")) return;
        var f = getComputedStyle(t).fill, s = parseFloat(getComputedStyle(t).fontSize) || 0;
        if (HIDE_FILL.indexOf(f) >= 0 && s < 8) t.classList.add("h432");
        if (/㎡$/.test(t.textContent) && f === "rgb(91, 102, 115)") t.classList.add("h432");   /* CAD-647：㎡は画面では隠すだけ。以前は畳に変換して描き直し、部屋名の（○帖）と二重に出ていた（翔伍の指摘「1つの部屋で何個もある」）。部屋の大きさの表示は（○帖）1つに統一 */
        if (f === "rgb(37, 99, 176)" && s >= 10){ t.style.fontSize = (15 * k).toFixed(2) + "px"; t.style.fill = "#1d2a3a"; t.style.fontWeight = "900"; t.__tidy342 = 1; }   /* CAD-642：決めた数字に印を付け、後からの縮小に触らせない */
      });
      sv.querySelectorAll("line,path,polyline").forEach(function(l){
        if (l.closest("#v432")) return;
        var st = (l.getAttribute("stroke") || "").toLowerCase();
        if (HIDE_STROKE.indexOf(st) >= 0 && !l.closest("#dim424")) l.classList.add("h432");
        if (S.mode === "zo" && st === "#e8742c" && parseFloat(l.getAttribute("stroke-width")) >= 2) l.setAttribute("stroke", "#1d2a3a");
      });
      var g = el("g", {id: "v432", "pointer-events": "none"});
      /* 910の点 */
      var M4 = 910, dots = el("g", {fill: "#9fb3c8"}), pp = pts();
      for (var x = b.x0; x <= b.x1 + 1; x += M4) for (var y = b.y0; y <= b.y1 + 1; y += M4){
        if (typeof inside === "function" && !inside([x, y], pp) && !pp.some(function(q){ return Math.abs(q[0] - x) < 1 && Math.abs(q[1] - y) < 1; })) continue;
        var q = P(x, y); dots.appendChild(el("circle", {cx: q[0].toFixed(1), cy: q[1].toFixed(1), r: (1.3 * k).toFixed(2)}));
      }
      g.appendChild(dots);
      /* CAD-647：畳への変換描き直しは廃止（上の ㎡ 隠しに統一） */
      /* 寸法2段 */
      var parts = (S.parts2D || []).filter(function(z){ try { return pState(z) !== "remove"; } catch(e){ return true; } });
      var xs = [b.x0, b.x1], ys = [b.y0, b.y1];
      pp.forEach(function(q){ xs.push(q[0]); ys.push(q[1]); });
      parts.forEach(function(z){ if (Math.abs(z.x1 - z.x2) < 1) xs.push(z.x1); if (Math.abs(z.y1 - z.y2) < 1) ys.push(z.y1); });
      var uniq = function(arr){ arr = arr.map(function(v){ return Math.round(v); }).sort(function(p, q){ return p - q; }); var o = []; arr.forEach(function(v){ if (!o.length || v - o[o.length - 1] > 100) o.push(v); }); return o; };
      xs = uniq(xs); ys = uniq(ys);
      var col = "#1d2a3a", lw = (1 * k).toFixed(2), tk = 3.5 * k;
      var tick = function(X, Y){ return el("line", {x1: X - tk, y1: Y + tk, x2: X + tk, y2: Y - tk, stroke: col, "stroke-width": (1.4 * k).toFixed(2)}); };
      var lab = function(X, Y, v, fs, rot){ var t = el("text", {x: X.toFixed(1), y: Y.toFixed(1), "text-anchor": "middle", style: "font-size:" + (fs * k).toFixed(2) + "px;font-weight:800;fill:" + col}, fmt(v)); if (rot) t.setAttribute("transform", "rotate(-90 " + X.toFixed(1) + " " + Y.toFixed(1) + ")"); return t; };
      var room = function(px, fs){ return px > (String(fmt(2730)).length * fs * 0.62 + 4); };
      (xs.length > 2 ? [[xs, 18, 15], [[b.x0, b.x1], 42, 16]] : [[[b.x0, b.x1], 18, 16]]).forEach(function(row){   /* CAD-488：区切りが無い時は全体と同じ数字が2段に出るので1段だけ */
        var L = row[0], Y = O0[1] - row[1] * k;
        g.appendChild(el("line", {x1: P(L[0], 0)[0], y1: Y, x2: P(L[L.length - 1], 0)[0], y2: Y, stroke: col, "stroke-width": lw}));
        L.forEach(function(v){ g.appendChild(tick(P(v, 0)[0], Y)); });
        for (var i = 0; i < L.length - 1; i++){ var x1 = P(L[i], 0)[0], x2 = P(L[i + 1], 0)[0]; if (room((x2 - x1) / k, row[2])) g.appendChild(lab((x1 + x2) / 2, Y - 4 * k, L[i + 1] - L[i], row[2], false)); }
      });
      (ys.length > 2 ? [[ys, 18, 15], [[b.y0, b.y1], 42, 16]] : [[[b.y0, b.y1], 18, 16]]).forEach(function(row){
        var L = row[0], X = O0[0] - row[1] * k;
        g.appendChild(el("line", {x1: X, y1: P(0, L[0])[1], x2: X, y2: P(0, L[L.length - 1])[1], stroke: col, "stroke-width": lw}));
        L.forEach(function(v){ g.appendChild(tick(X, P(0, v)[1])); });
        for (var i = 0; i < L.length - 1; i++){ var y1 = P(0, L[i])[1], y2 = P(0, L[i + 1])[1]; if (room((y2 - y1) / k, row[2])) g.appendChild(lab(X - 4 * k, (y1 + y2) / 2, L[i + 1] - L[i], row[2], true)); }
      });
      /* 選んでいる間仕切り：両側の壁までの寸法 */
      try {
        if (typeof sel !== "undefined" && sel && sel.t === "p" && S.parts2D[sel.i]){
          var z = S.parts2D[sel.i], h = Math.abs(z.y1 - z.y2) < 1, at = h ? z.y1 : z.x1, mid = h ? (z.x1 + z.x2) / 2 : (z.y1 + z.y2) / 2;
          var walls = []; pp.forEach(function(q, i){ var r = pp[(i + 1) % pp.length]; walls.push({x1: q[0], y1: q[1], x2: r[0], y2: r[1]}); }); parts.forEach(function(w){ if (w !== z) walls.push(w); });
          var lo = null, hi = null;
          walls.forEach(function(w){
            var wh = Math.abs(w.y1 - w.y2) < 1, wv = Math.abs(w.x1 - w.x2) < 1; if (h ? !wh : !wv) return;
            var a0 = h ? Math.min(w.x1, w.x2) : Math.min(w.y1, w.y2), a1 = h ? Math.max(w.x1, w.x2) : Math.max(w.y1, w.y2); if (mid < a0 - 1 || mid > a1 + 1) return;
            var p = h ? w.y1 : w.x1; if (Math.abs(p - at) < 1) return;
            if (p < at && (lo === null || p > lo)) lo = p; if (p > at && (hi === null || p < hi)) hi = p;
          });
          var A = h ? P(z.x1, z.y1) : P(z.x1, z.y1), B = h ? P(z.x2, z.y2) : P(z.x2, z.y2);
          g.appendChild(el("line", {x1: A[0], y1: A[1], x2: B[0], y2: B[1], stroke: "#1B7A43", "stroke-width": (5 * k).toFixed(2), "stroke-linecap": "butt"}));   /* CAD-462：先端は四角（本人「先が丸いのが嫌」） */
          var chip = function(cx, cy, v){ var w2 = (String(fmt(v)).length * 9 + 16) * k, h2 = 22 * k, cf = v < 455 ? "#C62828" : "#1B7A43"; g.appendChild(el("rect", {x: (cx - w2 / 2).toFixed(1), y: (cy - h2 / 2).toFixed(1), width: w2.toFixed(1), height: h2.toFixed(1), rx: (h2 / 2).toFixed(1), fill: cf})); g.appendChild(el("text", {x: cx.toFixed(1), y: (cy + 5 * k).toFixed(1), "text-anchor": "middle", style: "font-size:" + (14 * k).toFixed(2) + "px;font-weight:900;fill:#fff"}, fmt(v))); };
          [[lo, -1], [hi, 1]].forEach(function(e){
            if (e[0] === null) return;
            var p1 = h ? P(mid, at) : P(at, mid), p2 = h ? P(mid, e[0]) : P(e[0], mid);
            g.appendChild(el("line", {x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1], stroke: "#1B7A43", "stroke-width": (1.3 * k).toFixed(2), "stroke-dasharray": (4 * k) + " " + (3 * k)}));
            chip((p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2, Math.round(Math.abs(e[0] - at)));
          });
          /* CAD-433：動かして狭くなったら、その場で知らせる（狭い状態に入った時に1回だけ） */
          var dmin = Math.min(lo === null ? 1e9 : at - lo, hi === null ? 1e9 : hi - at), nk = sel.i + ":" + Math.round(at);
          if (dmin < 455){ if (narrowKey !== nk){ narrowKey = nk; try { toast("狭すぎます：すき間 芯々" + fmt(Math.round(dmin)) + "（内法 約" + fmt(Math.max(0, Math.round(dmin) - 130)) + "mm）。人は通れません"); } catch(e){} } }
          else narrowKey = "";
        }
      } catch(e){}
      /* CAD-433：部屋をタップした時、その部屋の内法（芯々−壁130）を青い丸で出す */
      try {
        var rp = HB.__roomPt433 && HB.__roomPt433();
        if (rp && typeof roomsCalc === "function"){
          var R = roomsCalc(), ci = Math.floor((rp[0] - R.b.x0) / R.st), cj = Math.floor((rp[1] - R.b.y0) / R.st), cid = R.comp[cj * R.NX + ci], rm = R.rooms.find(function(r){ return r.cid === cid; });
          if (rm){
            var i0 = 1e9, i1 = -1, j0 = 1e9, j1 = -1; rm.cells.forEach(function(cc){ var ii = cc % R.NX, jj = Math.floor(cc / R.NX); if (ii < i0) i0 = ii; if (ii > i1) i1 = ii; if (jj < j0) j0 = jj; if (jj > j1) j1 = jj; });
            var X0 = R.b.x0 + i0 * R.st, X1 = R.b.x0 + (i1 + 1) * R.st, Y0 = R.b.y0 + j0 * R.st, Y1 = R.b.y0 + (j1 + 1) * R.st, rect = rm.cells.length >= 0.9 * (i1 - i0 + 1) * (j1 - j0 + 1);
            var near = function(v, L){ var bst = v, bd = 260; L.forEach(function(w){ var d = Math.abs(w - v); if (d < bd){ bd = d; bst = w; } }); return bst; };   /* 端を一番近い壁の芯にそろえる */
            X0 = near(X0, xs); X1 = near(X1, xs); Y0 = near(Y0, ys); Y1 = near(Y1, ys);
            var wIn = Math.round(X1 - X0 - 130), dIn = Math.round(Y1 - Y0 - 130);
            try { if (typeof uchi954 === "function"){ var u954 = uchi954({x0: X0, x1: X1, y0: Y0, y1: Y1, w: X1 - X0, h: Y1 - Y0}); wIn = Math.round(u954.w); dIn = Math.round(u954.h); } } catch(e954){}   /* CAD-954：壁の中（壁ごとの柱・ボード）で内法 */
            var bchip = function(cx, cy, t){ var w2 = (t.length * 8.6 + 16) * k, h2 = 22 * k; g.appendChild(el("rect", {x: (cx - w2 / 2).toFixed(1), y: (cy - h2 / 2).toFixed(1), width: w2.toFixed(1), height: h2.toFixed(1), rx: (h2 / 2).toFixed(1), fill: "#1a73e8"})); g.appendChild(el("text", {x: cx.toFixed(1), y: (cy + 5 * k).toFixed(1), "text-anchor": "middle", style: "font-size:" + (13.5 * k).toFixed(2) + "px;font-weight:900;fill:#fff"}, t)); };
            var q0 = P(X0, Y0), q1 = P(X1, Y1), pre = rect ? "内法 " : "最大 ";
            g.appendChild(el("rect", {x: q0[0].toFixed(1), y: q0[1].toFixed(1), width: (q1[0] - q0[0]).toFixed(1), height: (q1[1] - q0[1]).toFixed(1), fill: "rgba(26,115,232,.06)", stroke: "#1a73e8", "stroke-width": (2 * k).toFixed(2), "stroke-dasharray": (6 * k) + " " + (4 * k)}));
            bchip((q0[0] + q1[0]) / 2, q1[1] - 16 * k, pre + fmt(wIn));
            var cy0 = (q0[1] + q1[1]) / 2, cx0 = q0[0] + 16 * k, t2 = pre + fmt(dIn), w3 = (t2.length * 8.6 + 16) * k, gg = el("g", {transform: "rotate(-90 " + cx0.toFixed(1) + " " + cy0.toFixed(1) + ")"});
            gg.appendChild(el("rect", {x: (cx0 - w3 / 2).toFixed(1), y: (cy0 - 11 * k).toFixed(1), width: w3.toFixed(1), height: (22 * k).toFixed(1), rx: (11 * k).toFixed(1), fill: "#1a73e8"})); gg.appendChild(el("text", {x: cx0.toFixed(1), y: (cy0 + 5 * k).toFixed(1), "text-anchor": "middle", style: "font-size:" + (13.5 * k).toFixed(2) + "px;font-weight:900;fill:#fff"}, t2)); g.appendChild(gg);
          }
        }
      } catch(e){}
      var poly = sv.querySelector("polygon"); sv.appendChild(g);
      if (poly && dots.parentNode === g){ var dg = dots; g.removeChild(dg); dg.setAttribute("id", "v432d"); var ex = sv.querySelector("#v432d"); if (ex) ex.remove(); poly.parentNode.insertBefore(dg, poly.nextSibling); }
      lastSig = sig0;
    } catch(e){} finally { busy = false; }
  }
  function sig(){ try { var sv = document.getElementById("plan"), ctm = sv.getScreenCTM(); return [on(), ctm ? ctm.a.toFixed(4) : 0, typeof sel !== "undefined" && sel ? sel.t + sel.i : "", (HB.__roomPt433 && HB.__roomPt433() || []).join(","), (function(){ try { return sel && sel.t === "p" ? JSON.stringify(S.parts2D[sel.i]) : ""; } catch(e){ return ""; } })(), (S.parts2D || []).length, !!sv.querySelector("#v432"), S.mode].join("|"); } catch(e){ return ""; } }
  try {
    if (typeof drawPlan === "function" && !drawPlan.__v432){ var d0 = drawPlan; window.drawPlan = function(){ var r = d0.apply(this, arguments); try { apply(); } catch(e){} return r; }; window.drawPlan.__v432 = true; }
  } catch(e){}
  try { var pl = document.getElementById("plan"); if (pl) new MutationObserver(function(){ if (busy) return; var s = document.getElementById("plan"); if (on() && !s.querySelector("#v432")) apply(); }).observe(pl, {childList: true}); } catch(e){}
  setInterval(function(){ try { if (window.HB && HB.__pinch153State && HB.__pinch153State().mode === "pinch") return; } catch(e){} if (sig() !== lastSig) apply(); }, 300);   /* CAD-643：ピンチ中は引き伸ばしだけにして、寸法の付け直しは指を離してから1回だけ */
  apply();
})();
