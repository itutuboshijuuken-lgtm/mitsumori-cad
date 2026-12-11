
/* ===== CAD-534：完成図（きれい）の室内の3Dを、下の「回す」の手前まで大きくする（🕹️の段はその下に入れる） ===== */
(function(){
  "use strict";
  var cnv = document.getElementById("h3d"); if (!cnv) return;
  var on = false;
  function tick(){
    try {
      var row = document.getElementById("ctl530"), inV = !!(row && row.classList.contains("on530") && cnv.style.display !== "none");
      document.body.classList.toggle("in534", inV);
      if (inV){ var rr = document.getElementById("h3dRooms255"), sb = rr && rr.querySelector('[aria-pressed="true"]'); if (sb && sb !== window.__selChip534){ window.__selChip534 = sb; rr.scrollLeft = Math.max(0, sb.offsetLeft - rr.offsetLeft - 12); } }
      if (!inV){ if (on){ on = false; cnv.style.height = ""; cnv.style.aspectRatio = ""; } return; }
      var rl = document.getElementById("rotL"), bottom = innerHeight - 8;
      if (rl){ var r = rl.getBoundingClientRect(); if (r.height && r.top > 200 && r.top < innerHeight + 1) bottom = Math.min(bottom, r.top - 10); }
      var top = cnv.getBoundingClientRect().top, rowH = row.offsetHeight || 140;
      var want = Math.max(260, Math.round(bottom - top - rowH - 14)), cur = cnv.clientHeight;
      if (!on || Math.abs(cur - want) > 12){ on = true; cnv.style.aspectRatio = "auto"; cnv.style.height = want + "px"; }
    } catch(e){}
  }
  setInterval(tick, 400);
})();
