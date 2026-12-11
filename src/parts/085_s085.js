
/* ================= CAD-137：開いた直後の表示ずれ対策（確認描画） =================
   drawPlan は slotM の実寸や画面変換など、その瞬間のレイアウトを測って描く。
   プロジェクトを開いた直後やステップを切り替えた直後は、レイアウトがまだ
   確定しきっておらず、実機では最初の1枚だけ位置・大きさがずれて描かれ、
   触るかリサイズが来るまで直らない事があった。そこで go() のたび（および
   起動直後）に、レイアウト確定後（2フレーム後）にもう1回だけ drawPlan を
   引き直し、最初に描かれた形と確定後の形を一致させる。図形・計算・保存
   データは一切変えない（同じ内容の描き直し）。 */
(function(){
  "use strict";
  var pend137 = false;
  HB.__planConfirm137 = function(){
    if (pend137) return; pend137 = true;
    var n = 0;
    var tick137 = function(){
      n++;
      if (n < 2){ requestAnimationFrame(tick137); return; }
      pend137 = false;
      try { if ((step === 2 || step === "M") && typeof S !== "undefined" && S && S.edges) drawPlan(); } catch(e){}
    };
    requestAnimationFrame(tick137);
  };
  /* 旧 go ラッパー（別名 g137）は段階1で blk02 の統合 go へ畳み込み済み（HB.__planConfirm137() は後段として取り込み）。 */
  HB.__planConfirm137();
})();
