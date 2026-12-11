
/* ================= CAD-227：色の切り替えを上のバーにも出す =================
   本人の実機指摘（2026-11-14）：色の切り替え（標準／黒×金）が「…」メニューの
   シートの中の下の方（現場一覧の下、「画面デザイン」の段）にしか無く、
   分かりにくい。
   → 見積帳と同じ作法で、上のバー（header.top）に「◐ 色」ボタンを常時出す。
   押すたびに 標準 ⇄ 黒×金 を切り替える（保存・適用は既存の setTheme194／
   themeNow194 の経路をそのまま使う。保存キーは gosei-theme-v1 のまま）。
   「…」メニュー側の従来の切り替え（themeSeg の [data-th]）も残し、こちらで
   変えた時はそちらの aria-pressed も今のテーマに合わせる。シートを開き直した
   時は themeNow194() で描き直されるので、両方は常に同じ状態を示す。 */
(function(){
  "use strict";
  var btn = document.getElementById("themeBtn227");
  if (!btn) return;
  btn.addEventListener("click", function(){
    try {
      setTheme194(themeNow194() === "simple" ? "std" : "simple");
      var now = themeNow194();
      document.querySelectorAll("[data-th]").forEach(function(x){
        x.setAttribute("aria-pressed", String(x.dataset.th === now));
      });
    } catch(e){}
  });
  HB.__cad227 = {themeBtn: true};
})();
