
/* CAD-765（Fable）：構造の見直し ①耐力壁。
   四分割法（平12建告1352号）が不合格の時に、どの階の・どの面が・どれだけ足りないか・どう直すかを「見積の前のチェック」に出す。
   自動の置き方の直し（帯で面材の上に筋交いを重ねる）は wallSegs406core の中。ここは、それでも足りない時の知らせだけ。
   数は耐力壁の正本（wallSegs406）から取る。保存する物は無い。 */
(function(){
  if (window.FAB765) return;
  function chk765(){
    var out = [];
    try {
      if (typeof S === "undefined" || S.mode !== "zo" || typeof wallSegs406 !== "function") return out;
      var two = false; try { two = !!roof().two; } catch(e){}
      [1, 2].forEach(function(fl){
        if (fl === 2 && !two) return;
        var WS = wallSegs406(fl); if (!WS || !WS.q) return;
        ["x", "y"].forEach(function(d){
          var Q = WS.q[d]; if (!Q || Q.ok) return;
          var weak = Q.r0 <= Q.r1 ? 0 : 1, hw = weak ? Q.h1 : Q.h0, hs = weak ? Q.h0 : Q.h1, rw = weak ? Q.r1 : Q.r0;
          /* 合格まであと何cm：①弱い側の充足率が1を超える ②弱い側÷強い側が0.5以上 の、少なくて済む方 */
          var rqW = Q.req0 != null ? (weak ? Q.req1 : Q.req0) : Q.sideReq;   /* CAD-1216：斜めの外壁がある階は、帯ごとの必要量 */
          var def = Math.max(0, Math.min(rqW - hw, 0.5 * hs - hw)) + 0.5;
          var f = S.tr === "menzai" ? WALLF406.menzaiKata : (S.suji === "tasuki" ? 4.0 : 2.0), n = Math.max(1, Math.ceil(def * 10 / f / 910 - 1e-9));
          var nm = d === "x" ? ["上", "下"] : ["左", "右"];
          var b = null; try { b = withFloor416(fl, function(){ return bbox(); }); } catch(e){}
          var p = null; if (b){ var c = weak ? Q.hi - Q.q4 / 2 : Q.lo + Q.q4 / 2; p = d === "x" ? [b.x0 + b.w / 2, c] : [c, b.y0 + b.h / 2]; }
          out.push({lv: 2, t: "耐力壁のつり合い（四分割法）が不合格：" + (two ? fl + "階の" : "") + "「" + nm[weak] + "の面」の壁が足りません（端から1/4の中の充足率 " + (Math.round(rw * 100) / 100).toFixed(2) + "）。この面に、窓・ドアの無い壁（幅910）をあと " + n + " か所作ると合格します（窓を小さくする・窓の位置をずらす）", p: p, k765: {fl: fl, d: d, weak: weak, n: n}});
        });
      });
    } catch(e){}
    return out;
  }
  try {
    var prev = HB.__kozoChk480;
    HB.__kozoChk480 = function(){ var out = []; try { out = prev ? (prev() || []) : []; } catch(e){ out = []; } try { chk765().forEach(function(o){ out.push(o); }); } catch(e){} return out; };
  } catch(e){}
  window.FAB765 = {chk: chk765, ver: 1};
})();
