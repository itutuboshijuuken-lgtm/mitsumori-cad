
/* ===== CAD-451（2026-11-21・本人の実機再指摘「まだかくつく。めっちゃ拡大したら
   アプリが落ちる」「絵の問題じゃない」→ 診断 diag-repaint-breakdown-2026-11-21）：
   主因は fs423（床チカチカ止め）の走査カスケードと、見張りブロック群の連鎖。
   fs423 側の直しは fs423js 内の最小変更（CAD-451 の印つき）。このブロックは：
   1) 指が図面に触れている間は drawPlan を静定後へ回す範囲を広げる
      （gz448 は z>1.01 の時だけ。z=1 の mSel 見張り・drawSelBar 経由も止める。
      描く・置く・ドラッグ中は従来通り即時）。
   2) ピンチ中の getScreenCTM はジェスチャ開始時の値を覚えて使い回す
      （view432・ux437 の見張りが ctm.a の変化で再描画を連鎖させないため。
      確定は applyPV が走るので、その時に覚え直す）。
   3) 拡大の上限を 4 にする（落ち対策：z=8 のラスタ面が高さ 8192px を超える）。
   4) 拡大中（z>1.01）はテクスチャを平色にする（効きは副次）。
   あわせて window.__gz451Hold（ビュー操作のジェスチャ中か）を fs423 の
   ゲート用に公開する。ボタン絵・金額・保存キーは触らない。 */
(function(){
  "use strict";
  var CAP = 4;
  function zNow(){ try { return (typeof PV !== "undefined" && PV) ? (+PV.z || 1) : 1; } catch(e){ return 1; } }
  function pinchBusy(){ try { var s = (typeof HB !== "undefined" && HB.__pinch153State) ? HB.__pinch153State() : null; return !!(s && (s.mode === "pinch" || s.mode === "dead")); } catch(e){ return false; } }
  function drawOps(){
    try {
      if (typeof dragging !== "undefined" && dragging) return true;
      if (typeof drawMode !== "undefined" && drawMode) return true;
      if (typeof pInk !== "undefined" && pInk) return true;
      if (typeof tatInk !== "undefined" && tatInk) return true;
      if (typeof enclInk !== "undefined" && enclInk) return true;
      if (typeof eraInk !== "undefined" && eraInk) return true;
    } catch(e){}
    return false;
  }

  /* --- 触れている間の記録（fs423 のゲートと drawPlan 遅延で使う） --- */
  var touchesNow = 0, lastScrollAt = 0, lastTouchEndAt = 0, lastActAt = Date.now();
  function surf(t){ try { return !!(t && t.closest && t.closest("#planWrap, #iso, #pvSvg, #sec, #draw")); } catch(e){ return false; } }
  ["touchstart", "touchmove"].forEach(function(tn){ document.addEventListener(tn, function(e){ try { if (surf(e.target)){ touchesNow = e.touches ? e.touches.length : touchesNow; lastActAt = Date.now(); } } catch(err){} }, { capture: true, passive: true }); });
  ["touchend", "touchcancel"].forEach(function(tn){ document.addEventListener(tn, function(e){ try { touchesNow = e.touches ? e.touches.length : 0; lastActAt = Date.now(); if (!touchesNow) lastTouchEndAt = Date.now(); } catch(err){} }, { capture: true, passive: true }); });
  document.addEventListener("scroll", function(e){ try { var t = e.target; if (t && t.nodeType === 1 && ((t.closest && t.closest("#planWrap")) || (t.querySelector && t.querySelector("#plan")))){ lastScrollAt = Date.now(); lastActAt = Date.now(); } } catch(err){} }, true);
  function holdNow(){ return touchesNow > 0 || pinchBusy() || (Date.now() - lastScrollAt < 300) || (Date.now() - lastTouchEndAt < 300); }
  window.__gz451Hold = false;

  /* --- 4) 拡大中はテクスチャを描かない（z=1 に戻って 300ms 静まったら戻す） --- */
  var zLowSince = 0, isOn = false;
  function sync(){
    try {
      if (touchesNow > 0 && !pinchBusy() && Date.now() - lastActAt > 3000) touchesNow = 0;   /* 張り付き保険 */
      window.__gz451Hold = holdNow();
      /* CAD-463（Opus）：平色にするのは「指で拡大・移動している最中」だけ。前は拡大している間ずっと平色で、
         床を置いても柄が出ず「反映されない」ように見えていた（本人の動画 2026-11-21）。指を離して300ms静まったら柄に戻す */
      if (false){   /* CAD-465：床の柄は、拡大中も指で動かしている最中も、ずっと出す（本人「ずっとフローリングとか表示で」）。平色にしても速さはほぼ変わらないと測って確認済み */
        zLowSince = 0;
        if (!isOn){ isOn = true; document.body.classList.add("gz451z"); }
      } else {
        if (!zLowSince) zLowSince = Date.now();
        if (isOn && Date.now() - zLowSince >= 300){ isOn = false; document.body.classList.remove("gz451z"); }
      }
    } catch(e){}
  }
  setInterval(sync, 120); sync();

  /* --- 1) drawPlan 遅延の範囲拡大（指が触れている間は静定後へ。z は不問） --- */
  try {
    var origDP = window.drawPlan;
    if (typeof origDP === "function" && !origDP.__gz451){
      var pending = false, pendSince = 0;
      var wrapped = function(){
        var hold = false;
        try { hold = (touchesNow > 0 || pinchBusy() || (Date.now() - lastScrollAt < 300)) && !drawOps(); } catch(e){}
        if (hold){
          if (!pending){
            pending = true; pendSince = Date.now();
            var iv = setInterval(function(){
              var still = false;
              try { still = (touchesNow > 0 || pinchBusy() || (Date.now() - lastScrollAt < 300)) && !drawOps(); } catch(e){}
              if (!still || Date.now() - pendSince > 2500){ clearInterval(iv); pending = false; ctmReset(); try { origDP.apply(null, []); } catch(e){} }
            }, 120);
          }
          return;
        }
        ctmReset();
        return origDP.apply(this, arguments);
      };
      wrapped.__gz451 = true;
      window.drawPlan = wrapped;
    }
  } catch(e){}

  /* --- 2) ピンチ中の getScreenCTM は開始時の値を使い回す --- */
  var ctmCache = (typeof WeakMap === "function") ? new WeakMap() : null;
  function ctmReset(){ ctmCache = (typeof WeakMap === "function") ? new WeakMap() : null; }
  function pinchNow(){ try { var s = (typeof HB !== "undefined" && HB.__pinch153State) ? HB.__pinch153State() : null; return !!(s && s.mode === "pinch"); } catch(e){ return false; } }
  function cloneM(m){
    try { if (typeof DOMMatrix === "function") return new DOMMatrix([m.a, m.b, m.c, m.d, m.e, m.f]); } catch(e){}
    return m;
  }
  function wrapCtm(proto){
    try {
      if (!proto || !proto.getScreenCTM || proto.getScreenCTM.__gz451) return;
      var f = proto.getScreenCTM;
      var w = function(){
        if (ctmCache && pinchNow()){
          var c = ctmCache.get(this);
          if (c) return cloneM(c);
          var r = f.apply(this, arguments);
          if (r) ctmCache.set(this, r);
          return r;
        }
        return f.apply(this, arguments);
      };
      w.__gz451 = true;
      proto.getScreenCTM = w;
    } catch(e){}
  }
  if (typeof SVGElement !== "undefined") wrapCtm(SVGElement.prototype);
  if (typeof SVGSVGElement !== "undefined") wrapCtm(SVGSVGElement.prototype);
  var wasPinch = false;
  setInterval(function(){ var p = pinchNow(); if (wasPinch && !p) ctmReset(); wasPinch = p; }, 150);

  /* --- 3) 拡大の上限 4 --- */
  try {
    var oz = window.zoomAt;
    if (typeof oz === "function" && !oz.__gz451){
      var wz = function(f, x, y){
        try {
          if (typeof f === "number" && isFinite(f) && typeof PV !== "undefined" && PV && PV.z * f > CAP){
            f = CAP / (+PV.z || 1);
            if (!(f > 0)) f = 1;
          }
        } catch(e){}
        return oz.apply(this, [f, x, y]);
      };
      wz.__gz451 = true;
      window.zoomAt = wz;
    }
  } catch(e){}
  try {
    var oa = window.applyPV;
    if (typeof oa === "function" && !oa.__gz451){
      var wa = function(){
        try { if (typeof PV !== "undefined" && PV && PV.z > CAP) PV.z = CAP; } catch(e){}
        ctmReset();
        var r = oa.apply(this, arguments);
        sync();
        return r;
      };
      wa.__gz451 = true;
      window.applyPV = wa;
    }
  } catch(e){}
  sync();
})();
