// @block dz1197
/* CAD-1197：図面集の字が重ならないように、重なった字を少しずらす（翔伍の決まり：どの紙でも字の重なりはだめ）
   見回り（12/18）で、確認の家の図面集に字の重なりが71か所（矩計図18・立面図12・電灯コンセント図8 ほか）見つかった。
   図面集を作った後（dzOpen411 の後）に、紙ごとに：
   ・字の四角（上下の空きを除いた所）どうしが重なっていたら、小さい字の方（同じなら後に描いた方）を動かす
   ・動かす向きは、その字の上・下・左・右の順に、字の高さの 0.6〜1.6倍。ほかの字と重ならず、枠の外に出ない所が見つかった時だけ動かす
   ・白い縁取りの重ね（同じ字を同じ所に2回）は一緒に動かす。題の欄（紙の下の帯）の字は動かさない
   画面・印刷・画像で保存（どれも図面集の画面の絵を使う）が全部そろう。見積・寸法の数は変えない */
(function(){
  "use strict";
  var orig = window.dzOpen411; if (typeof orig !== "function") return;
  var WAKU = { x0: 21, y0: 11, x1: 409, y1: 244 };   /* 紙の中で図を描く所（題の欄＝下の帯は動かさない） */
  function pt(M, x, y){ return { x: M.a * x + M.c * y + M.e, y: M.b * x + M.d * y + M.f }; }
  function axes(P){ return P.map(function(p, i){ var q = P[(i + 1) % P.length]; return { x: -(q.y - p.y), y: q.x - p.x }; }); }
  function proj(P, a){ var lo = Infinity, hi = -Infinity; P.forEach(function(p){ var v = p.x * a.x + p.y * a.y; if (v < lo) lo = v; if (v > hi) hi = v; }); return [lo, hi]; }
  function kas(A, B){ var ax = axes(A).concat(axes(B)); for (var i = 0; i < ax.length; i++){ var a = proj(A, ax[i]), b = proj(B, ax[i]); if (a[1] <= b[0] || b[1] <= a[0]) return false; } return true; }
  function box(P){ var xs = P.map(function(p){ return p.x; }), ys = P.map(function(p){ return p.y; }); return { x0: Math.min.apply(null, xs), x1: Math.max.apply(null, xs), y0: Math.min.apply(null, ys), y1: Math.max.apply(null, ys) }; }
  /* 線（壁・寸法線・引き出し線）：字を動かす先は、線をまたぐ数がいちばん少ない所にする */
  function sen(root, Ri){
    var S = [];
    var add = function(M, L, close){ for (var i = 0; i + 1 < L.length + (close ? 1 : 0); i++){ var p = pt(M, L[i][0], L[i][1]), q = pt(M, L[(i + 1) % L.length][0], L[(i + 1) % L.length][1]); S.push({ p: p, q: q, b: { x0: Math.min(p.x, q.x), x1: Math.max(p.x, q.x), y0: Math.min(p.y, q.y), y1: Math.max(p.y, q.y) } }); } };
    root.querySelectorAll("line,polyline,polygon,rect,path").forEach(function(el){
      var cs = getComputedStyle(el); if (!cs.stroke || cs.stroke === "none" || /255, 255, 255/.test(cs.stroke) || cs.display === "none") return;
      var sc = el.getScreenCTM(); if (!sc) return; var M = Ri.multiply(sc), t = el.tagName.toLowerCase();
      try {
        if (t === "line") add(M, [[el.x1.baseVal.value, el.y1.baseVal.value], [el.x2.baseVal.value, el.y2.baseVal.value]]);
        else if (t === "rect"){ var x = el.x.baseVal.value, y = el.y.baseVal.value, w = el.width.baseVal.value, h = el.height.baseVal.value; if (w > 380 || h > 260) return; add(M, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true); }
        else if (t === "path"){ var d = el.getAttribute("d") || "", tok = d.match(/[MLHVZmlhvz]|-?\d*\.?\d+(?:e-?\d+)?/g) || [], L = [], cx = 0, cy = 0, c = "M", k = 0;
          if (/[CcQqAaSsTt]/.test(d)) return;
          while (k < tok.length){ var x2 = tok[k]; if (/[A-Za-z]/.test(x2)){ c = x2; k++; if (c === "Z" || c === "z"){ if (L.length > 1) L.push(L[0].slice()); add(M, L); L = []; } continue; }
            if (c === "M" || c === "L"){ cx = +tok[k]; cy = +tok[k + 1]; k += 2; if (c === "M" && L.length > 1){ add(M, L); L = []; } if (c === "M") L = []; L.push([cx, cy]); if (c === "M") c = "L"; }
            else if (c === "m" || c === "l"){ cx += +tok[k]; cy += +tok[k + 1]; k += 2; if (c === "m"){ if (L.length > 1) add(M, L); L = []; } L.push([cx, cy]); if (c === "m") c = "l"; }
            else if (c === "H"){ cx = +tok[k++]; L.push([cx, cy]); } else if (c === "h"){ cx += +tok[k++]; L.push([cx, cy]); }
            else if (c === "V"){ cy = +tok[k++]; L.push([cx, cy]); } else if (c === "v"){ cy += +tok[k++]; L.push([cx, cy]); }
            else k++; }
          if (L.length > 1) add(M, L); }
        else { var pp = (el.getAttribute("points") || "").trim().split(/[\s,]+/).map(Number), Q = []; for (var i = 0; i + 1 < pp.length; i += 2) Q.push([pp[i], pp[i + 1]]); if (Q.length > 1) add(M, Q, t === "polygon"); }
      } catch(e){}
    });
    return S;
  }
  function kosu(S, P, b){   /* 四角をまたぐ線の数 */
    var n = 0, cr = function(a, b2, c, d){ var d1 = (b2.x - a.x) * (c.y - a.y) - (b2.y - a.y) * (c.x - a.x), d2 = (b2.x - a.x) * (d.y - a.y) - (b2.y - a.y) * (d.x - a.x), d3 = (d.x - c.x) * (a.y - c.y) - (d.y - c.y) * (a.x - c.x), d4 = (d.x - c.x) * (b2.y - c.y) - (d.y - c.y) * (b2.x - c.x); return d1 * d2 < 0 && d3 * d4 < 0; };
    for (var i = 0; i < S.length; i++){ var s = S[i]; if (s.b.x1 < b.x0 || s.b.x0 > b.x1 || s.b.y1 < b.y0 || s.b.y0 > b.y1) continue;
      for (var k = 0; k < 4; k++) if (cr(s.p, s.q, P[k], P[(k + 1) % 4])) { n++; break; } }
    return n;
  }
  function fix(root){
    var R = root.getScreenCTM(); if (!R) return 0; var Ri = R.inverse(), T = [], SEG = sen(root, Ri);
    root.querySelectorAll("text").forEach(function(el){
      var s = (el.textContent || "").trim(); if (!s) return;
      var cs = getComputedStyle(el); if (cs.display === "none" || cs.visibility === "hidden") return;
      var bb; try { bb = el.getBBox(); } catch(e){ return; } if (!bb.width || !bb.height) return;
      var sc = el.getScreenCTM(); if (!sc) return; var M = Ri.multiply(sc);
      var P = [pt(M, bb.x + bb.width * .02, bb.y + bb.height * .15), pt(M, bb.x + bb.width * .98, bb.y + bb.height * .15), pt(M, bb.x + bb.width * .98, bb.y + bb.height * .85), pt(M, bb.x + bb.width * .02, bb.y + bb.height * .85)];
      var a0 = pt(M, bb.x, bb.y), a1 = pt(M, bb.x, bb.y + bb.height), hgt = Math.hypot(a1.x - a0.x, a1.y - a0.y);
      var halo = /255, 255, 255/.test(cs.stroke || "") && (parseFloat(cs.strokeWidth) || 0) > 0;
      T.push({ el: el, s: s, M: M, P: P, b: box(P), h: hgt, halo: halo, grp: null });
    });
    /* 字の後ろに敷いた白い四角も、字と一緒に動かす（置いていくと、そこだけ線が消えて見える） */
    var W = [];
    root.querySelectorAll("rect").forEach(function(el){ var cs = getComputedStyle(el); if (!/^rgb\(255, 255, 255\)$/.test(cs.fill || "")) return; var w = el.width.baseVal.value, h = el.height.baseVal.value; if (!w || !h) return; var sc = el.getScreenCTM(); if (!sc) return; var M = Ri.multiply(sc), x = el.x.baseVal.value, y = el.y.baseVal.value; var P = [pt(M, x, y), pt(M, x + w, y), pt(M, x + w, y + h), pt(M, x, y + h)], b = box(P); if (b.x1 - b.x0 > 60 || b.y1 - b.y0 > 20) return; W.push({ el: el, M: M, b: b, used: false }); });
    T.forEach(function(t){ var cx = (t.b.x0 + t.b.x1) / 2, cy = (t.b.y0 + t.b.y1) / 2, ta = (t.b.x1 - t.b.x0) * (t.b.y1 - t.b.y0) || 1; t.bg = W.filter(function(w){ return !w.used && w.b.x0 <= cx && cx <= w.b.x1 && w.b.y0 <= cy && cy <= w.b.y1 && (w.b.x1 - w.b.x0) * (w.b.y1 - w.b.y0) < ta * 4; }); t.bg.forEach(function(w){ w.used = true; }); });
    /* 縁取りの重ね（同じ字・同じ所）は1つのまとまりに */
    T.forEach(function(a, i){ if (a.grp) return; a.grp = [a]; for (var j = i + 1; j < T.length; j++){ var b = T[j]; if (!b.grp && b.s === a.s && Math.abs((b.b.x0 + b.b.x1) - (a.b.x0 + a.b.x1)) < .8 && Math.abs((b.b.y0 + b.b.y1) - (a.b.y0 + a.b.y1)) < .8){ b.grp = a.grp; a.grp.push(b); } } });
    var main = T.filter(function(t){ return t.grp[0] === t; });   /* まとまりの代表（重なりはこれで見る） */
    var hit = function(t, P, b){ for (var k = 0; k < main.length; k++){ var o = main[k]; if (o === t || o.b.x1 <= b.x0 || b.x1 <= o.b.x0 || o.b.y1 <= b.y0 || b.y1 <= o.b.y0) continue; if (kas(P, o.P)) return true; } return false; };
    var moved = 0;
    for (var pass = 0; pass < 2; pass++){
      for (var i = 0; i < main.length; i++){
        var a = main[i];
        for (var j = i + 1; j < main.length; j++){
          var b = main[j];
          if (a.b.x1 <= b.b.x0 || b.b.x1 <= a.b.x0 || a.b.y1 <= b.b.y0 || b.b.y1 <= a.b.y0 || !kas(a.P, b.P)) continue;
          var mv = a.h < b.h - .05 ? a : b;   /* 小さい字（同じなら後に描いた方）を動かす */
          if (mv.b.y1 > WAKU.y1 || mv.b.y0 < WAKU.y0) { mv = mv === a ? b : a; if (mv.b.y1 > WAKU.y1 || mv.b.y0 < WAKU.y0) continue; }
          var M = mv.M, ul = Math.hypot(M.a, M.b) || 1, vl = Math.hypot(M.c, M.d) || 1;
          var u = { x: M.a / ul, y: M.b / ul }, v = { x: M.c / vl, y: M.d / vl }, H = Math.max(mv.h, .8), done = false;
          var dirs = [{ x: -v.x, y: -v.y }, { x: v.x, y: v.y }, { x: -u.x, y: -u.y }, { x: u.x, y: u.y }], best = null;
          for (var st = 0.6; st <= 1.61; st += 0.5){
            for (var d = 0; d < dirs.length; d++){
              var dx0 = dirs[d].x * H * st, dy0 = dirs[d].y * H * st;
              var P2 = mv.P.map(function(p){ return { x: p.x + dx0, y: p.y + dy0 }; }), b2 = box(P2);
              if (b2.x0 < WAKU.x0 || b2.x1 > WAKU.x1 || b2.y0 < WAKU.y0 || b2.y1 > WAKU.y1) continue;
              if (hit(mv, P2, b2)) continue;
              var n = kosu(SEG, P2, b2) * 10 + st;   /* 線をまたがない所 → 近い所 の順 */
              if (!best || n < best.n) best = { n: n, dx: dx0, dy: dy0 };
            }
          }
          if (best){ var dx = best.dx, dy = best.dy;
              var ido = function(el, m){ var det = m.a * m.d - m.b * m.c; if (!det) return; var lx = (m.d * dx - m.c * dy) / det, ly = (-m.b * dx + m.a * dy) / det; el.setAttribute("transform", ((el.getAttribute("transform") || "") + " translate(" + lx.toFixed(3) + " " + ly.toFixed(3) + ")").trim()); };
              mv.grp.forEach(function(t){ (t.bg || []).forEach(function(w){ ido(w.el, w.M); w.M = { a: w.M.a, b: w.M.b, c: w.M.c, d: w.M.d, e: w.M.e + dx, f: w.M.f + dy }; }); });
              mv.grp.forEach(function(t){
                var m = t.M, det = m.a * m.d - m.b * m.c; if (!det) return;
                var lx = (m.d * dx - m.c * dy) / det, ly = (-m.b * dx + m.a * dy) / det;
                t.el.setAttribute("transform", ((t.el.getAttribute("transform") || "") + " translate(" + lx.toFixed(3) + " " + ly.toFixed(3) + ")").trim());
                t.M = { a: m.a, b: m.b, c: m.c, d: m.d, e: m.e + dx, f: m.f + dy }; t.P = t.P.map(function(p){ return { x: p.x + dx, y: p.y + dy }; }); t.b = box(t.P);
              });
              mv.el.setAttribute("data-z1197", "1"); moved++; done = true;
          }
        }
      }
    }
    return moved;
  }
  function fixAll(){ var bx = document.getElementById("dz411"), n = 0; if (bx) bx.querySelectorAll(".dzSheet svg.dzSvg").forEach(function(sv){ try { n += fix(sv); } catch(e){} }); return n; }
  window.dzOpen411 = function(){ var r = orig.apply(this, arguments); try { fixAll(); } catch(e){} return r; };
  window.DZ1197 = { fix: fix, fixAll: fixAll };
})();
