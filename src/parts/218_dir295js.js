
/* ===== CAD-295：板の向きの判定を「部屋」の物差し1つに統一する（最終判定） =====
   本人の実機指摘（2026-11-16）：同じリビングの中で上部だけ板が横に流れ、
   向きがちらちら反対に変わる。
   原因：向きを決める後加工が複数あり物差しが違った（CAD-281＝rect 1枚ごと、
   CAD-282＝部屋の外形、CAD-290＝(部屋,材料)で集めたレコードの外形）。
   材料が混ざる部屋や、レコードと全体の床が混ざる部屋では物差しごとに
   結論が分かれ、CAD-281 と CAD-290 は同じ rect を上書きし合った。
   直し：木の絵（フローリング／無垢）の全要素の向きを、このブロックだけで
   決め直す。物差しは部屋だけ：
     ・部屋の実効仕様（部屋の決め直し＞名前の標準＞全体の床）が木の時は、
       部屋の外形（部屋全体が木の床）。
     ・そうでない時は、その部屋にある木のレコード全部（材料を問わない）の外形。
       （CAD-387で廃止：この合体外形が、階段横の帯だけ横向きになる原因だった。
        向きは部屋の外形だけで決める）
     ・部屋の外の要素は要素自身の外形。
   判定はデータと部屋だけで決まるため、再描画・画面遷移・パン／ズームを
   繰り返しても向きは変わらない。他の後加工が描き直した直後は
   MutationObserver でかけ直す。見積・数量・保存データは不変。 */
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
  /* CAD-282 の matOf と同じ素材判定 */
  function matOf295(nm){
    nm = nm || "";
    if (/浴/.test(nm)) return "Bt";
    if (/トイレ|便所|WC/.test(nm)) return "Ti";
    if (/洗面|脱衣|サニタリー/.test(nm)) return "Cf";
    if (/玄関|土間|ポーチ/.test(nm)) return "Do";
    if (/和|畳/.test(nm)) return "Ta";
    if (/収納|クローゼット|物入|押入|納戸|C$/.test(nm)) return "Ply";
    return "Fl";
  }
  function roomName295(room){
    var nm = ""; try { nm = roomNm(room) || ""; } catch(e){}
    return nm || room.label || room.name || "";
  }
  /* 部屋の実効の床仕様が木なら、その材料（fl／muku）を返す（CAD-282 の effFk と同じ決め方） */
  function effMk295(room){
    var rf = null; try { rf = roomFinOf(room); } catch(e){}
    var fk = null;
    if (rf && rf.f === "none") return null;
    if (rf && rf.t) fk = (rf.t === "flSheet") ? "flComp" : rf.t;
    else {
      var m = matOf295(roomName295(room));
      if (m === "Bt" || m === "Ti" || m === "Ply") return null;
      if (m === "Ta") return null;
      if (m === "Cf") return null;
      if (m === "Do") return null;
      var t = (typeof S !== "undefined" && S && S.flType) || "floorFin";
      fk = (t === "flSheet") ? "flComp" : t;
    }
    return WOOD[fk] || null;
  }

  /* 判定の材料：部屋ごとの向き（CAD-387：部屋の外形だけ。木レコードの合体外形は廃止） */
  var cache295 = { sig: null, J: null };
  function sig295(){
    try {
      var t = (S.tatami || []).map(function(r){
        return [r.x0, r.y0, r.x1, r.y1, r.fk || "", r.fin || "", (r.za && r.det) ? (r.det.fin || "") : ""].join(",");
      }).join(";");
      return t + "|" + (S.flType || "") + "|" + JSON.stringify(S.roomFin || null) +
             "|" + JSON.stringify(S.edges || []) + "|mk582:" + (S.mikiri253 || "") + "|" + JSON.stringify(S.parts2D || []) +
             "|st" + (S.tenken || []).filter(function(o){ return o && o.k === "stair"; }).map(function(o){ return [o.x, o.y, o.w, o.d, o.dir].join(","); }).join(";"); /* CAD-401：階段の置き場も判定の材料 */
    } catch(e){ return null; }
  }
  function judge295(){
    if (typeof S === "undefined" || !S || typeof roomsCalc !== "function") return null;
    var sig = sig295();
    if (sig !== null && cache295.sig === sig && cache295.J) return cache295.J;
    var R = null; try { R = roomsCalc(); } catch(e){}
    if (!R || !R.rooms || !R.comp) return null;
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
    /* 部屋にある木のレコード全部（材料を問わない）の外形 */
    var unions = {};
    (S.tatami || []).forEach(function(r){
      if (!finOf(r)) return;
      var ri = roomIdxAt((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2); if (ri < 0) return;
      var u = unions[ri];
      if (!u){ u = unions[ri] = { x0: 1e18, y0: 1e18, x1: -1e18, y1: -1e18 }; }
      u.x0 = Math.min(u.x0, Math.min(r.x0, r.x1)); u.x1 = Math.max(u.x1, Math.max(r.x0, r.x1));
      u.y0 = Math.min(u.y0, Math.min(r.y0, r.y1)); u.y1 = Math.max(u.y1, Math.max(r.y0, r.y1));
    });
    var boxes401 = [];
    var infos = R.rooms.map(function(room, ri){
      var mnx = 1e9, mxx = -1, mny = 1e9, mxy = -1;
      room.cells.forEach(function(c){ var y = (c / NX) | 0, x = c % NX;
        if (x < mnx) mnx = x; if (x > mxx) mxx = x; if (y < mny) mny = y; if (y > mxy) mxy = y; });
      var w = (mxx - mnx + 1) * st, d = (mxy - mny + 1) * st;
      boxes401[ri] = { x0: bx0 + mnx * st, y0: by0 + mny * st, x1: bx0 + (mxx + 1) * st, y1: by0 + (mxy + 1) * st }; /* CAD-401 */
      /* CAD-387：向きは部屋の外形だけで決める（本人の決まり「フローリングは
         部屋の長手方向に張る」）。以前は、部屋の仕上げが木と決められない時
         （例：玄関＝土間が標準の部屋）に、その部屋にある木レコード全部の
         外形で判定していたため、階段横の帯の様に木レコードが細長い範囲
         だけにあると、帯自身の形（横長）で横向きになった。帯や切れ端でも、
         属する部屋の向きにそろえる。部屋の外の要素は従来通り要素自身の外形。 */
      return { vert: isVert(w, d) };
    });
    /* CAD-401 件3：階段に接した細長い帯の区画は、本体部屋の向きに寄せる（表示だけ）。
       条件：短辺1000以下／名前の付いた独立の部屋（廊下など）は対象外／階段の置き場に
       触れている／長辺を共有する隣の区画（本体）が帯より大きい。隣との間には間仕切りの
       厚み分のセル（約100mm）が入るため、接し方は160mmまで許す。保存データは変えない。 */
    try {
      var stairs401 = (S.tenken || []).filter(function (o) { return o && o.k === "stair" && o.x != null; }).map(function (o) {
        var ex = (o.dir === "e" || o.dir === "w") ? [o.d / 2, o.w / 2] : [o.w / 2, o.d / 2];
        return { x0: o.x - ex[0], y0: o.y - ex[1], x1: o.x + ex[0], y1: o.y + ex[1] };
      });
      if (stairs401.length && R.rooms.length > 1) {
        var orig401 = infos.map(function (inf) { return inf && inf.vert; });
        R.rooms.forEach(function (room, ri) {
          var inf = infos[ri], bx = boxes401[ri];
          if (!inf || !bx) return;
          var bw = bx.x1 - bx.x0, bd = bx.y1 - bx.y0, mn = Math.min(bw, bd), mx = Math.max(bw, bd);
          if (mn > 1000 || mx <= mn) return;
          if (typeof roomNm === "function" && roomNm(room)) return;
          var touch = stairs401.some(function (s) { return bx.x0 <= s.x1 + 1 && s.x0 - 1 <= bx.x1 && bx.y0 <= s.y1 + 1 && s.y0 - 1 <= bx.y1; });
          if (!touch) return;
          var horiz = bw >= bd, best = -1, bestShare = 0;
          R.rooms.forEach(function (o, oi) {
            if (oi === ri) return;
            var ob = boxes401[oi]; if (!ob) return;
            var share = 0;
            if (horiz) { if (Math.abs(ob.y1 - bx.y0) <= 160 || Math.abs(ob.y0 - bx.y1) <= 160) share = Math.max(0, Math.min(bx.x1, ob.x1) - Math.max(bx.x0, ob.x0)); }
            else { if (Math.abs(ob.x1 - bx.x0) <= 160 || Math.abs(ob.x0 - bx.x1) <= 160) share = Math.max(0, Math.min(bx.y1, ob.y1) - Math.max(bx.y0, ob.y0)); }
            if (share > bestShare) { bestShare = share; best = oi; }
          });
          if (best < 0 || bestShare < mx * 0.5) return;
          if (!(R.rooms[best].cells.length > room.cells.length)) return;
          inf.vert = orig401[best];
        });
      }
    } catch (e) {}
    /* CAD-583：床の張り方向の決まり（本人の決定 2026-11-23）。
       ・床見切り「あり」の時だけ、各部屋の長手方向に合わせる。収納は部屋として
         見ないで、属する部屋（最も長く接する隣の部屋、無ければ一番近い部屋）の
         向きに合わせる。
       ・床見切り「なし」の時は、部屋ごとに変えず家全体を家の長手方向で統一する。
       判定はこの物差し（judge295）1つに集め、②間取り・⑤平面図・⑤3D が共有する。 */
    var mode582 = (typeof S !== "undefined" && S && S.mikiri253 === "nashi") ? "nashi" : "ari";
    var houseVert582 = false;
    try {
      var bbH582 = (typeof bbox === "function") ? bbox() : null;
      if (bbH582 && bbH582.w > 0) houseVert582 = isVert(bbH582.w, bbH582.h);
      else if (boxes401 && boxes401.length) {
        var ux0 = 1e18, uy0 = 1e18, ux1 = -1e18, uy1 = -1e18;
        boxes401.forEach(function(bx){ if (!bx) return; ux0 = Math.min(ux0, bx.x0); uy0 = Math.min(uy0, bx.y0); ux1 = Math.max(ux1, bx.x1); uy1 = Math.max(uy1, bx.y1); });
        if (ux1 > ux0 && uy1 > uy0) houseVert582 = isVert(ux1 - ux0, uy1 - uy0);
      }
    } catch (e) {}
    if (mode582 === "nashi") {
      infos.forEach(function(inf){ if (inf) inf.vert = houseVert582; });
    } else {
      try {
        var sto582 = R.rooms.map(function(room){ return /収納|クローゼット|物入|押入|納戸|C$/.test(roomName295(room)); });
        if (sto582.some(Boolean)) {
          var share582 = function(a, b){
            if (!a || !b) return 0;
            var s = 0;
            if (Math.abs(a.x1 - b.x0) <= 160 || Math.abs(b.x1 - a.x0) <= 160) s = Math.max(s, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
            if (Math.abs(a.y1 - b.y0) <= 160 || Math.abs(b.y1 - a.y0) <= 160) s = Math.max(s, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0));
            return s;
          };
          R.rooms.forEach(function(room, ri){
            if (!sto582[ri]) return;
            var a = boxes401[ri]; if (!a) return;
            var best = -1, bestShare = 0;
            R.rooms.forEach(function(o, oi){
              if (oi === ri || sto582[oi]) return;
              var sh = share582(a, boxes401[oi]);
              if (sh > bestShare) { bestShare = sh; best = oi; }
            });
            if (best < 0) { /* 接する部屋が無い時は一番近い部屋に合わせる */
              var bd = 1e18, acx = (a.x0 + a.x1) / 2, acy = (a.y0 + a.y1) / 2;
              R.rooms.forEach(function(o, oi){
                if (oi === ri || sto582[oi]) return;
                var ob = boxes401[oi]; if (!ob) return;
                var dx = (ob.x0 + ob.x1) / 2 - acx, dy = (ob.y0 + ob.y1) / 2 - acy, dd = dx * dx + dy * dy;
                if (dd < bd) { bd = dd; best = oi; }
              });
            }
            if (best >= 0 && infos[best]) infos[ri].vert = infos[best].vert;
          });
        }
      } catch (e) {}
    }
    var J = { roomIdxAt: roomIdxAt, infos: infos, mode582: mode582, houseVert582: houseVert582 };
    if (sig !== null){ cache295.sig = sig; cache295.J = J; }
    return J;
  }
  /* 回転 pattern が無ければ複製で用意する */
  function ensureV(root, srcId, dstId){
    try{
      if (!root || root.querySelector("#" + dstId)) return;
      var src = root.querySelector("#" + srcId); if (!src || !src.parentNode) return;
      var p = src.cloneNode(true);
      p.setAttribute("id", dstId); p.setAttribute("patternTransform", "rotate(90)");
      src.parentNode.appendChild(p);
    }catch(e){}
  }
  function mkOfFill(f, pv){
    if (!f) return null;
    if (pv){
      if (f.indexOf("p263Muku") >= 0) return "muku";
      if (f.indexOf("p263Fl") >= 0) return "fl";
    } else {
      if (f.indexOf("pMuku279") >= 0) return "muku";
      if (f.indexOf("pFl") >= 0) return "fl";
    }
    return null;
  }
  var FLATMK = { "#DFA95E": "muku", "#CE8F35": "muku", "#EAC288": "fl" };
  var ZAFILL = ["#9DBE8C", "#B8CCE4", "#DCBE8C"];
  function fillFor(mk, vert, pv){
    if (pv) return mk === "muku" ? (vert ? "url(#p263MukuV)" : "url(#p263Muku)")
                                 : (vert ? "url(#p263FlV)" : "url(#p263Fl)");
    return mk === "muku" ? (vert ? "url(#pMuku279V)" : "url(#pMuku279)")
                         : (vert ? "url(#pFlV)" : "url(#pFl)");
  }

  var busy295 = false, dirty295 = false;
  function apply295(){
    if (busy295){ dirty295 = true; return; }
    busy295 = true;
    try{
      var J = judge295();
      if (J){
        plan295(J);
        pv295(J);
      }
    }catch(e){}
    busy295 = false;
    if (dirty295){ dirty295 = false; setTimeout(apply295, 30); }
  }

  /* ---- 間取り ---- */
  function plan295(J){
    try{
      var svg = document.getElementById("plan"); if (!svg || !svg.firstChild) return;
      if (typeof HB === "undefined" || !HB.__pageM) return; /* 描く・寸法の画面では触らない（CAD-288/290 の門とそろえる） */
      if (typeof dragging !== "undefined" && dragging && dragging.moved) return;
      if (document.body.classList.contains("pz262")) return;
      if (!svg.getBoundingClientRect().width) return;
      var T = HB.__planT; if (!T || !(T.s > 0)) return;
      ensureV(svg, "pFl", "pFlV"); ensureV(svg, "pMuku279", "pMuku279V");
      var b = null; try { b = (typeof bbox === "function") ? bbox() : null; } catch(e){}
      /* 平色のままの木レコード rect は、レコードとの位置照合が付いた時だけ対象にする */
      var recPx = [];
      (S.tatami || []).forEach(function(r){
        var mk = finOf(r); if (!mk) return;
        recPx.push({ mk: mk,
          x: Math.min(r.x0, r.x1) * T.s + T.ox, y: Math.min(r.y0, r.y1) * T.s + T.oy,
          w: Math.abs(r.x1 - r.x0) * T.s, h: Math.abs(r.y1 - r.y0) * T.s });
      });
      svg.querySelectorAll("rect,polygon").forEach(function(el){
        try{
          if (el.closest("pattern") || el.closest("defs")) return;
          var f = el.getAttribute("fill") || "";
          var mk = mkOfFill(f, false);
          var bb = null; try { bb = el.getBBox(); } catch(e){}
          if (!bb || !(bb.width > 0) || !(bb.height > 0)) return;
          if (!mk){
            /* 平色（または座上げ等の工法色）の rect：木レコードと位置が一致する時だけ */
            var fu = f.toUpperCase();
            var cand = FLATMK[fu] || (ZAFILL.indexOf(fu) >= 0 ? "?" : null);
            if (!cand) return;
            var hit = null;
            for (var i = 0; i < recPx.length; i++){
              var rp = recPx[i];
              if (Math.abs(bb.x - rp.x) < 1.0 && Math.abs(bb.y - rp.y) < 1.0 &&
                  Math.abs(bb.width - rp.w) < 1.0 && Math.abs(bb.height - rp.h) < 1.0){ hit = rp; break; }
            }
            if (!hit) return;
            mk = hit.mk;
          }
          /* 土台の polygon（家全体）は対象外：部屋ごとの上描き側で決める */
          if (el.tagName === "polygon" && b &&
              bb.width >= (b.x1 - b.x0) * T.s * 0.95 && bb.height >= (b.y1 - b.y0) * T.s * 0.95) return;
          var cx = bb.x + bb.width / 2, cy = bb.y + bb.height / 2;
          var mx = (cx - T.ox) / T.s, my = (cy - T.oy) / T.s;
          var ri = J.roomIdxAt(mx, my);
          var vert = (ri >= 0) ? J.infos[ri].vert : (J.mode582 === "nashi" ? J.houseVert582 : isVert(bb.width, bb.height));
          var want = fillFor(mk, vert, false);
          if (f !== want){ el.setAttribute("fill", want); el.setAttribute("fill-opacity", "1"); }
        }catch(e){}
      });
    }catch(e){}
  }

  /* ---- 完成図 ---- */
  function pv295(J){
    try{
      var svg = document.getElementById("pvSvg"); if (!svg) return;
      var defs = svg.querySelector("#d263"); if (!defs) return;
      if (!svg.getBoundingClientRect().width) return;
      if (typeof bbox !== "function" || typeof S === "undefined" || !S || !S.edges || !S.edges.length) return;
      var b = bbox(), s = Math.min((360 - 68 - 42) / b.w, (470 - 68 - 38) / b.h);
      if (!(s > 0)) return;
      ensureV(defs, "p263Fl", "p263FlV"); ensureV(defs, "p263Muku", "p263MukuV");
      svg.querySelectorAll("#g263 rect, #g279Muku rect, #g282Fl rect, #dir290Pv rect").forEach(function(el){
        try{
          var f = el.getAttribute("fill") || "";
          var mk = mkOfFill(f, true); if (!mk) return;
          var bb = null; try { bb = el.getBBox(); } catch(e){}
          if (!bb || !(bb.width > 0) || !(bb.height > 0)) return;
          var cx = bb.x + bb.width / 2, cy = bb.y + bb.height / 2;
          var mx = b.x0 + (cx - 68) / s, my = b.y0 + (cy - 68) / s;
          var ri = J.roomIdxAt(mx, my);
          var vert = (ri >= 0) ? J.infos[ri].vert : (J.mode582 === "nashi" ? J.houseVert582 : isVert(bb.width, bb.height));
          var want = fillFor(mk, vert, true);
          if (f !== want) el.setAttribute("fill", want);
        }catch(e){}
      });
    }catch(e){}
  }

  /* CAD-290（dir290js）から呼ばれる共通の物差し：レコードの部屋の向きを返す */
  /* CAD-583：⑤3D など他の描画にも、床の向きの物差し（judge295）をそのまま渡す */
  window.__judge582 = function(){ try { return judge295(); } catch(e){ return null; } };
  window.__dir295Vert = function(rec){
    try{
      if (!rec || !finOf(rec)) return null;
      var J = judge295(); if (!J) return null;
      var ri = J.roomIdxAt((rec.x0 + rec.x1) / 2, (rec.y0 + rec.y1) / 2);
      if (ri < 0) return null;
      return J.infos[ri].vert;
    }catch(e){ return null; }
  };

  setInterval(apply295, 350); apply295();
  var prev = window.tidyPlanLabels;
  if (typeof prev === "function"){ window.tidyPlanLabels = function(){ var r = prev.apply(this, arguments); apply295(); return r; }; }
  /* 他の後加工が描き直した直後にも、同じ判定をかけ直す（実行順に依存しない）。
     #plan／#pvSvg の要素自体が再描画で差し替わる事があるため、監視は
     body に付けて、図面の中の変化だけに反応する。 */
  try{
    var pend295 = null;
    var mo295 = new MutationObserver(function(muts){
      if (busy295 || pend295) return;
      var hit = false;
      for (var i = 0; i < muts.length && !hit; i++){
        var t = muts[i].target;
        if (t && t.closest && (t.closest("#plan") || t.closest("#pvSvg"))) hit = true;
      }
      if (!hit) return;
      pend295 = setTimeout(function(){ pend295 = null; apply295(); }, 30);
    });
    mo295.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["fill"] });
  }catch(e){}
})();
