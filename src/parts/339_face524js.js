
(function(){
  "use strict";
  function stuff(F){
    try {
      var g = fxProj(), pr = function(q){ return q[0] * F.r[0] + q[1] * F.r[1]; }, po = pr(F.o);
      for (var i = 0; i < F.pieces.length; i++){
        var pc = F.pieces[i];
        if (accOf189(pc.k, pc.side)) return true;
        if ((S.sashes || []).some(function(sa){ return sa.host ? ((pc.k < 100 && sa.host.t === "e" && sa.host.i === pc.k) || (pc.k >= 100 && sa.host.t === "p" && sa.host.i === pc.k - 100)) : (pc.k < 100 && sa.wall === pc.k); })) return true;
      }
      return (S.fx || []).some(function(f){
        if (f.k === "accent") return false;
        var pcs = F.pieces.filter(function(pc){ return pc.k === f.w; }); if (!pcs.length) return false;
        var w = fxWall(g, f.w), X = function(u){ return pr([w.a[0] + w.ux * u, w.a[1] + w.uy * u]) - po; };
        var a = X(f.u), b = X(f.u + (f.len || 0)), lo = Math.min(a, b), hi = Math.max(a, b);
        return pcs.some(function(pc){ return hi >= pc.x0 - 60 && lo <= pc.x1 + 60; });
      });
    } catch(e){ return true; }
  }
  function apply(){
    try {
      var box = document.getElementById("elevBox"); if (!box || typeof elevFaces === "undefined") return;
      var cards = box.children;
      for (var i = 0; i < cards.length; i++){
        var hide = i >= 4 && elevFaces[i] && !stuff(elevFaces[i]);
        if (cards[i].classList.contains("fHide524") !== hide) cards[i].classList.toggle("fHide524", hide);
      }
    } catch(e){}
  }
  var box = document.getElementById("elevBox");
  if (box) new MutationObserver(apply).observe(box, {childList: true});
  setInterval(apply, 500);
})();
