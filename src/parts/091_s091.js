
/* ================= CAD-153：ピンチ拡大縮小の作り直し（瞬時判定ゲート） =================
   本人の条件（2026-11-10）:
   ・二本指で触った瞬間にピンチと判定する「瞬時判定」を新しい仕組みとして作る
     （初回の仕組み＝瞬時判定が無く一本指操作まで反応して誤作動した物の復活は禁止）。
   ・一本指の操作（なぞる・置く・ドラッグ・タップ）は絶対に誤作動させない。
   ・二本指は絶対に描く動作・置く動作に化けない（実機動画: 全画面で拡大しようと
     二本指を置くと間仕切りが次々入った）。
   仕組み:
   ・window の capture で全 pointer イベントを最初に見るゲート。
   ・図面サーフェス（#planWrap / #draw / #iso / #pvSvg / #sec / 小編集器）への
     touch だけを数える。1本目はそのままアプリへ通す（従来通り）。
   ・2本目が触れた瞬間、その pointerdown をアプリへ渡さずピンチ確定する。
     進行中の一本指操作（各インク・ドラッグ）は取り消し、1本目の down で
     既に記録されてしまった操作は undo スナップショットで巻き戻す。
   ・ピンチ中と、その後 指が全部離れるまで（dead）は、サーフェスへの pointer
     イベントを一切アプリへ渡さない。残った1本で線が伸びる事故も防ぐ。
   ・拡大縮小: #plan は既存の PV（中心＋倍率）モデル。他の SVG は viewBox を
     二本指の中点アンカーで拡縮する。倍率は #plan 1〜8倍、その他 1〜6倍。
   ・CAD-136 のピンチ初期化は無効化済み（このゲートが全ステップで担当）。 */
(function(){
  "use strict";
  HB.__pinch153 = true;
  var G = { mode: "idle", touch: {}, order: [], pz: null, undoDepth: -1, clickBlockUntil: 0, vb: {} };
  var VB_IDS = { draw: 1, iso: 1, pvSvg: 1, sec: 1 };

  var st = document.createElement("style");
  st.textContent = "#draw, #iso, #pvSvg, #sec, #kt-svg, #kg-svg, #wl-svg { touch-action: none; }";
  document.head.appendChild(st);

  function surfOf(e){
    var t = e.target;
    if (!t || !t.closest) return null;
    if (t.closest("#planWrap")) return document.getElementById("plan");
    return t.closest("#draw, #iso, #pvSvg, #sec, #kt-svg, #kg-svg, #wl-svg");
  }
  function track(e, el){
    var t = G.touch[e.pointerId];
    if (!t){ t = G.touch[e.pointerId] = { x: 0, y: 0, el: null }; G.order.push(e.pointerId); }
    t.x = e.clientX; t.y = e.clientY;
    if (el) t.el = el;
  }
  function untrack(e){
    if (G.touch[e.pointerId]){ delete G.touch[e.pointerId]; G.order = G.order.filter(function(id){ return id !== e.pointerId; }); }
  }
  function twoPts(){
    if (G.order.length < 2) return null;
    var a = G.touch[G.order[0]], b = G.touch[G.order[1]];
    if (!a || !b) return null;
    return { a: a, b: b, mid: [(a.x + b.x) / 2, (a.y + b.y) / 2], d: Math.max(10, Math.hypot(b.x - a.x, b.y - a.y)) };
  }

  /* 進行中の一本指操作を取り消す（データは触らない。記録済みの物は rollbackGesture で戻す） */
  function cancelInProgress(){
    /* 描く（#draw）の途中線 */
    try { if (cur){ if (curEl) curEl.remove(); if (strokes && strokes.length && strokes[strokes.length - 1] === cur) strokes.pop(); else if (strokes) strokes = strokes.filter(function(s){ return s !== cur; }); cur = null; curEl = null; inkM = null; } } catch(err){}
    /* 間取りの drawMode インク（pInk は点の配列。掃除は inkEnd と同じ形） */
    try { if (pInk){ pInk = null; var g1 = document.getElementById("planInk"); if (g1) g1.innerHTML = ""; } } catch(err){}
    /* 完成図のなぞり */
    try { if (tr){ if (tr.line) tr.line.remove(); tr = null; } } catch(err){}
    /* ドラッグ選択・移動 */
    try { if (dragging){ clearTimeout(dragging.timer); var wasMoved = !!dragging.moved; if (wasMoved){ try { Object.assign(dragging.obj, JSON.parse(JSON.stringify(dragging.orig))); } catch(e2){} } dragging = null; var w = document.getElementById("planWrap"); if (w) w.classList.remove("dragArmed"); if (wasMoved){ try { drawPlan(); } catch(e3){} } } } catch(err){}
    /* モジュール内インク（フック経由） */
    try { if (HB.__pdCancel153) HB.__pdCancel153(); } catch(err){}
    try { if (HB.__eraCancel153) HB.__eraCancel153(); } catch(err){}
    /* top-level let のインク類 */
    try { if (tatInk){ if (tatInk.el) tatInk.el.remove(); tatInk = null; } } catch(err){}
    try { if (enclInk){ if (enclInk.el) enclInk.el.remove(); enclInk = null; } } catch(err){}
    try { if (eraInk){ if (eraInk.el) eraInk.el.remove(); eraInk = null; } } catch(err){}
  }

  /* 1本目の down 以後に pushUndo された分は、その down 直前の状態へ巻き戻す
     （タップで即記録される道具・消しゴムの途中消去などが対象。
       ドラッグ選択のスナップショットは中身が同じなので戻しても無害） */
  function rollbackGesture(){
    try {
      if (G.undoDepth < 0 || typeof undoStack === "undefined") return;
      if (undoStack.length > G.undoDepth){
        var target = undoStack[G.undoDepth];
        undoStack.length = G.undoDepth;
        try { redoStack.length = 0; } catch(err){}
        if (target) undoRestore(target);
        if (typeof undoUi === "function") undoUi();
        G.undoDepth = undoStack.length;
      }
    } catch(err){}
  }

  function readVB(el){ var a = (el.getAttribute("viewBox") || "").trim().split(/\s+/).map(Number); if (a.length !== 4 || a.some(isNaN)) return null; return { x: a[0], y: a[1], w: a[2], h: a[3] }; }
  function vbStr(v){ return v.x + " " + v.y + " " + v.w + " " + v.h; }
  function setVB(el, v){ el.setAttribute("viewBox", vbStr(v)); }
  function clampPan(v, h0, hw, w){ if (w >= hw) return h0; return Math.max(h0, Math.min(h0 + hw - w, v)); }

  function enterPinch(){
    G.mode = "pinch";
    G.clickBlockUntil = Date.now() + 450;
    cancelInProgress();
    rollbackGesture();
    try { moved = true; tapCancel = true; } catch(err){}
    var tp = twoPts();
    G.pz = { kind: "block" };
    if (!tp) return;
    var el = tp.a.el;
    if (el && el.id === "plan"){
      try {
        if (PV.cx == null){ var c = mViewCenterSvg(); PV.cx = c[0]; PV.cy = c[1]; }
        G.pz = { kind: "plan", z0: PV.z, d0: tp.d, a: planPt({ clientX: tp.mid[0], clientY: tp.mid[1] }) };
        pz320Begin(G.pz, el);
      } catch(err){ G.pz = { kind: "block" }; }
    } else if (el && VB_IDS[el.id]){
      var cur = readVB(el);
      if (cur){
        var stt = G.vb[el.id];
        var home = (stt && stt.last === vbStr(cur)) ? stt.home : cur;
        G.pz = { kind: "vb", el: el, home: home, z0: home.w / cur.w, d0: tp.d };
      }
    }
  }

  function reAnchor(){
    var tp = twoPts(); if (!tp || !G.pz) return;
    var pz = G.pz;
    if (pz.kind === "plan"){ try { if (pz.dirty320) pz320Commit(pz, tp.mid); pz.z0 = PV.z; pz.a = planPt({ clientX: tp.mid[0], clientY: tp.mid[1] }); pz.d0 = tp.d; pz320Begin(pz, pz.el); } catch(err){} }
    else if (pz.kind === "vb"){ var cur = readVB(pz.el); if (cur){ pz.z0 = pz.home.w / cur.w; pz.d0 = tp.d; } }
  }

  function movePinch(){
    var tp = twoPts(); if (!tp || !G.pz) return;
    var pz = G.pz;
    if (pz.kind === "plan"){
      try {
        PV.z = Math.max(1, Math.min(4, pz.z0 * tp.d / pz.d0));   /* CAD-463：上限は確定時と同じ4（前は8まで広がってから指を離すと4へ跳ね戻り、ガクッと見えた） */
        pz320Move(pz, tp);
      } catch(err){}
    } else if (pz.kind === "vb"){
      try {
        var el = pz.el, home = pz.home; if (!el || !home) return;
        var cur = readVB(el); if (!cur) return;
        var z = Math.max(1, Math.min(6, pz.z0 * tp.d / pz.d0));
        var rect = el.getBoundingClientRect(); if (!rect.width || !rect.height) return;
        var fx = (tp.mid[0] - rect.left) / rect.width, fy = (tp.mid[1] - rect.top) / rect.height;
        var ax = cur.x + fx * cur.w, ay = cur.y + fy * cur.h;
        var nw2 = home.w / z, nh2 = home.h / z;
        var nx = clampPan(ax - fx * nw2, home.x, home.w, nw2), ny = clampPan(ay - fy * nh2, home.y, home.h, nh2);
        var vb = z <= 1.001 ? home : { x: nx, y: ny, w: nw2, h: nh2 };
        setVB(el, vb);
        G.vb[el.id] = { home: home, last: vbStr(vb) };
      } catch(err){}
    }
  }

  /* ピンチ終了時: 本体側の touches / pinch 状態を掃除する
     （指の up を飲み込むため、本体の endT が走らず状態が残るのを防ぐ） */
  function endPinch(){
    try { if (G.pz && G.pz.kind === "plan" && G.pz.dirty320) pz320Commit(G.pz, null); } catch(err){}
    G.pz = null;
    G.clickBlockUntil = Date.now() + 450;
    try { if (typeof touches !== "undefined" && touches && touches.clear) touches.clear(); } catch(err){}
    try { pinch = null; } catch(err){}
    try { moved = true; tapCancel = true; } catch(err){}
  }

  window.addEventListener("pointerdown", function(e){
    if (e.pointerType !== "touch") return;
    if (G.mode === "pinch" || G.mode === "dead"){
      track(e, surfOf(e));
      e.preventDefault(); e.stopImmediatePropagation();
      if (G.mode === "dead" && G.order.length >= 2) enterPinch();
      return;
    }
    var el = surfOf(e);
    if (!el) return;
    var wasEmpty = G.order.length === 0;
    track(e, el);
    if (wasEmpty){
      G.mode = "one";
      try { G.undoDepth = undoStack.length; } catch(err){ G.undoDepth = -1; }
      return;
    }
    /* 2本目: その場でピンチ確定。この pointerdown はアプリへ渡さない */
    e.preventDefault(); e.stopImmediatePropagation();
    enterPinch();
  }, true);

  window.addEventListener("pointermove", function(e){
    if (e.pointerType !== "touch") return;
    if (!G.touch[e.pointerId]) return;
    track(e, null);
    if (G.mode === "pinch"){ e.preventDefault(); e.stopImmediatePropagation(); movePinch(); }
    else if (G.mode === "dead"){ e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);

  function onUp(e){
    if (e.pointerType !== "touch") return;
    if (G.mode === "pinch"){
      e.preventDefault(); e.stopImmediatePropagation();
      untrack(e);
      if (G.order.length >= 2) reAnchor();
      else { G.mode = "dead"; endPinch(); }
      return;
    }
    if (G.mode === "dead"){
      e.preventDefault(); e.stopImmediatePropagation();
      untrack(e);
      if (!G.order.length) G.mode = "idle";
      return;
    }
    if (G.touch[e.pointerId]){ untrack(e); if (!G.order.length) G.mode = "idle"; }
  }
  window.addEventListener("pointerup", onUp, true);
  window.addEventListener("pointercancel", onUp, true);

  /* ピンチ直後の click（fx のタップ配置など click で確定する物）を飲む */
  /* CAD-383: ピンチ直後の click は図面だけでなく主要UI（手順・道具バー・
     全画面・閉じる）でも飲む。ピンチ終了でステップバーが指の下に出た時に
     click が素通しして手順が切り替わった（diag-pinch で確定）。 */
  function majorUI153(e){
    var t = e.target;
    if (!t || !t.closest) return false;
    return !!(t.closest("[data-step]") || t.closest("#planBar") || t.closest("#toolTabs") || t.closest("#fsBtn") || t.closest("#zFsBtn") || t.closest("#closeAllFloat"));
  }
  window.addEventListener("click", function(e){
    if (G.mode === "pinch" || G.mode === "dead" || Date.now() <= G.clickBlockUntil){
      if (surfOf(e) || majorUI153(e)){ e.preventDefault(); e.stopImmediatePropagation(); }
    }
  }, true);

  /* Safari のジェスチャ拡大を図面サーフェスでは止める */
  window.addEventListener("gesturestart", function(e){ if (surfOf(e)) e.preventDefault(); }, true);

  /* CAD-320: ピンチ中の #plan は要素をリサイズせず CSS transform で拡縮する。
     applyPV は move のたびに SVG の幅を変えて強制レイアウト＋全体の再描画を
     起こし、カクつきの主犯だった（perf320 で実測）。ピンチ中は style の
     書き換えだけにし、確定は指が離れた時に従来の計算を1回だけ走らせる。
     アンカー（指の中点の下の点）は開始時に getScreenCTM で要素内 px に固定
     するので、レターボックス等があってもずれない。 */
  function pz320Begin(pz, el){
    pz.el = el; pz.dirty320 = false; pz.lastMid = null;
    if (el.style.transform){ el.style.transform = ""; el.style.willChange = ""; try { applyPV(); } catch(err){} }
    var r = el.getBoundingClientRect();
    pz.rect = { left: r.left, top: r.top, width: r.width, height: r.height };
    pz.zBase = PV.z;
    pz.ax = null; pz.ay = null;
    try {
      var ctm = el.getScreenCTM();
      if (ctm){
        var pt = el.createSVGPoint(); pt.x = pz.a[0]; pt.y = pz.a[1];
        var sp = pt.matrixTransform(ctm);
        pz.ax = sp.x - r.left; pz.ay = sp.y - r.top;
      }
    } catch(err){}
    if (pz.ax == null){ pz.ax = pz.a[0] / PV.W * r.width; pz.ay = pz.a[1] / PV.H * r.height; }
    el.style.transformOrigin = "0 0";
    el.style.willChange = "transform";
  }

  function pz320Move(pz, tp){
    if (!pz.el || pz.ax == null) return;
    var s = PV.z / pz.zBase;
    var tx = tp.mid[0] - pz.rect.left - s * pz.ax;
    var ty = tp.mid[1] - pz.rect.top - s * pz.ay;
    pz.el.style.transform = "translate(" + tx + "px," + ty + "px) scale(" + s + ")";
    pz.lastMid = tp.mid;
    pz.dirty320 = true;
  }

  function pz320Commit(pz, mid){
    var el = pz.el; if (!el) return;
    var m = mid || pz.lastMid;
    el.style.transform = ""; el.style.willChange = "";
    pz.dirty320 = false;
    if (!m) return;
    /* 従来の確定計算（旧 movePinch と同じ式）を最終位置で1回だけ */
    applyPV();
    var nw = planPt({ clientX: m[0], clientY: m[1] });
    PV.cx += pz.a[0] - nw[0]; PV.cy += pz.a[1] - nw[1];
    applyPV();
  }

  HB.__pinch153State = function(){ return { mode: G.mode, n: G.order.length }; };
})();
