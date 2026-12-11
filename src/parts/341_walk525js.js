
(function(){
  "use strict";
  var cnv = document.getElementById("h3d"); if (!cnv) return;
  var card = cnv.parentNode; if (getComputedStyle(card).position === "static") card.style.position = "relative";
  var joy = document.createElement("div"); joy.id = "joy525"; joy.innerHTML = "<i>🕹️</i>"; card.appendChild(joy);
  var hint = document.createElement("div"); hint.id = "joyHint525"; hint.textContent = "なぞって見回す・物やドアをタップで直す"; window.__hint529 = hint; card.appendChild(hint);
  var knob = joy.querySelector("i");
  function h(){ var x = window.__h3d254; return (x && typeof x.look === "function" && x.fp) ? x : null; }
  var on = false;
  function tick(){
    var hh = h(), vis = !!(hh && cnv.style.display !== "none" && cnv.offsetWidth);
    if (vis !== on){ on = vis; joy.style.display = vis ? "block" : "none"; hint.style.display = vis ? "block" : "none"; cnv.style.touchAction = vis ? "none" : ""; }
    if (vis){ var t = cnv.offsetTop, l = cnv.offsetLeft; joy.style.left = (l + 10) + "px"; joy.style.top = (t + cnv.offsetHeight - 114) + "px"; hint.style.top = (t + 6) + "px"; }
  }
  setInterval(tick, 300);
  /* 🕹️：倒した向きへ歩く（上＝前） */
  var jv = null, raf = 0, last = 0;
  function loop(ts){
    if (!jv){ raf = 0; return; }
    var dt = last ? Math.min(.05, (ts - last) / 1000) : 0; last = ts;
    var hh = h(); if (hh && (jv.x || jv.y) && !(joy.__lt && performance.now() - joy.__lt < 120)) hh.move(-jv.y * 2.2 * dt, jv.x * 2.2 * dt);
    raf = requestAnimationFrame(loop);
  }
  function setK(dx, dy){ var R = 34, d = Math.hypot(dx, dy); if (d > R){ dx *= R / d; dy *= R / d; } knob.style.transform = "translate(" + dx + "px," + dy + "px)"; jv = {x: dx / R, y: dy / R, id: jv && jv.id}; }
  joy.addEventListener("pointerdown", function(e){ e.preventDefault(); e.stopPropagation(); try { joy.setPointerCapture(e.pointerId); } catch(er){} var rc = joy.getBoundingClientRect(); jv = {x: 0, y: 0, id: e.pointerId, cx: rc.left + rc.width / 2, cy: rc.top + rc.height / 2}; var c = jv; setK(e.clientX - c.cx, e.clientY - c.cy); jv.cx = c.cx; jv.cy = c.cy; jv.id = c.id; last = 0; if (!raf) raf = requestAnimationFrame(loop); });
  joy.addEventListener("pointermove", function(e){ if (!jv || e.pointerId !== jv.id) return; e.preventDefault(); var cx = jv.cx, cy = jv.cy, id = jv.id; setK(e.clientX - cx, e.clientY - cy); jv.cx = cx; jv.cy = cy; jv.id = id; var now = performance.now(), dt = joy.__lt ? Math.min(.08, (now - joy.__lt) / 1000) : 0; joy.__lt = now; var hh = h(); if (hh && dt && (jv.x || jv.y)) hh.move(-jv.y * 2.2 * dt, jv.x * 2.2 * dt); });
  function jend(e){ if (!jv || e.pointerId !== jv.id) return; jv = null; knob.style.transform = ""; }
  joy.addEventListener("pointerup", jend); joy.addEventListener("pointercancel", jend); joy.addEventListener("lostpointercapture", jend);
  try { (window.__joy1066 = window.__joy1066 || []).push({ el: joy, id: function(){ return jv ? jv.id : null; }, end: function(){ if (jv) jend({ pointerId: jv.id }); } }); } catch(e){}   /* CAD-1066 */
  /* 図面をなぞる：見回す（景色をつかんで動かす向き）。2本指で広さ（画角） */
  var pts = {}, pinch = 0;
  cnv.addEventListener("pointerdown", function(e){ if (!h()) return; pts[e.pointerId] = [e.clientX, e.clientY]; try { cnv.setPointerCapture(e.pointerId); } catch(er){} var k = Object.keys(pts); if (k.length === 2){ var a = pts[k[0]], b = pts[k[1]]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } e.preventDefault(); e.stopPropagation(); });
  cnv.addEventListener("pointermove", function(e){
    var hh = h(), p = pts[e.pointerId]; if (!hh || !p) return; e.preventDefault(); e.stopPropagation();
    var k = Object.keys(pts);
    if (k.length >= 2){ pts[e.pointerId] = [e.clientX, e.clientY]; var a = pts[k[0]], b = pts[k[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch > 0 && d > 0) hh.zoom(pinch / d); pinch = d; return; }
    var dx = e.clientX - p[0], dy = e.clientY - p[1]; pts[e.pointerId] = [e.clientX, e.clientY];
    var s = (hh.fp.fov || 80) * Math.PI / 180 / (cnv.clientHeight || 300);
    hh.look(-dx * s * 1.8, dy * s);   /* CAD-566：横の見回しを1.8倍速く */
  });
  /* CAD-528：床をタップ（ほとんど動かさず短く）→ そこへ歩いて行く */
  var tap = null, walkA = 0;
  window.__h3dFloorChanged538 = function(){ walkA++; };   /* CAD-539：階が切り替わったら、タップ歩きは止める（座標の基準が変わるため） */
  cnv.addEventListener("pointerdown", function(e){ if (!h()) return; tap = (Object.keys(pts).length <= 1) ? {id: e.pointerId, x: e.clientX, y: e.clientY, t: Date.now(), mv: 0} : null; }, true);
  cnv.addEventListener("pointermove", function(e){ if (tap && e.pointerId === tap.id) tap.mv = Math.max(tap.mv, Math.abs(e.clientX - tap.x) + Math.abs(e.clientY - tap.y)); }, true);
  function walkTo(e){
    var hh = h(); if (!hh || !tap || e.pointerId !== tap.id) return; var ok = tap.mv < 10 && Date.now() - tap.t < 350; tap = null; if (!ok) return;
    var rc = cnv.getBoundingClientRect(), nx = (e.clientX - rc.left) / rc.width * 2 - 1, ny = -((e.clientY - rc.top) / rc.height * 2 - 1);
    try { if (typeof fxPending !== "undefined" && fxPending && window.__place529){ window.__place529(hh, nx, ny); return; } } catch(er){}   /* CAD-529：置く物を選んでいる時は、壁をタップで置く */
    try { var ob = hh.obj565 && hh.obj565(nx, ny); if (ob && window.__edit565) window.__edit565(ob); } catch(er){}   /* CAD-566：タップで歩くのはやめ、置いた物・ドアをタップで直す */
  }
  cnv.addEventListener("pointerup", walkTo, true);
  joy.addEventListener("pointerdown", function(){ walkA++; }, true);
  /* CAD-528：回すボタンの長押し → 押している間ゆっくり回る（短く押した時は今まで通り90度） */
  var rot = null, rotLong = false;
  function rotLoop(ts){ if (!rot) return; var hh = h(); var dt = rot.last ? Math.min(.05, (ts - rot.last) / 1000) : 0; rot.last = ts; if (hh && ts - rot.t0 > 350){ rotLong = true; hh.look(rot.dir * 1.2 * dt, 0); } requestAnimationFrame(rotLoop); }
  ["rotL", "rotR"].forEach(function(id){
    var b = document.getElementById(id); if (!b) return;
    b.addEventListener("pointerdown", function(){ if (!h()) return; walkA++; rotLong = false; rot = {dir: id === "rotL" ? 1 : -1, t0: performance.now(), last: 0}; requestAnimationFrame(rotLoop); });
    b.addEventListener("contextmenu", function(e){ if (h()) e.preventDefault(); });
    b.style.webkitTouchCallout = "none"; b.style.userSelect = "none"; b.style.webkitUserSelect = "none";
  });
  function rotEnd(){ rot = null; }
  document.addEventListener("pointerup", rotEnd, true); document.addEventListener("pointercancel", rotEnd, true);
  window.addEventListener("click", function(e){ if (!rotLong) return; var t = e.target; if (t && t.closest && t.closest("#rotL,#rotR")){ e.stopPropagation(); e.preventDefault(); rotLong = false; } }, true);
  function cend(e){ delete pts[e.pointerId]; if (Object.keys(pts).length < 2) pinch = 0; }
  cnv.addEventListener("pointerup", cend); cnv.addEventListener("pointercancel", cend);
})();
