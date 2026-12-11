
(function(){
  "use strict";
  var cnv = document.getElementById("h3d"); if (!cnv) return;
  var card = cnv.parentNode;
  var btn = document.createElement("button"); btn.type = "button"; btn.id = "put529"; btn.textContent = "器具を置く"; card.appendChild(btn);
  var sh = document.createElement("div"); sh.id = "sheet529"; document.body.appendChild(sh);
  var ORDER = ["outlet", "switch", "sconce", "indirect", "alarm", "hanger", "rail", "rod", "counter", "cshelf", "niche", "tile", "board", "waist", "curtbox", "under", "shikkui"];
  function h(){ var x = window.__h3d254; return (x && typeof x.hit === "function" && x.fp) ? x : null; }
  function pend(){ try { return fxPending; } catch(e){ return null; } }
  function setPend(k){ try { fxPending = k; } catch(e){} try { fxUI(); } catch(e){} }
  function openSheet(){
    var hd = '<div class="hd"><b>置く物・器具</b><button type="button" class="btn" data-x529>× 閉じる</button></div><p class="hint">器具を選んで、置く壁をタップ。</p><div class="gr">';
    ORDER.forEach(function(k){ if (FK[k]) hd += '<button type="button" data-k529="' + k + '">' + FK[k][0] + '</button>'; });
    sh.innerHTML = hd + "</div>"; sh.style.display = "block";
  }
  function closeSheet(){ sh.style.display = "none"; }
  sh.addEventListener("click", function(e){
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest("[data-x529]")){ closeSheet(); return; }
    var b = t.closest("[data-k529]"); if (b){ setPend(b.getAttribute("data-k529")); closeSheet(); }
  });
  btn.addEventListener("click", function(e){ e.stopPropagation(); if (pend()){ setPend(null); return; } openSheet(); });
  function tick(){
    var hh = h(), vis = !!(hh && cnv.style.display !== "none" && cnv.offsetWidth);
    btn.style.display = vis ? "flex" : "none";
    if (!vis){ if (sh.style.display === "block") closeSheet(); return; }
    btn.style.left = (cnv.offsetLeft + cnv.offsetWidth - 72) + "px"; btn.style.top = (cnv.offsetTop + cnv.offsetHeight - 72) + "px";
    var p = pend(); btn.classList.toggle("on529", !!p); btn.innerHTML = p ? (FK[p] ? FK[p][0] : "") + "<br>やめる" : "器具を置く";
    var hn = window.__hint529; if (hn){ var tx = p ? "「" + FK[p][0] + "」を置く壁をタップ" : "なぞって見回す・物やドアをタップで直す"; if (hn.textContent !== tx) hn.textContent = tx; }
  }
  setInterval(tick, 300);
  /* 壁をタップ → 図面の壁と、その壁の上の位置（mm）・高さに直して、③室内図と同じ fxPlace で置く */
  window.__place529 = function(hh, nx, ny){
    try {
      var r = hh.hit(nx, ny); if (!r){ toast("壁の上をタップしてください"); return; }
      var B = bbox(), X = r.p[0] * 1000 + B.x0, Y = r.p[2] * 1000 + B.y0, z = (r.p[1] - r.fy) * 1000;
      var g = fxProj(), ks = [], best = null, i;
      for (i = 0; i < pts().length; i++) ks.push(i);
      (S.parts2D || []).forEach(function(q, j){ if (pState(q) !== "remove") ks.push(100 + j); });
      ks.forEach(function(k){
        var w; try { w = fxWall(g, k); } catch(e){ return; } if (!w || !w.a) return;
        var u = (X - w.a[0]) * w.ux + (Y - w.a[1]) * w.uy, d = Math.abs((X - w.a[0]) * -w.uy + (Y - w.a[1]) * w.ux);
        if (u < -60 || u > w.L + 60 || d > 260) return;
        if (!best || d < best.d) best = {k: k, w: w, u: u, d: d};
      });
      if (!best || z < -50 || z > (chEff() + 50)){ toast("壁の上をタップしてください"); return; }
      var f = hh.fp, cx = f.x * 1000 + B.x0, cy = f.z * 1000 + B.y0, w = best.w;
      var sd = ((cx - X) * -w.uy + (cy - Y) * w.ux) >= 0 ? 1 : -1;
      var hit = {w: best.k, u: Math.max(0, Math.min(w.L, best.u)), z: Math.max(0, Math.min(w.H || chEff(), z)), sd: best.k >= 100 ? sd : 0};
      var k0 = pend();
      fxPlace(hit);
      try { sel = null; } catch(e){}
      setPend(null);
    } catch(e){ try { toast("ここには置けませんでした"); } catch(er){} }
  };
})();
