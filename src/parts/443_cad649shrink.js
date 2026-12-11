
/* CAD-649（下地組み替え第2段・大きさの側）：描いた直後に縮小まで済ませる。
   字は最初から最終の大きさで出す（並べ直しの実行を待って縮む、をやめる）。
   並べ直し（位置の側）は従来どおり tidyPlanLabels が担う。 */
(function(){ if (window.__cad649s) return; window.__cad649s = 1;
  var prev = window.drawPlan; if (typeof prev !== "function") return;
  window.drawPlan = function(){
    var r = prev.apply(this, arguments);
    try { if (typeof window.tidyShrink342 === "function") window.tidyShrink342(); } catch(e){}
    return r;
  };
})();
