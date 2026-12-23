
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
function stBuild389(o, H){
const TD = 227.5, N = stN741(o, H), R = H / N;
const parts = stParts389(o);
let W = 0, D = 0; const turns = [];
parts.forEach(q => { if (q.t === "m"){ if (q.kind === 1){ D++; turns.push(1);} else { W += q.kind; turns.push(q.kind);}}});
const sIdx = []; parts.forEach((q, i) => { if (q.t === "s") sIdx.push(i);});
const rem = Math.max(0, N - W - D), totDraw = sIdx.reduce((a, i) => a + (parts[i].n || 0), 0);
const alloc = {}; let used = 0;
sIdx.forEach((ix, j) => { let v; if (j === sIdx.length - 1) v = rem - used; else if (totDraw > 0) v = Math.round(rem * (parts[ix].n || 0) / totDraw); else v = Math.round(rem / sIdx.length); v = Math.max(0, v); alloc[ix] = v; used += v;});
const treads = Math.max(0, N - 1 - W - D);
const kgPick = slope => { for (let i = 0; i < ST389.kg.length; i++) if (slope <= ST389.kg[i][0]) return [ST389.kg[i][1], ST389.kg[i][2]]; const k = Math.ceil(slope / 4800); return [ST389.kg[4][1] * k, "KG-10×" + k];};
let sum = 0; const det = [];
if (!turns.length){
const pk = kgPick(Math.hypot(H, TD * (N - 1))); sum += pk[0] * 2; det.push(`側板 ${pk[1]}×2`);
} else {
sIdx.forEach(ix => { const m = alloc[ix]; if (m <= 0) return; const pk = kgPick(Math.hypot(R, TD) * m); sum += pk[0] * 2; det.push(`側板 ${pk[1]}×2`);});
turns.forEach(kind => {
if (kind === 1){ sum += ST389.kd; det.push("踊り場板 KD-10×1");}
else { const kp = ST389.km[kind] || ST389.km[3]; sum += kp[0]; det.push(`廻り踏板 ${kp[1]}×1`);
sum += ST389.kgm; det.push("廻り用側板 KGM-13×1");
const wp = ST389.kkmw[kind] || ST389.kkmw[3]; sum += wp[0] * kind; det.push(`廻り用蹴込板 ${wp[1]}×${kind}`);}
});
}
if (treads > 0){ sum += ST389.kf * treads; det.push(`踏板 KF-10×${treads}`); sum += ST389.kkm * treads; det.push(`蹴込板 KKM-10×${treads}`);}
sum += ST389.ka; det.push("上段框 KA-12×1");
sum += ST389.glue; det.push("接着剤 FP-B06K×1");
return { sum, det: det.join("・"), N, W, D};
}
/* 置いた階段のグループ分：材料行＋取付手間行を rows へ足す（stairRows から呼ぶ） */
function stairRows389(rows, g, name, n, railL){
const pct = tkRatePct379("ノダ");
let sum = 0, b0 = null;
(g.os || []).forEach(o => { const b = stBuild389(o, g.H); sum += b.sum; if (!b0) b0 = b;});
if (!b0) b0 = stBuild389({sf: "s"}, g.H);
const per = g.c > 0? Math.round(sum / g.c): sum;
rows.push({name: `${name}（材料）`, spec: `${g.c}か所 × ${fmt(Math.round(per * pct / 100))}円（部品定価 ${fmt(per)}円 × 掛率${fmt(pct, 1)}%・ノダ カナエル／${b0.det}／階高 約${fmt(g.H)} ÷ ${n}段 ＝ 蹴上げ 約${fmt(Math.round(g.H / n))}・手すり 片側 約${railL}m）`, qty: "", cost: Math.round(sum * pct / 100), avg: false, fix: {kind: "teika379", maker: "ノダ"}, q: g.c});
const nin = g.t === "s"? 1: 1.5, np = workP("ninku"); /* 手間：直階段 1.0人工／その他 1.5人工（study-stair-labor）。金額は大工1人工の単価に連動 */
if (S.mode === "zo"){ const dk = g.t === "s" ? "kdDanS" : "kdDanM", dw = workP(dk); rows.push({name: `${name}（取付手間）`, spec: `${g.c}か所 × ${n}段 × ${fmt(dw.p)}円/段`, qty: `${n * g.c}段`, cost: dw.p * n * g.c, avg: dw.avg, miss: !dw.p, fix: {kind: "work", key: dk}, q: n * g.c}); }   /* CAD-391：取付手間は段単価（箇所側）。直 ¥1,700/段・その他 ¥2,500/段（study の換算・段数は材料と同じ見積段数） */
    else rows.push({name: `${name}（取付手間）`, spec: `${g.c}か所 × ${fmt(nin, 1)}人工 × ${fmt(np.p)}円`, qty: "", cost: nin * np.p * g.c, avg: np.avg, miss:!np.p, fix: {kind: "work", key: "ninku"}, q: g.c});
}
/* 自動の階段（2階建て・階段なし）用：直階段として同じ2行を作る */
function stairAuto389(H){
const pct = tkRatePct379("ノダ"), b = stBuild389({sf: "s"}, H), mat = Math.round(b.sum * pct / 100), np = workP("ninku");
const lab391 = S.mode === "zo" ? {name: "階段（取付手間）", spec: `1か所 × ${b.N}段 × ${fmt(workP("kdDanS").p)}円/段`, qty: `${b.N}段`, cost: workP("kdDanS").p * b.N, avg: workP("kdDanS").avg, miss: !workP("kdDanS").p, fix: {kind: "work", key: "kdDanS"}, q: b.N} : {name: "階段（取付手間）", spec: `1か所 × ${fmt(1, 1)}人工 × ${fmt(np.p)}円`, qty: "", cost: np.p, avg: np.avg, miss: !np.p, fix: {kind: "work", key: "ninku"}, q: 1};   /* CAD-391：自動の階段（直階段）も段単価（zo のみ） */
return [
{name: "階段（材料）", spec: `1か所 × ${fmt(mat)}円（部品定価 ${fmt(b.sum)}円 × 掛率${fmt(pct, 1)}%・ノダ カナエル／${b.det}／階高 約${fmt(H)} ÷ 190 ＝ ${b.N}段）`, qty: "", cost: mat, avg: false, fix: {kind: "teika379", maker: "ノダ"}, q: 1},
lab391
];
}
