
/* ================= CAD-367：床仕様のまとめ直し（見た目の調整） =================
   翔伍と3回の確認を経て確定（2026-11-18）。本体の変更は floorPanelSync
   （床仕様ボタンを作らない）と renderRoomBar176（パネルをバーへ移す）。
   ここでは下の大きなボタンの並びの調整だけを持つ：
   ・床仕様ボタンが無くなったので #toolTabs は2列。
   ・部屋の選択中（body.rmSel367）は「置く」を隠し、1列にする。
     選択が外れたら「置く」は戻る。 */
(function(){
  "use strict";
  var st = document.createElement("style");
  st.id = "sty367";
  st.textContent =
    "body #stM #toolTabs{grid-template-columns:1fr 1fr}"
    + "body.rmSel367 #stM #toolTabs{grid-template-columns:1fr}"
    + "body.rmSel367 #toolTabs [data-tt='put']{display:none!important}"
    + "#roomBar176 #floorPanel{margin:0}"
    + "#roomBar176 #flBranch{margin:6px 0 0}";
  document.head.appendChild(st);
})();
