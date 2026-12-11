
/* CAD-477：平面図に、もう一方の階の外形を点線で重ねる（現場の図面の「上階外形線」と同じ）。外形が同じなら描かない */
(function(){
  if (typeof drawPlan !== "function") return;
  var od = drawPlan;
  drawPlan = function(){
    var r = od.apply(this, arguments);
    try {
      var sv = document.getElementById("plan"), T = HB.__planT; if (!sv || !T || !Array.isArray(S.fl) || S.fl.length < 2) return r;
      var old = document.getElementById("oh477ov"); if (old) old.remove();
      var k = S.fi === 0 ? 1 : 0, O = HB.__polySnap477 && HB.__polySnap477(S.fl[k] && S.fl[k].snap), P = pts(); if (!O) return r;
      if (JSON.stringify(O) === JSON.stringify(P)) return r;
      var f = function(q){ return (q[0] * T.s + T.ox).toFixed(1) + "," + (q[1] * T.s + T.oy).toFixed(1); };
      var g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.id = "oh477ov"; g.setAttribute("pointer-events", "none");
      g.innerHTML = '<polygon points="' + O.map(f).join(" ") + '" fill="none" stroke="#334155" stroke-width="1.2" stroke-dasharray="7 4"/>';
      sv.appendChild(g);
    } catch(e){}
    return r;
  };
})();
