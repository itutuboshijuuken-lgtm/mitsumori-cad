
(function(){ "use strict";
  function lab(id, arrow, text){
    var b = document.getElementById(id);
    if (!b || b.getAttribute("data-lab254") === "1") return;
    b.innerHTML = arrow + "<small>" + text + "</small>"; b.setAttribute("data-lab254", "1");
  }
  setInterval(function(){ try { lab("undoBtn", "↶", "戻す"); lab("redoBtn", "↷", "進める"); } catch(e){} }, 400);
})();
