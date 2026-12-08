// @block rw974
/* ===== CAD-974（翔伍 12/07・Opus）：屋根の「② 工事の選び方」=====
   屋根の画面の［② 工事の選び方］。床の③（CAD-959）と同じ考え：
     ① 今の屋根 → ② あとの屋根 → ③ 断面の絵を押す＝そこから上をめくって新しくする（瓦だけ／ルーフィングから／野地板から／垂木から）
     ルーフィングからの時だけ［＋ 野地板を増し張り］（今の野地板はそのまま）。垂木からの時は［全部］か［傷んだ所だけ ○本］
   持ち方：S.roof973.w = {now, tsuchi, aft, sel, mashi, taruN, pick:{body, roofing, noji}}
   見積：リフォーム（rf・pt）は 追加の工事「屋根」（S.extras の k:"yane"、r973:true）1件だけに入れる（二重計算しない）。
     計算は RW974.plan() の1か所。exRows が RW974.rows() を呼ぶ。面積・棟・隅棟・谷・ケラバ・軒先・壁際の長さは①の形（ROOF973）から
     新築・増築（zo）は屋根材だけ選ぶ（S.roofW）。面積は①の形、ガルバの時は板金の役物を長さで足す（RW974.zoYaku）
   CAD-975：［工事］葺き替え／カバー工法（今の屋根の上にルーフィング＋ガルバ）／塗装（洗浄・下地・3回塗り・スレートは縁切り）。w.mode＝fuki|cover|toso、w.toso＝{gr, sh}
   カタログ：じゅうちゃんの枝 data/catalog の group「屋根材／屋根役物／ルーフィング／野地板／屋根塗料」を自動で読む（index.json）。
     商品を選ぶと「定価×掛率＋手間」、選ばない時は単価表の（仮）の材工 */
(function(G){
"use strict";
var NOWS = [["kawara", "瓦"], ["cement", "セメント瓦"], ["slate", "スレート"], ["metal", "金属"]];
var AFTS = [["metal", "ガルバ"], ["slate", "スレート"], ["kawara", "瓦"], ["modosu", "今の瓦を戻す"]];
var NM = { kawara: "瓦", cement: "セメント瓦", slate: "スレート", metal: "金属屋根" };
var AFN = { metal: "ガルバ", slate: "スレート", kawara: "瓦", modosu: "瓦（今の瓦を戻す）" };
var KG = { kawara: 45, cement: 45, slate: 20, metal: 6, modosu: 45 };   /* 1㎡あたりの重さの目安（土葺きは＋60） */
var DEP = { fin: 1, san: 1, tsuchi: 1, roof: 2, noji: 3, taru: 4 };
var SELN = { 1: "屋根材だけ", 2: "ルーフィングから", 3: "野地板から", 4: "垂木から" };
var GOM = { kawara: ["toki", 0.06, 45], cement: ["con", 0.06, 45], slate: ["gareki", 0.03, 20], metal: ["gareki", 0.02, 6] };   /* 捨てる物の種類・㎥/㎡・kg/㎡ */
var TK = { kawara: "rwTkKawara", cement: "rwTkKawara", slate: "rwTkSlate", metal: "rwTkMetal" };
var BODY = { metal: "rwMetal", slate: "rwSlate", kawara: "rwKawara" };
var FUKIW = { metal: "rwFukiWM", slate: "rwFukiWS", kawara: "rwFukiWK" };
var MODES = [["fuki", "葺き替え"], ["cover", "カバー工法", "上にかぶせる"], ["toso", "塗装", "洗浄も"]];
var GRS = [["si", "シリコン"], ["fu", "フッ素"], ["mu", "無機"]], GRN = { si: "シリコン", fu: "フッ素", mu: "無機" }, GRK = { si: "rwTosoSi", fu: "rwTosoFu", mu: "rwTosoMu" };
var COL = { wash: ["#dcf3e3", "#2e9e57"], paint: ["#e6defc", "#6d4fd8"], rm: ["#ffd5d5", "#e05252"], back: ["#ffe2b0", "#d98a14"], part: ["#ffe2b0", "#d98a14"], nw: ["#d6e6ff", "#2f6fdf"], keep: ["#eeeeef", "#b9b9be"] };
function S_(){ return (typeof S !== "undefined" && S) ? S : null; }
function esc(x){ return String(x == null ? "" : x).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
function f1(v){ return (Math.round(v * 10) / 10).toFixed(1); }
function yen(v){ return Math.round(v).toLocaleString("ja-JP"); }
function zo(){ var s = S_(); return !!(s && s.mode === "zo"); }
function tile(t){ return t === "kawara" || t === "cement" || t === "modosu"; }
/* 今の屋根とあとの屋根が同じ種類か（違えばルーフィングから） */
function active(w){ return !!w && (w.mode === "cover" || w.mode === "toso" || !!w.aft); }
/* その工事ができない理由（できる時は ""） */
function ngMode(m, now){
  if (m === "cover" && tile(now)) return (now === "cement" ? "セメント瓦" : "瓦") + "の上にはかぶせられません（凸凹で平らに張れないため。葺き替えになります）";
  if (m === "toso" && now === "kawara") return "瓦（焼き物）は塗装しません（塗らなくても色があせないため）";
  return "";
}
function same(now, aft){ return aft === "modosu" ? now === "kawara" : now === aft; }

/* ---------- 記録 ---------- */
function W(){
  var s = S_(); if (!s) return null; s.roof973 = s.roof973 || {};
  var w = s.roof973.w; if (!w || typeof w !== "object") w = s.roof973.w = {};
  if (!w.now) w.now = s.roofW === "kawara" ? "kawara" : s.roofW === "slate" ? "slate" : "kawara";
  if (!w.pick) w.pick = {};
  if (!w.mode) w.mode = "fuki";
  if (!w.toso || typeof w.toso !== "object") w.toso = { gr: "si", sh: false };
  return w;
}
function fix(w){   /* あり得ない組み合わせを直す。直した理由を返す */
  var why = "";
  if (w.aft === "modosu" && w.now !== "kawara"){ w.aft = null; why = "今の瓦を戻せるのは、今が瓦の時だけです"; }
  if (!(DEP[w.sel] >= 1)) w.sel = "roof";
  if (w.aft && !same(w.now, w.aft) && DEP[w.sel] < 2){ w.sel = "roof"; why = "屋根材の種類を変える時は、ルーフィングから新しくします"; }
  if (w.aft === "modosu" && DEP[w.sel] < 2){ w.sel = "roof"; why = "瓦を戻す時は、桟木とルーフィングを新しくします"; }
  if (DEP[w.sel] !== 2) w.mashi = false;
  if (DEP[w.sel] !== 4) w.taruN = 0;
  if (!tile(w.now)) w.tsuchi = false;
  if (w.mode !== "fuki"){ var ng = ngMode(w.mode, w.now); if (ng){ w.mode = "fuki"; why = ng; } }
  return why;
}

/* ---------- 断面の層（上から） ---------- */
function layers(t, o){
  var L = [];
  L.push({ k: "fin", m: t, n: t === "metal" ? (o.aft ? "ガルバ" : "金属屋根") : t === "modosu" ? "瓦（今の瓦）" : NM[t] });
  if (tile(t) && !(o.tsuchi && !o.aft)) L.push({ k: "san", n: "桟木" });
  if (o.tsuchi && !o.aft) L.push({ k: "tsuchi", n: "葺き土" });
  L.push({ k: "roof", n: o.tsuchi && !o.aft ? "杉皮・ルーフィング" : "ルーフィング" });
  if (o.mashi) L.push({ k: "noji2", n: "野地合板（増し張り）" });
  L.push({ k: "noji", n: o.aft && !o.keepNoji ? "野地合板" : "野地板" });
  L.push({ k: "taru", n: "垂木" });
  return L;
}
function layersOf(w, side){   /* side: "now"|"aft" */
  if (w.mode === "cover"){ var b = layers(w.now, { tsuchi: false }); if (side === "now") return b; return [{ k: "c_fin", m: "metal", n: "ガルバ（かぶせる）" }, { k: "c_roof", n: "ルーフィング" }].concat(b.map(function(l){ return Object.assign({}, l, { k: "o_" + l.k }); })); }
  if (w.mode === "toso"){ var t = layers(w.now, {}); if (side === "now") return t; return [{ k: "p3", n: "上塗り" }, { k: "p2", n: "中塗り" }, { k: "p1", n: w.now === "metal" ? "下塗り（さび止め）" : "下塗り（シーラー）" }].concat(t.map(function(l){ return Object.assign({}, l, { k: "o_" + l.k }); })); }
  return side === "now" ? layers(w.now, { tsuchi: w.tsuchi }) : (w.aft ? layers(w.aft === "modosu" ? "modosu" : w.aft, { aft: 1, mashi: w.mashi, keepNoji: (DEP[w.sel] || 2) < 3 }) : []);
}
function stNow(k, w){ if (w.mode === "toso") return k === "fin" ? "wash" : "keep"; if (w.mode === "cover") return "keep"; var d = DEP[w.sel] || 2; if (!w.aft) return "keep"; if (k === "taru" && d >= 4 && w.taruN > 0) return "part"; if (k === "fin" && w.aft === "modosu") return "back"; return DEP[k] <= d ? "rm" : "keep"; }
function stAft(k, w){ if (w.mode === "cover") return /^c_/.test(k) ? "nw" : "keep"; if (w.mode === "toso") return /^p/.test(k) ? "paint" : "keep"; var d = DEP[w.sel] || 2; if (k === "noji2") return "nw"; if (k === "taru" && d >= 4 && w.taruN > 0) return "part"; if (k === "fin" && w.aft === "modosu") return "back"; return DEP[k] <= d ? "nw" : "keep"; }

/* ---------- カタログ（じゅうちゃんの枝 data） ---------- */
var GRPS = ["屋根材", "屋根役物", "ルーフィング", "野地板", "屋根塗料"];
var MKN = { nichiha: "ニチハ", ig: "アイジー工業", igkogyo: "アイジー工業", kmew: "ケイミュー", keimu: "ケイミュー", jfe: "JFE鋼板", nittetsu: "日鉄鋼板", nisshinsteel: "日鉄鋼板", sekino: "セキノ興産", gantan: "元旦ビューティ工業", inagaki: "稲垣商事", tanita: "タニタハウジングウェア", yodoko: "淀川製鋼所", tajima: "田島ルーフィング", nisshin: "日新工業", shizuoka: "静岡瀝青工業", shizureki: "静岡瀝青工業", dupont: "デュポン", nipponpaint: "日本ペイント", kansai: "関西ペイント", sk: "エスケー化研", skk: "エスケー化研", astec: "アステックペイント", mizutani: "水谷ペイント", rock: "ロックペイント", seimu: "セイム", tsuruya: "鶴弥", shinto: "新東", nafco: "ナフコ" };
var CK = "rw974cat", CAT = { ready: false, rows: [], at: 0, busy: false, tried: false };
try { var c0 = JSON.parse(localStorage.getItem(CK) || "null"); if (c0 && Array.isArray(c0.rows)){ CAT.rows = c0.rows; CAT.at = c0.at || 0; CAT.ready = c0.rows.length > 0; } } catch(e){}
function base(){ return G.CAT705_BASE || "https://raw.githubusercontent.com/itutuboshijuuken-lgtm/mitsumori-cad/data/data/catalog/"; }
function get(u){ return fetch(u, { cache: "no-cache" }).then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); }); }
function flat(e, d){
  var mk = String(e.maker || (d && d.maker) || "").toLowerCase(), maker = e.makerName || (d && d.makerName) || MKN[mk] || e.maker || mk, ser = (d && d.series) || e.seriesName || e.series || "";
  return ((d && Array.isArray(d.base)) ? d.base : []).filter(function(r){ return r && r.kind; }).map(function(r){
    var o = Object.assign({}, r); o.g = e.group; o.mk = mk; o.maker = maker; o.ser = ser; o.key = [mk, r.hb || "", r.name || "", r.col || ""].join("|"); return o; });
}
function loadCat(){
  if (CAT.busy) return; CAT.busy = true; CAT.tried = true;
  get(base() + "index.json").then(function(I){
    var E = (Array.isArray(I) ? I : []).filter(function(e){ return e && e.file && GRPS.indexOf(e.group) >= 0; });
    if (!E.length){ CAT.busy = false; return; }
    return Promise.all(E.map(function(e){ return get(base() + e.file).then(function(d){ return flat(e, d); }, function(){ return null; }); })).then(function(D){
      var rows = [], miss = {}; D.forEach(function(x, i){ if (x) rows = rows.concat(x); else miss[String(E[i].maker).toLowerCase()] = 1; });
      rows = rows.concat(CAT.rows.filter(function(r){ return miss[r.mk]; }));   /* 読めなかったメーカーは前の控え */
      CAT.busy = false; if (!rows.length) return;
      CAT.rows = rows; CAT.at = Date.now(); CAT.ready = true;
      try { localStorage.setItem(CK, JSON.stringify({ at: CAT.at, rows: rows })); } catch(e){}
      redraw();
    });
  }).catch(function(){ CAT.busy = false; });
}
function catOf(g, test){ return CAT.rows.filter(function(r){ return r.g === g && (!test || test(r)); }); }
function bodyTest(aft){ return function(r){ var k = String(r.kind); return aft === "metal" ? /^metal/.test(k) : aft === "slate" ? /^(slate|shingle)$/.test(k) : aft === "kawara" ? /^(kawara|keiryo)$/.test(k) : false; }; }
function coverTest(r){ return /^metal/.test(String(r.kind)) && r.cover === true; }
function joTest(w){ var tg = w.now === "cement" ? "cement" : w.now; return function(r){ return r.kind === "jo" && (!Array.isArray(r.taisho) || !r.taisho.length || r.taisho.indexOf(tg) >= 0); }; }
function byKey(g, key){ if (!key) return null; return CAT.rows.filter(function(r){ return r.g === g && r.key === key; })[0] || null; }
function rate(maker, g){ try { return typeof tkRatePct379 === "function" ? tkRatePct379(maker, g) : 100; } catch(e){ return 100; } }
function unitP(r, g){ return Math.round(+r.price * rate(r.maker, g) / 100); }

/* ---------- 計算（1か所） ---------- */
function lens(R){ var T = R.tot || {}, m = function(v){ return (+v || 0) / 1000; }; return { mune: m(T.mune), sumi: m(T.sumi), tani: m(T.tani), kera: m(T.kera), noki: m(T.noki), kabe: m(T.kabe), mizu: m(T.mizu) }; }
var BANKIN = [["mune", "rwYMune", "棟包み（板金・貫板共）"], ["sumi", "rwYMune", "隅棟包み（板金・貫板共）"], ["tani", "rwYTani", "谷板金"], ["kera", "rwYKera", "ケラバ水切り"], ["noki", "rwYNoki", "軒先水切り（唐草）"], ["kabe", "rwYKabe", "壁際 雨押え水切り"], ["mizu", "rwYMizu", "水上 水切り（片流れの上）"]];
var KAWAY = [["mune", "rwKMune", "瓦 棟積み（のし・冠・南蛮漆喰）"], ["sumi", "rwKMune", "瓦 隅棟積み（のし・冠・南蛮漆喰）"], ["tani", "rwYTani", "谷板金"], ["kera", "rwKKera", "瓦 袖瓦（ケラバ）"], ["noki", "rwKNoki", "瓦 軒瓦（軒先）"], ["kabe", "rwYKabe", "壁際 雨押え（のし・板金）"], ["mizu", "rwYMizu", "水上 水切り（片流れの上）"]];
var CATK = { mune: ["mune"], sumi: ["mune", "sumimune"], tani: ["tani"], kera: ["keraba"], noki: ["nokisaki"], kabe: ["amaosae"], mizu: ["mizukami", "amaosae"] };
function yakuCat(part, body){   /* 本体に合う役物：同じグレード（部材表の名前）→ 同じ色 → 長い物（1本物）→ 安い物 */
  if (!body) return null; var ks = CATK[part] || [], gr = String(body.name || "").replace(body.col || "\u0000", "").trim();
  for (var i = 0; i < ks.length; i++){
    var c = catOf("屋根役物", function(r){ return r.kind === ks[i] && +r.price > 0 && +r.effL >= 900 && (Array.isArray(r.fits) && r.fits.length ? r.fits.indexOf(body.ser) >= 0 : r.mk === body.mk); });
    if (!c.length) continue;
    var g2 = c.filter(function(r){ return gr && String(r.src || "").indexOf("（" + gr + "）") >= 0; }); if (g2.length) c = g2;
    var c2 = c.filter(function(r){ return body.col && r.col === body.col; }); if (c2.length) c = c2;
    return c.slice().sort(function(x, y){ return (+y.effL >= 1800) - (+x.effL >= 1800) || x.price / x.effL - y.price / y.effL; })[0];
  }
  return null;
}
/* 本体の数量（カタログの数字から）。出せない時は null */
function bodyQty(r, A){
  var a = A * 1.05, u = String(r.unit || "");
  if (+r.perM2 > 0 && /枚|本|個/.test(u)) return { n: Math.ceil(a * r.perM2), u: u, why: f1(A) + "㎡ × " + r.perM2 + u + "/㎡ × ロス5%" };
  if (+r.caseM2 > 0) return { n: Math.ceil(a / r.caseM2), u: u || "ケース", why: f1(A) + "㎡ × ロス5% ÷ " + r.caseM2 + "㎡/" + (u || "ケース") };
  if (u === "㎡") return { n: Math.round(a * 10) / 10, u: u, why: f1(A) + "㎡ × ロス5%" };
  if (u === "坪") return { n: Math.ceil(a / 3.305785 * 10) / 10, u: u, why: f1(A) + "㎡ × ロス5% ÷ 3.3" };
  if (u === "m" && +r.hatarakiW > 0) return { n: Math.ceil(a / (r.hatarakiW / 1000)), u: "m", why: f1(A) + "㎡ × ロス5% ÷ 働き幅" + r.hatarakiW + "mm" };
  return null;
}
function plan(w, R){
  var P = { lines: [], chips: [], warn: [], txt: "", ok: false };
  if (!w || !R || !R.ok) { P.txt = R && R.msg ? R.msg : "屋根の形がありません（①で作ります）"; return P; }
  if (!active(w)){ P.txt = "② あとの屋根を選ぶと、見積に入ります"; return P; }
  if (w.mode === "cover") return planCover(w, R, P);
  if (w.mode === "toso") return planToso(w, R, P);
  var A = R.tot.area, Lm = lens(R), d = DEP[w.sel] || 2, now = w.now, aft = w.aft, mod = aft === "modosu", n2 = mod ? "kawara" : aft;
  var add = function(o){ P.lines.push(o); }, wk = function(key, name, q, u, spec){ if (q > 0.0001) add({ t: "w", key: key, name: name, q: q, u: u, spec: spec }); }, gm = function(c, m3, kg){ add({ t: "g", c: c, m3: m3, kg: kg }); };
  var rm = [], nw = [];
  /* --- めくる --- */
  if (mod){ rm.push("瓦をおろす（戻す）" + (w.tsuchi ? "" : "・桟木")); gm("toki", A * 0.006, A * 4.5); }   /* 割れて戻せない瓦（1割の目安）だけ捨てる */
  else { var g0 = GOM[now]; wk(TK[now], "屋根 " + NM[now] + " 撤去" + (tile(now) && !w.tsuchi ? "（桟木" + (d >= 2 ? "・ルーフィング共）" : "共）") : d >= 2 ? "（ルーフィング共）" : ""), A, "㎡"); gm(g0[0], A * g0[1], A * g0[2]); rm.push(NM[now] + (tile(now) && !w.tsuchi ? "・桟木" : "")); }
  if (w.tsuchi){ wk("rwTkTsuchi", "屋根 葺き土 撤去", A, "㎡"); gm("zan", A * 0.05, A * 60); rm.push("葺き土"); }
  if (d >= 2){ gm("gareki", A * 0.005, A * 2); rm.push(w.tsuchi ? "杉皮・ルーフィング" : "ルーフィング"); }
  if (d >= 3){ wk("rwTkNoji", "屋根 野地板 撤去", A, "㎡"); gm("wood", A * 0.015, A * 8); rm.push("野地板"); }
  if (d >= 4){
    if (w.taruN > 0){ wk("rwTaru1", "屋根 垂木の入れ替え（傷んだ所・撤去共）", w.taruN, "本"); gm("wood", w.taruN * 0.011, w.taruN * 5); rm.push("垂木" + w.taruN + "本"); }
    else { wk("rwTkTaru", "屋根 垂木 撤去", A, "㎡"); gm("wood", A * 0.02, A * 6); rm.push("垂木"); }
  }
  /* --- 新しく作る（下から） --- */
  if (d >= 4){
    if (w.taruN > 0) add({ t: "l", name: "屋根 垂木（傷んだ所）", a: 45, b: 60, needs: Array(w.taruN).fill(4000), spec: "45×60・" + w.taruN + "本" });
    else { var tot = A * 1e6 / 455; add({ t: "l", name: "屋根 垂木", a: 45, b: 60, needs: Array(Math.ceil(tot / 3850)).fill(4000), spec: "45×60・455間隔・屋根 " + f1(A) + "㎡（継ぎ目150込み）" }); wk("rwTaruW", "屋根 垂木掛け手間", A, "㎡"); }
    nw.push("垂木");
  }
  if (d >= 3 || w.mashi){
    var nj = byKey("野地板", w.pick.noji), nn = w.mashi ? "（増し張り）" : "";
    if (nj && +nj.price > 0 && +nj.W > 0 && +nj.L > 0){ var ns = Math.ceil(A / (nj.W * nj.L / 1e6) * 1.05), up = nj.priceType === "定価" ? unitP(nj, "野地板") : Math.round(+nj.price);
      add({ t: "c", name: "屋根 野地板" + nn + " " + nj.name, spec: f1(A) + "㎡ ÷ " + nj.W + "×" + nj.L + " × ロス5% ＝ " + ns + "枚 × " + yen(up) + "円" + (nj.priceType === "定価" ? "（定価" + yen(nj.price) + "円×掛率" + rate(nj.maker, "野地板") + "%）" : "（" + (nj.shop || "店頭") + "）"), cost: up * ns, maker: nj.maker, q: ns }); }
    else add({ t: "s", name: "屋根 野地合板 12mm" + nn, n: Math.ceil(A / 1.6562 * 1.05), spec: "屋根 " + f1(A) + "㎡" });
    wk("rwNojiW", "屋根 野地板張り手間" + nn, A, "㎡"); nw.push("野地合板" + nn);
  }
  if (d >= 2){
    var rf = byKey("ルーフィング", w.pick.roofing);
    var eff = rf ? (+rf.rollM2 > 0 ? +rf.rollM2 : (+rf.rollW > 0 && +rf.rollL > 0 ? rf.rollW / 1000 * rf.rollL * 0.85 : 0)) : 0;
    if (rf && +rf.price > 0 && eff > 0){ var nr = Math.ceil(A * 1.05 / eff), ur = unitP(rf, "ルーフィング");
      add({ t: "c", name: "屋根 ルーフィング " + rf.name, spec: f1(A) + "㎡ × ロス5% ÷ " + f1(eff) + "㎡/巻 ＝ " + nr + "巻 × " + yen(ur) + "円（定価" + yen(rf.price) + "円×掛率" + rate(rf.maker, "ルーフィング") + "%）", cost: ur * nr, maker: rf.maker, q: nr });
      wk("rwRoofingW", "屋根 ルーフィング張り手間", A, "㎡"); }
    else wk("rwRoofing", "屋根 ルーフィング（改質アスファルト・材工）", A, "㎡");
    nw.push("ルーフィング");
  }
  var body = mod ? null : byKey("屋根材", w.pick.body), bq = body && +body.price > 0 ? bodyQty(body, A) : null;
  if (mod){ wk("rwModosu", "屋根 瓦の葺き直し（おろして戻す・桟木共・割れた瓦の差し替え1割）", A, "㎡"); nw.push("桟木・瓦（戻す）"); }
  else if (body && bq){ var ub = unitP(body, "屋根材");
    add({ t: "c", name: "屋根 " + body.maker + " " + (body.ser && String(body.name).indexOf(body.ser) < 0 ? body.ser + " " : "") + body.name, spec: bq.why + " ＝ " + bq.n + bq.u + " × " + yen(ub) + "円（定価" + yen(body.price) + "円×掛率" + rate(body.maker, "屋根材") + "%）", cost: ub * bq.n, maker: body.maker, q: bq.n });
    wk(FUKIW[n2], "屋根 " + AFN[aft] + " 葺き手間" + (tile(n2) ? "（桟木共）" : ""), A, "㎡"); nw.push(AFN[aft]); }
  else { wk(BODY[n2], "屋根 " + AFN[aft] + " 葺き（材工・役物別）", A, "㎡"); nw.push(AFN[aft]); if (body) P.chips.push(["wn", +body.price > 0 ? "選んだ商品は数が出せないので、仮の単価で計算（1㎡あたりの数がデータにありません）" : "選んだ商品は定価が公表されていないので、仮の単価で計算"]); }
  /* --- 役物（①の形の長さ） --- */
  var Y = tile(n2) ? KAWAY : BANKIN;
  Y.forEach(function(y){
    var L = Lm[y[0]]; if (!(L > 0.05)) return;
    if (mod && (y[0] === "kera" || y[0] === "noki")) return;   /* 戻す時の袖瓦・軒瓦は葺き直しに込み */
    var nm = mod && /棟積み/.test(y[2]) ? y[2].replace("棟積み", "棟の積み直し") : y[2];
    var yc = !mod && body ? yakuCat(y[0], body) : null;
    if (yc){ var ny = Math.ceil(L * 1000 / yc.effL * 1.05), uy = unitP(yc, "屋根役物");
      var b0 = nm.replace(/（.*）/, "");
      add({ t: "c", name: "屋根 " + (String(yc.name).indexOf(b0) >= 0 ? "" : b0 + " ") + yc.maker + " " + yc.name, spec: f1(L) + "m ÷ 有効" + yc.effL + "mm × ロス5% ＝ " + ny + (yc.unit || "本") + " × " + yen(uy) + "円（定価" + yen(yc.price) + "円×掛率" + rate(yc.maker, "屋根役物") + "%）", cost: uy * ny, maker: yc.maker, q: ny });
      wk("rwYakuW", "屋根 " + nm.replace(/（.*）/, "") + " 取付手間", L, "m"); }
    else wk(y[1], "屋根 " + nm, L, "m");
  });
  /* --- 気をつける事 --- */
  if (now === "slate" && !mod){ wk("rwAsb", "石綿（アスベスト）事前調査（屋根）", 1, "式"); P.warn.push("2006年より前のスレートは石綿を含むことがあります。めくる前に、資格のある人の事前調査が要ります（見積に入れました）"); }
  var k0 = KG[now] + (w.tsuchi ? 60 : 0), k1 = KG[aft];
  if (k1 > k0 + 5) P.warn.push("瓦は今より重くなります（約" + k0 + "→約" + k1 + "kg/㎡）。柱・梁が持つか確かめてください");
  else if (k1 < k0 - 5) P.chips.push(["ok", "屋根が軽くなる（約" + k0 + "→約" + k1 + "kg/㎡）＝地震に強くなる"]);
  if (d === 1 && same(now, aft)) P.chips.push(["in", "ルーフィングはそのまま。めくって傷んでいれば、ルーフィングから替えます"]);
  if (w.mashi) P.chips.push(["in", "今の野地板はそのまま、上に合板を重ねて張ります"]);
  P.rm = rm; P.nw = nw; P.ok = true;
  P.txt = (mod ? "瓦をおろして、" : NM[now] + "を") + SELN[d].replace("屋根材だけ", mod ? "瓦だけ" : NM[now] + "だけ") + "やり替え → " + AFN[aft];
  return P;
}
/* ---------- カバー工法：今の屋根はめくらず、ルーフィング＋ガルバをかぶせる ---------- */
function bodyLines(P, w, A, kindAft, label){   /* 本体（商品を選んでいれば定価×掛率＋手間） */
  var body = byKey("屋根材", w.pick.body), bq = body && +body.price > 0 ? bodyQty(body, A) : null, wk = function(key, name, q, u){ if (q > 0.0001) P.lines.push({ t: "w", key: key, name: name, q: q, u: u }); };
  if (body && bq){ var ub = unitP(body, "屋根材");
    P.lines.push({ t: "c", name: "屋根 " + body.maker + " " + (body.ser && String(body.name).indexOf(body.ser) < 0 ? body.ser + " " : "") + body.name, spec: bq.why + " ＝ " + bq.n + bq.u + " × " + yen(ub) + "円（定価" + yen(body.price) + "円×掛率" + rate(body.maker, "屋根材") + "%）", cost: ub * bq.n, maker: body.maker, q: bq.n });
    wk(FUKIW[kindAft], "屋根 " + label + " 手間", A, "㎡"); }
  else { wk(BODY[kindAft], "屋根 " + label + "（材工・役物別）", A, "㎡"); if (body) P.chips.push(["wn", "選んだ商品は数か定価が出せないので、仮の単価で計算"]); }
  return body;
}
function roofingLine(P, w, A, label){
  var rf = byKey("ルーフィング", w.pick.roofing), eff = rf ? (+rf.rollM2 > 0 ? +rf.rollM2 : (+rf.rollW > 0 && +rf.rollL > 0 ? rf.rollW / 1000 * rf.rollL * 0.85 : 0)) : 0;
  if (rf && +rf.price > 0 && eff > 0){ var nr = Math.ceil(A * 1.05 / eff), ur = unitP(rf, "ルーフィング");
    P.lines.push({ t: "c", name: "屋根 ルーフィング " + rf.name, spec: f1(A) + "㎡ × ロス5% ÷ " + f1(eff) + "㎡/巻 ＝ " + nr + "巻 × " + yen(ur) + "円（定価" + yen(rf.price) + "円×掛率" + rate(rf.maker, "ルーフィング") + "%）", cost: ur * nr, maker: rf.maker, q: nr });
    P.lines.push({ t: "w", key: "rwRoofingW", name: "屋根 ルーフィング張り手間", q: A, u: "㎡" }); }
  else P.lines.push({ t: "w", key: "rwRoofing", name: "屋根 ルーフィング（" + (label || "改質アスファルト") + "・材工）", q: A, u: "㎡" });
}
function yakuLines(P, Lm, body){
  BANKIN.forEach(function(y){ var L = Lm[y[0]]; if (!(L > 0.05)) return; var yc = body ? yakuCat(y[0], body) : null;
    if (yc){ var ny = Math.ceil(L * 1000 / yc.effL * 1.05), uy = unitP(yc, "屋根役物"), b0 = y[2].replace(/（.*）/, "");
      P.lines.push({ t: "c", name: "屋根 " + (String(yc.name).indexOf(b0) >= 0 ? "" : b0 + " ") + yc.maker + " " + yc.name, spec: f1(L) + "m ÷ 有効" + yc.effL + "mm × ロス5% ＝ " + ny + (yc.unit || "本") + " × " + yen(uy) + "円（定価" + yen(yc.price) + "円×掛率" + rate(yc.maker, "屋根役物") + "%）", cost: uy * ny, maker: yc.maker, q: ny });
      P.lines.push({ t: "w", key: "rwYakuW", name: "屋根 " + b0 + " 取付手間", q: L, u: "m" }); }
    else P.lines.push({ t: "w", key: y[1], name: "屋根 " + y[2], q: L, u: "m" }); });
}
function planCover(w, R, P){
  var A = R.tot.area, Lm = lens(R), mu = Lm.mune + Lm.sumi;
  if (mu > 0.05){ P.lines.push({ t: "w", key: "rwTkMune", name: "屋根 今の棟包み 撤去（かぶせる前）", q: mu, u: "m" }); P.lines.push({ t: "g", c: "gareki", m3: mu * 0.01, kg: mu * 3 }); }
  roofingLine(P, w, A, "粘着・カバー用");
  var body = bodyLines(P, w, A, "metal", "ガルバ カバー工法");
  yakuLines(P, Lm, body);
  P.rm = mu > 0.05 ? ["今の棟包み"] : []; P.nw = ["ルーフィング", "ガルバ（かぶせる）", "役物"]; P.ok = true;
  P.txt = "今の" + NM[w.now] + "はめくらず、上にガルバをかぶせる（カバー工法）";
  P.chips.push(["ok", "めくらないので、撤去・処分がほぼ無い" + (w.now === "slate" ? "（石綿を含むスレートでも、こわさずに閉じ込められる）" : "")]);
  P.chips.push(["in", "重さは約" + KG.metal + "kg/㎡ ふえるだけ（今の" + NM[w.now] + " 約" + KG[w.now] + "kg/㎡ ＋ ガルバ）"]);
  P.warn.push("雨もりで野地板が傷んでいる時はかぶせられません（めくって葺き替えに）。屋根に上がって確かめてから決めてください");
  return P;
}
/* ---------- 塗装：高圧洗浄 → 下地処理 → 下塗り・中塗り・上塗り（スレートは縁切り） ---------- */
function planToso(w, R, P){
  var A = R.tot.area, Lm = lens(R), t = w.toso || {}, gr = GRK[t.gr] ? t.gr : "si", mu = Lm.mune + Lm.sumi;
  var wk = function(key, name, q, u){ if (q > 0.0001) P.lines.push({ t: "w", key: key, name: name, q: q, u: u }); };
  wk("senjo", "屋根 高圧洗浄", A, "㎡");
  wk("rwShitaji", "屋根 下地処理（" + (w.now === "metal" ? "ケレン・さび落とし" : "ひび・欠けの補修") + "）", A, "㎡");
  var jo = byKey("屋根塗料", w.pick.jo), need = jo && jo.tofu && /kg/.test(jo.tofu.unit || "kg") && +jo.canKg > 0 ? A * (+jo.tofu.max || +jo.tofu.min || 0) * (+jo.kaisu || 2) : 0;
  if (jo && +jo.price > 0 && need > 0){ var nc = Math.ceil(need * 1.05 / jo.canKg), uc = unitP(jo, "屋根塗料");
    P.lines.push({ t: "c", name: "屋根 上塗り " + jo.maker + " " + jo.name, spec: f1(A) + "㎡ × " + (+jo.tofu.max || +jo.tofu.min) + "kg/㎡ × " + (+jo.kaisu || 2) + "回 × ロス5% ÷ " + jo.canKg + "kg ＝ " + nc + "缶 × " + yen(uc) + "円（定価" + yen(jo.price) + "円×掛率" + rate(jo.maker, "屋根塗料") + "%）", cost: uc * nc, maker: jo.maker, q: nc });
    wk("rwShitaM", "屋根 下塗り材（" + (w.now === "metal" ? "さび止め" : "シーラー") + "）", A, "㎡");
    wk("rwTosoW", "屋根 塗装手間（下塗り・中塗り・上塗り）", A, "㎡"); }
  else { wk(GRK[gr], "屋根 塗装 " + GRN[gr] + "（下塗り・中塗り・上塗り・材工）", A, "㎡"); if (jo) P.chips.push(["wn", "選んだ塗料は塗布量か定価が無いので、仮の単価で計算"]); }
  if (t.sh && !(jo && jo.shanetsu)) wk("rwTosoSh", "屋根 遮熱塗料の上乗せ", A, "㎡");
  if (w.now === "slate") wk("rwEnkiri", "屋根 縁切り（タスペーサー）", A, "㎡");
  if (mu > 0.05) wk("rwMuneFix", "屋根 棟包みの釘打ち直し・コーキング", mu, "m");
  P.rm = []; P.nw = ["洗浄", "下塗り", "中塗り", "上塗り"].concat(w.now === "slate" ? ["縁切り"] : []); P.ok = true;
  P.txt = "今の" + NM[w.now] + "を洗って塗る（" + (jo ? jo.name : GRN[gr]) + (t.sh ? "・遮熱" : "") + "）";
  if (w.now === "slate"){ P.chips.push(["in", "スレートは塗ると重なりがふさがって雨水が抜けないので、縁切り（タスペーサー）を入れます"]);
    P.warn.push("2000年前後のスレート（パミールなど）は、塗っても表面がはがれる物があります。塗る前に商品名を確かめてください"); }
  if (w.now === "metal") P.chips.push(["in", "金属はさびを落として、さび止めを下塗りにします"]);
  try { if ((S_().extras || []).some(function(e){ return e && e.k === "tosou" && +e.yA > 0; })) P.chips.push(["in", "外壁塗装の「屋根塗装の面積」は、こちらで数えるので見積に入れていません（二重にしない）"]); } catch(e){}
  return P;
}
function tosoOn(){ var w = W(); return !!(w && !zo() && w.mode === "toso" && live()); }
/* 見積：exRows から（追加の工事「屋根」の r973） */
function rows(e, F){
  var w = W(), R = live(); if (!w || !active(w) || !R || zo()) return false;   /* 新築・増築は屋根の本体の計算に入る（ここでは数えない＝二重にしない） */
  var P = plan(w, R); if (!P.ok) return false;
  e.a = Math.round(R.tot.area * 10) / 10;
  P.lines.forEach(function(o){
    if (o.t === "w") F.work(o.key, o.name, o.q, o.u, o.spec);
    else if (o.t === "g"){ if (F.addG) F.addG(o.c, o.m3, o.kg); }
    else if (o.t === "s") F.sheet("構造用合板", 12, o.name, 910, 1820, o.n, o.spec);
    else if (o.t === "l") F.lum("taruki", o.name, o.a, o.b, o.needs, o.spec, false);
    else if (o.t === "c") F.rows.push({ name: o.name, spec: o.spec, qty: "", cost: o.cost, avg: false, fix: { kind: "teika379", maker: o.maker }, q: o.q });
  });
  return true;
}
/* 新築・増築：ガルバの時だけ板金の役物を長さで（瓦・スレートの単価は役物共） */
function zoYaku(R, F){
  var s = S_(); if (!s || !R || !R.ok || (s.roofW && s.roofW !== "light")) return;
  var Lm = lens(R); BANKIN.forEach(function(y){ var L = Lm[y[0]]; if (L > 0.05) F.work(y[1], "屋根 " + y[2], L, "m"); });
}
function live(){ try { var R = G.ROOF973 && G.ROOF973.live && G.ROOF973.live(); if (!(R && R.ok)) return null; var w = W(); return (w && !zo() && Array.isArray(w.faces) && w.faces.length) ? part(R, w) : R;   /* 新築・増築は屋根ぜんぶ */ } catch(e){ return null; } }
/* CAD-980：屋根の一部だけやり替える（翔伍 12/08「屋根も、ここからここまでと現場とほぼ同じ感覚で選べる」）。
   歩く立体の［屋根］の工程で屋根の面を押して選ぶ → w.faces＝面の番号、w.fsig＝その時の屋根の形の印（形が変わったら選びは使わない＝全部）。
   面積・軒先は選んだ面だけ。棟・隅棟・谷・ケラバ・水上・壁際は、選んだ面に接する線だけ（棟は片側だけでも、その棟の冠を替えるので1本分） */
function fsig(R){ var a = 0; R.faces.forEach(function(f){ a += f.area; }); return R.faces.length + ":" + Math.round(a * 10); }
function part(R, w){
  if (w.fsig !== fsig(R)) return R;
  var set = {}; w.faces.forEach(function(i){ set[i] = 1; });
  var F = R.faces.filter(function(f, i){ return set[i]; }); if (!F.length || F.length >= R.faces.length) return R;
  var E = {}; F.forEach(function(f){ E[f.ei] = 1; });
  var L = R.lines.filter(function(l){ return E[l.L] || E[l.R]; }), tot = { area: 0, mune: 0, sumi: 0, tani: 0, kera: 0, mizu: 0, kabe: 0, noki: 0 };
  F.forEach(function(f){ tot.area += f.area; tot.noki += f.eave; }); L.forEach(function(l){ if (tot[l.k] != null) tot[l.k] += l.len; });
  return Object.assign({}, R, { faces: F, lines: L, tot: tot, part: { n: F.length, of: R.faces.length, all: R.tot.area } });
}

/* ---------- 追加の工事「屋根」と1件だけつなぐ ---------- */
function exOf(){ var s = S_(); if (!s) return null; s.extras = s.extras || []; return s.extras.filter(function(x){ return x && x.k === "yane" && x.r973; })[0] || null; }
function syncEx(){
  var s = S_(), w = W(); if (!s || !w || zo()) return;
  var e = exOf(), R = live();
  if (!active(w)){ if (e) s.extras.splice(s.extras.indexOf(e), 1); return; }
  if (!e){ e = s.extras.filter(function(x){ return x && x.k === "yane" && !x.auto; })[0];   /* 手で足した「屋根」があれば、それをこの工事にする（二重にしない） */
    if (!e){ e = { k: "yane" }; try { EXT.yane.f.forEach(function(f){ e[f[0]] = f[3]; }); Object.assign(e, JSON.parse(JSON.stringify(EXT.yane.d))); } catch(x){ e.a = 20; e.H = 3; e.ashiba = true; } e.H = s.floors === 2 ? 5.8 : 3; s.extras.push(e); } }
  e.r973 = true; if (R) e.a = Math.round(R.tot.area * 10) / 10;
}
function summary(){ if (zo()) return "新築・増築の見積には入りません"; var w = W(), R = live(); if (!w || !active(w) || !R) return ""; var P = plan(w, R); return P.ok ? P.txt : ""; }

/* ---------- 画面（屋根の画面の上の段＝断面、下の段＝選ぶ所） ---------- */
var BOXR = null, FL = "", FLT = 0;
function redraw(){ try { if (G.ROOF973 && G.ROOF973.redraw) G.ROOF973.redraw(); } catch(e){} }
function flash(t){ FL = t; FLT = Date.now(); setTimeout(function(){ if (Date.now() - FLT >= 2400){ FL = ""; redraw(); } }, 2500); }
function band(x0, y, w, h, sk, k, st, label, sub, tap, mat){
  var kk = String(k).replace(/^(o_|c_)/, ""), c = COL[st] || COL.keep, pts = [[x0, y + sk], [x0 + w, y], [x0 + w, y + h], [x0, y + h + sk]].map(function(p){ return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" ");
  var g = '<g' + (tap ? ' data-rwl="' + k + '" style="cursor:pointer"' : "") + ">";
  g += '<polygon points="' + pts + '" fill="' + c[0] + '" stroke="' + c[1] + '" stroke-width="' + (st === "keep" ? 1 : 1.6) + '"/>';
  /* 材の絵（うすく） */
  var i, ink = "rgba(0,0,0,.22)";
  if (kk === "fin" && mat === "metal"){ g += '<line x1="' + x0 + '" y1="' + (y + sk + h * 0.5).toFixed(1) + '" x2="' + (x0 + w) + '" y2="' + (y + h * 0.5).toFixed(1) + '" stroke="' + ink + '"/>'; for (i = 1; i < 8; i++){ var mx = x0 + w * i / 8, my = y + sk * (1 - i / 8); g += '<line x1="' + mx.toFixed(1) + '" y1="' + (my + 2).toFixed(1) + '" x2="' + mx.toFixed(1) + '" y2="' + (my + h - 2).toFixed(1) + '" stroke="' + ink + '" stroke-width="0.8"/>'; } }
  else if (kk === "fin" && mat === "slate"){ for (i = 0; i < 3; i++){ var sy = y + sk + h * (0.3 + i * 0.25); g += '<line x1="' + x0 + '" y1="' + sy.toFixed(1) + '" x2="' + (x0 + w) + '" y2="' + (sy - sk).toFixed(1) + '" stroke="' + ink + '"/>'; } for (i = 1; i < 6; i++){ var sx = x0 + w * i / 6 + (i % 2) * 8, sy2 = y + sk * (1 - (sx - x0) / w); g += '<line x1="' + sx.toFixed(1) + '" y1="' + (sy2 + h * 0.3).toFixed(1) + '" x2="' + sx.toFixed(1) + '" y2="' + (sy2 + h * 0.55).toFixed(1) + '" stroke="' + ink + '"/>'; } }
  else if (kk === "fin"){ var n = Math.max(4, Math.round(w / 26)); for (i = 1; i < n; i++){ var xx = x0 + w * i / n, yy = y + sk * (1 - i / n); g += '<path d="M' + xx.toFixed(1) + " " + (yy + 2).toFixed(1) + "q" + (-w / n / 2).toFixed(1) + " " + (h * 0.55).toFixed(1) + " 0 " + (h - 4).toFixed(1) + '" fill="none" stroke="' + ink + '"/>'; } }
  if (kk === "san"){ for (i = 0; i < 6; i++){ var bx = x0 + 8 + (w - 26) * i / 5, by = y + sk * (1 - (bx - x0) / w); g += '<rect x="' + bx.toFixed(1) + '" y="' + (by + h * 0.2).toFixed(1) + '" width="10" height="' + (h * 0.6).toFixed(1) + '" fill="rgba(160,110,60,.35)"/>'; } }
  if (kk === "noji" || kk === "noji2"){ for (i = 1; i < 4; i++){ var nx = x0 + w * i / 4; g += '<line x1="' + nx.toFixed(1) + '" y1="' + (y + sk * (1 - i / 4) + 1).toFixed(1) + '" x2="' + nx.toFixed(1) + '" y2="' + (y + sk * (1 - i / 4) + h - 1).toFixed(1) + '" stroke="' + ink + '"/>'; } }
  if (kk === "taru"){ for (i = 0; i < 5; i++){ var tx = x0 + 10 + (w - 34) * i / 4, ty = y + sk * (1 - (tx - x0) / w); g += '<rect x="' + tx.toFixed(1) + '" y="' + (ty + 3).toFixed(1) + '" width="14" height="' + (h - 6).toFixed(1) + '" fill="rgba(190,140,80,.38)" stroke="' + ink + '"/>'; } }
  if (kk === "tsuchi"){ for (i = 0; i < 14; i++){ var ux = x0 + 6 + (w - 12) * ((i * 37) % 14) / 14, uy = y + sk * (1 - (ux - x0) / w) + 4 + ((i * 11) % 5) * (h - 8) / 5; g += '<circle cx="' + ux.toFixed(1) + '" cy="' + uy.toFixed(1) + '" r="1.4" fill="rgba(120,80,30,.45)"/>'; } }
  if (kk === "roof"){ g += '<line x1="' + x0 + '" y1="' + (y + sk + h / 2).toFixed(1) + '" x2="' + (x0 + w) + '" y2="' + (y + h / 2).toFixed(1) + '" stroke="rgba(0,0,0,.45)" stroke-width="2"/>'; }
  var tx0 = x0 + w / 2, ty0 = y + sk / 2 + h / 2;
  g += '<text x="' + tx0.toFixed(1) + '" y="' + (ty0 + (sub ? -1 : 4)).toFixed(1) + '" text-anchor="middle" font-size="' + (w < 150 ? 12 : 13) + '" font-weight="700" fill="#1d1d1f">' + esc(label) + "</text>";
  if (sub) g += '<text x="' + tx0.toFixed(1) + '" y="' + (ty0 + 12).toFixed(1) + '" text-anchor="middle" font-size="10" fill="' + c[1] + '" font-weight="700">' + esc(sub) + "</text>";
  return g + "</g>";
}
var STN = { wash: "洗う・補修", paint: "塗る", rm: "めくる", back: "おろして戻す", part: "傷んだ所だけ", nw: "新しく", keep: "" };
function draw(pv, Wd, Hd, R, box){
  BOXR = box; var w = W(), svg = pv.querySelector("svg"), tip = pv.querySelector(".tip"); if (!w){ svg.innerHTML = ""; return; }
  fix(w); if (!CAT.tried) loadCat();
  var Z = zo(), LN = Z ? [] : layersOf(w, "now"), LA = layersOf(w, "aft");
  if (Z){ var ra = S_().roofW === "light" ? "metal" : S_().roofW === "slate" ? "slate" : "kawara"; LA = layers(ra, { aft: 1 }); }
  var cols = Z ? 1 : 2, gap = 30, M = 12, top = 58, cw = Math.min(260, (Wd - 2 * M - (cols - 1) * gap) / cols), nmax = Math.max(LN.length, LA.length, 5), sk = Math.min(26, cw * 0.12);
  var bh = Math.max(24, Math.min(46, (Hd - top - 46 - sk) / nmax)), x1 = (Wd - (cols * cw + (cols - 1) * gap)) / 2, h = "";
  if (!Z){
    h += '<text x="' + (x1 + cw / 2).toFixed(1) + '" y="48" text-anchor="middle" font-size="13" font-weight="800" fill="#1d1d1f">今</text>';
    LN.forEach(function(l, i){ var st = stNow(l.k, w); h += band(x1, top + i * (bh + 3), cw, bh, sk, l.k, st, l.n, STN[st], true, l.m); });
    var xa = x1 + cw + gap;
    h += '<text x="' + (xa + cw / 2).toFixed(1) + '" y="48" text-anchor="middle" font-size="13" font-weight="800" fill="#1d1d1f">あと</text>';
    var ay = top + (LN.length * (bh + 3)) / 2;
    h += '<path d="M' + (x1 + cw + 6).toFixed(1) + " " + ay.toFixed(1) + "h" + (gap - 12) + "m-6 -5l6 5l-6 5" + '" fill="none" stroke="#8e8e93" stroke-width="2"/>';
    if (LA.length) LA.forEach(function(l, i){ var st = stAft(l.k, w); h += band(xa, top + i * (bh + 3), cw, bh, sk, l.k, st, l.n, STN[st], false, l.m); });
    else h += '<text x="' + (xa + cw / 2).toFixed(1) + '" y="' + (top + 2 * bh).toFixed(1) + '" text-anchor="middle" font-size="12" fill="#8e8e93">② あとの屋根を選ぶ</text>';
  } else LA.forEach(function(l, i){ h += band(x1, top + i * (bh + 3), cw, bh, sk, l.k, "nw", l.n, "", false, l.m); });
  /* 凡例（床の③と同じ色） */
  var ly = Hd - 14, lx = M, lg = w.mode === "toso" ? [["wash", "洗う・補修"], ["paint", "塗る"], ["keep", "そのまま"]] : w.mode === "cover" ? [["nw", "新しく（かぶせる）"], ["keep", "そのまま"]] : [["rm", "めくる"], ["back", "おろして戻す・一部"], ["nw", "新しく"], ["keep", "そのまま"]];
  if (!Z) lg.forEach(function(q){ var c = COL[q[0]]; h += '<rect x="' + lx + '" y="' + (ly - 9) + '" width="12" height="12" rx="2" fill="' + c[0] + '" stroke="' + c[1] + '"/><text x="' + (lx + 16) + '" y="' + (ly + 1) + '" font-size="11" fill="#444">' + q[1] + "</text>"; lx += 16 + q[1].length * 11 + 14; });
  svg.innerHTML = h;
  tip.textContent = FL || (Z ? "新築・増築：屋根材を選ぶ（面積は①の形）" : w.mode === "cover" ? "カバー工法：今の屋根はそのまま、上にかぶせる" : w.mode === "toso" ? "塗装：今の屋根を洗って、3回塗る" : !w.aft ? "② あとの屋根を選んでから、左の「今」の絵を押す" : "③ 左の「今」の絵を押す＝そこから上をめくって新しく");
}
function seg(k, list, cur){ return list.map(function(v){ return '<button type="button" data-' + k + '="' + v[0] + '" aria-pressed="' + (String(cur) === String(v[0])) + '">' + v[1] + (v[2] ? "<small>" + v[2] + "</small>" : "") + "</button>"; }).join(""); }
function panel(R, box){
  BOXR = box; var w = W(); if (!w) return ""; fix(w);
  if (box._rwPick) return picker(box._rwPick, w);
  var h = "", Z = zo();
  if (Z){
    var rw = S_().roofW === "light" ? "metal" : S_().roofW === "slate" ? "slate" : "kawara";
    h += '<div class="rw"><b>屋根材</b>' + seg("rwz", [["metal", "ガルバ"], ["slate", "スレート"], ["kawara", "瓦"]], rw) + "</div>";
    if (R && R.ok) h += '<div class="sm">見積：屋根 <b>' + R.tot.area.toFixed(1) + "㎡</b>（①の形）× 単価表の屋根の単価" + (rw === "metal" ? "＋板金の役物を長さで" : "（役物共）") + "</div>";
    return h;
  }
  h += '<div class="rw"><b>① 今の屋根</b>' + seg("rwn", NOWS, w.now) + "</div>";
  h += '<div class="rw"><b>工事</b>' + seg("rwmo", MODES, w.mode) + "</div>";   /* CAD-975 */
  if (w.mode === "cover"){
    var cb = byKey("屋根材", w.pick.body), nc = catOf("屋根材", coverTest).length;
    h += '<div class="rw"><b>かぶせる屋根</b><button type="button" data-rwp="body" aria-pressed="' + !!cb + '">' + (cb ? esc(cb.maker + " " + (cb.ser || "") + " " + (cb.col || "")) : "ガルバ（仮の単価）") + "<small>" + (nc ? "カタログ " + nc + "品から選ぶ" : CAT.busy ? "カタログを読み込み中…" : "カタログが入ると選べます") + "</small></button></div>";
    var cr = byKey("ルーフィング", w.pick.roofing), ncr = catOf("ルーフィング").length;
    h += '<div class="rw"><b>ルーフィング</b><button type="button" data-rwp="roofing" aria-pressed="' + !!cr + '">' + (cr ? esc(cr.maker + " " + cr.name) : "粘着・カバー用（仮の単価）") + "<small>" + (ncr ? "カタログ " + ncr + "品から選ぶ" : "カタログが入ると選べます") + "</small></button></div>";
  } else if (w.mode === "toso"){
    var t5 = w.toso, jp = byKey("屋根塗料", w.pick.jo), nj = catOf("屋根塗料", joTest(w)).length;
    h += '<div class="rw"><b>塗料</b>' + seg("rwg", GRS, t5.gr) + "</div>";
    h += '<div class="rw"><b>遮熱</b>' + seg("rwh", [["0", "なし"], ["1", "遮熱塗料", "夏の屋根裏が涼しい"]], t5.sh ? "1" : "0") + "</div>";
    h += '<div class="rw"><b>商品</b><button type="button" data-rwp="jo" aria-pressed="' + !!jp + '">' + (jp ? esc(jp.maker + " " + jp.name) : GRN[t5.gr] + "（仮の単価）") + "<small>" + (nj ? "カタログ " + nj + "品から選ぶ" : CAT.busy ? "カタログを読み込み中…" : "カタログが入ると選べます") + "</small></button></div>";
  } else {
    if (tile(w.now)) h += '<div class="rw"><b>瓦の下</b>' + seg("rwt", [["0", "桟木（引掛け）"], ["1", "土（土葺き）", "古い家に多い"]], w.tsuchi ? "1" : "0") + "</div>";
    h += '<div class="rw"><b>② あとの屋根</b>' + seg("rwa", w.now === "kawara" ? AFTS : AFTS.slice(0, 3), w.aft || "") + "</div>";
    if (w.aft){
      var d = DEP[w.sel] || 2;
      if (w.aft !== "modosu"){ var bp = byKey("屋根材", w.pick.body), nb = catOf("屋根材", bodyTest(w.aft)).length;
        h += '<div class="rw"><b>商品</b><button type="button" data-rwp="body" aria-pressed="' + !!bp + '">' + (bp ? esc(bp.maker + " " + (bp.ser || "") + " " + (bp.col || "")) : "標準（仮の単価）") + "<small>" + (nb ? "カタログ " + nb + "品から選ぶ" : CAT.busy ? "カタログを読み込み中…" : "カタログが入ると選べます") + "</small></button></div>"; }
      h += '<div class="rw"><b>③ どこから</b>' + seg("rws", [["fin", w.aft === "modosu" ? "瓦だけ" : "屋根材だけ"], ["roof", "ルーフィングから"], ["noji", "野地板から"], ["taru", "垂木から"]], w.sel) + "</div>";
      if (d === 2) h += '<div class="rw"><b>野地板</b>' + seg("rwm", [["0", "今のまま"], ["1", "＋ 増し張り", "上に合板を重ねる"]], w.mashi ? "1" : "0") + "</div>";
      if (d === 4) h += '<div class="rw"><b>垂木</b>' + seg("rwr", [["all", "全部"], ["part", w.taruN > 0 ? "傷んだ所だけ " + w.taruN + "本" : "傷んだ所だけ", "押して本数"]], w.taruN > 0 ? "part" : "all") + "</div>";
      if (d >= 2){ var rp = byKey("ルーフィング", w.pick.roofing), nr = catOf("ルーフィング").length;
        h += '<div class="rw"><b>ルーフィング</b><button type="button" data-rwp="roofing" aria-pressed="' + !!rp + '">' + (rp ? esc(rp.maker + " " + rp.name) : "改質アスファルト（仮の単価）") + "<small>" + (nr ? "カタログ " + nr + "品から選ぶ" : "カタログが入ると選べます") + "</small></button></div>"; }
    }
  }
  var P = plan(w, R);
  h += '<div class="sm"><b>' + esc(P.txt) + "</b></div>";
  if (R && R.part) h += '<div class="sm" style="color:#b45309">やり替える範囲：' + R.part.n + '面だけ（' + R.tot.area.toFixed(1) + '㎡／屋根ぜんぶ ' + R.part.all.toFixed(1) + '㎡）。歩く立体の［屋根］の工程で、屋根の面を押して選べます</div>';   /* CAD-980 */
  if (P.ok){
    h += '<div class="sm">' + (P.rm.length ? '<span style="color:#c0392b">めくる：' + esc(P.rm.join("・")) + "</span>" : "") + '<span style="color:#2f6fdf">新しく：' + esc(P.nw.join("・")) + "</span>" + (R && R.ok ? "<span>屋根 " + R.tot.area.toFixed(1) + "㎡</span>" : "") + "</div>";
    P.chips.forEach(function(c){ h += '<div class="sm" style="color:' + (c[0] === "ok" ? "#1e7a3c" : c[0] === "wn" ? "#b42318" : "#555") + '">' + esc(c[1]) + "</div>"; });
    P.warn.forEach(function(t){ h += '<div class="wn">⚠ ' + esc(t) + "</div>"; });
    h += '<div class="rw"><b>見積</b><button type="button" data-rwx="est">見積を見る<small>追加の工事「屋根」に入っています</small></button><button type="button" data-rwx="off">この工事をやめる</button></div>';
  }
  return h;
}
function picker(g, w){
  var test = g === "body" ? (w.mode === "cover" ? (catOf("屋根材", coverTest).length ? coverTest : bodyTest("metal")) : bodyTest(w.aft)) : g === "jo" ? joTest(w) : null, grp = g === "body" ? "屋根材" : g === "roofing" ? "ルーフィング" : g === "jo" ? "屋根塗料" : "野地板", L = catOf(grp, test).filter(function(r){ return +r.price > 0 || r.price === null; });
  var h = '<div class="rw"><b>' + (g === "body" ? (w.mode === "cover" ? "かぶせる屋根" : AFN[w.aft]) : grp) + "</b>" + '<button type="button" data-rwq="clear" aria-pressed="' + !w.pick[g] + '">標準（仮の単価）</button><button type="button" data-rwq="back">◀ もどる</button></div>';
  if (!L.length){ h += '<div class="sm">' + (CAT.busy ? "カタログを読み込んでいます…" : "まだ" + grp + "のカタログが入っていません。じゅうちゃんが集めています（入ると、ここに自動で出ます）") + "</div>"; return h; }
  var mks = []; L.forEach(function(r){ if (mks.indexOf(r.maker) < 0) mks.push(r.maker); });
  var mk = BOXR._rwMk && mks.indexOf(BOXR._rwMk) >= 0 ? BOXR._rwMk : (mks.length === 1 ? mks[0] : "");
  h += '<div class="rw" style="flex-wrap:wrap"><b>メーカー</b>' + mks.map(function(m){ return '<button type="button" data-rwk="' + esc(m) + '" aria-pressed="' + (m === mk) + '" style="flex:1 1 30%">' + esc(m) + "</button>"; }).join("") + "</div>";
  if (!mk){ h += '<div class="sm">メーカーを選ぶと、商品が出ます</div>'; return h; }
  var M = L.filter(function(r){ return r.maker === mk; });
  h += '<div style="max-height:34vh;overflow:auto">' + M.slice(0, 80).map(function(r){ var on = w.pick[g] === r.key;
    return '<div class="rw"><button type="button" data-rwi="' + esc(r.key) + '" aria-pressed="' + on + '" style="text-align:left;padding:4px 8px">' + esc((r.ser && String(r.name).indexOf(r.ser) < 0 ? r.ser + " " : "") + r.name) + "<small>" + esc((r.grade ? r.grade + (r.shanetsu ? "・遮熱" : "") + "・" : "") + (r.canKg ? r.canKg + "kg・" : "") + (r.col ? r.col + "・" : "") + (r.price === null ? (r.note || "定価公表なし") : "定価 " + yen(r.price) + "円/" + (r.unit || ""))) + "</small></button></div>"; }).join("") + "</div>";
  return h;
}
function act(b, d){
  var w = W(), s = S_(); if (!w || !s) return false; var why = "";
  if (d.rwz){ s.roofW = d.rwz === "metal" ? "light" : d.rwz; done(); return true; }
  if (d.rwn){ w.now = d.rwn; why = fix(w); if (why && !w.aft) why += "。② あとの屋根を選び直してください"; done(why); return true; }
  if (d.rwt){ w.tsuchi = d.rwt === "1"; done(); return true; }
  if (d.rwmo){ var ng = ngMode(d.rwmo, w.now); if (ng){ flash(ng); redraw(); return true; }   /* できない工事は押しても変えず、理由を出す */
    w.mode = d.rwmo; done(d.rwmo === "cover" ? "今の屋根の上にかぶせます" : d.rwmo === "toso" ? "今の屋根を洗って塗ります" : ""); return true; }
  if (d.rwg){ w.toso.gr = d.rwg; if (w.pick.jo){ var jj = byKey("屋根塗料", w.pick.jo); if (jj && jj.grade && jj.grade !== GRN[d.rwg]) delete w.pick.jo; } done(); return true; }
  if (d.rwh){ w.toso.sh = d.rwh === "1"; done(); return true; }
  if (d.rwa){ var first = !w.aft; w.aft = d.rwa; if (first) w.sel = "roof"; why = fix(w); done(why); return true; }
  if (d.rws){ w.sel = d.rws; why = fix(w); done(why); return true; }
  if (d.rwm){ w.mashi = d.rwm === "1"; done(); return true; }
  if (d.rwr){ if (d.rwr === "all"){ w.taruN = 0; done(); return true; }
    try { openPad({ title: "傷んだ垂木の本数", unit: "本", value: w.taruN || 5, done: function(n){ if (n !== null && n !== "" && +n > 0 && +n <= 500){ w.taruN = Math.round(+n); done(); } } }); } catch(e){ w.taruN = 5; done(); }
    return true; }
  if (d.rwp){ BOXR._rwPick = d.rwp; BOXR._rwMk = ""; if (!CAT.ready && !CAT.busy) loadCat(); redraw(); return true; }
  if (d.rwq){ if (d.rwq === "clear"){ delete w.pick[BOXR._rwPick]; BOXR._rwPick = ""; done(); } else { BOXR._rwPick = ""; redraw(); } return true; }
  if (d.rwk){ BOXR._rwMk = d.rwk; redraw(); return true; }
  if (d.rwi){ w.pick[BOXR._rwPick] = d.rwi; BOXR._rwPick = ""; done("商品を選びました（見積は定価×掛率＋手間）"); return true; }
  if (d.rwx){ if (d.rwx === "off"){ w.aft = null; w.mode = "fuki"; done("見積から屋根の工事を外しました"); return true; }
    try { if (G.ROOF973 && G.ROOF973.close) G.ROOF973.close(); if (typeof go === "function") go(5); else if (typeof drawEst === "function") drawEst(); } catch(e){} return true; }
  return false;
}
function done(why){ syncEx(); try { save(); } catch(e){} try { if (typeof drawExtras === "function" && document.getElementById("exList")) drawExtras(); } catch(e){} if (why) flash(why); redraw(); }
/* 断面の絵を押した（今の絵だけ） */
function tap(el){
  var g = el && el.closest ? el.closest("[data-rwl]") : null, w = W(); if (!w) return;
  if (w.mode !== "fuki"){ if (el && el.closest && el.closest("svg")){ flash(w.mode === "cover" ? "カバー工法は今の屋根をめくりません（めくる時は［葺き替え］）" : "塗装は今の屋根をめくりません（めくる時は［葺き替え］）"); redraw(); } return; }
  if (!g){ if (el && el.closest && el.closest("svg")){ flash("左の「今」の絵を押すと、そこから上をめくります"); redraw(); } return; }
  if (!w.aft){ flash("先に下の「② あとの屋根」を選んでください"); redraw(); return; }
  var k = g.getAttribute("data-rwl"), msg = "";
  if (k === "san"){ k = "fin"; msg = "桟木は瓦と一緒に替えます"; }
  if (k === "tsuchi"){ k = "fin"; msg = "葺き土は瓦と一緒におろします"; }
  w.sel = k; var why = fix(w);
  done(why || msg || (SELN[DEP[w.sel]] + "やり替えます"));
}
G.RW974 = { fsig: fsig, W: W, tosoOn: tosoOn, active: active, draw: draw, panel: panel, act: act, tap: tap, plan: plan, rows: rows, zoYaku: zoYaku, summary: summary, syncEx: syncEx, loadCat: loadCat, cat: CAT, layers: layers, fix: fix, v: 974 };
})(window);
