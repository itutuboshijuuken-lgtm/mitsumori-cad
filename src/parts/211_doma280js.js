
/* ===== CAD-280：土間の表示とボタンに、選んだ画像（金ゴテ調・グレー）を敷く =====
   画像は1枚＝実寸1000×1000mm（画像内に目地なし）。ChatGPTの3候補から
   じゅうちゃんが選んだ物。作りは CAD-277〜279 と同じ型。
   土間には2つの置き方があるので、両方を対象にする：
   ・床仕様の範囲（S.tatami の fk="flDoma"）
   ・土間ゾーン（S.zones の k="doma"）
   ・ボタンの背景：window.__flTex275.doma に登録し、btnTex276js の RULES
     （flDoma の面）から使う。
   ・間取り（#plan）：範囲 rect は平色 #ABA29A＋点線枠、ゾーン rect は平色 #D9BF98＋
     枠で描かれ、tex264 の MAP で両方とも url(#pDo) に化ける。専用 pattern pDoma280
     （実寸1000×1000mm・画像1枚）を #flDefs に足し、その rect だけ fill を差し替える。
     tex264 が off の時は平色のまま出るので、そちら（範囲=#ABA29A＋点線／
     ゾーン=#D9BF98＋#6B4F2A の枠）も対象にする。囲みのプレビュー
     （stroke-dasharray="8 5"）は対象外。tex264 が off の時は defs も自前で用意する。
   ・完成図（#pvSvg）：277〜279 と同じ段取りで、fk="flDoma" の範囲と k="doma" の
     ゾーンだけを p263Doma で上塗りするグループ g280Doma を #g279Muku
     （なければ #g278Cf／#g277Ft／#g263）の直後に足す。pattern の実寸は
     p263Cf の幅（=600mm相当）から合わせる。
     全体の床仕様（S.flType）の全面表示は 277〜279 の線引きに従い触らない。
   ・見積・数量・保存データは不変（見た目だけ）。 */
(function(){ "use strict";
  var URI = "data:image/webp;base64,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";
  var NS = "http://www.w3.org/2000/svg", XL = "http://www.w3.org/1999/xlink";
  if (!window.__flTex275) window.__flTex275 = {};
  window.__flTex275.doma = URI;

  function mkImg(w, h){
    var img = document.createElementNS(NS, "image");
    img.setAttribute("x", 0); img.setAttribute("y", 0);
    img.setAttribute("width", w); img.setAttribute("height", h);
    img.setAttribute("preserveAspectRatio", "none");
    img.setAttribute("href", URI);
    try { img.setAttributeNS(XL, "xlink:href", URI); } catch(e){}
    img.setAttribute("data-doma280img", "1");
    return img;
  }
  function mkPat(id, w, h){
    var pat = document.createElementNS(NS, "pattern");
    pat.setAttribute("id", id);
    pat.setAttribute("patternUnits", "userSpaceOnUse");
    pat.setAttribute("width", w); pat.setAttribute("height", h);
    var bg = document.createElementNS(NS, "rect");
    bg.setAttribute("width", w); bg.setAttribute("height", h); bg.setAttribute("fill", "#B8B2A8");
    pat.appendChild(bg); pat.appendChild(mkImg(w, h));
    return pat;
  }

  /* ---- 間取り ---- */
  function planPat(svg){
    var defs = svg.querySelector("#flDefs");
    if (!defs){ defs = document.createElementNS(NS, "defs"); defs.id = "flDefs280"; svg.insertBefore(defs, svg.firstChild); }
    if (defs.querySelector("#pDoma280")) return;
    var ref = svg.querySelector("#pCf");
    var w6 = ref ? parseFloat(ref.getAttribute("width")) : 600 / 26.86;
    if (!(w6 > 0)) w6 = 600 / 26.86;
    defs.appendChild(mkPat("pDoma280", w6 * 1000 / 600, w6 * 1000 / 600));
  }
  function planFix(){
    try{
      var svg = document.getElementById("plan"); if (!svg || !svg.firstChild) return;
      if (typeof dragging !== "undefined" && dragging && dragging.moved) return;
      if (document.body.classList.contains("pz262")) return;
      var targets = [];
      svg.querySelectorAll("rect").forEach(function(r){
        if (r.getAttribute("data-doma280")) return;
        if (r.getAttribute("stroke-dasharray") === "8 5") return; /* 囲みのプレビューは対象外 */
        var f = r.getAttribute("fill") || "";
        var fu = f.toUpperCase();
        if (f === "url(#pDo)") targets.push(r);                                   /* tex264 変換後（範囲・ゾーン共通） */
        else if (fu === "#ABA29A" && r.getAttribute("stroke-dasharray") === "5 3") targets.push(r);  /* 範囲（tex off） */
        else if (fu === "#D9BF98" && (r.getAttribute("stroke") || "").toUpperCase() === "#6B4F2A") targets.push(r); /* ゾーン（tex off） */
      });
      if (!targets.length) return;
      planPat(svg);
      targets.forEach(function(r){ r.setAttribute("fill", "url(#pDoma280)"); r.setAttribute("fill-opacity", "1"); r.setAttribute("data-doma280", "1"); });
    }catch(e){}
  }

  /* ---- 完成図 ---- */
  function pvFix(){
    try{
      var svg = document.getElementById("pvSvg"); if (!svg) return;
      var g = svg.querySelector("#g263"); if (!g) return;
      var defs = svg.querySelector("#d263"); if (!defs) return;
      if (!defs.querySelector("#p263Doma")){
        var ref = defs.querySelector("#p263Cf");
        var w6 = ref ? parseFloat(ref.getAttribute("width")) : 0;
        if (!(w6 > 0)) return;
        defs.appendChild(mkPat("p263Doma", w6 * 1000 / 600, w6 * 1000 / 600));
      }
      if (svg.querySelector("#g280Doma")) return;
      if (typeof S === "undefined" || !S || !S.edges || !S.edges.length) return;
      var ranges = (S.tatami || []).filter(function(r){ return r && r.fk === "flDoma"; })
        .concat((S.zones || []).filter(function(z){ return z && z.k === "doma"; }));
      var grp = document.createElementNS(NS, "g");
      grp.setAttribute("id", "g280Doma"); grp.setAttribute("pointer-events", "none");
      if (ranges.length && typeof bbox === "function"){
        var b = bbox(), W = 360, mL = 68, mT = 68;
        var s = Math.min((W - mL - 42) / b.w, (470 - mT - 38) / b.h);
        var P = function(q){ return [mL + (q[0] - b.x0) * s, mT + (q[1] - b.y0) * s]; };
        ranges.forEach(function(r){
          var A = P([Math.min(r.x0, r.x1), Math.min(r.y0, r.y1)]), B = P([Math.max(r.x0, r.x1), Math.max(r.y0, r.y1)]);
          var e = document.createElementNS(NS, "rect");
          e.setAttribute("x", A[0]); e.setAttribute("y", A[1]);
          e.setAttribute("width", Math.max(0, B[0] - A[0])); e.setAttribute("height", Math.max(0, B[1] - A[1]));
          e.setAttribute("fill", "url(#p263Doma)");
          grp.appendChild(e);
        });
      }
      var anchor = svg.querySelector("#g279Muku") || svg.querySelector("#g278Cf") || svg.querySelector("#g277Ft") || g;
      anchor.parentNode.insertBefore(grp, anchor.nextSibling);
    }catch(e){}
  }

  function both(){ planFix(); pvFix(); }
  setInterval(both, 400); both();
  var prev = window.tidyPlanLabels;
  if (typeof prev === "function"){ window.tidyPlanLabels = function(){ var r = prev.apply(this, arguments); both(); return r; }; }
})();
