
/* ---------- CAD-33：練習が終わっていない時は、開いたら自動で練習を始める（保存された現場があっても） ---------- */
(function(){
  /* CAD-125：自動開始の切り替えは、この TUT_AUTO_START 1か所だけ。製品版で初回の自動開始を戻す時は true に変える。
     今は本人の決定で自動開始を止めている（製品版まで）。手動開始は従来通り（種別ダイアログの「新築」・「練習をもう一度」）。
     CAD-126：このフラグはモードのロック（CAD-7）にも連動する。false の間はロックを掛けず、3モードを自由に選べる。
     true（製品版）の時は従来通り、チュートリアルを終えるまで新築以外を選ばせない。 */
  const TUT_AUTO_START = false;
  window.TUT_AUTO_START = TUT_AUTO_START;
  function done(){ try { return !!localStorage.getItem("gosei-nbtut-done-v2"); } catch(e){ return false; } }
  function tryStart(){
    if (!TUT_AUTO_START) return;
    if (done() || HB.__nbtut === 1 || HB.__tutAutoDone) return;
    var kb = document.getElementById("kindBox"); if (kb) kb.remove();
    if (window.startNbTut) window.startNbTut();
    if (HB.__nbtut === 1) HB.__tutAutoDone = true;
  }
  [600, 1500, 3000, 5000].forEach(function(ms){ setTimeout(tryStart, ms); });
  document.addEventListener("click", function(){ setTimeout(tryStart, 600); }, true);
})();
