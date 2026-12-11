
/* ---------- 置く物：切り替えるまで、同じ物を続けて置く（建具・窓・その他） ---------- */
(function(){
  const BOX = {door: "toolCh", win: "toolCh", etc: "toolCh2"};
  HB.__put = null; HB.__sashAct = null;
  const clearPut = () => { HB.__put = null; HB.__sashAct = null; };
  HB.__putOff = () => { if (!HB.__put) return; clearPut(); try { toast("やめました"); } catch(e){} try { drawToolsUI(); } catch(e){} };
  /* 旧 drawToolsUI ラッパー（別名 origUI・前段で構えの解除、後段で置く物の結線）は段階1で blk02 の統合 drawToolsUI（内側 drawToolsUICore）へ畳み込み済み。
     このブロックが読み込まれた事を統合側が判別できるよう、印だけを残す（HB 内部専用の印。registry の94種には含めない）。 */
  HB.__dtSeg06 = true;
  /* 旧 ltPlanClick ラッパー（別名 lp）は段階1で blk02 の統合 ltPlanClick へ畳み込み済み（段5・本文は統合側に verbatim）。
     このブロックが読み込まれた事を統合側が判別できるよう、印だけを残す（HB 内部専用の印。registry の94種には含めない）。 */
  HB.__ltSeg06 = true;
  /* 旧 sashAskState ラッパー（別名 sa・前段＋本体呼び出し＋後段）は段階2で blk02 の統合 sashAskState へ畳み込み済み（前段・後段とも原文 verbatim を統合側へ移設）。
     このブロックが読み込まれた事を統合側が判別できるよう、印だけを残す（HB 内部専用の印。registry の95種には含めない）。 */
  HB.__sashSeg06 = true;
})();
