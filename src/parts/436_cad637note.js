
(function(){
  function tick(){
    try {
      var tc = document.getElementById("toolCh");
      if (!tc || tc.getBoundingClientRect().width <= 0 || tc.querySelector(".note637")) return;
      var txt = null;
      if (tc.querySelector('[data-tool="tsuri"]')) txt = "上吊り＝下にレールがなく、上から吊るす引き戸です";
      else if (tc.querySelector('[data-tool="winF"]')) txt = "FIX＝開かない窓（はめ殺し）です";
      if (!txt) return;
      var d = document.createElement("div"); d.className = "note637"; d.textContent = txt; tc.appendChild(d);
    } catch(e){}
  }
  setInterval(tick, 600); tick();
})();
