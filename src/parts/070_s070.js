
/* ---------- CAD-89：本番では下の「次へ」を消して、図面を広くする ----------
   上の手順タブで移動できるので、本番では .flowNext（間取り・完成図の動的ボタンと、
   寸法・屋根の静的ボタン）を出さない。チュートリアル中（body.nbtutRun）だけ今まで通り出す。
   #stM は固定フレックス列で #slotM が flex:1 なので、消えた分はそのまま図面の高さになる。 */
(function(){
  var st = document.createElement("style"); st.id = "cad89Sty";
  st.textContent = "body:not(.nbtutRun) .flowNext{display:none!important}";
  document.head.appendChild(st);
})();
