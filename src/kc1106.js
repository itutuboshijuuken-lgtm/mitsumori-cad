// @block kc1106
/* ===== CAD-1106（翔伍 12/14）：部屋の帯の［壁］［天井］＝「1画面で決める」（お客さんでも迷わない形）=====
   ① 上に「LDKの壁」と［張り替える｜そのまま］（リフォームだけ。色を押すと自動で「張り替える」）
   ② 色を押すだけで決まる（標準のクロス・追加なし）：壁＝やわらかい白／真っ白／明るいグレー／ベージュ、天井＝真っ白／やわらかい白。
      品番はアプリが選ぶ（おまかせ＝データの tone と std）。押すと上の立体の見本と、立体（入室）の壁がその場で変わる
   ③ ほかの色・柄（たたんでおく）：壁＝クロスの look（木目・石タイル・柄・濃い色）ごとに pop の上位6つ＋もっと見る。
      天井＝木目・板張り（カタログの天井材・羽目板）
   ④ あると安心：func（汚れ・キズ・におい・カビ）。部屋の種類で合う物を1つ光らせる。押すと追加の金額。天井はカビだけ（水まわり）
   ⑤ ［一面だけ色を変える］：壁を押す → 同じ色の並びで選ぶ（アクセントの面 S.fx の cat）
   ⑥ 下にまとめ（色・機能・㎡）と、小さく「おまかせの品（品番を選ぶ ›）」＝今までのカタログ（WCAT828.pick）
   クロスの種類の名前（量産・1000番台・機能性・SP）は画面に出さない。床はこの画面に出さない（［床］だけで変える）
   持ち方：今までと同じ S.wcat827 の w／c に、印 k1106 つきで入れる（立体は今まで通り hex で色が付く）
     {g:"クロス", k1106:"std"|"k1000", tone, look, func:[…], hex, tx, maker, name, hb, price:0}
   見積（二重に数えない）：k1106 の品は今のクロスの行（量産の単価）から引かない。
     ③＝「色・柄物にする差額」、④＝「機能のあるクロスにする差額」の行を足すだけ（wcCuts831／wcRows831）
   データ（data 枝のクロス）に tone・std・func・look・pop が無い間：標準の4色は今のクロスの単価で品番は「おまかせ」、③④は出さない */
(function(){
"use strict";
if (window.KC1106) return;
try { WORK.push(
  ["cl1000d1106", "クロス 色・柄物（1000番台）にする差額（仮）", "円/㎡", 0, 500],
  ["clFnd1106", "クロス 機能性（汚れ防止・表面強化・消臭・防カビ）にする差額（仮）", "円/㎡", 0, 300]
); } catch(e){}

var TONE = { w: [["やわらかい白", "#efebe2"], ["真っ白", "#f8f8f6"], ["明るいグレー", "#d8d8d5"], ["ベージュ", "#e4d6c0"]],
             c: [["真っ白", "#f8f8f6"], ["やわらかい白", "#efebe2"]] };
var FN = [["汚れ", "汚れが拭ける"], ["キズ", "キズに強い"], ["におい", "においを減らす"], ["カビ", "カビに強い"]];
var LOOK = [["木目", "木目", "wtPanel"], ["石タイル", "石", "wtStone"], ["柄", "柄", "cloth"], ["濃い色", "濃い色", "cloth"]];
var MKN = { lixil: "LIXIL", daiken: "DAIKEN", sangetsu: "サンゲツ", lilycolor: "リリカラ", panasonic: "Panasonic", woodone: "ウッドワン", noda: "ノダ", toli: "東リ", tokiwa: "トキワ", sincol: "シンコール", runon: "ルノン" };
var HX = /^#[0-9a-f]{6}$/i;

/* ---------- データ（data 枝のクロス。tone・std・func・look・pop をそのまま読む） ---------- */
var DB = null, CEIL = null, RR = [], CR = [];
function base(){ return window.CAT705_BASE || "https://raw.githubusercontent.com/itutuboshijuuken-lgtm/mitsumori-cad/data/data/catalog/"; }
function getJ(u){ return fetch(u, { cache: "no-cache" }).then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); }); }
function load(){
  if (DB) return DB;
  DB = getJ(base() + "index.json").then(function(I){
    var E = (Array.isArray(I) ? I : []).filter(function(e){ return e && e.group === "クロス"; });
    return Promise.all(E.map(function(e){ return getJ(base() + e.file).catch(function(){ return null; }); })).then(function(D){
      var out = [];
      D.forEach(function(d, i){ if (!d) return; var mk = MKN[E[i].maker] || E[i].maker || "";
        (d.base || []).forEach(function(r){ if (!r || typeof r !== "object") return;
          var f = Array.isArray(r.func) ? r.func : r.func ? [r.func] : [];
          out.push({ maker: mk, hb: String(r.hinban || ""), name: String(r.name || ""), hex: HX.test(r.colHex || "") ? r.colHex.toLowerCase() : "",
            tone: String(r.tone || ""), std: r.std === true, func: f.map(String).filter(function(x){ return FN.some(function(q){ return q[0] === x; }); }),
            look: String(r.look || ""), pop: +r.pop > 0 ? +r.pop : 0 }); }); });
      RR = out; return out;
    });
  }).catch(function(){ DB = null; return []; });
  return DB;
}
function loadCeil(){   /* 天井の③：カタログの天井材・羽目板のうち、木目・板張りの物（値段と色がある品だけ） */
  if (CEIL) return CEIL;
  if (!window.WCAT828 || !WCAT828.rows){ return Promise.resolve([]); }
  CEIL = Promise.all(["天井材", "羽目板"].map(function(g){ return WCAT828.rows(g).catch(function(){ return []; }); })).then(function(L){
    CR = [].concat.apply([], L).filter(function(t){ return t.price > 0 && HX.test(t.hex || "") && board(t); });
    return CR;
  }).catch(function(){ CEIL = null; return []; });
  return CEIL;
}
function board(t){ return !!t && (t.tx === "wtPanel" || /羽目|木目|ウッド|杉|桧|ヒノキ|板張/.test(String(t.name || ""))); }   /* CAD-1145：天井の「木目・板張り」の物か */
var byPop = function(a, b){ return (a.pop || 1e9) - (b.pop || 1e9); };

/* ---------- 部屋の記録 ---------- */
function isRf(){ try { return S.mode === "rf"; } catch(e){ return false; } }
function finE(r){ try { return typeof roomFinOf === "function" ? roomFinOf(r) : null; } catch(e){ return null; } }
function eff(r, k){ var e = finE(r) || {}; return e[k] || (k === "w" ? S.rfWall : k === "c" ? S.rfCeil : k === "wm" ? S.rfWallMat : S.rfCeilMat) || (k === "w" || k === "c" ? "none" : "cloth"); }
function setFin(r, o){
  var e = finE(r); if (!e){ e = { p: r.p.slice() }; if (!Array.isArray(S.roomFin)) S.roomFin = []; S.roomFin.push(e); }
  Object.keys(o).forEach(function(k){ if (o[k]) e[k] = o[k]; else delete e[k]; });
}
function redo(r, part){ var k = part === "c" ? "c" : "w"; return !isRf() || eff(r, k) !== "none"; }   /* 張り替える？（新築はいつも） */
function cur(r, part){ var o = window.WCAT828 && WCAT828.recAt ? WCAT828.recAt(r.cid) : null; return o && o[part] || null; }
function nm(r){ try { return (typeof roomDispNm366 === "function" ? roomDispNm366(r) : "") || roomLbl(r) || "部屋"; } catch(e){ return (r && r.label) || "部屋"; } }
function after(){ try { save(); } catch(e){} try { if (typeof drawPlan === "function") drawPlan(); } catch(e){} try { if (window.RITTAI && RITTAI.sync) RITTAI.sync(); } catch(e){} try { if (typeof drawSpec === "function") drawSpec(); } catch(e){} }
function put(r, part, it){
  try { pushUndo(); } catch(e){}
  if (window.WCAT828 && WCAT828.set) WCAT828.set(r, part, it);
  if (isRf()){ var k = part === "c" ? "c" : "w", mk = part === "c" ? "cm" : "wm";
    if (it){ var o = {}; if (eff(r, k) === "none") o[k] = "cloth"; if (eff(r, mk) !== "cloth") o[mk] = "cloth"; if (Object.keys(o).length) setFin(r, o); }   /* 色を押した＝張り替える */
  }
  after();
}
function wet(r){ return /トイレ|便所|洗面|脱衣|浴|風呂|ＵＢ|UB|キッチン|台所/.test(nm(r)); }
function recFn(r){ var n = nm(r); return /トイレ|便所/.test(n) ? "におい" : /洗面|脱衣|浴|風呂/.test(n) ? "カビ" : /LDK|ＬＤＫ|キッチン|台所|ダイニング|リビング/i.test(n) ? "汚れ" : ""; }

/* ---------- 面積と金額 ---------- */
function stat(r){ try { return roomStats(S.ch).filter(function(q){ return q.cid === r.cid; })[0] || null; } catch(e){ return null; } }
function accA(cid){ var a = 0; try { wcCuts831(S.ch).items.forEach(function(x){ if (x.part === "アクセント" && x.cid === cid) a += x.a; }); } catch(e){} return a; }
function area(r, part){ var m = stat(r); if (!m) return 0; return part === "c" ? (m.ca || m.area || 0) : Math.max(0, (m.wall || 0) - accA(r.cid)); }
function unit(k){ try { var w = workP(k); return w && w.p > 0 ? w.p : 0; } catch(e){ return 0; } }
function yen(v){ return "＋約" + (Math.round(v / 100) * 100).toLocaleString("ja-JP") + "円"; }
function plus(r, part, it){ if (!it || !it.k1106) return 0; var a = area(r, part);
  return it.k1106 === "k1000" ? a * unit("cl1000d1106") : (it.func && it.func.length) ? a * unit("clFnd1106") : 0; }

/* ---------- 品を作る ---------- */
function toneHex(part, t){ var q = TONE[part === "c" ? "c" : "w"].filter(function(x){ return x[0] === t; })[0]; return q ? q[1] : "#efebe2"; }
function pick(R, t, F){   /* おまかせ：tone が同じで、選んだ機能を全部持つ品。std を先に、次に pop の順 */
  var C = R.filter(function(x){ return x.tone === t && F.every(function(f){ return x.func.indexOf(f) >= 0; }); });
  C.sort(function(a, b){ return (b.std - a.std) || byPop(a, b); }); return C[0] || null;
}
function mkStd(part, t, F, R){
  var c = pick(R || [], t, F || []);
  return { g: "クロス", k1106: "std", tone: t, func: (F || []).slice(), hex: (c && c.hex) || toneHex(part, t), tx: "cloth",
    maker: c ? c.maker : "", name: c ? (c.hb || c.name || "") : "標準のクロス", hb: c ? c.hb : "", price: 0, unit: "㎡",
    colName: t + ((F || []).length ? "・" + F.map(fnLb).join("・") : "") };
}
function mkLook(x){ var L = LOOK.filter(function(q){ return q[0] === x.look; })[0] || LOOK[2];
  return { g: "クロス", k1106: "k1000", look: x.look, func: [], hex: x.hex, tx: L[2], maker: x.maker, name: x.hb || x.name, hb: x.hb, price: 0, unit: "㎡", colName: L[1] }; }
function fnLb(k){ var q = FN.filter(function(x){ return x[0] === k; })[0]; return q ? q[1] : k; }
function sw(tx, hex, px){ try { return window.RITTAI && RITTAI.swatchTx ? RITTAI.swatchTx(tx || "cloth", hex, px || 96) : null; } catch(e){ return null; } }
function esc(t){ return String(t == null ? "" : t).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

/* ---------- 見た目 ---------- */
function css(){ if (document.getElementById("kc1106css")) return; var s = document.createElement("style"); s.id = "kc1106css";
  s.textContent = [
    "#modal #mbox .kc06{font-size:14px;color:#1F2937}",
    "#modal #mbox .kc06 .hd{display:flex;align-items:center;gap:8px;margin:0 0 6px}#modal #mbox .kc06 .hd b{flex:1 1 auto;font-size:18px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    "#modal #mbox .kc06 .seg{display:flex;flex:0 0 auto;border:1px solid #D5D9DF;border-radius:10px;overflow:hidden}",
    "#modal #mbox .kc06 .seg button{min-height:38px!important;padding:0 12px!important;border:0!important;border-radius:0!important;font-size:13.5px!important;font-weight:800!important;margin:0!important;width:auto!important}",
    "#modal #mbox .kc06 .seg button.on{background-color:#1F2937!important;color:#fff!important}",
    "#modal #mbox .kc06 svg.pv{display:block;width:100%;height:auto;border-radius:10px;border:1px solid #E3E6EA;margin:0 0 8px}",
    "#modal #mbox .kc06 .lb{font-size:13px;font-weight:800;margin:8px 0 5px}#modal #mbox .kc06 .lb small{font-weight:600;color:#5B6673}",
    "#modal #mbox .kc06 .t4{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}#modal #mbox .kc06 .t2{grid-template-columns:repeat(2,1fr)}",
    "#modal #mbox .kc06 .t4 button{display:flex;flex-direction:column;align-items:center;gap:4px;padding:5px 3px 6px!important;min-height:0!important;margin:0!important;width:auto!important;font-size:12.5px!important;font-weight:800!important;line-height:1.15}",
    "#modal #mbox .kc06 .t4 button i{display:block;width:100%;height:46px;border-radius:7px;border:1px solid rgba(0,0,0,.14);background-size:cover}",
    "#modal #mbox .kc06 button.on{border:2px solid #1F2937!important;box-shadow:0 0 0 2px rgba(31,41,55,.12)!important}",
    "#modal #mbox .kc06 .row{display:flex;align-items:center;width:100%;min-height:44px!important;margin:8px 0 0!important;padding:0 12px!important;font-size:13.5px!important;font-weight:800!important;text-align:left;gap:6px}",
    "#modal #mbox .kc06 .row span{flex:1 1 auto}#modal #mbox .kc06 .row em{font-style:normal;color:#5B6673;font-size:16px}",
    "#modal #mbox .kc06 .mb{border:1px solid #E3E6EA;border-top:0;border-radius:0 0 10px 10px;padding:6px 8px 8px;margin-top:-2px}",
    "#modal #mbox .kc06 .tabs{display:flex;gap:6px;margin:2px 0 6px}#modal #mbox .kc06 .tabs button{flex:1 1 0;min-height:34px!important;padding:0 4px!important;margin:0!important;font-size:13px!important;font-weight:800!important}",
    "#modal #mbox .kc06 .tabs button.sel{background-color:#1F2937!important;color:#fff!important}",
    "#modal #mbox .kc06 .g3{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}",
    "#modal #mbox .kc06 .g3 button{display:flex;flex-direction:column;align-items:center;gap:3px;padding:4px!important;margin:0!important;min-height:0!important;font-size:11.5px!important;font-weight:700!important;width:auto!important;line-height:1.2;overflow:hidden}",
    "#modal #mbox .kc06 .g3 button i{display:block;width:100%;height:44px;border-radius:6px;border:1px solid rgba(0,0,0,.14);background-size:cover}",
    "#modal #mbox .kc06 .f4{display:grid;grid-template-columns:1fr 1fr;gap:6px}",
    "#modal #mbox .kc06 .f4 button{position:relative;min-height:44px!important;padding:4px 8px!important;margin:0!important;width:auto!important;font-size:13.5px!important;font-weight:800!important;text-align:left;line-height:1.2}",
    "#modal #mbox .kc06 .f4 button small{display:block;font-size:11.5px;font-weight:700;color:#5B6673}",
    "#modal #mbox .kc06 .f4 button.rec{border-color:#E0A21B!important;background-color:#FFF8E6!important}#modal #mbox .kc06 .f4 button.rec small{color:#9A6B00}",
    "#modal #mbox .kc06 .f4 button.on small{color:#1F7A44}#modal #mbox .kc06 .f4.off{opacity:.45;pointer-events:none}",
    "#modal #mbox .kc06 .ft{display:flex;align-items:flex-end;gap:8px;margin-top:10px;padding-top:8px;border-top:1px solid #E3E6EA}",
    "#modal #mbox .kc06 .sum{flex:1 1 auto;min-width:0}#modal #mbox .kc06 .sum b{display:block;font-size:14.5px}",
    "#modal #mbox .kc06 .sum small{display:block;font-size:11.5px;color:#5B6673;margin-top:2px}",
    "#modal #mbox .kc06 .sum a{color:#2563B0;font-weight:800;text-decoration:none;white-space:nowrap}",
    "#modal #mbox .kc06 .ok{flex:0 0 auto;min-height:46px!important;padding:0 18px!important;margin:0!important;width:auto!important;font-weight:800!important}",
    "#modal #mbox .kc06 .dim{opacity:.5}"
  ].join("\n"); document.head.appendChild(s); }

function flKey(r){   /* CAD-1145：この部屋の床（囲んで置いた床 → 部屋ごとの床 → 全体の床） */
  var p = r && r.p, fk = null;
  try { if (p) (S.tatami || []).forEach(function(o){ if (o && !o.h && p[0] >= o.x0 && p[0] <= o.x1 && p[1] >= o.y0 && p[1] <= o.y1) fk = o.fk || (/^fl:/.test(String(o.st || "")) ? String(o.st).slice(3) : "tatami"); }); } catch(e){}
  if (!fk){ var e = finE(r); fk = (e && e.t) || S.flType || "floorFin"; }
  return /tatami/.test(fk) ? "tatami" : fk;
}
/* 立体の見本：部屋の中から奥を見た形（奥の壁・左右の壁・天井・床）。選んだ色・柄がその場で変わる */
function pv(r, part){
  var w = cur(r, "w"), c = cur(r, "c"), on = redo(r, "w"), onC = redo(r, "c");
  var wHex = (w && w.hex) || "#efebe2", wTx = (w && w.tx) || "cloth", cHex = (c && c.hex) || "#f6f5f2", cTx = (c && c.tx) || "cloth";
  var acc = null; try { (S.fx || []).forEach(function(f){ if (f.k === "accent" && f.pat === "cat" && f.cat && f.rm === r.cid && HX.test(f.cat.hex || "")) acc = f.cat; }); } catch(e){}
  var im = function(id, tx, hx){ var u = sw(tx, hx, 96); return u ? '<pattern id="' + id + '" patternUnits="userSpaceOnUse" width="46" height="46"><image href="' + u + '" width="46" height="46"/></pattern>' : ""; };
  var fl = null; try { var ft = window.RITTAI && RITTAI.floorTex ? RITTAI.floorTex(flKey(r)) : null; fl = ft && ft.canvas ? ft.canvas.toDataURL("image/jpeg", .8) : null; } catch(e){}
  var dW = im("kcW", wTx, wHex), dC = im("kcC", cTx, cHex), dA = acc ? im("kcA", acc.tx || "cloth", acc.hex) : "";
  var fW = dW ? "url(#kcW)" : wHex, fC = dC ? "url(#kcC)" : cHex, fA = acc ? (dA ? "url(#kcA)" : acc.hex) : fW;
  var hl = part === "c" ? '<polygon points="2,2 298,2 228,30 72,30" fill="none" stroke="#2563B0" stroke-width="2.5" stroke-dasharray="6 4"/>' : '<polygon points="72,30 228,30 228,104 72,104" fill="none" stroke="#2563B0" stroke-width="2.5" stroke-dasharray="6 4"/>';
  return '<svg class="pv" viewBox="0 0 300 132" aria-label="立体の見本"><defs>' + dW + dC + dA + (fl ? '<pattern id="kcF" patternUnits="userSpaceOnUse" width="120" height="120"><image href="' + fl + '" width="120" height="120"/></pattern>' : "") + "</defs>" +
    '<polygon points="0,0 300,0 228,30 72,30" fill="' + fC + '"/><polygon points="0,0 300,0 228,30 72,30" fill="#000" opacity=".03"/>' +
    '<polygon points="0,0 72,30 72,104 0,132" fill="' + fW + '"/><polygon points="0,0 72,30 72,104 0,132" fill="#000" opacity=".10"/>' +
    '<polygon points="300,0 228,30 228,104 300,132" fill="' + fW + '"/><polygon points="300,0 228,30 228,104 300,132" fill="#000" opacity=".06"/>' +
    '<rect x="72" y="30" width="156" height="74" fill="' + fA + '"/>' +
    '<polygon points="0,132 72,104 228,104 300,132" fill="' + (fl ? "url(#kcF)" : "#C9A57A") + '"/>' +
    '<g stroke="#8A7A66" stroke-width="1.6" fill="none"><polyline points="0,128 72,102 228,102 300,128"/></g>' +
    '<g stroke="#fff" stroke-width="1.2" fill="none" opacity=".9"><polyline points="0,3 72,31.5 228,31.5 300,3"/></g>' +
    '<g stroke="rgba(0,0,0,.12)" stroke-width="1" fill="none"><line x1="72" y1="30" x2="72" y2="104"/><line x1="228" y1="30" x2="228" y2="104"/></g>' +
    (part === "w" && !on ? '<rect x="0" y="0" width="300" height="132" fill="#fff" opacity=".35"/>' : part === "c" && !onC ? '<rect x="0" y="0" width="300" height="132" fill="#fff" opacity=".35"/>' : "") + hl +
    (acc ? '<text x="150" y="98" text-anchor="middle" font-size="10" font-weight="700" fill="rgba(0,0,0,.45)">一面だけ変えた壁</text>' : "") + "</svg>";
}

/* ---------- 1画面 ---------- */
var ST = null;   /* {cid, part, more, look, all} */
function open(r, part){
  if (!r) return; part = part === "c" ? "c" : "w";
  if (!ST || ST.cid !== r.cid || ST.part !== part) ST = { cid: r.cid, part: part, more: false, look: "", all: false };
  PEND = null; css();
  var it = cur(r, part);
  if (isRf() && it && !redo(r, part)){ setFin(r, part === "c" ? { c: "cloth" } : { w: "cloth" }); after(); }   /* 品番を選ぶ（カタログ）から戻った時も、選んだ＝張り替える */
  draw(r);
  load().then(function(){ if (ST && ST.cid === r.cid && !$("modal").hidden && document.getElementById("kc06")) draw(r); });
  if (part === "c") loadCeil().then(function(){ if (ST && ST.cid === r.cid && !$("modal").hidden && document.getElementById("kc06")) draw(r); });
}
function draw(r){
  var part = ST.part, w = part === "w", it = cur(r, part), on = redo(r, part), rf = isRf(), n = nm(r);
  var R = RR, A = area(r, part), F = (it && it.k1106 === "std" && it.func) || [], std = !it || it.k1106 === "std";
  var h = '<div class="kc06" id="kc06"><div class="hd"><b>' + esc(n) + (w ? "の壁" : "の天井") + "</b>" +
    (rf ? '<span class="seg"><button type="button" data-k="re" class="' + (on ? "on" : "") + '">張り替える</button><button type="button" data-k="keep" class="' + (on ? "" : "on") + '">そのまま</button></span>' : "") + "</div>";
  h += pv(r, part);
  h += '<div class="lb">色を押すだけで決まります<small>（標準のクロス・追加なし）</small></div><div class="t4' + (w ? "" : " t2") + '">' +
    TONE[part].map(function(t){ var u = sw("cloth", t[1], 72), sel = on && it && it.k1106 === "std" && it.tone === t[0];
      return '<button type="button" data-k="tone" data-v="' + esc(t[0]) + '" class="' + (sel ? "on" : "") + '"><i style="' + (u ? "background-image:url(" + u + ")" : "background:" + t[1]) + '"></i>' + esc(t[0]) + "</button>"; }).join("") + "</div>";
  /* ③ ほかの色・柄 */
  var looks = w ? LOOK.map(function(L){ return { k: L[0], lb: L[1], items: R.filter(function(x){ return x.look === L[0] && x.hex; }).sort(byPop) }; }).filter(function(q){ return q.items.length; })
                : (CR.length ? [{ k: "板", lb: "木目・板張り", items: CR }] : []);
  if (looks.length){
    var selL = it && (it.k1106 === "k1000" || (!w && !it.k1106 && board(it))) ? it : null;   /* CAD-1145：品番で選んだクロス（白など）は「選んでいます」にしない */
    h += '<button type="button" class="row" data-k="more"><span>' + (w ? "ほかの色・柄（木目・石・濃い色）は少し高くなります" : "ほかの仕上げ（木目・板張り）は少し高くなります") + (selL ? '　<small style="color:#1F7A44;white-space:nowrap">選んでいます</small>' : "") + "</span><em>" + (ST.more ? "︿" : "›") + "</em></button>";
    if (ST.more){
      var L0 = looks.filter(function(q){ return q.k === ST.look; })[0] || looks[0]; ST.look = L0.k;
      var show = ST.all ? L0.items.slice(0, 60) : L0.items.slice(0, 6);
      h += '<div class="mb">' + (looks.length > 1 ? '<div class="tabs">' + looks.map(function(q){ return '<button type="button" data-k="look" data-v="' + esc(q.k) + '" class="' + (q.k === L0.k ? "sel" : "") + '">' + esc(q.lb) + "</button>"; }).join("") + "</div>" : "") +
        '<div class="g3">' + show.map(function(x, i){ var tx = w ? (LOOK.filter(function(q){ return q[0] === x.look; })[0] || LOOK[2])[2] : (x.tx || "wtPanel"), u = sw(tx, x.hex, 72), sel = selL && selL.hex === x.hex && (selL.hb || selL.name) === (x.hb || x.name);
          return '<button type="button" data-k="it" data-v="' + i + '" class="' + (sel ? "on" : "") + '"><i style="' + (u ? "background-image:url(" + u + ")" : "background:" + x.hex) + '"></i>' + esc(w ? (x.hb || x.name) : x.name.replace(/（.*?）/g, "").slice(0, 16)) + "</button>"; }).join("") + "</div>" +
        (!ST.all && L0.items.length > 6 ? '<button type="button" class="row" data-k="all" style="justify-content:center"><span style="flex:0 0 auto">もっと見る（' + L0.items.length + "件）</span></button>" : "") + "</div>";
      ST._show = show;
    }
  }
  /* ④ あると安心 */
  var fnAv = FN.filter(function(f){ return (w || (f[0] === "カビ" && wet(r))) && R.some(function(x){ return x.func.indexOf(f[0]) >= 0; }); });
  if (fnAv.length && !ST.more){   /* ③を開いている間は④をたたむ（1画面に収める。③の品には④は付けない） */
    var rec = w ? recFn(r) : "カビ", u1 = unit("clFnd1106") * A;
    h += '<div class="lb">あると安心<small>（押すと足せます）</small></div><div class="f4' + (std ? "" : " off") + '">' + fnAv.map(function(f){ var o = F.indexOf(f[0]) >= 0;
      return '<button type="button" data-k="fn" data-v="' + f[0] + '" class="' + (o ? "on" : rec === f[0] ? "rec" : "") + '">' + esc(f[1]) + "<small>" + (o ? (F.length > 1 ? "付けています" : yen(u1)) : rec === f[0] ? "この部屋におすすめ" : "　") + "</small></button>"; }).join("") + "</div>" +
      (std ? "" : '<div style="font-size:11.5px;color:#5B6673;margin-top:3px">標準の色の時に足せます</div>');
  }
  /* ⑤ 一面だけ */
  if (w) h += '<button type="button" class="row" data-k="one"><span>一面だけ色を変える（テレビの裏など）</span><em>›</em></button>';
  /* ⑥ まとめ */
  var line, sub, one = "";
  if (w) try { (S.fx || []).forEach(function(f){ if (f.k === "accent" && f.rm === r.cid && f.cat && f.cat.colName) one = "一面だけ " + f.cat.colName; }); } catch(e){}
  if (!on){ line = (w ? "壁" : "天井") + "はそのまま" + (one ? "（" + one + "）" : "（工事なし）"); sub = ""; }
  else if (!it){ line = "まだ選んでいません　約" + A.toFixed(0) + "㎡"; sub = "標準の白で見積もっています"; }
  else { var p1 = plus(r, part, it);
    line = (it.k1106 ? it.colName : (it.colName || it.name)) + "　約" + A.toFixed(0) + "㎡" + (p1 > 0 ? "（" + yen(p1) + "）" : "") + (one ? "・" + one : "");
    sub = it.k1106 ? (it.hb ? "おまかせの品：" + esc(it.maker) + " " + esc(it.hb) : "品番：おまかせ") : "選んだ品：" + esc([it.maker, it.hb || it.name].filter(Boolean).join(" ")); }
  var links = (window.WCAT828 && WCAT828.pick ? ' <a href="#" data-k="cat">品番を選ぶ ›</a>' : "") + (rf && typeof roomFinSheet === "function" ? ' <a href="#" data-k="kouji" style="margin-left:6px">下地・ボード ›</a>' : "");
  h += '<div class="ft"><div class="sum"><b>' + esc(line) + "</b><small>" + (sub ? sub + "（" : "") + links.trim() + (sub ? "）" : "") + '</small></div><button type="button" class="btn ok" data-k="ok">閉じる</button></div></div>';
  $("mbox").innerHTML = h; $("modal").hidden = false;
  $("mbox").querySelectorAll("#kc06 [data-k]").forEach(function(b){ b.onclick = function(ev){ if (ev && ev.preventDefault) ev.preventDefault(); act(r, b.dataset.k, b.dataset.v); }; });
}
function act(r, k, v){
  var part = ST.part, it = cur(r, part), R = RR;
  if (k === "ok"){ $("modal").hidden = true; return; }
  if (k === "keep"){ try { pushUndo(); } catch(e){} if (window.WCAT828) WCAT828.set(r, part, null); setFin(r, part === "c" ? { c: "none" } : { w: "none" }); after(); draw(r); return; }
  if (k === "re"){ if (!it) put(r, part, mkStd(part, TONE[part][0][0], [], R)); else put(r, part, it); draw(r); return; }
  if (k === "tone"){ put(r, part, mkStd(part, v, (it && it.k1106 === "std" && it.func) || [], R)); draw(r); return; }
  if (k === "fn"){
    var F = ((it && it.k1106 === "std" && it.func) || []).slice(), i = F.indexOf(v); if (i >= 0) F.splice(i, 1); else F.push(v);
    var t = it && it.k1106 === "std" ? it.tone : TONE[part][0][0];
    if (F.length && !R.some(function(x){ return F.every(function(f){ return x.func.indexOf(f) >= 0; }); })){ try { toast("その組み合わせのクロスがありません（1つずつ選んでください）"); } catch(e){} return; }
    put(r, part, mkStd(part, t, F, R)); draw(r); return;
  }
  if (k === "more"){ ST.more = !ST.more; ST.all = false; draw(r); return; }
  if (k === "look"){ ST.look = v; ST.all = false; draw(r); return; }
  if (k === "all"){ ST.all = true; draw(r); return; }
  if (k === "it"){ var x = (ST._show || [])[+v]; if (!x) return; put(r, part, part === "w" ? mkLook(x) : x); draw(r); return; }
  if (k === "one"){ $("modal").hidden = true; PEND = { cid: r.cid, t: Date.now() }; try { toast("変えたい壁を押してください"); } catch(e){} return; }
  if (k === "cat"){ WCAT828.pick(r, part, null, function(){ var r2 = roomObj(r.cid); if (r2) open(r2, part); }); return; }
  if (k === "kouji"){ $("modal").hidden = true; roomFinSheet(r); return; }
}
function roomObj(cid){ try { var R = roomsCalc(); return R && R.byCid ? R.byCid[cid] || null : null; } catch(e){ return null; } }

/* ---------- ⑤ 一面だけ：壁を押した後、同じ色の並びで選ぶ ---------- */
var PEND = null;
function pend(){ if (PEND && Date.now() - PEND.t > 180000) PEND = null; return !!PEND; }
function one(p){
  var pd = PEND; PEND = null; if (!pd) return false; css();
  var R = RR, looks = LOOK.map(function(L){ return { L: L, items: R.filter(function(x){ return x.look === L[0] && x.hex; }).sort(byPop).slice(0, 6) }; }).filter(function(q){ return q.items.length; });
  var list = [];
  var h = '<div class="kc06" id="kc06one"><div class="hd"><b>この壁の色</b></div><div class="lb">色を押すだけで決まります<small>（標準のクロス・追加なし）</small></div><div class="t4">' +
    TONE.w.map(function(t){ list.push(mkStd("w", t[0], [], R)); var u = sw("cloth", t[1], 72); return '<button type="button" data-i="' + (list.length - 1) + '"><i style="' + (u ? "background-image:url(" + u + ")" : "background:" + t[1]) + '"></i>' + esc(t[0]) + "</button>"; }).join("") + "</div>";
  looks.forEach(function(q){ h += '<div class="lb">' + esc(q.L[1]) + '<small>（少し高くなります）</small></div><div class="g3">' + q.items.map(function(x){ list.push(mkLook(x)); var u = sw(q.L[2], x.hex, 72); return '<button type="button" data-i="' + (list.length - 1) + '"><i style="' + (u ? "background-image:url(" + u + ")" : "background:" + x.hex) + '"></i>' + esc(x.hb || x.name) + "</button>"; }).join("") + "</div>"; });
  h += '<div class="ft"><div class="sum"><small>押した壁の、この部屋の側の面だけ変わります</small></div><button type="button" class="btn ok" data-x="1">やめる</button></div></div>';
  $("mbox").innerHTML = h; $("modal").hidden = false;
  $("mbox").querySelector("[data-x]").onclick = function(){ $("modal").hidden = true; var r0 = roomObj(pd.cid); if (r0) open(r0, "w"); };
  $("mbox").querySelectorAll("#kc06one [data-i]").forEach(function(b){ b.onclick = function(){
    var it = list[+b.dataset.i], K2 = window.KAKU2; try { pushUndo(); } catch(e){}
    var res = K2 && K2.acc829 ? K2.acc829(p, "cat") : { ok: false };
    if (!(res.ok && res.fi >= 0 && S.fx[res.fi])){ $("modal").hidden = true; try { toast("ここには貼れません：" + (window.WHY724 ? WHY724(res.why) : "壁の近くを押してください")); } catch(e){} return; }
    var f = S.fx[res.fi]; f.pat = "cat"; f.cat = it; after();
    try { toast("この面を「" + it.colName + "」にしました（戻すで戻せます）"); } catch(e){}
    var r2 = roomObj(f.rm != null ? f.rm : pd.cid); if (r2) open(r2, "w"); else $("modal").hidden = true;
  }; });
  return true;
}

setTimeout(function(){ load(); }, 4000);   /* 先に読んでおく（押した時に待たせない） */
window.KC1106 = { open: open, pend: pend, one: one, item: mkStd, look: mkLook, TONE: TONE, FN: FN, LOOK: LOOK, _rows: function(){ return RR; } };
})();
