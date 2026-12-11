
/* ===== CAD-374：ピンチ中の余分な描き直しを抑える =====
   選択中のピンチ前後に走る drawPlan（実測 1 回約 83ms）の発生源は 2 つ：
   (1) 間取り pointerdown の選択解除（1 本目の指が空き地に触れた瞬間に発火）
   (2) mSel 見張り（150ms）が選択バーの表示切替で発火し、選択直後のピンチに重なる
   どちらも「ピンチかもしれない間」は描き直しを遅らせ、ピンチが終わってから
   1 回だけ流す。普通のタップでは約 110ms 遅れるだけで、動作は従来通り。 */
(function(){ "use strict";
  window.__pinchBusy374 = function(){
    try { const s = (typeof HB !== "undefined" && HB.__pinch153State) ? HB.__pinch153State() : null; return !!(s && (s.mode === "pinch" || (s.mode === "dead" && s.n > 0))); } catch(e){ return false; }
  };
  let pend374 = false;
  window.__dpDefer374 = function(){
    if (pend374) return; pend374 = true;
    let tries = 0;
    const tick374 = () => {
      if (window.__pinchBusy374() && tries < 20){ tries++; setTimeout(tick374, 150); return; }
      pend374 = false;
      try { drawPlan(); } catch(e){}
    };
    setTimeout(tick374, 110);
  };
})();
