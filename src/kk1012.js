// @block kk1012
/* CAD-1013（翔伍 12/08）：
   ① 対面キッチン（形＝ペニンシュラ・対面）の後ろ（ダイニング側）に腰壁を自動で立てる。見積忘れを防ぐ側
      （「腰壁出来てると思って作らないで見積もり忘れに繋がりそう」）。
      ・後ろにもう壁（天井までの袖壁・先に描いた腰壁）がある所には立てない＝二重にしない（「先に作ってしまってた場合2重にならないように」）。空いている所だけ
      ・本物の間仕切り（形＝腰壁・高さ1,100・上はカウンター）として足すので、骨組み・ボード・クロス・立体・図面は今の腰壁と同じ数え方
      ・要らない時は、その腰壁を消す（消したら、そのキッチンにはもう立てない）。カタログのプランが「フラット」の時は立てない
   ② 腰壁の上（笠木かカウンター）と、端（小口）の納め（笠木おろし／クロス巻き）を見積に（「腰壁の縦をクロス巻きか笠木おろすかも忘れそう」）。
      どちらで見ているかを見積の前のチェックにも出す。腰壁を押した「間仕切りの形」の画面で選ぶ。端＝ほかの壁に付いていない小口 */
(function(){
  var DV = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }, KH = 1100, FH1023 = 815;   /* CAD-1024（翔伍「天板が腰壁を突き抜けてる、あり得ない収まり」）：フラットの腰壁は天板（850・厚み35）の下まで＝815。天板が腰壁の上にのる */
  function segD(px, py, ax, ay, bx, by){ var dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy, t = L2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L2)) : 0; return Math.hypot(px - ax - dx * t, py - ay - dy * t); }
  function gone(q){ try { return typeof pState === "function" && pState(q) === "remove"; } catch(e){ return false; } }
  function form(q){ try { return partForm292(q); } catch(e){ return "full"; } }
  function isFlat(o){ var s = ""; try { s = JSON.stringify([o.plan, o.pname, o.name, o.cat705, o.cat931]); } catch(e){} return /フラット/.test(s); }
  function ksig(o){ return [Math.round(+o.x || 0), Math.round(+o.y || 0), Math.round(+o.w || 0), Math.round(+o.d || 0), o.dir || "n", o.fb ? 1 : 0].join(","); }
  function ovl(a, b){ var ah = Math.abs(a.y1 - a.y2) < 1, bh = Math.abs(b.y1 - b.y2) < 1; if (ah !== bh) return 0;
    if (ah){ if (Math.abs(a.y1 - b.y1) > 2) return 0; return Math.min(Math.max(a.x1, a.x2), Math.max(b.x1, b.x2)) - Math.max(Math.min(a.x1, a.x2), Math.min(b.x1, b.x2)); }
    if (Math.abs(a.x1 - b.x1) > 2) return 0; return Math.min(Math.max(a.y1, a.y2), Math.max(b.y1, b.y2)) - Math.max(Math.min(a.y1, a.y2), Math.min(b.y1, b.y2)); }
  function geo0(q){ return [Math.round(q.x1), Math.round(q.y1), Math.round(q.x2), Math.round(q.y2)].join(","); }
  function geo(q){ return geo0(q) + "," + Math.round(+q.top || 0); }
  function want(o, P){   /* そのキッチンの後ろで、まだ壁の無い所（立てる腰壁の線） */
    var b = (DV[o.dir || "n"] || DV.n).slice(); if (o.fb) b = [-b[0], -b[1]];
    var hz = b[1] !== 0, half = (+o.d || 650) / 2, cx = +o.x || 0, cy = +o.y || 0, w = +o.w || 0;
    var fx = cx + b[0] * half, fy = cy + b[1] * half, u0 = (hz ? cx : cy) - w / 2, u1 = (hz ? cx : cy) + w / 2, cov = [], lineC = null;
    P.forEach(function(q){
      if (!q || q.auto1012 === o.nid || gone(q) || form(q) === "open") return;
      var qh = Math.abs(q.y1 - q.y2) < 1, qv = Math.abs(q.x1 - q.x2) < 1; if (hz ? !qh : !qv) return;
      var d = (q.x1 - fx) * b[0] + (q.y1 - fy) * b[1]; if (d < -30 || d > 260) return;   /* キッチンの後ろの面から 260 以内に通っている壁 */
      var a = hz ? Math.min(q.x1, q.x2) : Math.min(q.y1, q.y2), e = hz ? Math.max(q.x1, q.x2) : Math.max(q.y1, q.y2);
      if (e <= u0 + 1 || a >= u1 - 1) return; cov.push([Math.max(a, u0), Math.min(e, u1)]); if (lineC === null) lineC = hz ? q.y1 : q.x1;
    });
    cov.sort(function(p, q){ return p[0] - q[0]; });
    var free = [], at = u0; cov.forEach(function(v){ if (v[0] > at + 1) free.push([at, v[0]]); at = Math.max(at, v[1]); }); if (u1 > at + 1) free.push([at, u1]);
    var c = lineC !== null ? lineC : (hz ? fy : fx) + (hz ? b[1] : b[0]) * 60;   /* 先に壁があればその線にそろえる。無ければ後ろの面＋60（壁の半分） */
    /* CAD-1015：キッチンの端から200以内に直角の壁（外壁・間仕切り）があれば、腰壁をその壁まで伸ばす（小口を作らない） */
    var perp = []; try { var pl = pts(); for (var k = 0; k < pl.length; k++){ var A = pl[k], B = pl[(k + 1) % pl.length]; perp.push([A[0], A[1], B[0], B[1]]); } } catch(e){}
    P.forEach(function(q){ if (q && q.auto1012 !== o.nid && !gone(q) && form(q) !== "open") perp.push([q.x1, q.y1, q.x2, q.y2]); });
    var snapE = function(v, out){ var best = v, bd = 201; perp.forEach(function(g){ var vert = hz ? Math.abs(g[0] - g[2]) < 1 : Math.abs(g[1] - g[3]) < 1; if (!vert) return; var X = hz ? g[0] : g[1], lo = hz ? Math.min(g[1], g[3]) : Math.min(g[0], g[2]), hi = hz ? Math.max(g[1], g[3]) : Math.max(g[0], g[2]); if (c < lo - 1 || c > hi + 1) return; var d = out < 0 ? v - X : X - v; if (d >= -1 && d < bd){ bd = d; best = X; } }); return best; };
    free = free.map(function(v){ return [Math.abs(v[0] - u0) < 1 ? snapE(v[0], -1) : v[0], Math.abs(v[1] - u1) < 1 ? snapE(v[1], 1) : v[1]]; });
    return free.filter(function(v){ return v[1] - v[0] >= 300; }).map(function(v){ return hz ? { x1: Math.round(v[0]), y1: Math.round(c), x2: Math.round(v[1]), y2: Math.round(c) } : { x1: Math.round(c), y1: Math.round(v[0]), x2: Math.round(c), y2: Math.round(v[1]) }; });
  }
  function sync(){
    if (typeof S === "undefined" || !S || !Array.isArray(S.tenken) || !Array.isArray(S.parts2D)) return false;
    var P = S.parts2D, ch = false;
    var drop = function(fn){ for (var i = P.length - 1; i >= 0; i--) if (P[i] && fn(P[i])){ P.splice(i, 1); ch = true; } };
    S.tenken.forEach(function(o){
      if (!o || o.k !== "kitchen" || !o.nid) return;
      var mine = P.filter(function(q){ return q && q.auto1012 === o.nid; });
      if (o.kf !== "peni"){ if (mine.length) drop(function(q){ return q.auto1012 === o.nid; }); delete o.ko1012ids; delete o.ko1012sig; if (o.kf !== "peni") delete o.ko1012; return; }   /* CAD-1014：形を対面から外したら「消した」も忘れる（もう一度対面にすると立て直す） */
      if (o.ko1012 === "off") return;
      if (isFlat(o)) mine.forEach(function(q){ if (q.koTop === "none" && +q.top === 850){ q.top = q.wfh = FH1023; q.geo1012 = geo(q); ch = true; } });   /* CAD-1024：前の自動（850）は天板と同じ高さで突き抜けて見えた→天板の下（815）へ */
      var sg = ksig(o);
      if (o.ko1012ids && o.ko1012sig === sg){
        if (o.ko1012ids.some(function(id){ return !P.some(function(q){ return q && q.id === id; }); })){ o.ko1012 = "off"; drop(function(q){ return q.auto1012 === o.nid; }); delete o.ko1012ids; ch = true; return; }   /* 消した＝要らない */
        /* CAD-1019（翔伍 12/08「ここの壁実際は910」）：後ろの壁を縮めた・伸ばした時は、自動の腰壁も空いた所に合わせ直す（翔伍が腰壁を動かした・高さを変えた時はそのまま） */
        var edited = mine.some(function(q){ return q.geo1012 && q.geo1012 !== geo(q); }), cur = mine.map(geo0).sort().join("|"), nw = want(o, P).map(geo0).sort().join("|");
        var hit = mine.some(function(q){ return P.some(function(z){ return z && z !== q && !z.auto1012 && !gone(z) && form(z) !== "open" && ovl(q, z) > 2; }); });   /* CAD-1021：上に壁を描いたら、動かした腰壁でもゆずる */
        if ((edited && !hit) || cur === nw) return;
      }
      var fl1015 = isFlat(o), h = mine.length ? (+mine[0].top || KH) : (fl1015 ? FH1023 : KH); if (mine.length)   /* CAD-1015（翔伍「フラットでも腰壁いるんじゃない？」）：フラットは天板の高さ850まで・上は天板がのる */ drop(function(q){ return q.auto1012 === o.nid; });   /* キッチンを動かした時は立て直す（高さはそのまま） */
      var ids = [];
      want(o, P).forEach(function(g, k){ var id = "k1012" + o.nid + "_" + k; ids.push(id); var q1 = Object.assign(g, { isNew: true, id: id, wf: "koshi", wfh: h, top: h, koTop: fl1015 ? "none" : "counter", auto1012: o.nid }); q1.geo1012 = geo(q1); P.push(q1); ch = true; });
      o.ko1012ids = ids; o.ko1012sig = sg; ch = true;
    });
    drop(function(q){ return q.auto1012 && !S.tenken.some(function(o){ return o && o.nid === q.auto1012; }); });
    return ch;
  }
  function floors(){
    var out = [];
    if (Array.isArray(S.fl) && S.fl.length > 1) S.fl.forEach(function(f, i){ var ps = i === S.fi ? S.parts2D : (f && f.snap && f.snap.parts2D); if (Array.isArray(ps)) out.push(ps); });
    else out.push(S.parts2D || []);
    return out;
  }
  function info(){
    var poly = []; try { poly = pts(); } catch(e){}
    var r = { kasa: 0, counter: 0, endK: 0, endC: 0, n: 0, auto: 0 };
    floors().forEach(function(ps){ ps.forEach(function(q, i){
      if (!q || gone(q) || form(q) !== "koshi") return;
      var L = Math.hypot(q.x2 - q.x1, q.y2 - q.y1); r.n++; if (q.auto1012) r.auto++;
      if (q.koTop === "counter") r.counter += L; else if (q.koTop !== "none") r.kasa += L;   /* none＝キッチンの天板がのる（笠木・カウンター無し） */
      [[q.x1, q.y1], [q.x2, q.y2]].forEach(function(e){
        var on = false, k;
        for (k = 0; k < poly.length && !on; k++){ var a = poly[k], b = poly[(k + 1) % poly.length]; if (segD(e[0], e[1], a[0], a[1], b[0], b[1]) <= 70) on = true; }
        for (k = 0; k < ps.length && !on; k++){ var p2 = ps[k]; if (k === i || !p2 || gone(p2) || form(p2) === "open") continue; if (segD(e[0], e[1], p2.x1, p2.y1, p2.x2, p2.y2) <= 70) on = true; }
        if (!on){ if (q.koEnd === "cloth") r.endC++; else r.endK++; }
      });
    }); });
    return r;
  }
  function rows(){
    var r = info(), o = [];
    if (r.kasa > 0) o.push({ key: "koKasa1012", name: "腰壁の笠木", qty: r.kasa / 1000, unit: "m" });
    if (r.counter > 0) o.push({ key: "koCounter1012", name: "腰壁のカウンター天板", qty: r.counter / 1000, unit: "m" });
    if (r.endK) o.push({ key: "koEndK1012", name: "腰壁の端 笠木おろし", qty: r.endK, unit: "か所" });
    if (r.endC) o.push({ key: "koEndC1012", name: "腰壁の端 クロス巻き（コーナー材）", qty: r.endC, unit: "か所" });
    return o;
  }
  function notes(){
    var r = info(), o = [];
    try { (S.tenken || []).forEach(function(k){ if (k && k.k === "kitchen" && k.kf === "peni" && k.ko1012 === "off") o.push({ lv: 1, t: "対面キッチン：後ろは腰壁なし（メーカーの化粧パネル）で見積しています。化粧パネルの値段がキッチンに入っているか確かめてください。腰壁を作る時は、腰壁を描くか、キッチンの形を一度ほかにしてから対面に戻してください（自動で立ちます）", p: null }); }); } catch(e){}   /* CAD-1014：腰壁なしの時も忘れない様に */
    if (r.auto) o.push({ lv: 1, t: "対面キッチンの後ろに腰壁を自動で立てて見積しています（ハイカウンターは1,100・上はカウンター／フラットは天板の下815まで・上に天板がのる）。メーカーの化粧パネルで仕上げて要らない時は、その腰壁を消してください（もう立てません）", p: null });
    if (r.endK) o.push({ lv: 1, t: "腰壁の端（小口）" + r.endK + "か所：笠木おろしで見積しています。クロス巻きにする時は、腰壁を押して［間仕切りの形］で選んでください", p: null });
    if (r.endC) o.push({ lv: 1, t: "腰壁の端（小口）" + r.endC + "か所：クロス巻き（コーナー材）で見積しています", p: null });
    return o;
  }
  function sheetAdd(i, again){
    var q = S.parts2D && S.parts2D[i]; if (!q || form(q) !== "koshi") return;
    var box = document.getElementById("mbox"); if (!box || box.querySelector(".k1012")) return;
    var ok = document.getElementById("pfOk292") || document.getElementById("psFit"), row = ok && ok.closest(".row"); if (!row) return;
    var t = q.koTop === "counter" ? "counter" : q.koTop === "none" ? "none" : "kasa", e = q.koEnd === "cloth" ? "cloth" : "kasa";
    row.insertAdjacentHTML("beforebegin", '<div class="k1012"><div class="sub2" style="margin-top:10px">腰壁の上</div><div class="seg"><button data-kt1012="kasa" aria-pressed="' + (t === "kasa") + '" type="button">笠木</button><button data-kt1012="counter" aria-pressed="' + (t === "counter") + '" type="button">カウンター</button><button data-kt1012="none" aria-pressed="' + (t === "none") + '" type="button">天板がのる</button></div>' +
      '<div class="sub2" style="margin-top:8px">端（小口）の納め</div><div class="seg"><button data-ke1012="kasa" aria-pressed="' + (e === "kasa") + '" type="button">笠木おろし</button><button data-ke1012="cloth" aria-pressed="' + (e === "cloth") + '" type="button">クロス巻き</button></div></div>');
    box.querySelectorAll("[data-kt1012]").forEach(function(x){ x.onclick = function(){ try { pushUndo(); } catch(z){} q.koTop = x.dataset.kt1012; try { save(); } catch(z){} again(i); }; });
    box.querySelectorAll("[data-ke1012]").forEach(function(x){ x.onclick = function(){ try { pushUndo(); } catch(z){} q.koEnd = x.dataset.ke1012; try { save(); } catch(z){} again(i); }; });
  }
  function install(){
    try { if (typeof save === "function" && !save.__k1012){ var s0 = save; window.save = function(){ var c = false; try { c = sync(); } catch(e){} var r = s0.apply(this, arguments); if (c) setTimeout(function(){ try { if (typeof drawPlan === "function") drawPlan(); } catch(e){} }, 0); return r; }; window.save.__k1012 = 1; } } catch(e){}
    ["partFormSheet292", "partSheet"].forEach(function(nm){ try { var f0 = window[nm]; if (typeof f0 !== "function" || f0.__k1012) return; window[nm] = function(i){ var r = f0.apply(this, arguments); try { sheetAdd(i, window[nm]); } catch(e){} return r; }; window[nm].__k1012 = 1; } catch(e){} });
    try { if (window.HB && !HB.__k1012){ var c0 = HB.__kozoChk480; HB.__kozoChk480 = function(){ var out = []; try { out = c0 ? (c0() || []) : []; } catch(e){ out = []; } try { notes().forEach(function(n){ out.push(n); }); } catch(e){} return out; }; HB.__k1012 = 1; } } catch(e){}
  }
  install();
  setTimeout(function(){ install(); try { if (sync()){ save(); if (typeof drawPlan === "function") drawPlan(); } } catch(e){} }, 1200);
  window.KK1012 = { sync: sync, rows: rows, info: info, notes: notes, want: want };
})();
