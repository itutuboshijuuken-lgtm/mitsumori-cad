
/* CAD-473（Opus）：下絵（写真）を入れても見えない件。下絵は図面の一番下に入れていたので、床の柄を決めた部屋では床の下に隠れていた。
   床の層（柄の四角・床のグループ）より上、壁や文字より下へ、毎回動かす */
(function(){
  "use strict";
  function isFloor(n){
    if (!n || n.nodeType !== 1) return false;
    if (/^(flAll282|dir281|flOver|tat286plan|g277Ft|g278Cf|g279Muku|g282Fl)$/.test(n.id || "")) return true;
    if (n.getAttribute("data-w463")) return true;
    var f = n.getAttribute("fill") || ""; if (/^url\(#p/.test(f) || f.toUpperCase() === "#F2B84B") return true;
    if (n.tagName === "g" && n.getAttribute("clip-path") && n.querySelector('[fill^="url(#p"]')) return true;
    return false;
  }
  function fix(){
    try {
      var sv = document.getElementById("plan"); if (!sv) return; var im = sv.querySelector(":scope > #t437"); if (!im) return;
      var last = null; [].forEach.call(sv.children, function(c){ if (isFloor(c)) last = c; });
      if (!last) return;
      if (im.previousElementSibling === last) return;
      var after = false; for (var n = im.nextElementSibling; n; n = n.nextElementSibling){ if (n === last){ after = true; break; } }
      if (after) sv.insertBefore(im, last.nextSibling);
    } catch(e){}
  }
  var q = false;
  try { var mo = new MutationObserver(function(){ if (q) return; q = true; requestAnimationFrame(function(){ q = false; fix(); }); }); var hk = function(){ var pl = document.getElementById("plan"); if (pl) mo.observe(pl, {childList: true}); else setTimeout(hk, 500); }; hk(); } catch(e){}
  setInterval(fix, 800);
})();
