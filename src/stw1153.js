// @block stw1153
/* ---------- CAD-1153（翔伍 12/15「どちらかはったら両方でお願いします」）：階段の吹き抜けの壁は1枚の壁。
   1階・2階のどちらかで、吹き抜けの壁の面に「面ぜんぶ」の仕上げ（アクセント・カタログの壁紙・タイルなど＝S.fx の accent）を貼ったら（外したら）、
   もう片方の階の同じ壁の面にも同じ物を貼る（外す）。平面図・立体・続けて貼る・色だけ選ぶ、どこから貼っても同じ（KAKU2.acc829 を通る物は全部）。
   ・吹き抜けの壁：階段の箱（1階＝その階の階段・上の階へ抜ける、2階＝下の階の階段・下の階へ抜ける）のふちにあって、箱の側を向いた面。
     決まりは立体の CAD-1152（holeSnap1151：穴＝箱から 60 内側、面が穴のふちの 160 外〜40 内、辺と 100 以上重なる）と同じ
   ・もう片方の階：同じ所（60 以内）にある壁の、箱の側の面。そこに壁が無い時（片方だけ壁・下り口など）は何もしない
   ・一部分（腰・キッチンの前・四角）の貼り方は、その階の高さの中だけなので写さない
   ・階の入れ替えは flSwitch のデータの入れ替えと同じ順（画面は切り替えない。途中で保存されても形はくずれない）。入れ替えている間の「戻す」の控えは取らない
   ・戻すで両方の階が戻る（戻すの控えに、ほかの階の S.fx も入れた：undoSnap の of） ---------- */
(function(){
  "use strict";
  var BUSY = false;
  function fin(v){ return typeof v === "number" && isFinite(v); }
  function S_(){ return (typeof S !== "undefined" && S) ? S : null; }
  function isStair(o){ return !!o && o.k === "stair" && o.state !== "remove" && fin(+o.x) && fin(+o.y); }
  function boxOf(o){   /* 階段の箱（平面図と同じ：上・下向きは 幅×長さ、左・右向きは 長さ×幅） */
    var w = +o.w > 0 ? +o.w : 910, d = +o.d > 0 ? +o.d : 2730, v = (o.dir === "e" || o.dir === "w"), hx = (v ? d : w) / 2, hy = (v ? w : d) / 2;
    return [+o.x - hx, +o.y - hy, +o.x + hx, +o.y + hy];
  }
  function wells(s){   /* 今の階の吹き抜け：[{ b: 箱, to: 写す先の階 }] */
    var fi = s.fi || 0, fl = Array.isArray(s.fl) ? s.fl : [], out = [];
    if (fl[fi + 1] && fl[fi + 1].snap) (s.tenken || []).filter(isStair).forEach(function(o){ out.push({ b: boxOf(o), to: fi + 1 }); });
    var lo = fl[fi - 1] && fl[fi - 1].snap; if (lo) (lo.tenken || []).filter(isStair).forEach(function(o){ out.push({ b: boxOf(o), to: fi - 1 }); });
    return out;
  }
  function segD(p, a, b){ var dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, t = L2 > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)) : 0; return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); }
  function wallAt(p, lim){   /* p に一番近い壁（芯から lim 以内）。今の S（入れ替え中なら入れ替えた階）で読む */
    var R = null; try { R = MADO.read(); } catch(e){ R = null; } if (!R || !R.ok) return null;
    var best = null;
    (R.walls || []).forEach(function(w){ if (!w || !w.id || w.t === "z" || w.state === "remove" || w.form === "open" || !(w.len > 1) || !(w.th > 0)) return; var d = segD(p, w.a, w.b); if (d <= lim && (!best || d < best.d)) best = { w: w, d: d }; });
    return best ? best.w : null;
  }
  function sideOf(w, p){ return ((p[0] - w.a[0]) * (-w.uy) + (p[1] - w.a[1]) * w.ux) >= 0 ? 1 : -1; }
  function faces(w, sd, b){   /* その面（sd）が箱 b の吹き抜けに向いているか（CAD-1152 の holeSnap1151 と同じ決まり） */
    var hb = [b[0] + 60, b[1] + 60, b[2] - 60, b[3] - 60], f, c, dd, n;
    if (Math.abs(w.uy) < .02){ n = sd * w.ux; f = w.a[1] + n * w.th / 2; c = n > 0 ? hb[1] : hb[3]; dd = (f - c) * n; if (dd < -160 || dd > 40) return false; return Math.min(hb[2], Math.max(w.a[0], w.b[0])) - Math.max(hb[0], Math.min(w.a[0], w.b[0])) >= 100; }
    if (Math.abs(w.ux) < .02){ n = -sd * w.uy; f = w.a[0] + n * w.th / 2; c = n > 0 ? hb[0] : hb[2]; dd = (f - c) * n; if (dd < -160 || dd > 40) return false; return Math.min(hb[3], Math.max(w.a[1], w.b[1])) - Math.max(hb[1], Math.min(w.a[1], w.b[1])) >= 100; }
    return false;
  }
  function onFloor(to, fn){   /* 画面は切り替えずに、データだけ to の階にして fn を呼ぶ（flSwitch のデータの入れ替えと同じ順）。入れ替えている間は「戻す」の控えを取らない */
    var s = S_(), cur = s.fi || 0; if (to === cur || !s.fl[to] || !s.fl[to].snap) return null;
    var pu = window.pushUndo, out = null;
    s.fl[cur].snap = flSnap(); var snap = s.fl[to].snap; s.fi = to; flLoad(snap); s.fl[to].snap = null;
    try { window.pushUndo = function(){}; out = fn(); }
    catch(e){ try { console.warn("CAD-1153 もう片方の階", e); } catch(x){} }
    finally { window.pushUndo = pu; s.fl[to].snap = flSnap(); s.fi = cur; var back = s.fl[cur].snap; flLoad(back); s.fl[cur].snap = null; }
    return out;
  }
  function clone(o){ return o == null ? o : JSON.parse(JSON.stringify(o)); }
  function mirror(p, pat, r, orig){   /* 貼った（外した）面が吹き抜けの壁なら、もう片方の階にも同じ物を */
    var s = S_(); if (!s || !Array.isArray(s.fl) || s.fl.length < 2 || typeof flSnap !== "function" || typeof flLoad !== "function") return;
    try { if (window.__gk208 && window.__gk208.mode === "M") return; } catch(e){}   /* 既存の図面を直している間は写さない */
    var W = wells(s); if (!W.length) return;
    var rec = (r.fi >= 0 && s.fx && s.fx[r.fi]) ? s.fx[r.fi] : null;
    var w = (rec && rec.wall) ? (function(){ try { return (MADO.read().walls || []).filter(function(q){ return q.id === rec.wall; })[0] || null; } catch(e){ return null; } })() : null;
    if (rec === null && r.how !== "off") return;
    if (!w) w = wallAt(p, 250); if (!w) return;
    var sd = sideOf(w, p), hit = W.filter(function(q){ return faces(w, sd, q.b); })[0]; if (!hit) return;
    var want = rec ? { pat: rec.pat, cat: clone(rec.cat) } : null;   /* null＝外した */
    var L2 = (w.b[0] - w.a[0]) * (w.b[0] - w.a[0]) + (w.b[1] - w.a[1]) * (w.b[1] - w.a[1]), t = L2 > 0 ? Math.max(0, Math.min(1, ((p[0] - w.a[0]) * (w.b[0] - w.a[0]) + (p[1] - w.a[1]) * (w.b[1] - w.a[1])) / L2)) : 0;
    var pn = [Math.round(w.a[0] + (w.b[0] - w.a[0]) * t - w.uy * sd * 10), Math.round(w.a[1] + (w.b[1] - w.a[1]) * t + w.ux * sd * 10)];   /* 壁の芯から、貼った面の側へ 10 の点（立体の ptOf と同じ） */
    var res = onFloor(hit.to, function(){
      var w2 = wallAt(pn, 90); if (!w2) return null; var sd2 = sideOf(w2, pn); if (!faces(w2, sd2, hit.b)) return null;
      var r2 = orig(pn, want ? (want.pat || "cat") : null);
      if (want && r2 && r2.ok && r2.fi >= 0 && S.fx[r2.fi]){ var g = S.fx[r2.fi]; g.pat = want.pat; if (want.cat) g.cat = want.cat; else delete g.cat; }
      return r2;
    });
    if (!res || !res.ok || res.how === "none") return;
    try { save(); } catch(e){}
    try { if (typeof drawPlan === "function") drawPlan(); } catch(e){}
    try { if (window.RITTAI && RITTAI.isOpen && RITTAI.isOpen()) RITTAI.sync(); } catch(e){}
    var nm = (s.fl[hit.to] && s.fl[hit.to].name) || ((hit.to + 1) + "階");
    try { toast(want ? nm + "の吹き抜けの壁にも同じ物を貼りました" : nm + "の吹き抜けの壁からも外しました"); } catch(e){}
  }
  function hook(){
    var K2 = window.KAKU2; if (!K2 || typeof K2.acc829 !== "function"){ setTimeout(hook, 500); return; }
    if (K2.acc829.__stw1153) return;
    var orig = K2.acc829;
    K2.acc829 = function(p, pat){
      var r = orig.apply(this, arguments);
      try { if (!BUSY && r && r.ok && Array.isArray(p) && r.how !== "none"){ var pp = [p[0], p[1]]; setTimeout(function(){ if (BUSY) return; BUSY = true; try { mirror(pp, pat, r, orig); } catch(e){ try { console.warn("CAD-1153", e); } catch(x){} } finally { BUSY = false; } }, 0); } } catch(e){}
      return r;
    };   /* 呼んだ側が色・商品（pat・cat）を入れ終わってから写す */
    K2.acc829.__stw1153 = 1;
  }
  hook();
  window.STW1153 = { wells: function(){ var s = S_(); return s ? wells(s) : []; }, faces: faces, box: boxOf };
})();
