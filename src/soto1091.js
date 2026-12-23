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
/* CAD-1161（翔伍 12/16「破風えらんだらどこに印つけてるん？！」「破風部分的にやりかえとか、塗装とか、なにも選べない」
     「実際に施工側お客さん側になってみてどうやったら選びやすくなるか、何をしたいかを直感的に操作できるか意識しろ」）：
   ・道具を先に選ぶのをやめた。直したい所をそのまま押す → 何をするか（3つまで）→ どこまで（この1本／一部だけ指でなぞる／ぜんぶ）を、1つずつ決める。
   ・押せる物：外壁（面）・破風（屋根の横＝ケラバと水上の板）・鼻隠し（軒先の板）・軒天・雨樋・屋根。
     形は屋根の形（ROOF973）から作る（印は、その板・その軒天・その雨樋の上に付く）。雨樋（軒樋・竪樋）も立体に出す。
   ・付かない所は選べない：雨樋は軒先だけ（屋根の横＝ケラバには出さない）。
   ・記録：S.soto1091 = { sel:[{p:部品の名前, w:工事, r:[始め,終わり]（部品の頭からのmm）か null＝ぜんぶ, pk:家まるごと塗装で入れた印}], ashi, only, fl2, seen }
     　部品の名前：外壁 "kabe:階-辺"、屋根のふち "hafu:r辺"（破風）"hana:r辺"（鼻隠し）"noki:r辺"（軒天）"toi:r辺"（雨樋）、下屋 "hana:g階-辺"・"toi:g階-辺"、屋根 "yane"
     　屋根の工事は、屋根の画面と同じ S.roof973.w（RW974）に入れる（屋根の見積は RW974 の1か所で数える）。
   ・見積：追加の工事に、印（soto1091）を付けた行として入れる（gaiheki・kabeCover・tosou・caulk・toi・nokiten・futai1156）。ここで単価の計算はしない。 */
(function(G){
"use strict";
if (G.SOTO1091) return;
var GLV = -550, TK = 120;
/* CAD-1208：階の高さは正本 kaidaka1208 から（前は固定の 2850）。外壁の面積（下の階の壁の高さ）もこの高さで数える */
function STORY(){ try { if (typeof kaidaka1208 === "function"){ var v = kaidaka1208(); if (v > 1500) return v; } } catch(e){} return 2850; }
var C_NURI = 0x1D6FE0, C_KAE = 0xE8590C, C_KASA = 0x9C36B5, C_COK = 0x0B7A75, C_FIX = 0x2F9E44;
var KN = { kabe: "外壁", hafu: "破風", hana: "鼻隠し", noki: "軒天", toi: "雨樋", yane: "屋根" };
var WORKS = {
  kabe: [ { w: "nuri", n: "塗る", c: C_NURI }, { w: "hari", n: "張り替える", c: C_KAE }, { w: "kasane", n: "重ねて張る", c: C_KASA } ],
  hafu: [ { w: "nuri", n: "塗る", c: C_NURI }, { w: "maki", n: "板金で巻く", c: C_KASA }, { w: "kae", n: "取り替える", c: C_KAE } ],
  noki: [ { w: "nuri", n: "塗る", c: C_NURI }, { w: "hari", n: "張り替える", c: C_KAE } ],
  toi:  [ { w: "nuri", n: "塗る", c: C_NURI }, { w: "kae", n: "取り替える", c: C_KAE }, { w: "fix", n: "直す（金具・継ぎ手）", c: C_FIX } ],
  yane: [ { w: "toso", n: "塗る", c: C_NURI }, { w: "cover", n: "重ねて葺く", c: C_KASA }, { w: "fuki", n: "葺き替え", c: C_KAE } ]
};
WORKS.hana = WORKS.hafu;
var COK = [ { w: "uchi", n: "打ち替え", c: C_COK }, { w: "mashi", n: "増し打ち", c: C_COK } ];
var ROOFNOW = [ ["kawara", "瓦"], ["cement", "セメント瓦"], ["slate", "スレート"], ["metal", "金属"] ];
var BAR = null, ON = false, GEO = null, PT = null, BUSY = false, TM = 0, PRICE = null, CARD = null, TR = null, FLASH = null, ASH3D = null;

function S_(){ return (typeof S !== "undefined" && S) ? S : null; }
function R3(){ return G.RITTAI || null; }
function say(t){ try { toast(t); } catch(e){} }
function f1(v){ try { return fmt(v, 1); } catch(e){ return String(Math.round(v * 10) / 10); } }
function yen(v){ try { return fmt(Math.round(v)); } catch(e){ return String(Math.round(v)); } }
function r1(v){ return Math.round(v * 10) / 10; }
function r2(v){ return Math.round(v * 100) / 100; }
function inP(x, y, P){ var c = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++){ var xi = P[i][0], yi = P[i][1], xj = P[j][0], yj = P[j][1]; if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) c = !c; } return c; }
function peek(){ var s = S_(); return (s && s.soto1091 && typeof s.soto1091 === "object") ? s.soto1091 : null; }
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
    var P = fl.P, m = P.length, base = fi * STORY(), isTop = fi === n - 1, zTop = isTop ? base + fl.ch : base + STORY(), z0 = fi === 0 ? -60 : base, i;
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
      var hEst = isTop ? fl.ch + 300 : STORY() + (fi === 0 ? 100 : 0);   /* 見積の高さ：水切りから軒天（または上の階の床）まで */
      faces.push({ id: fl.k + "-" + i, fl: fl.k, i: i, a: [a[0], a[1]], b: [b[0], b[1]], n: [nx, ny], ux: ux, uy: uy, L: L, z0: z0, z1: zTop, top: isTop, above: null, hEst: hEst, winA: wA, winP: wP });
      if (!fl.real) skins.push({ a: [a[0], a[1]], b: [b[0], b[1]], n: [nx, ny], z0: base, z1: base + fl.ch, holes: wins });
      else if (!isTop) skins.push({ a: [a[0], a[1]], b: [b[0], b[1]], n: [nx, ny], z0: fl.ch, z1: STORY(), holes: [] });   /* 階の間の帯 */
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
  if (n > 1 && faces.some(function(f){ return f.fl === F[0].k && f.top; })) lids.push({ P: F[0].P, z: STORY() });
  if (top) lids.push({ P: top.P, z: (n - 1) * STORY() + top.ch, fb: 1 });
  return { faces: faces, skins: skins, lids: lids, up: n > 1 ? STORY() : 0, upCh: top ? top.ch : 0, floors: n };
}

function wk(kind, w){ var L = (kind === "cok" ? COK : WORKS[kind]) || []; for (var i = 0; i < L.length; i++) if (L[i].w === w) return L[i]; return null; }
function hex(c){ return "#" + ("000000" + c.toString(16)).slice(-6); }
function clamp01(v){ return v < 0 ? 0 : v > 1 ? 1 : v; }
function lerp3(a, b, t){ return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function len3(a, b){ return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); }
function dirName(n){ try { if (typeof compassWord === "function") return compassWord(n); } catch(e){} return Math.abs(n[0]) >= Math.abs(n[1]) ? (n[0] > 0 ? "右" : "左") : (n[1] > 0 ? "下" : "上"); }

/* ---------- 部品（屋根のふち・軒天・雨樋・屋根・外壁）の形 ---------- */
function roofRes(){ try { var R = G.ROOF973; if (!R || !R.res) return null; var r = R.res(); return r && r.ok ? r : null; } catch(e){ return null; } }
function hAtUp(r, x, y, up){ try { var h = G.ROOF973.hAt(r, x, y); return (h === null || h === undefined) ? null : h + up; } catch(e){ return null; } }
function chain(segs, u){   /* 辺の向き u にそろえて並べる */
  return segs.map(function(s){ var a = s[0], b = s[1], t; if ((b[0] - a[0]) * u[0] + (b[1] - a[1]) * u[1] < 0){ t = a; a = b; b = t; } return [a, b]; })
    .sort(function(p, q){ return ((p[0][0] + p[1][0]) * u[0] + (p[0][1] + p[1][1]) * u[1]) - ((q[0][0] + q[1][0]) * u[0] + (q[0][1] + q[1][1]) * u[1]); });
}
function linePart(k, kind, S, n, x){
  var segs = [], s0 = 0;
  S.forEach(function(s){ var L = len3(s[0], s[1]); if (L < 1) return; segs.push({ a: s[0], b: s[1], s0: s0, len: L }); s0 += L; });
  var p = { k: k, kind: kind, segs: segs, L: s0, n: n, fids: [] };
  if (x) Object.keys(x).forEach(function(key){ p[key] = x[key]; });
  p.name = KN[kind] + "（" + (p.dir || "") + (p.geya ? "・下屋" : "") + "）";
  return p;
}
/* CAD-1192（翔伍 12/16「軒下まで選択されてないけど、ちゃんとして」）：いちばん上の階の外壁は、天井の高さで止めず、屋根の下（軒天・妻の三角）まで。
   屋根の高さ（ROOF973.hAt）を壁ぞいに455ごとに見て、上の端の形（tp＝[壁の端からの長さ, 高さ]）にする。見積の面積（hEst）もこの形から（今までは天井高＋300の目安） */
function topTops1192(g, r, up){
  var n = g.floors || 1;
  g.faces.forEach(function(f){
    if (f.fl !== n) return;
    var low = f.z1, k = Math.max(1, Math.ceil(f.L / 455)), tp = [], mx = low, A = 0, i;
    for (i = 0; i <= k; i++){ var u = f.L * i / k, h = hAtUp(r, f.a[0] + f.ux * u + f.n[0] * 60, f.a[1] + f.uy * u + f.n[1] * 60, up), z = (h === null || !isFinite(h)) ? low : Math.max(low, h - 120); tp.push([Math.round(u), Math.round(z)]); if (z > mx) mx = z; }
    for (i = 1; i < tp.length; i++) A += (tp[i][0] - tp[i - 1][0]) * ((tp[i][1] + tp[i - 1][1]) / 2 - Math.max(f.z0, 0));
    if (!(A > 0)) return;
    f.tp = tp; f.z1 = Math.round(mx); f.hEst = A / f.L + (f.z0 < 0 ? 100 : 0);   /* 1階は水切りの分（今までと同じ＋100） */
  });
}
function partsOf(g){
  var out = [], by = {}, r = roofRes(), up = g.up || 0, top = g.floors || 1, gut = [], dsp = [], topFaces = [];
  if (r) try { topTops1192(g, r, up); } catch(e){}
  var add = function(p){ if (!p || !(p.L > 30) && p.kind !== "yane" && p.kind !== "kabe") return null; out.push(p); by[p.k] = p; return p; };
  g.faces.forEach(function(f){ var p = { k: "kabe:" + f.id, kind: "kabe", face: f, segs: [], L: f.L, n: f.n, fids: [f.id], name: "外壁（" + dirName(f.n) + (g.floors > 1 ? "・" + f.fl + "階" : "") + "）" }; add(p); if (f.fl === top) topFaces.push(f.id); });
  if (r && r.P0 && r.P0.length > 2){
    var P0 = r.P0, Eo = r.eaveOrg || [], t0 = r.t0 || [], noki = (r.prm && r.prm.noki) || 450, ker = (r.prm && r.prm.keraba) || 300, segsFor = {};
    var put = function(o, A, B){ if (o == null || o < 0) return; (segsFor[o] = segsFor[o] || []).push([[A[0], A[1], A[2] + up], [B[0], B[1], B[2] + up]]); };
    (r.lines || []).forEach(function(l){ if (l.k !== "kera" && l.k !== "mizu") return; var oL = Eo[l.L], oR = Eo[l.R], o = (oL >= 0 && t0[oL] === "k") ? oL : (oR >= 0 && t0[oR] === "k") ? oR : -1; put(o, l.a, l.b); });   /* 破風：屋根の横（ケラバ）と、片流れの高い側（水上） */
    (r.faces || []).forEach(function(f){ var o = f.e, Q = f.poly, i; if (o == null || o < 0 || t0[o] !== "n") return;   /* 鼻隠し・雨樋：軒先の線 */
      for (i = 0; i < Q.length; i++){ var a = Q[i], b = Q[(i + 1) % Q.length]; if (Math.abs(a[2] - f.zE) < 1 && Math.abs(b[2] - f.zE) < 1 && Math.hypot(b[0] - a[0], b[1] - a[1]) > 30) put(o, a, b); } });
    Object.keys(segsFor).forEach(function(ok){
      var o = +ok, t = t0[o], a = P0[o], b = P0[(o + 1) % P0.length], L0 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / L0, (b[1] - a[1]) / L0];
      var n = [u[1], -u[0]]; if (inP((a[0] + b[0]) / 2 + n[0] * 25, (a[1] + b[1]) / 2 + n[1] * 25, P0)) n = [-n[0], -n[1]];
      var S = chain(segsFor[o], u), dir = dirName(n), fid = top + "-" + o, kind = t === "k" ? "hafu" : "hana", D = t === "n" ? noki : ker, x;
      x = add(linePart(kind + ":r" + o, kind, S, n, { o: o, dir: dir })); if (x) x.fids = [fid];
      if (D - 76 > 60){ x = add(linePart("noki:r" + o, "noki", S, n, { o: o, dir: dir, dep: D - 76, D: D })); if (x) x.fids = [fid]; }
      if (t === "n"){ x = add(linePart("toi:r" + o, "toi", S, n, { o: o, dir: dir })); if (x){ x.fids = [fid];
        S.forEach(function(s){ gut.push({ a: s[0], b: s[1], n: n }); });
        var zt = Math.max.apply(null, S.map(function(s){ return Math.max(s[0][2], s[1][2]); })), zb = zt - 168, ends = L0 > 9000 ? [0, 1] : [1];   /* 竪樋：軒の端（長い軒は両端）。壁ぎわを地面まで */
        ends.forEach(function(e){ var c = e ? b : a, sg = e ? -1 : 1, w = [c[0] + u[0] * sg * 300 + n[0] * 60, c[1] + u[1] * sg * 300 + n[1] * 60], gg = [c[0] + u[0] * sg * 300 + n[0] * (D + 70), c[1] + u[1] * sg * 300 + n[1] * (D + 70), zb];
          dsp.push({ g: gg, w: w, z1: zb - 40, z0: GLV + 40 }); }); } }
    });
    var yp = { k: "yane", kind: "yane", name: "屋根", segs: [], L: 1, n: [0, 0], fids: topFaces.slice(), area: (r.tot && r.tot.area) || 0, top: (r.top || 0) + up,
      pg: (r.faces || []).map(function(f){ return f.poly.map(function(q){ return [q[0], q[1], q[2] + up + 15]; }); }) };
    add(yp);
  }
  if (g.floors > 1) g.faces.forEach(function(f){ if (f.fl !== 1 || !f.top) return;   /* 下屋（上に2階が無い1階の辺）：ふたのふちに鼻隠し・雨樋 */
    var S = [[[f.a[0], f.a[1], STORY()], [f.b[0], f.b[1], STORY()]]], dir = dirName(f.n), x;
    x = add(linePart("hana:g" + f.id, "hana", S, f.n, { dir: dir, geya: 1 })); if (x) x.fids = [f.id];
    x = add(linePart("toi:g" + f.id, "toi", S, f.n, { dir: dir, geya: 1 })); if (x){ x.fids = [f.id]; gut.push({ a: S[0][0], b: S[0][1], n: f.n }); }
  });
  return { list: out, by: by, r: r, up: up, top: top, topFaces: topFaces, gut: gut, dsp: dsp };
}
function subSegs(p, u0, u1){ var out = []; p.segs.forEach(function(s){ var a0 = Math.max(u0, s.s0), a1 = Math.min(u1, s.s0 + s.len); if (a1 - a0 < 1) return; out.push([lerp3(s.a, s.b, (a0 - s.s0) / s.len), lerp3(s.a, s.b, (a1 - s.s0) / s.len)]); }); return out; }
function quadsOf(p, u0, u1, grow){   /* 部品の形（印・光る所）。grow＝光らせる時に少し大きく */
  var Q = [], g = grow || 0, n = p.n;
  subSegs(p, u0, u1).forEach(function(s){ var A = s[0], B = s[1], o, zi;
    if (p.kind === "hafu" || p.kind === "hana"){ o = 18 + g; Q.push([[A[0] + n[0] * o, A[1] + n[1] * o, A[2] + 10 + g], [B[0] + n[0] * o, B[1] + n[1] * o, B[2] + 10 + g], [B[0] + n[0] * o, B[1] + n[1] * o, B[2] - 150 - g], [A[0] + n[0] * o, A[1] + n[1] * o, A[2] - 150 - g]]); }
    else if (p.kind === "toi"){ o = 132 + g; Q.push([[A[0] + n[0] * o, A[1] + n[1] * o, A[2] - 64 + g], [B[0] + n[0] * o, B[1] + n[1] * o, B[2] - 64 + g], [B[0] + n[0] * o, B[1] + n[1] * o, B[2] - 176 - g], [A[0] + n[0] * o, A[1] + n[1] * o, A[2] - 176 - g]]); }
    else if (p.kind === "noki"){ zi = function(q){ var h = PT ? hAtUp(PT.r, q[0] - n[0] * (p.dep + 2), q[1] - n[1] * (p.dep + 2), PT.up) : null; return (h === null ? q[2] : h) - TK - 8 - g; };
      Q.push([[A[0], A[1], A[2] - TK - 8 - g], [B[0], B[1], B[2] - TK - 8 - g], [B[0] - n[0] * p.dep, B[1] - n[1] * p.dep, zi(B)], [A[0] - n[0] * p.dep, A[1] - n[1] * p.dep, zi(A)]]); }
  });
  return Q;
}
function pickPt(p, q){   /* 部品の見えている所（なぞる時・拾う時の線） */
  var n = p.n;
  if (p.kind === "toi") return [q[0] + n[0] * 70, q[1] + n[1] * 70, q[2] - 120];
  if (p.kind === "noki") return [q[0] - n[0] * p.dep / 2, q[1] - n[1] * p.dep / 2, q[2] - TK - 20];
  return [q[0] + n[0] * 18, q[1] + n[1] * 18, q[2] - 70];
}
function pickData(T2){   /* 立体の側へ：押して拾うための線と面 */
  return T2.list.filter(function(p){ return p.kind !== "kabe"; }).map(function(p){
    var ln = p.segs.map(function(s){ var a = pickPt(p, s.a), b = pickPt(p, s.b); return [a[0], a[1], a[2], b[0], b[1], b[2]]; });
    var pg = p.kind === "yane" ? p.pg : p.kind === "noki" ? quadsOf(p, 0, p.L, 0) : [];
    return { k: p.k, ln: ln, pg: pg };
  });
}
function hlQuads(p){
  if (p.kind === "kabe"){ var f = p.face, o = 116, ax = f.a[0] + f.n[0] * o, ay = f.a[1] + f.n[1] * o, bx = f.b[0] + f.n[0] * o, by = f.b[1] + f.n[1] * o;
    if (f.tp && f.tp.length > 1) return f.tp.slice(1).map(function(t, i){ var s = f.tp[i], x0 = ax + f.ux * s[0], y0 = ay + f.uy * s[0], x1 = ax + f.ux * t[0], y1 = ay + f.uy * t[0]; return [[x0, y0, f.z0], [x1, y1, f.z0], [x1, y1, t[1]], [x0, y0, s[1]]]; });   /* CAD-1192：屋根の下までの形 */
    return [[[ax, ay, f.z0], [bx, by, f.z0], [bx, by, f.z1], [ax, ay, f.z1]]]; }
  if (p.kind === "yane") return p.pg.map(function(P){ return P.map(function(q){ return [q[0], q[1], q[2] + 20]; }); });
  return quadsOf(p, 0, p.L, 10);
}

/* ---------- 記録 ---------- */
function st(){   /* 記録（無ければ作る） */
  var s = S_(); if (!s) return null;
  var o = peek(); if (!o) o = s.soto1091 = {};
  if (!Array.isArray(o.sel)) o.sel = [];
  return o;
}
function migrate(o){   /* 前の形（道具×面：o.w）を、押した部品の形（o.sel）に1回だけ直す */
  if (!o || !o.w || typeof o.w !== "object" || !PT) return;
  var W = o.w, add = function(p, w){ if (PT.by[p] && !o.sel.some(function(e){ return e.p === p && e.w === w; })) o.sel.push({ p: p, w: w, r: null }); };
  Object.keys(W.hari || {}).forEach(function(id){ add("kabe:" + id, "hari"); });
  Object.keys(W.nuri || {}).forEach(function(id){ add("kabe:" + id, "nuri"); });
  Object.keys(W.caulk || {}).forEach(function(id){ if (!(W.hari && W.hari[id])) add("kabe:" + id, "uchi"); });
  [["hafu", "nuri"], ["noki", "nuri"], ["toi", "kae"]].forEach(function(kw){ Object.keys(W[kw[0]] || {}).forEach(function(id){
    var m = /^(\d+)-(\d+)$/.exec(id); if (!m) return; var onTop = +m[1] === PT.top, i = m[2];
    var c = kw[0] === "hafu" ? (onTop ? ["hafu:r" + i, "hana:r" + i] : ["hana:g" + id]) : kw[0] === "noki" ? ["noki:r" + i] : (onTop ? ["toi:r" + i] : ["toi:g" + id]);
    for (var j = 0; j < c.length; j++) if (PT.by[c[j]]){ add(c[j], kw[1]); break; } }); });
  delete o.w; delete o.cur;
}
function prune(o){ if (!PT) return; o.sel = o.sel.filter(function(e){ return e && PT.by[e.p]; }); }   /* もう無い部品の印は消す（外形を描き直した時） */

/* ---------- 屋根の工事（屋根の画面と同じ記録：RW974） ---------- */
function roofWork(){ try { var R = G.RW974; if (!R || !R.W || !R.active) return null; var s = S_(); if (!s || s.mode === "zo" || !s.roof973 || !s.roof973.w) return null; var w = R.W(); return w && R.active(w) ? w : null; } catch(e){ return null; } }
function roofMode(w){ return w.mode === "toso" ? "toso" : w.mode === "cover" ? "cover" : "fuki"; }
function ngRoof(m, now){
  if (m === "cover" && (now === "kawara" || now === "cement")) return (now === "cement" ? "セメント瓦" : "瓦") + "の上には重ねて葺けません（凸凹で平らに張れないため。葺き替えになります）";
  if (m === "toso" && now === "kawara") return "瓦（焼き物）は塗りません（塗らなくても色があせないため）";
  return "";
}
function setRoof(work, now){
  var s = S_(), R = G.RW974; if (!s || !R || !R.W) return false;
  if (s.mode === "zo"){ say("新築・増築の屋根は、屋根の画面で屋根材を選びます"); return false; }
  var w = R.W(); if (!w) return false;
  if (now) w.now = now;
  if (work === null){ w.mode = "fuki"; w.aft = null; }
  else { var ng = ngRoof(work, w.now); if (ng){ say(ng); return false; } w.mode = work; if (work === "fuki"){ if (!w.aft) w.aft = "metal"; if (!w.sel) w.sel = "roof"; } }
  try { if (R.fix) R.fix(w); } catch(e){}
  s.roof973 = s.roof973 || {}; s.roof973.on = true;
  try { R.syncEx(); } catch(e){}
  return true;
}

/* ---------- 数量 ---------- */
function qty(){
  var o = st(); if (!o || !GEO || !PT) return null;
  var q = { kabe: { nuri: [], hari: [], kasane: [] }, cok: { uchi: [], mashi: [] }, line: {}, fix: 0 }, flags = {}, zmax = null, R = {};
  var zup = function(z){ if (zmax === null || z > zmax) zmax = z; };
  o.sel.forEach(function(e){ var p = PT.by[e.p]; if (!p) return;
    p.fids.forEach(function(id){ flags[id] = 1; });
    if (p.kind === "kabe"){ if (q.kabe[e.w]) q.kabe[e.w].push(p.face); else if (q.cok[e.w]) q.cok[e.w].push(p.face); zup(p.face.z1); return; }
    p.segs.forEach(function(s){ zup(s.a[2]); zup(s.b[2]); });
    if (e.w === "fix"){ q.fix++; return; }
    var k = e.p + "|" + e.w; (R[k] = R[k] || { p: p, w: e.w, rs: [] }).rs.push(e.r ? [Math.max(0, Math.min(e.r[0], e.r[1])), Math.min(p.L, Math.max(e.r[0], e.r[1]))] : [0, p.L]);
  });
  Object.keys(R).forEach(function(k){ var x = R[k], L = 0, cur = null;   /* 同じ部品・同じ工事は、重なった所を1回に */
    x.rs.sort(function(a, b){ return a[0] - b[0]; }).forEach(function(r){ if (!cur){ cur = r.slice(); return; } if (r[0] <= cur[1]) cur[1] = Math.max(cur[1], r[1]); else { L += cur[1] - cur[0]; cur = r.slice(); } }); if (cur) L += cur[1] - cur[0];
    var kk = x.p.kind + ":" + x.w, y = q.line[kk] = q.line[kk] || { len: 0, area: 0, n: 0 }; y.len += L / 1000; y.n++; if (x.p.kind === "noki") y.area += L / 1000 * (x.p.D / 1000);
  });
  var rw = roofWork(); if (rw && PT.by.yane){ PT.by.yane.fids.forEach(function(id){ flags[id] = 1; }); zup(PT.by.yane.top); }
  var area = function(L){ var A = 0, W = 0, Ls = 0; L.forEach(function(f){ A += f.L * f.hEst / 1e6; W += f.winA; Ls += f.L / 1000; }); return { n: L.length, gross: A, win: Math.min(W, A), net: Math.max(0, A - W), len: Ls }; };
  var cl = function(L){ var s = 0; L.forEach(function(f){ s += (Math.max(1, Math.round(f.L / 3030)) + 1) * f.hEst / 1000 + f.winP; }); return s; };   /* 縦の目地（約3mごと＋両端）＋窓まわり */
  q.nuri = area(q.kabe.nuri); q.hari = area(q.kabe.hari); q.kasane = area(q.kabe.kasane); q.uchiLen = cl(q.cok.uchi); q.mashiLen = cl(q.cok.mashi);
  q.any = Object.keys(flags).length; q.H = zmax === null ? 0 : (zmax - GLV) / 1000; q.zmax = zmax;
  /* 足場：選んだ物をまとめて1回。階ごとの輪で、工事のある辺（上下の階の同じ側も含む）の長さがいちばん長い輪で数える */
  var best = null, fls = {}; GEO.faces.forEach(function(f){ (fls[f.fl] = fls[f.fl] || []).push(f); });
  Object.keys(fls).forEach(function(k){
    var Rg = fls[k], flag = Rg.map(function(f){ return !!(flags[f.id] || (f.above && flags[f.above]) || GEO.faces.some(function(h){ return h.above === f.id && flags[h.id]; })); });
    var L = 0, runs = 0, all = flag.length > 0 && flag.every(Boolean); flag.forEach(function(v, i){ if (v){ L += Rg[i].L / 1000; if (!flag[(i + flag.length - 1) % flag.length]) runs++; } });
    if (L > 0 && (!best || L > best.L)) best = { L: L, runs: Math.max(1, runs), all: all, k: +k, flag: flag, faces: Rg };
  });
  q.ashL = best ? best.L + (best.all ? 7.2 : 1.8 * best.runs) : 0; q.ashA = best ? q.ashL * (q.H + 1) : 0; q.best = best;
  return q;
}

/* ---------- 見積へ（追加の工事の、印を付けた行） ---------- */
function syncExtras(q, o){
  var s = S_(), old = {}, out = [], e;
  if (!s || typeof EXT === "undefined" || !q) return;
  s.extras = (s.extras || []).filter(function(x){ if (x && x.soto1091){ old[x.k] = x; return false; } return true; });
  var ash = o.ashi !== false && q.ashA > 0;
  var mk = function(k){ if (!EXT[k]) return null; var x = old[k]; if (!x){ x = { k: k, soto1091: 1 }; EXT[k].f.forEach(function(f){ x[f[0]] = f[3]; }); Object.assign(x, JSON.parse(JSON.stringify(EXT[k].d))); } x.ashiba = ash; x.ashA = ash ? r1(q.ashA) : 0; if (k !== "toi") x.H = r1(q.H); out.push(x); return x; };   /* 足場：どの行にも同じ面積（見積の側は「いちばん大きい分で、まとめて1回」＝二重に数えない） */
  var L = function(k){ return (q.line[k] && q.line[k].len) || 0; };
  if (q.hari.n){ e = mk("gaiheki"); e.w = r2(q.hari.len); e.h = r2(q.hari.gross / q.hari.len); e.minus = r2(q.hari.win); }
  if (q.kasane.n && (e = mk("kabeCover"))){ e.w = r2(q.kasane.len); e.h = r2(q.kasane.gross / q.kasane.len); e.minus = r2(q.kasane.win); }
  var fM = L("hafu:nuri") + L("hana:nuri") + L("toi:nuri"), nA = (q.line["noki:nuri"] && q.line["noki:nuri"].area) || 0;
  if (q.nuri.n || fM > 0 || nA > 0){ e = mk("tosou"); e.w = r2(q.nuri.len); e.h = q.nuri.n ? r2(q.nuri.gross / q.nuri.len) : 0; e.minus = r2(q.nuri.win); e.nA = r2(nA); e.fM = r1(fM); e.senjo = q.nuri.n > 0; if (!old.tosou) e.yA = 0; }
  if (q.uchiLen > 0 || q.mashiLen > 0){ e = mk("caulk"); e.len = r1(q.uchiLen); e.mashi = r1(q.mashiLen); }
  var tk = L("toi:kae"); if (tk > 0){ e = mk("toi"); e.len = r1(tk); var tn = Math.max(1, Math.round(tk / 7)); if (!(old.toi && old.toi.tn0 != null && old.toi.tn !== old.toi.tn0)) e.tn = tn; e.tn0 = tn; e.th = r1(q.H); }   /* 竪樋：軒樋 7m ごとに1本の目安（追加の工事の画面で本数を直した時は、その本数のまま） */
  var nh = q.line["noki:hari"]; if (nh && nh.len > 0){ e = mk("nokiten"); e.len = r1(nh.len); e.d = r2(nh.area / nh.len); }
  var mki = L("hafu:maki") + L("hana:maki"), kae = L("hafu:kae") + L("hana:kae");
  if ((mki > 0 || kae > 0 || q.fix > 0) && (e = mk("futai1156"))){ e.maki = r1(mki); e.kae = r1(kae); e.toiFix = q.fix; }
  s.extras = s.extras.concat(out);
}
function price(){   /* 外の工事の分の見積（税込）：印の行（と屋根の工事）がある時と無い時の差 */
  var s = S_(), keep, a = 0, b = 0;
  if (!s || typeof calc !== "function") return null;
  keep = s.extras || [];
  var mine = function(x){ return x && (x.soto1091 || (x.k === "yane" && x.r973)); };
  if (!keep.some(mine)) return 0;
  var tot = function(){ var m = Math.round(calc().mitsu || 0); return m + Math.round(m * .1); };   /* 立体の［見積もり］と同じ数え方（税込） */
  var o = peek();
  if (o && o.only){ try { return tot(); } catch(e){ return null; } }   /* 外の工事だけの見積：見積の合計がそのまま外の工事 */
  try { s.extras = keep.filter(function(x){ return !mine(x); }); b = tot(); } catch(e){ b = 0; }
  s.extras = keep;
  try { a = tot(); } catch(e){ return null; }
  return Math.max(0, a - b);
}

/* ---------- 立体へ（形・印・光） ---------- */
function marksOf(){
  var o = st(), M = { f: {}, q: [], hl: [] }; if (!o || !PT) return M;
  o.sel.forEach(function(e){ var p = PT.by[e.p], w; if (!p) return;
    if (p.kind === "kabe"){ var m = M.f[p.face.id] = M.f[p.face.id] || { fill: null, lines: null }; if ((w = wk("kabe", e.w))) m.fill = w.c; else if (wk("cok", e.w)) m.lines = C_COK; return; }
    if (!(w = wk(p.kind, e.w))) return;
    M.q.push({ c: w.c, o: .9, q: quadsOf(p, e.r ? Math.min(e.r[0], e.r[1]) : 0, e.r ? Math.max(e.r[0], e.r[1]) : p.L) });
  });
  var rw = roofWork(), yp = PT.by.yane; if (rw && yp){ var w3 = wk("yane", roofMode(rw)); M.q.push({ c: w3.c, o: .42, q: yp.pg.map(function(P){ return P.map(function(q){ return [q[0], q[1], q[2] + 12]; }); }) }); }
  var cp = CARD && PT.by[CARD.k];
  if (cp){
    if (TR && TR.u0 != null){ var w4 = wk(cp.kind, CARD.w) || { c: C_KAE }; M.hl.push({ c: 0xFFC400, o: .45, q: quadsOf(cp, 0, cp.L, 4) }); M.hl.push({ c: w4.c, o: .95, q: quadsOf(cp, Math.min(TR.u0, TR.u1), Math.max(TR.u0, TR.u1), 9) }); }
    else M.hl.push({ c: 0xFFC400, o: cp.kind === "kabe" || cp.kind === "yane" ? .35 : .92, q: hlQuads(cp) });
  }
  M.ashi = ASH3D;   /* 立体の足場（見積の足場と同じ所） */
  if (FLASH) FLASH.forEach(function(k){ var p = PT.by[k]; if (p) M.hl.push({ c: 0xFFC400, o: p.kind === "kabe" || p.kind === "yane" ? .35 : .92, q: hlQuads(p) }); });
  return M;
}
function feed(){   /* 立体へ、面と、足りない外壁（階の間・2階）と、部品（屋根のふち・雨樋）を渡す。外の工事を開いていなくても渡す（外を歩く時に、2階・屋根・雨樋が見えるように） */
  var r = R3(); if (!r || !r.soto) return null;
  var g = geo(); PT = partsOf(g);
  try { r.soto.set({ faces: g.faces.map(function(f){ return { id: f.id, a: f.a, b: f.b, n: f.n, z0: f.z0, z1: f.z1, tp: f.tp || null }; }), skins: g.skins, lids: g.lids, up: g.up, upCh: g.upCh, parts: pickData(PT), gut: PT.gut, dsp: PT.dsp }); } catch(e){ try { console.warn("[CAD-1161]", e); } catch(x){} }
  return g;
}
function showMarks(){ try { var r = R3(); if (r && r.soto) r.soto.mark(marksOf()); } catch(e){ try { console.warn("[CAD-1161]", e); } catch(x){} } }
function push3d(){
  var o = st(); if (!R3() || !o) return;
  GEO = feed(); if (!GEO) return; migrate(o); prune(o);
  try { ASH3D = ash3dOf(qty(), o); } catch(e){ ASH3D = null; }
  showMarks();
}
/* CAD-1163（翔伍 12/16「足場も現場にかかってる様に本物ぽく出して欲しいのに」）：見積の足場と同じ所・同じ高さに、立体の足場を出す。
   輪：見積の足場と同じ輪（工事のある辺の長さがいちばん長い階の外形）。工事のある辺だけ（ぜんぶなら1周）、端は900mm延ばす（見積の「端の分」と同じ）。
   離れ：軒の出をよけて、壁から（軒の出＋120mm、400〜800mm）。幅：くさび式600・枠組900。高さ：いちばん高い工事の所＋上乗せ（足場の設定、無ければ1m）。
   段：くさび式1.9m（足場屋さん向けは1.8m）・枠組1.7m。養生シート：足場の設定のまま（メッシュ／防音）。 */
function ash3dOf(q, o){
  var s = S_(); if (!s || !q || !q.best || !o || o.ashi === false || !(q.ashA > 0) || q.zmax === null) return null;
  var fl = null; floorsOf().forEach(function(x){ if (x.k === q.best.k) fl = x; }); if (!fl || !fl.P || fl.P.length < 3) return null;
  var P = fl.P, n = P.length, N = [], i, fe = [];
  for (i = 0; i < n; i++){ var a = P[i], b = P[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nv = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L]; if (inP((a[0] + b[0]) / 2 + nv[0] * 25, (a[1] + b[1]) / 2 + nv[1] * 25, P)) nv = [-nv[0], -nv[1]]; N.push(nv); fe.push(null); }
  q.best.faces.forEach(function(f, j){ if (f.i >= 0 && f.i < n) fe[f.i] = !!q.best.flag[j]; });
  for (i = 0; i < n; i++) if (fe[i] === null) fe[i] = !!fe[(i + n - 1) % n];   /* 短い辺（面にならない）は前の辺に合わせる */
  var off = function(d){ var O = []; for (var j = 0; j < n; j++){ var n1 = N[(j + n - 1) % n], n2 = N[j], k = d / Math.max(.2, 1 + n1[0] * n2[0] + n1[1] * n2[1]); O.push([Math.round(P[j][0] + (n1[0] + n2[0]) * k), Math.round(P[j][1] + (n1[1] + n2[1]) * k)]); } return O; };
  var rp = PT && PT.r && PT.r.prm, ov = rp ? Math.max(+rp.noki || 0, +rp.keraba || 0) : 0, din = Math.min(800, Math.max(400, ov + 120)), waku = s.ashK === "waku", W = waku ? 900 : 600;
  var I = off(din), Ou = off(din + W), paths = [];
  if (fe.every(Boolean)) paths.push({ a: I, b: Ou, closed: 1 });
  else {
    var u = fe.indexOf(false);
    for (var c = 1; c <= n; c++){ var e0 = (u + c) % n; if (!fe[e0] || fe[(e0 + n - 1) % n]) continue;   /* 工事のある辺の続きの、始めの辺 */
      var e1 = e0; while (fe[(e1 + 1) % n] && (e1 + 1) % n !== e0) e1 = (e1 + 1) % n;
      var A = [], B = [], j2 = e0; while (true){ A.push(I[j2]); B.push(Ou[j2]); if (j2 === (e1 + 1) % n) break; j2 = (j2 + 1) % n; }
      var ext = function(L2, k1, k2){ var p1 = L2[k1], p2 = L2[k2], d = Math.hypot(p1[0] - p2[0], p1[1] - p2[1]) || 1; L2[k1] = [Math.round(p1[0] + (p1[0] - p2[0]) / d * 900), Math.round(p1[1] + (p1[1] - p2[1]) / d * 900)]; };   /* 端を900mm延ばす */
      ext(A, 0, 1); ext(B, 0, 1); ext(A, A.length - 1, A.length - 2); ext(B, B.length - 1, B.length - 2);
      paths.push({ a: A, b: B, closed: 0 }); }
  }
  if (!paths.length) return null;
  var up = s.ashUp == null ? 1000 : +s.ashUp, sh = s.ashSheet === true ? "mesh" : (s.ashSheet || "");
  return { paths: paths, z0: GLV, zw: Math.round(q.zmax), zt: Math.round(q.zmax + (up > 0 ? up : 1000)), lift: waku ? 1700 : (s.ashPro ? 1800 : 1900), W: W, waku: waku ? 1 : 0, sheet: sh };
}

/* ---------- 変えた時 ---------- */
function commit(){
  var o = st(), s = S_(); if (!o || !s) return;
  if (!GEO || !PT) push3d();
  BUSY = true;
  try {
    var q = qty(); syncExtras(q, o);
    try { ASH3D = ash3dOf(q, o); } catch(e){ ASH3D = null; }
    try { save(); } catch(e){}
    try { if (typeof drawExtras === "function" && document.getElementById("exList")) drawExtras(); } catch(e){}
    showMarks(); paint();
  } finally { setTimeout(function(){ BUSY = false; }, 0); }
  clearTimeout(TM); TM = setTimeout(function(){ PRICE = price(); paintPrice(); }, 120);
}
function same(a, b){ return a.p === b.p && a.w === b.w && !a.r && !b.r; }
function addSel(p, w, r, all){   /* 選んだ工事を入れる。all＝同じ種類の部品ぜんぶ */
  var o = st(); if (!o || !PT) return;
  var tg = all ? PT.list.filter(function(x){ return x.kind === p.kind; }) : [p], isC = !!wk("cok", w), isMain = p.kind === "kabe" && !isC;
  if (!r && !all && o.sel.some(function(e){ return same(e, { p: p.k, w: w }); })){ say("もう入っています"); closeCard(); return; }
  if (!all && isC && o.sel.some(function(e){ return e.p === p.k && (e.w === "hari" || e.w === "kasane"); })){ say("張り替え・重ね張りの面は、コーキングも新しくなります（見積に入っています）"); closeCard(); return; }
  undoPt();
  tg.forEach(function(x){
    if (x.kind === "kabe"){
      o.sel = o.sel.filter(function(e){ if (e.p !== x.k) return true; if (isMain && wk("kabe", e.w)) return false; if (isC && wk("cok", e.w)) return false; if (isMain && (w === "hari" || w === "kasane") && wk("cok", e.w)) return false; return true; });
      if (isC && o.sel.some(function(e){ return e.p === x.k && (e.w === "hari" || e.w === "kasane"); })) return;   /* 張り替え・重ね張りの面は、コーキングも新しくなる（見積に入っている） */
      o.sel.push({ p: x.k, w: w, r: null }); return;
    }
    if (!r) o.sel = o.sel.filter(function(e){ return !(e.p === x.k && e.w === w); });   /* ぜんぶにしたら、同じ工事の一部の印は1つにまとめる */
    if (r && o.sel.some(function(e){ return e.p === x.k && e.w === w && !e.r; })) return;
    o.sel.push({ p: x.k, w: w, r: r ? [Math.round(Math.min(r[0], r[1])), Math.round(Math.max(r[0], r[1]))] : null });
  });
  var wn = (wk(p.kind === "kabe" && isC ? "cok" : p.kind, w) || {}).n || "";
  say((all ? KN[p.kind] + "ぜんぶ" : p.name) + "：" + (isC ? "コーキング " : "") + wn + (r ? " " + f1(Math.abs(r[1] - r[0]) / 1000) + "m" : "") + " を入れました");
  closeCard(true); commit();
}
function delSel(i){ var o = st(); if (!o || !o.sel[i]) return; undoPt(); o.sel.splice(i, 1); commit(); }
function paintAll(){   /* 家まるごと塗装：外壁・破風・鼻隠し・軒天・雨樋を「塗る」、外壁の目地を「打ち替え」（もう一度で外す） */
  var o = st(); if (!o || !PT) return;
  var KS = ["kabe", "hafu", "hana", "noki", "toi"], tg = PT.list.filter(function(p){ return KS.indexOf(p.kind) >= 0; });
  if (!tg.length){ say("先に、家の形を描いてください"); return; }
  var on = tg.every(function(p){ return o.sel.some(function(e){ return e.p === p.k && e.w === "nuri" && !e.r; }); });
  undoPt();
  if (on){ o.sel = o.sel.filter(function(e){ return !e.pk; }); say("家まるごと塗装を外しました"); }
  else {
    tg.forEach(function(p){
      if (p.kind === "kabe") o.sel = o.sel.filter(function(e){ return !(e.p === p.k && (e.w === "hari" || e.w === "kasane")); });
      if (!o.sel.some(function(e){ return e.p === p.k && e.w === "nuri" && !e.r; })) o.sel.push({ p: p.k, w: "nuri", r: null, pk: 1 });
      if (p.kind === "kabe" && !o.sel.some(function(e){ return e.p === p.k && wk("cok", e.w); })) o.sel.push({ p: p.k, w: "uchi", r: null, pk: 1 });
    });
    say("家まるごと塗装：外壁・破風・鼻隠し・軒天・雨樋を塗る、目地のコーキングを打ち替えにしました（足場・洗浄も入ります）");
  }
  closeCard(true); commit();
}

/* ---------- 帯（立体の下のボタンの列のすぐ上。絵には被らない） ---------- */
var BTN = "min-height:40px;padding:0 10px;border-radius:10px;border:2px solid #C9D2DC;background:#fff;color:#18202A;font:700 13.5px system-ui,sans-serif;white-space:nowrap;flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;gap:4px";
function el(tag, css, text){ var e = document.createElement(tag); if (css) e.style.cssText = css; if (text != null) e.textContent = text; return e; }
function btn(label, extra, fn, id){ var b = el("button", BTN + (extra ? ";" + extra : ""), label); b.type = "button"; if (id) b.id = id; b.onclick = function(ev){ ev.stopPropagation(); fn(); }; return b; }
function cbtn(label, col, on, fn, id){ var b = btn(label, "", fn, id); b.dataset.c = "1"; b.style.setProperty("--c", hex(col)); b.dataset.on = on ? "1" : "0"; return b; }
/* 白い見た目（simple822）は、立体の中のボタンをぜんぶ白にそろえる決まりなので、色を見せる所だけ、ここで決め直す */
var CSS = "body #rittaiRoot #soto1091Bar button{border-radius:10px!important}"
  + "body #rittaiRoot #soto1091Bar button[data-c]{border:2px solid var(--c)!important;color:var(--c)!important;background-color:#fff!important}"
  + "body #rittaiRoot #soto1091Bar button[data-c][data-on=\"1\"]{background-color:var(--c)!important;color:#fff!important}"
  + "body #rittaiRoot #soto1091Bar button[data-dark=\"1\"]{background-color:#1F2937!important;border-color:#1F2937!important;color:#fff!important}"
  + "body #rittaiRoot #soto1091Bar button[data-chip]{border:1.5px solid var(--c)!important;color:var(--c)!important;background-color:var(--t)!important;border-radius:18px!important;min-height:34px!important}"
  + "body #rittaiRoot #soto1091Bar button[data-ng=\"1\"]{opacity:.42}"
  + "#soto1091Bar .scr1161::-webkit-scrollbar{display:none}";
function css(){ var s = document.getElementById("soto1091css"); if (!s){ s = document.createElement("style"); s.id = "soto1091css"; document.head.appendChild(s); } if (s.textContent !== CSS) s.textContent = CSS; }
function build(){
  css();
  /* 帯の高さは決めておく（押した部品の札は、帯の上に重ねて出す＝立体の大きさが変わって絵が跳ねない。選ぶ間は札が絵に被ってよい決まり） */
  var b = el("div", "position:relative;box-sizing:border-box;height:146px;background:#fff;border-top:1px solid #DCE3EB;padding:6px 8px 6px;display:flex;flex-direction:column;gap:6px;font:13px system-ui,sans-serif;color:#18202A"); b.id = "soto1091Bar";
  return b;
}
function row(css2){ return el("div", "display:flex;align-items:center;gap:6px;min-height:36px" + (css2 ? ";" + css2 : "")); }
function scr(){ var r = row("overflow-x:auto;scrollbar-width:none;flex-wrap:nowrap"); r.className = "scr1161"; return r; }
function qtyTxt(p){ if (!p) return ""; if (p.kind === "kabe") return f1(p.face.L * p.face.hEst / 1e6) + "㎡"; if (p.kind === "yane") return p.area ? f1(p.area) + "㎡" : ""; if (p.kind === "noki") return f1(p.L / 1000) + "m（出" + Math.round(p.D) + "）"; return f1(p.L / 1000) + "m"; }
function groups(){   /* 選んだ物を「部品の種類×工事」でまとめる（下の札） */
  var o = st(), G2 = {}, L = []; if (!o || !PT) return L;
  o.sel.forEach(function(e, i){ var p = PT.by[e.p]; if (!p) return; var isC = p.kind === "kabe" && !!wk("cok", e.w), key = (isC ? "cok" : p.kind) + ":" + e.w, g = G2[key];
    if (!g){ g = G2[key] = { key: key, kind: isC ? "cok" : p.kind, w: e.w, idx: [], parts: [], len: 0, area: 0, n: 0 }; L.push(g); }
    g.idx.push(i); if (g.parts.indexOf(p.k) < 0) g.parts.push(p.k); g.n++;
    if (p.kind === "kabe") g.area += p.face.L * p.face.hEst / 1e6; else g.len += (e.r ? Math.abs(e.r[1] - e.r[0]) : p.L) / 1000; });
  return L;
}
function grpLabel(g){
  var w = wk(g.kind, g.w) || {}, nm = g.kind === "cok" ? "コーキング" : KN[g.kind];
  var qn = g.kind === "kabe" ? g.parts.length + "面 " + f1(g.area) + "㎡" : g.kind === "cok" ? g.parts.length + "面" : g.w === "fix" ? g.n + "か所" : f1(g.len) + "m";
  return nm + " " + w.n + " " + qn;
}
function paint(){
  if (!BAR) return; css();
  BAR.textContent = "";
  if (CARD && PT && PT.by[CARD.k]) return paintCard();
  CARD = null;
  var o = st(), s = S_(); if (!o || !s) return;
  /* 1段目：題・聞くこと・終わる */
  var a = row(); a.id = "soto1091A";
  a.appendChild(el("b", "font-size:14px;flex:0 0 auto", "外の工事"));
  if (canOnly() && o.only == null){ var ask = el("span", "flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:4px;font-size:12.5px;white-space:nowrap;overflow-x:auto"); ask.id = "soto1091Ask"; ask.appendChild(document.createTextNode("見積は？"));
    ask.appendChild(btn("外の工事だけ", "min-height:34px;font-size:12.5px", function(){ setOnly(true); }, "soto1091OnlyY")); ask.appendChild(btn(isRf() ? "内装も一緒" : "新築も一緒", "min-height:34px;font-size:12.5px", function(){ setOnly(false); }, "soto1091OnlyN")); a.appendChild(ask); }
  else a.appendChild(el("span", "flex:1 1 auto;min-width:0;font-size:12.5px;color:#48535F;line-height:1.3", "直したい所を押してください"));
  a.appendChild(btn("終わる", "min-height:36px", function(){ close(); }, "soto1091End"));
  BAR.appendChild(a);
  /* 2段目：選んだ物の札（✕で外す・押すとその部品が光る） */
  var gs = groups(), rw = roofWork(), b2 = scr(); b2.id = "soto1091Chips";
  gs.forEach(function(g){ var w = wk(g.kind, g.w) || { c: C_NURI }, c = btn(grpLabel(g) + "  ✕", "", function(){}); c.dataset.chip = "1"; c.style.setProperty("--c", hex(w.c)); c.style.setProperty("--t", hex(w.c) + "14");
    c.onclick = function(ev){ ev.stopPropagation(); var r0 = c.getBoundingClientRect(); if (ev.clientX > r0.right - 30){ var o2 = st(); undoPt(); var del = {}; g.idx.forEach(function(i){ del[i] = 1; }); o2.sel = o2.sel.filter(function(e, i){ return !del[i]; }); commit(); say(grpLabel(g) + " を外しました"); } else flash(g.parts); };
    b2.appendChild(c); });
  if (rw){ var w5 = wk("yane", roofMode(rw)), cy = btn("屋根 " + w5.n + (PT && PT.by.yane && PT.by.yane.area ? " " + f1(PT.by.yane.area) + "㎡" : "") + "  ✕", "", function(){}); cy.dataset.chip = "1"; cy.style.setProperty("--c", hex(w5.c)); cy.style.setProperty("--t", hex(w5.c) + "14");
    cy.onclick = function(ev){ ev.stopPropagation(); var r0 = cy.getBoundingClientRect(); if (ev.clientX > r0.right - 30){ undoPt(); setRoof(null); commit(); say("屋根の工事を外しました"); } else flash(["yane"]); }; b2.appendChild(cy); }
  if (!gs.length && !rw) b2.appendChild(el("span", "font-size:12.5px;color:#5B6673;white-space:nowrap", "外壁・破風・鼻隠し・軒天・雨樋・屋根を、立体で押して選べます"));
  BAR.appendChild(b2);
  /* 3段目：家まるごと塗装・足場・2階建て・外だけ見積・金額 */
  var c3 = row(); c3.id = "soto1091C";
  var cs = scr(); cs.style.flex = "1 1 auto"; cs.style.minWidth = "0"; cs.id = "soto1091Opts";
  var KS = ["kabe", "hafu", "hana", "noki", "toi"], tg = PT ? PT.list.filter(function(p){ return KS.indexOf(p.kind) >= 0; }) : [], allOn = tg.length > 0 && tg.every(function(p){ return o.sel.some(function(e){ return e.p === p.k && e.w === "nuri" && !e.r; }); });
  var pa = btn("家まるごと塗装", "", paintAll, "soto1091All"); if (allOn) pa.dataset.dark = "1"; cs.appendChild(pa);
  if (isRf() && !has2F(s)){ var f2 = btn("2階建て", "", function(){ var p = st(); undoPt(); p.fl2 = !p.fl2; push3d(); commit(); say(p.fl2 ? "2階建てにしました（1階と同じ形の2階をのせます）" : "平屋にしました"); }, "soto1091Fl2"); if (o.fl2) f2.dataset.dark = "1"; cs.appendChild(f2); }
  var ab = btn("足場", "", function(){ var p = st(); undoPt(); p.ashi = p.ashi === false; commit(); say(p.ashi ? "足場を入れます（選んだ所をまとめて1回）" : "足場を外しました"); }, "soto1091Ashi"); if (o.ashi !== false) ab.dataset.dark = "1"; cs.appendChild(ab);
  if (canOnly() && o.only != null){ var ob = btn("外だけ見積", "", function(){ setOnly(!st().only); }, "soto1091Only"); if (o.only) ob.dataset.dark = "1"; cs.appendChild(ob); }
  var pr = el("b", "flex:0 0 auto;font-size:14px;text-align:right;white-space:nowrap"); pr.id = "soto1091Price";
  c3.appendChild(cs); c3.appendChild(pr); BAR.appendChild(c3);
  paintPrice();
}
function paintCard(){   /* 押した部品の札：何をするか → どこまで → （一部だけなら）なぞる。帯の下に合わせて、上へ伸ばして重ねる */
  var p = PT.by[CARD.k], o = st(); if (!p || !o) return;
  var BOX = el("div", "position:absolute;left:0;right:0;bottom:0;box-sizing:border-box;min-height:100%;background:#fff;border-top:1px solid #DCE3EB;box-shadow:0 -6px 16px rgba(24,32,42,.10);padding:6px 8px 6px;display:flex;flex-direction:column;gap:6px;z-index:5"); BOX.id = "soto1161Card";
  BAR.appendChild(BOX); var BAR0 = BAR; BAR = BOX;
  try { paintCard2(p, o); } finally { BAR = BAR0; }
}
function paintCard2(p, o){
  /* 1段目：名前・長さ・ちがう時・とじる */
  var a = row(); a.appendChild(el("b", "font-size:15px;flex:0 0 auto", p.name)); a.appendChild(el("span", "flex:0 0 auto;font-size:12.5px;color:#5B6673", qtyTxt(p)));
  var al = el("span", "flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:4px;overflow-x:auto;scrollbar-width:none;font-size:11.5px;color:#5B6673;white-space:nowrap");
  if (CARD.alt && CARD.alt.length && CARD.step === "work"){ al.appendChild(document.createTextNode("ちがう時：")); CARD.alt.forEach(function(k){ var q = PT.by[k]; if (!q) return; al.appendChild(btn(KN[q.kind], "min-height:30px;font-size:12px;padding:0 8px", function(){ CARD = { k: k, alt: [CARD.k].concat(CARD.alt.filter(function(x){ return x !== k; })), step: "work" }; paint(); showMarks(); })); }); }
  a.appendChild(al); a.appendChild(btn("✕", "min-height:36px;min-width:40px", function(){ closeCard(); }, "soto1161Close"));
  BAR.appendChild(a);
  /* 2段目：今入っている物（✕で外す） */
  var cur = []; o.sel.forEach(function(e, i){ if (e.p === p.k) cur.push(i); });
  if (p.kind === "yane"){ var rw = roofWork(); if (rw) cur = ["yane"]; }
  if (cur.length && CARD.step === "work"){ var b = scr(); b.appendChild(el("span", "font-size:12px;color:#5B6673", "今："));
    cur.forEach(function(i){ var e = i === "yane" ? null : o.sel[i], w = e ? (wk(p.kind === "kabe" && wk("cok", e.w) ? "cok" : p.kind, e.w) || {}) : wk("yane", roofMode(roofWork())), lb = e ? ((p.kind === "kabe" && wk("cok", e.w) ? "コーキング " : "") + w.n + (e.r ? " " + f1(Math.abs(e.r[1] - e.r[0]) / 1000) + "m" : p.kind === "kabe" ? "" : "（ぜんぶ）")) : w.n;
      var c = btn(lb + "  ✕", "", function(){ if (i === "yane"){ undoPt(); setRoof(null); commit(); } else delSel(i); }); c.dataset.chip = "1"; c.style.setProperty("--c", hex(w.c)); c.style.setProperty("--t", hex(w.c) + "14"); b.appendChild(c); });
    BAR.appendChild(b); }
  var c3 = row("flex-wrap:wrap");
  if (CARD.step === "work"){
    if (p.kind === "yane"){
      var w0 = G.RW974 && G.RW974.W ? G.RW974.W() : null, now = w0 ? w0.now : "kawara";
      var r1r = row("flex-wrap:wrap"); r1r.appendChild(el("span", "font-size:12.5px;color:#48535F", "今の屋根："));
      ROOFNOW.forEach(function(x){ var bb = btn(x[1], "min-height:34px", function(){ var w = G.RW974.W(); w.now = x[0]; try { if (G.RW974.fix) G.RW974.fix(w); } catch(e){} try { save(); } catch(e){} paint(); }); if (now === x[0]) bb.dataset.dark = "1"; r1r.appendChild(bb); });
      BAR.appendChild(r1r);
      c3.appendChild(el("span", "font-size:12.5px;color:#48535F", "どうしますか？"));
      WORKS.yane.forEach(function(w){ var ng = ngRoof(w.w, now), bb = cbtn(w.n, w.c, false, function(){ if (ng){ say(ng); return; } undoPt(); if (setRoof(w.w)){ say("屋根：" + w.n + " を入れました（細かい所は屋根の画面で決められます）"); closeCard(true); commit(); } }); if (ng) bb.dataset.ng = "1"; c3.appendChild(bb); });
      BAR.appendChild(c3); return;
    }
    c3.appendChild(el("span", "font-size:12.5px;color:#48535F", "どうしますか？"));
    WORKS[p.kind].forEach(function(w){ c3.appendChild(cbtn(w.n, w.c, false, function(){ CARD.w = w.w; if (w.w === "fix"){ addSel(p, "fix", null, false); return; } CARD.step = "range"; paint(); })); });
    BAR.appendChild(c3);
    if (p.kind === "kabe"){ var c4 = row(); c4.appendChild(el("span", "font-size:12px;color:#5B6673", "その他：コーキングだけ"));
      COK.forEach(function(w){ c4.appendChild(cbtn(w.n, w.c, false, function(){ CARD.w = w.w; CARD.step = "range"; paint(); })); }); BAR.appendChild(c4); }
    return;
  }
  var isC = p.kind === "kabe" && !!wk("cok", CARD.w), wv = wk(isC ? "cok" : p.kind, CARD.w) || {}, same2 = PT.list.filter(function(x){ return x.kind === p.kind; });
  if (CARD.step === "range"){
    c3.appendChild(el("span", "font-size:12.5px;color:#48535F", KN[p.kind] + "を" + (isC ? "コーキング " : "") + wv.n + " — どこまで？"));
    BAR.appendChild(c3);
    var c5 = row("flex-wrap:wrap");
    if (p.kind === "kabe"){
      c5.appendChild(cbtn("この面 " + qtyTxt(p), wv.c, false, function(){ addSel(p, CARD.w, null, false); }));
      c5.appendChild(cbtn("ぜんぶの面（" + same2.length + "面）", wv.c, false, function(){ addSel(p, CARD.w, null, true); }));
    } else {
      c5.appendChild(cbtn("この1本 " + f1(p.L / 1000) + "m", wv.c, false, function(){ addSel(p, CARD.w, null, false); }));
      c5.appendChild(cbtn("一部だけ（なぞる）", wv.c, false, function(){ CARD.step = "trace"; paint(); traceStart(); }));
      var tot = 0; same2.forEach(function(x){ tot += x.L; });
      c5.appendChild(cbtn(KN[p.kind] + "ぜんぶ（" + same2.length + "本 " + f1(tot / 1000) + "m）", wv.c, false, function(){ addSel(p, CARD.w, null, true); }));
    }
    c5.appendChild(btn("もどる", "min-height:40px", function(){ CARD.step = "work"; paint(); }));
    BAR.appendChild(c5); return;
  }
  if (CARD.step === "trace"){
    var has = TR && TR.u0 != null && Math.abs(TR.u1 - TR.u0) >= 30, L2 = has ? Math.abs(TR.u1 - TR.u0) / 1000 : 0;
    c3.appendChild(el("span", "font-size:13px;color:#18202A;font-weight:700", has ? KN[p.kind] + "を" + wv.n + "：" + f1(L2) + "m" : "光っている" + KN[p.kind] + "を、" + wv.n + "所だけ指でなぞってください"));
    BAR.appendChild(c3);
    var c6 = row();
    c6.appendChild(btn("やり直す", "", function(){ if (TR){ TR.u0 = TR.u1 = null; } showMarks(); paint(); }));
    var ok = cbtn("決める", wv.c, true, function(){ if (!TR || TR.u0 == null || Math.abs(TR.u1 - TR.u0) < 30){ say("先に、指でなぞってください"); return; } var rr = [TR.u0, TR.u1]; traceEnd(); addSel(p, CARD.w, rr, false); }); if (!has) ok.dataset.ng = "1"; c6.appendChild(ok);
    c6.appendChild(btn("もどる", "", function(){ traceEnd(); CARD.step = "range"; paint(); showMarks(); }));
    BAR.appendChild(c6);
  }
}
function paintPrice(){
  if (!BAR) return; var p = BAR.querySelector("#soto1091Price"); if (!p) return;
  p.textContent = (PRICE == null || !(PRICE > 0)) ? "" : "税込 " + yen(PRICE) + "円";
}
function setOnly(v){ var o = st(); if (!o) return; undoPt(); o.only = !!v; commit(); say(v ? "この現場は、外の工事だけの見積にします（" + (isRf() ? "内装" : "新築・増築") + "の行は出しません）" : (isRf() ? "内装" : "新築・増築") + "の見積に、外の工事を足します"); }
function closeCard(keep){ traceEnd(); CARD = null; if (!keep){ paint(); showMarks(); } }
function flash(keys){ FLASH = keys; showMarks(); clearTimeout(flash.t); flash.t = setTimeout(function(){ FLASH = null; showMarks(); }, 1300); }

/* ---------- 押した部品 ---------- */
function tapPart(key, d){
  if (TR) return;
  var o = st(); if (!o || !PT){ push3d(); if (!PT) return; }
  var kk = function(x){ x = String(x); return /^\d+-\d+$/.test(x) ? "kabe:" + x : x; }, k = kk(key), p = PT.by[k];   /* 外壁は立体の側の面の名前（"1-0"）で来る */
  if (!p){ say("ここは選べません"); return; }
  var alt = ((d && d.alt) || []).map(kk).filter(function(x){ return x !== k && PT.by[x]; });
  CARD = { k: k, alt: alt, step: "work", w: null };
  paint(); showMarks();
}

/* ---------- 一部だけ：指でなぞる（立体の上に透明の板を置いて、指を部品の線にのせる） ---------- */
function traceStart(){
  traceEnd();
  var r = R3(), p = CARD && PT && PT.by[CARD.k]; if (!r || !p || !r.soto || !r.soto.proj) return;
  var rc = r.soto.cvs && r.soto.cvs(); if (!rc || !(rc.width > 0)) return;
  var S2 = []; p.segs.forEach(function(s){ var n = Math.max(1, Math.ceil(s.len / 60)), i; for (i = 0; i <= n; i++){ var t = i / n; S2.push({ u: s.s0 + s.len * t, q: pickPt(p, lerp3(s.a, s.b, t)) }); } });
  var pr = r.soto.proj(S2.map(function(x){ return x.q; })) || []; S2.forEach(function(x, i){ var v = pr[i] || [0, 0, 0]; x.x = v[0]; x.y = v[1]; x.ok = !!v[2]; });
  var cb = document.getElementById("soto1161Card"), ct = cb ? cb.getBoundingClientRect().top : rc.bottom, oh = Math.max(40, Math.min(rc.bottom, ct) - rc.top);   /* 札（決める・やり直す）には被せない */
  var ov = el("div", "position:fixed;left:" + rc.left + "px;top:" + rc.top + "px;width:" + rc.width + "px;height:" + oh + "px;z-index:40;touch-action:none;background:rgba(0,0,0,0)"); ov.id = "soto1161Trace";
  var lab = el("div", "position:fixed;display:none;padding:5px 11px;border-radius:9px;background:rgba(24,32,42,.9);color:#fff;font:800 17px system-ui,sans-serif;z-index:41;pointer-events:none"); lab.id = "soto1161Len";
  var host = document.getElementById("rittaiRoot") || document.body; host.appendChild(ov); host.appendChild(lab);   /* 立体の画面（いちばん上の重なり）の中に置く。外に置くと立体の下になって、指が立体を回していた */
  TR = { ov: ov, lab: lab, S: S2, u0: null, u1: null, down: false, raf: 0 };
  var near = function(x, y){ var best = null; S2.forEach(function(s, i){ if (!s.ok) return; var d = Math.hypot(s.x - x, s.y - y); if (!best || d < best.d) best = { d: d, i: i }; }); if (!best) return null;
    var i = best.i, u = S2[i].u; [i - 1, i + 1].forEach(function(j){ if (j < 0 || j >= S2.length || !S2[j].ok) return; var A = S2[i], B = S2[j], dx = B.x - A.x, dy = B.y - A.y, L2 = dx * dx + dy * dy; if (!(L2 > 0)) return; var t = clamp01(((x - A.x) * dx + (y - A.y) * dy) / L2), d = Math.hypot(A.x + dx * t - x, A.y + dy * t - y); if (d <= best.d){ best.d = d; u = A.u + (B.u - A.u) * t; } });
    return { d: best.d, u: u }; };
  var upd = function(ev){
    if (!TR) return; var L = Math.abs(TR.u1 - TR.u0) / 1000;
    lab.textContent = f1(L) + "m"; lab.style.display = "";
    var lw = lab.offsetWidth || 70, lh = lab.offsetHeight || 30, rt = ev.clientX > (rc.left + rc.right) / 2, top = ev.clientY - 200 < rc.top + 6;   /* 長さは指から離して、指の横に出す（虫眼鏡は指の上に出るので、そこは避ける。上の端で虫眼鏡が横に出る時は、指の下の反対側） */
    var lx = rt ? ev.clientX - lw - 64 : ev.clientX + 64, ly = top ? ev.clientY + 56 : ev.clientY - lh / 2 - 8;
    if (top) lx = rt ? ev.clientX + 40 : ev.clientX - lw - 40;
    lx = Math.max(6, Math.min(innerWidth - lw - 6, lx)); ly = Math.max(rc.top + 4, Math.min(rc.bottom - lh - 4, ly));
    lab.style.left = lx + "px"; lab.style.top = ly + "px";
    try { r.loupe(ev.clientX, ev.clientY); } catch(e){}
    if (!TR.raf) TR.raf = requestAnimationFrame(function(){ if (!TR) return; TR.raf = 0; showMarks(); paintLen(); });
  };
  ov.addEventListener("pointerdown", function(ev){ ev.preventDefault(); var h = near(ev.clientX, ev.clientY); if (!h || h.d > 70){ say("光っている線の近くを、指でなぞってください"); return; } TR.down = true; TR.u0 = TR.u1 = h.u; try { ov.setPointerCapture(ev.pointerId); } catch(e){} upd(ev); });
  ov.addEventListener("pointermove", function(ev){ if (!TR || !TR.down) return; ev.preventDefault(); var h = near(ev.clientX, ev.clientY); if (h) TR.u1 = h.u; upd(ev); });
  var end = function(){ if (!TR || !TR.down) return; TR.down = false; try { r.loupe(null); } catch(e){} lab.style.display = "none"; paint(); showMarks(); };
  ov.addEventListener("pointerup", end); ov.addEventListener("pointercancel", end);
  showMarks();
}
function paintLen(){ if (TR && CARD && CARD.step === "trace") paint(); }
function traceEnd(){ if (!TR) return; try { cancelAnimationFrame(TR.raf); } catch(e){} try { TR.ov.remove(); TR.lab.remove(); } catch(e){} try { var r = R3(); if (r && r.loupe) r.loupe(null); } catch(e){} TR = null; }

/* ---------- 開く・終わる ---------- */
function open(){
  var s = S_(), r = R3();
  if (!r || !r.soto){ say("立体の準備ができていません"); return; }
  if (!s || !s.edges){ say("先に、家の形を描いてください"); return; }
  if (s.mode === "pt"){ say("部分工事の現場では使えません（図面がある現場で使えます）"); return; }
  Promise.resolve(r.isOpen() ? null : r.open({})).then(function(){
    var o = st(); if (!o) return;
    ON = true; PRICE = null; CARD = null;
    r.soto.show(true, tapPart, function(){ ON = false; BAR = null; CARD = null; traceEnd(); try { r.bar(null); } catch(e){} });
    push3d();
    try { if (!r.isOut() && r.view() !== "top") r.view("top"); } catch(e){}
    BAR = build(); r.bar(BAR); paint();
    clearTimeout(TM); TM = setTimeout(function(){ PRICE = price(); paintPrice(); }, 150);
    if (!o.seen2){ o.seen2 = 1; say("直したい所（外壁・破風・軒天・雨樋・屋根）を押してください。指でなぞると家を回せます"); }
  });
}
function close(){
  var r = R3(); traceEnd(); ON = false; BAR = null; GEO = null; CARD = null;
  try { if (r){ r.soto.show(false); r.bar(null); } } catch(e){}
}
/* 立体の側で、階が替わった時（2階へ上がった・降りてきた）：面を渡し直す（1階へ戻った時に、また外が正しく見えるように） */
window.addEventListener("rittai-floor", function(){ setTimeout(function(){ try { var r = R3(); if (r && r.isOpen && r.isOpen() && !ON) feed(); } catch(e){} }, 50); });
function hook(){
  var r = R3(); if (!r || !r.watch || !r.button || !r.soto){ setTimeout(hook, 500); return; }
  r.watch(function(ev){
    if (ev === "open"){ var s = S_(); try { r.button("soto1091", (s && s.mode === "pt") ? null : "外の工事", function(){ if (ON) close(); else open(); }); } catch(e){} setTimeout(function(){ try { if (!ON && r.isOpen()) feed(); } catch(e){} }, 0); }
    else if (ev === "close"){ traceEnd(); ON = false; BAR = null; GEO = null; CARD = null; }
  });
  try { if (r.isOpen()) r.button("soto1091", "外の工事", function(){ if (ON) close(); else open(); }); } catch(e){}
}
/* 図面が変わった時（戻す・進める、外形や窓の直し）：開いている間は、面と色を合わせ直す */
window.addEventListener("mado-change", function(){
  if (BUSY) return; var r = R3(); if (!r || !r.isOpen || !r.isOpen()) return;
  clearTimeout(hook.tm); hook.tm = setTimeout(function(){ if (BUSY) return; try { if (ON){ push3d(); paint(); PRICE = price(); paintPrice(); } else feed(); } catch(e){} }, 200);
});
hook();

G.SOTO1091 = { story: function(){ return STORY(); },   /* CAD-1208：外の工事の階の高さ（見回りが読む） */
  open: open, close: close, on: function(){ return ON; }, geo: geo, qty: function(){ if (!GEO || !PT) push3d(); return qty(); }, tap: tapPart, all: paintAll, price: price, state: function(){ return peek(); },
  parts: function(){ if (!PT) push3d(); return PT ? PT.list.map(function(p){ return { k: p.k, kind: p.kind, name: p.name, L: Math.round(p.L), n: p.n }; }) : []; },
  card: function(){ return CARD ? { k: CARD.k, step: CARD.step, w: CARD.w, alt: CARD.alt } : null; },
  line: function(k){ var p = PT && PT.by[k]; return p ? p.segs.map(function(sg){ return [pickPt(p, sg.a), pickPt(p, sg.b)]; }) : null; },   /* 検査用：部品の見えている線（mm） */
  pick: function(k, w, r, all){ if (!PT) push3d(); var p = PT && PT.by[k]; if (!p) return false; addSel(p, w, r || null, !!all); return true; },
  roof: function(w, now){ undoPt(); var ok = setRoof(w, now); commit(); return ok; } };
})(typeof window !== "undefined" ? window : globalThis);
