
/* ---------- CAD-86：本番に「案内」は存在しない（止める・隠す・戻す仕組みごと撤去。チュートリアルは対象外） ---------- */
(function(){
  var st = document.createElement("style"); st.id = "noHelpSty";
  st.textContent = "body:not(.nbtutRun) #guideLine,body:not(.nbtutRun) #selHelp,body:not(.nbtutRun) #padStdHint,body:not(.nbtutRun) #drawHint,body:not(.nbtutRun) .mcRing{display:none!important}body:not(.nbtutRun) main .hint{display:none!important}";
  document.head.appendChild(st);
  /* 旧来の参照先の置き場：本番では常に「案内なし」（キーもボタンも、もう読まない・効かない）。チュートリアル中だけ従来の値 */
  HB.__guideOff = function(){ return !HB.__nbtut; };
  HB.__setGuideOff = function(){};
})();
