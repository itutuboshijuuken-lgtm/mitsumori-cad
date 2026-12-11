// @block fxfix1071
/* ===== CAD-1071（翔伍 12/11「空中にスイッチがある。ありえない」）=====
   扉・窓の種類や大きさが変わった時（片引き戸→引違い戸、カタログで大きさが変わった、読み込み など）に、
   その壁のスイッチ・コンセントなどがドア・窓の開口（引き戸の戸袋・扉の走る面も）にかかっていたら、
   いちばん近い横の壁へ自動で動かして、何をどこへ動かしたかを知らせる。
   ・置けるかどうかの決まりは、置く・動かす時と同じ物（451 の blockWhy＝window.FXCLASH734.why）を使う
   ・動かすのは「点の物」（スイッチ・コンセント・照明のスイッチ・紙巻器など）。長い物（手すりなど）は動かさずに知らせる
   ・シート（カタログなど）を開いている間と、指が触れている間は見ない（試しに見せている途中で動かさない）
   ・扉の形が変わってから1.2秒たって、落ち着いてから見る。開いた時に前からかかっていた物も同じように直す */
(function(){
  var FIN = /^(accent|board|tile|eco|shikkui|waist|demo|under)$/;
  var last = "", changedAt = 0, done = "", down = false;
  document.addEventListener("pointerdown", function(){ down = true; }, true);
  document.addEventListener("pointerup", function(){ down = false; changedAt = Date.now(); }, true);
  document.addEventListener("pointercancel", function(){ down = false; }, true);
  function sig(){
    try {
      if (typeof S === "undefined" || !S) return "";
      var a = (S.sashes || []).map(function(s){ var h = s.host || {}; return [s.cat, s.name, s.w, s.h, s.pos, s.flip, h.t, h.i, s.drawn ? 1 : 0, s.tob581, s.frame].join(","); });
      var b = (S.fx || []).map(function(f){ return [f.k, f.w, f.u, f.z, f.sd, f.len].join(","); });
      return (S.genba || "") + "|" + (S.fi || 0) + "|" + a.join(";") + "|" + b.join(";");
    } catch(e){ return ""; }
  }
  function busy(){
    if (down) return true;
    var m = document.getElementById("modal"); if (m && !m.hidden) return true;
    return false;
  }
  function fxName(t){ try { return (typeof FK !== "undefined" && FK[t.kind]) ? FK[t.kind][0] : (t.kind || "物"); } catch(e){ return "物"; } }
  function saName(t){ return String(t.name || t.kind || "ドア・窓"); }
  function say(t){ try { if (typeof toast === "function") toast(t); } catch(e){} }
  function run(){
    var M = window.MADO, F = window.FXCLASH734; if (!M || !F || typeof M.read !== "function") return;
    var r; try { r = M.read(); } catch(e){ return; } if (!r || !r.things) return;
    var walls = {}; (r.walls || []).forEach(function(w){ if (w && w.id) walls[w.id] = w; });
    var sas = r.things.filter(function(t){ return t.list === "sashes" && t.wall && t.drawn && t.u != null; });
    var cmds = [], msgs = [], warn = [];
    r.things.forEach(function(t){
      if (t.list !== "fx" || !t.wall || t.u == null || !t.id) return;
      if (FIN.test(String(t.kind || ""))) return;
      var on = sas.filter(function(sa){ return sa.wall === t.wall; }); if (!on.length) return;
      var hit = on.filter(function(sa){ return F.why(t, sa); })[0]; if (!hit) return;
      if ((+t.len || 0) > 0){ warn.push(fxName(t) + "が「" + saName(hit) + "」にかかっています。横の壁へ動かしてください"); return; }
      var L = walls[t.wall] ? +walls[t.wall].len || 0 : 0, u0 = +t.u, best = null;
      /* 元の位置から近い順に、壁の上を10mmずつ探す（壁の端から60。片引き戸の戸袋で、扉の走らない面なら付けられる＝同じ決まり） */
      var lo = 60, hi = L ? L - 60 : u0 + 3000;
      for (var d = 10; d <= 4000 && best == null; d += 10){
        [u0 - d, u0 + d].forEach(function(u){
          if (best != null || u < lo || u > hi) return;
          var c = Object.assign({}, t, { u: u });
          if (!on.some(function(x){ return F.why(c, x); })) best = u;
        });
      }
      if (best == null){ warn.push(fxName(t) + "が「" + saName(hit) + "」にかかっています（横に付けられる壁がありません）"); return; }
      cmds.push({ op: "set", id: t.id, u: Math.round(best) });
      msgs.push(fxName(t));
    });
    if (cmds.length){
      var w; try { w = M.write(cmds); } catch(e){ w = null; }
      if (w && w.ok){
        try { if (typeof M.refresh === "function") M.refresh(); } catch(e){}
        try { if (window.RITTAI && RITTAI.sync) RITTAI.sync(); } catch(e){}
        say(msgs.join("・") + "がドア・窓の開口にかかっていたので、すぐ横の壁へ動かしました（宙に浮かないように）");
      } else warn.push(msgs.join("・") + "がドア・窓の開口にかかっています。横の壁へ動かしてください");
    }
    if (warn.length) say("⚠ " + warn[0]);
  }
  setInterval(function(){
    var s = sig(); if (!s) return;
    if (s !== last){ last = s; changedAt = Date.now(); return; }
    if (s === done || busy() || Date.now() - changedAt < 1200) return;
    done = s; try { run(); } catch(e){ try { console.warn("CAD-1071", e); } catch(x){} }
    done = sig(); last = done;   /* 動かした後の形を「見た」にする（同じ物を何度も見ない） */
  }, 400);
  window.FXFIX1071 = { run: run };
})();
