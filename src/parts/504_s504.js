
/* ---------- CAD-811（翔伍 11/30「なぞって描く時、指で隠れてどこに描いてるか分かりづらい」）：虫めがね ----------
   iPhone の文字の虫めがねと同じ形。なぞっている間だけ、指の少し上に丸い虫めがねを出し、指の下の図面と今描いている線を2倍で映す。
   出す所：外形のなぞり（KAKU）・床の一部分／土間／凡例で持った床（KAKU3）・壁を描く／消しゴム（KAKU2）。
   図面はなぞり始めに1回だけ写し（軽い）、線は指の動きから描く（各道具と同じ NAZORU794 の直線化・描き戻し）。道具の動きには触らない（見るだけ） */
(function(){
  "use strict";
  if (window.LOUPE811) return;
  var Z = 2, R = 64, box = null, inner = null, ink = null, raw = null, st = null, gold = null, tmShow = 0, cur = null, pts = null, srcRect = null, shown = false, pend = false, ids = {};
  function active(e){
    try {
      var root = document.getElementById("zumenRoot"); if (!root || root.style.display === "none" || !e.target || !root.contains(e.target)) return null;
      if (window.KAKU && KAKU.state && KAKU.state().tracing && e.target.closest && e.target.closest("#kakuLayer")) return "out";
      if (window.KAKU3 && KAKU3.fin && KAKU3.fin.tracing && KAKU3.fin.tracing()) return "floor";
      if (window.KAKU2 && KAKU2.state){ var t = KAKU2.state().tool; if (t === "wall" || t === "era") return "wall"; }
    } catch(x){}
    return null;
  }
  function plan(){ var root = document.getElementById("zumenRoot"); if (!root) return null; var sv = root.querySelectorAll("svg"); for (var i = 0; i < sv.length; i++){ var r = sv[i].getBoundingClientRect(); if (r.width > 200 && r.height > 200 && !sv[i].closest("#kakuLayer")) return sv[i]; } return null; }
  function make(){
    box = document.createElement("div"); box.id = "loupe811";
    box.style.cssText = "position:fixed;left:0;top:0;width:" + (R * 2) + "px;height:" + (R * 2) + "px;border-radius:50%;overflow:hidden;z-index:2147483450;pointer-events:none;display:none;background:#fff;border:3px solid #B8923F;box-shadow:0 6px 18px rgba(30,20,10,.35),inset 0 0 0 1px rgba(255,255,255,.6);contain:strict";
    inner = document.createElement("div"); inner.style.cssText = "position:absolute;left:0;top:0;transform-origin:0 0";
    var NS = "http://www.w3.org/2000/svg"; ink = document.createElementNS(NS, "svg"); ink.setAttribute("width", R * 2); ink.setAttribute("height", R * 2); ink.style.cssText = "position:absolute;left:0;top:0";
    raw = document.createElementNS(NS, "polyline"); st = document.createElementNS(NS, "polyline");
    [[raw, "#2563B0", ".35", "2"], [st, "#2563B0", "1", "3"]].forEach(function(a){ a[0].setAttribute("fill", "none"); a[0].setAttribute("stroke", a[1]); a[0].setAttribute("stroke-opacity", a[2]); a[0].setAttribute("stroke-width", a[3]); a[0].setAttribute("stroke-linejoin", "round"); a[0].setAttribute("stroke-linecap", "round"); ink.appendChild(a[0]); });
    gold = document.createElementNS(NS, "circle"); gold.setAttribute("r", 6); gold.setAttribute("fill", "#B8923F"); gold.setAttribute("stroke", "#fff"); gold.setAttribute("stroke-width", "2"); gold.style.display = "none"; ink.appendChild(gold);
    var c = document.createElementNS(NS, "circle"); c.setAttribute("cx", R); c.setAttribute("cy", R); c.setAttribute("r", 4); c.setAttribute("fill", "none"); c.setAttribute("stroke", "#B8923F"); c.setAttribute("stroke-width", "2"); c.setAttribute("class", "ctr1096"); ink.appendChild(c);   /* CAD-1096：物を動かす時（grab）は出さない（ur1092 の CSS） */
    box.appendChild(inner); box.appendChild(ink); document.body.appendChild(box);
  }
  function snap(mode){   /* 図面を1回だけ写す */
    while (inner.firstChild) inner.removeChild(inner.firstChild);
    var sv = plan(); srcRect = null; if (!sv) return;
    var r = sv.getBoundingClientRect(); srcRect = { left: r.left, top: r.top, w: r.width, h: r.height };
    var cl = sv.cloneNode(true); cl.removeAttribute("id"); cl.setAttribute("width", r.width); cl.setAttribute("height", r.height); cl.style.cssText = "position:absolute;left:0;top:0;width:" + r.width + "px;height:" + r.height + "px;display:block" + (mode === "out" ? ";opacity:.3" : "");
    inner.appendChild(cl);
    /* CAD-1102（翔伍 12/14「点線はみえないとあわせれないやん」）：方眼の点線（#k2Grid＝図面とは別の重ね絵）も虫眼鏡に写す。図面の上に重ねる（画面と同じ重なり） */
    try { var gd = document.getElementById("k2Grid"); if (gd && getComputedStyle(gd).display !== "none"){ var gr = gd.getBoundingClientRect(); if (gr.width > 0 && gr.height > 0){ var gc = gd.cloneNode(true); gc.removeAttribute("id"); gc.setAttribute("width", gr.width); gc.setAttribute("height", gr.height); gc.style.cssText = "position:absolute;left:" + (gr.left - r.left) + "px;top:" + (gr.top - r.top) + "px;width:" + gr.width + "px;height:" + gr.height + "px;display:block;pointer-events:none"; inner.appendChild(gc); } } } catch(eG){}
  }
  function place(x, y){
    var hb = 0; try { hb = document.querySelector("header.top").getBoundingClientRect().bottom; } catch(e){}
    var cx = x, cy = y - 118; if (cy - R < hb + 4){ cy = y; cx = x + (x < innerWidth / 2 ? 1 : -1) * 120; }
    cx = Math.max(R + 4, Math.min(innerWidth - R - 4, cx)); cy = Math.max(R + 4, Math.min(innerHeight - R - 4, cy));
    box.style.transform = "translate(" + Math.round(cx - R) + "px," + Math.round(cy - R) + "px)";
    if (srcRect) inner.style.transform = "translate(" + (R - (x - srcRect.left) * Z) + "px," + (R - (y - srcRect.top) * Z) + "px) scale(" + Z + ")";
  }
  function line(){
    pend = false; if (!pts || !shown) return; var f = cur, NZ = window.NAZORU794, src = pts;
    var org = null; try { if (window.__aimPt816) org = window.__aimPt816(); if (!org && window.__aimPtO818) org = window.__aimPtO818(); } catch(x){}
    try { if (box.dataset.mode === "out" && window.__aimingO818 && __aimingO818()) src = []; } catch(x){}
    try { if (box.dataset.mode === "floor" && KAKU3.fin.stroke){ var sk = KAKU3.fin.stroke(); src = sk || []; org = KAKU3.fin.aim ? KAKU3.fin.aim() : null; } } catch(x){}
    try { if (box.dataset.mode === "wall" && window.__aiming818 && __aiming818()) src = []; } catch(x){}   /* CAD-818：消しゴムの起点を合わせている間は線を映さない */   /* CAD-813：床は道具の線（起点から・壁で止まった線）と、起点の金の点を映す */   /* CAD-812：床は道具の線（壁で止まった線）をそのまま映す */
    var map = function(a){ return a.map(function(p){ return (R + (p[0] - f[0]) * Z).toFixed(1) + "," + (R + (p[1] - f[1]) * Z).toFixed(1); }).join(" "); };
    raw.setAttribute("points", map(src)); st.setAttribute("points", map(NZ ? NZ.straight(src) : src));
    if (org){ gold.setAttribute("cx", (R + (org[0] - f[0]) * Z).toFixed(1)); gold.setAttribute("cy", (R + (org[1] - f[1]) * Z).toFixed(1)); gold.style.display = ""; } else gold.style.display = "none";
    place(cur[0], cur[1]);
  }
  var t1022 = 0;
  function down(e){
    if (e.isPrimary) ids = {}; ids[e.pointerId] = 1; if (Object.keys(ids).length > 1){ hide(); return; }   /* 2本目の指＝拡大・移動なので出さない */
    if (!e.isPrimary) return; var m = active(e); if (!m) return;
    if (!box) make(); cur = [e.clientX, e.clientY]; pts = [cur.slice()]; shown = false; box.dataset.mode = m; t1022 = Date.now();
    clearTimeout(tmShow); if (m === "floor") tmShow = setTimeout(function(){ if (!pts || shown || Object.keys(ids).length > 1) return; snap("floor"); shown = true; box.style.display = "block"; line(); }, 180);   /* CAD-813：起点を合わせる時は、指を止めていても出す */
  }
  function move(e){
    if (!pts || Object.keys(ids).length > 1 || !e.isPrimary) return; var p = [e.clientX, e.clientY], NZ = window.NAZORU794;
    if (box.dataset.mode === "floor"){ cur = p; if (!shown){ if (Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]) < 6 || Date.now() - t1022 < 160) return; snap("floor"); shown = true; box.style.display = "block"; } if (!pend){ pend = true; requestAnimationFrame(line); } return; }   /* CAD-813：床は道具の線を映すので、ここで線を追わない（交差の注意が二重に出ていた） */
    var era8 = false; try { era8 = KAKU2.state().tool === "era"; } catch(x){}
    if (!(NZ && NZ.backUp(pts, p, era8 ? { noCross: true } : null))){   /* CAD-818：消しゴムでは交差の注意を出さない（消す線は交差してよい） */ var l = pts[pts.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 2) pts.push(p); }
    cur = p;
    if (!shown){ if (Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]) < 6 || Date.now() - t1022 < 160) return; snap(box.dataset.mode); shown = true; box.style.display = "block"; }   /* CAD-1021（翔伍 12/08「動かしてるときも描くが反応する」）：2本指で拡大・移動する時、1本目の指が先に着いて虫めがねが一瞬出ていた→160ms待ってから出す（その間に2本目が来たら出さない） */
    if (!pend){ pend = true; requestAnimationFrame(line); }
  }
  function hide(){ clearTimeout(tmShow); pts = null; shown = false; ov55 = null; if (box){ box.style.display = "none"; while (inner.firstChild) inner.removeChild(inner.firstChild); } }
  /* CAD-1055（翔伍 12/09「小さいものは指でかくれるから虫眼鏡と寸法」）：［つかむ］・［置く］で小さい物を動かしている間だけ。図面は1回だけ写し、影と寸法（ovEl）は毎回写す */
  var ov55 = null;
  function show55(x, y, ovEl){
    if (!box) make();
    if (!shown || box.dataset.mode !== "grab"){ snap("wall"); shown = true; box.dataset.mode = "grab"; box.style.display = "block"; raw.setAttribute("points", ""); st.setAttribute("points", ""); gold.style.display = "none"; }
    if (ov55){ try { ov55.remove(); } catch(e){} ov55 = null; }
    if (ovEl && srcRect){ var r = ovEl.getBoundingClientRect(); ov55 = ovEl.cloneNode(true); ov55.removeAttribute("id"); Array.prototype.forEach.call(ov55.querySelectorAll(".d55"), function(x){ x.remove(); });   /* CAD-1060：虫眼鏡に寸法は映さない（影だけ） */ ov55.style.cssText = "position:absolute;left:" + (r.left - srcRect.left) + "px;top:" + (r.top - srcRect.top) + "px;width:" + r.width + "px;height:" + r.height + "px;display:block;overflow:visible"; inner.appendChild(ov55); }
    cur = [x, y]; place(x, y);
  }
  function up(e){ delete ids[e.pointerId]; if (e.isPrimary || !Object.keys(ids).length) hide(); }
  window.addEventListener("pointerdown", down, true); window.addEventListener("pointermove", move, true);
  window.addEventListener("pointerup", up, true); window.addEventListener("pointercancel", up, true);
  window.LOUPE811 = { v: 1, zoom: function(z){ if (z > 0) Z = z; return Z; }, shown: function(){ return shown; }, show: show55, hide: hide };
})();
