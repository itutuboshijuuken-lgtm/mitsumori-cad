// @block soto1091
/* CAD-1091：外の工事（立体で外から見て、外壁の面を押して選ぶ）。Fable 12/14
   翔伍 12/14「外壁って正直平面図とかいらない。立体で外から見た感じで、ここを工事するって選べた方が一番わかりやすい」
   　　　　　「よくついでに出る工事が、コーキング打ち替え、塗り替え、雨樋かけ替え、破風だけ塗装、軒だけ塗装」
   　　　　　「後に外構もこのアプリに入れていきたいから、外を歩くは必須」
   ・入口：立体の下のボタン［外の工事］。帯が出て、① 工事を選ぶ → ② 面を押す（もう一度押すと外れる）。
   ・面：1辺×階。2階建て（新築・増築で2階がある家）は、2階の外形と窓も読む。リフォームは［2階建て］で、同じ形の2階をのせる。
   ・見積：今ある「追加の工事」（S.extras）に、印（soto1091）を付けた行として入れる。ここで計算を増やさない。
     　張り替え→外壁張替え／塗り替え・破風・軒天→外壁塗装／コーキング→コーキング打ち替え／雨樋→雨樋。
     　窓・玄関は、図面に置いてある物を自動で引く。足場は、選んだ面をまとめて1回（印の行の先頭に面積を持たせる）。
   ・記録：S.soto1091 = { w:{ hari:{面の名前:1}, nuri:{}, caulk:{}, toi:{}, hafu:{}, noki:{} }, cur:今の道具, fl2:リフォームの2階建て, ashi:足場, only:外の工事だけの見積 }
     　面の名前＝「階-辺の番号」（例 "1-0"）。
   ・立体の側（src/parts/448_s448/16z_外に出る.js）には、面と、足りない外壁（階の間・2階）を渡すだけ。 */
(function(G){
"use strict";
if (G.SOTO1091) return;
var STORY = 2850, GLV = -550, NOKI_D = 0.6;
var WK = [
  { k: "hari",  n: "張り替え",   col: 0xE8590C, css: "#E8590C", kind: "fill" },
  { k: "nuri",  n: "塗り替え",   col: 0x1D6FE0, css: "#1D6FE0", kind: "fill" },
  { k: "caulk", n: "コーキング", col: 0x0B7A75, css: "#0B7A75", kind: "lines" },
  { k: "toi",   n: "雨樋",       col: 0x2F9E44, css: "#2F9E44", kind: "bar" },
  { k: "hafu",  n: "破風",       col: 0x9C36B5, css: "#9C36B5", kind: "bar" },
  { k: "noki",  n: "軒天",       col: 0xD6336C, css: "#D6336C", kind: "bar" }
];
var WBY = {}; WK.forEach(function(w){ WBY[w.k] = w; });
var BAR = null, ON = false, GEO = null, BUSY = false, TM = 0, PRICE = null;

function S_(){ return (typeof S !== "undefined" && S) ? S : null; }
function R3(){ return G.RITTAI || null; }
function say(t){ try { toast(t); } catch(e){} }
function f1(v){ try { return fmt(v, 1); } catch(e){ return String(Math.round(v * 10) / 10); } }
function yen(v){ try { return fmt(Math.round(v)); } catch(e){ return String(Math.round(v)); } }
function r1(v){ return Math.round(v * 10) / 10; }
function r2(v){ return Math.round(v * 100) / 100; }
function inP(x, y, P){ var c = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++){ var xi = P[i][0], yi = P[i][1], xj = P[j][0], yj = P[j][1]; if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) c = !c; } return c; }
function peek(){ var s = S_(); return (s && s.soto1091 && typeof s.soto1091 === "object") ? s.soto1091 : null; }
function st(){   /* 記録（無ければ作る） */
  var s = S_(); if (!s) return null;
  var o = peek(); if (!o) o = s.soto1091 = {};
  if (!o.w || typeof o.w !== "object") o.w = {};
  WK.forEach(function(w){ if (!o.w[w.k] || typeof o.w[w.k] !== "object") o.w[w.k] = {}; });
  if (o.ashi == null) o.ashi = true;
  return o;
}
function isRf(){ var s = S_(); return !!s && s.mode === "rf"; }
function canOnly(){ var s = S_(); return !!s && (s.mode === "rf" || s.mode === "zo"); }   /* 「外の工事だけの見積」を選べる現場 */
function undoPt(){ try { pushUndo(); } catch(e){} try { undoUi(); } catch(e){} }   /* ［戻す］で戻せるように、変える前の姿を積む（戻す・進めるのボタンの明るさも直す） */

/* ---------- 面（1辺×階）と、立体に足す外壁 ---------- */
function sillOf(sa){ var c = sa.cat || ""; return (/玄関|勝手口|室内ドア|クローゼット|開口|掃き出し/.test(c)) ? 0 : Math.max(0, 2030 - (+sa.h || 0)); }   /* アプリの窓の下端の決まりと同じ */
function has2F(s){ return !!s && Array.isArray(s.fl) && s.fl.length > 1; }   /* CAD-1156：2階を描いてある現場（リフォームでも） */
function floorsOf(){
  var s = S_(), o = peek() || {}, L = [], cur, two, P;
  if (!s || !s.edges) return L;
  cur = s.fi || 0; two = has2F(s) && (s.mode === "rf" || s.floors === 2);   /* CAD-1156（翔伍 12/16「中透けてるよ」）：リフォームでも、描いてある2階をそのまま使う（今までは無視して、1階に屋根をのせていた） */
  var sashOf = function(i){ if (i === cur) return s.sashes || []; var f = s.fl && s.fl[i]; return (f && f.snap && f.snap.sashes) || []; };
  var chOf = function(i){ var f = s.fl && s.fl[i], v = i === cur ? s.ch : (f && f.snap && f.snap.ch); if (i === 1 && +s.ch2 > 0) v = s.ch2; return +v > 0 ? +v : 2400; };
  if (two){
    [0, 1].forEach(function(i){ var Q = null; try { Q = fl416(i + 1).p; } catch(e){} if (Q && Q.length > 2) L.push({ k: i + 1, P: Q, sashes: sashOf(i), ch: chOf(i), real: i === 0 }); });
  } else {
    try { P = pts(); } catch(e){ P = null; }
    if (P && P.length > 2){
      L.push({ k: 1, P: P.map(function(q){ return [q[0], q[1]]; }), sashes: s.sashes || [], ch: +s.ch > 0 ? +s.ch : 2400, real: true });
      if (o.fl2 && s.mode === "rf") L.push({ k: 2, P: P.map(function(q){ return [q[0], q[1]]; }), sashes: [], ch: 2400, real: false, fake: true });
    }
  }
  return L;
}
function geo(){
  var F = floorsOf(), n = F.length, faces = [], skins = [], top = n ? F[n - 1] : null;
  F.forEach(function(fl, fi){
    var P = fl.P, m = P.length, base = fi * STORY, isTop = fi === n - 1, zTop = isTop ? base + fl.ch : base + STORY, z0 = fi === 0 ? -60 : base, i;
    for (i = 0; i < m; i++){
      var a = P[i], b = P[(i + 1) % m], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 30) continue;
      var ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, nx = uy, ny = -ux;
      if (inP((a[0] + b[0]) / 2 + nx * 25, (a[1] + b[1]) / 2 + ny * 25, P)){ nx = -nx; ny = -ny; }
      var wins = [], wA = 0, wP = 0;
      (fl.sashes || []).forEach(function(sa){
        if (!sa || !sa.host || sa.host.t !== "e" || sa.host.i !== i || sa.st === "remove" || !(+sa.w > 0) || !(+sa.h > 0)) return;
        var u0 = Math.max(0, +sa.pos || 0), u1 = Math.min(L, (+sa.pos || 0) + (+sa.w)), sl = sillOf(sa), hh = Math.min(+sa.h, Math.max(0, fl.ch - sl));
        if (u1 - u0 < 50 || hh < 50) return;
        wins.push({ u0: u0, u1: u1, z0: base + sl, z1: base + sl + hh }); wA += (u1 - u0) * hh / 1e6; wP += 2 * ((u1 - u0) + hh) / 1000;
      });
      var hEst = isTop ? fl.ch + 300 : STORY + (fi === 0 ? 100 : 0);   /* 見積の高さ：水切りから軒天（または上の階の床）まで */
      faces.push({ id: fl.k + "-" + i, fl: fl.k, i: i, a: [a[0], a[1]], b: [b[0], b[1]], n: [nx, ny], ux: ux, uy: uy, L: L, z0: z0, z1: zTop, top: isTop, above: null, hEst: hEst, winA: wA, winP: wP });
      if (!fl.real) skins.push({ a: [a[0], a[1]], b: [b[0], b[1]], n: [nx, ny], z0: base, z1: base + fl.ch, holes: wins });
      else if (!isTop) skins.push({ a: [a[0], a[1]], b: [b[0], b[1]], n: [nx, ny], z0: fl.ch, z1: STORY, holes: [] });   /* 階の間の帯 */
    }
  });
  faces.forEach(function(f){   /* 上に2階の面が無い1階の面は、そこに軒がある（下屋） */
    if (f.top) return;
    var up = faces.filter(function(g){
      if (g.fl !== f.fl + 1 || Math.abs(g.n[0] - f.n[0]) > .02 || Math.abs(g.n[1] - f.n[1]) > .02) return false;
      if (Math.abs((g.a[0] - f.a[0]) * f.n[0] + (g.a[1] - f.a[1]) * f.n[1]) > 80) return false;
      var p = (g.a[0] - f.a[0]) * f.ux + (g.a[1] - f.a[1]) * f.uy, q = (g.b[0] - f.a[0]) * f.ux + (g.b[1] - f.a[1]) * f.uy;
      return Math.min(f.L, Math.max(p, q)) - Math.max(0, Math.min(p, q)) > f.L * .5;
    })[0];
    if (up) f.above = up.id; else f.top = true;
  });
  /* CAD-1156：ふた。① 2階建てで、1階だけの所（下屋）がある時は、1階の上（階の間の帯の上）をふさぐ（屋根は2階の上にしか作らないので、ここが空いて中が見えていた）
     ② いちばん上の階のふた（fb）：屋根を作れなかった時だけ立体の側が使う（外形の形で屋根が作れない時も、中が透けないように） */
  var lids = [];
  if (n > 1 && faces.some(function(f){ return f.fl === F[0].k && f.top; })) lids.push({ P: F[0].P, z: STORY });
  if (top) lids.push({ P: top.P, z: (n - 1) * STORY + top.ch, fb: 1 });
  return { faces: faces, skins: skins, lids: lids, up: n > 1 ? STORY : 0, upCh: top ? top.ch : 0, floors: n };
}
function faceBy(g){ var m = {}; g.faces.forEach(function(f){ m[f.id] = f; }); return m; }
function prune(g, o){   /* もう無い面の印は消す（外形を描き直した時） */
  var by = faceBy(g); WK.forEach(function(w){ Object.keys(o.w[w.k]).forEach(function(id){ if (!by[id]) delete o.w[w.k][id]; }); });
}
function eaveFace(g, f){ if (f.top) return f; var by = faceBy(g); return (f.above && by[f.above]) || f; }   /* 軒の工事は、その面のいちばん上の階に付ける */

/* ---------- 数量 ---------- */
function qty(g, o){
  var sel = function(k){ return g.faces.filter(function(f){ return !!o.w[k][f.id]; }); };
  var area = function(L){ var A = 0, W = 0, Ls = 0; L.forEach(function(f){ A += f.L * f.hEst / 1e6; W += f.winA; Ls += f.L / 1000; }); return { n: L.length, gross: A, win: Math.min(W, A), net: Math.max(0, A - W), len: Ls }; };
  var len = function(L){ var s = 0; L.forEach(function(f){ s += f.L / 1000; }); return { n: L.length, len: s }; };
  var q = { hari: area(sel("hari")), nuri: area(sel("nuri")), toi: len(sel("toi")), hafu: len(sel("hafu")), noki: len(sel("noki")) };
  var ck = sel("caulk").filter(function(f){ return !o.w.hari[f.id]; }), cl = 0;
  ck.forEach(function(f){ cl += (Math.max(1, Math.round(f.L / 3030)) + 1) * f.hEst / 1000 + f.winP; });   /* 縦の目地（約3mごと＋両端）＋窓まわり */
  q.caulk = { n: ck.length, len: cl };
  var any = {}, zmax = null; WK.forEach(function(w){ Object.keys(o.w[w.k]).forEach(function(id){ any[id] = 1; }); });
  g.faces.forEach(function(f){ if (any[f.id] && (zmax === null || f.z1 > zmax)) zmax = f.z1; });
  q.any = Object.keys(any).length; q.H = zmax === null ? 0 : (zmax - GLV) / 1000;
  /* 足場：選んだ面をまとめて1回。階ごとの輪で、工事のある辺（上下の階の同じ側も含む）の長さがいちばん長い輪で数える */
  var best = null, fls = {}; g.faces.forEach(function(f){ (fls[f.fl] = fls[f.fl] || []).push(f); });
  Object.keys(fls).forEach(function(k){
    var Rg = fls[k], flag = Rg.map(function(f){ return !!(any[f.id] || (f.above && any[f.above]) || g.faces.some(function(h){ return h.above === f.id && any[h.id]; })); });
    var L = 0, runs = 0, all = flag.length > 0 && flag.every(Boolean); flag.forEach(function(v, i){ if (v){ L += Rg[i].L / 1000; if (!flag[(i + flag.length - 1) % flag.length]) runs++; } });
    if (L > 0 && (!best || L > best.L)) best = { L: L, runs: Math.max(1, runs), all: all };
  });
  q.ashL = best ? best.L + (best.all ? 7.2 : 1.8 * best.runs) : 0; q.ashA = best ? q.ashL * (q.H + 1) : 0;
  return q;
}

/* ---------- 見積へ（追加の工事の、印を付けた行） ---------- */
function syncExtras(q, o){
  var s = S_(), old = {}, out = [], e;
  if (!s || typeof EXT === "undefined") return;
  s.extras = (s.extras || []).filter(function(x){ if (x && x.soto1091){ old[x.k] = x; return false; } return true; });
  var ash = o.ashi !== false && q.ashA > 0;
  var mk = function(k){ var x = old[k]; if (!x){ x = { k: k, soto1091: 1 }; EXT[k].f.forEach(function(f){ x[f[0]] = f[3]; }); Object.assign(x, JSON.parse(JSON.stringify(EXT[k].d))); } x.ashiba = ash; x.ashA = ash ? r1(q.ashA) : 0; if (k !== "toi") x.H = r1(q.H); out.push(x); return x; };   /* 足場：どの行にも同じ面積（見積の側は「いちばん大きい分で、まとめて1回」＝二重に数えない） */
  if (q.hari.n){ e = mk("gaiheki"); e.w = r2(q.hari.len); e.h = r2(q.hari.gross / q.hari.len); e.minus = r2(q.hari.win); }
  if (q.nuri.n || q.hafu.n || q.noki.n){ e = mk("tosou"); e.w = r2(q.nuri.len); e.h = q.nuri.n ? r2(q.nuri.gross / q.nuri.len) : 0; e.minus = r2(q.nuri.win); e.nA = r2(q.noki.len * NOKI_D); e.fM = r1(q.hafu.len); e.senjo = q.nuri.n > 0; if (!old.tosou) e.yA = 0; }
  if (q.caulk.n){ e = mk("caulk"); e.len = r1(q.caulk.len); }
  if (q.toi.n){ e = mk("toi"); e.len = r1(q.toi.len); var tn = Math.max(1, Math.round(q.toi.len / 7)); if (!(old.toi && old.toi.tn0 != null && old.toi.tn !== old.toi.tn0)) e.tn = tn; e.tn0 = tn; e.th = r1(q.H); }   /* 竪樋：軒樋 7m ごとに1本の目安（追加の工事の画面で本数を直した時は、その本数のまま） */
  s.extras = s.extras.concat(out);
}
function price(){   /* 外の工事の分の見積（税込）：印の行がある時と無い時の差 */
  var s = S_(), keep, a = 0, b = 0;
  if (!s || typeof calc !== "function") return null;
  keep = s.extras || [];
  if (!keep.some(function(x){ return x && x.soto1091; })) return 0;
  var tot = function(){ var m = Math.round(calc().mitsu || 0); return m + Math.round(m * .1); };   /* 立体の［見積もり］と同じ数え方（税込） */
  var o = peek();
  if (o && o.only){ try { return tot(); } catch(e){ return null; } }   /* 外の工事だけの見積：見積の合計がそのまま外の工事 */
  try { s.extras = keep.filter(function(x){ return !(x && x.soto1091); }); b = tot(); } catch(e){ b = 0; }
  s.extras = keep;
  try { a = tot(); } catch(e){ return null; }
  return Math.max(0, a - b);
}

/* ---------- 立体へ（面・色） ---------- */
function marks(g, o){
  var m = {};
  g.faces.forEach(function(f){
    var x = { fill: null, lines: null, bars: [] }, has = false;
    if (o.w.hari[f.id]){ x.fill = WBY.hari.col; has = true; } else if (o.w.nuri[f.id]){ x.fill = WBY.nuri.col; has = true; }
    if (o.w.caulk[f.id] && !o.w.hari[f.id]){ x.lines = WBY.caulk.col; has = true; }
    ["toi", "hafu", "noki"].forEach(function(k){ if (o.w[k][f.id]){ x.bars.push(WBY[k].col); has = true; } });
    if (has) m[f.id] = x;
  });
  return m;
}
function feed(){   /* 立体へ、面と、足りない外壁（階の間・2階）を渡す。外の工事を開いていなくても渡す（外を歩く時に、2階と屋根が見えるように） */
  var r = R3(); if (!r || !r.soto) return null;
  var g = geo();
  try { r.soto.set({ faces: g.faces.map(function(f){ return { id: f.id, a: f.a, b: f.b, n: f.n, z0: f.z0, z1: f.z1 }; }), skins: g.skins, lids: g.lids, up: g.up, upCh: g.upCh }); } catch(e){ try { console.warn("[CAD-1091]", e); } catch(x){} }
  return g;
}
function push3d(){
  var r = R3(), o = st(); if (!r || !r.soto || !o) return;
  GEO = feed(); if (!GEO) return; prune(GEO, o);
  try { r.soto.mark(marks(GEO, o)); } catch(e){ try { console.warn("[CAD-1091]", e); } catch(x){} }
}

/* ---------- 変えた時 ---------- */
function commit(undo){
  var o = st(), s = S_(); if (!o || !s) return;
  if (!GEO) GEO = geo();
  BUSY = true;
  try {
    var q = qty(GEO, o); syncExtras(q, o);
    try { save(); } catch(e){}
    try { if (typeof drawExtras === "function" && document.getElementById("exList")) drawExtras(); } catch(e){}
    try { var r = R3(); if (r && r.soto) r.soto.mark(marks(GEO, o)); } catch(e){}
    paint(q);
  } finally { setTimeout(function(){ BUSY = false; }, 0); }
  clearTimeout(TM); TM = setTimeout(function(){ PRICE = price(); paintPrice(); }, 120);
}
function tapFace(id){
  var o = st(); if (!o || !GEO) return;
  var by = faceBy(GEO), f = by[id], k = o.cur, w = WBY[k], t, on;
  if (!f) return;
  if (!w){ say("先に、下の工事を1つ選んでください"); flashTools(); return; }
  t = w.kind === "bar" ? eaveFace(GEO, f) : f; on = !o.w[k][t.id];
  if (on && k === "caulk" && o.w.hari[t.id]){ say("張り替える面は、コーキングも新しくなります（見積に入っています）"); return; }
  undoPt();
  if (on){ o.w[k][t.id] = 1; if (k === "hari"){ delete o.w.nuri[t.id]; delete o.w.caulk[t.id]; } if (k === "nuri") delete o.w.hari[t.id]; }
  else delete o.w[k][t.id];
  commit();
}
function allFaces(){
  var o = st(); if (!o || !GEO) return;
  var k = o.cur, w = WBY[k]; if (!w){ say("先に、下の工事を1つ選んでください"); flashTools(); return; }
  var L = GEO.faces.filter(function(f){ return w.kind === "bar" ? f.top : true; }), all = L.length > 0 && L.every(function(f){ return !!o.w[k][f.id]; });
  undoPt();
  L.forEach(function(f){ if (all) delete o.w[k][f.id]; else { o.w[k][f.id] = 1; if (k === "hari"){ delete o.w.nuri[f.id]; delete o.w.caulk[f.id]; } if (k === "nuri") delete o.w.hari[f.id]; } });
  if (!all && k === "caulk") L.forEach(function(f){ if (o.w.hari[f.id]) delete o.w.caulk[f.id]; });
  commit();
}

/* ---------- 帯（立体の下のボタンの列のすぐ上。絵には被らない） ---------- */
var CHIP = "min-height:40px;padding:0 8px;border-radius:8px;border:2px solid #C9D2DC;background:#fff;color:#18202A;font:700 13px system-ui,sans-serif;white-space:nowrap;flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;gap:4px";
function el(tag, css, text){ var e = document.createElement(tag); if (css) e.style.cssText = css; if (text != null) e.textContent = text; return e; }
/* 白い見た目（simple822）は、立体の中のボタンをぜんぶ白にそろえる決まりなので、色を見せる所だけ、ここで決め直す（角の丸みは、ほかのボタンと同じ） */
var CSS = "body #rittaiRoot #soto1091Bar #soto1091Tools button{border:2px solid var(--c1091,#C9D2DC)!important}"
  + "body #rittaiRoot #soto1091Bar #soto1091Tools button[data-used=\"1\"]{background-color:var(--t1091,#EEF2F6)!important}"
  + "body #rittaiRoot #soto1091Bar #soto1091Tools button[aria-pressed=\"true\"]{background-color:var(--c1091,#18202A)!important;color:#fff!important}"
  + "body #rittaiRoot #soto1091Bar #soto1091Opts button[aria-pressed=\"true\"],body #rittaiRoot #soto1091Bar #soto1091Ask button[aria-pressed=\"true\"]{background-color:#1F2937!important;border-color:#1F2937!important;color:#fff!important}"
  + "#soto1091Bar #soto1091Opts::-webkit-scrollbar{display:none}";
function css(){ if (document.getElementById("soto1091css")) return; var s = document.createElement("style"); s.id = "soto1091css"; s.textContent = CSS; document.head.appendChild(s); }
function build(){
  css();
  var b = el("div", "background:#fff;border-top:1px solid #DCE3EB;padding:6px 8px 6px;display:flex;flex-direction:column;gap:6px;font:13px system-ui,sans-serif;color:#18202A"); b.id = "soto1091Bar";
  var a = el("div", "display:flex;align-items:center;gap:8px;min-height:30px"); a.id = "soto1091A";
  var t = el("b", "font-size:14px;flex:0 0 auto", "外の工事"), sm = el("span", "flex:1 1 auto;min-width:0;font-size:12.5px;color:#48535F;line-height:1.3"); sm.id = "soto1091Sum";
  var x = el("button", "min-height:36px;padding:0 12px;border-radius:10px;border:1px solid #C9D2DC;background:#fff;color:#18202A;font:700 13px system-ui,sans-serif;flex:0 0 auto", "終わる"); x.type = "button"; x.id = "soto1091End"; x.onclick = function(){ close(); };
  a.appendChild(t); a.appendChild(sm); a.appendChild(x);
  var r = el("div", "display:flex;gap:4px;border-radius:22px"); r.id = "soto1091Tools";
  WK.forEach(function(w){
    var c = el("button", CHIP + ";flex:1 1 auto;border-color:" + w.css, w.n); c.type = "button"; c.dataset.k = w.k; c.style.setProperty("--c1091", w.css); c.style.setProperty("--t1091", w.css + "2E");
    c.onclick = function(){ var o = st(); if (!o) return; o.cur = o.cur === w.k ? null : w.k; try { save(); } catch(e){} paint(); if (o.cur) hintOnce(w); };
    r.appendChild(c);
  });
  var cRow = el("div", "display:flex;align-items:center;gap:5px;min-height:40px"); cRow.id = "soto1091C";
  var cs = el("div", "display:flex;gap:5px;overflow-x:auto;flex:1 1 auto;min-width:0;scrollbar-width:none"); cs.id = "soto1091Opts";
  var pr = el("b", "flex:0 0 auto;font-size:14px;text-align:right;white-space:nowrap"); pr.id = "soto1091Price";
  cRow.appendChild(cs); cRow.appendChild(pr);
  b.appendChild(a); b.appendChild(r); b.appendChild(cRow);
  return b;
}
function opt(label, on, fn, id){ var c = el("button", CHIP + ";min-height:36px;font-size:12.5px;padding:0 9px" + (on ? ";background:#18202A;color:#fff;border-color:#18202A" : ""), label); c.type = "button"; if (id) c.id = id; c.setAttribute("aria-pressed", String(!!on)); c.onclick = fn; return c; }
var HINTED = {};
function hintOnce(w){ if (HINTED[w.k]) return; HINTED[w.k] = 1; say(w.kind === "bar" ? "「" + w.n + "」を付ける側の、外壁を押してください（軒に色の帯が付きます）" : "「" + w.n + "」をする外壁の面を押してください。もう一度押すと外れます"); }
function flashTools(){ var r = document.getElementById("soto1091Tools"); if (!r) return; r.style.transition = "none"; r.style.background = "#FFF3BF"; setTimeout(function(){ r.style.transition = "background .6s"; r.style.background = "transparent"; }, 60); }
function paint(q){
  if (!BAR) return;
  var o = st(), s = S_(); if (!o || !s) return;
  if (!GEO) GEO = geo();
  if (!q) q = qty(GEO, o);
  var sm = BAR.querySelector("#soto1091Sum"), ps = [], a = BAR.querySelector("#soto1091A");
  if (q.hari.n) ps.push("張り替え " + q.hari.n + "面 " + f1(q.hari.net) + "㎡");
  if (q.nuri.n) ps.push("塗り替え " + q.nuri.n + "面 " + f1(q.nuri.net) + "㎡");
  if (q.caulk.n) ps.push("コーキング " + f1(q.caulk.len) + "m");
  if (q.toi.n) ps.push("雨樋 " + f1(q.toi.len) + "m");
  if (q.hafu.n) ps.push("破風 " + f1(q.hafu.len) + "m");
  if (q.noki.n) ps.push("軒天 " + f1(q.noki.len * NOKI_D) + "㎡");
  if (q.any && o.ashi !== false && q.ashA > 0) ps.push("足場 " + f1(q.ashA) + "㎡");
  /* リフォームで、まだ聞いていない時：この現場は外の工事だけか */
  var ask = BAR.querySelector("#soto1091Ask");
  if (canOnly() && o.only == null){
    sm.style.display = "none";
    if (!ask){ ask = el("span", "flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:4px;font-size:12.5px;white-space:nowrap"); ask.id = "soto1091Ask"; ask.appendChild(document.createTextNode("見積は？"));
      var b1 = opt("外の工事だけ", false, function(){ setOnly(true); }, "soto1091OnlyY"), b2 = opt(isRf() ? "内装も一緒" : "新築も一緒", false, function(){ setOnly(false); }, "soto1091OnlyN"); ask.appendChild(b1); ask.appendChild(b2); a.insertBefore(ask, sm); }
  } else { if (ask) ask.remove(); sm.style.display = ""; sm.textContent = ps.length ? ps.join("・") : "① 下の工事を選ぶ → ② 外壁の面を押す"; }
  [].forEach.call(BAR.querySelectorAll("#soto1091Tools button"), function(c){ var w = WBY[c.dataset.k], on = o.cur === w.k, n = Object.keys(o.w[w.k]).length; c.style.background = on ? w.css : "#fff"; c.style.color = on ? "#fff" : "#18202A"; c.setAttribute("aria-pressed", String(on)); c.dataset.used = n ? "1" : "0"; });
  var cs = BAR.querySelector("#soto1091Opts"); cs.textContent = "";
  cs.appendChild(opt("ぜんぶの面", false, allFaces, "soto1091All"));
  if (isRf() && !has2F(S_())) cs.appendChild(opt("2階建て", !!o.fl2, function(){ var p = st(); undoPt(); p.fl2 = !p.fl2; if (!p.fl2) WK.forEach(function(w){ Object.keys(p.w[w.k]).forEach(function(id){ if (/^2-/.test(id)) delete p.w[w.k][id]; }); }); push3d(); commit(); say(p.fl2 ? "2階建てにしました（1階と同じ形の2階をのせます）" : "平屋にしました"); }, "soto1091Fl2"));
  cs.appendChild(opt("足場", o.ashi !== false, function(){ var p = st(); undoPt(); p.ashi = p.ashi === false; commit(); say(p.ashi ? "足場を入れます（選んだ面をまとめて1回）" : "足場を外しました"); }, "soto1091Ashi"));
  if (canOnly() && o.only != null) cs.appendChild(opt("外だけ見積", !!o.only, function(){ setOnly(!st().only); }, "soto1091Only"));
  paintPrice();
}
function paintPrice(){
  if (!BAR) return; var p = BAR.querySelector("#soto1091Price"); if (!p) return;
  p.textContent = (PRICE == null || !(PRICE > 0)) ? "" : "税込 " + yen(PRICE) + "円";
}
function setOnly(v){ var o = st(); if (!o) return; undoPt(); o.only = !!v; commit(); say(v ? "この現場は、外の工事だけの見積にします（" + (isRf() ? "内装" : "新築・増築") + "の行は出しません）" : (isRf() ? "内装" : "新築・増築") + "の見積に、外の工事を足します"); }

/* ---------- 開く・終わる ---------- */
function open(){
  var s = S_(), r = R3();
  if (!r || !r.soto){ say("立体の準備ができていません"); return; }
  if (!s || !s.edges){ say("先に、家の形を描いてください"); return; }
  if (s.mode === "pt"){ say("部分工事の現場では使えません（図面がある現場で使えます）"); return; }
  Promise.resolve(r.isOpen() ? null : r.open({})).then(function(){
    var o = st(); if (!o) return;
    ON = true; PRICE = null;
    r.soto.show(true, tapFace, function(){ ON = false; BAR = null; try { r.bar(null); } catch(e){} });
    push3d();
    try { if (!r.isOut() && r.view() !== "top") r.view("top"); } catch(e){}
    BAR = build(); r.bar(BAR); paint();
    clearTimeout(TM); TM = setTimeout(function(){ PRICE = price(); paintPrice(); }, 150);
    if (!o.seen){ o.seen = 1; say("工事を選んで、外壁の面を押してください。指でなぞると家を回せます"); }
  });
}
function close(){
  var r = R3(); ON = false; BAR = null; GEO = null;
  try { if (r){ r.soto.show(false); r.bar(null); } } catch(e){}
}
/* 立体の側で、階が替わった時（2階へ上がった・降りてきた）：面を渡し直す（1階へ戻った時に、また外が正しく見えるように） */
window.addEventListener("rittai-floor", function(){ setTimeout(function(){ try { var r = R3(); if (r && r.isOpen && r.isOpen() && !ON) feed(); } catch(e){} }, 50); });
function hook(){
  var r = R3(); if (!r || !r.watch || !r.button || !r.soto){ setTimeout(hook, 500); return; }
  r.watch(function(ev){
    if (ev === "open"){ var s = S_(); try { r.button("soto1091", (s && s.mode === "pt") ? null : "外の工事", function(){ if (ON) close(); else open(); }); } catch(e){} setTimeout(function(){ try { if (!ON && r.isOpen()) feed(); } catch(e){} }, 0); }
    else if (ev === "close"){ ON = false; BAR = null; GEO = null; }
  });
  try { if (r.isOpen()) r.button("soto1091", "外の工事", function(){ if (ON) close(); else open(); }); } catch(e){}
}
/* 図面が変わった時（戻す・進める、外形や窓の直し）：開いている間は、面と色を合わせ直す */
window.addEventListener("mado-change", function(){
  if (BUSY) return; var r = R3(); if (!r || !r.isOpen || !r.isOpen()) return;
  clearTimeout(hook.tm); hook.tm = setTimeout(function(){ if (BUSY) return; try { if (ON){ push3d(); paint(); PRICE = price(); paintPrice(); } else feed(); } catch(e){} }, 200);
});
hook();

G.SOTO1091 = { open: open, close: close, on: function(){ return ON; }, geo: geo, qty: function(){ var o = st(); return o ? qty(geo(), o) : null; }, tap: tapFace, all: allFaces, price: price, state: function(){ return peek(); },
  tool: function(k){ var o = st(); if (!o) return null; if (k !== undefined){ o.cur = WBY[k] ? k : null; paint(); } return o.cur || null; } };
})(typeof window !== "undefined" ? window : globalThis);
