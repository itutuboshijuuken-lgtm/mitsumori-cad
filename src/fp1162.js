// @block fp1162
/* ===== CAD-1162（翔伍 12/16）：床の1画面 =====
   「なんでこの部屋全部がないの？施工側お客さん側ならどうしたいか意識してつくりかえて」「どうやったら使いやすくやりたい事がやれるか、考えなおして」
   → 案の絵（床の1画面）を見て「いいですよ。やって下さい」。壁・天井の KC1106 と同じ形にそろえる。
   開く所：立体で床を触って［仕上げ］／部屋の［仕上げ］の「床ぜんぶ」／平面図で部屋を選んで［床］。
   ① 上：「LDKの床」と 見積の増減（この画面を開いた時から。税込）
   ② 今：今の床（種類・色・品番）。リフォームは「今の床 → これからの床」
   ③ どこまで：［この部屋］［同じ床の部屋も］［一部分だけ］
   ④ リフォームだけ：工事［張り替え］［重ね張り］［工事なし］（土間は［床を作る］［土間のまま］。畳の上に重ね張りは出さない）
   ⑤ 色：押すとすぐ変わる。カタログの色を5つの色み（ナチュラル・ミディアム・ダーク・ホワイト・グレー）に分け、
      その色みで一番安い品を入れる（品番はおまかせ）。［標準］＝品番を選ばない（今までの単価）
   ⑥ ほかの床：種類の絵。押すとすぐ変わる
   ⑦ 下：［品番まで選ぶ ›］（今までのカタログ FL888）・リフォームは［下地から・詳しく ›］（今までの部屋の仕上げ）・［閉じる］
   変えない所：平面図で指で囲んで床を置く操作、カタログのデータ、見積の計算の決まり。
   持ち方：新築・増築＝今までと同じ床の記録 S.tatami（fk・tk388・pat888）。置き方は FL888.wholeAt（部屋ぜんぶ）・FL888.place（平面図で一部分）・
     KAKU3.fin.part3d（立体で一部分）。リフォーム＝部屋の仕上げ S.roomFin の rr（RR959）・t・tk388・pat888 */
(function(){
"use strict";
if (window.FP1162) return;
var $ = function(i){ return document.getElementById(i); };
function esc(t){ return String(t == null ? "" : t).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
function say(t){ try { toast(t); } catch(e){} }
function isRf(){ try { return S.mode === "rf"; } catch(e){ return false; } }
var HX = /^#[0-9a-f]{6}$/i;

/* ---------- 床の種類 ---------- */
var KIND = [["flComp", "複合", "複合フローリング"], ["flMuku", "無垢", "無垢フローリング（15mm）"], ["flMuku30", "無垢30", "無垢フローリング（30mm）"], ["flHerring", "ヘリンボーン", "ヘリンボーン"],
  ["flCF", "CF", "クッションフロア"], ["floorFin", "フロアタイル", "フロアタイル"], ["tatami", "畳", "畳"], ["flCarpet", "カーペット", "タイルカーペット"], ["flDoma", "土間", "土間"]];
var WOOD = ["flComp", "flSheet", "flMuku", "flMuku30", "flHerring"], CFT = ["flCF", "floorFin", "flCarpet"];
var CATK = { flComp: 1, flHerring: 1, floorFin: 1, flCF: 1 };   /* カタログの品番がある種類 */
var NOWN = { wood: "フローリング", tatami: "畳", cf: "CF・タイル", doma: "土間" };
function kNm(fk, full){ var q = KIND.filter(function(k){ return k[0] === fk; })[0]; if (q) return full ? q[2] : q[1];
  return ({ wcF: "トイレの床（CF）", ply: "合板（仕上げなし）", flSheet: "フローリング" })[fk] || (window.FL888 && FL888.nm ? FL888.nm(fk) : fk); }
function fam(fk){ return fk === "tatami" ? "tatami" : CFT.indexOf(fk) >= 0 ? "cf" : "wood"; }

/* ---------- 部屋 ---------- */
function rmNm(r){ try { return (typeof roomDispNm366 === "function" ? roomDispNm366(r) : "") || (typeof roomLbl === "function" ? roomLbl(r) : "") || r.label || "部屋"; } catch(e){ return (r && r.label) || "部屋"; } }
function shortNm(n){ return String(n || "").replace(/（.*?）|\(.*?\)/g, "").trim() || n; }
function roomOfPt(p){ try { return p ? roomAt(p[0], p[1]) : null; } catch(e){ return null; } }
function cidAt(x, y){ var q = null; try { q = roomAt(x, y); } catch(e){} return q ? q.cid : null; }
function rooms(){ try { return (roomsCalc().rooms || []).filter(function(q){ return q && q.p; }); } catch(e){ return []; } }
function finE(r){ try { return typeof roomFinOf === "function" ? roomFinOf(r) : null; } catch(e){ return null; } }
function zone(r){ try { return typeof roomZoneKind === "function" ? roomZoneKind(r) : null; } catch(e){ return null; } }
function nameKind(r){ var n = rmNm(r);   /* 立体（448 nameMat）と同じ、名前からの標準 */
  if (/浴/.test(n)) return "ub"; if (/トイレ|便所|WC/.test(n)) return "wcF"; if (/洗面|脱衣|サニタリー/.test(n)) return "flCF";
  if (/玄関|土間|ポーチ/.test(n)) return "flDoma"; if (/和|畳/.test(n)) return "tatami"; if (/収納|クローゼット|物入|押入|納戸|C$/.test(n)) return "ply"; return null; }

/* ---------- 新築・増築：床の記録 ---------- */
function recFk(o){ return o.fk || (/^fl:/.test(String(o.st || "")) ? String(o.st).slice(3) : "tatami"); }
function ar(o){ return Math.abs((o.x1 - o.x0) * (o.y1 - o.y0)); }
function recsIn(r, fk){   /* この部屋の床の記録（一部分・小上がり・置き床は入れない） */
  return (S.tatami || []).filter(function(o){
    if (!o || o.part || o.h) return false; var k = recFk(o); if (k === "flAge" || k === "flOki") return false; if (k === "flSheet") k = "flComp";
    if (fk && k !== fk) return false;
    return cidAt((o.x0 + o.x1) / 2, (o.y0 + o.y1) / 2) === r.cid; });
}
function zoState(r){
  var A = {}, fk = null, bv = 0, from = "rec";
  recsIn(r, null).forEach(function(o){ var k = recFk(o); if (k === "flSheet") k = "flComp"; A[k] = (A[k] || 0) + ar(o); });
  Object.keys(A).forEach(function(k){ if (A[k] > bv){ bv = A[k]; fk = k; } });
  if (!fk){ var e = finE(r); if (e && e.t) fk = e.t; }
  if (!fk){ fk = nameKind(r); from = "name"; }
  if (!fk){ fk = S.flType || "floorFin"; from = "base"; }
  if (fk === "flSheet") fk = "flComp";
  var T = {}, tk = "", tv = -1, pat = "";
  if (from === "rec") recsIn(r, fk).forEach(function(o){ var k = o.tk388 || ""; T[k] = (T[k] || 0) + ar(o); if (o.pat888) pat = o.pat888; });
  Object.keys(T).forEach(function(k){ if (T[k] > tv){ tv = T[k]; tk = k; } });
  return { fk: fk, tk: tk || null, pat: pat || null, from: from };
}

/* 部屋の床を替える（CAD-1162）。FL888.wholeAt（部屋タップと同じ道）は、部屋の外へはみ出した床の記録が1枚あると
   「置いた範囲」と見て守り、すき間にしか置かない（綾羅木の LDK で、押しても変わらなかった）。ここでは
   ・今の床（main）の記録だけを替える。一部分・小上がり・置き床・付随物の床（ec）・座上げ・ほかの種類の記録は残す
   ・この部屋だけの記録は、その場で種類を替える／ほかの部屋へはみ出した記録は、部屋の境（間仕切り・外壁の線）で切って、中だけ替える
   ・記録の無い所（すき間）は、部屋タップと同じ道で埋める（fill の時。色だけの時は埋めない） */
function cellsIn(R, r, o){
  var st = R.st, i0 = Math.max(0, Math.floor((o.x0 - R.b.x0) / st)), i1 = Math.min(R.NX - 1, Math.ceil((o.x1 - R.b.x0) / st) - 1),
      j0 = Math.max(0, Math.floor((o.y0 - R.b.y0) / st)), j1 = Math.min(R.NY - 1, Math.ceil((o.y1 - R.b.y0) / st) - 1), n = 0, k = 0, oth = 0, bb = null;
  for (var j = j0; j <= j1; j++) for (var i = i0; i <= i1; i++){ n++; var v = R.comp[j * R.NX + i];
    if (v === r.cid){ k++; var x = R.b.x0 + i * st, y = R.b.y0 + j * st; if (!bb) bb = { x0: x, y0: y, x1: x + st, y1: y + st }; else { bb.x0 = Math.min(bb.x0, x); bb.y0 = Math.min(bb.y0, y); bb.x1 = Math.max(bb.x1, x + st); bb.y1 = Math.max(bb.y1, y + st); } }
    else if (v != null && v >= 0) oth++; }
  return { n: n, k: k, oth: oth, bb: bb };
}
function snapLines(){ var xs = [], ys = [];
  try { (S.parts2D || []).filter(function(q){ return typeof pState !== "function" || pState(q) !== "remove"; }).forEach(function(q){ xs.push(q.x1, q.x2); ys.push(q.y1, q.y2); }); } catch(e){}
  try { pts().forEach(function(q){ xs.push(q[0]); ys.push(q[1]); }); } catch(e){}
  return { xs: xs, ys: ys }; }
function edge(v, oe, arr){ if (Math.abs(v - oe) < 150) return oe; var b = v, bd = 250; arr.forEach(function(a){ var d = Math.abs(a - v); if (d < bd){ bd = d; b = a; } }); return b; }
function same(k){ return k === "flSheet" ? "flComp" : k; }
function zoWhole(r, fk, spec, main, fill, del){   /* del＝消す（リフォームで、部屋の仕上げの方で決める時） */
  var R = null; try { R = roomsCalc(); } catch(e){} if (!R || !R.comp) return false;
  var L = S.tatami = S.tatami || [], out = [], n = 0, SN = null;
  var setK = function(o){ if (del){ o.__del61 = 1; n++; return; } if (same(recFk(o)) !== fk){ if (fk === "tatami"){ delete o.fk; o.st = "new"; } else { o.fk = fk; o.st = "fl:" + fk; } delete o.det; delete o.tk388; delete o.pat888; try { if (HB.__detNow141) HB.__detNow141(o); } catch(e){} } n++; };
  L.forEach(function(o){
    var k0 = o ? same(recFk(o)) : null;
    if (!o || o.part || o.h || o.ec || o.za || k0 !== main || k0 === "flAge" || k0 === "flOki"){ out.push(o); return; }
    var c = cellsIn(R, r, o);
    if (!c.k){ out.push(o); return; }
    if (c.oth <= Math.max(3, c.n * .01)){ setK(o); out.push(o); return; }   /* この部屋だけの記録 */
    if (!SN) SN = snapLines();
    var ins = { x0: Math.max(o.x0, edge(c.bb.x0, o.x0, SN.xs)), x1: Math.min(o.x1, edge(c.bb.x1, o.x1, SN.xs)), y0: Math.max(o.y0, edge(c.bb.y0, o.y0, SN.ys)), y1: Math.min(o.y1, edge(c.bb.y1, o.y1, SN.ys)) };
    if (ins.x1 - ins.x0 < 100 || ins.y1 - ins.y0 < 100 || typeof rectSub !== "function" || typeof cpRec141 !== "function"){ out.push(o); return; }
    var rest = rectSub(o, ins), inP = cpRec141(o, ins);
    if (o.cut781){ delete inP.cut781; rest.forEach(function(q){ delete q.cut781; }); }
    setK(inP); rest.forEach(function(q){ out.push(q); }); out.push(inP);   /* はみ出した記録：部屋の中だけ替える */
  });
  S.tatami = out.filter(function(o){ return !(o && o.__del61); });
  if (del){ try { if (typeof fixAssign === "function") fixAssign(); } catch(e){} return n > 0; }
  var none = !recsIn(r, fk).length;
  if (fill || none){   /* 記録の無い所を埋める */
    var tot = 0, cov = 0; (r.cells || []).forEach(function(k, q){ if (q % 2) return; tot++; var i = k % R.NX, j = (k - i) / R.NX, x = R.b.x0 + (i + .5) * R.st, y = R.b.y0 + (j + .5) * R.st;
      if (S.tatami.some(function(o){ return o && !o.h && x >= o.x0 && x <= o.x1 && y >= o.y0 && y <= o.y1; })) cov++; });
    if (tot - cov > Math.max(3, tot * .005) && window.HB && typeof HB.__ltSeg50 === "function"){
      var arm0 = HB.__floorArm, rp0 = HB.__roomPt433, t0 = window.toast, top = (typeof undoStack !== "undefined" && undoStack) ? undoStack.length : -1;
      try { HB.__roomPt433 = null; try { sel = null; } catch(e){} window.toast = function(){}; HB.__floorArm = fk; if (HB.__ltSeg50(r.p.slice())) n++; } catch(e){}
      HB.__floorArm = arm0; HB.__roomPt433 = rp0; window.toast = t0;
      try { if (top >= 0 && undoStack.length > top) undoStack.splice(top, undoStack.length - top); } catch(e){}   /* 戻すは1回で戻る */
    }
  }
  recsIn(r, fk).forEach(function(o){ if (spec) FL888.specRec(o, spec); else delete o.tk388; });
  try { if (typeof fixAssign === "function") fixAssign(); } catch(e){}
  return n > 0;
}

/* ---------- リフォーム：部屋の仕上げ（RR959） ---------- */
function rfState(r){
  var e = finE(r) || {}; if (e.auto) e = {};
  var rr = RR959.init(e), now = rr.now || "wood", P = RR959.plan(rr, r.area || 0);
  var work = now === "doma" ? ((!rr.aft || rr.aft === "none") ? "keep" : "make") : rr.ue ? "ue" : (rr.sel || Object.keys(rr.ones || {}).length) ? "re" : "none";
  var f0 = (rr.aft && rr.aft !== "none") ? rr.aft : (now === "doma" ? "wood" : now), fk = rr.aft === "tatami" ? "tatami" : (e.t || rr.ft || "");
  if (fk === "flSheet") fk = "flComp";
  if (!fk || fam(fk) !== f0){ var g = S.flType === "flSheet" ? "flComp" : (S.flType || ""); fk = f0 === "tatami" ? "tatami" : f0 === "cf" ? (CFT.indexOf(g) >= 0 ? g : "flCF") : (WOOD.indexOf(g) >= 0 ? g : "flComp"); }
  return { e: e, rr: rr, P: P, now: now, work: work, fk: fk, tk: e.tk388 || null, pat: e.pat888 || null };
}
function rfSet(r, o){   /* 部屋の仕上げを書く（roomFinSheet の setM と同じ持ち方） */
  var R = roomsCalc(), at = function(e){ if (!e || !e.p) return false; var i = Math.floor((e.p[0] - R.b.x0) / R.st), j = Math.floor((e.p[1] - R.b.y0) / R.st); return i >= 0 && j >= 0 && i < R.NX && j < R.NY && R.comp[j * R.NX + i] === r.cid; };
  var cur = Object.assign({}, finE(r) || {}); delete cur.p; delete cur.auto;
  Object.keys(o).forEach(function(k){ var v = o[k]; if (v) cur[k] = v; else delete cur[k]; });
  S.roomFin = (Array.isArray(S.roomFin) ? S.roomFin : []).filter(function(e){ return !at(e); });
  if (["f", "w", "c", "t", "cur", "wm", "cm", "cc", "mw", "manual", "ch", "sl", "rr", "wc", "cl"].some(function(k){ return cur[k]; })) S.roomFin.push(Object.assign({ p: r.p.slice() }, cur));
}
/* ch＝{work} か {fk, spec}。返り値＝知らせる文（無ければ ""） */
function rfApply(r, ch){
  var s = rfState(r), rr = s.rr, now = s.now, fk = ch.fk || s.fk, fm = fam(fk), work = ch.work || s.work, msg = "";
  if (ch.fk){ if (work === "none"){ work = "re"; msg = "「張り替え」にしました"; } if (work === "keep"){ work = "make"; msg = "土間の上に床を作ります"; } }
  if (now === "doma"){ rr.aft = work === "keep" ? "none" : fm; }
  else {
    if (work === "ue" && (fm === "tatami" || now === "tatami")){ work = "re"; msg = "畳は重ね張りできないので、張り替えにしました"; }
    rr.ones = {};
    if (work === "ue"){ rr.ue = true; rr.aft = fm; }
    else if (work === "re"){ rr.ue = false; if (!rr.sel) rr.sel = "fin"; rr.aft = fm; }
    else { rr.ue = false; rr.sel = null; }
  }
  if (fm !== "tatami") rr.ft = fk;
  var P = RR959.plan(rr, r.area || 0), o = { rr: rr, f: P.f, cur: RR959.NOW2CUR[now] || "" };
  if (fm !== "tatami") o.t = fk;
  if (ch.fk){ o.tk388 = (ch.spec && ch.spec.tk) || ""; o.pat888 = (ch.spec && ch.spec.pat) || ""; }
  rfSet(r, o);
  return msg;
}

/* ---------- 色（カタログの色を5つの色みに） ---------- */
var TONES = [["na", "ナチュラル"], ["md", "ミディアム"], ["dk", "ダーク"], ["wh", "ホワイト"], ["gy", "グレー"]];
function toneOf(hex){
  var r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
  var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, s = mx === mn ? 0 : l > .5 ? (mx - mn) / (2 - mx - mn) : (mx - mn) / (mx + mn);
  return (s < .14 && l < .78) ? "gy" : l >= .84 ? "wh" : l >= .68 ? "na" : l >= .45 ? "md" : "dk";
}
function toneNm(id){ var q = TONES.filter(function(t){ return t[0] === id; })[0]; return q ? q[1] : ""; }
function catList(fk){
  if (typeof TEIKA388 === "undefined") return [];
  return TEIKA388.filter(function(t){ if (!t || !HX.test(t.hex || "") || !(t.price > 0)) return false; var hb = String(t.name || "").indexOf("ヘリンボーン") >= 0;
    if (fk === "flHerring") return t.fk === "flComp" && hb; if (fk === "flComp") return t.fk === "flComp" && !hb; return t.fk === fk; });
}
function tkFits(tk, fk){ var e = null; try { e = tk && typeof tkEntry388 === "function" ? tkEntry388(tk) : null; } catch(x){} if (!e) return null;
  var hb = String(e.name || "").indexOf("ヘリンボーン") >= 0; return (e.fk === fk && fk !== "flComp") || (fk === "flComp" && e.fk === "flComp" && !hb) || (fk === "flHerring" && e.fk === "flComp" && hb) ? e : null; }
var COLC = {};
function colOpts(fk){
  if (COLC[fk] && COLC[fk].length > 1) return COLC[fk];
  var out = [{ id: "std", nm: "標準", sub: "品番おまかせ", hex: null, spec: null }];
  if (fk === "flCF" && window.FL888 && FL888.cfTones){ var std = FL888.cfStd ? FL888.cfStd() : null;
    out = FL888.cfTones().map(function(t){ return { id: t.id, nm: String(t.nm).replace(/色$/, "").replace("系", ""), sub: t.id === "lw" ? "標準" : "", hex: String(t.base).toLowerCase(), spec: { tk: std, pat: t.id + "|" + (t.id === "wh" || t.id === "gy" ? "stone" : "wood") } }; }); }
  else if (CATK[fk]){ var G = {}; catList(fk).forEach(function(t){ var k = toneOf(t.hex); if (!G[k] || t.price < G[k].price) G[k] = t; });
    TONES.forEach(function(q){ var t = G[q[0]]; if (t) out.push({ id: q[0], nm: q[1], sub: "", hex: t.hex.toLowerCase(), spec: { tk: t.id } }); }); }
  return (COLC[fk] = out);
}
function selCol(fk, tk, pat){   /* 今の色（色の並びの何番目か） */
  var L = colOpts(fk), id = "std";
  if (fk === "flCF") id = String(pat || "lw|").split("|")[0] || "lw";
  else { var e = tkFits(tk, fk); if (e && HX.test(e.hex || "")) id = toneOf(e.hex); }
  for (var i = 0; i < L.length; i++) if (L[i].id === id) return i;
  return fk === "flCF" ? 0 : -1;
}
function colTxt(fk, tk, pat){   /* 今の色の言い方 */
  if (fk === "flCF"){ var c = colOpts(fk)[Math.max(0, selCol(fk, tk, pat))]; return c ? c.nm : ""; }
  if (!CATK[fk]) return "標準";
  var e = tkFits(tk, fk); if (!e) return "標準（品番はおまかせ）";
  var nm = String(e.hb || e.name || ""); if (nm.length > 16) nm = nm.slice(0, 15) + "…";
  return (HX.test(e.hex || "") ? toneNm(toneOf(e.hex)) : "") + "（" + [e.maker, nm].filter(Boolean).join(" ") + "）";
}

/* ---------- 見本の絵（立体と同じ絵・同じ色の付け方） ---------- */
var BASE = {}, SWC = {};
function baseTex(fk){
  var c = BASE[fk]; if (c && (!c.wait || Date.now() - c.t < 4000)) return c.v;
  var v = null; try { v = window.RITTAI && RITTAI.floorTex ? RITTAI.floorTex(fk) : null; } catch(e){ v = null; }
  BASE[fk] = { v: v, wait: !v || v.wait, t: Date.now() }; return v;
}
function sw(fk, hex){
  var key = fk + "|" + (hex || ""), c = SWC[key], b = baseTex(fk);
  if (c && c.b === b) return c.u;
  var u = null;
  try { if (b && b.canvas){
    var src = b.canvas, n = src.width, span = fk === "tatami" ? 1900 : (fk === "flHerring" || fk === "flCarpet") ? 1100 : fk === "floorFin" ? 1300 : 900;
    var w = Math.max(8, Math.round(n * Math.min(1, span / (b.mm || 1000)))), px = 128, cv = document.createElement("canvas"); cv.width = cv.height = px;
    var g = cv.getContext("2d"); g.drawImage(src, 0, 0, w, w, 0, 0, px, px);
    if (hex && HX.test(hex)){ var id = g.getImageData(0, 0, px, px), d = id.data, sum = 0, i, m;
      for (i = 0; i < d.length; i += 4) sum += .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2];
      m = Math.max(1, sum / (d.length / 4)); var cr = parseInt(hex.slice(1, 3), 16), cg = parseInt(hex.slice(3, 5), 16), cb = parseInt(hex.slice(5, 7), 16);
      for (i = 0; i < d.length; i += 4){ var f = (.299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]) / m; f = 1 + (f - 1) * .8; d[i] = Math.min(255, cr * f); d[i + 1] = Math.min(255, cg * f); d[i + 2] = Math.min(255, cb * f); }
      g.putImageData(id, 0, 0); }
    u = cv.toDataURL("image/jpeg", .82); } } catch(e){ u = null; }
  SWC[key] = { u: u, b: b }; return u;
}
function tile(fk, hex, fallback){ var u = sw(fk, hex); return u ? "background-image:url(" + u + ")" : "background:" + (hex || fallback || "#D8C3A0"); }

/* ---------- 戻す・進む ----------
   部屋の仕上げ（S.roomFin）は、戻すの記録（undoSnap）に入っていない（今までの部屋の仕上げの画面も戻せない）。
   この画面で変えた時だけ、その時の部屋の仕上げを覚えておき、戻す・進むで一緒に戻す */
var RFU = new Map(), LSNAP = null;
function pushU(){
  try { pushUndo(); } catch(e){ return; }
  try { if (ST && ST.rf && typeof undoStack !== "undefined" && undoStack.length){ RFU.set(undoStack[undoStack.length - 1], JSON.stringify(S.roomFin || [])); if (RFU.size > 60) RFU.delete(RFU.keys().next().value); } } catch(e){}
}
(function(){ try {
  var s0 = window.undoSnap, r0 = window.undoRestore; if (typeof s0 !== "function" || typeof r0 !== "function" || r0.__fp61) return;
  window.undoSnap = function(){ var v = s0.apply(this, arguments); LSNAP = v; return v; };
  var w = function(u){
    var had = u != null && RFU.has(u), cur = had ? JSON.stringify(S.roomFin || []) : null, ls = LSNAP, ret = r0.apply(this, arguments);
    if (had) try { if (ls && ls !== u) RFU.set(ls, cur); S.roomFin = JSON.parse(RFU.get(u)); save(); drawPlan(); if (window.RITTAI && RITTAI.isOpen && RITTAI.isOpen() && RITTAI.sync) RITTAI.sync(); } catch(e){}
    return ret; };
  w.__fp61 = 1; window.undoRestore = w;
} catch(e){} })();

/* ---------- 見積の増減 ---------- */
var ET = 0;
function total(){ try { var C = calc(); return C && isFinite(C.mitsu) ? C.mitsu : null; } catch(e){ return null; } }
function yen(d){ var a = Math.abs(d || 0); if (a < 500) return "±0円"; return (d > 0 ? "＋" : "−") + (a >= 10000 ? (Math.round(a / 1000) / 10).toLocaleString("ja-JP") + "万円" : (Math.round(a / 100) * 100).toLocaleString("ja-JP") + "円"); }
function paintEst(){ var el = $("fp61es"); if (el && ST) el.innerHTML = "見積 " + (ST.base == null ? "…" : yen(ST.d * 1.1)) + "<small>税込</small>"; }   /* 歩く画面の見積の札（税込）とそろえる */
function est(){ clearTimeout(ET); ET = setTimeout(function(){ if (!ST) return; if (ST.base == null) ST.base = total(); var v = total(); if (v != null && ST.base != null) ST.d = v - ST.base; paintEst(); }, 450); }

/* ---------- 見た目 ---------- */
function css(){ if ($("fp1162css")) return; var s = document.createElement("style"); s.id = "fp1162css";
  var P = "#modal #mbox .fp61";
  s.textContent = [
    P + "{font-size:14px;color:#1F2937}",
    P + " .hd{display:flex;align-items:baseline;gap:8px;margin:0 0 2px}" + P + " .hd b{flex:1 1 auto;font-size:19px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    P + " .es{flex:0 0 auto;font-size:15px;font-weight:900;color:#2563B0;white-space:nowrap}" + P + " .es small{font-size:10.5px;font-weight:700;color:#5B6673;margin-left:3px}",
    P + " .now{font-size:13px;color:#4B5563;margin:0 0 4px;line-height:1.4}",
    P + " .lb{display:flex;align-items:baseline;gap:6px;font-size:13px;font-weight:800;margin:7px 0 4px;line-height:1.3}" + P + " .lb span{flex:0 0 auto;white-space:nowrap}" + P + " .lb small{font-weight:600;color:#5B6673}" + P + " .lb .r{margin-left:auto;font-size:11.5px}",
    P + " .ch{display:flex;gap:6px;flex-wrap:wrap}",
    P + " .ch button{flex:0 1 auto;min-width:0!important;min-height:36px!important;padding:0 13px!important;margin:0!important;width:auto!important;max-width:100%;border:1px solid #CBD2DA!important;border-radius:999px!important;background:#fff!important;color:#1F2937!important;font-size:14px!important;font-weight:800!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    P + " .ch button.on{border:2px solid #2563B0!important;background:#EAF1FC!important;color:#2563B0!important}",
    P + " .nt{font-size:11.5px;color:#5B6673;margin:5px 2px 0;line-height:1.4}" + P + " .nt.w{color:#B42318;font-weight:700}",
    P + " .hs{display:flex;gap:8px;overflow-x:auto;-webkit-overflow-scrolling:touch;padding:2px 2px 4px;scrollbar-width:none}" + P + " .hs::-webkit-scrollbar{display:none}",
    P + " .hs button{flex:0 0 62px;display:flex;flex-direction:column;align-items:center;gap:3px;padding:0!important;margin:0!important;min-width:0!important;min-height:0!important;width:auto!important;border:0!important;background:transparent!important;color:#1F2937!important;font-size:11.5px!important;font-weight:700!important;line-height:1.2;box-shadow:none!important;white-space:nowrap;letter-spacing:-.02em}",
    P + " .hs button i{display:block;width:56px;height:56px;box-sizing:border-box;border-radius:10px;border:2px solid #E3E6EA;background-size:cover;background-position:center}",
    P + " .hs button.on i{border:3px solid #2563B0;box-shadow:0 0 0 2px rgba(37,99,176,.15)}" + P + " .hs button.on{color:#2563B0!important;font-weight:900!important}",
    P + " .hs button small{display:block;font-size:10px;font-weight:700;color:#5B6673;min-height:12px}",
    P + " .dim{opacity:.55}",
    P + " .ft{display:flex;align-items:center;gap:8px;margin-top:8px;padding-top:8px;border-top:1px solid #E3E6EA}",
    P + " .ft .lk{flex:1 1 auto;min-width:0;display:flex;flex-wrap:wrap;gap:6px 14px}" + P + " .ft a{color:#2563B0;font-weight:800;font-size:14px;text-decoration:none;white-space:nowrap}",
    P + " .ok{flex:0 0 auto;min-height:46px!important;padding:0 20px!important;margin:0!important;width:auto!important;font-weight:800!important}"
  ].join("\n"); document.head.appendChild(s); }

/* ---------- 1画面 ---------- */
var ST = null;   /* {pt, name, ctx, cid, rf, scope:"room"|"sib"|"part", sibs:[{p,nm}], base, d} */
function stateOf(r){ return ST.rf ? rfState(r) : zoState(r); }
function sibsOf(r, s){
  var out = [];
  rooms().forEach(function(q){ if (q.cid === r.cid || zone(q) === "ub") return;
    var k = ST.rf ? rfState(q).now : zoState(q).fk;
    if (ST.rf ? k === s.now : (k === s.fk && k !== "ub")) out.push({ p: q.p.slice(), nm: rmNm(q) }); });
  return out;
}
function open(pt, name, opt){
  try {
    if (!window.FL888 || !Array.isArray(pt) || !isFinite(pt[0]) || !isFinite(pt[1])) return false;
    var r = roomOfPt(pt); if (!r || !r.p) return false;
    if (zone(r) === "ub" || nameKind(r) === "ub") return false;   /* ユニットバスは今まで通り */
    var rf = isRf(); if (rf && !window.RR959) return false;
    if (!rf && !(window.HB && typeof HB.__ltSeg50 === "function")) return false;
    opt = opt || {};
    ST = { pt: pt.slice(), name: name || rmNm(r), ctx: opt.ctx || "3d", cid: r.cid, rf: rf, scope: "room", sibs: [], base: null, d: 0 };
    ST.sibs = sibsOf(r, stateOf(r));
    css(); draw();
    setTimeout(function(){ if (ST && ST.base == null){ ST.base = total(); paintEst(); } }, 60);
    return true;
  } catch(e){ try { console.warn("[FP1162]", e); } catch(x){} return false; }
}
/* 立体から開いた時：画面の下半分はこの画面で隠れるので、少し下を向いて床を上に見せる。閉じたら元の向きに戻す */
var LK = null;
function look(){   /* 触った床の点が、この画面の上の見えている所の真ん中あたりに来る向き（下向き）にする。横の向きはそのまま */
  try { if (LK || !ST || ST.ctx !== "3d" || !window.RITTAI || !RITTAI.cam || (RITTAI.isOpen && !RITTAI.isOpen())) return;
    var c = RITTAI.cam({}); if (!c || !isFinite(c.pitch)) return;
    var cv = null, mb = $("mbox"); [].forEach.call(document.querySelectorAll("#rittaiRoot canvas"), function(q){ if (!cv || q.clientHeight > cv.clientHeight) cv = q; }); if (!cv || !mb) return;
    var a = cv.getBoundingClientRect(), b = mb.getBoundingClientRect(), bot = Math.min(b.top, a.bottom); if (bot - a.top < 40 || a.height < 100) return;
    var f = (bot - a.top) * .55 / a.height, fov = isFinite(c.fov) && c.fov > 20 ? c.fov : 70, up = Math.atan((1 - 2 * f) * Math.tan(fov * Math.PI / 360)) * 180 / Math.PI;
    var d = Math.max(400, Math.hypot(ST.pt[0] - c.x, ST.pt[1] - c.y)), e = -Math.atan((c.h > 300 ? c.h : 1500) / d) * 180 / Math.PI, p = Math.max(-72, Math.min(-20, e - up));
    if (p >= c.pitch - 2) return;   /* もう見えている */
    var c2 = RITTAI.cam({ pitch: p }); LK = { p0: c.pitch, p1: c2 ? c2.pitch : p };
    var tm = setInterval(function(){ var m = $("modal"); if (m && !m.hidden && $("fp61")) return; clearInterval(tm); var L = LK; LK = null;
      try { var c3 = RITTAI.cam({}); if (L && c3 && Math.abs(c3.pitch - L.p1) < .5) RITTAI.cam({ pitch: L.p0 }); } catch(e){} }, 400);   /* 閉じたら元の向き（自分で向きを変えていたら、戻さない） */
  } catch(e){}
}
function draw(){
  var r = roomOfPt(ST.pt); if (!r){ $("modal").hidden = true; return; }
  var s = stateOf(r), fk = s.fk, rf = ST.rf, sc = ST.scope, i;
  var off = rf && (s.work === "none" || s.work === "keep");   /* 工事なし：色・種類はうすく（押すと張り替えになる） */
  var h = '<div class="fp61" id="fp61"><div class="hd"><b>' + esc(ST.name) + 'の床</b><span class="es" id="fp61es"></span></div>';
  /* ② 今 */
  if (rf){
    var tn = fam(fk) === "tatami" ? "" : fk === "flCF" ? colTxt(fk, s.tk, s.pat) : (function(){ var e = tkFits(s.tk, fk); return e && HX.test(e.hex || "") ? toneNm(toneOf(e.hex)) : "標準"; })();
    var to = s.work === "none" ? "工事なし" : s.work === "keep" ? "土間のまま" : (s.work === "ue" ? "重ね張り：" : s.work === "make" ? "床を作る：" : "張り替え：") + kNm(fk, true) + (tn ? " " + tn : "");
    h += '<div class="now">今の床：' + esc(NOWN[s.now] || "") + "　→　" + esc(to) + "</div>";
  } else h += '<div class="now">今：' + esc(kNm(fk, true)) + "　" + esc(s.from === "rec" ? colTxt(fk, s.tk, s.pat) : "（標準の床）") + "</div>";
  /* ③ どこまで */
  var sib = ST.sibs || [], sibL = sib.length ? (sib.length <= 2 ? sib.map(function(q){ return shortNm(q.nm); }).join("・") + "も" : "同じ床の" + (sib.length + 1) + "部屋") : "";
  h += '<div class="lb"><span>どこまで</span></div><div class="ch">' +
    '<button type="button" data-k="sc" data-v="room" class="' + (sc === "room" ? "on" : "") + '">この部屋</button>' +
    (sib.length ? '<button type="button" data-k="sc" data-v="sib" class="' + (sc === "sib" ? "on" : "") + '">' + esc(sibL) + "</button>" : "") +
    '<button type="button" data-k="sc" data-v="part" class="' + (sc === "part" ? "on" : "") + '">一部分だけ</button></div>';
  if (sc === "sib") h += '<div class="nt">' + esc([ST.name].concat(sib.map(function(q){ return q.nm; })).join("・")) + " を同じ床にします" + (rf ? "（今" + esc(NOWN[s.now] || "") + "の部屋）" : "") + "</div>";
  if (sc === "part") h += '<div class="nt">色か種類を押すと、' + (ST.ctx === "3d" ? "立体で範囲を決めます（起点を押して、指で引っぱる）" : "平面図で置きます（部屋をタップ＝ぜんぶ／指で囲む＝その所だけ）") + "</div>";
  /* ④ 工事（リフォーム） */
  if (rf){
    var W = s.now === "doma" ? [["make", "床を作る"], ["keep", "土間のまま"]] : s.now === "tatami" ? [["re", "張り替え"], ["none", "工事なし"]] : [["re", "張り替え"], ["ue", "重ね張り"], ["none", "工事なし"]];
    var px = s.P && s.P.txt ? String(s.P.txt) : "", kn = kNm(fk, true);
    if (fam(fk) === "cf") px = px.replace("CF・タイル", kn).replace(/＋CF$/, "＋" + kn); else if (fam(fk) === "wood" && fk !== "flComp") px = px.replace(/＋フローリング$/, "＋" + kn);   /* 種類の名前で言う */
    h += '<div class="lb"><span>工事</span><small>' + esc(!off && px ? px + "（約" + (Math.round((r.area || 0) * 10) / 10) + "㎡）" : s.now === "tatami" ? "（畳をあげて替える）" : s.now === "doma" ? "" : "（重ね張り＝今の床の上に張る）") + '</small></div><div class="ch">' + W.map(function(w){ return '<button type="button" data-k="wk" data-v="' + w[0] + '" class="' + (s.work === w[0] ? "on" : "") + '">' + w[1] + "</button>"; }).join("") + "</div>";
    if (!off && s.P && s.P.warn) h += '<div class="nt w">' + esc(s.P.warn) + "</div>";
  }
  /* ⑤ 色 */
  var L = colOpts(fk), cs = selCol(fk, s.tk, s.pat), one = L.length < 2;
  h += '<div class="lb"><span>色</span><small>' + (one ? "（この床は標準の1つだけ）" : "（押すと、すぐ" + (ST.ctx === "3d" ? "上の立体" : "図") + "が変わる）") + '</small></div><div class="hs' + (off ? " dim" : "") + '">' +
    L.map(function(c, k){ return '<button type="button" data-k="col" data-v="' + k + '" class="' + (k === cs ? "on" : "") + '"><i style="' + tile(fk, c.hex) + '"></i>' + esc(c.nm) + "<small>" + esc(c.sub || "") + "</small></button>"; }).join("") + "</div>";
  /* ⑥ ほかの床 */
  var K = KIND.filter(function(k){ return !(rf && k[0] === "flDoma"); });
  h += '<div class="lb"><span>ほかの床</span><small class="r">横にすべらせる ›</small></div><div class="hs' + (off ? " dim" : "") + '">' +
    K.map(function(k){ return '<button type="button" data-k="kind" data-v="' + k[0] + '" class="' + (k[0] === fk ? "on" : "") + '"><i style="' + tile(k[0], null) + '"></i>' + esc(k[1]) + "<small></small></button>"; }).join("") + "</div>";
  /* ⑦ 下 */
  var links = (CATK[fk] && FL888.pickFk ? '<a href="#" data-k="cat">品番まで選ぶ ›</a>' : "") + (rf && typeof roomFinSheet === "function" ? '<a href="#" data-k="kouji">下地から・詳しく ›</a>' : "");
  h += '<div class="ft"><div class="lk">' + links + '</div><button type="button" class="btn ok" data-k="ok">閉じる</button></div></div>';
  $("mbox").innerHTML = h; $("modal").hidden = false; paintEst();
  $("mbox").querySelectorAll("#fp61 [data-k]").forEach(function(b){ b.onclick = function(ev){ if (ev && ev.preventDefault) ev.preventDefault(); act(b.getAttribute("data-k"), b.getAttribute("data-v")); }; });
  var on = $("mbox").querySelectorAll("#fp61 .hs button.on");   /* 選んでいる物が見える所まで横にすべらせる */
  for (i = 0; i < on.length; i++) try { var p = on[i].parentNode, x = on[i].offsetLeft - p.offsetLeft; if (x + on[i].offsetWidth > p.clientWidth - 8) p.scrollLeft = Math.max(0, x - 62); } catch(e){}   /* 見えていない時だけ */
  look();
}
function after(){
  try { save(); } catch(e){} try { if (typeof drawPlan === "function") drawPlan(); } catch(e){} try { if (typeof drawRoom === "function") drawRoom(); } catch(e){}
  try { if (typeof drawSpec === "function") drawSpec(); } catch(e){} try { if (window.RITTAI && RITTAI.sync) RITTAI.sync(); } catch(e){}
}
function targets(r){
  var T = [r];
  if (ST.scope === "sib") (ST.sibs || []).forEach(function(q){ var rq = roomOfPt(q.p); if (rq && T.every(function(t){ return t.cid !== rq.cid; })) T.push(rq); });
  return T;
}
function part(fk, spec){
  var nm = kNm(fk, true); $("modal").hidden = true;
  if (ST.ctx === "3d" && window.KAKU3 && KAKU3.fin && KAKU3.fin.part3d){ KAKU3.fin.part3d(ST.pt.slice(), fk, nm, spec); return; }
  if (FL888.place) FL888.place({ fk: fk }, spec);
}
/* 色・種類を決めた：same＝今と同じ種類で色だけ */
function apply(r, fk, spec, same){
  if (ST.scope === "part"){ part(fk, spec); return; }
  var T = targets(r), msg = "", n = 0;
  if (ST.rf){ pushU();
    T.forEach(function(q){ var m = rfApply(q, { fk: fk, spec: spec }); if (m) msg = m; n++;
      var z = zoState(q); if (z.from === "rec") zoWhole(q, null, null, z.fk, false, true); });   /* 部屋タップで置いた床の記録（一部分でない物）は、部屋の仕上げに任せる（立体・見積が二重にならない） */
    after(); }
  else {
    pushU();
    T.forEach(function(q){ if (zoWhole(q, fk, spec, zoState(q).fk, !same)) n++; });   /* same＝色だけ（すき間は埋めない） */
    after();
    if (!n) msg = "この部屋には置けませんでした";
    else if (T.length > 1) msg = n + "部屋の床を" + kNm(fk, true) + "にしました（戻すで戻せます）";
  }
  if ($("fp61")) draw();   /* 土間の時は、土間の高さを聞く画面に替わっている（その時は出し直さない） */
  est(); if (msg) say(msg);
}
function defSpec(fk){ return (fk === "flCF" && FL888.cfStd) ? { tk: FL888.cfStd(), pat: "lw|wood" } : null; }
function act(k, v){
  var r = roomOfPt(ST.pt); if (!r){ $("modal").hidden = true; return; }
  if (k === "ok"){ $("modal").hidden = true; return; }
  if (k === "sc"){ ST.scope = v; draw(); return; }
  var s = stateOf(r);
  if (k === "wk"){ var T = targets(r), m = ""; pushU(); T.forEach(function(q){ var mm = rfApply(q, { work: v }); if (mm) m = mm; }); after(); draw(); est(); if (m) say(m); return; }
  if (k === "col"){ var c = colOpts(s.fk)[+v]; if (!c) return; apply(r, s.fk, c.spec, true); return; }
  if (k === "kind"){ if (v === s.fk && ST.scope !== "part" && !(ST.rf && (s.work === "none" || s.work === "keep"))){ say("今の床です。色は上の段で選べます"); return; } apply(r, v, defSpec(v), v === s.fk); return; }
  if (k === "cat"){ var keep = ST;
    FL888.pickFk(s.fk, function(d, spec){ ST = keep; var r2 = roomOfPt(ST.pt); if (!r2 || !d) return; css(); if (ST.scope === "part"){ part(d.fk, spec); return; } draw(); apply(r2, d.fk, spec, d.fk === s.fk); });
    return; }
  if (k === "kouji"){ $("modal").hidden = true; roomFinSheet(r); return; }
}

window.FP1162 = { open: open, state: function(){ if (!ST) return null; var r = roomOfPt(ST.pt); return r ? { ctx: ST.ctx, scope: ST.scope, sibs: (ST.sibs || []).map(function(q){ return q.nm; }), now: stateOf(r), d: ST.d, base: ST.base } : null; },
  toneOf: toneOf, colOpts: colOpts };
})();
