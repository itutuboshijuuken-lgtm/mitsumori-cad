
/* CAD-491（決定3）：上の style のための文脈付け。③室内図から入ったか
   ⑤完成図から入ったかを #st6 のクラスで示すだけ（描画・計算・保存には
   触らない）。文脈の決め方は CAD-188 と同じ（S.roomView と elevOn()）。
   新築・増築（zo）だけに効かせる：リフォームは入口が1つで二重が無い。 */
(function(){
  "use strict";
  function upd491(){
    var st = document.getElementById("st6"); if (!st) return;
    var room = false, zo = false;
    try {
      if (typeof S !== "undefined" && S){
        zo = (S.mode === "zo");
        if (zo && (S.roomView === "elev" || (typeof elevOn === "function" && elevOn()))) room = true;
      }
    } catch(e){}
    st.classList.toggle("ctx491room", zo && room);
    st.classList.toggle("ctx491iso", zo && !room);
  }
  setInterval(upd491, 400);
  document.addEventListener("click", function(){ setTimeout(upd491, 30); }, true);
  upd491();
})();
