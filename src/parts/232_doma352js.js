
/* ===== CAD-352：土間を作った時に「壁で区切りますか？」と聞く =====
翔伍の決定（2026-11-18）：自動では作らない。土間の境界が同じ部屋の床
（土間ではない部分）に接している時だけ、置く操作の完了時に1回聞く。
「区切る」で境界に新設の間仕切り（普通の形・普段の間仕切りと同じ記録）を入れる。
既存ブロックは無変更。このブロックだけが足される。 */
(function(){ "use strict";
var pend352 = null;   /* {rects:[{x0,y0,x1,y1}], isNew:bool, t:時刻} */

function tut352(){ try { return !!(HB.__nbtut || (document.body && document.body.classList.contains("nbtutRun"))); } catch(e){ return false; } }

/* 点が土間の範囲（ゾーン k="doma"／床レコード fk="flDoma"）の内側かどうか */
function domaAt352(x, y){
  var zs = (typeof S !== "undefined" && S && S.zones) || [];
  for (var i = 0; i < zs.length; i++){ var z = zs[i]; if (z && z.k === "doma" && x > z.x0 + 1 && x < z.x1 - 1 && y > z.y0 + 1 && y < z.y1 - 1) return true; }
  var ts = (typeof S !== "undefined" && S && S.tatami) || [];
  for (var j = 0; j < ts.length; j++){ var r = ts[j]; if (r && r.fk === "flDoma" && x > r.x0 + 1 && x < r.x1 - 1 && y > r.y0 + 1 && y < r.y1 - 1) return true; }
  return false;
}

/* 置いた土間の四角の集まりについて、壁の無い境界（＝同じ部屋の床に接する辺）だけを返す。
   物差しは roomWalls と同じ：外周の上・既存の間仕切りの上・隣が土間の所は除く。 */
function openSegs352(rects){
  var P = pts(), N = P.length;
  var segs = (S.parts2D || []).filter(function(q){ return pState(q) !== "remove"; });
  var onPoly = function(x, y){ return P.some(function(a, i){ var c = P[(i + 1) % N]; if (Math.abs(a[0] - c[0]) < 1) return Math.abs(x - a[0]) < 1 && y >= Math.min(a[1], c[1]) - 1 && y <= Math.max(a[1], c[1]) + 1; return Math.abs(y - a[1]) < 1 && x >= Math.min(a[0], c[0]) - 1 && x <= Math.max(a[0], c[0]) + 1; }); };
  var onPart = function(x, y){ return segs.some(function(q){ return Math.abs(q.x1 - q.x2) < 1 ? (Math.abs(x - q.x1) < 1 && y >= Math.min(q.y1, q.y2) - 1 && y <= Math.max(q.y1, q.y2) + 1) : (Math.abs(y - q.y1) < 1 && x >= Math.min(q.x1, q.x2) - 1 && x <= Math.max(q.x1, q.x2) + 1); }); };
  var domaRects = ((S.zones || []).filter(function(z){ return z && z.k === "doma"; })).concat((S.tatami || []).filter(function(r){ return r && r.fk === "flDoma"; }));
  var out = [], seen = {};
  function pushRun(horiz, c, a, b){
    if (b - a < 50) return;
    var q = horiz ? {x1: a, y1: c, x2: b, y2: c} : {x1: c, y1: a, x2: c, y2: b};
    var k = q.x1 + "," + q.y1 + "," + q.x2 + "," + q.y2;
    if (seen[k]) return; seen[k] = 1; out.push(q);
  }
  function side(horiz, c, lo, hi, nx, ny){
    var brk = new Set([lo, hi]);
    P.forEach(function(a){ var v = horiz ? a[0] : a[1]; if (v > lo && v < hi) brk.add(v); });
    segs.forEach(function(q){ [[q.x1, q.y1], [q.x2, q.y2]].forEach(function(pt){ var v = horiz ? pt[0] : pt[1]; if (v > lo && v < hi) brk.add(v); }); });
    domaRects.forEach(function(z){ var spans = horiz ? (z.y0 <= c + 1 && c <= z.y1 + 1) : (z.x0 <= c + 1 && c <= z.x1 + 1); if (!spans) return; var a = horiz ? z.x0 : z.y0, b = horiz ? z.x1 : z.y1; if (a > lo && a < hi) brk.add(a); if (b > lo && b < hi) brk.add(b); });
    var B = Array.from(brk).sort(function(a, b){ return a - b; });
    var cur = null;
    for (var k = 0; k < B.length - 1; k++){
      var m = (B[k] + B[k + 1]) / 2, x = horiz ? m : c, y = horiz ? c : m, open = false;
      if (!onPoly(x, y) && !onPart(x, y) && inside([x, y], P) && !domaAt352(x + nx * 40, y + ny * 40)) open = true;
      if (open){ if (!cur) cur = [B[k], B[k + 1]]; else cur[1] = B[k + 1]; }
      else if (cur){ pushRun(horiz, c, cur[0], cur[1]); cur = null; }
    }
    if (cur) pushRun(horiz, c, cur[0], cur[1]);
  }
  rects.forEach(function(r){
    side(true, r.y0, r.x0, r.x1, 0, -1);
    side(true, r.y1, r.x0, r.x1, 0, 1);
    side(false, r.x0, r.y0, r.y1, -1, 0);
    side(false, r.x1, r.y0, r.y1, 1, 0);
  });
  return out;
}

/* 聞く画面（他のシートと同じ #modal／#mbox の作法）。答えるまで間仕切りは作らない */
function ask352(rects, isNew){
  if (tut352()) return;
  var segs;
  try { segs = openSegs352(rects); } catch(e){ return; }
  if (!segs.length) return;
  var mb = document.getElementById("mbox"), md = document.getElementById("modal");
  if (!mb || !md) return;
  mb.innerHTML = "<h3>土間ができました</h3>"
    + "<p class='hint' style='margin-top:0'>土間と部屋の境に、壁（間仕切り）を作りますか？</p>"
    + "<div class='row'><button class='btn sub' id='dwNo352' type='button'>区切らない</button>"
    + "<button class='btn pri' id='dwYes352' type='button'>壁で区切る</button></div>";
  md.hidden = false;
  document.getElementById("dwNo352").onclick = function(){ md.hidden = true; };
  document.getElementById("dwYes352").onclick = function(){
    md.hidden = true;
    pushUndo();
    S.parts2D = S.parts2D || [];
    segs.forEach(function(q){ S.parts2D.push({x1: q.x1, y1: q.y1, x2: q.x2, y2: q.y2, isNew: !!isNew}); });
    try { fixAssign(); } catch(e){}
    save(); drawPlan();
    toast("間仕切りを入れました");
  };
}

/* (1) 囲み→ゾーンの土間：enclApply の新規配置の時だけ印を付ける（編集は除外） */
if (typeof enclApply === "function" && !enclApply.__d352){
  var origApply352 = enclApply;
  var wrappedApply352 = function(type){
    var st = null;
    try {
      if (type !== "doma") pend352 = null;
      else if (typeof encl !== "undefined" && encl && encl.r && !encl.edit)
        st = {rects: [{x0: encl.r.x0, y0: encl.r.y0, x1: encl.r.x1, y1: encl.r.y1}], isNew: (typeof enclNew !== "undefined" ? !!enclNew : (typeof S !== "undefined" && S && S.mode === "zo")), t: Date.now()};
    } catch(e){}
    if (st) pend352 = st;   /* enclFinish は enclApply の内側で呼ばれるため、印は先に付ける */
    var r = origApply352.apply(this, arguments);
    if (st && pend352 === st) pend352 = null;   /* 完了に届かなかった時は印を残さない */
    return r;
  };
  wrappedApply352.__d352 = true;
  enclApply = wrappedApply352;
}

/* (2) 囲みの床適用（HB.__pushFloor 経由）：土間（flDoma）の時だけ印を付ける（編集は除外） */
if (typeof HB !== "undefined" && HB.__pushFloor && !HB.__pushFloor.__d352){
  var origPush352 = HB.__pushFloor;
  var wrappedPush352 = function(rect, fk){
    var r = origPush352.apply(this, arguments);
    try {
      if (fk !== "flDoma") pend352 = null;
      else if (rect && !(typeof encl !== "undefined" && encl && encl.edit))
        pend352 = {rects: [{x0: rect.x0, y0: rect.y0, x1: rect.x1, y1: rect.y1}], isNew: (typeof S !== "undefined" && S && S.mode === "zo"), t: Date.now()};
    } catch(e){}
    return r;
  };
  wrappedPush352.__d352 = true;
  HB.__pushFloor = wrappedPush352;
}

/* 完了の合図（enclFinish）：印があれば、置いた土間が今もある時だけ1回聞く */
if (typeof enclFinish === "function" && !enclFinish.__d352){
  var origFin352 = enclFinish;
  var wrappedFin352 = function(){
    var r = origFin352.apply(this, arguments);
    var st = pend352; pend352 = null;
    try {
      if (st && Date.now() - st.t < 30000 && st.rects.some(function(rc){ return domaAt352((rc.x0 + rc.x1) / 2, (rc.y0 + rc.y1) / 2); }))
        ask352(st.rects, st.isNew);
    } catch(e){}
    return r;
  };
  wrappedFin352.__d352 = true;
  enclFinish = wrappedFin352;
}

/* (3) 部屋タップ：土間で新しく置けたレコードがあれば、その場で聞く */
if (typeof HB !== "undefined" && HB.__ltSeg50 && !HB.__ltSeg50.__d352){
  var origLt352 = HB.__ltSeg50;
  var wrappedLt352 = function(mm){
    var before = null;
    try { before = new Set((S.tatami || []).slice()); } catch(e){}
    var r = origLt352.apply(this, arguments);
    try {
      if (r && HB.__floorArm === "flDoma" && before){
        var news = (S.tatami || []).filter(function(x){ return x && x.fk === "flDoma" && !before.has(x); });
        if (news.length) ask352(news.map(function(x){ return {x0: x.x0, y0: x.y0, x1: x.x1, y1: x.y1}; }), (typeof S !== "undefined" && S && S.mode === "zo"));
      }
    } catch(e){}
    return r;
  };
  wrappedLt352.__d352 = true;
  HB.__ltSeg50 = wrappedLt352;
}
})();
