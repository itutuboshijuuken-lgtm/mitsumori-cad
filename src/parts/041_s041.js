
/* ---------- タイル・漆喰・カーテンボックス・腰壁：壁1面ぜんぶ置き（腰壁は、置く前に高さを聞く） ---------- */
(function(){
  const WH = ["tile", "shikkui", "curtbox", "waist"];
  const hint = k => toast(`${FK[k][0]}：貼る壁の面をタップ`);
  /* 旧 fxStartPlace ラッパー（別名 sp・前段で WH を振り分け）は画面4・後半で blk02 の統合 fxStartPlace へ
     畳み込み済み（前段として取り込み）。前段はこの IIFE の局所（WH・hint）を使うため、処理したら true を
     返す登録だけを残す（registry の95種には含めない HB 内部専用の口）。 */
  HB.__fxStartPre23 = function(k){
    if (!WH.includes(k)) return false;
    if (k === "waist"){
      const go1 = v => { fxPendSz = {k, hgt: Math.max(100, v)}; fxPending = k; fxUI(); hint(k); };
      openPad({title: "腰壁の高さ（置く前に選べます）", unit: "mm", value: 900, extra: FKPRE.waist.h.map(v => ({label: fmt(v), fn: () => { closePad(); go1(v); }})), done: v => { if (v) go1(v); }});
    } else { fxPendSz = null; fxPending = k; fxUI(); hint(k); }
    return true;
  };
  /* 旧 fxPlace ラッパー（別名 fp・後段で WH の置き直し）は画面4・後半で blk02 の統合 fxPlace へ畳み込み済み
     （後段として取り込み）。後段はこの IIFE の局所 WH を使うため、本体より前に捕った k・n0 を受け取る
     登録だけを残す（registry の95種には含めない HB 内部専用の口）。後段の文面は原文 verbatim。 */
  HB.__fxSeg23 = function(k, n0){
    try {
      if (WH.includes(k) && (S.fx || []).length > n0){
        const f = S.fx[S.fx.length - 1], w = fxWall(fxProj(), f.w), Hw = Math.min(chEff(), w.H || chEff());
        f.len = w.L; f.u = 0;
        if (k === "tile" || k === "shikkui"){ f.z = 0; f.hgt = Hw; }
        fxClamp(f); save(); drawRoom();
      }
    } catch(e){}
  };
})();
