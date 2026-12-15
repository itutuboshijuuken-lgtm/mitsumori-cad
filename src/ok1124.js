// @block ok1124
/* ===== CAD-1124（翔伍 12/15）置き床の組み方 =====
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
var MAS = [["45x105", "45×105", "基本"], ["30x105", "30×105"], ["27x105", "27×105"], ["45x120", "45×120"], ["30x120", "30×120"], ["30x90", "30×90"]];   /* CAD-1128（翔伍 12/15「間柱は基本を45×105にして、他も選べる様に」） */
var KWN = {taru: "垂木を壁に打つ", ma: "間柱を壁に打つ", ashi: "脚で受ける（壁に打たない）", none: "受けなし", cut: "パネルを切って合わせる", stand: "切って補助脚を入れる"};
var PRE = [
  {id: "taru", n: "垂木ころがし", d: "プラ束＋垂木＋合板12＋ラワン9", ok: {ts: "pura", tp: 910, ob: 0, nd: "45x45", np: 303, b1: "s12", b2: "r9", kw: "taru"}},
  {id: "ita2", n: "合板2枚（根太なし）", d: "プラ束＋合板12を2枚", ok: {ts: "pura", tp: 455, ob: 0, nd: "none", np: 303, b1: "s12", b2: "s12", kw: "taru"}},
  {id: "obiki", n: "大引＋根太", d: "プラ束＋大引90＋垂木＋合板12", ok: {ts: "pura", tp: 910, ob: 90, nd: "45x45", np: 303, b1: "s12", b2: "none", kw: "taru"}},
  {id: "atsu", n: "大引＋厚い合板", d: "プラ束＋大引90＋合板24", ok: {ts: "pura", tp: 910, ob: 90, nd: "none", np: 303, b1: "k24", b2: "none", kw: "taru"}},
  {id: "niju", n: "二重床（支持脚）", d: "支持脚＋PB20＋合板12", ok: {ts: "ashi", tp: 606, ob: 0, nd: "none", np: 303, b1: "pb20", b2: "s12", kw: "ashi"}},
  {id: "oa", n: "OAフロア（事務所）", d: "樹脂パネル＋タイルカーペット", ok: {ts: "oa", tp: 606, ob: 0, nd: "none", np: 303, b1: "none", b2: "none", kw: "cut", oh: 50}}
];
var FINN = {floorFin: "フロアタイル", flCF: "CF", flComp: "フローリング", flSheet: "フローリング", flMuku: "無垢板", flMuku30: "無垢板30", flHerring: "ヘリンボーン", flCarpet: "タイルカーペット", carpet: "タイルカーペット", tatami: "畳"};
var FINT = {floorFin: 3, flCF: 2, flComp: 12, flSheet: 12, flMuku: 15, flMuku30: 30, flHerring: 12, flCarpet: 6.5, carpet: 6.5, tatami: 55};

function clone(o){ return JSON.parse(JSON.stringify(o)); }
function r1(v){ return Math.round(v * 10) / 10; }
function F(v, d){ try { return fmt(v, d); } catch(e){ return String(d ? Math.round(v * 10) / 10 : Math.round(v)); } }
function pre(id){ for (var i = 0; i < PRE.length; i++) if (PRE[i].id === id) return PRE[i]; return null; }
function norm(o){
  var b = clone(PRE[0].ok), k; b.nf = 0; b.h = 0; b.oh = 50; b.day = 0;
  if (o) for (k in o) if (o[k] != null && k !== "p") b[k] = o[k];
  if (!TSN[b.ts]) b.ts = "pura";
  b.tp = [455, 606, 910].indexOf(+b.tp) >= 0 ? +b.tp : 910; b.np = +b.np === 455 ? 455 : 303; b.ob = [90, 105].indexOf(+b.ob) >= 0 ? +b.ob : 0;
  b.h = Math.max(0, Math.round(+b.h || 0)); b.day = Math.max(0, +b.day || 0); b.nf = b.nf ? 1 : 0;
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
function lay(b, finK){ if (b.ts === "oa") return b.oh + (finK && finK !== "none" ? 6.5 : 0); var nd = ndOf(b); return b.ob + (nd ? nd[1] : 0) + BD[b.b1].t + (b.b2 !== "none" ? BD[b.b2].t : 0) + (b.nf ? 0 : (FINT[finK] || 0)); }
function minH(o, finK){ var b = norm(o), l = lay(b, finK); return Math.round(b.ts === "oa" || b.ts === "none" ? l : l + 25); }   /* 束が入る一番低い高さ（束は25mmから、と見ている） */
function stdH(o, finK){ var b = norm(o), m = minH(b, finK); return b.ts === "oa" ? b.oh : b.ts === "none" ? m : Math.max(100, Math.ceil(m / 50) * 50); }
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
    L.push({t: "work", key: "oaSheet1124", name: pr + "置き床 OAフロア 下地シート", q: a * 1.05, unit: "㎡", sp: F(a * 1.05, 1) + "㎡（5%増し）", pv: "下地シート：" + F(a * 1.05, 1) + "㎡"});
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
  if (nT > 0){
    if (b.ts === "pura") L.push({t: "work", key: "puraTsuka", name: pr + "置き床 プラ束", q: nT, unit: "本", sp: nT + "本（" + how + "）", pv: "プラ束：" + nT + "本"});
    else if (b.ts === "kou") L.push({t: "simple", cat: "鋼製束", name: pr + "置き床 鋼製束", n: nT, sp: nT + "本（" + how + "）", pv: "鋼製束：" + nT + "本"});
    else L.push({t: "work", key: "okiAshi", name: pr + "置き床 支持脚", q: nT, unit: "本", sp: nT + "本（" + how + "）", pv: "支持脚：" + nT + "本"});
  }
  if (Lob) L.push(Lob); if (Lnd) L.push(Lnd); if (Lkw) L.push(Lkw);
  var nSh = cl(a / 1.6562 * 1.05), two2 = b.b2 !== "none";
  var bd = function(k, tag){ var B = BD[k];
    if (k === "pb20"){ var nB = cl(a / 1.092 * 1.05); L.push({t: "work", key: "okiBan", name: pr + "置き床 下地 パーティクルボード20mm" + tag, q: nB, unit: "枚", sp: nB + "枚（600×1820・5%増し）", pv: "パーティクルボード20（600×1820）：" + nB + "枚"}); }
    else L.push({t: "sheet", cat: B.cat, tk: B.t, name: pr + "置き床 下地 " + B.n + "mm" + tag, w: 910, l: 1820, n: nSh, sp: "床 " + F(a, 1) + "㎡（5%増し）", pv: B.n + "（3×6）：" + nSh + "枚"}); };
  bd(b.b1, two2 ? "（1枚目）" : ""); if (two2) bd(b.b2, "（2枚目）");
  return L;
}
function rows(o, G, A){
  if (!A) return;
  items(o, G).forEach(function(it){
    if (it.t === "lum") A.lum(it.key, it.name, it.a, it.b, it.needs, it.sp, false);
    else if (it.t === "sheet") A.sheet(it.cat, it.tk, it.name, it.w, it.l, it.n, it.sp);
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
    else if (th < 25) w.push("この高さだと束が入りません（根太と板だけで" + F(lh) + "mm）。高さを上げるか、根太を低くするか、束なしにしてください。");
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
    var hF = finN ? 3.6 : 0, hB2 = B2 ? Math.max(4, B2.t * 0.42) : 0, hB1 = Math.max(4.6, B1.t * 0.42), hN = nd ? nd[1] * 0.36 : 0, wN = nd ? nd[0] * 0.36 : 0, hO = b.ob * 0.3;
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
    if (finN){ g += R(x0, yF, x1 - x0, hF, finC, "#6b7280"); labs.push({y: yF + hF / 2, t: finN}); }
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
function close(){ var e = document.getElementById("ok1124s"); if (e) e.remove(); }
function open(o, opt, cb){
  opt = opt || {}; close();
  if (!document.getElementById("ok1124css")){ var st = document.createElement("style"); st.id = "ok1124css"; st.textContent = CSS; document.head.appendChild(st); }
  var cur = norm(o || def()), more = cur.p === "c" || !!opt.more, root = document.createElement("div"); root.id = "ok1124s";
  if (opt.noH) cur.h = 0; else if (opt.h > 0 && !(cur.h > 0)) cur.h = opt.h;
  root.innerHTML = '<div class="bx"><div class="hd">置き床の組み方<small>' + (opt.title ? String(opt.title).replace(/</g, "&lt;") : "") + '</small></div><div class="pic"></div><div class="cap"></div><div class="sc"></div>' +
    '<div class="ft"><button type="button" data-can>やめる</button><button type="button" class="pri" data-ok>この組み方に決める</button></div></div>';
  document.body.appendChild(root);
  var q = function(s){ return root.querySelector(s); };
  var chips = function(key, list, cls){ return '<div class="' + (cls || "g3") + '">' + list.map(function(x){ return '<button type="button" class="o' + (String(cur[key]) === String(x[0]) ? " on" : "") + '" data-k="' + key + '" data-v="' + x[0] + '">' + x[1] + (x[2] ? "<small>" + x[2] + "</small>" : "") + "</button>"; }).join("") + "</div>"; };
  var numChip = function(key, list, unit, zero){ var std = list.some(function(v){ return v === cur[key]; });
    return '<div class="g3">' + list.map(function(v){ return '<button type="button" class="o' + (cur[key] === v ? " on" : "") + '" data-k="' + key + '" data-v="' + v + '">' + (v === 0 ? zero : F(v) + unit) + "</button>"; }).join("") +
      '<button type="button" class="o' + (std ? "" : " on") + '" data-pad="' + key + '">' + (std ? "数字で入れる" : F(cur[key]) + unit) + "</button></div>"; };
  function paint(){
    cur = norm(cur);
    var fk = cur.ts === "oa" && opt.finK !== "none" ? "flCarpet" : (opt.finK || ""), oa = cur.ts === "oa", h = "", nt = notes(cur, {finK: opt.finK});
    q(".pic").innerHTML = svg(cur, {finK: fk});
    var lh = lay(cur, fk);
    q(".cap").textContent = oa ? "床が上がる高さ：約" + F(lh) + "mm（パネル" + cur.oh + (fk && fk !== "none" ? "＋カーペット" : "") + "）" :
      cur.ts === "none" ? "床の高さ：約" + F(lh) + "mm（根太と板" + (cur.nf || !FINT[fk] ? "" : "と仕上げ") + "）" :
      cur.h > 0 ? "土間から仕上げの上まで " + F(cur.h) + "mm ＝ 根太と板 " + F(lh) + "mm ＋ 束 約" + F(Math.max(0, cur.h - lh)) + "mm" : "根太と板で " + F(lh) + "mm ＋ 束の高さ" + (opt.noH ? "（床の高さは、このあと決めます）" : "（床の高さは「細かく決める」で決められます）");
    h += '<div class="lab">よく使う組み方 <small>押すと上の絵が変わります</small></div><div class="g">' + PRE.map(function(p){ return '<button type="button" class="o' + (cur.p === p.id ? " on" : "") + '" data-pre="' + p.id + '">' + p.n + "<small>" + p.d + "</small></button>"; }).join("") + "</div>";
    nt.w.forEach(function(x){ h += '<div class="wr">⚠ ' + x + "</div>"; });
    h += '<button type="button" class="tg" data-tg>' + (more ? "▲ 細かい所をしまう" : "▼ 細かく決める（束・根太・板・壁際・高さ・手間）") + "</button>";
    if (more){
      if (oa){
        h += '<div class="lab">パネルの高さ <small>床下に通す配線の量で決める</small></div>' + chips("oh", [[30, "30mm"], [40, "40mm"], [50, "50mm", "よく使う"], [75, "75mm"], [100, "100mm"]]);
        h += '<div class="lab">壁際</div>' + chips("kw", [["cut", "切って合わせる"], ["stand", "切って補助脚", "端がしっかりする"]], "g");
      } else {
        h += '<div class="lab">支える物</div>' + chips("ts", [["pura", "プラ束"], ["kou", "鋼製束"], ["ashi", "支持脚", "二重床用"], ["none", "束なし", "土間にじか置き"]], "g");
        if (cur.ts !== "ashi" && cur.ts !== "none") h += '<div class="lab">束の間隔</div>' + chips("tp", [[455, "455"], [606, "606"], [910, "910"]]);
        if (cur.ts !== "ashi"){
          h += '<div class="lab">大引</div>' + chips("ob", [[0, "なし"], [90, "90角"], [105, "105角"]]);
          h += '<div class="lab">根太（垂木）<small>幅×高さ</small></div>' + chips("nd", [["none", "なし"], ["45x45", "45×45"], ["45x60", "45×60"], ["36x45", "36×45"], ["30x40", "30×40"]]);
          if (cur.nd !== "none") h += '<div class="lab">根太の間隔</div>' + chips("np", [[303, "303"], [455, "455"]]);
        }
        h += '<div class="lab">下の板</div>' + chips("b1", [["s12", "針葉樹合板12"], ["k24", "合板24"], ["k28", "合板28"], ["pb20", "PB20", "パーティクルボード"]], "g");
        h += '<div class="lab">上の板 <small>2枚目</small></div>' + chips("b2", [["none", "なし"], ["s12", "針葉樹合板12"], ["r9", "ラワン9"], ["r55", "ラワン5.5"], ["r12", "ラワン12"]]);
        h += '<div class="lab">壁際</div>' + chips("kw", [["taru", "垂木を壁に打つ", (ndOf(cur) ? "上の垂木と同じ " : "") + (ndOf(cur) || [45, 45]).join("×")], ["ma", "間柱を壁に打つ", cur.ma.replace("x", "×")], ["ashi", "脚で受ける", "壁に打てない時"], ["none", "受けなし"]].filter(function(x){ return !(cur.ts === "none" && x[0] === "ashi"); }), "g");
        if (cur.kw === "ma") h += '<div class="lab">間柱の大きさ</div>' + chips("ma", MAS);
        if (opt.nfRow) h += '<div class="lab">仕上げ</div>' + chips("nf", [[0, "張る", "部屋で選んだ床"], [1, "張らない", "板のまま"]], "g");
        if (cur.ts !== "none" && !opt.noH) h += '<div class="lab">床の高さ <small>土間から仕上げの上まで</small></div>' + numChip("h", [0, 100, 150, 200], "mm", "決めない");
      }
      h += '<div class="lab">大工の手間 <small>1人が1日で組める広さ</small></div>' + numChip("day", oa ? [0, 30, 60] : [0, 10, 20], "㎡", "初期（" + (oa ? 40 : 14) + "㎡）");
    }
    nt.t.forEach(function(x){ h += '<div class="tip">💡 ' + x + "</div>"; });
    if (opt.area > 0){ var it = items(cur, {a: opt.area, per: opt.per, w: opt.w, h: opt.hh});
      h += '<div class="mat"><b>この広さ（' + F(opt.area, 1) + "㎡）で使う材料の目安</b>" + it.map(function(x){ return "・" + x.pv; }).join("<br>") + "<br>・大工の手間：約" + F(nin(cur, opt.area), 1) + "日分（1日" + dayOf(cur) + "㎡）</div>"; }
    var sc = q(".sc"), st0 = sc.scrollTop; sc.innerHTML = h; sc.scrollTop = st0;
  }
  root.addEventListener("click", function(ev){
    var t = ev.target; if (t === root){ close(); return; }
    var b = t.closest ? t.closest("button") : null; if (!b) return;
    if (b.hasAttribute("data-can")){ close(); return; }
    if (b.hasAttribute("data-ok")){
      var out = norm(cur); close();
      try { var d0 = clone(out); d0.h = 0; S.ok1124 = d0; } catch(e){}
      try { if (cb) cb(out); } catch(e2){ console.warn("OK1124", e2); }
      return;
    }
    if (b.hasAttribute("data-tg")){ more = !more; paint(); return; }
    if (b.dataset.pre){ var p = pre(b.dataset.pre), keep = {h: cur.h, day: 0, nf: cur.nf, oh: cur.oh}; cur = Object.assign(clone(p.ok), {h: keep.h, nf: keep.nf}); if (p.ok.oh) cur.oh = p.ok.oh; paint(); return; }
    if (b.dataset.k){ var k = b.dataset.k, v = b.dataset.v; cur[k] = /^(tp|ob|np|nf|h|oh|day)$/.test(k) ? +v : v; paint(); return; }
    if (b.dataset.pad){ var key = b.dataset.pad, isH = key === "h";
      try { openPad({title: isH ? "床の高さ（土間から仕上げの上まで）" : "1人が1日で組める広さ", unit: isH ? "mm" : "㎡", std: false, value: cur[key] || "", done: function(x){ if (x > 0 && x <= (isH ? 2000 : 500)){ cur[key] = isH ? Math.round(x) : Math.round(x * 10) / 10; paint(); } }}); } catch(e3){}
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
  if (o.ts === "none") det.h = mn; else if (!(+det.h >= mn)) det.h = stdH(o, det.fin);
  o.h = 0;   /* 座上げの高さは det.h が持つ（2か所に持たない） */
}
function zaSet(det, id){ var p = pre(id); if (!p) return; var o = norm(p.ok); if (det.ok && det.ok.day) o.day = det.ok.day; det.ok = o; try { var d0 = clone(o); d0.h = 0; S.ok1124 = d0; } catch(e){} zaFix(det); }
function zaOpen(det, opt, done, before){
  opt = Object.assign({za: true, finK: det.fin || "none", h: det.h || 0}, opt || {});
  open(det.ok || def(), opt, function(o){ if (before) before(); det.ok = o; zaFix(det); if (done) done(o); });
}
function zaOn(det){ return !!(det && det.m === "oki" && det.ok && (!det.okiT || det.okiT === "std")); }
/* 同じ中身で、となり合う置き床の記録（L字の部屋は四角いくつかに分かれて入る）を1つにまとめる。壁際の長さは、合わせた形のまわり（記録どうしの境は数えない） */
function zaGroups(recs){
  var L = (recs || []).filter(function(r){ return r && r.za && zaOn(r.det) && r.x1 > r.x0 && r.y1 > r.y0; }), par = L.map(function(_, i){ return i; }), M = new Map(), S2 = [], G = {}, i, j;
  var find = function(k){ while (par[k] !== k){ par[k] = par[par[k]]; k = par[k]; } return k; };
  var K = L.map(function(r){ var d = r.det, o = norm(d.ok), rm = "x"; try { var q = roomAt((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2); if (q) rm = q.cid; } catch(e){}   /* 部屋が違えば別（間の壁の両側に受けが要る） */
    return JSON.stringify([rm, sig(o), o.ma, o.tp, o.np, o.day, o.oh, d.fin, d.cf, d.flsub, d.under, d.h]); });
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

window.OK1124 = {PRE: PRE, def: def, norm: norm, match: match, name: name, short: short, lay: lay, minH: minH, stdH: stdH, items: items, rows: rows, nin: nin, dayOf: dayOf, notes: notes, svg: svg, open: open, close: close,
  qopts: qopts, zaSet: zaSet, zaOpen: zaOpen, zaFix: zaFix, zaOn: zaOn, zaGroups: zaGroups};
})();
