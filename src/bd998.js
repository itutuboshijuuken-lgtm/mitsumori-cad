// @block bd998
/* CAD-998（翔伍 12/08「新築の壁のボードは、床から桁の下＋30まで届く一番短い定尺。6尺で継ぐのはやめる」）
   ・壁のボードの長さ＝床から「桁（2階建の1階は胴差）の下＋30」まで届く、いちばん短い定尺（3×8＝2420／3×9＝2730／3×10＝3030）
   ・桁の下＝天井高＋ふところ（ふところは最低40）。骨組みの立体（kt980 の zb）・見積の柱の長さと同じ決まり。2階建の2階は ch2・fuko2
   ・3,030でも届かない時（天井が高い・ふところが深い）は 3×10＋足りない分を3×6から切って継ぎ足す（short）
   ・リフォームは天井まで（今まで通り：天井高≦2420なら3×8、それより高ければ3×9）
   見積（壁のボードの大きさ・枚数）と、歩く立体の工程のつまみ［ボード］の継ぎ目が、ここの同じ答えを使う */
(function(){
  var STD = [2420, 2730, 3030], NM = {1820: 6, 2420: 8, 2730: 9, 3030: 10};
  var nv = function(v, d){ v = +v; return isFinite(v) && v > 0 ? v : d; };
  function top2(f){ return f === 2 && S.floors === 2 && S.mode !== "rf"; }
  /* 床からボードの上の端まで（mm）。ch を渡した時はその天井高で（立体の今の階） */
  function need(f, ch){
    var t2 = top2(f), c = +ch > 0 ? +ch : t2 ? nv(S.ch2, nv(S.ch, 2400)) : nv(S.ch, 2400);
    if (S.mode === "rf") return c;
    var fk = t2 ? (S.fuko2 != null ? +S.fuko2 : nv(S.fuko, 100)) : nv(S.fuko, 100);
    return c + Math.max(+fk || 0, 40) + 30;
  }
  function len(f, ch){
    var n = need(f, ch);
    if (S.mode === "rf") return n <= 2420 ? 2420 : 2730;
    for (var i = 0; i < STD.length; i++) if (STD[i] >= n) return STD[i];
    return 3030;
  }
  window.BD998 = {
    STD: STD, need: need, len: len,
    short: function(f, ch){ return S.mode !== "rf" && need(f, ch) > 3030 ? Math.round(need(f, ch) - 3030) : 0; },   /* 3×10でも足りない長さ（mm） */
    nm: function(L){ return "3×" + (NM[L] || Math.round(L / 303)); },
    what: function(f){ return f === 2 || S.floors !== 2 ? "桁" : "胴差"; }
  };
})();
