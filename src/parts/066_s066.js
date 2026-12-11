
/* ---------- CAD-26：説明は全部光らせる／説明が図面を潰さない／次へを光らせる／触る所を光らせる ---------- */
(function(){
  "use strict";
  const sty = document.createElement("style"); sty.id = "g26Sty";
  sty.textContent = "@keyframes g26Pulse{0%,100%{border-color:#FF6A00;background:#FFF3C4}50%{border-color:#FFC400;background:#FFF8DC}}" +
    "@keyframes g26Btn{0%,100%{box-shadow:0 0 0 3px rgba(255,140,0,.8)}50%{box-shadow:0 0 0 10px rgba(255,140,0,.15)}}" +
    ".g26glow{animation:g26Pulse 1.15s ease-in-out infinite!important;border-width:2px!important}" +
    ".g26btn{animation:g26Btn 1.05s ease-in-out infinite!important}" +
    "#selHelp{position:fixed!important;left:8px;right:8px;margin:0!important;max-height:30vh;overflow-y:auto;z-index:35;box-shadow:0 6px 22px rgba(0,0,0,.28)}";
  document.head.appendChild(sty);
  let roomEl = null;
  function mmClient(svg, mx, my){
    try {
      const a = toMM([0, 0]), b = toMM([100, 0]), c = toMM([0, 100]);
      const pt = svg.createSVGPoint();
      pt.x = (mx - a[0]) / (b[0] - a[0]) * 100; pt.y = (my - a[1]) / (c[1] - a[1]) * 100;
      return pt.matrixTransform(svg.getScreenCTM());
    } catch(e){ return null; }
  }
  function tick(){
    try {
      const tut = !!HB.__nbtut || (HB.__guideOff && HB.__guideOff());
      // 説明の枠は、全部光らせる
      const gl = document.getElementById("guideLine");
      if (gl) gl.classList.toggle("g26glow", !tut && !gl.hidden);
      const sh = document.getElementById("selHelp"), bar = document.getElementById("selBar");
      if (sh){
        const on = !tut && !sh.hidden && bar && !bar.hidden;
        sh.classList.toggle("g26glow", !!on);
        if (on) sh.style.bottom = (window.innerHeight - bar.getBoundingClientRect().top + 6) + "px";
      }
      // 次に行ってほしい時は、次へを光らせる
      let dimsReady = false;
      const ds = document.getElementById("dimStatus");
      if (ds && /そろいました/.test(ds.textContent || "")) dimsReady = true;
      document.querySelectorAll('[data-go="M"]').forEach(b => b.classList.toggle("g26btn", !tut && dimsReady && b.offsetParent !== null));
      const nxM = document.querySelector('#stM [data-go="6"]');
      if (nxM){
        let ready = false;
        try { ready = !tut && typeof step !== "undefined" && step === "M" && !sel && !HB.__put && (((S.roomRecs || []).length + (S.sashes || []).length + (S.parts2D || []).length + (S.zones || []).length) > 0); } catch(e){}
        nxM.classList.toggle("g26btn", !!ready);
      }
      // 道具を選んでいる間は、図面（置く場所）を光らせる
      const pl = document.getElementById("plan");
      if (pl){ let armed = false; try { armed = !tut && typeof step !== "undefined" && step === "M" && !!HB.__put; } catch(e){} pl.classList.toggle("g26btn", !!armed); }
      // 部屋のコーチ：触ってほしい部屋とボタンを光らせる
      const mx = document.querySelector("[data-mx]");
      const bubT = mx ? (mx.parentElement && mx.parentElement.parentElement ? mx.parentElement.parentElement.textContent : "") : "";
      const wB = document.querySelector('#enclBar [data-ed="w"]'), hB = document.querySelector('#enclBar [data-ed="h"]');
      const resizeOn = /寸法を変えてみましょう/.test(bubT || "");
      if (wB) wB.classList.toggle("g26btn", resizeOn);
      if (hB) hB.classList.toggle("g26btn", resizeOn);
      const tapOn = /できた部屋を、タップ/.test(bubT || "");
      if (tapOn && pl){
        const recs = (typeof S !== "undefined" && S.roomRecs) || [];
        const r = recs[recs.length - 1];
        const p1 = r && mmClient(pl, r.x0, r.y0), p2 = r && mmClient(pl, r.x1, r.y1);
        if (p1 && p2){
          if (!roomEl){ roomEl = document.createElement("div"); roomEl.id = "g26Room"; roomEl.style.cssText = "position:fixed;z-index:99996;pointer-events:none;border:3px solid #FF6A00;border-radius:10px;background:rgba(255,170,0,.18);animation:g26Pulse 1s ease-in-out infinite"; document.body.appendChild(roomEl); }
          roomEl.style.left = Math.min(p1.x, p2.x) + "px"; roomEl.style.top = Math.min(p1.y, p2.y) + "px";
          roomEl.style.width = Math.abs(p2.x - p1.x) + "px"; roomEl.style.height = Math.abs(p2.y - p1.y) + "px";
        } else if (roomEl){ roomEl.remove(); roomEl = null; }
      } else if (roomEl){ roomEl.remove(); roomEl = null; }
    } catch(e){}
  }
  setInterval(tick, 500);
  setTimeout(tick, 800);
})();
