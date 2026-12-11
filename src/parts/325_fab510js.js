
(function(){
  "use strict";
  var ITEMS = [["part", "間仕<br>切り", "#0F6E56"], ["floor", "床", "#B7791F"], ["ds", "ドア<br>窓", "#185FA5"], ["put", "置く", "#534AB7"], ["all", "全部", "#5F5E5A"]];
  var POS = [0, 22.5, 45, 67.5, 90].map(function(d){ var t = d * Math.PI / 180, R = 135; return [-Math.round(R * Math.sin(t)), -Math.round(R * Math.cos(t))]; });   /* 丸ボタンの中心からの位置（真上から真左へ、四分の一の扇） */
  var root = document.createElement("div"); root.id = "fab510";
  var h = '<div class="fbBg"></div>';
  ITEMS.forEach(function(it, i){ h += '<button type="button" class="fbI" data-fb510="' + it[0] + '" style="background:' + it[2] + ';right:' + (3 - POS[i][0] - 30) + 'px;bottom:' + (3 - POS[i][1] - 30) + 'px">' + it[1] + '</button>'; });
  h += '<button type="button" class="fbM" id="fbMain510"></button>';
  root.innerHTML = h; document.body.appendChild(root);
  /* CAD-515：扇は画面の内側へ開く（丸が右にあれば左へ、上にあれば下へ） */
  function layFan(){
    var x = parseFloat(root.style.left) || 0, y = parseFloat(root.style.top) || 0, sx = x > innerWidth / 2 ? -1 : 1, sy = y > innerHeight / 2 ? -1 : 1;
    [0, 22.5, 45, 67.5, 90].forEach(function(d, i){ var t = d * Math.PI / 180, R = 135, dx = sx * Math.round(R * Math.sin(t)), dy = sy * Math.round(R * Math.cos(t));
      var b = root.querySelectorAll(".fbI")[i]; b.style.right = (3 - dx) + "px"; b.style.bottom = (3 - dy) + "px"; });
  }
  var main = root.querySelector("#fbMain510");
  function cur(){ try { return HB.__step399 ? HB.__step399() : "part"; } catch(e){ return "part"; } }
  function item(k){ for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i][0] === k) return ITEMS[i]; return ITEMS[0]; }
  function close(){ root.classList.remove("open"); }
  /* CAD-515：丸は指で引っぱって好きな所へ動かせる（押すだけなら扇が開く）。置いた所は覚えておく。パネルが開いても動かない */
  var KEY = "fab515pos", pos = null, drag = null;
  try { pos = JSON.parse(localStorage.getItem(KEY) || "null"); } catch(e){ pos = null; }
  function clampPos(p){ return {x: Math.max(40, Math.min(innerWidth - 10, p.x)), y: Math.max(130, Math.min(innerHeight - 10, p.y))}; }
  main.addEventListener("pointerdown", function(e){ e.preventDefault(); e.stopPropagation(); drag = {id: e.pointerId, x0: e.clientX, y0: e.clientY, px: parseFloat(root.style.left) || 0, py: parseFloat(root.style.top) || 0, moved: false}; try { main.setPointerCapture(e.pointerId); } catch(er){} });
  main.addEventListener("pointermove", function(e){ if (!drag || e.pointerId !== drag.id) return; e.preventDefault(); var dx = e.clientX - drag.x0, dy = e.clientY - drag.y0; if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 10) return; drag.moved = true; close(); var p = clampPos({x: drag.px + dx, y: drag.py + dy}); root.style.left = p.x + "px"; root.style.top = p.y + "px"; });
  function up(e){ if (!drag || e.pointerId !== drag.id) return; var mv = drag.moved; drag = null;
    if (mv){ pos = {x: parseFloat(root.style.left), y: parseFloat(root.style.top)}; try { localStorage.setItem(KEY, JSON.stringify(pos)); } catch(er){} layFan(); return; }
    layFan(); root.classList.toggle("open"); paint(); }
  main.addEventListener("pointerup", up); main.addEventListener("pointercancel", function(){ drag = null; });
  main.addEventListener("click", function(e){ e.stopPropagation(); e.preventDefault(); });
  root.querySelector(".fbBg").onclick = close;
  root.querySelectorAll(".fbI").forEach(function(b){ b.onclick = function(e){ e.stopPropagation(); try { HB.__setStep399 && HB.__setStep399(b.dataset.fb510); } catch(er){} close(); paint(); }; });
  function paint(){
    var it = item(cur());
    if (main.getAttribute("data-k") !== it[0] || !main.innerHTML){ main.innerHTML = it[1]; main.style.background = it[2]; main.setAttribute("data-k", it[0]); }
    root.querySelectorAll(".fbI").forEach(function(b){ b.setAttribute("aria-pressed", b.dataset.fb510 === it[0] ? "true" : "false"); });
  }
  function show(){
    try {
      var stM = document.getElementById("stM"), sl = document.getElementById("slotM");
      var on = !!(stM && !stM.hidden && sl && typeof HB !== "undefined" && HB.__pageM && HB.__step399);
      if (on && (document.body.classList.contains("nbtutRun") || HB.__nbtut)) on = false;   /* チュートリアル中は出さない */
      if (on && typeof sel !== "undefined" && sel) on = false;   /* 物を選んでいる時（コントローラーが出ている時）は出さない */
      if (on){ var rb = document.getElementById("roomBar176"); if (rb && !rb.hidden) on = false; }
      if (on && typeof enclMode !== "undefined" && enclMode) on = false;
      if (!on){ root.style.display = "none"; close(); return; }
      root.style.display = "";
      if (!drag){   /* CAD-515：画面の決まった場所（覚えた場所、無ければ右下）。図面の大きさが変わっても動かない */
        var p = clampPos(pos || {x: innerWidth - 14, y: innerHeight - 150});
        root.style.left = p.x + "px"; root.style.top = p.y + "px";
        if (!root.classList.contains("open")) layFan();
      }
      paint();
    } catch(e){}
  }
  setInterval(show, 250); show();
})();
