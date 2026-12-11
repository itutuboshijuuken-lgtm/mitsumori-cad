
/* ---------- 大きい家だけ：寸法を入れる時、その辺に自動で寄る（軽い追加） ---------- */
(function(){
  if (typeof editEdge !== "function" || typeof applyPV !== "function") return;
  const padEl = document.getElementById("pad");
  let zoomed = false;
  function bigHouse(){
    try {
      if (!S.edges || !S.edges.length) return false;
      if (areaMM() >= 6.0e7) return true;
      return Math.max.apply(null, S.edges.map(e => e.v || 0)) >= 9100;
    } catch(e){ return false; }
  }
  function restore(){
    if (!zoomed) return; zoomed = false;
    try { resetPV(); applyPV(); } catch(e){}
  }
  if (padEl) new MutationObserver(() => { if (padEl.hidden) restore(); }).observe(padEl, { attributes: true, attributeFilter: ["hidden"] });
  /* 旧 editEdge ラッパー（後段のみ）は段階2で blk02 の統合 editEdge へ畳み込み済み。
     実体は IIFE 局所（bigHouse・zoomed）を使うため、統合側が HB 経由で呼べる様に登録だけ残す
     （registry の95種には含めない HB 内部専用の口）。 */
  HB.__eePost41 = function(i){
    if (HB.__nbtut || !bigHouse()) return;
    const T = HB.__planT; if (!T) return;
    const p = pts(); if (!p || !p.length) return;
    const a = p[i], c = p[(i + 1) % p.length]; if (!a || !c) return;
    PV.cx = (a[0] + c[0]) / 2 * T.s + T.ox;
    PV.cy = (a[1] + c[1]) / 2 * T.s + T.oy;
    PV.z = 1.8; zoomed = true;
    try { applyPV(); } catch(e){}
  };
})();
