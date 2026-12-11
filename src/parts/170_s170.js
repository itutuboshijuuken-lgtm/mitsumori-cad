
(function(){ "use strict";
  var ORD = {"上側": 0, "右側": 1, "下側": 2, "左側": 3};
  function thumb(name){
    var W = S.edges[0].v, D = S.edges[1].v, w = 128, h = Math.max(48, Math.round(128 * D / W)), k = w / W, O = "#F26B00";
    var sr = selRoom(), R = roomsCalc();
    var xs = sr.cells.map(function(c){ return c % R.NX; }), ys = sr.cells.map(function(c){ return (c - c % R.NX) / R.NX; });
    var X0 = R.b.x0 + Math.min.apply(null, xs) * R.st, X1 = R.b.x0 + (Math.max.apply(null, xs) + 1) * R.st, Y0 = R.b.y0 + Math.min.apply(null, ys) * R.st, Y1 = R.b.y0 + (Math.max.apply(null, ys) + 1) * R.st;
    var s = '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '"><rect x="1" y="1" width="' + (w - 2) + '" height="' + (h - 2) + '" fill="#fff" stroke="#6b7a8c" stroke-width="2"/>';
    (S.parts2D || []).forEach(function(q){ s += '<line x1="' + q.x1 * k + '" y1="' + q.y1 * k + '" x2="' + q.x2 * k + '" y2="' + q.y2 * k + '" stroke="#b8c2cf" stroke-width="1.5"/>'; });
    s += '<rect x="' + X0 * k + '" y="' + Y0 * k + '" width="' + (X1 - X0) * k + '" height="' + (Y1 - Y0) * k + '" fill="#FFE2BF" fill-opacity=".9"/>';
    var e = {"上側": [X0, Y0, X1, Y0], "右側": [X1, Y0, X1, Y1], "下側": [X0, Y1, X1, Y1], "左側": [X0, Y0, X0, Y1]}[name];
    if (e) s += '<line x1="' + e[0] * k + '" y1="' + e[1] * k + '" x2="' + e[2] * k + '" y2="' + e[3] * k + '" stroke="' + O + '" stroke-opacity=".35" stroke-width="13" stroke-linecap="round"/><line x1="' + e[0] * k + '" y1="' + e[1] * k + '" x2="' + e[2] * k + '" y2="' + e[3] * k + '" stroke="' + O + '" stroke-width="7" stroke-linecap="round"/>';
    return s + '</svg>';
  }
  function decorate(){
    try {
      var box = document.getElementById("elevBox"); if (!box || box.style.display === "none" || typeof elevFaces === "undefined" || !elevFaces.length) return;
      box.querySelectorAll(":scope > .card").forEach(function(c, i){
        var F = elevFaces[i]; if (!F || c.querySelector(".th254")) return;
        var head = c.firstElementChild; if (!head) return;
        var t = document.createElement("span"); t.className = "th254"; t.innerHTML = thumb(F.name); head.appendChild(t);
      });
    } catch(e){}
  }
  setInterval(decorate, 400);
})();
