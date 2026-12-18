// @block ok1124
/* ===== CAD-1124（翔伍 12/15）置き床の組み方 =====
   CAD-1130（翔伍 12/15「高さ決めらせてできる組み合わせしか表示しない」「仕上がりの厚みも計算して」）：1枚の画面で ①仕上げ（厚み）②床の高さ ③その高さでできる組み方だけ。
     出ない物は「何mmからできるか」を下に出す。束の高さの範囲はカタログ（data 枝の group「置き床」「鋼製束」「プラ束」）から。高さが決まると合う型を選び、見積は定価×掛率。ft＝畳の厚み
   「おき床の組み方も、色々用意して。今回はプラ束の上に垂木転がして針葉樹12しいて9ミリラワンしいてフロアタイル。まえはプラ束、針葉樹12 2枚で終わり。
     壁際は専用のものがあれば提案。基本は壁に垂木か、間柱を打つ。細かく設定できる様に。いろんな組み合わせに対応」
   「リフォームだけじゃなく新築もね。事務所のカーペットみたいなの引くやつも」（写真＝置き敷きのOAフロア：下地シート＋樹脂のパネル＋タイルカーペット）
   持ち方（組み方）：ok = {p, ts, tp, ob, nd, np, b1, b2, kw, nf, h, oh, day}
     p＝よく使う組み方の名前（細かく変えたら "c"）／ts＝支える物（pura プラ束・kou 鋼製束・ashi 支持脚・none 束なし・oa OAフロア）／tp＝束の間隔
     ob＝大引（0＝なし・90・105）／nd＝根太＝垂木（"none"・"45x45"…幅x高さ）／np＝根太の間隔／b1＝下の板／b2＝上の板（"none"＝なし）
     kw＝壁際（taru 垂木を壁に打つ・ma 間柱を壁に打つ・ashi 脚で受ける・none／OAは cut・stand）／ma＝壁際の間柱の大きさ（"45x105" が基本。CAD-1128）／nf＝仕上げを張らない（リフォームの部屋）
     h＝土間から仕上げの上まで（0＝決めない）／oh＝OAフロアのパネルの高さ／day＝1人が1日で組める広さ（㎡。0＝初期）
   置く所：リフォーム＝部屋の仕上げの rr.ok（rr959）。新築・増築＝座上げの記録の det.ok（086。det.okp は選んだ名前）。家の初期＝S.ok1124（最後に決めた組み方）。
   組み方が入っていない今までの記録は、今までの計算のまま（リフォーム＝支持脚＋PB20、座上げ＝㎡単価）。新しく置き床を選んだ時から組み方が入る。
   見積：OK1124.rows(ok, {a, per, w, h, pre, za}, A)。A＝calcFloor の {lum, sheet, rows, work, workP, simplePrice, ap, fmt}（HB.__okA1124）。
     二重に数えない：組み方のある置き床は、今までの置き床の行（支持脚・PB20・㎡単価・CF下地9mm・捨て張り12mm）を出さない。
   大工の手間：OK1124.nin(ok, ㎡)＝㎡ ÷ 1日で組める広さ（リフォームは大工手間の中へ。座上げは1行）。
   値段：プラ束＝puraTsuka、支持脚＝okiAshi、PB20＝okiBan、木と合板は材木・合板の単価表。OAフロアは下の3つ（仮。フクビ TN-50 の通販の値段を見て決めた目安） */
(function(){
"use strict";
if (window.OK1124) return;
try { WORK.push(
  ["oaPanel1124", "置き床 OAフロア 置き敷きパネル（樹脂・500角）（仮）", "円/㎡", 0, 4700],
  ["oaSheet1124", "置き床 OAフロア 下地シート（仮）", "円/㎡", 0, 300],
  ["oaStand1124", "置き床 OAフロア 壁際の補助脚（仮）", "円/個", 0, 150]
); } catch(e){}

var TSN = {pura: "プラ束", kou: "鋼製束", ashi: "支持脚", none: "束なし", oa: "OAフロア"};
var BD = {
  s12: {n: "針葉樹合板12", s: "針葉樹12", t: 12, cat: "構造用合板", c: "#ecdcb2"},
  k24: {n: "構造用合板24", s: "合板24", t: 24, cat: "構造用合板", c: "#e3cb92"},
  k28: {n: "構造用合板28", s: "合板28", t: 28, cat: "構造用合板", c: "#e3cb92"},
  pb20: {n: "パーティクルボード20", s: "PB20", t: 20, c: "#bcab8b"},
  r9: {n: "ラワン合板9", s: "ラワン9", t: 9, cat: "ラワン合板", c: "#d39f7c"},
  r55: {n: "ラワン合板5.5", s: "ラワン5.5", t: 5.5, cat: "ラワン合板", c: "#d39f7c"},
  r12: {n: "ラワン合板12", s: "ラワン12", t: 12, cat: "ラワン合板", c: "#d39f7c"}
};
var MAS = [["45x105", "45×105", "基本"], ["30x105", "30×105"]];   /* CAD-1128・1131・1133（翔伍 12/15「間柱は基本を45×105」「105だけで良い」「27の105もいらない」） */
var KWN = {taru: "垂木を壁に打つ", ma: "間柱を壁に打つ", ashi: "脚で受ける（壁に打たない）", none: "受けなし", cut: "パネルを切って合わせる", stand: "切って補助脚を入れる"};
var PRE = [
  {id: "taru", n: "垂木ころがし", d: "プラ束＋垂木＋合板12＋ラワン9", ok: {ts: "pura", tp: 910, ob: 0, nd: "45x45", np: 303, b1: "s12", b2: "r9", kw: "taru"}},
  {id: "ita2", n: "合板2枚（根太なし）", d: "プラ束＋合板12を2枚", ok: {ts: "pura", tp: 455, ob: 0, nd: "none", np: 303, b1: "s12", b2: "s12", kw: "taru"}},
  {id: "obiki", n: "大引＋根太", d: "プラ束＋大引105＋垂木＋合板12", ok: {ts: "pura", tp: 910, ob: 105, nd: "45x45", np: 303, b1: "s12", b2: "none", kw: "taru"}},
  {id: "atsu", n: "大引＋厚い合板", d: "プラ束＋大引105＋合板24", ok: {ts: "pura", tp: 910, ob: 105, nd: "none", np: 303, b1: "k24", b2: "none", kw: "taru"}},
  {id: "niju", n: "二重床（支持脚）", d: "支持脚＋PB20＋合板12", ok: {ts: "ashi", tp: 606, ob: 0, nd: "none", np: 303, b1: "pb20", b2: "s12", kw: "ashi"}},
  {id: "oa", n: "OAフロア（事務所）", d: "樹脂パネル＋タイルカーペット", ok: {ts: "oa", tp: 606, ob: 0, nd: "none", np: 303, b1: "none", b2: "none", kw: "cut", oh: 50}}
];
var FINN = {floorFin: "フロアタイル", flCF: "CF", flComp: "フローリング", flSheet: "フローリング", flMuku: "無垢板", flMuku30: "無垢板30", flHerring: "ヘリンボーン", flCarpet: "タイルカーペット", carpet: "タイルカーペット", tatami: "畳"};
var FINT = {floorFin: 3, flCF: 2, flComp: 12, flSheet: 12, flMuku: 15, flMuku30: 30, flHerring: 12, flCarpet: 6.5, carpet: 6.5, tatami: 55};

/* ---------- CAD-1130：仕上げの厚みと、束の高さの範囲（カタログ） ---------- */
var TATA = [55, 30, 15];   /* 畳の厚み（翔伍 12/15） */
var FINS = [["tatami", "畳"], ["flComp", "フローリング"], ["flMuku", "無垢板"], ["flCF", "CF"], ["floorFin", "フロアタイル"], ["flCarpet", "タイルカーペット"]];
var FTX = {tatami: "55・30・15mm", flComp: "12mm", flMuku: "15・30mm", flCF: "約2mm", floorFin: "約3mm", flCarpet: "6.5mm"};
var FSN = {tatami: "畳", flComp: "フローリング", flSheet: "フローリング", flMuku: "無垢板", flMuku30: "無垢板", flMuku12: "無垢板", floorFin: "フロアタイル", flCF: "CF", flCarpet: "カーペット", carpet: "カーペット", flHerring: "ヘリンボーン"};
var OAH = [30, 40, 50, 75, 100], NUMK = /^(tp|ob|np|nf|h|oh|day|ft)$/;
function T(v){ return String(Math.round((+v || 0) * 10) / 10); }
function ftOf(b, fk){ if (b && b.nf) return 0; if (fk === "tatami") return +(b && b.ft) || 55; return FINT[fk] || 0; }
/* 束の表 [名前, 下限, 上限, 定価, メーカー]。プラ束＝束の高さ、支持脚＝床高（土間から下の板の上まで）。枝が読めない時の控え（2026/12 フクビの価格表） */
var POST0 = {pura: [["プラ木レン 0A型",31,40,560,"フクビ化学工業"],["プラ木レン 1A型",37,51,560,"フクビ化学工業"],["プラ木レン 2A型",46,63,750,"フクビ化学工業"],["プラ木レン 3A型",59,83,790,"フクビ化学工業"],["プラ木レン 4A型",74,102,890,"フクビ化学工業"],["プラ木レン 5A型",97,146,980,"フクビ化学工業"],["プラ木レン 6A型",124,175,1140,"フクビ化学工業"],["プラ木レン 7A型",147,215,1560,"フクビ化学工業"],["プラ木レン 8A型",194,275,1860,"フクビ化学工業"]], ashi: [["CP支持脚 0-50（超低床用）",50,67,860,"フクビ化学工業"],["CP支持脚 0-60（超低床用）",60,77,860,"フクビ化学工業"],["CP支持脚 5-60（汎用）",66,95,860,"フクビ化学工業"],["CP支持脚 15-60（汎用）",76,105,910,"フクビ化学工業"],["CPマルチ支持脚 M30-85（汎用）",91,145,930,"フクビ化学工業"],["CPマルチ支持脚 M30-110（汎用）",91,170,950,"フクビ化学工業"],["CPマルチ支持脚 M30-135（汎用）",91,195,1080,"フクビ化学工業"],["CPマルチ支持脚 M50-160（汎用）",111,240,1140,"フクビ化学工業"],["CPマルチ支持脚 M50-185（汎用）",111,265,1360,"フクビ化学工業"],["CP支持脚 50-215（汎用）",215,290,1500,"フクビ化学工業"],["CP支持脚 50-265（汎用）",265,340,1780,"フクビ化学工業"],["CP支持脚 50-315（汎用）",315,385,1780,"フクビ化学工業"],["CP支持脚 50-360（汎用）",360,425,1960,"フクビ化学工業"],["CP支持脚 100-355L（高床用）",398,465,2100,"フクビ化学工業"],["CP支持脚 100-397L（高床用）",440,507,2200,"フクビ化学工業"],["CP支持脚 100-439L（高床用）",482,549,2380,"フクビ化学工業"],["CP支持脚 100-481L（高床用）",524,591,2380,"フクビ化学工業"],["CP支持脚 100-523L（高床用）",566,633,2740,"フクビ化学工業"]], kou: []};
var MKN = {fukuvi: "フクビ化学工業", bankyo: "万協フロアー"}, CK = "ok1130cat", PST = null, CATB = false;
try { var c0 = JSON.parse(localStorage.getItem(CK) || "null"); if (c0 && c0.pura) PST = c0; } catch(e){}
function posts(ts){ var L = PST && PST[ts]; return L && L.length ? L : (POST0[ts] || []); }
function rngOf(r){ var a = +r.hMin, b = +r.hMax; if (a > 0 && b >= a) return [a, b]; var m = String(r.spec || "").match(/(\d+(?:\.\d+)?)\s*[〜~～]\s*(\d+(?:\.\d+)?)/); return m && +m[2] > +m[1] ? [+m[1], +m[2]] : null; }
function loadPosts(){
  if (CATB) return; CATB = true;
  var base = window.CAT705_BASE || "https://raw.githubusercontent.com/itutuboshijuuken-lgtm/mitsumori-cad/data/data/catalog/";
  var get = function(u){ return fetch(u, {cache: "no-cache"}).then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); }); };
  get(base + "index.json").then(function(I){
    var E = (Array.isArray(I) ? I : []).filter(function(e){ return e && e.file && /置き床|鋼製束|プラ束|床束/.test(String(e.group || "")); });
    return Promise.all(E.map(function(e){ return get(base + e.file).then(function(x){ return {e: e, d: x}; }, function(){ return null; }); }));
  }).then(function(D){
    var P = {pura: [], ashi: [], kou: []};
    (D || []).forEach(function(x){ if (!x || !x.d || !Array.isArray(x.d.base)) return;
      var mk = x.d.makerName || x.e.makerName || MKN[String(x.d.maker || x.e.maker || "").toLowerCase()] || x.d.maker || "", grp = String(x.e.group || x.d.group || "");
      x.d.base.forEach(function(r){ var rg = rngOf(r), nm = String(r.name || ""), g2 = String(r.group2 || ""), pr0 = +(r.teika || r.price) || 0; if (!rg || !(pr0 > 0)) return;
        var k = /鋼製束|床束/.test(grp + g2 + nm) ? "kou" : (/プラ木レン/.test(nm) && !/遮音/.test(nm + g2)) || /プラ束/.test(grp + g2) ? "pura" : (/^CP支持脚/.test(g2) && /住宅/.test(g2)) ? "ashi" : "";
        if (k) P[k].push([nm, rg[0], rg[1], pr0, mk]); }); });
    ["pura", "ashi", "kou"].forEach(function(k){ P[k].sort(function(a, b){ return a[1] - b[1] || a[2] - b[2]; }); });
    if (!(P.pura.length || P.ashi.length || P.kou.length)) return;
    PST = P; try { localStorage.setItem(CK, JSON.stringify(P)); } catch(e){}
    try { var sc = document.getElementById("ok1124s"); if (sc && sc.__paint) sc.__paint(); } catch(e2){}
  }).catch(function(){});
}
/* できる床の高さ（土間から仕上げの上まで）。ex＝1つに決まる（束なし）・oa＝パネルの高さで決まる（＋カーペット）・base＝束の上に乗る物の厚み */
function range(b, fk){
  var L = lay(b, fk);
  if (b.ts === "oa") return {lo: OAH[0] + L - b.oh, hi: OAH[OAH.length - 1] + L - b.oh, oa: L - b.oh};
  if (b.ts === "none") return {lo: L, hi: L, ex: 1};
  var P = posts(b.ts); if (!P.length) return null;
  var base = b.ts === "ashi" ? L - BD[b.b1].t : L;
  return {lo: base + P[0][1], hi: base + Math.max.apply(null, P.map(function(x){ return x[2]; })), base: base};
}
function postFor(b, fk, H){ var r = range(b, fk); if (!r || r.ex || r.oa != null || !(H > 0)) return null; var need = H - r.base, best = null;
  posts(b.ts).forEach(function(p){ if (need >= p[1] - 0.01 && need <= p[2] + 0.01 && (!best || p[3] < best[3] || (p[3] === best[3] && p[2] < best[2]))) best = p; });
  return best; }
function fits(b, fk, H){
  if (!(H > 0)) return true; var r = range(b, fk); if (!r) return false;
  if (r.ex) return Math.abs(H - r.lo) <= 3;
  if (r.oa != null) return OAH.some(function(v){ return Math.abs(v + r.oa - H) <= 10; });
  return !!postFor(b, fk, H);
}
function rangeTxt(b, fk){ var r = range(b, fk); if (!r) return "カタログ待ち"; if (r.ex) return T(r.lo) + "mmで決まる"; if (r.oa != null) return "パネルで " + OAH.map(function(v){ return Math.round(v + r.oa); }).join("・") + "mm"; return T(Math.ceil(r.lo - 1e-9)) + "〜" + T(Math.floor(r.hi + 1e-9)) + "mm"; }
function why(b, fk, H){ var r = range(b, fk); if (!r) return "束のカタログのデータ待ち"; if (r.ex) return "高さ" + T(r.lo) + "mmで決まる"; if (r.oa != null) return "パネルで " + OAH.map(function(v){ return Math.round(v + r.oa); }).join("・") + "mmのどれか";
  return H < r.lo ? T(Math.ceil(r.lo - 1e-9)) + "mmからできる" : H > r.hi ? T(Math.floor(r.hi + 1e-9)) + "mmまでできる" : "合う型の束が無い"; }
function rateOf(p){ try { return typeof tkRatePct379 === "function" ? (+tkRatePct379(p[4] || "", "置き床") || 100) : 100; } catch(e){ return 100; } }
setTimeout(loadPosts, 4000);

function clone(o){ return JSON.parse(JSON.stringify(o)); }
function r1(v){ return Math.round(v * 10) / 10; }
function F(v, d){ try { return fmt(v, d); } catch(e){ return String(d ? Math.round(v * 10) / 10 : Math.round(v)); } }
function pre(id){ for (var i = 0; i < PRE.length; i++) if (PRE[i].id === id) return PRE[i]; return null; }
function norm(o){
  var b = clone(PRE[0].ok), k; b.nf = 0; b.h = 0; b.oh = 50; b.day = 0;
  if (o) for (k in o) if (o[k] != null && k !== "p") b[k] = o[k];
  if (!TSN[b.ts]) b.ts = "pura";
  b.tp = [455, 606, 910].indexOf(+b.tp) >= 0 ? +b.tp : 910; b.np = +b.np === 455 ? 455 : 303; b.ob = [90, 105].indexOf(+b.ob) >= 0 ? +b.ob : 0;
  b.h = Math.max(0, Math.round(+b.h || 0)); b.day = Math.max(0, +b.day || 0); b.nf = b.nf ? 1 : 0; b.ft = TATA.indexOf(+b.ft) >= 0 ? +b.ft : 55;
  if (b.ts === "oa"){ b.ob = 0; b.nd = "none"; b.b1 = "none"; b.b2 = "none"; if (b.kw !== "stand") b.kw = "cut"; b.oh = [30, 40, 50, 75, 100].indexOf(+b.oh) >= 0 ? +b.oh : 50; b.nf = 0; }
  else {
    if (!/^\d+x\d+$/.test(String(b.nd))) b.nd = "none";
    if (b.ts === "ashi"){ b.ob = 0; b.nd = "none"; }                       /* 支持脚は板をじかに受ける */
    if (b.ts === "none" && !b.ob && b.nd === "none") b.nd = "45x45";      /* 束なし＝根太を土間にじかに置く */
    if (!BD[b.b1]) b.b1 = "s12"; if (b.b2 !== "none" && !BD[b.b2]) b.b2 = "none";
    if (!KWN[b.kw] || b.kw === "cut" || b.kw === "stand") b.kw = "taru";
    if (b.kw === "ashi" && b.ts === "none") b.kw = "taru";
    if (!MAS.some(function(x){ return x[0] === b.ma; })) b.ma = "45x105";
  }
  b.p = match(b);
  return b;
}
function sig(b){ return b.ts === "oa" ? "oa" : [b.ts, b.ob, b.nd, b.b1, b.b2, b.kw].join("|"); }
function match(b){ var s = sig(b); for (var i = 0; i < PRE.length; i++) if (sig(PRE[i].ok) === s) return PRE[i].id; return "c"; }
function def(){ var d = null; try { d = S.ok1124; } catch(e){} var o = norm(d || PRE[0].ok); o.h = 0; return o; }
function ndOf(b){ return b.nd !== "none" ? b.nd.split("x").map(Number) : null; }
function name(o){
  var b = norm(o); if (b.ts === "oa") return "OAフロア（置き敷き）H" + b.oh;
  var a = [], nd = ndOf(b); if (b.ts !== "none") a.push(TSN[b.ts]); if (b.ob) a.push("大引" + b.ob); if (nd) a.push("垂木" + nd.join("×"));
  a.push(BD[b.b1].s); if (b.b2 !== "none") a.push(BD[b.b2].s);
  return a.join("＋");
}
function short(o){ if (!o) return "支持脚＋PB20＋合板12（今までの計算）"; var b = norm(o), p = pre(b.p); return p ? p.n + "（" + (b.ts === "oa" ? "パネルの高さ" + b.oh : name(b)) + "）" : name(b); }
function lay(b, finK){ if (b.ts === "oa") return b.oh + (finK && finK !== "none" ? 6.5 : 0); var nd = ndOf(b); return b.ob + (nd ? nd[1] : 0) + BD[b.b1].t + (b.b2 !== "none" ? BD[b.b2].t : 0) + ftOf(b, finK); }
function minH(o, finK){ var b = norm(o), l = lay(b, finK), r = range(b, finK); return b.ts === "oa" || b.ts === "none" ? Math.round(l) : r ? Math.ceil(r.lo - 1e-9) : Math.round(l + 25); }   /* CAD-1130：束の一番低い型（カタログ）から */
function maxH(o, finK){ var b = norm(o), r = range(b, finK); return b.ts === "oa" || b.ts === "none" ? Math.round(lay(b, finK)) : r ? Math.floor(r.hi + 1e-9) : 0; }
function stdH(o, finK){ var b = norm(o), m = minH(b, finK), x = maxH(b, finK), s; if (b.ts === "oa") return b.oh; if (b.ts === "none") return m; s = Math.max(100, Math.ceil(m / 50) * 50); return x > 0 && s > x ? x : s; }
function dayOf(o){ var b = norm(o); return b.day > 0 ? b.day : b.ts === "oa" ? 40 : 14; }   /* 今までの 0.07人工/㎡ ≒ 1日14㎡ */
function nin(o, a){ return Math.round((+a || 0) / dayOf(o) * 100) / 100; }

/* ---------- 材料を数える（見積と「材料の目安」が同じ物を見る） ---------- */
function rep(n, L){ var a = []; for (var i = 0; i < n; i++) a.push(Math.round(L)); return a; }
function geo(G){
  var a = +G.a || 0, w = +G.w || 0, h = +G.h || 0; if (!(w > 100 && h > 100)){ w = h = Math.sqrt(a) * 1000; }
  var lo = Math.max(w, h), sh = Math.min(w, h), fill = a * 1e6 / (lo * sh || 1); if (!(fill > 0.3 && fill < 1)) fill = 1;
  var per = +G.per > 0 ? +G.per : 2 * (lo + sh);
  return {a: a, lo: lo, sh: sh, fill: fill, per: per, rect: Math.abs(per - 2 * (lo + sh)) < 2 * (lo + sh) * 0.06};
}
function items(o, G){
  var b = norm(o), g = geo(G || {}), L = [], pr = (G && G.pre) || "", a = g.a; if (!(a > 0)) return L;
  var f1 = function(n){ return Math.max(1, Math.ceil(n * g.fill - 1e-9)); }, cl = function(v){ return Math.ceil(v - 1e-9); };
  if (b.ts === "oa"){
    var np0 = cl(a * 4 * 1.03);
    L.push({t: "work", key: "oaPanel1124", name: pr + "置き床 OAフロア 置き敷きパネル 500角 H" + b.oh, q: a * 1.03, unit: "㎡", sp: F(a * 1.03, 1) + "㎡（切る分3%増し・約" + np0 + "枚）", pv: "OAフロアのパネル（500角・高さ" + b.oh + "）：約" + np0 + "枚"});
    L.push({t: "work", key: "oaSheet1124", name: pr + "置き床 OAフロア 下地シート", q: a * 1.05, unit: "㎡", sp: F(a, 1) + "㎡ ＋5%＝" + F(a * 1.05, 1) + "㎡", pv: "下地シート：" + F(a * 1.05, 1) + "㎡"});
    if (b.kw === "stand"){ var ns = cl(g.per / 500); L.push({t: "work", key: "oaStand1124", name: pr + "置き床 OAフロア 壁際の補助脚", q: ns, unit: "個", sp: "壁ぎわ " + F(g.per / 1000, 1) + "m・500ごと ＝ " + ns + "個", pv: "壁際の補助脚：" + ns + "個"}); }
    return L;
  }
  var nd = ndOf(b), led = b.kw === "taru" || b.kw === "ma", nT = 0, how = "", d = (g.lo <= 4000 || g.sh > 4000) ? [g.lo, g.sh] : [g.sh, g.lo], run = d[0], oth = d[1], Lob = null, Lnd = null, n;
  var cnt = function(len, p){ return led ? Math.max(1, cl(len / p) - 1) : cl(len / p) + 1; };
  if (b.ts === "ashi"){ nT = cl(a * 7 * 1.1); how = "1㎡7本＋10%"; }
  else if (b.ob){
    n = f1(cnt(oth, 910));
    Lob = {t: "lum", key: "obiki", name: pr + "置き床 大引", a: b.ob, b: b.ob, needs: rep(n, run), sp: b.ob + "角・@910・" + n + "本×" + F(run) + "mm", pv: "大引" + b.ob + "角：" + F(run) + "mm×" + n + "本"};
    if (b.ts !== "none"){ nT = n * (cl(run / b.tp) + 1); how = "大引" + n + "本×@" + b.tp; }
    if (nd){ var n2 = f1(cnt(run, b.np)); Lnd = {t: "lum", key: "taruki", name: pr + "置き床 根太（垂木）", a: nd[0], b: nd[1], needs: rep(n2, oth), sp: nd.join("×") + "・@" + b.np + "・" + n2 + "本×" + F(oth) + "mm（大引と直交）", pv: "垂木" + nd.join("×") + "：" + F(oth) + "mm×" + n2 + "本"}; }
  } else if (nd){
    n = f1(cnt(oth, b.np));
    Lnd = {t: "lum", key: "taruki", name: pr + "置き床 根太（垂木）", a: nd[0], b: nd[1], needs: rep(n, run), sp: nd.join("×") + "・@" + b.np + "・" + n + "本×" + F(run) + "mm（" + (b.ts === "none" ? "土間にじかに置く" : "束の上に転がす") + "）", pv: "垂木" + nd.join("×") + "：" + F(run) + "mm×" + n + "本"};
    if (b.ts !== "none"){ nT = n * (cl(run / b.tp) + 1); how = "垂木" + n + "本×@" + b.tp; }
  } else if (b.ts !== "none"){
    var nx = led ? Math.max(1, cl(g.lo / b.tp) - 1) : cl(g.lo / b.tp) + 1, ny = led ? Math.max(1, cl(g.sh / b.tp) - 1) : cl(g.sh / b.tp) + 1;
    nT = f1(nx * ny); how = "@" + b.tp + "のます目";
  }
  var perN = g.rect ? [g.lo, g.lo, g.sh, g.sh].map(Math.round) : rep(cl(g.per / 3900), 4000), Lkw = null;
  var perM = F(g.per / 1000, 1);
  if (b.kw === "taru" || b.kw === "ashi"){
    var two = b.ts === "ashi" && b.kw === "ashi", s = two ? [36, 45] : (nd || [45, 45]);
    if (!two && Lnd){   /* CAD-1128（翔伍 12/15「垂木を打つは上の材料と一緒のものをメーター数拾うとわかる様に」）：上の垂木と同じ材なので同じ行に足す。壁ぎわのmと合計のmを出す */
      var tk = b.kw === "taru" ? "壁に打つ" : "際根太", tot = (Lnd.needs.reduce(function(x, y){ return x + y; }, 0) + g.per) / 1000;
      Lnd.needs = Lnd.needs.concat(perN); Lnd.name += b.kw === "taru" ? "＋壁際の垂木" : "＋際根太";
      Lnd.sp += "＋壁ぎわ " + perM + "m（同じ垂木を" + (b.kw === "taru" ? "壁に打つ" : "際根太にして脚で受ける") + "）・合計 " + F(tot, 1) + "m";
      Lnd.pv += "＋" + tk + " " + perM + "m ＝ 合計 " + F(tot, 1) + "m";
    } else Lkw = {t: "lum", key: two ? "tenjo" : "taruki", name: pr + "置き床 壁際の受け（" + (b.kw === "taru" ? "垂木を壁に打つ" : "際根太・脚で受ける") + "）", a: s[0], b: s[1], needs: perN, sp: s.join("×") + "・壁ぎわ " + perM + "m", pv: "壁際の" + (b.kw === "taru" ? "垂木" : "際根太") + s.join("×") + "：壁ぎわ " + perM + "m"};
    if (b.kw === "ashi" && !two && b.ts !== "none"){ var ex = cl(g.per / b.tp); nT += ex; how += "＋壁際" + ex + "本"; }
  } else if (b.kw === "ma"){ var ms = b.ma.split("x").map(Number);
    Lkw = {t: "lum", key: "mabashira", name: pr + "置き床 壁際の受け（間柱を壁に打つ）", a: ms[0], b: ms[1], needs: perN, sp: ms.join("×") + "・壁ぎわ " + perM + "m", pv: "壁際の間柱" + ms.join("×") + "：壁ぎわ " + perM + "m"}; }
  var fh = +(G && G.fh) || 0, fkG = (G && G.fk) || "", pp = nT > 0 && fh > 0 && b.ts !== "none" ? postFor(b, fkG, fh) : null;   /* CAD-1130 */
  if (pp){ var rt = rateOf(pp), up = Math.round(pp[3] * rt / 100), un = b.ts === "pura" ? "個" : "本";
    L.push({t: "cat", name: pr + "置き床 " + TSN[b.ts] + " " + pp[0], n: nT, unit: un, up: up, sp: nT + un + "（" + how + "・高さ" + T(pp[1]) + "〜" + T(pp[2]) + "の型）", tx: "定価" + F(pp[3]) + "円 × 掛率" + T(rt) + "%" + (pp[4] ? "・" + pp[4] : ""), pv: TSN[b.ts] + " " + pp[0] + "（" + T(pp[1]) + "〜" + T(pp[2]) + "mm）：" + nT + un});
  } else if (nT > 0){
    if (b.ts === "pura") L.push({t: "work", key: "puraTsuka", name: pr + "置き床 プラ束", q: nT, unit: "本", sp: nT + "本（" + how + "）", pv: "プラ束：" + nT + "本"});
    else if (b.ts === "kou") L.push({t: "simple", cat: "鋼製束", name: pr + "置き床 鋼製束", n: nT, sp: nT + "本（" + how + "）", pv: "鋼製束：" + nT + "本"});
    else L.push({t: "work", key: "okiAshi", name: pr + "置き床 支持脚", q: nT, unit: "本", sp: nT + "本（" + how + "）", pv: "支持脚：" + nT + "本"});
  }
  if (Lob) L.push(Lob); if (Lnd) L.push(Lnd); if (Lkw) L.push(Lkw);
  var nSh = cl(a / 1.6562 * 1.05), two2 = b.b2 !== "none";
  var bd = function(k, tag){ var B = BD[k];
    if (k === "pb20"){ var nB = cl(a / 1.092 * 1.05); L.push({t: "work", key: "okiBan", name: pr + "置き床 下地 パーティクルボード20mm" + tag, q: nB, unit: "枚", sp: nB + "枚（600×1820・5%増し）", pv: "パーティクルボード20（600×1820）：" + nB + "枚"}); }
    else L.push({t: "sheet", cat: B.cat, tk: B.t, name: pr + "置き床 下地 " + B.n + "mm" + tag, w: 910, l: 1820, n: nSh, sp: "床 " + F(a, 1) + "㎡ ＋5%", pv: B.n + "（3×6）：" + nSh + "枚"}); };
  bd(b.b1, two2 ? "（1枚目）" : ""); if (two2) bd(b.b2, "（2枚目）");
  return L;
}
function rows(o, G, A){
  if (!A) return;
  items(o, G).forEach(function(it){
    if (it.t === "lum") A.lum(it.key, it.name, it.a, it.b, it.needs, it.sp, false);
    else if (it.t === "sheet") A.sheet(it.cat, it.tk, it.name, it.w, it.l, it.n, it.sp);
    else if (it.t === "cat") A.rows.push({name: it.name, spec: it.sp + " × " + A.fmt(it.up) + "円（" + it.tx + "）", qty: it.n + it.unit, cost: it.n * it.up, avg: false});
    else if (it.t === "work") A.work(it.key, it.name, it.q, it.unit, it.sp + " × " + A.fmt(A.workP(it.key).p) + "円");
    else if (it.t === "simple"){ var p = A.simplePrice(it.cat); A.rows.push(Object.assign({name: it.name, spec: it.sp, qty: it.n + "本"}, A.ap(p, it.n), {fix: {kind: "simple", cat: it.cat, name: it.cat}})); }
  });
  if (G && G.za && G.a > 0){   /* 座上げ（新築・増築）は、組む手間を1行で足す（リフォームの部屋は大工手間の中に入る） */
    var n = Math.ceil(G.a / dayOf(o) * 10 - 1e-9) / 10, np = A.workP("ninku");   /* 0.1日きざみで切り上げ（書いた数字と金額を合わせる） */
    A.rows.push({name: (G.pre || "") + "置き床 組む手間（大工）", spec: A.fmt(G.a, 1) + "㎡（1日" + dayOf(o) + "㎡で " + A.fmt(n, 1) + "日分）× " + A.fmt(np.p) + "円", qty: "", cost: n * np.p, avg: np.avg, miss: !np.p, fix: {kind: "work", key: "ninku"}, q: n});
  }
}

/* ---------- 注意と、おすすめ ---------- */
function notes(o, opt){
  var b = norm(o), w = [], t = [], fk = (opt && opt.finK) || "", nd = ndOf(b);
  if (b.ts === "oa"){
    if (fk && fk !== "flCarpet" && fk !== "carpet" && fk !== "none") w.push("OAフロアの上は、500角のタイルカーペットにします（フロアタイル・CFはパネルの凹凸が出ます）。決めると、仕上げをタイルカーペットに替えます。");
    t.push("出入口は50mmほど床が上がります。スロープか框（見切り）が要ります（今は見積に入りません）。");
    return {w: w, t: t};
  }
  var tot = BD[b.b1].t + (b.b2 !== "none" ? BD[b.b2].t : 0), top = b.b2 !== "none" ? b.b2 : b.b1;
  if (!nd && tot < 24) w.push("根太が無い時は、板を合わせて24mm以上にしてください（今は" + tot + "mm）。");
  else if (nd && b.np === 455 && tot < 20) w.push("根太の間隔が455の時は、板を合わせて20mm以上が安心です（今は" + tot + "mm）。");
  if (b.h > 0){
    var lh = lay(b, fk), th = b.h - lh;
    if (b.ts === "none"){ if (Math.abs(th) > 3) w.push("束なしの時、床の高さは " + F(lh) + "mm になります（決めた高さは" + F(b.h) + "mm）。"); }
    else if (!fits(b, fk, b.h)) w.push("この高さ（" + T(b.h) + "mm）では組めません（" + why(b, fk, b.h) + "）。高さか組み方を変えてください。");
  }
  if (!b.nf && (fk === "floorFin" || fk === "flCF") && (top === "s12" || top === "pb20" || top === "k24" || top === "k28")) t.push("フロアタイル・CFは下の板の節や継ぎ目が出やすいので、上の板はラワンが安心です。");
  if (b.kw === "ma" && b.h > 0 && b.ts !== "none"){ var mh0 = +b.ma.split("x")[1], ud = b.h - (lay(b, fk) - b.ob - (nd ? nd[1] : 0));   /* CAD-1128：板の下から土間までが間柱より低い時 */
    if (ud < mh0) t.push("板の下から土間まで約" + F(Math.max(0, ud)) + "mmなので、間柱" + b.ma.replace("x", "×") + "は高さを切って使います。"); }
  if (b.kw === "none" && b.ts !== "ashi") t.push("壁際の受けが無いと、板の端がたわみます。壁に打てない時は「脚で受ける」があります。");
  return {w: w, t: t};
}

/* ---------- 断面の絵 ---------- */
function svg(o, opt){
  var b = norm(o); opt = opt || {};
  var VW = 394, VH = 184, xw = 10, x0 = 24, x1 = 226, yS = 150, g = "", labs = [];
  var E = function(s){ return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); };
  var R = function(x, y, w, h, f, st, ex){ return '<rect x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(Math.max(0.5, w)) + '" height="' + r1(Math.max(0.5, h)) + '" fill="' + f + '" stroke="' + (st || "#7a6540") + '" stroke-width="0.7"' + (ex || "") + '/>'; };
  var Ln = function(xa, ya, xb, yb, st, w){ return '<line x1="' + r1(xa) + '" y1="' + r1(ya) + '" x2="' + r1(xb) + '" y2="' + r1(yb) + '" stroke="' + st + '" stroke-width="' + (w || 0.7) + '"/>'; };
  var sq = function(x, y, w, h, hot){ return R(x, y, w, h, hot ? "#f6c56f" : "#e6c48d", hot ? "#b45309" : "#7a6540") + Ln(x, y, x + w, y + h, "#b39462", 0.5) + Ln(x + w, y, x, y + h, "#b39462", 0.5); };
  var post = function(xc, yt, kind, hot){ var c = kind === "kou" ? "#9aa3ab" : kind === "ashi" ? "#6b7280" : "#374151", s = hot ? "#2563B0" : "#1f2937", q = "";
    q += R(xc - 8, yS - 2.6, 16, 2.6, c, s) + R(xc - 2.6, yt + 2.6, 5.2, Math.max(0.5, yS - yt - 5.2), c, s);
    q += kind === "ashi" ? R(xc - 9, yt, 18, 4.4, "#bcab8b", "#7a6540") : R(xc - 7, yt, 14, 2.6, c, s); return q; };
  var fk = opt.finK || "", finN = b.nf ? "" : (opt.fin != null ? opt.fin : (FINN[fk] || "")), finC = /カーペット/.test(finN) ? "#8d949b" : /フローリング|無垢|ヘリンボーン/.test(finN) ? "#c99a68" : /畳/.test(finN) ? "#bfc882" : /CF/.test(finN) ? "#e3ded2" : "#cfc8bb";
  g += R(xw, 12, x0 - xw, yS + 2, "#e5e7eb", "#9ca3af"); for (var hy = 16; hy < yS + 6; hy += 9) g += Ln(xw, hy + 6, x0, hy, "#b6bcc6", 0.6);
  g += R(x0, yS, x1 - x0 + 8, 14, "#c5c5be", "#8f8f88"); labs.push({y: yS + 7, t: "土間（コンクリート）"});
  var wy = yS - 20, wt;   /* 壁際の印の高さ・文 */
  if (b.ts === "oa"){
    var ph = Math.max(12, b.oh * 0.5), top = yS - 1.6 - ph, hF0 = finN ? 4 : 0, PW = 34, wc = (x1 - x0) % PW || PW;
    g += R(x0, yS - 1.6, x1 - x0, 1.6, "#9aa0a6", "#80868b"); labs.push({y: yS - 0.8, t: "下地シート"});
    for (var px = x0; px < x1 - 0.5; px += (px === x0 ? wc : PW)){ var pw = px === x0 ? wc : PW;
      g += R(px + 0.5, top, pw - 1, 4.5, "#262b30", "#0b0d0f"); (pw > 20 ? [px + pw * 0.25 - 2, px + pw * 0.75 - 2] : [px + pw - 7]).forEach(function(lx){ g += R(lx, top + 4.5, 4, ph - 4.5, "#3a4148", "#0b0d0f"); }); }
    if (b.kw === "stand") g += R(x0 + 1, top + 4.5, 4, ph - 4.5, "#2563B0", "#1e4e8c");
    labs.push({y: top + ph / 2, t: "OAフロアのパネル 高さ" + b.oh});
    if (finN){ g += R(x0, top - hF0, x1 - x0, hF0, finC, "#5b6168"); for (var jx = x0 + wc; jx < x1 - 1; jx += PW) g += Ln(jx, top - hF0, jx, top, "#5b6168", 0.6); labs.push({y: top - hF0 / 2, t: finN + (/カーペット/.test(finN) ? "（500角）" : "")}); }
    wy = top + ph / 2; wt = KWN[b.kw];
  } else {
    var nd = ndOf(b), B1 = BD[b.b1], B2 = b.b2 !== "none" ? BD[b.b2] : null;
    var hF = finN ? Math.max(3.6, ftOf(b, fk) * 0.36) : 0, hB2 = B2 ? Math.max(4, B2.t * 0.42) : 0, hB1 = Math.max(4.6, B1.t * 0.42), hN = nd ? nd[1] * 0.36 : 0, wN = nd ? nd[0] * 0.36 : 0, hO = b.ob * 0.3;
    var tH = b.h > 0 ? b.h - lay(b, fk) : null, hT = b.ts === "none" ? 0 : tH != null ? Math.max(10, Math.min(44, tH * 0.36)) : 30;
    var yT = yS - hT, yO = yT - hO, yN = yO - hN, yB1 = yN - hB1, yB2 = yB1 - hB2, yF = yB2 - hF, lw = 0, gx = 0;
    /* 壁際の受け */
    if (b.kw === "taru" || b.kw === "ashi"){
      var two = b.ts === "ashi" && b.kw === "ashi", ls = two ? [36, 45] : (nd || [45, 45]), lh = Math.min(ls[1] * 0.36, yS - yN - 0.5); lw = ls[0] * 0.36; gx = b.kw === "ashi" ? 5 : 0;
      if (b.kw === "ashi" && yS - yN - lh > 4) g += post(x0 + gx + lw / 2, yN + lh, b.ts, true);
      g += sq(x0 + gx, yN, lw, lh, true);
      if (b.kw === "taru") g += Ln(xw + 4, yN + lh / 2, x0 + lw * 0.7, yN + lh / 2, "#111", 1.1) + Ln(x0 + lw * 0.7, yN + lh / 2 - 2.2, x0 + lw * 0.7, yN + lh / 2 + 2.2, "#111", 1.1);
      wy = yN + lh / 2;
    } else if (b.kw === "ma"){
      var ms2 = b.ma.split("x").map(Number), mh = Math.min(ms2[1] * 0.36, yS - yN - 0.5); lw = ms2[0] * 0.36;
      g += R(x0, yN, lw, mh, "#f6c56f", "#b45309") + Ln(xw + 4, yN + mh * 0.3, x0 + lw * 0.7, yN + mh * 0.3, "#111", 1.1) + Ln(xw + 4, yN + mh * 0.75, x0 + lw * 0.7, yN + mh * 0.75, "#111", 1.1);
      wy = yN + mh / 2;
    } else wy = yN + 4;
    wt = KWN[b.kw] + (b.kw === "ma" ? "（" + b.ma.replace("x", "×") + "）" : b.kw === "taru" ? "（" + (nd ? "上の垂木と同じ" : "垂木") + (nd || [45, 45]).join("×") + "）" : "");
    var xa = x0 + gx + lw, kind = b.ts, xs = [], x;
    if (b.ob){
      g += R(xa + (lw ? 1 : 0), yO, x1 - xa - (lw ? 1 : 0), hO, "#d6ae6e"); labs.push({y: yO + hO / 2, t: "大引" + b.ob + "角 @910"});
      if (kind !== "none") [x0 + 46, (x0 + x1) / 2 + 12, x1 - 20].forEach(function(px2){ g += post(px2, yT, kind); });
    }
    if (nd){
      var sp = b.np === 455 ? 52 : 36;
      for (x = lw ? x0 + sp : x0 + wN / 2 + 1; x + wN / 2 <= x1 - 1; x += sp) xs.push(x);
      xs.forEach(function(xc){ if (!b.ob && kind !== "none") g += post(xc, yT, kind); g += sq(xc - wN / 2, yN, wN, hN); });
      labs.push({y: yN + hN / 2, t: "垂木" + nd.join("×") + " @" + b.np + (b.ts === "none" ? "（じか置き）" : "")});
    } else if (!b.ob && kind !== "none"){
      var ps = kind === "ashi" ? 60 : b.tp === 455 ? 50 : b.tp === 606 ? 66 : 96;
      for (x = lw ? x0 + ps : x0 + 12; x <= x1 - 8; x += ps) g += post(x, yT, kind);
    }
    if (kind !== "none") labs.push({y: yT + hT / 2 + 2, t: kind === "ashi" ? "支持脚（1㎡に約7本）" : TSN[kind] + " @" + b.tp + (tH != null ? "・高さ約" + F(Math.max(0, tH)) : "")});
    g += R(x0, yB1, x1 - x0, hB1, B1.c); labs.push({y: yB1 + hB1 / 2, t: B1.n + (B2 ? "（下）" : "")});
    if (B2){ g += R(x0, yB2, x1 - x0, hB2, B2.c); labs.push({y: yB2 + hB2 / 2, t: B2.n + "（上）"}); }
    if (finN){ g += R(x0, yF, x1 - x0, hF, finC, "#6b7280"); labs.push({y: yF + hF / 2, t: finN.replace(/\d+$/, "") + "（" + T(ftOf(b, fk)) + "mm）"}); }
    else if (b.nf) labs.push({y: yB2 - 3, t: "仕上げは張らない"});
  }
  /* 右の名前（重ねない） */
  labs.sort(function(p, q){ return p.y - q.y; });
  var ly = [], i; for (i = 0; i < labs.length; i++) ly.push(i ? Math.max(labs[i].y, ly[i - 1] + 15) : Math.max(14, labs[i].y - (labs.length - 1) * 4));
  var over = ly[ly.length - 1] - (VH - 26); if (over > 0) for (i = 0; i < ly.length; i++) ly[i] -= over;
  for (i = 1; i < ly.length; i++) if (ly[i] < ly[i - 1] + 15) ly[i] = ly[i - 1] + 15;
  labs.forEach(function(L, k){ g += '<polyline points="' + r1(x1 + 1) + "," + r1(L.y) + " " + r1(x1 + 12) + "," + r1(ly[k]) + " " + r1(x1 + 17) + "," + r1(ly[k]) + '" fill="none" stroke="#6b7280" stroke-width="0.6"/><text x="' + (x1 + 19) + '" y="' + r1(ly[k] + 3.4) + '" style="font-size:10px;fill:#111;font-weight:600">' + E(L.t) + "</text>"; });
  /* 壁際 */
  g += Ln(xw + 4, wy, xw + 4, VH - 14, "#b45309", 0.8) + '<text x="' + xw + '" y="' + (VH - 4) + '" style="font-size:10.5px;fill:#9a3412;font-weight:800">壁際：' + E(wt) + "</text>";
  g += '<text x="' + (xw + 1) + '" y="9" style="font-size:8.5px;fill:#6b7280">壁</text>';
  return '<svg viewBox="0 0 ' + VW + " " + VH + '" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block;max-height:34vh" font-family="sans-serif">' + g + "</svg>";
}

/* ---------- 決める画面（1枚。絵は上に出したまま、下で選ぶ） ---------- */
var CSS = "#ok1124s{position:fixed;inset:0;z-index:2147483120;background:rgba(17,24,39,.5);display:flex;align-items:flex-end;justify-content:center}" +
  "#ok1124s .bx{background:#fff;color:#111;width:100%;max-width:560px;max-height:96vh;border-radius:16px 16px 0 0;display:flex;flex-direction:column;box-shadow:0 -6px 24px rgba(0,0,0,.25)}" +
  "#ok1124s .hd{display:flex;align-items:baseline;gap:8px;padding:10px 14px 2px;font-size:16px;font-weight:800}#ok1124s .hd small{font-weight:600;color:#6b7280;font-size:12px}" +
  "#ok1124s .pic{padding:0 8px}#ok1124s .cap{font-size:12px;color:#374151;padding:0 14px 6px;font-weight:700;border-bottom:1px solid #e5e7eb}" +
  "#ok1124s .sc{overflow-y:auto;padding:4px 12px 12px;flex:1 1 auto;-webkit-overflow-scrolling:touch}" +
  "#ok1124s .lab{font-size:13px;font-weight:800;margin:10px 0 4px;color:#111}#ok1124s .lab small{font-weight:600;color:#6b7280}" +
  "#ok1124s .g{display:grid;grid-template-columns:repeat(2,1fr);gap:6px}#ok1124s .g3{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}" +
  "html body #ok1124s button.o{min-height:44px;border:1.5px solid #cbd5e1;background:#fff;color:#111;border-radius:10px;font-size:13px;font-weight:700;padding:4px 6px;line-height:1.25;box-shadow:none}" +
  "html body #ok1124s button.o.on{border-color:#2563B0;background:#eaf2fd;color:#0b3d82;box-shadow:inset 0 0 0 1px #2563B0}" +
  "html body #ok1124s button.o small{display:block;font-weight:600;color:#6b7280;font-size:10.5px;margin-top:1px}html body #ok1124s button.o.on small{color:#31588f}" +
  "html body #ok1124s button.tg{width:100%;min-height:42px;margin-top:10px;border:1.5px dashed #94a3b8;background:#f8fafc;color:#111;border-radius:10px;font-size:13px;font-weight:800}" +
  "#ok1124s .mat{font-size:12.5px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:8px 10px;margin-top:10px;line-height:1.65}#ok1124s .mat b{display:block;font-size:12.5px}" +
  "#ok1124s .wr{font-size:12.5px;color:#9a3412;background:#fff7ed;border:1px solid #fed7aa;border-radius:10px;padding:7px 10px;margin-top:8px;line-height:1.5;font-weight:700}" +
  "#ok1124s .tip{font-size:12.5px;color:#1e3a8a;background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:7px 10px;margin-top:8px;line-height:1.5}" +
  "#ok1124s .ft{display:flex;gap:8px;padding:8px 12px calc(10px + env(safe-area-inset-bottom));border-top:1px solid #e5e7eb}" +
  "html body #ok1124s .ft button{min-height:48px;border-radius:12px;font-size:15px;font-weight:800;border:1.5px solid #cbd5e1;background:#fff;color:#111;flex:1;box-shadow:none}" +
  "html body #ok1124s .ft button.pri{background:#2563B0;border-color:#2563B0;color:#fff;flex:2.2}";
var CSS2 = "#ok1124s .g5{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}" +
  "#ok1124s .hid{font-size:12.5px;color:#4b5563;background:#f3f4f6;border:1px solid #e5e7eb;border-radius:10px;padding:7px 10px;margin-top:8px;line-height:1.65}#ok1124s .hid b{display:block;color:#111;font-size:12.5px}" +
  "html body #ok1124s button.o small.rg{color:#0b3d82;font-weight:800}html body #ok1124s button.o.on small.rg{color:#0b3d82}";
function close(){ var e = document.getElementById("ok1124s"); if (e) e.remove(); }
function open(o, opt, cb){   /* CAD-1130：1枚の画面 ①仕上げ（厚み）②床の高さ ③その高さでできる組み方だけ（出ない物は下に理由） */
  opt = opt || {}; close(); loadPosts();
  if (!document.getElementById("ok1124css")){ var st = document.createElement("style"); st.id = "ok1124css"; st.textContent = CSS; document.head.appendChild(st); }
  if (!document.getElementById("ok1130css")){ var st2 = document.createElement("style"); st2.id = "ok1130css"; st2.textContent = CSS2; document.head.appendChild(st2); }
  var cur = norm(o || def()), more = cur.p === "c" || !!opt.more, pick = !!opt.finPick, fin = opt.finK || "", msg = "", root = document.createElement("div"); root.id = "ok1124s";
  if (pick && !(FINT[fin] > 0)) fin = "floorFin";
  if (pick && cur.ts === "oa") fin = "flCarpet";
  if (opt.h > 0 && !(cur.h > 0)) cur.h = opt.h;
  root.innerHTML = '<div class="bx"><div class="hd">置き床<small>' + (opt.title ? String(opt.title).replace(/</g, "&lt;") : "") + '</small></div><div class="pic"></div><div class="cap"></div><div class="sc"></div>' +
    '<div class="ft"><button type="button" data-can>やめる</button><button type="button" class="pri" data-ok>この組み方に決める</button></div></div>';
  document.body.appendChild(root);
  var q = function(s){ return root.querySelector(s); };
  var fkFor = function(b){ return b.ts === "oa" ? (pick || fin !== "none" ? "flCarpet" : "none") : fin; };   /* OAフロアの上はタイルカーペット */
  var presetOf = function(p){ var b = Object.assign(clone(p.ok), {h: cur.h, nf: cur.nf, ft: cur.ft, ma: cur.ma}); if (p.ok.oh) b.oh = p.ok.oh; return norm(b); };
  var lbl = function(b){ var p = pre(b.p); return p ? p.n : name(b); };
  var chips = function(key, list, cls){ return '<div class="' + (cls || "g3") + '">' + list.map(function(x){ return '<button type="button" class="o' + (String(cur[key]) === String(x[0]) ? " on" : "") + '" data-k="' + key + '" data-v="' + x[0] + '">' + x[1] + (x[2] ? "<small>" + x[2] + "</small>" : "") + "</button>"; }).join("") + "</div>"; };
  var numChip = function(key, list, unit, zero){ var std = list.some(function(v){ return v === cur[key]; });
    return '<div class="g3">' + list.map(function(v){ return '<button type="button" class="o' + (cur[key] === v ? " on" : "") + '" data-k="' + key + '" data-v="' + v + '">' + (v === 0 ? zero : F(v) + unit) + "</button>"; }).join("") +
      '<button type="button" class="o' + (std ? "" : " on") + '" data-pad="' + key + '">' + (std ? "数字で入れる" : F(cur[key]) + unit) + "</button></div>"; };
  function paint(){
    cur = norm(cur);
    var H = cur.h > 0 ? cur.h : 0, fk = fkFor(cur);
    if (H && !fits(cur, fk, H)){   /* 高さ・仕上げを変えて今の組み方が組めなくなった時は、組める物に替えて理由を出す */
      var alt = null; PRE.some(function(p){ var b = presetOf(p); if (fits(b, fkFor(b), H)){ alt = {p: p, b: b}; return true; } return false; });
      if (alt){ msg = "「" + lbl(cur) + "」は高さ" + T(H) + "mmでは組めないので（" + why(cur, fk, H) + "）、「" + alt.p.n + "」にしました。"; cur = alt.b; if (pick && cur.ts === "oa") fin = "flCarpet"; fk = fkFor(cur); }
    }
    var oa = cur.ts === "oa", r = range(cur, fk);
    if (oa && H && r) cur.oh = OAH.indexOf(H) >= 0 ? H : OAH.reduce(function(m, v){ return Math.abs(v + r.oa - H) < Math.abs(m + r.oa - H) ? v : m; }, cur.oh);   /* OAフロアはパネルの高さを自動で（50・75・100 を押したら、そのパネル＝OA50 など） */
    var L = lay(cur, fk), ftv = ftOf(cur, fk), pp = H && r && !oa && cur.ts !== "none" ? postFor(cur, fk, H) : null, nt = notes(cur, {finK: fk}), h = "";
    q(".pic").innerHTML = svg(cur, {finK: fk});
    q(".cap").textContent = oa ? "床が上がる高さ：約" + T(L) + "mm（パネル" + cur.oh + (ftv ? "＋カーペット" : "") + "）" :
      cur.ts === "none" ? "床の高さは " + T(L) + "mm で決まります（根太と板" + (ftv ? "と仕上げ" : "") + "）" :
      !r ? TSN[cur.ts] + "のカタログのデータ待ち（高さの範囲が出せません）" :
      H ? "高さ" + T(H) + " ＝ 仕上げ" + T(ftv) + "＋" + (cur.ts === "ashi" ? "板" + T(L - ftv - BD[cur.b1].t) + "＋床高" + T(H - r.base) : (cur.ob ? "大引と" : "") + (ndOf(cur) ? "根太と" : "") + "板" + T(L - ftv) + "＋束" + T(H - L)) + (pp ? "（" + pp[0] + "）" : "") :
      "この組み方でできる高さ：" + rangeTxt(cur, fk) + "（仕上げ" + T(ftv) + "mmこみ）";
    /* ① 仕上げ */
    if (pick){
      h += '<div class="lab">① 仕上げ <small>厚みも高さに入ります</small></div><div class="g3">' + FINS.map(function(f){ var on = f[0] === "flMuku" ? /^flMuku/.test(fin) : fin === f[0];
        return '<button type="button" class="o' + (on ? " on" : "") + '" data-fin="' + f[0] + '">' + f[1] + "<small>" + FTX[f[0]] + "</small></button>"; }).join("") + "</div>";
      if (/^flMuku/.test(fin)) h += '<div class="lab">無垢板の厚み</div><div class="g3">' + [["flMuku", "15mm", "基本"], ["flMuku30", "30mm"]].map(function(x){ return '<button type="button" class="o' + (fin === x[0] ? " on" : "") + '" data-fin="' + x[0] + '">' + x[1] + (x[2] ? "<small>" + x[2] + "</small>" : "") + "</button>"; }).join("") + "</div>";
    } else {
      h += '<div class="lab">① 仕上げ <small>' + (FSN[fin] || FINN[fin] ? (FSN[fin] || FINN[fin]) + " " + T(ftOf({ft: cur.ft}, fin)) + "mm（部屋で選んだ物）" : "なし") + "</small></div>";
      if (opt.nfRow) h += chips("nf", [[0, "張る", "部屋で選んだ床"], [1, "張らない", "板のまま"]], "g");
    }
    if (fk === "tatami" && !cur.nf) h += '<div class="lab">畳の厚み</div>' + chips("ft", TATA.map(function(v, i){ return [v, v + "mm", i ? "" : "基本"]; }));
    /* ② 床の高さ */
    var L4 = /^(flCarpet|carpet)$/.test(fk) ? [0, 50, 75, 100] : [0, 100, 150, 200], on4 = L4.indexOf(cur.h) >= 0;   /* CAD-1135（翔伍 12/15「そうしよう」）：タイルカーペット（OAフロア）は低い床なので 50・75・100 */
    h += '<div class="lab">② 床の高さ <small>' + (opt.za ? "下の床" : "土間") + 'から仕上げの上まで</small></div><div class="g5">' + L4.map(function(v){ return '<button type="button" class="o' + (cur.h === v ? " on" : "") + '" data-k="h" data-v="' + v + '">' + (v ? v : "あとで") + "</button>"; }).join("") +
      '<button type="button" class="o' + (on4 ? "" : " on") + '" data-pad="h">' + (on4 ? "数字で" : T(cur.h)) + "</button></div>";
    if (msg) h += '<div class="tip">💡 ' + msg + "</div>";
    /* ③ 組み方（高さを決めたら、できる物だけ） */
    var ok3 = [], ng3 = [];
    PRE.forEach(function(p){ var b = presetOf(p), f = fkFor(b); (fits(b, f, H) ? ok3 : ng3).push({p: p, b: b, f: f}); });
    var fx = !ftv ? "仕上げなし" : (FSN[fk] || "仕上げ") + T(ftv);
    h += '<div class="lab">' + (H ? "③ 高さ" + T(H) + "・" + fx + "でできる組み方（" + ok3.length + "）" : "③ 組み方 <small>できる高さつき</small>") + "</div>";
    if (ok3.length) h += '<div class="g">' + ok3.map(function(x){ return '<button type="button" class="o' + (cur.p === x.p.id ? " on" : "") + '" data-pre="' + x.p.id + '">' + x.p.n + "<small>" + x.p.d + '</small><small class="rg">' + rangeTxt(x.b, x.f) + "</small></button>"; }).join("") + "</div>";
    else h += '<div class="wr">⚠ 高さ' + T(H) + "mmでできる組み方がありません。高さを変えてください。</div>";
    if (H && ng3.length) h += '<div class="hid"><b>高さ' + T(H) + "mmではできない物（しまっています）</b>" + ng3.map(function(x){ return x.p.n + "：" + why(x.b, x.f, H); }).join("<br>") + "</div>";
    nt.w.forEach(function(x){ h += '<div class="wr">⚠ ' + x + "</div>"; });
    h += '<button type="button" class="tg" data-tg>' + (more ? "▲ 細かい所をしまう" : "▼ 細かく決める（束・根太・板・壁際・手間）") + "</button>";
    if (more){
      var hid = [], fc = function(key, list, cls){   /* 高さを決めた時は、入らない物をしまう（下に理由） */
        if (!H) return chips(key, list, cls);
        return chips(key, list.filter(function(x){ if (String(cur[key]) === String(x[0])) return true;
          var t = clone(cur); t[key] = NUMK.test(key) ? +x[0] : x[0]; t = norm(t); var f = fkFor(t), ok = key === "oh" ? Math.abs(lay(t, f) - H) <= 10 : fits(t, f, H);
          if (!ok) hid.push(String(x[1]) + "（" + (key === "oh" ? "高さ" + T(lay(t, f)) + "mmになる" : why(t, f, H)) + "）"); return ok; }), cls); };
      if (oa){
        h += '<div class="lab">パネルの高さ <small>床下に通す配線の量で決める</small></div>' + fc("oh", [[30, "30mm"], [40, "40mm"], [50, "50mm", "よく使う"], [75, "75mm"], [100, "100mm"]]);
        h += '<div class="lab">壁際</div>' + chips("kw", [["cut", "切って合わせる"], ["stand", "切って補助脚", "端がしっかりする"]], "g");
      } else {
        var kouN = posts("kou").length;
        h += '<div class="lab">支える物</div>' + fc("ts", [["pura", "プラ束"], ["kou", "鋼製束", kouN ? "" : "カタログ待ち"], ["ashi", "支持脚", "二重床用"], ["none", "束なし", "土間にじか置き"]].filter(function(x){ return x[0] !== "kou" || kouN || cur.ts === "kou"; }), "g");
        if (cur.ts !== "ashi" && cur.ts !== "none") h += '<div class="lab">束の間隔</div>' + chips("tp", [[455, "455"], [606, "606"], [910, "910"]]);
        if (cur.ts !== "ashi"){
          h += '<div class="lab">大引</div>' + fc("ob", [[0, "なし"], [105, "105角"], [90, "90角"]]);
          h += '<div class="lab">根太（垂木）<small>幅×高さ</small></div>' + fc("nd", [["none", "なし"], ["45x45", "45×45"], ["45x60", "45×60"], ["36x45", "36×45"], ["30x40", "30×40"]]);
          if (cur.nd !== "none") h += '<div class="lab">根太の間隔</div>' + chips("np", [[303, "303"], [455, "455"]]);
        }
        h += '<div class="lab">下の板</div>' + fc("b1", [["s12", "針葉樹合板12"], ["k24", "合板24"], ["k28", "合板28"], ["pb20", "PB20", "パーティクルボード"]], "g");
        h += '<div class="lab">上の板 <small>2枚目</small></div>' + fc("b2", [["none", "なし"], ["s12", "針葉樹合板12"], ["r9", "ラワン9"], ["r55", "ラワン5.5"], ["r12", "ラワン12"]]);
        h += '<div class="lab">壁際</div>' + chips("kw", [["taru", "垂木を壁に打つ", (ndOf(cur) ? "上の垂木と同じ " : "") + (ndOf(cur) || [45, 45]).join("×")], ["ma", "間柱を壁に打つ", cur.ma.replace("x", "×")], ["ashi", "脚で受ける", "壁に打てない時"], ["none", "受けなし"]].filter(function(x){ return !(cur.ts === "none" && x[0] === "ashi"); }), "g");
        if (cur.kw === "ma") h += '<div class="lab">間柱の大きさ</div>' + chips("ma", MAS);
      }
      h += '<div class="lab">大工の手間 <small>1人が1日で組める広さ</small></div>' + numChip("day", oa ? [0, 30, 60] : [0, 10, 20], "㎡", "初期（" + (oa ? 40 : 14) + "㎡）");
      if (hid.length) h += '<div class="hid"><b>高さ' + T(H) + "mmで入らないので、しまった物</b>" + hid.join("<br>") + "</div>";
    }
    nt.t.forEach(function(x){ h += '<div class="tip">💡 ' + x + "</div>"; });
    if (opt.area > 0){ var it = items(cur, {a: opt.area, per: opt.per, w: opt.w, h: opt.hh, fh: H, fk: fk});
      h += '<div class="mat"><b>この広さ（' + F(opt.area, 1) + "㎡）で使う材料の目安</b>" + it.map(function(x){ return "・" + x.pv; }).join("<br>") + "<br>・大工の手間：約" + F(nin(cur, opt.area), 1) + "日分（1日" + dayOf(cur) + "㎡）</div>"; }
    var sc = q(".sc"), st0 = sc.scrollTop; sc.innerHTML = h; sc.scrollTop = st0;
  }
  root.__paint = paint;
  var cancel = function(){ close(); try { if (opt.cancel) opt.cancel(); } catch(e){} };
  root.addEventListener("click", function(ev){
    var t = ev.target; if (t === root){ cancel(); return; }
    var b = t.closest ? t.closest("button") : null; if (!b) return;
    msg = "";
    if (b.hasAttribute("data-can")){ cancel(); return; }
    if (b.hasAttribute("data-ok")){
      var out = norm(cur), f9 = fkFor(out); close();
      try { var d0 = clone(out); d0.h = 0; S.ok1124 = d0; if (pick) S.okFin1130 = f9; } catch(e){}
      try { if (cb) cb(out, {fin: pick ? f9 : fin}); } catch(e2){ console.warn("OK1124", e2); }
      return;
    }
    if (b.hasAttribute("data-tg")){ more = !more; paint(); return; }
    if (b.dataset.fin){ fin = b.dataset.fin;
      if (cur.ts === "oa" && fin !== "flCarpet"){ var a2 = null; PRE.some(function(p){ if (p.id === "oa") return false; var bb = presetOf(p); if (fits(bb, fin, cur.h)){ a2 = {p: p, b: bb}; return true; } return false; });
        if (!a2) a2 = {p: PRE[0], b: presetOf(PRE[0])}; cur = a2.b; msg = "OAフロアはタイルカーペットの時だけなので、「" + a2.p.n + "」にしました。"; }
      paint(); return; }
    if (b.dataset.pre){ var p = pre(b.dataset.pre); cur = presetOf(p); if (p.id === "oa" && pick && fin !== "flCarpet"){ fin = "flCarpet"; msg = "OAフロアの上は、タイルカーペットにしました。"; } paint(); return; }
    if (b.dataset.k){ var k = b.dataset.k, v = b.dataset.v; cur[k] = NUMK.test(k) ? +v : v; paint(); return; }
    if (b.dataset.pad){ var key = b.dataset.pad, isH = key === "h";
      try { openPad({title: isH ? "床の高さ（仕上げの上まで）" : "1人が1日で組める広さ", unit: isH ? "mm" : "㎡", std: false, value: cur[key] || "", done: function(x){ if (x > 0 && x <= (isH ? 2000 : 500)){ cur[key] = isH ? Math.round(x) : Math.round(x * 10) / 10; paint(); } }}); } catch(e3){}
      return; }
  });
  paint();
}

/* ---------- 座上げ（新築・増築）の記録 det につなぐ ---------- */
function qopts(){ return PRE.map(function(p){ return [p.id, p.n]; }).concat([["c", "細かく決める…"]]); }
function zaFix(det){ var o = det.ok; if (!o) return; o = det.ok = norm(o); det.okp = o.p;
  if (o.ts === "oa"){ if (det.fin !== "carpet" && det.fin !== "flCarpet" && det.fin !== "none") det.fin = "flCarpet"; det.h = o.oh; o.h = 0; return; }
  if (o.h > 0) det.h = o.h;
  var mn = minH(o, det.fin);   /* あり得ない高さ（束が入らない）にしない。束なしは、根太と板の厚みがそのまま高さ */
  var mx = maxH(o, det.fin); if (o.ts === "none") det.h = mn; else if (!(+det.h >= mn) || (mx > 0 && +det.h > mx)) det.h = stdH(o, det.fin);   /* CAD-1130：高い方も束の型の上限まで */
  o.h = 0;   /* 座上げの高さは det.h が持つ（2か所に持たない） */
}
function zaSet(det, id){ var p = pre(id); if (!p) return; var o = norm(p.ok); if (det.ok && det.ok.day) o.day = det.ok.day; det.ok = o; try { var d0 = clone(o); d0.h = 0; S.ok1124 = d0; } catch(e){} zaFix(det); }
function zaOpen(det, opt, done, before){   /* CAD-1130：仕上げもこの画面で選ぶ（det.fin に戻す） */
  opt = Object.assign({za: true, finPick: true, finK: det.fin || "floorFin", h: det.h || 0}, opt || {});
  open(det.ok || def(), opt, function(o, ex){ if (before) before(); if (ex && ex.fin && ex.fin !== "none") det.fin = ex.fin; det.ok = o; zaFix(det); if (done) done(o); });
}
function zaOn(det){ return !!(det && det.m === "oki" && det.ok && (!det.okiT || det.okiT === "std")); }
/* 同じ中身で、となり合う置き床の記録（L字の部屋は四角いくつかに分かれて入る）を1つにまとめる。壁際の長さは、合わせた形のまわり（記録どうしの境は数えない） */
function zaGroups(recs){
  var L = (recs || []).filter(function(r){ return r && r.za && zaOn(r.det) && r.x1 > r.x0 && r.y1 > r.y0; }), par = L.map(function(_, i){ return i; }), M = new Map(), S2 = [], G = {}, i, j;
  var find = function(k){ while (par[k] !== k){ par[k] = par[par[k]]; k = par[k]; } return k; };
  var K = L.map(function(r){ var d = r.det, o = norm(d.ok), rm = "x"; try { var q = roomAt((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2); if (q) rm = q.cid; } catch(e){}   /* 部屋が違えば別（間の壁の両側に受けが要る） */
    return JSON.stringify([rm, sig(o), o.ma, o.ft, o.tp, o.np, o.day, o.oh, d.fin, d.cf, d.flsub, d.under, d.h]); });
  var sh = function(a, b){ var T = 60;   /* 部屋を四角に分けた時、切れ目に50mmのすき間が残る事がある */
    if (Math.abs(a.x1 - b.x0) < T || Math.abs(b.x1 - a.x0) < T) return Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
    if (Math.abs(a.y1 - b.y0) < T || Math.abs(b.y1 - a.y0) < T) return Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0));
    return 0; };
  for (i = 0; i < L.length; i++) for (j = i + 1; j < L.length; j++){ if (K[i] !== K[j]) continue; var s = sh(L[i], L[j]); if (s > 50){ S2.push([i, j, s]); par[find(j)] = find(i); } }
  L.forEach(function(r, n){ var p = find(n), g = G[p] = G[p] || {recs: [], a: 0, per: 0, x0: 1e12, y0: 1e12, x1: -1e12, y1: -1e12};
    g.recs.push(r); g.a += (r.x1 - r.x0) * (r.y1 - r.y0) / 1e6; g.per += 2 * ((r.x1 - r.x0) + (r.y1 - r.y0));
    g.x0 = Math.min(g.x0, r.x0); g.y0 = Math.min(g.y0, r.y0); g.x1 = Math.max(g.x1, r.x1); g.y1 = Math.max(g.y1, r.y1); });
  S2.forEach(function(q){ G[find(q[0])].per -= 2 * q[2]; });
  Object.keys(G).forEach(function(k){ var g = G[k]; g.w = g.x1 - g.x0; g.h = g.y1 - g.y0; g.recs.forEach(function(r, n){ M.set(r, {lead: n === 0, g: g}); }); });
  return M;
}

window.OK1124 = {PRE: PRE, FINS: FINS, maxH: maxH, range: range, fits: fits, why: why, postFor: postFor, posts: posts, rangeTxt: rangeTxt, ftOf: ftOf, def: def, norm: norm, match: match, name: name, short: short, lay: lay, minH: minH, stdH: stdH, items: items, rows: rows, nin: nin, dayOf: dayOf, notes: notes, svg: svg, open: open, close: close,
  qopts: qopts, zaSet: zaSet, zaOpen: zaOpen, zaFix: zaFix, zaOn: zaOn, zaGroups: zaGroups};
})();
