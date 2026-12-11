
(function(){ "use strict";
  /* ===== CAD-259 ①：寸法画面の「戻す／進める」は、本体のボタン（間取り #undoBtn/#redoBtn）を click() するだけ。
     中の処理（undoRestore・保存）は本体のまま。押せる／押せないは本体のボタンに同期する。 ===== */
  function $(id){ return document.getElementById(id); }
  function syncZ(){
    var u = $("undoBtn"), r = $("redoBtn"), zu = $("zUndoBtn"), zr = $("zRedoBtn");
    if (zu && u) zu.disabled = !!u.disabled;
    if (zr && r) zr.disabled = !!r.disabled;
  }
  var zu = $("zUndoBtn"), zr = $("zRedoBtn");
  if (zu) zu.addEventListener("click", function(){ var u = $("undoBtn"); if (u && !u.disabled) u.click(); syncZ(); });
  if (zr) zr.addEventListener("click", function(){ var r = $("redoBtn"); if (r && !r.disabled) r.click(); syncZ(); });
  if (typeof undoUi === "function"){ var uu0 = undoUi; undoUi = function(){ var x = uu0.apply(this, arguments); try { syncZ(); } catch(e){} return x; }; }
  setInterval(function(){ try { syncZ(); } catch(e){} }, 500);
  syncZ();
})();
