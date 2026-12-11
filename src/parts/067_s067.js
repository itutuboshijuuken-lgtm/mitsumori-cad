
/* ===== CAD-27追加1：チュートリアルの説明が、下の操作バーに被らないようにする ===== */
(function(){
  setInterval(function(){
    var b = document.getElementById("nbBub"); if (!b) return;
    ["selBar", "enclBar"].forEach(function(id){
      var bar = document.getElementById(id); if (!bar || bar.hidden) return;
      var br = bar.getBoundingClientRect(), bb = b.getBoundingClientRect();
      if (br.height > 0 && bb.height > 0 && bb.bottom > br.top - 6 && bb.top < br.bottom){
        b.style.top = Math.max(8, br.top - bb.height - 10) + "px"; b.style.bottom = "auto";
      }
    });
  }, 300);
})();
/* ===== CAD-27追加2：図面が二重に残る対策（部屋の決定の直後に、描き直す） ===== */
document.addEventListener("click", function(e){
  var t = e.target; if (!t || !t.id) return;
  if (t.id === "ecOk" || t.id === "ecOkN"){
    setTimeout(function(){
      var svg = document.getElementById("plan"); if (!svg) return;
      try { drawPlan(); } catch(err){}
      svg.style.visibility = "hidden";
      requestAnimationFrame(function(){ requestAnimationFrame(function(){ svg.style.visibility = ""; }); });
    }, 400);
  }
}, true);
