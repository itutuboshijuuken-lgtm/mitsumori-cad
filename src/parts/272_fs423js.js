
/* ===== CAD-423：床を決めていない部屋は床の絵を出さない（表示だけ） ===== */
(function(){
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var lastSig = "";
  /* CAD-451：走査カスケード止め。needsFull451＝全走査が要る印（構造的な床の
     変化・ゲートで遅らせた分）。ビュー操作のジェスチャ中は
     走らせず、静まってから1回だけ走らせる。drawPlan 直後の呼び出しは対象外
     （従来通り即時・全走査＝CAD-430 のチカチカ止めの要）。 */
  var needsFull451 = true, retry451 = null;
  function viewGate451(){
    try {
      if (typeof HB !== "undefined" && HB.__pinch153State){ var s451 = HB.__pinch153State(); if (s451 && (s451.mode === "pinch" || s451.mode === "dead")) return true; }
      if (!window.__gz451Hold) return false;
      if (typeof PV === "undefined" || !PV || !(PV.z > 1.01)) return false;
      if (typeof dragging !== "undefined" && dragging) return false;
      if (typeof drawMode !== "undefined" && drawMode) return false;
      if (typeof pInk !== "undefined" && pInk) return false;
      if (typeof tatInk !== "undefined" && tatInk) return false;
      if (typeof enclInk !== "undefined" && enclInk) return false;
      if (typeof eraInk !== "undefined" && eraInk) return false;
      return true;
    } catch(e){ return false; }
  }
  function runFull451(){
    if (viewGate451()){
      needsFull451 = true;
      if (!retry451) retry451 = setTimeout(function(){ retry451 = null; runFull451(); }, 150);
      return;
    }
    needsFull451 = false;
    fix423();
  }
  function floorish451(node){
    if (!node || node.nodeType !== 1) return false;
    try {
      var f = node.getAttribute && node.getAttribute("fill");
      if (f && (f.toUpperCase() === "#F2B84B" || /^url\(#/.test(f))) return true;
      if (node.querySelector && node.querySelector('[fill^="url(#"],[fill="#F2B84B"],[fill="#f2b84b"]')) return true;
    } catch(e){}
    return false;
  }
  function structural451(rec){
    try {
      var t = rec.target;
      if (t && (t.id === "clipF423" || t.tagName === "clipPath")) return true;
      var lists = [rec.addedNodes, rec.removedNodes];
      for (var a = 0; a < 2; a++){
        var L = lists[a]; if (!L) continue;
        for (var i = 0; i < L.length; i++){ var n = L[i]; if (n && n.nodeType === 1 && (n.id === "clipF423" || n.tagName === "clipPath" || n.tagName === "defs")) return true; }
      }
    } catch(e){}
    return false;
  }
  function fix423(roots451){
    try {
      if (typeof HB === "undefined" || !HB.__pageM) return;
      if (typeof S === "undefined" || !S || S.mode !== "zo") return;
      if (typeof roomsCalc !== "function" || typeof roomFinOf !== "function") return;
      var svg = document.getElementById("plan");
      if (!svg) return;
      var poly = svg.querySelector('polygon[fill="url(#pFl)"]');
      var g = document.getElementById("flAll282");
      if (!poly && !g) return;
      /* CAD-451：増分走査で clip が現行のまま使える時は本体を飛ばす */
      var skipBody451 = !!(roots451 && roots451.length && svg.querySelector("#clipF423") && poly && poly.getAttribute("clip-path") === "url(#clipF423)" && (!g || g.getAttribute("clip-path") === "url(#clipF423)"));
      if (!skipBody451){
      var R = null;
      try { R = roomsCalc(); } catch(e){ return; }
      if (!R || !R.rooms || !R.comp) return;
      /* 床を決めた部屋（cid）の集合 */
      var decided = {};
      R.rooms.forEach(function(rm){
        var ok = false;
        try { var f = roomFinOf(rm); if (f && f.f && f.f !== "none") ok = true; } catch(e){}
        /* CAD-430：部屋の種類（トイレ・浴室など）だけでは「床を決めた」にしない（翔伍：床を決めるまで何も表示しない） */
        /* CAD-443：部屋をタップして床を決めた時は、範囲の記録（S.tatami）に入る。その部屋も「決めた」に入れる（入れないと、決めても床が出なかった） */
        if (!ok && Array.isArray(S.tatami)) S.tatami.some(function(t){
          if (!t || t.x1 == null) return false;
          var cx = (t.x0 + t.x1) / 2, cy = (t.y0 + t.y1) / 2, ii = Math.floor((cx - R.b.x0) / R.st), jj = Math.floor((cy - R.b.y0) / R.st);
          if (ii < 0 || jj < 0 || ii >= R.NX || jj >= R.NY) return false;
          if (R.comp[jj * R.NX + ii] === rm.cid){ ok = true; return true; } return false;
        });
        if (ok) decided[rm.cid] = true;
      });
      /* 2026-11-24 訂正（実機指摘「間柱の先端の白い線」）：間仕切りの自由端の先や、接合の向こう側のマスは、
         roomsCalc の CAD-348 延長（すき間を閉じるための判定）で「どの部屋でもない」（comp=-1）になり、
         床の clip が欠けて白い帯に見えた。部屋を分けて「いない」壁マスだけ、決めた部屋のマスとして clip に足す：
         ・4方向の隣のうち、部屋に属するマスが「1つの決めた部屋」だけのマスに限る（2部屋に挟まれた壁は足さない）
         ・その部屋のマスに接する所から順に広げる（自由端の先の奥まで届く）
         ・外形の外のマスは足さない。roomsCalc・見積の数量には触らない（表示の clip だけの直し） */
      var compF = R.comp;
      try {
        var polF = (typeof pts === "function") ? pts() : null;
        var filledF = new Int32Array(R.comp);
        var changedF = true, guardF = 0;
        while (changedF && guardF++ < 12){   /* 広がりは最大12マス（600mm）まで。帯の欠けは壁マスの厚み（3マス）以内で収まる */
          changedF = false;
          for (var j2 = 0; j2 < R.NY; j2++) for (var i2 = 0; i2 < R.NX; i2++){
            var k2 = j2 * R.NX + i2;
            if (R.comp[k2] >= 0 || filledF[k2] >= 0) continue;
            var roomF = -1, okF = true;
            var nbF = [[i2 + 1, j2], [i2 - 1, j2], [i2, j2 + 1], [i2, j2 - 1]];
            for (var n2 = 0; n2 < 4; n2++){
              var a3 = nbF[n2][0], b3 = nbF[n2][1];
              if (a3 < 0 || b3 < 0 || a3 >= R.NX || b3 >= R.NY) continue;
              var c3 = R.comp[b3 * R.NX + a3], f3 = filledF[b3 * R.NX + a3];
              var eff3 = c3 >= 0 ? c3 : f3;
              if (eff3 >= 0){ if (roomF < 0) roomF = eff3; else if (roomF !== eff3){ okF = false; break; } }
            }
            if (!okF || roomF < 0 || !decided[roomF]) continue;
            if (polF && typeof inside === "function" && !inside([R.b.x0 + (i2 + 0.5) * R.st, R.b.y0 + (j2 + 0.5) * R.st], polF)) continue;
            filledF[k2] = roomF; changedF = true;
          }
        }
        compF = filledF;
      } catch(e){ compF = R.comp; }
      /* 決めた部屋のセルを行ラン（mm）にまとめる */
      var runs = [];
      for (var j = 0; j < R.NY; j++){
        var i = 0;
        while (i < R.NX){
          var cid = compF[j * R.NX + i];
          if (cid >= 0 && decided[cid]){
            var i0 = i;
            while (i < R.NX && compF[j * R.NX + i] === cid) i++;
            runs.push([R.b.x0 + i0 * R.st, R.b.y0 + j * R.st, (i - i0) * R.st, R.st]);
          } else i++;
        }
      }
      /* mm→svg座標の対応（外形ポリゴンの bbox と mm の bbox から） */
      var bb = (typeof bbox === "function") ? bbox() : R.b;
      var pb = null;
      try { pb = poly ? poly.getBBox() : (g ? g.getBBox() : null); } catch(e){ pb = null; }
      if (!pb || !bb || !bb.w || !bb.h) return;
      var sx = pb.width / bb.w, sy = pb.height / bb.h;
      var sig = runs.length + "|" + pb.x.toFixed(1) + "," + pb.y.toFixed(1) + "," + pb.width.toFixed(1) + "|" + Object.keys(decided).join(",");
      var defs = svg.querySelector("defs");
      if (sig !== lastSig || !svg.querySelector("#clipF423")){   /* CAD-430：描き直しで消えたら作り直す（消えたまま＝床が全部見えていた） */
        lastSig = sig;
        var old = svg.querySelector("#clipF423");
        if (old) old.remove();
        if (!defs){ defs = document.createElementNS(NS, "defs"); svg.insertBefore(defs, svg.firstChild); }
        if (defs){
          var cp = document.createElementNS(NS, "clipPath");
          cp.setAttribute("id", "clipF423");
          runs.forEach(function(rn){
            var r = document.createElementNS(NS, "rect");
            var pd = R.st;   /* CAD-443：壁の下のマス（部屋の外扱い）で床が白く抜けて線に見えていたので、1マス分ふくらませる（壁の線が上に描かれるので見た目は変わらない） */
            r.setAttribute("x", (pb.x + (rn[0] - pd - bb.x0) * sx).toFixed(2));
            r.setAttribute("y", (pb.y + (rn[1] - pd - bb.y0) * sy).toFixed(2));
            r.setAttribute("width", ((rn[2] + 2 * pd) * sx).toFixed(2));
            r.setAttribute("height", ((rn[3] + 2 * pd) * sy).toFixed(2));
            cp.appendChild(r);
          });
          defs.appendChild(cp);
        }
      }
      [poly, g].forEach(function(el){
        if (el && el.getAttribute("clip-path") !== "url(#clipF423)") el.setAttribute("clip-path", "url(#clipF423)");
      });
      /* CAD-442：床を隠す枠で外形の線まで消えていた。外形の線だけ、隠さない写しを上に重ねる */
      if (poly){
        var ol = svg.querySelector("#ol442");
        if (!ol){ ol = document.createElementNS(NS, "polygon"); ol.setAttribute("id", "ol442"); ol.setAttribute("pointer-events", "none"); poly.parentNode.insertBefore(ol, poly.nextSibling); }
        var setIf451 = function(n, v){ if (v != null && ol.getAttribute(n) !== v) ol.setAttribute(n, v); };   /* CAD-451：変わる時だけ書く */
        setIf451("points", poly.getAttribute("points") || ""); setIf451("fill", "none");
        setIf451("stroke", poly.getAttribute("stroke") || "#1d2a3a"); setIf451("stroke-width", poly.getAttribute("stroke-width") || "3");
        setIf451("stroke-linejoin", poly.getAttribute("stroke-linejoin"));
      }
      }
      /* その他の床の絵（部屋ごとの仕上げ rect・床板の継ぎ目線・水まわりのCF等）も
         同じ clip を付ける。範囲指定の絵（印つき・専用グループ内）は決めた範囲
         そのものなので触らない。 */
      var patIds = {};
      var fd = svg.querySelector("#flDefs");
      if (fd) fd.querySelectorAll("pattern").forEach(function(p){ if (p.id) patIds[p.id] = true; });
      var isFloorFill = function(el){
        var f = el.getAttribute && el.getAttribute("fill");
        if (!f) return false;
        if (f.toUpperCase() === "#F2B84B") return true;
        var m = /^url\(#(.+)\)$/.exec(f);
        return !!(m && patIds[m[1]]);
      };
      var inExcept = function(el){
        if (el.closest && el.closest("#g277Ft,#g278Cf,#g279Muku,#tat286plan,#g282Fl")) return true;
        for (var n = el; n && n !== svg; n = n.parentElement){
          if (n.getAttribute && (n.getAttribute("data-ft277") || n.getAttribute("data-tat286") || n.getAttribute("data-cf278"))) return true;
        }
        return false;
      };
      var scan451 = [];
      if (roots451 && roots451.length){
        roots451.forEach(function(r0){
          if (!r0 || r0.nodeType !== 1) return;
          scan451.push(r0);
          if (r0.querySelectorAll) r0.querySelectorAll("rect,polygon,path,g").forEach(function(x){ scan451.push(x); });
        });
      } else {
        svg.querySelectorAll("rect,polygon,path,g").forEach(function(x){ scan451.push(x); });
      }
      scan451.forEach(function(el){
        if (el === poly || el === g) return;
        if (el.closest && el.closest("defs,pattern")) return;
        var cand = isFloorFill(el);
        if (!cand && el.tagName === "g"){
          cand = [...el.children].some(function(c){ return isFloorFill(c); });
        }
        if (!cand) return;
        if (inExcept(el)) return;
        /* CAD-463：親がもう隠されていれば、子に付けない（1枚ずつの clip は描画がとても重い：1軒で660個あった） */
        var pa = el.parentElement; if (pa && pa !== svg && pa.closest && pa.closest('[clip-path="url(#clipF423)"]')){ if (el.getAttribute("clip-path") === "url(#clipF423)") el.removeAttribute("clip-path"); return; }
        if (el.getAttribute("clip-path") !== "url(#clipF423)") el.setAttribute("clip-path", "url(#clipF423)");
      });
      /* CAD-463：まとめる。①子が全部隠す物のグループは、グループに1つだけ付ける ②一番上に並んだ床の rect の続きは、1つのグループに入れて1つだけ付ける。
         拡大した時のカクつきの主な原因（1枚ずつ clip を計算し直していた） */
      try {
        var CP = "url(#clipF423)", parents = new Set();
        svg.querySelectorAll('[clip-path="url(#clipF423)"]').forEach(function(e){ var P0 = e.parentElement; if (P0 && P0 !== svg && P0.tagName === "g" && P0 !== g) parents.add(P0); });
        parents.forEach(function(P0){ var ch = [].slice.call(P0.children); if (ch.length > 1 && ch.every(function(c){ return c.getAttribute("clip-path") === CP; })){ P0.setAttribute("clip-path", CP); ch.forEach(function(c){ c.removeAttribute("clip-path"); }); } });
        var kids = [].slice.call(svg.children), run = [];
        var flush463 = function(){ if (run.length >= 4){ var w = document.createElementNS(NS, "g"); w.setAttribute("clip-path", CP); w.setAttribute("data-w463", "1"); svg.insertBefore(w, run[0]); run.forEach(function(c){ c.removeAttribute("clip-path"); w.appendChild(c); }); } run = []; };
        kids.forEach(function(c){ if (c.tagName === "rect" && c.getAttribute("clip-path") === CP && !c.id) run.push(c); else flush463(); }); flush463();
      } catch(e463){}
    } catch(e){}
  }
  /* CAD-430（Opus）：チカチカ止め。0.5秒ごとの見回りだけだと、床の絵が一瞬見えてから消えていた。
     #plan が描き変わったら、画面に出る前（同じ流れの中）で消す。①drawPlan の直後に呼ぶ ②#plan の中身が変わったら呼ぶ（MutationObserver は描画の前に動く）。 */
  try {
    if (typeof drawPlan === "function" && !drawPlan.__f430){
      var dp0 = drawPlan;
      window.drawPlan = function(){ var r = dp0.apply(this, arguments); try { fix423(); } catch(e){} return r; };
      window.drawPlan.__f430 = true;
    }
  } catch(e){}
  try {
    var pl = document.getElementById("plan"), busy = false;
    if (pl && typeof MutationObserver === "function") new MutationObserver(function(recs451){
      if (busy) return;
      /* CAD-451：バッチの中身を見て、要る時だけ走らせる。床の絵を含む追加は
         その部分だけ増分走査、構造的な変化は全走査、
         どちらでもない追加（重ね物の付け足し等）では走らせない。 */
      var roots = [], full = false;
      try {
        for (var i = 0; i < recs451.length; i++){
          var r = recs451[i];
          if (structural451(r)) full = true;
          if (r.addedNodes) for (var j = 0; j < r.addedNodes.length; j++){ if (floorish451(r.addedNodes[j])) roots.push(r.addedNodes[j]); }
          if (r.removedNodes) for (var k2 = 0; k2 < r.removedNodes.length; k2++){ if (floorish451(r.removedNodes[k2])) full = true; }
        }
      } catch(e){ full = true; }
      if (!full && !roots.length) return;
      busy = true;
      try {
        if (full) runFull451();
        else if (!viewGate451()) fix423(roots);
        else { needsFull451 = true; if (!retry451) retry451 = setTimeout(function(){ retry451 = null; runFull451(); }, 150); }
      } finally { busy = false; }
    }).observe(pl, {childList: true, subtree: true});
  } catch(e){}
  var tick451 = 0;
  setInterval(function(){ tick451++; if (needsFull451 || tick451 % 10 === 0) runFull451(); }, 1000);   /* CAD-451：印がある時だけ＋10秒ごとの保険（属性だけの変化の拾い残し対策） */
  fix423();
})();
