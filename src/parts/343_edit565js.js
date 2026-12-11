
(function(){
  "use strict";
  var ORDER = ["outlet", "switch", "sconce", "indirect", "alarm", "hanger", "rail", "rod", "counter", "cshelf", "niche", "tile", "board", "waist", "curtbox", "under", "shikkui"];
  var sh = document.createElement("div"); sh.id = "sheet565"; document.body.appendChild(sh);
  function close(){ sh.style.display = "none"; }
  window.__edit565 = function(o){
    try {
      if (o.other){ toast("ほかの階の物は、その階を開いてから直してください"); return; }
      if (o.t === "sa"){ if (S.sashes && S.sashes[o.i] && typeof changeSheet === "function") changeSheet(o.i); return; }
      var f = (S.fx || [])[o.i]; if (!f || !FK[f.k]) return;
      var kind = FK[f.k][1], ks = ORDER.filter(function(k){ return FK[k] && FK[k][1] === kind; });
      var hd = '<div class="hd"><b>' + FK[f.k][0] + '</b><span><button type="button" class="del" data-d565>消す</button> <button type="button" class="btn" data-x565>閉じる</button></span></div>';
      if (ks.length > 1) hd += '<div class="hint" style="margin:0 0 6px">種類を変える</div><div class="gr">' + ks.map(function(k){ return '<button type="button" data-k565="' + k + '" aria-pressed="' + (k === f.k) + '">' + FK[k][0] + '</button>'; }).join("") + '</div>';
      sh.innerHTML = hd; sh.style.display = "block"; sh.__i = o.i;
    } catch(e){}
  };
  sh.addEventListener("click", function(e){
    var t = e.target; if (!t || !t.closest) return; var i = sh.__i, f = (S.fx || [])[i];
    if (t.closest("[data-x565]") || !f){ close(); return; }
    if (t.closest("[data-d565]")){ pushUndo(); S.fx.splice(i, 1); save(); close(); toast("消しました"); return; }
    var b = t.closest("[data-k565]"); if (b){ var k = b.getAttribute("data-k565"); if (k !== f.k){ pushUndo(); f.k = k; save(); toast(FK[k][0] + "にしました"); } close(); }
  });
  setInterval(function(){ if (sh.style.display === "block"){ var c = document.getElementById("h3d"); if (!c || c.style.display === "none" || !c.offsetWidth) close(); } }, 500);
})();
