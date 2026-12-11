
/* ================= CAD-140：床チップの点滅＋間仕切りバーの行数調整 =================
   ・A4: 床仕様で選んでいる（arm中の）チップだけを点滅させる。本体側の凍結CSSは
     build140.py で #floorPanel を対象から外し、点滅させるチップは CAD-138 の
     decide138 が window.__flBlinkChip140 に記録する（座上げ→"za"、無垢30mm→"flMuku30" 等）。
     ここではそのチップへ armBlink を付け続け、arm が解けたら全部消す。
     チュートリアル実行中（body.nbtutRun）は触らない（従来の見え方を維持）。
   ・B: 間仕切りコントローラーの左ボタン群（.sbL）は1列に広げ、ボタン数に合わせて
     行数を詰める（「壁まで伸ばす」等の名前が切れないように。10mm は右列へ移動済み）。 */
(function(){
  "use strict";

  function syncBlink140(){
    try {
      if (document.body && document.body.classList.contains("nbtutRun")) return;
      var panel = document.getElementById("floorPanel"); if (!panel) return;
      var want = HB.__floorArm ? (HB.__flBlinkChip140 || HB.__floorArm) : null;
      panel.querySelectorAll("[data-flk]").forEach(function(b){
        var on = !!want && b.dataset.flk === want;
        if (b.classList.contains("armBlink") !== on) b.classList.toggle("armBlink", on);
      });
    } catch(e){}
  }
  setInterval(syncBlink140, 200);

  /* 旧 drawSelBar ラッパー（別名 _dsb140・後段で間仕切りバーの左ボタン群の行数を調整）は段階1で blk02 の統合 drawSelBar へ畳み込み済み
     （後段の原文は統合側へそのまま移設）。後段は全局しか使わないため HB 登録はせず、代わりに「このブロックまで読み込みが進んだ」印だけを残す：
     統合側はこの印がある時だけ後段を実行し、読み込み途中の段階（このブロック評価前は段自体が無かった）を再現する
     （registry の94種には含めない HB 内部専用の口）。 */
  HB.__dsbSeg68 = true;
})();
