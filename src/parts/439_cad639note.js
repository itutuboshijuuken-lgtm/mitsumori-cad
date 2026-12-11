
(function(){
  function add(){
    try {
      document.querySelectorAll(".modeSeg").forEach(function(seg){
        if (seg.dataset.note639) return; seg.dataset.note639 = "1";
        var d = document.createElement("div"); d.className = "note639";
        d.textContent = "切り替えても、間取りや置いた物は消えません。見積の拾い方が変わります";
        seg.insertAdjacentElement("afterend", d);
      });
    } catch(e){}
  }
  add(); setTimeout(add, 1500); setTimeout(add, 4000);
})();
