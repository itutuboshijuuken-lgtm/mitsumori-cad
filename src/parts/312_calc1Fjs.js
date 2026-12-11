
/* ---------- CAD-718（Fable）：見積の計算は、いつも「1階を見ている状態」にそろえてから数える（2026-11-27 Claude Fable）----------
   この部品は「Fable（Claude）の持ち場」（計算）。直してほしい所はドライブのメモで送ること。
   ・なぜ：計算（calc）は、階のデータを S に入れ替えながら数える。その間「今の階（S.fi）」は入れ替えないので、2階を見ている時（S.fi＝1）は、
     階を取り出す窓口（withFloor416）が「今の S は2階」と見て、1階のデータで2階を数えていた。見ている階で見積が変わっていた：
       総2階の計算 … 2階の管柱・金物（N値）・まぐさ・窓台・すき間の埋め材・窓の上の桁
       階ごとの計算（2階の外形が1階とちがう家）… 2階の筋交い・金物
       別棟でつなぐ時（join491js）… 1階の「壁なしの辺」を見ないので、つなぐ辺の壁・柱
   ・直し方：calc のいちばん外で、2階以上を見ている時だけ、階の保管を「1階を見ている時」と同じ並びに一時的に入れ替えてから数え、終わったら必ず元に戻す。
     やる事は flSwitch のデータの入れ替えと同じ（階段の位置をどの階にもそろえる → 今の階を保管へ → 1階を S へ）。ただし保管の中身は書き換えず、写しで行う。
     画面・保存・「元に戻す」の記録には触らない。1階を見ている時・階が1つの家は、今までと1文字も同じ道を通る（この部品は何もしない）。
   ・保存キーは増やさない。S の形も変えない。calc を後から包む物が増えても、読み込みの終わりにもう一度いちばん外に付け直す。 */
(function(){
  "use strict";
  if (window.CALC1F) return;
  var load0 = flLoad, snapNow = flSnap, busy = false, runs = 0;
  function wrap(c0){
    var w = function(){
      var need = false;
      try { need = !busy && typeof S !== "undefined" && !!S && Array.isArray(S.fl) && S.fl.length > 1 && S.fi > 0 && !!S.fl[S.fi] && !!S.fl[0] && !!S.fl[0].snap && Array.isArray(S.fl[0].snap.edges) && S.fl[0].snap.edges.length > 0 && Array.isArray(S.edges); } catch(e){ need = false; }
      if (!need) return c0.apply(this, arguments);
      var fi = S.fi, live = snapNow(), keep = S.fl.map(function(f){ return f.snap; });
      var st = (S.zones || []).filter(function(z){ return z && z.k === "stair"; });
      busy = true; runs++;
      try {
        S.fl.forEach(function(f, k){
          if (k === fi){ f.snap = live; return; }
          if (!f.snap) return;
          var o = {}; Object.keys(f.snap).forEach(function(key){ o[key] = f.snap[key]; });
          o.zones = (f.snap.zones || []).filter(function(z){ return z && z.k !== "stair"; }).concat(flClone(st));   /* 階段は、どの階でも同じ位置（flSwitch と同じ） */
          f.snap = o;
        });
        var s1 = S.fl[0].snap; S.fi = 0; load0(s1); S.fl[0].snap = null;
        return c0.apply(this, arguments);
      } finally {
        busy = false;
        S.fi = fi; S.fl.forEach(function(f, k){ f.snap = keep[k]; });
        load0(live);
      }
    };
    try { Object.keys(c0).forEach(function(k){ w[k] = c0[k]; }); } catch(e){}
    w.__c1F = true;
    return w;
  }
  function install(){ try { if (typeof calc === "function" && !calc.__c1F) window.calc = wrap(calc); } catch(e){} }
  install();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", install);
  window.addEventListener("load", install);
  window.CALC1F = { v: 1, busy: function(){ return busy; }, runs: function(){ return runs; } };
})();
