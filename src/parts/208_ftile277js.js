
/* ===== CAD-277：フロアタイルの床表示とボタンに、選んだ画像（石目調・ライトグレー）を敷く =====
   画像は1枚＝実寸600×600mm（目地ピッチ300×300mm・目地幅2mm）。ChatGPTの3候補から選定した物。
   ・ボタンの背景：window.__flTex275.ftile に登録し、btnTex276js の RULES（floorFin の4面）から使う。
   ・間取り（#plan）：フロアタイル範囲の rect は tex264 の MAP で pCf（CFの模様）に化けている。
     専用 pattern pFt277（実寸600×600mm・画像1枚）を #flDefs に足し、範囲 rect
     （url(#pCf) 化＋点線枠付き）だけ fill を差し替える。tex264 が off の時は平色 #C9CED4 の
     rect を対象にし、defs も自前で用意する。
   ・完成図（#pvSvg）：263 の床塗り（#g263）の直後に、フロアタイル範囲だけを p263Ft で
     上塗りする。pattern は p263Cf の幅（=600mm相当）から実寸を合わせる。
   ・見積・数量・保存データは不変（見た目だけ）。 */
(function(){ "use strict";
  var URI = "data:image/webp;base64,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";
  var NS = "http://www.w3.org/2000/svg", XL = "http://www.w3.org/1999/xlink";
  if (!window.__flTex275) window.__flTex275 = {};
  window.__flTex275.ftile = URI;

  function mkImg(w, h){
    var img = document.createElementNS(NS, "image");
    img.setAttribute("x", 0); img.setAttribute("y", 0);
    img.setAttribute("width", w); img.setAttribute("height", h);
    img.setAttribute("preserveAspectRatio", "none");
    img.setAttribute("href", URI);
    try { img.setAttributeNS(XL, "xlink:href", URI); } catch(e){}
    img.setAttribute("data-ft277img", "1");
    return img;
  }
  function mkPat(id, w, h){
    var pat = document.createElementNS(NS, "pattern");
    pat.setAttribute("id", id);
    pat.setAttribute("patternUnits", "userSpaceOnUse");
    pat.setAttribute("width", w); pat.setAttribute("height", h);
    var bg = document.createElementNS(NS, "rect");
    bg.setAttribute("width", w); bg.setAttribute("height", h); bg.setAttribute("fill", "#D8D5CF");
    pat.appendChild(bg); pat.appendChild(mkImg(w, h));
    return pat;
  }

  /* ---- 間取り ---- */
  function planPat(svg){
    var defs = svg.querySelector("#flDefs");
    if (!defs){ defs = document.createElementNS(NS, "defs"); defs.id = "flDefs277"; svg.insertBefore(defs, svg.firstChild); }
    if (defs.querySelector("#pFt277")) return;
    var ref = svg.querySelector("#pCf");
    var w = ref ? parseFloat(ref.getAttribute("width")) : 600 / 26.86;
    if (!(w > 0)) w = 600 / 26.86;
    defs.appendChild(mkPat("pFt277", w, w));
  }
  function planFix(){
    try{
      var svg = document.getElementById("plan"); if (!svg || !svg.firstChild) return;
      if (typeof dragging !== "undefined" && dragging && dragging.moved) return;
      if (document.body.classList.contains("pz262")) return;
      var targets = [];
      svg.querySelectorAll('rect[stroke-dasharray="5 3"]').forEach(function(r){
        var f = r.getAttribute("fill") || "";
        if (f === "url(#pCf)" || f.toUpperCase() === "#C9CED4") targets.push(r);
      });
      if (!targets.length) return;
      planPat(svg);
      targets.forEach(function(r){ r.setAttribute("fill", "url(#pFt277)"); r.setAttribute("fill-opacity", "1"); r.setAttribute("data-ft277", "1"); });
    }catch(e){}
  }

  /* ---- 完成図 ---- */
  function pvFix(){
    try{
      var svg = document.getElementById("pvSvg"); if (!svg) return;
      var g = svg.querySelector("#g263"); if (!g) return;
      var defs = svg.querySelector("#d263"); if (!defs) return;
      if (!defs.querySelector("#p263Ft")){
        var ref = defs.querySelector("#p263Cf");
        var w = ref ? parseFloat(ref.getAttribute("width")) : 0;
        if (!(w > 0)) return;
        defs.appendChild(mkPat("p263Ft", w, w));
      }
      if (svg.querySelector("#g277Ft")) return;
      if (typeof S === "undefined" || !S || !S.edges || !S.edges.length) return;
      var ranges = (S.tatami || []).filter(function(r){ return r && r.fk === "floorFin"; });
      var grp = document.createElementNS(NS, "g");
      grp.setAttribute("id", "g277Ft"); grp.setAttribute("pointer-events", "none");
      if (ranges.length && typeof bbox === "function"){
        var b = bbox(), W = 360, mL = 68, mT = 68;
        var s = Math.min((W - mL - 42) / b.w, (470 - mT - 38) / b.h);
        var P = function(q){ return [mL + (q[0] - b.x0) * s, mT + (q[1] - b.y0) * s]; };
        ranges.forEach(function(r){
          var A = P([Math.min(r.x0, r.x1), Math.min(r.y0, r.y1)]), B = P([Math.max(r.x0, r.x1), Math.max(r.y0, r.y1)]);
          var e = document.createElementNS(NS, "rect");
          e.setAttribute("x", A[0]); e.setAttribute("y", A[1]);
          e.setAttribute("width", Math.max(0, B[0] - A[0])); e.setAttribute("height", Math.max(0, B[1] - A[1]));
          e.setAttribute("fill", "url(#p263Ft)");
          grp.appendChild(e);
        });
      }
      g.parentNode.insertBefore(grp, g.nextSibling);
    }catch(e){}
  }

  function both(){ planFix(); pvFix(); }
  setInterval(both, 400); both();
  var prev = window.tidyPlanLabels;
  if (typeof prev === "function"){ window.tidyPlanLabels = function(){ var r = prev.apply(this, arguments); both(); return r; }; }
})();
