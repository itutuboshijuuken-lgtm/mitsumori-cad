// @block offline916
/* CAD-916（Opus 12/05）：sw.js を登録して、アプリを丸ごとスマホにしまっておく（電波の無い現場でも開ける）。
   元は src/offline916.js（tools/build.py でつなぐ） */
(function(){
  try {
    if (!("serviceWorker" in navigator) || location.protocol !== "https:") return;
    window.addEventListener("load", function(){ navigator.serviceWorker.register("sw.js").catch(function(){}); });
  } catch(e){}
})();
