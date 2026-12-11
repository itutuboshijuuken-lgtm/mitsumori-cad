
/* ===== CAD-383：実機指摘まとめ直しの足し算ブロック =====
   項目1・2a・2b・3c は本体側を直接直した（build383.py 参照）。
   ここは 2a の判定口・3a の層の掃除・3b の即時復帰と見張り。 */
(function(){ "use strict";
  /* ---- 2a の判定口：ピンチ中かどうか（153ゲートの状態を読む） ---- */
  window.__pinchBusy383 = function(){
    try { var s = (typeof HB !== "undefined" && HB.__pinch153State) ? HB.__pinch153State() : null;
      return !!(s && (s.mode === "pinch" || s.mode === "dead")); } catch(e){ return false; }
  };

  /* ---- 3a. 床の写真は #flAll282 の1層に統一（間取り #plan だけ） ---- */
  function cleanLayers383(){
    try {
      var svg = document.getElementById("plan"); if (!svg) return;
      ["flOver", "dir281"].forEach(function(id){
        var g = svg.querySelector("#" + id);
        if (g && g.parentNode) g.parentNode.removeChild(g);
      });
    } catch(e){}
  }
  if (typeof window.tidyPlanLabels === "function"){
    var _tp383 = window.tidyPlanLabels;
    window.tidyPlanLabels = function(){ var r = _tp383.apply(this, arguments); cleanLayers383(); return r; };
  }
  setInterval(cleanLayers383, 700);

  /* ---- 3b. drawPlan の直後に修正役を即時実行＋pz262 の見張り ---- */
  var tidyPend383 = false, tidyBusy383 = false;
  function runTidy383(){
    if (tidyBusy383) return; tidyBusy383 = true;
    try { if (window.tidyPlanLabels) window.tidyPlanLabels(); } catch(e){}
    tidyBusy383 = false;
  }
  function scheduleTidy383(){
    if (tidyPend383) return; tidyPend383 = true;
    setTimeout(function(){ tidyPend383 = false;
      try { if (document.body.classList.contains("pz262")) return; runTidy383(); } catch(e){}
    }, 30);
  }
  window.__scheduleTidy383 = scheduleTidy383;
  var lastEv383 = Date.now(), pzSeen383 = false;
  ["touchstart","touchmove","touchend","touchcancel","pointerdown","pointermove"].forEach(function(t){
    document.addEventListener(t, function(){ lastEv383 = Date.now(); }, {capture: true, passive: true});
  });
  /* pz262 の張り付き見張り：ピンチ中に drawPlan が走ると指の着地点が消えて
     touchend 自体が届かず、pz262 が残りっぱなしになる事がある（diag-floor で
     確定）。153ゲートがピンチ中でなく、しばらく操作が無ければ寿命とみなして
     外し、写真層を即時復帰させる。本物のピンチ中はゲートが pinch/dead を
     返す間は触らない。 */
  setInterval(function(){
    try {
      var pz = document.body.classList.contains("pz262");
      if (pz && !window.__pinchBusy383() && Date.now() - lastEv383 > 1200){
        document.body.classList.remove("pz262"); pz = false;
      }
      if (pzSeen383 && !pz) runTidy383();
      pzSeen383 = pz;
    } catch(e){}
  }, 250);
})();
