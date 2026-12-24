
/* ===== CAD-389：階段の部品定価の積み上げ（材料）＋取付手間（別行） =====
部品定価はノダ公式カタログ「2023カナエル」階段編（2024年5月印刷・税抜明記）の
部品単価表から（teika-06-stairs.md で「そのまま入れる」判定済みのノダ分・確認日
2026-11-18）。積み上げの式は study-floor-labor-2026-11-19.md 第3節、手間は
study-stair-labor-2026-11-19.md 第3節（直＝1.0人工／その他＝1.5人工、金額は
大工1人工 ninku の単価に連動）。巾木（KHST-11）は任意部品のため入れない
（study の提案どおり初期値はオフ）。手すりは CAD-378 の別行のまま含めない。
掛率と保存キー（gosei-kakeritsu-v1）は CAD-379 の仕組みを共用。 */
const ST389 = {
kg: [[2400, 13000, "KG-14"], [3300, 16000, "KG-13"], [4200, 20000, "KG-12"], [4500, 21000, "KG-11"], [4800, 23000, "KG-10"]], /* 側板（箱型）[長さmm, 定価, 品番] */
kf: 6000, /* 踏板 KF-10（895×240×36） */
kkm: 1700, /* 蹴込板 KKM-10（900×225×9） */
ka: 4200, /* 上段框 KA-12（895×110×36） */
kd: 32000, /* 踊り場板 KD-10（990×990） */
km: {2: [32000, "KM2-10"], 3: [34000, "KM3-10"]}, /* 廻り踏板セット（990×990） */
kgm: 17000, /* 廻り用側板 KGM-13（2,400×330） */
kkmw: {2: [3500, "KKM-12"], 3: [2200, "KKM-11"]}, /* 廻り用蹴込板（2段廻り用／3段廻り用） */
glue: 3400 /* 蹴込板用接着剤 FP-B06K */
};
function stParts389(o){
try { if (window.__st306 && window.__st306.partsOf){ const p = window.__st306.partsOf(o); if (p && p.length) return p;}} catch (e) {}
/* __st306 が無い時の予備：形（sf/st）から並びを組み立てる。直の段数は寸法から */
let sf = "s", tn = 3, t2 = 3;
if (o && o.sf){ sf = o.sf; tn = (o.tn === 1 || o.tn === 2 || o.tn === 3)? o.tn: (sf === "k"? (o.st === "L"? 1: o.st === "N"? 2: 3): 3); t2 = (o.t2 === 1 || o.t2 === 2 || o.t2 === 3)? o.t2: 3;}
else if (o && o.st === "L"){ sf = "k"; tn = 1;}
else if (o && o.st === "M"){ sf = "k"; tn = 3;}
else if (o && o.st === "N"){ sf = "k"; tn = 2;}
const TD = 227.5, MW = 910, len = Math.max(0, +(o && o.d) || 0), wid = Math.max(0, +(o && o.w) || 0);
const sn = v => Math.max(0, Math.min(40, Math.round(v / TD)));
if (sf === "d") return [{t: "m", kind: tn, dir: "L"}, {t: "s", n: sn(len - MW)}];
if (sf === "u") return [{t: "s", n: sn(len - MW)}, {t: "m", kind: tn, dir: "L"}];
if (sf === "b") return [{t: "m", kind: tn, dir: "L"}, {t: "s", n: sn(len - 2 * MW)}, {t: "m", kind: t2, dir: "L"}];
if (sf === "k") return [{t: "s", n: sn(len - MW)}, {t: "m", kind: tn, dir: "L"}, {t: "s", n: sn(wid - MW)}];
return [{t: "s", n: Math.max(1, sn(len))}];
}
/* 1か所分の部品定価の合計と内訳を返す。段数 N は見積側（階高÷190）で数え、
形の内訳（廻り段数 W・踊り場 D・直の区間）だけ絵から取る */
/* CAD-741：段数＝段差（蹴上げ）の数＝上がり切りの数（翔伍の決定 2026-11-27・一般的な数え方）。図面に描いた階段は図面の合計段数、無い時だけ 階高÷190 切り上げ */
function stN741(o, H){ try { if (o && o.k === "stair"){ var c = stairCount750(o, H); if (c && c.n > 0) return c.n; } } catch(e){} return best200750(H); }
/* CAD-751：段数（上がり切り＝蹴上げの数）は「階高÷段数」が200に一番近い数（翔伍の決定 2026-11-27 23:30・Fable 700 と同じ）。
   踏み板＝段数−1。廻りの枚数はそのまま、直の所の枚数を割り直す（直が2か所以上は長さに比例・どこも1枚以上）。踏面が200〜350に入らない時・直が無い時は、図面の段＝踏み板・段数＝図面の段＋1。
   立体の RITTAI.stairCount があればそれを使う（同じ数を見積・平面図・立体で） */
function best200750(H){ var b = 2, bd = Infinity; for (var n = 2; n <= 40; n++){ var d = Math.abs(H / n - 200); if (d < bd - 1e-9){ bd = d; b = n; } } return b; }
function stairCount750(o, H){
  H = +H || +o.kh || kaidaka1208();   /* CAD-1208：階の高さは正本から（前は 天井高＋胴差 で、懐と2階の床の厚みが抜けていた） */
  try { if (window.RITTAI && typeof RITTAI.stairCount === "function"){ var r0 = RITTAI.stairCount(o, H); if (r0 && r0.n > 0) return r0; } } catch(e){}
  var A = window.__st306; if (!A) return null;
  var P = A.partsOf(o), TDv = 227.5, wind = 0, sIdx = [], Ls = 0, drawn = A.totalOf(P);
  P.forEach(function(q, i){ if (q.t === "m") wind += (q.kind || 0); else { sIdx.push(i); Ls += TDv * (q.n || 0); } });
  var fall = { n: drawn + 1, treads: drawn, riser: H / (drawn + 1), parts: P };
  var N = best200750(H), treads = N - 1, straight = treads - wind;
  if (!sIdx.length || straight < sIdx.length || !(Ls > 0)) return fall;
  var ns = sIdx.map(function(i){ return Math.max(1, Math.round(straight * TDv * P[i].n / Ls)); }), sum = ns.reduce(function(a, b){ return a + b; }, 0), guard = 0;
  while (sum !== straight && guard++ < 50){ var j = 0; ns.forEach(function(v, k){ if (P[sIdx[k]].n > P[sIdx[j]].n) j = k; }); if (sum > straight){ var k2 = -1; ns.forEach(function(v, k){ if (v > 1 && (k2 < 0 || P[sIdx[k]].n > P[sIdx[k2]].n)) k2 = k; }); if (k2 < 0) break; ns[k2]--; sum--; } else { ns[j]++; sum++; } }
  if (sum !== straight) return fall;
  var out = P.map(function(q){ return Object.assign({}, q); }), ok = true;
  sIdx.forEach(function(i, k){ var td = TDv * P[i].n / ns[k]; if (td < 200 || td > 350) ok = false; out[i] = { t: "s", n: ns[k], td: td }; });
  if (!ok) return fall;
  return { n: N, treads: treads, riser: H / N, parts: out };
}
/* CAD-1213：階段1か所の部品の数（役目・枚数・長さ）。見積も、商品を選ぶ画面（src/ks1213.js）も、同じ数を使う。
   幅910（芯々）の箱型。段板・蹴込板・框＝壁と壁の間 780 に入る物、廻りの段板・踊り場＝910角、廻りの斜めの蹴込板＝3段廻り1,050／2段廻り1,275。
   蹴込板は上がり切りの数だけ（翔伍の決まり：一番上に階段框を入れ、框にも蹴込みを付ける。前は、框の下と踊り場の前の1枚が抜けていた） */
function stNeed1213(o, H){
const TD = 227.5, N = stN741(o, H), R = H / N;
const parts = stParts389(o);
let W = 0, D = 0; const turns = [];
parts.forEach(q => { if (q.t === "m"){ if (q.kind === 1){ D++; turns.push(1);} else { W += q.kind; turns.push(q.kind);}}});
const sIdx = []; parts.forEach((q, i) => { if (q.t === "s") sIdx.push(i);});
const rem = Math.max(0, N - W - D), totDraw = sIdx.reduce((a, i) => a + (parts[i].n || 0), 0);
const alloc = {}; let used = 0;
sIdx.forEach((ix, j) => { let v; if (j === sIdx.length - 1) v = rem - used; else if (totDraw > 0) v = Math.round(rem * (parts[ix].n || 0) / totDraw); else v = Math.round(rem / sIdx.length); v = Math.max(0, v); alloc[ix] = v; used += v;});
const treads = Math.max(0, N - 1 - W - D), need = [], tn = k => turns.filter(t => t === k).length;
if (!turns.length) need.push({a: "soku", n: 2, L: Math.hypot(H, TD * (N - 1)), nm: "側板"});
else sIdx.forEach(ix => { const m = alloc[ix]; if (m > 0) need.push({a: "soku", n: 2, L: Math.hypot(R, TD) * m, nm: "側板"});});
if (D) need.push({a: "odo", n: D, L: 910, nm: "踊り場板"});
[3, 2].forEach(k => { const c = tn(k); if (!c) return;
need.push({a: "m" + k, n: c, L: 910, nm: k + "段廻りの段板"}, {a: "msoku", n: c, L: 2000, nm: "廻り用側板"}, {a: "keko", k: k, n: c * (k - 1), L: k === 3 ? 1050 : 1275, nm: k + "段廻り用の蹴込板"});});
need.push({a: "dan", n: treads, L: 780, nm: "段板"}, {a: "keko", n: treads + D + tn(2) + tn(3) + 1, L: 780, nm: "蹴込板"}, {a: "kama", n: 1, L: 780, nm: "上段框"});
return {need: need.filter(q => q.n > 0), N, W, D, plus: ST389.glue};
}
/* データに無い部品（ノダ・Panasonic・LIXIL・永大の側板）と、カタログを読む前の値段＝今までの表（ノダ 2023カナエル） */
function stKari1213(q){
let u, t, k = 1;
if (q.a === "soku"){ let r = ST389.kg.filter(x => q.L <= x[0])[0]; if (!r){ k = Math.ceil(q.L / 4800); r = ST389.kg[4]; } u = r[1]; t = r[2]; }
else if (q.a === "msoku"){ u = ST389.kgm; t = "KGM-13"; }
else if (q.a === "m2" || q.a === "m3"){ const r = ST389.km[+q.a.charAt(1)]; u = r[0]; t = r[1]; }
else if (q.a === "keko" && q.k){ const r = ST389.kkmw[q.k]; u = r[0]; t = r[1]; }
else if (q.a === "odo"){ u = ST389.kd; t = "KD-10"; }
else { const r = {dan: [ST389.kf, "KF-10"], keko: [ST389.kkm, "KKM-10"], kama: [ST389.ka, "KA-12"]}[q.a]; if (!r) return null; u = r[0]; t = r[1]; }
return {cost: u * q.n * k, t: `${t}×${q.n * k}`};
}
function stBuild389(o, H){
const b = stNeed1213(o, H); let c = null;
try { if (window.KS1213) c = KS1213.stairCost(b.need, stKari1213); } catch (e) { try { console.warn("CAD-1213", e); } catch (x) {} c = null; }
if (!c){ c = {sum: 0, det: [], kari: [], iro: [], maker: "ノダ", ser: "カナエル", col: "", auto: 1}; b.need.forEach(q => { const k = stKari1213(q); if (k){ c.sum += k.cost; c.det.push(q.nm + " " + k.t); }}); }
const note = (c.kari.length ? `　※${c.kari.join("・")}は、${c.maker === "ノダ" ? "2024年のカタログの定価（今の値段のデータがまだ無い）" : `${c.maker}のデータがまだ無いので、ノダ カナエルの値段で仮`}` : "") + (c.iro.length ? `　※${c.iro.map(x => `${x.nm}は「${x.col}」`).join("・")}（同じ色が無い）` : "") + (c.lr && c.col ? "　※廻りの段板は、右回りか左回りかで品番が変わります（値段は同じ）" : "");
return { sum: c.sum + b.plus, det: c.det.concat("接着剤 1").join("・"), N: b.N, W: b.W, D: b.D, maker: c.maker, label: `${c.maker} ${c.ser}${c.col ? `（${c.col}）` : c.auto ? "（おまかせ）" : ""}`, note: note };
}
/* 置いた階段のグループ分：材料行＋取付手間行を rows へ足す（stairRows から呼ぶ） */
function stairRows389(rows, g, name, n, railL){
let sum = 0, b0 = null;
(g.os || []).forEach(o => { const b = stBuild389(o, g.H); sum += b.sum; if (!b0) b0 = b;});
if (!b0) b0 = stBuild389({sf: "s"}, g.H);
const per = g.c > 0? Math.round(sum / g.c): sum, pct = tkRatePct379(b0.maker, "造作材");
rows.push({name: `${name}（材料）`, spec: `${g.c}か所 × ${fmt(Math.round(per * pct / 100))}円（部品定価 ${fmt(per)}円 × 掛率${fmt(pct, 1)}%・${b0.label}／${b0.det}／階高 約${fmt(g.H)} ÷ ${n}段 ＝ 蹴上げ 約${fmt(Math.round(g.H / n))}・手すり 片側 約${railL}m）${b0.note}`, qty: "", cost: Math.round(sum * pct / 100), avg: false, fix: {kind: "teika379", maker: b0.maker}, q: g.c, zk: "kaidan"});
const nin = g.t === "s"? 1: 1.5, np = workP("ninku"); /* 手間：直階段 1.0人工／その他 1.5人工（study-stair-labor）。金額は大工1人工の単価に連動 */
if (S.mode === "zo"){ const dk = g.t === "s" ? "kdDanS" : "kdDanM", dw = workP(dk); rows.push({name: `${name}（取付手間）`, spec: `${g.c}か所 × ${n}段 × ${fmt(dw.p)}円/段`, qty: `${n * g.c}段`, cost: dw.p * n * g.c, avg: dw.avg, miss: !dw.p, fix: {kind: "work", key: dk}, q: n * g.c}); }   /* CAD-391：取付手間は段単価（箇所側）。直 ¥1,700/段・その他 ¥2,500/段（study の換算・段数は材料と同じ見積段数） */
    else rows.push({name: `${name}（取付手間）`, spec: `${g.c}か所 × ${fmt(nin, 1)}人工 × ${fmt(np.p)}円`, qty: "", cost: nin * np.p * g.c, avg: np.avg, miss:!np.p, fix: {kind: "work", key: "ninku"}, q: g.c});
}
/* 自動の階段（2階建て・階段なし）用：直階段として同じ2行を作る */
function stairAuto389(H){
const b = stBuild389({sf: "s"}, H), pct = tkRatePct379(b.maker, "造作材"), mat = Math.round(b.sum * pct / 100), np = workP("ninku");
const lab391 = S.mode === "zo" ? {name: "階段（取付手間）", spec: `1か所 × ${b.N}段 × ${fmt(workP("kdDanS").p)}円/段`, qty: `${b.N}段`, cost: workP("kdDanS").p * b.N, avg: workP("kdDanS").avg, miss: !workP("kdDanS").p, fix: {kind: "work", key: "kdDanS"}, q: b.N} : {name: "階段（取付手間）", spec: `1か所 × ${fmt(1, 1)}人工 × ${fmt(np.p)}円`, qty: "", cost: np.p, avg: np.avg, miss: !np.p, fix: {kind: "work", key: "ninku"}, q: 1};   /* CAD-391：自動の階段（直階段）も段単価（zo のみ） */
return [
{name: "階段（材料）", spec: `1か所 × ${fmt(mat)}円（部品定価 ${fmt(b.sum)}円 × 掛率${fmt(pct, 1)}%・${b.label}／${b.det}／階高 約${fmt(H)} ÷ ${b.N}段 ＝ 蹴上げ 約${fmt(Math.round(H / b.N))}）${b.note}`, qty: "", cost: mat, avg: false, fix: {kind: "teika379", maker: b.maker}, q: 1, zk: "kaidan"},
lab391
];
}
