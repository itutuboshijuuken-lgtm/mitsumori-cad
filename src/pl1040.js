// @block pl1040
/* ===== CAD-1039（翔伍 12/09「リフォームの便利な機能」・引き継ぎ 2-7 松竹梅の3案）=====
   見積の画面の［🎋 3案で比べる］：今の選び＝竹。松＝カタログで選んだ品を1つ上のグレード、梅＝1つ下（同じ種類・同じ開き方の中で。図面は1つのまま）
   ・入れ替える物：建具・窓（S.sashes の cat705）、設備（S.extras の cat705）、床の商品（tk388：仕様の床・部屋の床）
     建具・設備はカタログの tags.grade（普及・中級・高級）。同じメーカーを先に探し、無ければほかのメーカー。大きさ・色は今の選びにできるだけ合わせる
     床は同じ種類（fk）・同じメーカーの中で定価が1段上／下の品（1.15倍以上ちがう物）
   ・3つの合計（税込）を横に並べ、押すと何が替わるかの一覧。［この案にする］で図面の品を入れ替える（竹の選びは S.plan1040.take に控え、［竹に戻す］で戻せる）
   ・［お客さんに送る文をコピー］で3案の文
   ・見積の計算はそのまま使う（S を入れ替えた写しで calc を回すだけ。二重に数えない） */
(function(){
"use strict";
if (window.PL1040) return;
var GR = ["普及", "中級", "高級"];
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
function fm(n){ try { return fmt(Math.round(n)); } catch(e){ return String(Math.round(n)); } }
function clone(o){ return JSON.parse(JSON.stringify(o)); }
function H(){ return window.CAT705 && CAT705.h849; }
function nmE(e){ return String(e.seriesName || e.series || ""); }
function line(e){ var n = nmE(e), m = n.match(/^(\S+)\s+/); return m ? m[1] : n; }
function kindK(e){ var n = nmE(e); return e.group + "|" + (/引戸|引違い|片引/.test(n) ? "引" : /上げ下げ/.test(n) ? "上下" : /すべり/.test(n) ? "滑" : /FIX/.test(n) ? "FIX" : /テラス/.test(n) ? "テラス" : "") + "|" + (/シャッター/.test(n) ? "sh" : /雨戸/.test(n) ? "am" : /面格子/.test(n) ? "kg" : ""); }
function gi(e){ var g = e && e.tags && e.tags.grade; var i = GR.indexOf(g); return i < 0 ? 1 : i; }
function digits(s){ var m = String(s || "").match(/\d{3,4}/g); return m ? m.map(Number) : []; }
/* 今の選び sel を、別のファイル d2 に合わせる（同じ id → 同じ名前 → 大きさは数字が近い物） */
function mapSel(d1, sel, d2){
  var out = {};
  (d2.pick || []).forEach(function(p2){
    var k = p2.id, v = sel[k], vs = p2.values || []; if (v == null) return;
    if (vs.some(function(x){ return x.id === v; })){ out[k] = v; return; }
    var p1 = (d1.pick || []).filter(function(x){ return x.id === k; })[0], v1 = p1 && (p1.values || []).filter(function(x){ return x.id === v; })[0]; if (!v1) return;
    var same = vs.filter(function(x){ return x.name === v1.name; })[0]; if (same){ out[k] = same.id; return; }
    if (/size/i.test(k)){ var a = digits(v1.name); if (!a.length) return; var best = null, bd = 1e9; vs.forEach(function(x){ var b = digits(x.name); if (!b.length) return; var d = Math.abs(b[0] - a[0]) + (a[1] && b[1] ? Math.abs(b[1] - a[1]) : 0); if (d < bd){ bd = d; best = x; } }); if (best && bd <= 120) out[k] = best.id; }
  });
  return out;
}
function priceOf(d, ent, sel){
  var h = H(), ad = {}; (d.adds || []).forEach(function(a){ ad[a.id] = h.addDefault(a); });
  var s2 = Object.assign({}, sel); h.fix(d, s2); var T = h.total(d, s2, ad); if (!T || !(T.teika > 0)) return null;
  var pv = function(id){ var p = (d.pick || []).filter(function(x){ return x.id === id; })[0]; return p && (p.values || []).filter(function(v){ return v.id === s2[id]; })[0]; };
  var dz = pv("design"), cl = pv("color");
  return {teika: T.teika, sel: s2, adds: ad, label: h.label(d, ent, s2, ad), maker: h.mkName(d.maker), file: ent.file, grp: ent.group || "", year: d.year || "", src: d.src || "", hinban: (T.row && T.row.hinban) || "", shape: (dz && dz.shape) || "", colorName: (cl && cl.name) || "", colorHex: (cl && cl.hex) || ""};
}
/* 1つの品の、1つ上（dir=1）／下（dir=-1）の候補 */
function alt(cur, dir){
  var h = H(); if (!h || !cur || !cur.file) return Promise.resolve(null);
  return CAT705.loadIndex().then(function(idx){
    var me = idx.filter(function(e){ return e.file === cur.file; })[0]; if (!me) return null;
    var want = gi(me) + dir; if (want < 0 || want > 2) return null;
    var K = kindK(me), C = idx.filter(function(e){ return e.file !== me.file && e.group === me.group && kindK(e) === K && gi(e) === want && line(e) !== line(me); });
    C.sort(function(a, b){ return (a.maker === me.maker ? 0 : 1) - (b.maker === me.maker ? 0 : 1); });
    if (!C.length) return null;
    return CAT705.loadFile(me.file).then(function(d1){
      var tryI = function(i){ if (i >= Math.min(C.length, 4)) return null; var e = C[i];
        return CAT705.loadFile(e.file).then(function(d2){ var p = priceOf(d2, e, mapSel(d1, cur.sel || {}, d2)); return p && (dir > 0 ? p.teika > cur.teika : p.teika < cur.teika) ? p : tryI(i + 1); }, function(){ return tryI(i + 1); }); };
      return tryI(0);
    });
  }, function(){ return null; });
}
function flAlt(id, dir){
  if (typeof tkEntry388 !== "function" || typeof TEIKA388 === "undefined") return null; var c = tkEntry388(id); if (!c || !(c.price > 0)) return null;
  var L = TEIKA388.filter(function(t){ return t && t.id !== c.id && (t.fk || "flComp") === (c.fk || "flComp") && t.price > 0; }), mk = L.filter(function(t){ return t.maker === c.maker; }); if (mk.length) L = mk;
  if (dir > 0){ L = L.filter(function(t){ return t.price >= c.price * 1.15; }).sort(function(a, b){ return a.price - b.price; }); }
  else { L = L.filter(function(t){ return t.price <= c.price / 1.15; }).sort(function(a, b){ return b.price - a.price; }); }
  return L[0] || null;
}
/* 竹（今）の品の一覧 */
function items(){
  var A = [];
  (S.sashes || []).forEach(function(s, i){ if (s.cat705 && s.cat705.file && s.cat705.teika > 0) A.push({t: "sa", i: i, cur: s.cat705, nm: (s.cat || "建具") + (i + 1)}); });
  (S.extras || []).forEach(function(e, i){ if (e.cat705 && e.cat705.file && e.cat705.teika > 0){ var n = ""; try { n = EXT[e.k].n.replace(/（.*）/, ""); } catch(x){} A.push({t: "ex", i: i, cur: e.cat705, nm: n || "設備"}); } });
  var fl = {}; (S.tatami || []).forEach(function(r){ if (r && r.tk388) fl[r.tk388] = 1; }); Object.keys(S.tk959 || {}).forEach(function(k){ if (S.tk959[k]) fl[S.tk959[k]] = 1; }); if (S.tk388) fl[S.tk388] = 1;
  Object.keys(fl).forEach(function(id){ var c = typeof tkEntry388 === "function" ? tkEntry388(id) : null; if (c) A.push({t: "fl", id: id, cur: c, nm: "床"}); });
  return A;
}
function applyTo(s, plan){   /* s＝S（の写し）に入れ替えを書く */
  plan.forEach(function(x){
    if (x.t === "sa" && s.sashes[x.i]){ var o = s.sashes[x.i].cat705 || {}; s.sashes[x.i].cat705 = Object.assign({}, o, x.to); }
    else if (x.t === "ex" && s.extras[x.i]){ var o2 = s.extras[x.i].cat705 || {}; s.extras[x.i].cat705 = Object.assign({}, o2, x.to); }
    else if (x.t === "fl"){ (s.tatami || []).forEach(function(r){ if (r && r.tk388 === x.id) r.tk388 = x.to.id; }); Object.keys(s.tk959 || {}).forEach(function(k){ if (s.tk959[k] === x.id) s.tk959[k] = x.to.id; }); if (s.tk388 === x.id) s.tk388 = x.to.id; }
  });
}
function total(plan){ var S0 = S, sv = window.save, r = null; try { var s = clone(S0); applyTo(s, plan); window.save = function(){}; S = s; var C = calc(); r = C && C.mitsu > 0 ? Math.round(C.mitsu) : null; } catch(e){ r = null; } finally { S = S0; window.save = sv; } return r; }   /* 写しで計算する間は保存しない */
function build(){
  var A = items(), jobs = [];
  A.forEach(function(it){ [1, -1].forEach(function(dir){
    if (it.t === "fl"){ var f = flAlt(it.id, dir); jobs.push(Promise.resolve(f ? {it: it, dir: dir, x: {t: "fl", id: it.id, to: f, from: it.cur, nm: it.nm, d: (f.price - it.cur.price)}} : null)); }
    else jobs.push(alt(it.cur, dir).then(function(p){ return p ? {it: it, dir: dir, x: {t: it.t, i: it.i, to: p, from: it.cur, nm: it.nm, d: p.teika - it.cur.teika}} : null; }, function(){ return null; }));
  }); });
  return Promise.all(jobs).then(function(R){ var P = {matsu: [], ume: []}; R.forEach(function(r){ if (r) P[r.dir > 0 ? "matsu" : "ume"].push(r.x); }); P.n = A.length; return P; });
}
var box = null, last = null;
function close(){ if (box){ box.remove(); box = null; } }
function nmOf(x){ return x.t === "fl" ? (x.to.maker + " " + x.to.name) : x.to.label; }
function fromNm(x){ return x.t === "fl" ? (x.from.maker + " " + x.from.name) : x.from.label; }
function open(){
  close(); box = document.createElement("div"); box.id = "pl1040box"; document.body.appendChild(box);
  box.innerHTML = '<div class="in"><div class="hd"><b>🎋 3案で比べる</b><button type="button" data-x>✕</button></div><div class="sub">カタログで選んだ品のグレードを上げ下げした3案を作っています…</div></div>';
  box.querySelector("[data-x]").onclick = close;
  if (!H()){ box.querySelector(".sub").textContent = "カタログを読み込めませんでした"; return; }
  build().then(function(P){ last = P; var tk = total([]), tm = total(P.matsu), tu = total(P.ume); draw(P, {take: tk, matsu: tm, ume: tu}); }, function(){ if (box) box.querySelector(".sub").textContent = "3案を作れませんでした"; });
}
var sel = "take";
function draw(P, T){
  if (!box) return; var tx = function(v){ return v ? fm(v * 1.1) + "円" : "—"; };
  var col = function(k, n, t, sub){ var d = t && T.take ? t - T.take : 0; return '<button type="button" data-p="' + k + '" class="pc' + (sel === k ? " on" : "") + '"><span class="pn">' + n + '</span><span class="pt">' + tx(t) + '</span><span class="pd">' + (k === "take" ? "今の選び" : d ? (d > 0 ? "＋" : "−") + fm(Math.abs(d * 1.1)) + "円" : "変わらず") + "</span><span class='ps'>" + sub + "</span></button>"; };
  var L = sel === "matsu" ? P.matsu : sel === "ume" ? P.ume : [];
  var h = '<div class="in"><div class="hd"><b>🎋 3案で比べる</b><button type="button" data-x>✕</button></div>'
    + '<div class="sub">今の選び＝竹。カタログで選んだ品（' + P.n + 'つ）のグレードを上げた松・下げた梅。図面は同じです（金額は税込）</div>'
    + '<div class="cols">' + col("ume", "梅", T.ume, P.ume.length + "つ替わる") + col("take", "竹", T.take, "") + col("matsu", "松", T.matsu, P.matsu.length + "つ替わる") + "</div>"
    + '<div class="ls">' + (sel === "take" ? '<div class="hint">梅か松を押すと、何が替わるかが出ます</div>' : L.length ? L.map(function(x){ return '<div class="it"><div class="n">' + esc(x.nm) + '<span class="q">' + (x.d > 0 ? "＋" : "−") + fm(Math.abs(x.d)) + (x.t === "fl" ? "円/㎡" : "円") + '（定価）</span></div><div class="s">' + esc(fromNm(x)) + "<br>→ <b>" + esc(nmOf(x)) + "</b></div></div>"; }).join("") : '<div class="hint">' + (P.n ? "1つ" + (sel === "matsu" ? "上" : "下") + "のグレードの品がカタログにありません" : "カタログから選んだ品がまだありません（建具・窓・設備・床をカタログで選ぶと3案が作れます）") + "</div>") + "</div>"
    + '<div class="ft">' + (sel !== "take" && L.length ? '<button type="button" data-ap class="pri">この案にする（' + (sel === "matsu" ? "松" : "梅") + "）</button>" : "") + (S.plan1040 && S.plan1040.take ? '<button type="button" data-bk>竹（元の選び）に戻す</button>' : "") + '<button type="button" data-cp>お客さんに送る文をコピー</button></div></div>';
  box.innerHTML = h;
  box.onclick = function(e){ var b = e.target.closest("button"); if (!b) return;
    if (b.hasAttribute("data-x")) close();
    else if (b.dataset.p){ sel = b.dataset.p; draw(P, T); }
    else if (b.hasAttribute("data-ap")) apply(sel === "matsu" ? P.matsu : P.ume);
    else if (b.hasAttribute("data-bk")) back();
    else if (b.hasAttribute("data-cp")) copy(P, T); };
}
function snapTake(){ var t = {sa: {}, ex: {}, tatami: {}, tk959: clone(S.tk959 || {}), tk388: S.tk388 || null};
  (S.sashes || []).forEach(function(s, i){ if (s.cat705) t.sa[i] = clone(s.cat705); }); (S.extras || []).forEach(function(e, i){ if (e.cat705) t.ex[i] = clone(e.cat705); }); (S.tatami || []).forEach(function(r, i){ if (r && r.tk388) t.tatami[i] = r.tk388; }); return t; }
function apply(L){
  if (!L.length) return; try { pushUndo(); } catch(e){}
  if (!S.plan1040 || !S.plan1040.take) S.plan1040 = {take: snapTake()};
  applyTo(S, L); try { save(); } catch(e){} try { drawPlan(); } catch(e){} try { if (window.RITTAI && RITTAI.sync) RITTAI.sync(); } catch(e){}
  try { toast((sel === "matsu" ? "松" : "梅") + "の案にしました（" + L.length + "つ入れ替え）。［竹に戻す］で戻せます"); } catch(e){}
  close(); try { if (window.EST721 && EST721.isOpen()) EST721.open(); } catch(e){}
}
function back(){
  var t = S.plan1040 && S.plan1040.take; if (!t) return; try { pushUndo(); } catch(e){}
  Object.keys(t.sa).forEach(function(i){ if (S.sashes[i]) S.sashes[i].cat705 = t.sa[i]; }); Object.keys(t.ex).forEach(function(i){ if (S.extras[i]) S.extras[i].cat705 = t.ex[i]; });
  Object.keys(t.tatami).forEach(function(i){ if (S.tatami[i]) S.tatami[i].tk388 = t.tatami[i]; }); S.tk959 = t.tk959; if (t.tk388) S.tk388 = t.tk388; else delete S.tk388;
  delete S.plan1040; try { save(); } catch(e){} try { drawPlan(); } catch(e){} try { toast("竹（元の選び）に戻しました"); } catch(e){}
  close(); try { if (window.EST721 && EST721.isOpen()) EST721.open(); } catch(e){}
}
function copy(P, T){
  var g = ""; try { g = S.genba || ""; } catch(e){}
  var t = "【" + (g ? g + " " : "") + "お見積り 3つの案】\n\n"
    + "梅（お手頃）　" + (T.ume ? fm(T.ume * 1.1) + "円（税込）" : "—") + "\n竹（標準）　" + (T.take ? fm(T.take * 1.1) + "円（税込）" : "—") + "\n松（こだわり）　" + (T.matsu ? fm(T.matsu * 1.1) + "円（税込）" : "—") + "\n";
  [["松", P.matsu], ["梅", P.ume]].forEach(function(z){ if (!z[1].length) return; t += "\n■ " + z[0] + "で替わる物\n"; z[1].forEach(function(x){ t += "・" + x.nm + "：" + nmOf(x) + "\n"; }); });
  t += "\n※工事の内容（図面）は3案とも同じです。";
  var ok = function(){ try { toast("3案の文をコピーしました。LINEに貼ってください"); } catch(e){} };
  try { navigator.clipboard.writeText(t).then(ok, function(){ prompt("コピーしてください", t); }); } catch(e){ prompt("コピーしてください", t); }
}
(function(){ if (document.getElementById("pl1040css")) return; var c = document.createElement("style"); c.id = "pl1040css";
  c.textContent = "#pl1040box{position:fixed;inset:0;z-index:2147483400;background:rgba(15,23,42,.45);display:flex;align-items:flex-end;justify-content:center}#pl1040box .in{background:#fff;width:100%;max-width:560px;max-height:92vh;border-radius:16px 16px 0 0;display:flex;flex-direction:column;padding:12px 14px calc(12px + env(safe-area-inset-bottom))}"
    + "#pl1040box .hd{display:flex;align-items:center;font-size:17px}#pl1040box .hd b{flex:1}#pl1040box .hd button{border:0;background:#f1f5f9;border-radius:10px;width:40px;height:40px;font-size:18px}#pl1040box .sub{font-size:12px;color:#6b7280;margin:4px 0 8px}"
    + "#pl1040box .cols{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}#pl1040box .pc{border:1.5px solid #d5dde8;background:#fff;border-radius:12px;padding:8px 4px;font:inherit;display:flex;flex-direction:column;align-items:center;gap:2px;color:#18202a}#pl1040box .pc.on{border-color:#1F6FB5;background:#E6EFFA}#pl1040box .pn{font-size:18px;font-weight:900}#pl1040box .pt{font-size:14px;font-weight:800}#pl1040box .pd{font-size:11.5px;font-weight:700;color:#6b7280}#pl1040box .ps{font-size:10.5px;color:#9ca3af}"
    + "#pl1040box .ls{overflow:auto;margin-top:8px;flex:1;min-height:80px}#pl1040box .it{padding:7px 4px;border-bottom:1px solid #f1f5f9}#pl1040box .it .n{font-size:14px;font-weight:800;display:flex;gap:8px}#pl1040box .it .q{margin-left:auto;font-size:12px;color:#1f2937;white-space:nowrap}#pl1040box .it .s{font-size:12px;color:#4b5563;margin-top:2px;line-height:1.5}#pl1040box .hint{font-size:12.5px;color:#6b7280;padding:10px 2px}"
    + "#pl1040box .ft{display:flex;flex-direction:column;gap:6px;margin-top:8px}#pl1040box .ft button{min-height:46px;border-radius:11px;border:1.5px solid #d5dde8;background:#fff;font:inherit;font-weight:800;font-size:14px}#pl1040box .ft button.pri{background:#1f2937;border-color:#1f2937;color:#fff}";
  document.head.appendChild(c); })();
window.PL1040 = {open: open, close: close, build: build, total: total, items: items};
})();
