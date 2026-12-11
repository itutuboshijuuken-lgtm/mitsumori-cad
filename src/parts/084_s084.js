
/* ================= CAD-136：入口3つの見た目＋ピンチ初期化 =================
   入口の組み替え本体は base の drawToolTabs 置換 (edit 1) と drawToolsUI の
   外科的編集 (edit 2〜7)。ここは (a) #toolTabs を3列にする等の見た目、
   (b) 間取り図の2本指ピンチの初期化だけを行う。
   ピンチ: #planWrap のキャプチャで2本目の指を検出し、base の pinch 変数を
   初期化する。実際のズーム計算は base の pointermove ピンチ分岐 (edit 8 で
   アンカー方式に修正) が PV に乗せて行う。ピンチ開始時に進行中のドラッグ
   (間仕切り・開口の移動) は取り消し、終了直後のクリックは moved で飲み込む
   (base のクリックガードが弾く)。1本指の操作には一切触れない。 */
(function(){
  "use strict";
  if (window.grp136 === undefined){ window.grp136 = null; window.putLeaf136 = "door"; }
  var st = document.createElement("style");
  st.textContent = "#stM #toolTabs{grid-template-columns:1fr 1fr 1fr}"
    + "#grpSub{order:0}"
    + "#grpSub button{font-size:14px;min-height:36px}"
    + "#grpSub button[aria-pressed=\"true\"]{background:var(--ai);color:#fff;border-color:var(--ai)}"
    + "body.ezEasy #grpSub [data-tt=\"light\"]{display:none!important}"
    + "body.nbtutRun.ezEasy #grpSub [data-tt=\"light\"]{display:block!important}";
  document.head.appendChild(st);

  /* CAD-153: ピンチは新しい瞬時判定ゲート（末尾の CAD-153 モジュール）が全ステップで
     担当するため、136 のピンチ初期化はここで止める（grp136 の状態・CSS・PV は従来通り使う）。
     止める理由: 136 はドラッグしか取り消せず、進行中の指描き（pdInk 等）が残って
     2本指で間仕切りが記録される事故があった（本人の実機動画 2026-11-10）。 */
  return;
})();
