
(function(){
  try { var v = localStorage.getItem("gosei-ceilorder-v1"); if (typeof S !== "undefined"){ if (v) S.ceilOrder = v; else if (S.ceilFirst === "wall") S.ceilOrder = "wall"; } } catch(e){} /* CAD-245互換: CAD-244で壁先行(ceilFirst)を選んだ保存データを ceilOrder に読み替え */
  function ready(){ return typeof S !== "undefined" && document.getElementById("ceilKata"); }
  function build(){
    if (!ready()) return;
    var k = document.getElementById("ceilKata");
    if (!document.getElementById("ceilOrder")){
      var t = document.createElement("div"); t.className = "sub2"; t.id = "ceilOrderT"; t.textContent = "天井の施工順（野縁の長さが変わります）";
      var c = document.createElement("div"); c.className = "chips"; c.id = "ceilOrder";
      var after = k.nextElementSibling && k.nextElementSibling.classList.contains("sub2") ? k.nextElementSibling : null;
      // 「天井下地の型」のチップの直後に並べる（種類の前）
      k.parentNode.insertBefore(t, after); k.parentNode.insertBefore(c, after);
    }
    var el = document.getElementById("ceilOrder"), cur = S.ceilOrder === "wall" ? "wall" : "ceil";
    var want = [["ceil", "天井先行"], ["wall", "壁先行"]].map(function(p){ return '<button data-v="' + p[0] + '" aria-pressed="' + (cur === p[0]) + '" type="button">' + p[1] + '</button>'; }).join("");
    if (el.getAttribute("data-s") !== cur){
      el.innerHTML = want; el.setAttribute("data-s", cur);
      el.querySelectorAll("button").forEach(function(b){
        b.onclick = function(){ S.ceilOrder = b.dataset.v; try { localStorage.setItem("gosei-ceilorder-v1", b.dataset.v); } catch(e){} save(); drawSpec(); build(); };
      });
    }
  }
  setInterval(build, 600); build();
})();
