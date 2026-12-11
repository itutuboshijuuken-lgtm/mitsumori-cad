
/* ===== CAD-290：フローリング・無垢板の板の流れを「部屋」の長い方にそろえる =====
   本人の実機指摘（2026-11-16）：縦長のリビングに無垢板30mmを部屋シートから
   入れると、板が長手に流れていない。
   原因：部屋に床を入れると部屋は複数の矩形レコードに分かれ、従来の後加工は
   レコード1枚ごとの形で向きを判定していた。縦長の部屋でも、幅広で浅い
   レコードは横向きになり、部屋の中で流れがそろわなかった。
   直し：木の床のレコードは、同じ部屋・同じ材料で集めた全体の外形で向きを
   判定し直す。範囲を1つだけ描いた場合は、その範囲自身の形が外形になる
   （従来通り）。間取り・完成図の両方。あわせて完成図で絵が出ていなかった
   置き床・パネル床（flOki／flPura）の木の仕上げを自前グループで描く。
   見積・数量・保存データは不変。 */
(function(){ "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var WOOD = { flComp: "fl", flMuku: "muku", flMuku30: "muku" };
  function finOf(r){
    if (!r) return null;
    if (r.fk && WOOD[r.fk]) return WOOD[r.fk];
    if (r.za && r.det && WOOD[r.det.fin]) return WOOD[r.det.fin];
    if ((r.fk === "flAge" || r.fk === "flOki" || r.fk === "flPura") && WOOD[r.fin]) return WOOD[r.fin];
    return null;
  }
  function isVert(w, d){ return w > 0 && d > w * 1.05; }

  /* 同じ部屋・同じ材料の木の床レコードを集め、外形と縦横を返す */
  function groups290(){
    if (typeof S === "undefined" || !S || !S.tatami || !S.tatami.length) return [];
    if (typeof roomsCalc !== "function") return [];
    var R = null; try { R = roomsCalc(); } catch(e){}
    if (!R || !R.rooms || !R.comp) return [];
    var st = R.st, bx0 = R.b ? R.b.x0 : 0, by0 = R.b ? R.b.y0 : 0, NX = R.NX;
    function roomIdxAt(mx, my){
      var i = Math.floor((mx - bx0) / st), j = Math.floor((my - by0) / st);
      if (i < 0 || j < 0 || i >= NX) return -1;
      var idx = j * NX + i;
      if (idx < 0 || idx >= R.comp.length) return -1;
      var cid = R.comp[idx];
      for (var k = 0; k < R.rooms.length; k++) if (R.rooms[k].cid === cid) return k;
      return -1;
    }
    var map = {};
    (S.tatami || []).forEach(function(r){
      var mk = finOf(r); if (!mk) return;
      var ri = roomIdxAt((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2);
      var key = ri + "|" + mk;
      var g = map[key];
      if (!g){ g = map[key] = { mk: mk, ri: ri, x0: 1e18, y0: 1e18, x1: -1e18, y1: -1e18, recs: [] }; }
      g.x0 = Math.min(g.x0, Math.min(r.x0, r.x1)); g.x1 = Math.max(g.x1, Math.max(r.x0, r.x1));
      g.y0 = Math.min(g.y0, Math.min(r.y0, r.y1)); g.y1 = Math.max(g.y1, Math.max(r.y0, r.y1));
      g.recs.push(r);
    });
    /* 部屋ごとの外形（CAD-387：グループの向きの物差し） */
    var roomBoxes290 = R.rooms.map(function(room){
      var mnx = 1e9, mxx = -1, mny = 1e9, mxy = -1;
      room.cells.forEach(function(c){ var y = (c / NX) | 0, x = c % NX;
        if (x < mnx) mnx = x; if (x > mxx) mxx = x; if (y < mny) mny = y; if (y > mxy) mxy = y; });
      return (mxx < 0) ? null : { w: (mxx - mnx + 1) * st, d: (mxy - mny + 1) * st };
    });
    return Object.keys(map).map(function(k){
      var g = map[k];
      /* CAD-387：部屋に属するグループは部屋の外形で決める（帯や切れ端も部屋の
         向きにそろえる）。部屋の外のグループだけ、集めた範囲自身の外形で決める */
      var rb290 = (g.ri >= 0) ? roomBoxes290[g.ri] : null;
      g.vert = rb290 ? isVert(rb290.w, rb290.d) : isVert(g.x1 - g.x0, g.y1 - g.y0);
      /* CAD-295: 部屋の物差し（dir295js）があればそちらを正とし、上書き合いを無くす */
      try { var hv = (typeof window !== "undefined" && window.__dir295Vert) ? window.__dir295Vert(g.recs[0]) : null;
        if (hv !== null && hv !== undefined) g.vert = hv; } catch(e){}
      return g;
    });
  }

  /* ---- 間取り ---- */
  var PLAN_PAT = { fl: ["url(#pFl)", "url(#pFlV)"], muku: ["url(#pMuku279)", "url(#pMuku279V)"] };
  var PLAN_FROM = { fl: ["#EAC288"], muku: ["#DFA95E", "#CE8F35"] };
  var ZAFILL = ["#9DBE8C", "#B8CCE4", "#DCBE8C"];
  function planFix290(){
    try{
      var svg = document.getElementById("plan"); if (!svg || !svg.firstChild) return;
      if (typeof HB === "undefined" || !HB.__pageM) return; /* 描く・寸法の画面では触らない（CAD-288 の門とそろえる） */
      if (typeof dragging !== "undefined" && dragging && dragging.moved) return;
      if (document.body.classList.contains("pz262")) return;
      if (!HB.__planT) return;
      var T = HB.__planT; if (!(T.s > 0)) return;
      var gs = groups290(); if (!gs.length) return;
      var rects = [];
      svg.querySelectorAll("rect").forEach(function(rc){
        if (rc.closest("pattern") || rc.closest("defs")) return;
        if (rc.closest("#flAll282") || rc.closest("#dir281") || rc.closest("#flOver")) return;
        if (rc.getAttribute("stroke-dasharray") === "8 5") return; /* 囲みのプレビューは対象外 */
        rects.push(rc);
      });
      if (!rects.length) return;
      gs.forEach(function(g){
        var want = PLAN_PAT[g.mk][g.vert ? 1 : 0];
        var froms = PLAN_PAT[g.mk].concat(PLAN_FROM[g.mk], ZAFILL).map(function(s){ return s.toUpperCase(); });
        g.recs.forEach(function(r){
          var x = Math.min(r.x0, r.x1) * T.s + T.ox, y = Math.min(r.y0, r.y1) * T.s + T.oy;
          var w = Math.abs(r.x1 - r.x0) * T.s, h = Math.abs(r.y1 - r.y0) * T.s;
          for (var i = 0; i < rects.length; i++){
            var rc = rects[i];
            var f = (rc.getAttribute("fill") || "").toUpperCase();
            if (froms.indexOf(f) < 0) continue;
            var rx = parseFloat(rc.getAttribute("x")), ry = parseFloat(rc.getAttribute("y"));
            var rw = parseFloat(rc.getAttribute("width")), rh = parseFloat(rc.getAttribute("height"));
            if (Math.abs(rx - x) < 1.0 && Math.abs(ry - y) < 1.0 && Math.abs(rw - w) < 1.0 && Math.abs(rh - h) < 1.0){
              if (f !== want.toUpperCase()){ rc.setAttribute("fill", want); rc.setAttribute("fill-opacity", "1"); }
              break;
            }
          }
        });
      });
    }catch(e){}
  }

  /* ---- 完成図 ---- */
  var PV_PAT = { fl: ["url(#p263Fl)", "url(#p263FlV)"], muku: ["url(#p263Muku)", "url(#p263MukuV)"] };
  function pvFix290(){
    try{
      var svg = document.getElementById("pvSvg"); if (!svg) return;
      var defs = svg.querySelector("#d263"); if (!defs) return;
      if (typeof bbox !== "function" || typeof S === "undefined" || !S || !S.edges || !S.edges.length) return;
      var gs = groups290(); if (!gs.length) return;
      var b = bbox(), s = Math.min((360 - 68 - 42) / b.w, (470 - 68 - 38) / b.h);
      if (!(s > 0)) return;
      var P = function(q){ return [68 + (q[0] - b.x0) * s, 68 + (q[1] - b.y0) * s]; };
      var rects = [];
      svg.querySelectorAll("#g282Fl rect, #g279Muku rect").forEach(function(rc){ rects.push(rc); });
      gs.forEach(function(g){
        var want = PV_PAT[g.mk][g.vert ? 1 : 0];
        var froms = PV_PAT[g.mk].map(function(x){ return x.toUpperCase(); });
        g.recs.forEach(function(r){
          var A = P([Math.min(r.x0, r.x1), Math.min(r.y0, r.y1)]), B = P([Math.max(r.x0, r.x1), Math.max(r.y0, r.y1)]);
          var x = Math.min(A[0], B[0]), y = Math.min(A[1], B[1]), w = Math.abs(B[0] - A[0]), h = Math.abs(B[1] - A[1]);
          for (var i = 0; i < rects.length; i++){
            var rc = rects[i];
            var f = (rc.getAttribute("fill") || "").toUpperCase();
            if (froms.indexOf(f) < 0) continue;
            var rx = parseFloat(rc.getAttribute("x")), ry = parseFloat(rc.getAttribute("y"));
            var rw = parseFloat(rc.getAttribute("width")), rh = parseFloat(rc.getAttribute("height"));
            if (Math.abs(rx - x) < 1.2 && Math.abs(ry - y) < 1.2 && Math.abs(rw - w) < 1.2 && Math.abs(rh - h) < 1.2){
              if (f !== want.toUpperCase()) rc.setAttribute("fill", want);
              break;
            }
          }
        });
      });
      /* 置き床・パネル床（flOki／flPura）の木の仕上げ：従来の完成図では絵自体が
         出ていなかったので、自前グループで描く（向きはグループ判定と同じ） */
      var extra = [];
      gs.forEach(function(g){
        g.recs.forEach(function(r){
          if (r.fk === "flOki" || r.fk === "flPura") extra.push({ r: r, mk: g.mk, vert: g.vert });
        });
      });
      var sig = extra.map(function(e){
        return [e.r.x0, e.r.y0, e.r.x1, e.r.y1, e.mk, e.vert ? 1 : 0].join(",");
      }).join(";");
      var grp = svg.querySelector("#dir290Pv");
      if (grp && grp.getAttribute("data-sig290") === sig) return;
      if (grp) grp.remove();
      if (!extra.length) return;
      grp = document.createElementNS(NS, "g");
      grp.setAttribute("id", "dir290Pv"); grp.setAttribute("pointer-events", "none");
      grp.setAttribute("data-sig290", sig);
      extra.forEach(function(e){
        var A = P([Math.min(e.r.x0, e.r.x1), Math.min(e.r.y0, e.r.y1)]), B = P([Math.max(e.r.x0, e.r.x1), Math.max(e.r.y0, e.r.y1)]);
        var el = document.createElementNS(NS, "rect");
        el.setAttribute("x", Math.min(A[0], B[0])); el.setAttribute("y", Math.min(A[1], B[1]));
        el.setAttribute("width", Math.abs(B[0] - A[0])); el.setAttribute("height", Math.abs(B[1] - A[1]));
        el.setAttribute("fill", PV_PAT[e.mk][e.vert ? 1 : 0]);
        grp.appendChild(el);
      });
      var anchor = svg.querySelector("#g282Fl") || svg.querySelector("#g279Muku") ||
                   svg.querySelector("#g278Cf") || svg.querySelector("#g277Ft") || svg.querySelector("#g263");
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(grp, anchor.nextSibling);
      else svg.appendChild(grp);
    }catch(e){}
  }

  function both290(){ planFix290(); pvFix290(); }
  setInterval(both290, 400); both290();
  var prev = window.tidyPlanLabels;
  if (typeof prev === "function"){ window.tidyPlanLabels = function(){ var r = prev.apply(this, arguments); both290(); return r; }; }
})();
