
/* ===== CAD-448（2026-11-21・本人の実機動画と決定）：間取り編集画面で木目の図面を
   ピンチ・移動すると激しくカクつく件。実測と直しの考え方は build448.py の頭書き。
   既存ブロックは無変更。このブロックは2つだけする：
   1) ジェスチャ中（ピンチ中／図面にタッチ中／スクロールが止まって300msまで）
      body.gz448 を付ける（上の style がテクスチャを平色にする）。
   2) ビュー操作のジェスチャ中だけ drawPlan を遅らせ、静まってから1回だけ実行する。
      描く・置く・ドラッグの最中の drawPlan は従来通り即時に走る。
   あわせて、立体図キレイ（CAD-254）の対象外の家で「きれい」を押した時に、
   何も起きない理由をトーストで出す（対象外＝平屋の四角い家以外。表示だけ）。 */
(function(){
  "use strict";
  var touchesNow = 0, lastScrollAt = 0, lastTouchEndAt = 0, lastActAt = Date.now();
  function surf(t){ try { return !!(t && t.closest && t.closest("#planWrap, #iso, #pvSvg, #sec, #draw")); } catch(e){ return false; } }
  function pinchBusy(){ try { var s = (typeof HB !== "undefined" && HB.__pinch153State) ? HB.__pinch153State() : null; return !!(s && (s.mode === "pinch" || s.mode === "dead")); } catch(e){ return false; } }
  function gesturing(){ return touchesNow > 0 || pinchBusy() || (Date.now() - lastScrollAt < 300) || (Date.now() - lastTouchEndAt < 300); }
  function sync(){ try { document.body.classList.remove("gz448"); } catch(e){} }   /* CAD-469：床の柄はいつも出す（平色に切り替える時にチカチカしていた） */
  ["touchstart", "touchmove"].forEach(function(tn){ document.addEventListener(tn, function(e){ try { if (surf(e.target)){ touchesNow = e.touches ? e.touches.length : touchesNow; lastActAt = Date.now(); sync(); } } catch(err){} }, { capture: true, passive: true }); });
  ["touchend", "touchcancel"].forEach(function(tn){ document.addEventListener(tn, function(e){ try { touchesNow = e.touches ? e.touches.length : 0; lastActAt = Date.now(); if (!touchesNow) lastTouchEndAt = Date.now(); sync(); } catch(err){} }, { capture: true, passive: true }); });
  document.addEventListener("scroll", function(e){ try { var t = e.target; if (t && t.nodeType === 1 && ((t.closest && t.closest("#planWrap")) || (t.querySelector && t.querySelector("#plan")))){ lastScrollAt = Date.now(); lastActAt = Date.now(); sync(); } } catch(err){} }, true);
  setInterval(function(){ /* 張り付き保険：3秒動きが無ければ数え直す（pz262 の見張りと同じ考え方） */
    try { if (touchesNow > 0 && !pinchBusy() && Date.now() - lastActAt > 3000) touchesNow = 0; sync(); } catch(e){}
  }, 150); sync();

  /* drawPlan の遅延（ビュー操作のジェスチャ中だけ） */
  function viewOnly(){
    try {
      if (pinchBusy()) return true;
      if (!gesturing()) return false;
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
  try {
    var origDP = window.drawPlan;
    if (typeof origDP === "function" && !origDP.__gz448){
      var pending = false;
      var wrapped = function(){
        if (viewOnly()){
          if (!pending){
            pending = true;
            var iv = setInterval(function(){
              if (!viewOnly()){ clearInterval(iv); pending = false; try { origDP.apply(null, []); } catch(e){} }
            }, 120);
          }
          return;
        }
        return origDP.apply(this, arguments);
      };
      wrapped.__gz448 = true;
      window.drawPlan = wrapped;
    }
  } catch(e){}

  /* キレイ対象外の家で「きれい」を押したら理由を出す（CAD-254 のハンドラより後で見る） */
  document.addEventListener("click", function(e){
    try {
      var t = e.target;
      var b = t && t.closest ? t.closest('[data-h3d="fine"]') : null;
      if (!b) return;
      if (window.House3D && typeof House3D.supported === "function" && typeof S !== "undefined" && S && !House3D.supported(S)){
        if (typeof toast === "function") toast("キレイ表示は、まだ四角い家だけです（2階建ては、2階を作った家）。この家では軽い表示のままです");
      }
    } catch(err){}
  }, true);
})();
