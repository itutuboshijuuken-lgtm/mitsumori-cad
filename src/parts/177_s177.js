
(function(){ "use strict";
  function mark(){
    try {
      var st = document.getElementById("st4"); if (!st) return;
      var b = st.querySelector('[data-go="5"]');
      var row = b ? b.closest(".row") : null;
      if (row) row.classList.add("keepVis257");
    } catch(e){}
  }
  setInterval(mark, 400); mark();
})();
