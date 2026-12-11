
/* ===== CAD-443／CAD-469（Opus）：部屋を選んで床の種類を押したら、その部屋だけをその床にする。
   CAD-469：①押した瞬間（pointerdown）に、開いている部屋の点を覚える（ボタンの処理で部屋の選択が消えた後に読んでいて、空振りしていた）
   ②付けたら「構え」を外す。外さないと、次に別の部屋をタップした時に前の床で塗られて「思った通りにならない」ことになっていた（本人の動画 2026-11-21） ===== */
(function(){
  "use strict";
  var last = 0, pt0 = null;
  window.addEventListener("pointerdown", function(e){ var b = e.target && e.target.closest ? e.target.closest("#roomBar176 [data-flk]") : null; if (!b) return; try { pt0 = HB.__roomPt433 && HB.__roomPt433(); pt0 = pt0 ? [pt0[0], pt0[1]] : null; } catch(er){ pt0 = null; } }, true);
  var h = function(e){
    /* CAD-519：即適用はやめた。部屋バーのチップは「構え」までにし、部屋全体は
       部屋をタップ、一部だけは指で囲んで決める（部屋バーの案内文どおりの形）。
       CAD-443/469 の即適用があると構えがその場で消費され、先に選んでから
       囲む経路（flInkEnd158）に辿り着けなかった（残作業・翔伍の指示
       2026-11-21 23:43）。適用後に構えが残る事故（469の指摘）は、部屋タップ
       適用では CAD-397/384 がバーを閉じて構えを落とし、囲み適用では保留
       （pendEncl173）へ移す時に構えを落とすため、起きない。 */
    return;
  };
  window.addEventListener("pointerup", h, true); window.addEventListener("click", h, true);   /* window で先に受ける（document では他の仕組みに止められていた） */
})();
