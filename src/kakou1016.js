// @block kakou1016
/* 加工図（手刻み）kakou.js を、アプリが開いてから後で読み込む（CAD-1016 の読み込み口。CAD-1091 で入れ直す）
   翔伍 12/14「（継手は）作ってって一回お願いしたことあるよ」「それはどこで見るの今、アプリ」
   → 調べたら、kakou.js（図面集の K-01「刻みの一覧（手刻み）」）は置き場にあるのに、アプリの中に「読み込む所」が無く、
     図面集に K-01 が出ていなかった（window.KAKOU が無いと K-01 は一覧に入らない）。
   ・開いて少したってから読む（本体の立ち上がりを遅くしない）。読めなかった時は、少し待って何回か読み直す。
   ・一度読むと sw.js が端末にしまうので、電波の無い現場でも使える。 */
(function(){
  "use strict";
  if (window.__kakou1016) return;
  /* CAD-1199：階段の加工図 kaidan.js（K-03〜 回り階段の柱の欠き・回りの段板）も、同じ口で後から読み込む */
  var F = [["kakou.js", function(){ return !!window.KAKOU; }], ["kaidan.js", function(){ return !!window.KAIDAN; }]], st = F.map(function(){ return { tries: 0, busy: false }; });
  function one(i){
    var q = st[i]; if (F[i][1]() || q.busy || q.tries >= 5) return;
    q.busy = true; q.tries++;
    var s = document.createElement("script"); s.src = F[i][0]; s.async = true;
    s.onload = function(){ q.busy = false; };
    s.onerror = function(){ q.busy = false; try { s.parentNode.removeChild(s); } catch(e){} setTimeout(function(){ one(i); }, 12000); };
    document.head.appendChild(s);
  }
  function load(){ F.forEach(function(_, i){ one(i); }); }
  window.__kakou1016 = load;   /* 図面集を開く時などに、まだなら読み直せるように */
  if (document.readyState === "complete") setTimeout(load, 1200);
  else window.addEventListener("load", function(){ setTimeout(load, 1200); });
})();
