
/* ===== CAD-318：間取りで間仕切りをなぞっている間の長さ表示（近未来HUD風） =====
   本人の決定（2026-11-16）：見た目はゲーム風候補4「近未来HUD風」（水色の
   ホログラム調・角のある細い枠＋小さな装飾）。出すのは間取りの間仕切り
   なぞりだけ（描く画面は基準が無いので出さない＝CAD-314 の決着のまま）。
   数字は「今なぞっている一辺」の長さだけ：CAD-127 の pdFinish の採用計算
   （複製、下記）で断片に元の辺の番号を付け、最後の辺に属する断片の合計を
   出す。角を曲がると数字は新しい辺の長さに切り替わる。
   一辺が 455 の倍数にぴったりなった時だけ数字の色を金色（#FFB300）に変える。
   枠の下には同じ長さを尺で小さく出す（1尺＝910/3mm・「7尺5寸」の形）。
   なぞりの観察は #slotM の pointer イベントを横で見るだけ（本体の処理は
   止めない）。点の集め方（2 SVG単位未満は足さない）と巻き戻し（CAD-318 で
   本体に入れた物と同じ物差し）も本体に合わせ、本体の mm 点列と一致させる。
   なぞっている間だけ 910 ピッチのマス目（外形の基準に揃えた格子の線）を
   出す。CAD-321 でドットからマス目に変更（本人の実機指摘 2026-11-17：
   ドットは「分かりにくい」→「マス目の方がわかりやすい」）。
   CAD-315 の見張り（MutationObserver＋タイマー＋ピンチ判定との照合）も維持。
   CAD-446（2026-11-20 本人の決定）：見た目を候補1「線のそばの小さいタグ」へ
   作り替え（濃紺 #182A4A のタグ＋白い数字だけ）。ゲーム風HUD（大きな
   パネル・装飾・下段の別単位）は廃止。同時表示も廃止し、出るのは単位の
   設定（gosei-unit-v1）で選んだ単位だけ。タグの大きさは画面基準で固定し、
   ピンチ拡大しても大きくならない。置き場所は今なぞっている辺の中点のそば。
   なぞりの追跡・長さの計算・マス目・見張りは CAD-318 のまま。 */
(function(){ "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var hud = null, digT = null, tagBg = null, dotsG = null, dotsKey = "";
  var segGeo318 = null;   /* CAD-446: 今なぞっている辺（mm・タグの置き場所用） */
  var rafPend = false, curVal = null, suppress = false;
  var trk = null;
  var ptrs = new Set();
  var planObs = null, obsFor = null;
  /* CAD-315: ピンチ判定（CAD-153）の公開状態。{mode: idle/one/pinch/dead, n: 指の数} */
  function gate318(){
    try { return (typeof HB !== "undefined" && HB.__pinch153State) ? HB.__pinch153State() : null; }
    catch(e){ return null; }
  }
  function resync318(){ ptrs.clear(); trk = null; suppress = false; wdStop318(); hideAll318(); }
  var wd = null;
  function wdStart318(){ if (wd) return; wd = setInterval(function(){ if (!trk){ wdStop318(); return; } queue318(); }, 150); }
  function wdStop318(){ if (wd){ clearInterval(wd); wd = null; } }
  function $(id){ return document.getElementById(id); }
  function fmtV318(v){ return Math.round(v).toLocaleString("ja-JP"); }
  /* 尺表示：1尺＝910/3mm（910mm＝3尺のモジュール）。分まで出し、0の位は省く */
  function shaku318(v){
    var bun = Math.round(v * 300 / 910);
    if (bun <= 0) return "0";
    var sk = Math.floor(bun / 100), sn = Math.floor((bun % 100) / 10), bu = bun % 10, s = "";
    if (sk) s += sk + "尺";
    if (sn) s += sn + "寸";
    if (bu) s += bu + "分";
    return s || "0";
  }
  /* 本体（CAD-127）の巻き戻しと同じ物差し：逆向きに動いた時、近くにある
     昔の点の添字を返す（無ければ -1） */
  function rewindIdx318(sv, p){
    var n = sv.length;
    if (n < 5) return -1;
    var hd = sv[n - 1], bk = sv[n - 5];
    var hx = hd[0] - bk[0], hy = hd[1] - bk[1], hl = Math.hypot(hx, hy);
    var mx = p[0] - hd[0], my = p[1] - hd[1], ml = Math.hypot(mx, my);
    if (!(hl > 3 && ml > 1 && (mx * hx + my * hy) < -0.5 * ml * hl)) return -1;
    for (var i = n - 2; i >= 0; i--){
      if (Math.hypot(p[0] - sv[i][0], p[1] - sv[i][1]) <= 10) return i;
    }
    return -1;
  }
  /* 「今なぞっている一辺」の長さ：採用計算（複製）で断片に元の辺の番号を
     付け、最後の辺に属する断片だけを合計する */
  function curSegVal318(mm){
    try {
      if (!mm || mm.length < 4) return null;
      var travel = 0, i;
      for (i = 1; i < mm.length; i++) travel += Math.hypot(mm[i][0] - mm[i - 1][0], mm[i][1] - mm[i - 1][1]);
      if (travel < 150) return null;
      var qs = null;
      var bent = pdRuns314(mm);
      if (bent){
        var cand = [];
        for (var r = 0; r < bent.runs.length; r++){
          var sg = pdSegment314(bent.runs[r]);
          if (!pdValidSeg314(sg)){ cand = null; break; }
          cand.push(sg);
        }
        if (cand){
          pdJoinSegs314(cand, bent.corners);
          for (var v = 0; v < cand.length; v++) if (!pdValidSeg314(cand[v])){ cand = null; break; }
          if (cand) qs = cand;
        }
      }
      if (!qs){
        var q = pdSegment314(mm);
        if (!pdValidSeg314(q)) return null;
        qs = [q];
      }
      var pieces = [];
      qs.forEach(function(s, j){ pdSplit314(s).forEach(function(p){ p.__s318 = j; pieces.push(p); }); });
      pieces = pdTrimSegs314(pieces);
      if (!pieces.length) return null;
      var last = qs.length - 1, cur = 0, any = false;
      segGeo318 = { x1: qs[last].x1, y1: qs[last].y1, x2: qs[last].x2, y2: qs[last].y2 };
      pieces.forEach(function(p){ if (p.__s318 === last){ cur += Math.hypot(p.x2 - p.x1, p.y2 - p.y1); any = true; } });
      if (!any) return null;
      return Math.round(cur);
    } catch(e){ return null; }
  }
  function el318(name, attrs){
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }
  /* CAD-446：タグの組み立て（候補1：濃紺の小さいタグ＋白い数字だけ。
     ゲーム風HUDのパネル・装飾は廃止） */
  function build318(){
    var s = $("plan"); if (!s) return false;
    if (hud && hud.parentNode === s && digT) return true;
    hud = el318("g", {id: "tag446", "pointer-events": "none"});
    hud.style.display = "none";
    tagBg = el318("rect", {fill: "#182A4A"});
    hud.appendChild(tagBg);
    digT = el318("text", {"text-anchor": "middle", fill: "#FFFFFF"});
    hud.appendChild(digT);
    s.appendChild(hud);
    return true;
  }
  /* CAD-446：タグの大きさと置き場所。
     大きさは画面基準で固定：viewBox の幅と画面の実表示幅の比から
     「画面1px＝何SVG単位か」を出し、数字は画面で約15px・タグの高さ
     約27px にそろえる。ピンチ拡大（SVG の CSS 幅が広がる）でも
     画面上の大きさは変わらない。
     置き場所は今なぞっている辺（segGeo318・mm）の中点のそば。辺の
     向きの横へタグ半分＋少しだけ離し、viewBox の外に出そうなら
     反対側へ回す。最後は viewBox の内側へ収める。 */
  function layout446(){
    var s = $("plan"); if (!s || !hud || !digT || !tagBg) return;
    var vb = null; try { vb = s.viewBox && s.viewBox.baseVal; } catch(e){}
    if (!vb || !(vb.width > 0)) return;
    var rc = null; try { rc = s.getBoundingClientRect(); } catch(e){}
    if (!rc || !(rc.width > 0)) return;
    var pw = vb.width / rc.width;
    var fs = 15 * pw;
    digT.setAttribute("style", "font-size:" + fs + "px;font-weight:800");
    var tw = 0;
    try { tw = digT.getComputedTextLength(); } catch(e){}
    if (!(tw > 0)) tw = fs * 0.62 * String(digT.textContent || "").length;
    var w = tw + 18 * pw, h = 27 * pw;
    tagBg.setAttribute("rx", 7 * pw);
    tagBg.setAttribute("width", w);
    tagBg.setAttribute("height", h);
    var cx = null, cy = null;
    var T = (typeof HB !== "undefined") ? HB.__planT : null;
    if (segGeo318 && T && T.s > 0){
      var ax = segGeo318.x1 * T.s + T.ox, ay = segGeo318.y1 * T.s + T.oy;
      var bx = segGeo318.x2 * T.s + T.ox, by = segGeo318.y2 * T.s + T.oy;
      var dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy);
      var mx = (ax + bx) / 2, my = (ay + by) / 2;
      if (L > 1){
        var nx = -dy / L, ny = dx / L, off = h / 2 + 7 * pw;
        cx = mx + nx * off; cy = my + ny * off;
        if (cx - w / 2 < vb.x + 2 || cx + w / 2 > vb.x + vb.width - 2 || cy - h / 2 < vb.y + 2 || cy + h / 2 > vb.y + vb.height - 2){ cx = mx - nx * off; cy = my - ny * off; }
      } else { cx = mx; cy = my; }
    }
    if (cx == null && trk && trk.sv && trk.sv.length){
      var lp = trk.sv[trk.sv.length - 1];
      cx = lp[0]; cy = lp[1] - h - 12 * pw;
    }
    if (cx == null) return;
    cx = Math.max(vb.x + w / 2 + 2, Math.min(vb.x + vb.width - w / 2 - 2, cx));
    cy = Math.max(vb.y + h / 2 + 2, Math.min(vb.y + vb.height - h / 2 - 2, cy));
    tagBg.setAttribute("x", cx - w / 2);
    tagBg.setAttribute("y", cy - h / 2);
    digT.setAttribute("x", cx);
    digT.setAttribute("y", cy + fs * 0.36);
  }
  /* 910 ピッチのマス目（外形の基準 x0/y0 から 910mm 間隔の格子の線・1本の path）
     CAD-321：CAD-318 のドットは本人の実機で「分かりにくい」となりマス目に変更。
     線の位置・ピッチ・基準・出る条件はドットと同じ。壁・寸法・部屋ラベルより
     目立たせないよう、細い線＋半透明の青にする。要素の id は grid318。 */
  function dotsShow318(){
    var s = $("plan"); if (!s) return;
    try {
      var T = (typeof HB !== "undefined") ? HB.__planT : null; if (!T) return;
      var b = bbox();
      var key = [T.ox, T.oy, T.s, b.x0, b.y0, b.x1, b.y1].join("|");
      if (dotsG && dotsG.parentNode === s && dotsKey === key){ dotsG.style.display = ""; return; }
      if (dotsG && dotsG.parentNode) dotsG.remove();
      var vb = null; try { vb = s.viewBox && s.viewBox.baseVal; } catch(e){}
      var W = vb && vb.width > 0 ? vb.width : 360;
      var sw = Math.max(0.55, 0.8 * W / 360), dstr = "";
      var X0 = b.x0 * T.s + T.ox, X1 = b.x1 * T.s + T.ox;
      var Y0 = b.y0 * T.s + T.oy, Y1 = b.y1 * T.s + T.oy;
      for (var gx = b.x0; gx <= b.x1 + 1; gx += 910){
        var cx = gx * T.s + T.ox;
        dstr += "M " + cx.toFixed(2) + " " + Y0.toFixed(2) + " L " + cx.toFixed(2) + " " + Y1.toFixed(2) + " ";
      }
      for (var gy = b.y0; gy <= b.y1 + 1; gy += 910){
        var cy = gy * T.s + T.oy;
        dstr += "M " + X0.toFixed(2) + " " + cy.toFixed(2) + " L " + X1.toFixed(2) + " " + cy.toFixed(2) + " ";
      }
      dotsG = el318("path", {id: "grid318", d: dstr, fill: "none", stroke: "rgba(46,96,140,.5)", "stroke-width": sw.toFixed(2), "pointer-events": "none"});
      if (hud && hud.parentNode === s) s.insertBefore(dotsG, hud); else s.appendChild(dotsG);
      dotsKey = key;
    } catch(e){}
  }
  function dotsHide318(){ if (dotsG) dotsG.style.display = "none"; }
  function hide318(){ curVal = null; if (hud) hud.style.display = "none"; }
  function hideAll318(){ hide318(); dotsHide318(); }
  function upd318(){
    rafPend = false;
    if (suppress || !trk || ptrs.size !== 1){ hideAll318(); return; }
    if (trk.touch && trk.gSeen){
      var gs = gate318();
      if (gs && (gs.mode === "pinch" || gs.mode === "dead" || gs.n !== 1)){ resync318(); return; }
    }
    var v = curSegVal318(trk.mm);
    if (v == null){ hide318(); return; }
    if (!build318()) return;
    curVal = v;
    /* CAD-446：出すのは単位の設定で選んだ単位だけ（同時表示はしない） */
    var un318 = (typeof unit319 === "function") ? unit319() : "mm";
    var t = un318 === "shaku" ? shaku318(v) : fmtV318(v);
    if (digT.textContent !== t) digT.textContent = t;
    if (hud.style.display === "none") hud.style.display = "";
    layout446();
  }
  function queue318(){ if (!rafPend){ rafPend = true; requestAnimationFrame(upd318); } }
  /* CAD-315 の見張り：なぞり中に #plan が描き直されると HUD・マス目ごと
     消えるので、子要素の変化を見て付け直す */
  function watch318(){
    var s = $("plan"); if (!s) return;
    if (obsFor === s && planObs) return;
    if (planObs){ try { planObs.disconnect(); } catch(e){} }
    obsFor = s;
    try {
      planObs = new MutationObserver(function(){
        if (!trk || suppress) return;
        if (!hud || hud.parentNode !== s) queue318();
        if (!dotsG || dotsG.parentNode !== s) dotsShow318();
      });
      planObs.observe(s, { childList: true, subtree: true });
    } catch(e){ planObs = null; }
  }
  function attach318(){
    watch318();
    var slot = $("slotM"); if (!slot || slot.__len318) return; slot.__len318 = true;
    slot.addEventListener("pointerdown", function(e){
      var gst = (e.pointerType === "touch") ? gate318() : null;
      if (gst && gst.n === 1){ ptrs.clear(); suppress = false; }
      ptrs.add(e.pointerId);
      if (e.isPrimary === false || ptrs.size >= 2){ suppress = true; hideAll318(); return; }
      try {
        if (!HB.__partDraw || !HB.__pageM || typeof S === "undefined" || !S.edges) return;
        if (e.target.closest && e.target.closest("button")) return;
        if (typeof enclMode !== "undefined" && enclMode) return;
        if ((typeof tatMode !== "undefined" && tatMode) || (typeof eraMode !== "undefined" && eraMode)) return;
        if (HB.__delMode) return;
        var p = planPt(e);
        trk = { id: e.pointerId, sv: [p], mm: [toMM(p)], touch: e.pointerType === "touch", gSeen: !!(gst && gst.n >= 1) };
        dotsShow318();
        wdStart318();
        queue318();
      } catch(er){}
    }, true);
    slot.addEventListener("pointermove", function(e){
      if (!trk || e.pointerId !== trk.id) return;
      try {
        var p = planPt(e), l = trk.sv[trk.sv.length - 1];
        if (Math.hypot(p[0] - l[0], p[1] - l[1]) < 2) return;
        var cut = rewindIdx318(trk.sv, p);
        if (cut >= 0){ trk.sv.length = cut + 1; trk.mm.length = cut + 1; }
        else { trk.sv.push(p); trk.mm.push(toMM(p)); }
        if (!suppress) queue318();
      } catch(er){}
    }, true);
    function up318(e){
      ptrs.delete(e.pointerId);
      if (trk && e.pointerId === trk.id){ trk = null; wdStop318(); hideAll318(); }
      if (!ptrs.size) suppress = false;
    }
    slot.addEventListener("pointerup", up318, true);
    slot.addEventListener("pointercancel", up318, true);
    window.addEventListener("blur", function(){ ptrs.clear(); trk = null; suppress = false; wdStop318(); hideAll318(); });
  }
  attach318(); setInterval(attach318, 800);
  window.__len314 = function(){ return (hud && hud.parentNode && hud.style.display !== "none") ? curVal : null; };
  window.__len314txt = function(){ return (hud && hud.parentNode && hud.style.display !== "none" && digT) ? digT.textContent : null; };

  /* --- ここから下は CAD-127 の採用計算の複製（pdFinish と同じ物差し） --- */
  function pdSplit314(q){
    var horiz = Math.abs(q.y1 - q.y2) < 1, vert = Math.abs(q.x1 - q.x2) < 1;
    if (!horiz && !vert) return [q];
    var cuts = [];
    var test = function(x1, y1, x2, y2){
      if (horiz){ if (Math.abs(x1 - x2) >= 1) return; var x = x1; if (x <= Math.min(q.x1, q.x2) + 1 || x >= Math.max(q.x1, q.x2) - 1) return; if (q.y1 >= Math.min(y1, y2) - 1 && q.y1 <= Math.max(y1, y2) + 1) cuts.push(x); }
      else { if (Math.abs(y1 - y2) >= 1) return; var y = y1; if (y <= Math.min(q.y1, q.y2) + 1 || y >= Math.max(q.y1, q.y2) - 1) return; if (q.x1 >= Math.min(x1, x2) - 1 && q.x1 <= Math.max(x1, x2) + 1) cuts.push(y); }
    };
    var P = pts();
    P.forEach(function(a, i){ var c = P[(i + 1) % P.length]; test(a[0], a[1], c[0], c[1]); });
    (S.parts2D || []).forEach(function(z){ if (pState(z) === "remove") return; test(z.x1, z.y1, z.x2, z.y2); });
    if (!cuts.length) return [q];
    cuts = cuts.filter(function(v, i){ return cuts.indexOf(v) === i; }).sort(function(a, b){ return a - b; });
    var lo = horiz ? Math.min(q.x1, q.x2) : Math.min(q.y1, q.y2), hi = horiz ? Math.max(q.x1, q.x2) : Math.max(q.y1, q.y2);
    var B = [lo].concat(cuts, [hi]), out = [];
    for (var k = 0; k < B.length - 1; k++){
      if (B[k + 1] - B[k] < 100) continue;
      out.push(horiz ? {x1: B[k], y1: q.y1, x2: B[k + 1], y2: q.y1} : {x1: q.x1, y1: B[k], x2: q.x1, y2: B[k + 1]});
    }
    return out.length ? out : [q];
  }

  // snapPart の作法を引き継ぐ専用の直線化：位置はモジュール吸着、端は近くの壁・間仕切りへ
  // 450mm 以内で吸着（snapPart と同じ）。ただし両端が同じ壁に吸着して長さが消える時は、
  // 遠い方の端をモジュール位置に戻す（壁際の短い線が潰れるのを防ぐ）。
  function pdSegment314(mm){
    var b = bbox(), xs = mm.map(function(p){ return p[0]; }), ys = mm.map(function(p){ return p[1]; });
    var dx = Math.max.apply(null, xs) - Math.min.apply(null, xs), dy = Math.max.apply(null, ys) - Math.min.apply(null, ys);
    var horiz = dx >= dy;
    var lines = [];
    var P = pts();
    P.forEach(function(a, i){ lines.push([a, P[(i + 1) % P.length]]); });
    (S.parts2D || []).forEach(function(z){ if (pState(z) !== "remove") lines.push([[z.x1, z.y1], [z.x2, z.y2]]); });
    (S.tare || []).forEach(function(z){ lines.push([[z.x1, z.y1], [z.x2, z.y2]]); });
    var snapEnd = function(v, fixed){
      var best = null;
      lines.forEach(function(L){
        var a = L[0], c = L[1], vert = Math.abs(a[0] - c[0]) < 1, hor = Math.abs(a[1] - c[1]) < 1;
        if (horiz && vert && fixed >= Math.min(a[1], c[1]) - 1 && fixed <= Math.max(a[1], c[1]) + 1){ var d = Math.abs(v - a[0]); if (d < 450 && (!best || d < best.d)) best = {d: d, val: a[0]}; }
        if (!horiz && hor && fixed >= Math.min(a[0], c[0]) - 1 && fixed <= Math.max(a[0], c[0]) + 1){ var d2 = Math.abs(v - a[1]); if (d2 < 450 && (!best || d2 < best.d)) best = {d: d2, val: a[1]}; }
      });
      return best;
    };
    if (horiz){
      var y = gSnap(ys.reduce(function(s2, v){ return s2 + v; }, 0) / ys.length, b.y0);
      var r1 = Math.min.apply(null, xs), r2 = Math.max.apply(null, xs);
      var s1 = snapEnd(r1, y), s2b = snapEnd(r2, y);
      var x1 = s1 ? s1.val : gSnap(r1, b.x0), x2 = s2b ? s2b.val : gSnap(r2, b.x0);
      if (x2 - x1 < 100){ if (s1 && s2b && s1.val === s2b.val){ if (s1.d <= s2b.d) x2 = gSnap(r2, b.x0); else x1 = gSnap(r1, b.x0); } }
      if (x2 - x1 < 100) return null;
      return {x1: x1, y1: y, x2: x2, y2: y};
    }
    var x = gSnap(xs.reduce(function(s2, v){ return s2 + v; }, 0) / xs.length, b.x0);
    var t1 = Math.min.apply(null, ys), t2 = Math.max.apply(null, ys);
    var u1 = snapEnd(t1, x), u2 = snapEnd(t2, x);
    var y1 = u1 ? u1.val : gSnap(t1, b.y0), y2 = u2 ? u2.val : gSnap(t2, b.y0);
    if (y2 - y1 < 100){ if (u1 && u2 && u1.val === u2.val){ if (u1.d <= u2.d) y2 = gSnap(t2, b.y0); else y1 = gSnap(t1, b.y0); } }
    if (y2 - y1 < 100) return null;
    return {x1: x, y1: y1, x2: x, y2: y2};
  }

  /* CAD-132 で入れた RDP 折れ線による角検出は、実機の指 (角が半径100〜300mm級の
     円弧、点の位相が連続的) では単純化した辺が斜めになり検出が外れ、全体が
     平均位置の1本に潰れた (2026-11-09 実機報告、drive135 の対照で再現)。
     CAD-135: 検出を「歩行型」に作り直した (pdRuns314)。pdRdpIdx314 は旧検出の残骸で
     現在は未使用。角ごとに区切った部分ストロークをそれぞれ pdSegment314 で
     直線化し、隣り合う線同士は角の1点で正確に接合する作法は従来通り。 */
  function pdRdpIdx314(pts, eps){
    var keep = {0: true};
    keep[pts.length - 1] = true;
    (function rec(a, b){
      if (b <= a + 1) return;
      var ax = pts[a][0], ay = pts[a][1], bx = pts[b][0], by = pts[b][1];
      var dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy), dmax = 0, idx = -1;
      for (var i = a + 1; i < b; i++){
        var d = len < 1e-9 ? Math.hypot(pts[i][0] - ax, pts[i][1] - ay)
                           : Math.abs(dy * pts[i][0] - dx * pts[i][1] + bx * ay - by * ax) / len;
        if (d > dmax){ dmax = d; idx = i; }
      }
      if (dmax > eps && idx > 0){ keep[idx] = true; rec(a, idx); rec(idx, b); }
    })(0, pts.length - 1);
    return Object.keys(keep).map(function(k){ return +k; }).sort(function(a, b){ return a - b; });
  }

  function pdRuns314(mm){
    // 歩行型の角検出（CAD-135）。CAD-139 で感度を上げた（2026-11-10 実機報告
    // 「L字の感度悪い」：速い・丸い角・短い腕で L が単独線に潰れた）。
    // 実機の指に近いストローク（角 R100〜380・弓なり・斜めの入り・間隔90〜190mmの
    // 疎な点列）で旧版を測ると、腕455mmのLは成功2割・動画の形は37/40だった。
    // 落ちる仕組み：腕の確定を「分類できた点の間」だけで測っていたため、
    // 先読み150mmと角の円弧に両端を食われた短い腕が 200mm に届かなかった。
    // 直し方：(1) 先読みを 100mm に (2) 同じ軸のグループは「不明」区間の
    // 経路長が 220mm 以下なら距離で結合 (3) 腕の確定は角の境界（隣との中点）
    // まで広げた区間の軸方向移動で判定し、閾値 160mm (4) 同じ軸で線の位置の
    // 差が 60mm 以内なら、円弧の出口で割れただけと見て1本に戻す。同条件で全形 40/40、
    // 直線（弓なり含む）は従来通り単独線のまま（drive139 の対照で確認）。
    var rs = [mm[0]], acc = 0;
    for (var i = 1; i < mm.length; i++){
      acc += Math.hypot(mm[i][0] - mm[i - 1][0], mm[i][1] - mm[i - 1][1]);
      if (acc >= 30){ rs.push(mm[i]); acc = 0; }
    }
    if (rs[rs.length - 1] !== mm[mm.length - 1]) rs.push(mm[mm.length - 1]);
    if (rs.length < 5) return null;
    var cum = [0];
    for (var s = 1; s < rs.length; s++) cum.push(cum[s - 1] + Math.hypot(rs[s][0] - rs[s - 1][0], rs[s][1] - rs[s - 1][1]));
    var cls = [];
    for (var a = 0; a < rs.length; a++){
      var b = a;
      while (b < rs.length - 1 && Math.hypot(rs[b][0] - rs[a][0], rs[b][1] - rs[a][1]) < 100) b++;
      var dx = Math.abs(rs[b][0] - rs[a][0]), dy = Math.abs(rs[b][1] - rs[a][1]);
      cls.push(dx >= dy * 1.6 ? "h" : dy >= dx * 1.6 ? "v" : "");
    }
    var groups = [];
    for (var g = 0; g < rs.length; g++){
      if (!cls[g]) continue;
      var last = groups[groups.length - 1];
      if (last && last.axis === cls[g] && cum[g] - cum[last.end] <= 220){ last.end = g; last.pts.push(rs[g]); }
      else groups.push({axis: cls[g], start: g, end: g, pts: [rs[g]]});
    }
    if (groups.length < 2) return null;
    var bounds0 = [0];
    for (var k0 = 0; k0 < groups.length - 1; k0++) bounds0.push(Math.floor((groups[k0].end + groups[k0 + 1].start) / 2));
    bounds0.push(rs.length - 1);
    var conf = [];
    groups.forEach(function(gr, gi){
      var p0 = rs[bounds0[gi]], p1 = rs[bounds0[gi + 1]];
      gr.travel = gr.axis === "h" ? Math.abs(p1[0] - p0[0]) : Math.abs(p1[1] - p0[1]);
      if (gr.travel >= 160) conf.push(gr);
    });
    var merged = [];
    conf.forEach(function(gr){
      var l2 = merged[merged.length - 1];
      if (l2 && l2.axis === gr.axis){ l2.end = gr.end; l2.pts = l2.pts.concat(gr.pts); }
      else merged.push(gr);
    });
    if (merged.length < 2) return null;
    var fitOf = function(gr){
      var vals = gr.pts.map(function(p){ return gr.axis === "h" ? p[1] : p[0]; }).sort(function(x, y){ return x - y; });
      return vals[Math.floor(vals.length / 2)];
    };
    var fits = merged.map(fitOf);
    // 同じ軸で線の位置の差が 60mm 以内なら、大きな円弧の出口で割れただけと
    // 見て1本に戻す（モジュール 227.5 より小さい差は本物の段違いにならない）
    var col = [];
    merged.forEach(function(gr, gi){
      var l3 = col[col.length - 1];
      if (l3 && l3.axis === gr.axis && Math.abs(fits[gi] - fitOf(l3)) <= 60){ l3.end = gr.end; l3.pts = l3.pts.concat(gr.pts); }
      else col.push(gr);
    });
    merged = col;
    if (merged.length < 2) return null;
    fits = merged.map(fitOf);
    var corners = [];
    for (var c = 0; c < merged.length - 1; c++){
      corners.push([
        merged[c].axis === "v" ? fits[c] : fits[c + 1],
        merged[c].axis === "h" ? fits[c] : fits[c + 1]
      ]);
    }
    var bounds = [0];
    for (var k = 0; k < merged.length - 1; k++) bounds.push(Math.floor((merged[k].end + merged[k + 1].start) / 2));
    bounds.push(rs.length - 1);
    var runs = [];
    for (var n = 0; n < bounds.length - 1; n++) runs.push(rs.slice(bounds[n], bounds[n + 1] + 1));
    return {runs: runs, corners: corners};
  }

  function pdJoinSegs314(segs, corners){
    for (var k = 0; k < segs.length - 1; k++){
      var a = segs[k], c = segs[k + 1], cp = corners[k];
      var aH = Math.abs(a.y1 - a.y2) < 1, cH = Math.abs(c.y1 - c.y2) < 1;
      if (aH === cH) continue;
      if (aH){
        if (Math.abs(cp[0] - a.x2) <= Math.abs(cp[0] - a.x1)) a.x2 = c.x1; else a.x1 = c.x1;
        if (Math.abs(cp[1] - c.y2) <= Math.abs(cp[1] - c.y1)) c.y2 = a.y1; else c.y1 = a.y1;
      } else {
        if (Math.abs(cp[1] - a.y2) <= Math.abs(cp[1] - a.y1)) a.y2 = c.y1; else a.y1 = c.y1;
        if (Math.abs(cp[0] - c.x2) <= Math.abs(cp[0] - c.x1)) c.x2 = a.x1; else c.x1 = a.x1;
      }
    }
  }

  function pdValidSeg314(q){
    if (!q) return false;
    var b = bbox(), horiz = Math.abs(q.y1 - q.y2) < 1, vert = Math.abs(q.x1 - q.x2) < 1;
    var L = Math.hypot(q.x2 - q.x1, q.y2 - q.y1);
    if ((!horiz && !vert) || L < 100) return false;
    if (horiz && (q.y1 < b.y0 - 1 || q.y1 > b.y1 + 1)) return false;
    if (vert && (q.x1 < b.x0 - 1 || q.x1 > b.x1 + 1)) return false;
    return true;
  }

  // CAD-135: 分割後の断片のうち、中点が外形ポリゴンの外にある物を捨てる。
  // 端が壁を越えてモジュール吸着された時に、壁の外に残る断片 (突き抜け) を消す。
  // 内外判定はこのブロック内で自己完結させる (ファイル内に同名 inside が複数あるため)。
  // 全部が外になる場合は元の断片を残す (安全側)。
  function pdTrimSegs314(segs){
    var P = pts();
    var inPoly = function(x, y){
      var c = false;
      for (var i = 0, j = P.length - 1; i < P.length; j = i++){
        var xi = P[i][0], yi = P[i][1], xj = P[j][0], yj = P[j][1];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
      }
      return c;
    };
    // CAD-148: 全部が外の時も元の断片を残さない（凹みに間仕切りが残る元の作りを直す）。
    // 中点が境界の線の上（2mm以内）にある断片は「外ではない」として残す。
    var keep = segs.filter(function(q){
      var mx = (q.x1 + q.x2) / 2, my = (q.y1 + q.y2) / 2;
      if (inPoly(mx, my)) return true;
      for (var i2 = 0; i2 < P.length; i2++){
        var a2 = P[i2], c2 = P[(i2 + 1) % P.length], dx2 = c2[0] - a2[0], dy2 = c2[1] - a2[1], L22 = dx2 * dx2 + dy2 * dy2;
        var t2 = L22 ? ((mx - a2[0]) * dx2 + (my - a2[1]) * dy2) / L22 : 0;
        t2 = Math.max(0, Math.min(1, t2));
        if (Math.hypot(mx - (a2[0] + dx2 * t2), my - (a2[1] + dy2 * t2)) <= 2) return true;
      }
      return false;
    });
    return keep;
  }

})();
