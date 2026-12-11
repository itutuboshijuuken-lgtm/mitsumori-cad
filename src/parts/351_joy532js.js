
(function(){
  "use strict";
  var row = document.getElementById("ctl530"), put = document.getElementById("put529"), joyL = document.getElementById("joy525");
  if (!row || !put || !joyL) return;
  var j = document.createElement("div"); j.id = "joyR532"; j.innerHTML = "<i>🔄</i><b>向き</b>";
  row.appendChild(j);   /* 並び：歩く🕹️（左）・置く物（真ん中）・向き🕹️（右） */
  try { var lb = document.createElement("b"); lb.textContent = "歩く"; joyL.appendChild(lb); } catch(e){}
  var knob = j.querySelector("i"), v = null, raf = 0, last = 0;
  function h(){ var x = window.__h3d254; return (x && typeof x.look === "function" && x.fp) ? x : null; }
  function loop(ts){
    if (!v){ raf = 0; return; }
    var dt = last ? Math.min(.05, (ts - last) / 1000) : 0; last = ts;
    var hh = h();
    if (hh){ var ax = Math.abs(v.x) < .12 ? 0 : v.x, ay = Math.abs(v.y) < .12 ? 0 : v.y;
      if (ax || ay) hh.look(ax * Math.abs(ax) * 2.4 * dt, -ay * Math.abs(ay) * .8 * dt); }   /* CAD-654（公開しない・作業中）：__lt のゲートを外した。歩くスティック（#joy525）と同じく、回すのはこのループ一本にする（下の pointermove の注記参照） */   /* ゆっくり目：倒し具合の2乗で、最大でも 横1.26（一周5秒、CAD-534）・縦0.35 rad/秒 */
    raf = requestAnimationFrame(loop);
  }
  function setK(e){ var R = 34, dx = e.clientX - v.cx, dy = e.clientY - v.cy, d = Math.hypot(dx, dy); if (d > R){ dx *= R / d; dy *= R / d; } knob.style.transform = "translate(" + dx + "px," + dy + "px)"; v.x = dx / R; v.y = dy / R; }
  j.addEventListener("pointerdown", function(e){ e.preventDefault(); e.stopPropagation(); try { j.setPointerCapture(e.pointerId); } catch(er){} var rc = j.getBoundingClientRect(); v = {id: e.pointerId, cx: rc.left + rc.width / 2, cy: rc.top + rc.height / 2, x: 0, y: 0}; setK(e); last = 0; if (!raf) raf = requestAnimationFrame(loop); });
  j.addEventListener("pointermove", function(e){ if (!v || e.pointerId !== v.id) return; e.preventDefault(); setK(e); });   /* CAD-654（公開しない・作業中）：指の動きでは直接回さない。以前は pointermove でも look をかけ、rAF ループ側は「最後の move から120ms」ゲートで止めていたため、(1) 指を止めると120ms回転が止まり (2) 再び動かすと溜まった dt（最大80ms分）が一気に進む、というカクツキになっていた（翔伍の実機指摘 2026-11-26）。歩くスティックと同じ作り：指は向き（v）を決めるだけ、回すのは rAF ループ一本。速さの式は従来のまま */
  function end(e){ if (!v || e.pointerId !== v.id) return; v = null; knob.style.transform = ""; }
  j.addEventListener("pointerup", end); j.addEventListener("pointercancel", end); j.addEventListener("lostpointercapture", end);
  try { (window.__joy1066 = window.__joy1066 || []).push({ el: j, id: function(){ return v ? v.id : null; }, end: function(){ if (v) end({ pointerId: v.id }); } }); } catch(e){}   /* CAD-1066 */
})();
