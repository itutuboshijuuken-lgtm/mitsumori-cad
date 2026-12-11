
/* CAD-898（Claude・翔伍 12/04「図面集拡大ができなくなった。タップしたらその図面だけのページで大きく表示するようにして」）
   原因：CAD-859 で画面全体の拡大（viewport）を止めたので、図面集もピンチで拡大できなくなっていた。
   直し：図面集の図面をタップすると、その図面だけの全画面ページを開く。写真アプリと同じ操作：2本指で拡大・縮小、1本指で動かす、2回タップで拡大／元に戻す。
   拡大は SVG の大きさそのものを変える（ぼやけない）。◀ ▶ で前後の図面へ。見積・保存データには触らない */
(function(){
  if (window.DZ898) return;
  var st = document.createElement("style");
  st.textContent = "#dz898{position:fixed;inset:0;z-index:2147483647;background:#fff;display:none;flex-direction:column;touch-action:none;-webkit-user-select:none;user-select:none}" +
    "#dz898 .b898{flex:0 0 auto;display:flex;gap:6px;align-items:center;padding:8px 8px calc(8px + env(safe-area-inset-top,0px)) 8px;padding-top:calc(8px + env(safe-area-inset-top,0px));background:#1f2a37;color:#fff}" +
    "#dz898 .b898 b{flex:1;min-width:0;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    "#dz898 .b898 button{min-height:44px;min-width:44px;font-size:15px;font-weight:800;padding:0 12px;border-radius:10px;border:0;background:#fff;color:#111}" +
    "#dz898 .v898{position:relative;flex:1 1 auto;overflow:hidden;background:#fff}" +
    "#dz898 .v898 svg{position:absolute;left:0;top:0;display:block;max-width:none}" +
    "#dz898 .h898{position:absolute;left:50%;bottom:calc(14px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:rgba(31,42,55,.82);color:#fff;font-size:13px;padding:6px 12px;border-radius:999px;pointer-events:none;transition:opacity .6s}" +
    "#dz411 .dzSheet{cursor:zoom-in}";
  document.head.appendChild(st);
  var box = null, view = null, sv = null, cur = -1, Z = { s: 1, x: 0, y: 0, bw: 0, bh: 0 };
  function sheets(){ var b = document.getElementById("dz411"); return b ? Array.prototype.slice.call(b.querySelectorAll(".dzSheet")) : []; }
  function nameOf(i){ var sh = sheets()[i]; if (!sh) return ""; var a = sh.nextElementSibling, n = a && a.querySelector(".dzActName"); return n ? n.textContent : ""; }
  function build(){
    if (box) return;
    box = document.createElement("div"); box.id = "dz898";
    box.innerHTML = "<div class='b898'><button type='button' data-k='prev' aria-label='前の図面'>◀</button><b></b><button type='button' data-k='next' aria-label='次の図面'>▶</button><button type='button' data-k='x'>閉じる</button></div><div class='v898'></div>";
    document.body.appendChild(box); view = box.querySelector(".v898");
    box.querySelector("[data-k=x]").onclick = close;
    box.querySelector("[data-k=prev]").onclick = function(){ show(cur - 1); };
    box.querySelector("[data-k=next]").onclick = function(){ show(cur + 1); };
    gestures();
  }
  function apply(){
    if (!sv) return;
    var W = view.clientWidth, H = view.clientHeight, w = Z.bw * Z.s, h = Z.bh * Z.s;
    /* はみ出さない：図面が画面より小さい向きは真ん中、大きい向きは端が画面の内側に入らないように */
    Z.x = w <= W ? (W - w) / 2 : Math.min(0, Math.max(W - w, Z.x));
    Z.y = h <= H ? (H - h) / 2 : Math.min(0, Math.max(H - h, Z.y));
    sv.style.width = w + "px"; sv.style.height = h + "px"; sv.style.left = Z.x + "px"; sv.style.top = Z.y + "px";
  }
  function fit(){
    var vb = (sv.getAttribute("viewBox") || "0 0 420 297").split(/[\s,]+/).map(Number), ar = (vb[3] > 0 && vb[2] > 0) ? vb[2] / vb[3] : 420 / 297;
    var W = view.clientWidth, H = view.clientHeight;
    if (W / H > ar){ Z.bh = H; Z.bw = H * ar; } else { Z.bw = W; Z.bh = W / ar; }
    Z.s = 1; Z.x = (W - Z.bw) / 2; Z.y = (H - Z.bh) / 2; apply();
  }
  function zoomAt(ns, cx, cy){
    ns = Math.max(1, Math.min(10, ns));
    var px = (cx - Z.x) / Z.s, py = (cy - Z.y) / Z.s;   /* 指の下の点を動かさずに拡大 */
    Z.s = ns; Z.x = cx - px * ns; Z.y = cy - py * ns; apply();
  }
  function hint(t){ var h = view.querySelector(".h898"); if (!h){ h = document.createElement("div"); h.className = "h898"; view.appendChild(h); } h.textContent = t; h.style.opacity = "1"; clearTimeout(hint.t); hint.t = setTimeout(function(){ h.style.opacity = "0"; }, 2600); }
  function show(i){
    var L = sheets(); if (!L.length) return;
    i = (i + L.length) % L.length; cur = i;
    var src = L[i].querySelector("svg.dzSvg"); if (!src) return;
    build();
    view.querySelectorAll("svg").forEach(function(x){ x.remove(); });
    sv = src.cloneNode(true); sv.removeAttribute("width"); sv.removeAttribute("height"); sv.setAttribute("preserveAspectRatio", "xMidYMid meet");
    view.insertBefore(sv, view.firstChild);
    box.querySelector(".b898 b").textContent = nameOf(i) || ("図面 " + (i + 1));
    box.style.display = "flex";
    requestAnimationFrame(function(){ fit(); hint("2本指で拡大・2回タップで拡大／元に戻す"); });
  }
  function close(){ if (box) box.style.display = "none"; sv = null; }
  function gestures(){
    var P = {}, g = null, lastTap = 0, lastXY = null;
    function pts(){ return Object.keys(P).map(function(k){ return P[k]; }); }
    function rel(e){ var r = view.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    view.addEventListener("pointerdown", function(e){
      try { view.setPointerCapture(e.pointerId); } catch(x){}
      P[e.pointerId] = rel(e); var p = pts();
      if (p.length === 1){ g = { k: "pan", x0: p[0].x, y0: p[0].y, zx: Z.x, zy: Z.y, mv: false };
      } else if (p.length === 2){ var d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1; g = { k: "pinch", d0: d, s0: Z.s, mx: (p[0].x + p[1].x) / 2, my: (p[0].y + p[1].y) / 2, zx: Z.x, zy: Z.y }; }
      e.preventDefault();
    });
    view.addEventListener("pointermove", function(e){
      if (!P[e.pointerId] || !g) return; P[e.pointerId] = rel(e); var p = pts();
      if (g.k === "pan" && p.length === 1){ var dx = p[0].x - g.x0, dy = p[0].y - g.y0; if (Math.hypot(dx, dy) > 6) g.mv = true; Z.x = g.zx + dx; Z.y = g.zy + dy; apply(); }
      else if (g.k === "pinch" && p.length >= 2){
        var d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1, mx = (p[0].x + p[1].x) / 2, my = (p[0].y + p[1].y) / 2;
        var ns = Math.max(1, Math.min(10, g.s0 * d / g.d0)), px = (g.mx - g.zx) / g.s0, py = (g.my - g.zy) / g.s0;
        Z.s = ns; Z.x = mx - px * ns; Z.y = my - py * ns; apply();
      }
      e.preventDefault();
    });
    function up(e){
      if (!P[e.pointerId]) return; var was = g, p0 = P[e.pointerId]; delete P[e.pointerId]; var p = pts();
      if (p.length === 1){ g = { k: "pan", x0: p[0].x, y0: p[0].y, zx: Z.x, zy: Z.y, mv: true }; return; }   /* 2本→1本：そのまま動かせる */
      if (p.length === 0){
        if (was && was.k === "pan" && !was.mv){   /* 2回タップ：拡大／元に戻す */
          var t = Date.now();
          if (t - lastTap < 320 && lastXY && Math.hypot(lastXY.x - p0.x, lastXY.y - p0.y) < 30){ if (Z.s > 1.05) fit(); else zoomAt(2.5, p0.x, p0.y); lastTap = 0; }
          else { lastTap = t; lastXY = p0; }
        }
        g = null;
      }
    }
    view.addEventListener("pointerup", up); view.addEventListener("pointercancel", up);
    view.addEventListener("wheel", function(e){ e.preventDefault(); var r = rel(e); zoomAt(Z.s * (e.deltaY < 0 ? 1.15 : 1 / 1.15), r.x, r.y); }, { passive: false });
    window.addEventListener("resize", function(){ if (box && box.style.display === "flex" && sv){ var s = Z.s; fit(); if (s > 1) zoomAt(s, view.clientWidth / 2, view.clientHeight / 2); } });
  }
  /* 図面集の図面をタップ → その図面だけのページ */
  document.addEventListener("click", function(e){
    var sh = e.target && e.target.closest && e.target.closest("#dz411 .dzSheet"); if (!sh) return;
    var i = sheets().indexOf(sh); if (i < 0) return;
    e.preventDefault(); e.stopPropagation(); show(i);
  }, true);
  window.DZ898 = { show: show, close: close, state: function(){ return { cur: cur, s: Z.s, x: Z.x, y: Z.y, open: !!(box && box.style.display === "flex") }; } };
})();
