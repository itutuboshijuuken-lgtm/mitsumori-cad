
/* ===== CAD-734（Opus）：浴室の入口（ユニットバスのドア）を、新しい画面（平面図の帯・立体の帯）から直す。
   データは今のまま：浴室の部屋（S.zones の k:"ub"）の door = {side 0上 1右 2下 3左, pos 辺の端からの中心, type ore/hiki/hiraki, w 幅（無い時は形の標準）}。
   見積は今までどおり形（type）で拾う。幅は図面と立体に効く ===== */
(function(){
  "use strict";
  if (window.UBD734) return;
  var TY = { ore: ["折れ戸", 800], hiki: ["引き戸", 800], hiraki: ["開き戸", 700] }, SD = ["上の辺", "右の辺", "下の辺", "左の辺"], STEP = 100;
  function rect(z){ return { x0: Math.min(z.x0, z.x1), y0: Math.min(z.y0, z.y1), x1: Math.max(z.x0, z.x1), y1: Math.max(z.y0, z.y1) }; }
  function lenOf(z, side){ var r = rect(z); return (side === 0 || side === 2) ? r.x1 - r.x0 : r.y1 - r.y0; }
  function wOf(d){ return d.w > 0 ? d.w : (TY[d.type] || TY.ore)[1]; }
  function fix(z){ var d = z.door; if (!d) return; var L = lenOf(z, d.side | 0), w = Math.min(wOf(d), Math.max(300, L)); d.pos = Math.round(Math.max(w / 2, Math.min(L - w / 2, d.pos == null ? L / 2 : d.pos))); }
  function zoneOf(o){
    var Z = (typeof S !== "undefined" && S && S.zones) || [], i, z;
    if (o && o.fid) for (i = 0; i < Z.length; i++){ z = Z[i]; if (z && z.k === "ub" && z.fid === o.fid) return z; }
    if (o && typeof o.x === "number") for (i = 0; i < Z.length; i++){ z = Z[i]; if (!z || z.k !== "ub") continue; var r = rect(z); if (o.x >= r.x0 - 50 && o.x <= r.x1 + 50 && o.y >= r.y0 - 50 && o.y <= r.y1 + 50) return z; }
    return null;
  }
  function zoneById(id){
    var Z = (typeof S !== "undefined" && S && S.zones) || [], m = /^zones#(\d+)$/.exec(id); if (m) return (Z[+m[1]] && Z[+m[1]].k === "ub") ? Z[+m[1]] : null;
    for (var i = 0; i < Z.length; i++){ var z = Z[i]; if (z && z.k === "ub" && (z.nid === id || z.id === id)) return z; }
    return null;
  }
  /* CAD-745：入口の辺に壁があるか（立体は壁に開口として入れるので、壁の無い辺だと出ない） */
  function onWall(z){
    var d = z && z.door; if (!d) return true;
    try {
      var r = rect(z), sd = d.side | 0, hz = sd === 0 || sd === 2, L = lenOf(z, sd), w = Math.min(wOf(d), Math.max(300, L)), pos = d.pos == null ? L / 2 : d.pos;
      var c = sd === 0 ? [r.x0 + pos, r.y0] : sd === 2 ? [r.x0 + pos, r.y1] : sd === 3 ? [r.x0, r.y0 + pos] : [r.x1, r.y0 + pos];
      var md = window.MADO && MADO.read(); if (!md || !md.walls) return true;
      return md.walls.some(function(q){ if (q.form && q.form !== "full") return false; if (Math.abs(hz ? q.uy : q.ux) > .02) return false; var dx = c[0] - q.a[0], dy = c[1] - q.a[1], s2 = dx * q.ux + dy * q.uy; return Math.abs(dx * q.uy - dy * q.ux) <= 90 && s2 - w / 2 >= 20 && s2 + w / 2 <= q.len - 20; });
    } catch(e){ return true; }
  }
  function label(z){ var d = z && z.door; return d ? "浴室の入口：" + (TY[d.type] || TY.ore)[0] + "・" + SD[d.side | 0] + "・幅" + Math.round(Math.min(wOf(d), lenOf(z, d.side | 0))) + (onWall(z) ? "" : "<span style='display:block;color:#B91C1C;font-size:12px'>この辺のその位置には壁が無い（または壁の端にかかる）ので、立体には出ません。［辺を替える］か［ずらす］で壁のある所へ</span>") : "浴室の入口：まだ付いていません"; }
  function ch(z, fn, again){ try { if (typeof pushUndo === "function") pushUndo(); fn(); fix(z); if (typeof save === "function") save(); } catch(e){ try { console.warn("CAD-734", e); } catch(x){} } try { if (window.RITTAI && RITTAI.sync) RITTAI.sync(); } catch(e){} if (again) again(); }
  function say(t){ try { toast(t); } catch(e){} }
  function acts(z, again){
    var d = z.door, A = [];
    if (!d){ A.push(["入口を付ける", function(){ ch(z, function(){ z.door = { side: 0, pos: null, type: "ore" }; }, again); }]); return A; }
    Object.keys(TY).forEach(function(k){ A.push([(d.type === k ? "● " : "") + TY[k][0], function(){ ch(z, function(){ d.type = k; delete d.w; }, again); }]); });
    var hz = (d.side | 0) === 0 || (d.side | 0) === 2;
    A.push([(hz ? "◀" : "▲") + " ずらす", function(){ ch(z, function(){ d.pos = (d.pos || 0) - STEP; }, again); }]);
    A.push(["ずらす " + (hz ? "▶" : "▼"), function(){ ch(z, function(){ d.pos = (d.pos || 0) + STEP; }, again); }]);
    A.push(["辺を替える", function(){ ch(z, function(){ d.side = ((d.side | 0) + 1) % 4; d.pos = null; }, again); }]);
    A.push(["幅", function(){
      if (typeof openPad !== "function") return;
      openPad({ title: "浴室の入口の幅", sub: "600〜1200mm（今は " + Math.round(wOf(d)) + "）。空のまま決定で、形の標準（" + (TY[d.type] || TY.ore)[1] + "）に戻ります", unit: "mm", value: d.w || "", done: function(v){
        var L = lenOf(z, d.side | 0);
        if (v && (v < 600 || v > 1200)){ say("幅は600〜1200mmで入れてください（浴室の入口として使える幅のため）"); return; }
        if (v && v > L - 40){ say("その辺は " + Math.round(L) + "mmしかないので、幅" + v + "は入りません"); return; }
        ch(z, function(){ if (v) d.w = Math.round(v); else delete d.w; }, again);
      } });
    }]);
    A.push(["入口を消す", function(){ ch(z, function(){ delete z.door; }, again); }, 1]);
    return A;
  }
  window.UBD734 = { v: 1, zoneOf: zoneOf, zoneById: zoneById, label: label, acts: acts };
})();
