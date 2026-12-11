
/* ================= CAD-148：家の外側に描けない =================
   本人の指示（2026-11-10）：間取りの操作では、家の輪郭の外に間仕切りを
   描けたり物を置けたりしない。外構は将来の別機能で、それまで外側は全面禁止。
   方針：外でタップ／描いても何も起きない（警告は出さない）。
   内外判定は外形ポリゴン（pts()）で行い、境界の線の上（2mm以内）は
   「上にある＝外ではない」とする（壁の上に乗る窓・建具と同じ扱い）。
   ここでは共通ヘルパー __g148 と、関数を包む形で止められる入口
   （照明の配置／点検口・設備の配置／長さチップの間仕切り・垂れ壁）を担当する。
   閉じた関数の中の入口（指描きの確定、コントローラー、編集シート、
   dsOk、placePart、部屋寸法）は build148.py が各所に同じ判定を差し込んである。
   既に外へはみ出して保存された記録は消さない（読み込み・表示・見積は
   今まで通り）。編集で内側の位置を指定すれば直して戻せる。 */
(function(){
  "use strict";
  function poly(){ try { return (typeof pts === "function" && typeof S !== "undefined" && S.edges) ? pts() : []; } catch(e){ return []; } }
  function inPt(x, y){
    var P = poly(); if (P.length < 3) return true;
    if (inside([x, y], P)) return true;
    for (var i = 0; i < P.length; i++){
      var a = P[i], c = P[(i + 1) % P.length];
      var dx = c[0] - a[0], dy = c[1] - a[1], L2 = dx * dx + dy * dy;
      var t = L2 ? ((x - a[0]) * dx + (y - a[1]) * dy) / L2 : 0;
      t = Math.max(0, Math.min(1, t));
      if (Math.hypot(x - (a[0] + dx * t), y - (a[1] + dy * t)) <= 2) return true;
    }
    return false;
  }
  function segIn(q){
    if (!q) return false;
    var L = Math.hypot(q.x2 - q.x1, q.y2 - q.y1);
    if (L < 1) return inPt(q.x1, q.y1);
    var n = Math.max(1, Math.ceil(L / 90));
    for (var i = 0; i <= n; i++){ var t = i / n; if (!inPt(q.x1 + (q.x2 - q.x1) * t, q.y1 + (q.y2 - q.y1) * t)) return false; }
    return true;
  }
  function rectIn(o){
    var e; try { e = tkExt(o); } catch(err){ return inPt(o.x, o.y); }
    var hx = e[0], hy = e[1];
    return inPt(o.x, o.y) && inPt(o.x - hx, o.y - hy) && inPt(o.x + hx, o.y - hy) && inPt(o.x - hx, o.y + hy) && inPt(o.x + hx, o.y + hy);
  }
  HB.__g148 = { in: inPt, seg: segIn, rect: rectIn };
  /* 軸平行な線分を外形ポリゴンで切り、内側の断片のうち最長の物を返す。
     全部が外なら null（呼び出し側は何も置かずに終わる）。 */
  window.clipSeg148 = function(q){
    if (!q) return null;
    var P = poly(); if (P.length < 3) return q;
    var horiz = Math.abs(q.y1 - q.y2) < 1, vert = Math.abs(q.x1 - q.x2) < 1;
    if (!horiz && !vert) return segIn(q) ? q : null;
    var lo = horiz ? Math.min(q.x1, q.x2) : Math.min(q.y1, q.y2), hi = horiz ? Math.max(q.x1, q.x2) : Math.max(q.y1, q.y2), fixed = horiz ? q.y1 : q.x1;
    var cuts = {}; cuts[lo] = 1; cuts[hi] = 1;
    P.forEach(function(a, i){
      var c = P[(i + 1) % P.length];
      if (horiz){ if (Math.abs(a[0] - c[0]) < 1){ var x = a[0]; if (x > lo + 1 && x < hi - 1 && fixed >= Math.min(a[1], c[1]) - 1 && fixed <= Math.max(a[1], c[1]) + 1) cuts[x] = 1; } }
      else { if (Math.abs(a[1] - c[1]) < 1){ var y = a[1]; if (y > lo + 1 && y < hi - 1 && fixed >= Math.min(a[0], c[0]) - 1 && fixed <= Math.max(a[0], c[0]) + 1) cuts[y] = 1; } }
    });
    var B = Object.keys(cuts).map(Number).sort(function(a, b){ return a - b; }), frags = [];
    for (var k = 0; k < B.length - 1; k++){
      if (B[k + 1] - B[k] < 1) continue;
      var m = (B[k] + B[k + 1]) / 2;
      if (inPt(horiz ? m : fixed, horiz ? fixed : m)) frags.push(horiz ? {x1: B[k], y1: fixed, x2: B[k + 1], y2: fixed} : {x1: fixed, y1: B[k], x2: fixed, y2: B[k + 1]});
    }
    if (!frags.length) return null;
    frags.sort(function(a, b){ return Math.hypot(b.x2 - b.x1, b.y2 - b.y1) - Math.hypot(a.x2 - a.x1, a.y2 - a.y1); });
    return frags[0];
  };
  /* 照明の配置：外のタップでは置かない（選ぶシートも開かない）。
     置いてある物のタップ（選び直し）は従来通り通す。 */
  /* 旧 ltPlanClick ラッパー（別名 lp0）は段階1で blk02 の統合 ltPlanClick へ畳み込み済み（段2）。
     判定はこの IIFE の局所 inPt を使うため、判定文そのままを HB 内部専用の段として登録だけ残す
     （当たれば true、例外は判定の try が飲んで false＝元の try/catch＋尾呼び出しと一致。
     registry の94種には含めない）。 */
  if (typeof ltPlanClick === "function"){
    HB.__ltSeg69 = function(mm){
      try { if (typeof ltTool !== "undefined" && ltTool && ltNear(mm) < 0 && !inPt(mm[0], mm[1])) return true; } catch(e){}
      return false;
    };
  }
  /* 点検口・設備（その他）の配置：外のタップでは置かない。
     置けた物でも、四隅が外に出る物は取り除く（ずらし配置の暴走対策）。 */
  if (typeof addTenken === "function"){
    /* CAD-154 (N4): タップ点が外形の外でも 455mm 以内（壁の帯など）なら、
       いちばん近い外形線の点へ寄せてから置く（壁際タップで黙って置けない解消）。
       455mm より遠い外は従来通り何もしない（外側禁止は本人の確定ルール）。 */
    function nearIn154(x, y){
      if (inPt(x, y)) return [x, y];
      var P = poly(); if (P.length < 3) return null;
      var best = null;
      for (var i = 0; i < P.length; i++){
        var a = P[i], c = P[(i + 1) % P.length];
        var dx = c[0] - a[0], dy = c[1] - a[1], L2 = dx * dx + dy * dy;
        var t = L2 ? ((x - a[0]) * dx + (y - a[1]) * dy) / L2 : 0;
        t = Math.max(0, Math.min(1, t));
        var px = a[0] + dx * t, py = a[1] + dy * t, d = Math.hypot(x - px, y - py);
        if (!best || d < best.d) best = {d: d, p: [px, py]};
      }
      return (best && best.d <= 455) ? best.p : null;
    }
    /* CAD-154 (N4): 置けた物の角が外（L字の凹みなど）に出る時は、内側へ少しずつ
       ずらして置ける位置を探す。見つからなければ従来通り取り除く。 */
    function slideIn154(o){
      if (rectIn(o)) return true;
      var e; try { e = tkExt(o); } catch(err){ return false; }
      var hx = e[0], hy = e[1], x0 = o.x, y0 = o.y, cand = [];
      try { var b = bbox(); cand.push([Math.max(b.x0 + hx, Math.min(b.x1 - hx, x0)), Math.max(b.y0 + hy, Math.min(b.y1 - hy, y0))]); } catch(err){}
      var R = Math.max(hx, hy) + 135;
      for (var d = 45; d <= R; d += 45) cand.push([x0 + d, y0], [x0 - d, y0], [x0, y0 + d], [x0, y0 - d], [x0 + d, y0 + d], [x0 - d, y0 + d], [x0 + d, y0 - d], [x0 - d, y0 - d]);
      for (var i = 0; i < cand.length; i++){ o.x = cand[i][0]; o.y = cand[i][1]; if (rectIn(o)) return true; }
      o.x = x0; o.y = y0; return false;
    }
    /* 旧 addTenken ラッパー（別名 at0）は段階1で blk02 の統合 addTenken へ畳み込み済み。
       前段・後段はこの IIFE の局所（inPt／nearIn154／rectIn／slideIn154）を使うため、実体は HB 内部専用の口として登録だけ残す（registry の94種には含めない）。
       __atPre69：HB.__putAt の書き換え（外でも455mm以内なら壁際へ寄せる）。寄せられなければ false を返し、統合側が配置自体を止める（元の早期 return と同じ位置＝本体を呼ぶ直前）。例外は元の try が飲んで true（続行）。
       __atPost69：置けた物の四隅の検査（対の後段）。ずらして置ければ save／drawPlan、置けなければ取り除く。引数 n0 は本体前の tenken 件数。 */
    HB.__atPre69 = function(){
      try { if (HB.__putAt && !inPt(HB.__putAt[0], HB.__putAt[1])){
        var np154 = nearIn154(HB.__putAt[0], HB.__putAt[1]);
        if (!np154) return false;
        HB.__putAt = [Math.round(np154[0] / 5) * 5, Math.round(np154[1] / 5) * 5];
      } } catch(e){}
      return true;
    };
    HB.__atPost69 = function(n0){
      try {
        var T = S.tenken || [];
        if (T.length > n0 && !rectIn(T[T.length - 1])){
          if (slideIn154(T[T.length - 1])){ save(); drawPlan(); }
          else {
            T.splice(T.length - 1, 1);
            if (typeof sel !== "undefined" && sel && sel.t === "k") sel = null;
            save(); drawPlan();
          }
        }
      } catch(e){}
    };  }
  /* 長さチップの間仕切り・垂れ壁：外に出る物は置かない */
  function guardLast(getArr, tname){
    return function(orig){
      return function(){
        var A0 = getArr(), n0 = A0 ? A0.length : 0;
        var r = orig.apply(null, arguments);
        try {
          var A = getArr();
          if (A && A.length > n0 && !segIn(A[A.length - 1])){
            A.splice(A.length - 1, 1);
            if (typeof sel !== "undefined" && sel && sel.t === tname) sel = null;
            save(); drawPlan();
          }
        } catch(e){}
        return r;
      };
    };
  }
  if (typeof addStdPart === "function") addStdPart = guardLast(function(){ return S.parts2D; }, "p")(addStdPart);
  if (typeof addStdPartFree === "function") addStdPartFree = guardLast(function(){ return S.parts2D; }, "p")(addStdPartFree);
  if (typeof addStdTare === "function") addStdTare = guardLast(function(){ return S.tare; }, "r")(addStdTare);
})();
