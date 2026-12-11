
/* ===== CAD-397：部屋が合体したら、旧い部屋の床レコードの rm 印を外す =====
   診断 diag-floor-sheet-2026-11-19 の主案（翔伍の実機動画 2026-11-19）。
   rm 印は「部屋タップで決めた範囲＝その部屋の決め直しで置き換えてよい」の印。
   畳コーナーや玄関土間は、作る時点では独立した部屋として作られ、部屋タップで
   決めると rm 印が付く。その後、間仕切りを消して大部屋に取り込むと、見た目も
   役割も「置いた範囲」なのに rm 印のまま残り、保護（CAD-383）から外れて、
   部屋全体への適用で畳・土間まで上書きされていた。
   合体の瞬間に、旧い部屋の範囲だったレコードの rm を外して「置いた範囲」に
   そろえる。合体の判定は「操作の前は別々の部屋だった2つが、操作の後に同じ
   部屋になっているか」。部屋の中の仕切り（両側が同じ部屋）や、片側だけの
   部屋では外れない。入口は間仕切り削除の唯一の入口 delPart と、部屋の壁の
   作り直し enclRoomApply。見積は rm を読まないため、金額は変わらない。 */
(function(){
  "use strict";
  function roomList397(){
    try { return roomsCalc().rooms.map(function(r){ return {cid: r.cid, p: [r.p[0], r.p[1]]}; }); }
    catch(e){ return []; }
  }
  function recRoomCid397(rec){
    var pts = [[0.5, 0.5], [0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]];
    for (var i = 0; i < pts.length; i++){
      var r = null;
      try { r = roomAt(rec.x0 + (rec.x1 - rec.x0) * pts[i][0], rec.y0 + (rec.y1 - rec.y0) * pts[i][1]); } catch(e){}
      if (r) return r.cid;
    }
    return null;
  }
  function snap397(){
    var snap = {rooms: roomList397(), recCid: new Map()};
    (S.tatami || []).forEach(function(rec){
      if (!rec || !rec.rm) return;
      var cid = recRoomCid397(rec);
      if (cid != null) snap.recCid.set(rec, cid);
    });
    return snap;
  }
  function apply397(snap){
    if (!snap || !snap.rooms.length || !snap.recCid.size) return;
    var afterCid = {};
    snap.rooms.forEach(function(o){
      var r = null; try { r = roomAt(o.p[0], o.p[1]); } catch(e){}
      afterCid[o.cid] = r ? r.cid : null;
    });
    var merged = {};
    snap.rooms.forEach(function(o){
      if (afterCid[o.cid] == null) return;
      snap.rooms.forEach(function(o2){
        if (o2.cid !== o.cid && afterCid[o2.cid] === afterCid[o.cid]) merged[o.cid] = 1;
      });
    });
    if (!Object.keys(merged).length) return;
    var changed = false;
    snap.recCid.forEach(function(cid, rec){
      if (merged[cid] && rec.rm){ delete rec.rm; changed = true; }
    });
    if (changed){ try { save(); } catch(e){} }
  }
  function wrap397(fn){
    var w = function(){
      var snap = null; try { snap = snap397(); } catch(e){}
      var r = fn.apply(this, arguments);
      try { apply397(snap); } catch(e){}
      return r;
    };
    w.__d397 = true;
    return w;
  }
  try { if (typeof delPart === "function" && !delPart.__d397) delPart = wrap397(delPart); } catch(e){}
  try { if (typeof enclRoomApply === "function" && !enclRoomApply.__d397) enclRoomApply = wrap397(enclRoomApply); } catch(e){}
})();
