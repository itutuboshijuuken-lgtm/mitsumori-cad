
/* ================= CAD-127：間仕切りを指で描く ================= */
(function(){
  "use strict";
  HB.__partDraw = false;
  var pdInk = null;
  var pdTap = null;   /* CAD-216: 描く・選ぶ中のタップ選択の記録 {id, cx, cy, t, pk, zi, dev} */

  function pdOff(silent){
    if (!HB.__partDraw) return;
    HB.__partDraw = false;
    document.body.classList.remove("partdraw");
    if (!silent) { try { drawToolsUI(); } catch(e){} }
  }
  HB.__partDrawOff = pdOff;
  /* CAD-153: ピンチ確定時に進行中の指描きを取り消すためのフック（ゲートから呼ばれる） */
  HB.__pdCancel153 = function(){ pdTap = null; if (pdInk){ try { pdInk.el.remove(); } catch(e){} pdInk = null; } };

  function pdOn(){
    if (HB.__delMode && HB.__delSet) HB.__delSet(false);
    if (typeof enclMode !== "undefined" && enclMode){ try { enclOff(); } catch(e){} }
    try { ltTool = null; } catch(e){}
    try { tool = null; } catch(e){}
    HB.__partDraw = true;
    document.body.classList.add("partdraw");
    try { drawToolsUI(); } catch(e){}
    setTimeout(function(){ if (![].some.call(document.querySelectorAll(".co430"), function(c){ return !c.hidden && c.offsetParent; })) toast("間仕切り：指でなぞると描けます。タップで選べます"); }, 50);   /* CAD-488：真ん中の案内が出ている時は同じ事を下に二重に出さない */
  }
  HB.__partDrawOn = pdOn;

  document.addEventListener("click", function(e){
    if (e.target && e.target.closest && e.target.closest("#nazoruBtn,#delToolBtn")) pdOff(true);
    var tt = e.target && e.target.closest ? e.target.closest("#toolTabs [data-tt]") : null;
    if (tt && tt.dataset.tt !== "part") pdOff(true);
  }, false);

  function pdSplit(q){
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
  function pdSegment(mm){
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
        if (horiz && vert && fixed >= Math.min(a[1], c[1]) - 1 && fixed <= Math.max(a[1], c[1]) + 1){ var d = Math.abs(v - a[0]); if (d < (HB.__pdNear1057 || 450) && (!best || d < best.d)) best = {d: d, val: a[0]}; }
        if (!horiz && hor && fixed >= Math.min(a[0], c[0]) - 1 && fixed <= Math.max(a[0], c[0]) + 1){ var d2 = Math.abs(v - a[1]); if (d2 < (HB.__pdNear1057 || 450) && (!best || d2 < best.d)) best = {d: d2, val: a[1]}; }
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
     CAD-135: 検出を「歩行型」に作り直した (pdRuns)。pdRdpIdx は旧検出の残骸で
     現在は未使用。角ごとに区切った部分ストロークをそれぞれ pdSegment で
     直線化し、隣り合う線同士は角の1点で正確に接合する作法は従来通り。 */
  function pdRdpIdx(pts, eps){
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

  function pdRuns(mm){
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

  function pdJoinSegs(segs, corners){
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

  function pdValidSeg(q){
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
  function pdTrimSegs(segs){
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

  function pdFinish(mm){
    if (!mm || mm.length < 4) return;
    var travel = 0;
    for (var i = 1; i < mm.length; i++) travel += Math.hypot(mm[i][0] - mm[i - 1][0], mm[i][1] - mm[i - 1][1]);
    if (travel < 150) return;
    var qs = null;
    var bent = pdRuns(mm);
    if (bent){
      var cand = [];
      for (var r = 0; r < bent.runs.length; r++){
        var sg = pdSegment(bent.runs[r]);
        if (!pdValidSeg(sg)){ cand = null; break; }
        cand.push(sg);
      }
      if (cand){
        pdJoinSegs(cand, bent.corners);
        for (var v = 0; v < cand.length; v++) if (!pdValidSeg(cand[v])){ cand = null; break; }
        if (cand) qs = cand;
      }
    }
    if (!qs){
      var q = pdSegment(mm);
      if (!pdValidSeg(q)){ toast("まっすぐ長く描いてください"); return; }
      qs = [q];
    }
    var segs = [];
    qs.forEach(function(s){ pdSplit(s).forEach(function(p){ segs.push(p); }); });
    segs = pdTrimSegs(segs);
    if (!segs.length) return;
    var L = 0;
    segs.forEach(function(s){ L += Math.hypot(s.x2 - s.x1, s.y2 - s.y1); });
    pushUndo();
    S.parts2D = S.parts2D || [];
    segs.forEach(function(s){ s.isNew = S.mode === "zo"; S.parts2D.push(s); });
    sel = {t: "p", i: S.parts2D.length - 1};
    try { flashAt = Date.now(); } catch(e){}
    save(); drawPlan();
    try { drawSelBar(); } catch(e){}
    toast("間仕切り " + fmt(Math.round(L)) + "mm を入れました");
    try { if (HB.__gap430) HB.__gap430(segs); } catch(e){}   /* CAD-431：狭すぎる所をその場で知らせる */
  }

  /* CAD-216: 描く・選ぶ中のタップ選択の行き先。本体のタップ選択（#plan の
     pointerdown）と行き先をそろえる：建具・間仕切り・設備は選択バー、
     垂れ壁は垂れ壁の編集、ゾーンは囲み編集（CAD-204 と同じく描く状態を
     落としてから開く）。 */
  function pdSelect216(tp){
    closePlaceActions24();
    if (tp.pk){
      var pk = tp.pk; HB.__tap25=tp.mm; HB.__cands=pickCands(tp.mm);
      if (pk.t === "r"){ try { tareEdit(pk.i); } catch(er){} return; }
      sel = {t: pk.t, i: pk.i, ...(pk.t === "p" ? {tapMM:tp.mm} : {})};
      try { drawPlan(); } catch(er){}
      try { drawSelBar(); } catch(er){}
      return;
    }
    if (showPlaceActions(tp.mm)) return;
    if (tp.zi >= 0 && !(HB.__lockRoom443 && HB.__lockRoom443())){
      pdOff(true);
      if (HB.__closeRoom176){ try { HB.__closeRoom176(); } catch(er){} }
      enclMode = true;
      try { document.body.classList.add("enclmode"); } catch(er){}
      try { drawToolsUI(); } catch(er){}
      enclStartEdit("z", tp.zi);
    }
  }

  var slot = document.getElementById("slotM");
  if (!slot) return;
  slot.addEventListener("pointerdown", function(e){
    if (!HB.__partDraw || !HB.__pageM || !S.edges) return;
    if (e.target.closest && e.target.closest("button")) return;
    if (typeof enclMode !== "undefined" && enclMode) return;
    if ((typeof tatMode !== "undefined" && tatMode) || (typeof eraMode !== "undefined" && eraMode)) return;
    if (HB.__delMode) return;
    if (e.isPrimary === false) return;
    if(sel?.t==="o" && HB.__grab476==="o"+sel.i && pickCands(toMM(planPt(e))).some(c=>c.t==="o" && c.i===sel.i)) return;
    e.preventDefault(); e.stopPropagation();
    try { slot.setPointerCapture(e.pointerId); } catch(er){}
    var p = planPt(e);
    pdInk = {id: e.pointerId, sv: [p], mm: [toMM(p)]};
    var pl = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
    pl.id = "pdInk";
    pl.setAttribute("fill", "none"); pl.setAttribute("stroke", "#E8742C"); pl.setAttribute("stroke-width", "3");
    pl.setAttribute("stroke-linecap", "round"); pl.setAttribute("stroke-linejoin", "round"); pl.setAttribute("stroke-dasharray", "8 5");
    document.getElementById("plan").appendChild(pl);
    pdInk.el = pl;
    /* CAD-216: 押した場所の候補を記録する。動かさずに離した時だけ選択に回し、
       なぞれば従来通り壁になる（始点が物の上でも、描画に化ける事はない）。 */
    var mmD = toMM(p), pkD = null, ziD = -1;
    try { var csD = pickCands(mmD); if (csD && csD.length) pkD = csD[0]; } catch(er){}
    if (!pkD){
      try {
        var ZD = S.zones || [];
        for (var zi = ZD.length - 1; zi >= 0; zi--){
          var z = ZD[zi];
          if (!z || z.fid || typeof ZT === "undefined" || !ZT[z.k]) continue;
          if (mmD[0] > z.x0 && mmD[0] < z.x1 && mmD[1] > z.y0 && mmD[1] < z.y1){ ziD = zi; break; }
        }
      } catch(er){}
    }
    pdTap = {id: e.pointerId, cx: e.clientX, cy: e.clientY, t: Date.now(), pk: pkD, zi: ziD, mm:mmD, dev: 0};
  }, true);
  slot.addEventListener("pointermove", function(e){
    if (!pdInk || e.pointerId !== pdInk.id) return;
    if (pdTap && e.pointerId === pdTap.id){ var dv = Math.hypot(e.clientX - pdTap.cx, e.clientY - pdTap.cy); if (dv > pdTap.dev) pdTap.dev = dv; }
    e.preventDefault(); e.stopPropagation();
    var p = planPt(e), l = pdInk.sv[pdInk.sv.length - 1];
    if (Math.hypot(p[0] - l[0], p[1] - l[1]) < 2) return;
    /* CAD-318: 指を来た道に戻すと、なぞりの線も巻き戻る。頭の進む向き
       （4点前→頭）と逆向きに動いた時だけ、近くにある昔の点まで点列を
       切り詰める。角を曲がる動きは直角までなので、この判定には
       引っかからない。表示側（len318js）も同じ物差しで巻き戻る。 */
    var cut318 = -1, n318 = pdInk.sv.length;
    if (n318 >= 5){
      var hd318 = pdInk.sv[n318 - 1], bk318 = pdInk.sv[n318 - 5];
      var hx318 = hd318[0] - bk318[0], hy318 = hd318[1] - bk318[1], hl318 = Math.hypot(hx318, hy318);
      var mx318 = p[0] - hd318[0], my318 = p[1] - hd318[1], ml318 = Math.hypot(mx318, my318);
      if (hl318 > 3 && ml318 > 1 && (mx318 * hx318 + my318 * hy318) < -0.5 * ml318 * hl318){
        for (var i318 = n318 - 2; i318 >= 0; i318--){
          if (Math.hypot(p[0] - pdInk.sv[i318][0], p[1] - pdInk.sv[i318][1]) <= 10){ cut318 = i318; break; }
        }
      }
    }
    if (cut318 >= 0){ pdInk.sv.length = cut318 + 1; pdInk.mm.length = cut318 + 1; }
    else { pdInk.sv.push(p); pdInk.mm.push(toMM(p)); }
    pdInk.el.setAttribute("points", pdInk.sv.map(function(q){ return q.join(","); }).join(" "));
  }, true);
  var end = function(e){
    if (!pdInk || e.pointerId !== pdInk.id) return;
    e.stopPropagation();
    var mm = pdInk.mm;
    if (pdInk.el) pdInk.el.remove();
    pdInk = null;
    /* CAD-216: 動かさないタップで物の上なら、壁を作らず選択に回す */
    var tp = (pdTap && pdTap.id === e.pointerId) ? pdTap : null; pdTap = null;
    if (tp && tp.dev <= 14 && Date.now() - tp.t <= 900 && (tp.pk || tp.zi >= 0 || e.type==="pointerup")){ pdSelect216(tp); return; }
    closePlaceActions24();
    pdFinish(mm);
  };
  slot.addEventListener("pointerup", end, true);
  slot.addEventListener("pointercancel", end, true);
  HB.__pdFinish127 = pdFinish;   /* CAD-667：新しい図面（KAKU2）の「間仕切り」から同じ計算を呼ぶための口。動きは変えない */
})();
