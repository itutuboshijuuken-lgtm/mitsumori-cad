
/* ---------- 床材：古い「シートフロア」の保存データは、フローリング（複合）に読み替える ---------- */
(function(){
  function one(o){ if (!o) return; if (o.flType === "flSheet") o.flType = "flComp"; (o.roomFin || []).forEach(e => { if (e && e.t === "flSheet") e.t = "flComp"; }); }
  window.fixFlSheet = function(){ try { one(S); (S.fl || []).forEach(f => one(f && f.snap)); } catch(e){} };
  /* 旧 go ラッパー（別名 g0）は段階1で blk02 の統合 go へ畳み込み済み（fixFlSheet() は前段として取り込み）。 */
  /* 旧 loadProject ラッパー（別名 lp・後段 fixFlSheet）は段階1で blk02 の統合 loadProject へ畳み込み済み（後段として取り込み）。 */
  /* 旧 flLoad ラッパー（別名 fl・後段 fixFlSheet）は段階1で blk02 の統合 flLoad へ畳み込み済み（後段として取り込み）。 */
  fixFlSheet();
})();
