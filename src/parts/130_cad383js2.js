
/* ===== CAD-383 後半：項目4（土間などの入口と選択表示）・項目7（候補バーの
   そろえ直し）・drawPlan の包み（項目3b の即時復帰の呼び出しもここ） ===== */
(function(){ "use strict";
  /* ---- 項目4：ゾーン系の選択表示（ピンク点滅） ---- */
  function zoneRec383(){
    try {
      if (typeof encl === "undefined" || !encl || !encl.edit || !encl.r) return null;
      var ed = encl.edit;
      if (ed.kind === "z") return encl.r;
      if (ed.kind === "t"){
        var r = (typeof S !== "undefined" && S && S.tatami) ? S.tatami[ed.i] : null;
        if (r && (r.fk === "flDoma" || r.za)) return encl.r;
      }
    } catch(e){}
    return null;
  }
  function syncZoneSel383(){
    try {
      var svg = document.getElementById("plan"); if (!svg) return;
      var old = svg.querySelector("#zoneSel383");
      var r = zoneRec383();
      var T = (typeof HB !== "undefined" && HB.__planT) || null;
      if (!r || !T || !(T.s > 0)){ if (old) old.remove(); return; }
      var NS = "http://www.w3.org/2000/svg";
      var el = old || document.createElementNS(NS, "rect");
      el.setAttribute("id", "zoneSel383");
      el.setAttribute("x", r.x0 * T.s + T.ox); el.setAttribute("y", r.y0 * T.s + T.oy);
      el.setAttribute("width", Math.max(0, (r.x1 - r.x0) * T.s)); el.setAttribute("height", Math.max(0, (r.y1 - r.y0) * T.s));
      el.setAttribute("fill", "rgba(255,0,200,0.10)");
      el.setAttribute("stroke", "#FF00C8"); el.setAttribute("stroke-width", "2.2");
      el.setAttribute("vector-effect", "non-scaling-stroke");
      el.setAttribute("pointer-events", "none");
      if (!old) svg.appendChild(el);
    } catch(e){}
  }
  setInterval(syncZoneSel383, 500);

  /* ---- 項目4：土間ゾーン・土間レコード・座上げ系のタップ入口 ----
     doma287 と同じ実タップ判定（押した位置・ずれ・時間）と門を使う。
     対象は作り方によらず：S.zones の土間／S.tatami の flDoma と座上げ系。 */
  function gates383(selAtDown){
    try {
      if (!HB.__pageM) return true;
      if (HB.__nbtut || (document.body && document.body.classList.contains("nbtutRun"))) return true;
      if (HB.__armedAny && HB.__armedAny()) return true;
      if (selAtDown) return true;
      if (typeof ltTool !== "undefined" && ltTool) return true;
      if (HB.__put) return true;
      if (HB.__floorArm) return true;
      if (HB.__delMode || HB.__hgMode || HB.__partDraw) return true;
      if (typeof eraMode !== "undefined" && eraMode) return true;
      if (typeof tatMode !== "undefined" && tatMode) return true;
      if (typeof toolOpen !== "undefined" && toolOpen === "part") return true;
      if (typeof enclMode !== "undefined" && enclMode) return true;
      return false;
    } catch(e){ return true; }
  }
  function flName383(r){
    if (r.za){
      var m = r.det && r.det.m;
      return m === "age" ? "小上がり" : m === "pura" ? "プラ束" : m === "oki" ? "置き床" : "座上げ";
    }
    if (r.fk) return (HB.__FLN || {})[r.fk] || r.fk;
    return "畳";
  }
  function hit383(mm){
    var Z = (typeof S !== "undefined" && S && S.zones) || [];
    for (var i = Z.length - 1; i >= 0; i--){
      var z = Z[i];
      if (z && z.k === "doma" && mm[0] > z.x0 && mm[0] < z.x1 && mm[1] > z.y0 && mm[1] < z.y1) return { kind: "z", i: i };
    }
    var T = (typeof S !== "undefined" && S && S.tatami) || [];
    for (var j = T.length - 1; j >= 0; j--){
      var r = T[j];
      if (!r || !(r.fk === "flDoma" || r.za)) continue;
      if (mm[0] > r.x0 && mm[0] < r.x1 && mm[1] > r.y0 && mm[1] < r.y1) return { kind: "t", i: j, r: r };
    }
    return null;
  }
  function open383(hit){
    if (hit.kind === "z"){ if (typeof enclStartEdit === "function") enclStartEdit("z", hit.i); return; }
    var r = hit.r;
    try { sel = null; if (typeof drawSelBar === "function") drawSelBar(); } catch(e){}
    if (typeof HB !== "undefined" && HB.__closeRoom176){ try { HB.__closeRoom176(); } catch(e){} }
    enclMode = true;
    try { document.body.classList.add("enclmode"); } catch(e){}
    encl = { r: { x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, ax0: false, ax1: false, ay0: false, ay1: false },
      edit: { kind: "t", i: hit.i, type: r.fk === "flDoma" ? "doma" : "room", st: "new", fl177: true, flName: flName383(r) }, raw: null };
    try { drawEnclBar(); } catch(e){}
    try { drawPlan(); } catch(e){}
    syncZoneSel383();
  }
  var tap383 = null;
  document.addEventListener("pointerdown", function(e){
    try {
      if (e.isPrimary === false){ tap383 = null; return; }
      var t = e.target;
      if (!t || !t.closest || !t.closest("#plan")){ tap383 = null; return; }
      var mm = toMM(planPt(e));
      tap383 = { mm: [mm[0], mm[1]], cx: e.clientX, cy: e.clientY, t: Date.now(), pid: e.pointerId, maxDev: 0,
        selB: (typeof sel !== "undefined" && sel) ? 1 : 0 };
    } catch(err){ tap383 = null; }
  }, true);
  document.addEventListener("pointermove", function(e){
    var d = tap383; if (!d || e.pointerId !== d.pid) return;
    var dev = Math.hypot(e.clientX - d.cx, e.clientY - d.cy);
    if (dev > d.maxDev) d.maxDev = dev;
  }, true);
  document.addEventListener("pointercancel", function(){ tap383 = null; }, true);
  var plan383 = document.getElementById("plan");
  if (plan383) plan383.addEventListener("pointerup", function(e){
    var d = tap383; if (!d || e.pointerId !== d.pid) return; tap383 = null;
    try {
      if (typeof encl !== "undefined" && encl && encl.edit) return;
      if (gates383(d.selB)) return;
      if (d.maxDev > 14 || Date.now() - d.t > 900) return;
      var hit = hit383(d.mm); if (!hit) return;
      open383(hit);
    } catch(err){}
  }, false);

  /* ---- drawPlan の包み：項目7（候補バーを今の選択にそろえる）＋
         項目4の選択表示＋項目3b（修正役の即時実行の予約） ---- */
  if (typeof window.drawPlan === "function" && !window.drawPlan.__w383){
    var _dp383 = window.drawPlan;
    var w383 = function(){
      var r = _dp383.apply(this, arguments);
      try { if (typeof candBarAdd === "function") candBarAdd(); } catch(e){}
      try { syncZoneSel383(); } catch(e){}
      try { if (window.__scheduleTidy383) window.__scheduleTidy383(); } catch(e){}
      return r;
    };
    w383.__w383 = true;
    window.drawPlan = w383;
  }
  if (typeof window.drawEnclBar === "function" && !window.drawEnclBar.__w383){
    var _eb383 = window.drawEnclBar;
    var we383 = function(){ var r = _eb383.apply(this, arguments); try { syncZoneSel383(); } catch(e){} return r; };
    we383.__w383 = true;
    window.drawEnclBar = we383;
  }
})();
