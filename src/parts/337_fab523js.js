
(function(){
  "use strict";
  var b = document.createElement("button"); b.type = "button"; b.id = "fab523"; b.innerHTML = "置く物<br>器具";
  document.body.appendChild(b);
  var KEY = "fab515pos", drag = null;
  function getPos(){ var p = null; try { p = JSON.parse(localStorage.getItem(KEY) || "null"); } catch(e){} return clamp(p || {x: innerWidth - 14, y: innerHeight - 150}); }
  function clamp(p){ return {x: Math.max(70, Math.min(innerWidth - 10, p.x)), y: Math.max(130, Math.min(innerHeight - 10, p.y))}; }
  function place(p){ b.style.left = p.x + "px"; b.style.top = p.y + "px"; }
  function show(){
    try {
      var st6 = document.getElementById("st6");
      var on = !!(st6 && !st6.hidden && st6.classList.contains("fsRoom") && st6.classList.contains("fsRm") && st6.querySelector(".fs419drawer").hidden);
      b.style.display = on ? "flex" : "none";
      if (on && !drag) place(getPos());
    } catch(e){}
  }
  b.addEventListener("pointerdown", function(e){ e.preventDefault(); e.stopPropagation(); var p = getPos(); drag = {id: e.pointerId, x0: e.clientX, y0: e.clientY, px: p.x, py: p.y, moved: false}; try { b.setPointerCapture(e.pointerId); } catch(er){} });
  b.addEventListener("pointermove", function(e){ if (!drag || e.pointerId !== drag.id) return; e.preventDefault(); var dx = e.clientX - drag.x0, dy = e.clientY - drag.y0; if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 10) return; drag.moved = true; place(clamp({x: drag.px + dx, y: drag.py + dy})); });
  function up(e){
    if (!drag || e.pointerId !== drag.id) return; var mv = drag.moved; drag = null;
    if (mv){ try { localStorage.setItem(KEY, JSON.stringify({x: parseFloat(b.style.left), y: parseFloat(b.style.top)})); } catch(er){} return; }
    var t = document.querySelector("#st6 .fs419bar button"); if (t) t.click();
  }
  b.addEventListener("pointerup", up);
  b.addEventListener("pointercancel", function(){ drag = null; });
  b.addEventListener("click", function(e){ e.stopPropagation(); e.preventDefault(); });
  setInterval(show, 250); show();
})();
