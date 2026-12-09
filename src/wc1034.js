// @block wc1034
/* ===== CAD-1034（翔伍 12/09「仕様の床」の続き・12/07 の打ち合わせの D）：部屋の［壁｜天井］も「押して選ぶ」=====
   部屋の仕上げの画面（roomFinSheet）の床の下に、床と同じ形の1画面：［壁｜天井］［3D｜2D］［今｜あと］
   壁：クロス → 石膏ボード → 断熱 → 間柱（部屋側から）。押す＝そこから下（外側）までやり直す
     柱の下の方（床から900まで）を押す＝根継ぎ（［金輪継ぎ］［台持ち継ぎ］・継ぐ高さ［450］［600］［900］［数字］）
     柱の上の方を押す＝柱の取り替え、土台を押す＝土台差し替え（緊結［ケミカルアンカー］［基礎増し打ち］を必ず選ぶ・見積書に書く・両方の説明を出す）
     柱・土台をさわる時、選んでいない壁は「下の方900を一部はがして戻す」（オレンジ）。外壁・桁・基礎は「ここでは選べません」
     長押しのまま柱をすべらせる＝何本でも。［＋］で絵より多い本数にもできる
   天井：仕上げ → 天井ボード → 野縁 → 野縁受け → 吊木（部屋側＝下から）。梁は選べない
   持ち方：部屋の仕上げ S.roomFin の1件に wc（壁）・cl（天井）
     wc＝{id, sel:null|"cloth"|"board"|"dan"|"ma", ue, nk:{cols:[柱の番号], add, joint, jh}, kae:{cols, add}, dodai:null|{len, kin}}
     cl＝{sel:null|"cloth"|"board"|"noen"|"uke"|"tsuri", ue}
   見積（二重計算しない）：
     壁の仕上げ・ボードは今の部屋の w（cloth／board／fin）に入れて、今の計算がそのまま数える。断熱から＝ボード張替え＋壁の断熱（S.danW の時は今の計算に入っている）
     間柱から＝さらに間柱の材と手間（WC1034.mat）
     根継ぎ・柱の取り替え・土台差し替えは、追加の工事（S.extras の hashira／dodai、印 w1034）に入れる → 今の計算・お客さん向けの緊結の説明がそのまま使える
     天井は今の部屋の c（cloth／board／frame＝下地から） */
(function(){
"use strict";
if (window.WC1034) return;
try { WORK.push(
  ["wcMaba", "壁 間柱の入れ替え（はがした壁・材の取付手間）（仮）", "円/㎡", 0, 1500],
  ["netsugiK", "根継ぎ 金輪継ぎの大工（1本あたり）", "人工/本", 0, 1.0],
  ["netsugiD", "根継ぎ 台持ち継ぎの大工（1本あたり）", "人工/本", 0, 0.7]
); } catch(e){}
var ORDW = ["cloth", "board", "dan", "ma"], NMW = {cloth: "クロス", board: "石膏ボード", dan: "断熱", ma: "間柱"};
var ORDC = ["cloth", "board", "noen", "uke", "tsuri"], NMC = {cloth: "天井の仕上げ", board: "天井ボード", noen: "野縁", uke: "野縁受け", tsuri: "吊木"};
var JOINT = [["kanawa", "金輪継ぎ"], ["daimochi", "台持ち継ぎ"]], KIN = [["anchor", "ケミカルアンカー"], ["mashi", "基礎増し打ち"]];
var NOSEL = {kiso: "基礎はここでは選べません（外まわり・追加の工事で）", keta: "桁はここでは選べません", soto: "外壁はここでは選べません（外まわりで選びます）", hari: "梁はここでは選べません"};
function clone(o){ return JSON.parse(JSON.stringify(o)); }
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
function fm(n, d){ try { return fmt(n, d); } catch(e){ return String(Math.round(n)); } }
function S_(){ return (typeof S !== "undefined" && S) ? S : {}; }

/* ---------- 持ち方 ---------- */
function initW(e){
  e = e || {}; if (e.wc){ var o = clone(e.wc); o.nk = o.nk || {cols: [], add: 0, joint: "kanawa", jh: 600}; o.kae = o.kae || {cols: [], add: 0}; return o; }
  var w = e.w || S_().rfWall, o2 = {sel: null, ue: false, nk: {cols: [], add: 0, joint: "kanawa", jh: 600}, kae: {cols: [], add: 0}, dodai: null};
  if (w === "cloth") o2.sel = "cloth"; else if (w === "board") o2.sel = "board"; else if (w === "fin" || w === "base") o2.ue = true;
  return o2;
}
function initC(e){
  e = e || {}; if (e.cl) return clone(e.cl);
  var c = e.c || S_().rfCeil, o = {sel: null, ue: false};
  if (c === "cloth") o.sel = "cloth"; else if (c === "board") o.sel = "board"; else if (c === "frame") o.sel = "noen"; else if (c === "fin" || c === "base") o.ue = true;
  return o;
}
function nN(x){ return x ? (x.cols || []).length + (+x.add || 0) : 0; }

/* ---------- 計算（1か所）---------- */
function planW(wc){
  wc = wc || {}; var P = {rm: {}, part: {}, w: "none", nk: nN(wc.nk), kae: nN(wc.kae), dodai: !!wc.dodai, txt: "", chips: [], warn: ""};
  var i = ORDW.indexOf(wc.sel); for (var j = 0; j <= i; j++) P.rm[ORDW[j]] = true;
  var str = P.nk || P.kae || P.dodai;
  if (str) ORDW.forEach(function(k){ if (!P.rm[k]) P.part[k] = true; });   /* 柱・土台をさわる時は、壁の下の方を一部はがして戻す */
  P.w = wc.ue ? "fin" : i < 0 ? "none" : i === 0 ? "cloth" : "board";
  var L = [];
  if (wc.ue) L.push("今の壁の上にクロスを貼る（はがさない）");
  else if (i >= 0) L.push(ORDW.slice(0, i + 1).map(function(k){ return NMW[k]; }).join("・") + "をはがして新しく");
  if (P.nk) L.push("根継ぎ " + P.nk + "本（" + (wc.nk.joint === "daimochi" ? "台持ち継ぎ" : "金輪継ぎ") + "・高さ" + fm(+wc.nk.jh || 600) + "）");
  if (P.kae) L.push("柱の取り替え " + P.kae + "本");
  if (P.dodai) L.push("土台差し替え " + fm(+wc.dodai.len || 1.82, 2) + "m（" + (wc.dodai.kin === "mashi" ? "基礎増し打ち" : wc.dodai.kin === "anchor" ? "ケミカルアンカー" : "緊結が未定") + "）");
  P.txt = L.length ? L.join("・") : "壁は工事なし（絵を押すと選べます）";
  if (i >= 0) P.chips.push(["r", "撤去：" + ORDW.slice(0, i + 1).map(function(k){ return NMW[k]; }).join("・")], ["b", "新設：" + ORDW.slice(0, i + 1).map(function(k){ return NMW[k]; }).join("・")]);
  if (str && i < 3) P.chips.push(["y", "一部はがして戻す：壁の下の方（床から900）"]);
  if (str) P.chips.push(["b", "新設：" + [P.nk ? "根継ぎ" + P.nk : "", P.kae ? "柱" + P.kae : "", P.dodai ? "土台" : ""].filter(Boolean).join("・")]);
  if (P.dodai && !wc.dodai.kin) P.warn = "土台と基礎の緊結を選んでください（ケミカルアンカー／基礎増し打ち）。見積書に書きます";
  return P;
}
function planC(cl){
  cl = cl || {}; var P = {rm: {}, part: {}, c: "none", txt: "", chips: [], warn: ""};
  var i = ORDC.indexOf(cl.sel); for (var j = 0; j <= i; j++) P.rm[ORDC[j]] = true;
  P.c = cl.ue ? "fin" : i < 0 ? "none" : i === 0 ? "cloth" : i === 1 ? "board" : "frame";
  P.txt = cl.ue ? "今の天井の上に貼る（はがさない）" : i < 0 ? "天井は工事なし（絵を押すと選べます）" : ORDC.slice(0, i + 1).map(function(k){ return NMC[k]; }).join("・") + "をはがして新しく" + (i >= 2 ? "（天井の下地から：野縁・野縁受け・吊木は今の決まりで数えます）" : "");
  if (i >= 0) P.chips = [["r", "撤去：" + ORDC.slice(0, i + 1).map(function(k){ return NMC[k]; }).join("・")], ["b", "新設：" + ORDC.slice(0, i + 1).map(function(k){ return NMC[k]; }).join("・")]].concat(i < 4 ? [["", "そのまま：" + ORDC.slice(i + 1).map(function(k){ return NMC[k]; }).join("・")]] : []);
  return P;
}
function short(e){
  var a = [], P;
  if (e && e.wc){ P = planW(e.wc); if (P.w !== "none" || P.nk || P.kae || P.dodai) a.push("壁 " + (e.wc.ue ? "上に貼る" : e.wc.sel ? NMW[e.wc.sel] + "から" : "") + (P.nk ? "・根継ぎ" + P.nk : "") + (P.kae ? "・柱" + P.kae : "") + (P.dodai ? "・土台" : "")); }
  if (e && e.cl){ P = planC(e.cl); if (P.c !== "none") a.push("天井 " + (e.cl.ue ? "上に貼る" : NMC[e.cl.sel] + "から")); }
  return a.join("　");
}
/* 追加の工事（S.extras）にそろえる。部屋の壁で選んだ分（印 w1034）だけ作り直す */
function syncEx(wc, lbl){
  var s = S_(); if (!wc || !wc.id || typeof EXT === "undefined") return;
  s.extras = (s.extras || []).filter(function(x){ return x.w1034 !== wc.id; });
  var add = function(k, over){ var e = {k: k}; EXT[k].f.forEach(function(f){ e[f[0]] = f[3]; }); Object.assign(e, clone(EXT[k].d), over, {w1034: wc.id, w1034L: lbl || ""}); s.extras.push(e); };
  var P = planW(wc);
  if (P.nk) add("hashira", {n: P.nk, nk: true, joint: wc.nk.joint || "kanawa", jh: +wc.nk.jh || 600, fukkyu: true});
  if (P.kae) add("hashira", {n: P.kae, fukkyu: true});
  if (P.dodai) add("dodai", {len: +wc.dodai.len || 1.82, method: wc.dodai.kin || "anchor", fukkyu: true, kin1034: !!wc.dodai.kin});
}
/* 見積：間柱から（材と手間）。sc＝部屋の範囲、A＝{lum, work, fmt} */
function mat(sc, A){
  var wc = sc && sc.wc; if (!wc || wc.sel !== "ma" || !(sc.wallN > 0)) return;
  var n = Math.ceil(sc.wallN / (0.455 * 2.4) * 1.05), L = 3000;
  A.lum("mabashira", "壁 間柱（入れ替え）", 30, 105, Array(n).fill(L), "30×105・@455・壁 " + A.fmt(sc.wallN, 1) + "㎡ → " + n + "本", false);
  A.work("wcMaba", "壁 間柱の入れ替え（手間）", sc.wallN, "㎡", "壁 " + A.fmt(sc.wallN, 1) + "㎡");
}
function danOn(sc){ var wc = sc && sc.wc; return !!(wc && (wc.sel === "dan" || wc.sel === "ma")); }

/* ---------- 3D（床と同じ作り。1つだけ開く）---------- */
var threeP = null;
function loadThree(){
  if (window.THREE) return Promise.resolve(true); if (threeP) return threeP;
  threeP = new Promise(function(res){ setTimeout(function(){ try { var bin = atob(document.getElementById("threeSrc254").textContent.replace(/\s+/g, "")), by = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) by[i] = bin.charCodeAt(i); var sc = document.createElement("script"); sc.textContent = new TextDecoder("utf-8").decode(by); document.head.appendChild(sc); } catch(e){} if (!window.THREE) threeP = null; res(!!window.THREE); }, 20); });
  return threeP;
}
var C = null;
function dispose(){ if (!C) return; try { clearInterval(C.watch); } catch(e){} try { C.unbind && C.unbind(); } catch(e){} try { if (C.R){ C.R.dispose(); C.R.forceContextLoss && C.R.forceContextLoss(); } } catch(e){} C = null; }

function mount(host, r, getE, setM, repaint){
  if (!host) return;
  if (C && C.cid === r.cid && C.el){ host.appendChild(C.el); C.getE = getE; C.setM = setM; C.repaint = repaint; C.reload(); C.ui(); C.resize(); return; }
  dispose();
  var el = document.createElement("div"); el.className = "rr959 wc1034";
  el.innerHTML = '<div class="g2" style="margin-top:0"><button type="button" class="o" data-tab="w">壁</button><button type="button" class="o" data-tab="c">天井</button></div>' +
    '<div class="lab" data-q>どこからやり直す？　絵を押す</div>' +
    '<div class="wrap"><div class="tags"></div><div class="sv1033" style="display:none"></div><div class="md1033"><button type="button" data-md="3d" class="on">3D</button><button type="button" data-md="2d">2D</button></div><div class="na"><button type="button" data-na="now" class="on">今</button><button type="button" data-na="aft">あと</button></div><div class="flash"></div><div class="msg">立体を用意しています…</div></div>' +
    '<div class="hint" data-hint></div>' +
    '<button type="button" class="o ue" data-ue></button>' +
    '<div data-st></div>' +
    '<div class="leg"><span><i style="background:#ff8a8a"></i>はがす</span><span><i style="background:#ffc46b"></i>一部はがして戻す</span><span><i style="background:#8fb6ff"></i>新しく作る</span><span><i style="background:#ddd;border:1px solid #bbb"></i>そのまま</span></div>' +
    '<div class="r9res"></div>';
  host.appendChild(el);
  var q = function(s){ return el.querySelector(s); }, wrap = q(".wrap");
  var ctx = {cid: r.cid, el: el, getE: getE, setM: setM, repaint: repaint, tab: "w", view: "now", mode: "3d"};
  C = ctx;
  var wc = initW(getE()), cl = initC(getE());
  ctx.reload = function(){ wc = initW(ctx.getE()); cl = initC(ctx.getE()); };
  var VW = {az: 1.0, el: 0.32, d: 5.6, tx: 0.9, ty: 1.1, tz: 0.05}, VC = {az: 0.5, el: -0.62, d: 4.4, tx: 1.36, ty: 2.45, tz: 0.9};
  function V(){ return ctx.tab === "c" ? VC : VW; }
  function lbl(){ try { return roomLbl(r); } catch(e){ return ""; } }
  function commit(msg){
    var e0 = ctx.getE() || {}, chg = false;
    if (ctx.tab === "w"){ wc.id = wc.id || ("w" + Date.now().toString(36) + Math.floor(Math.random() * 1e4)); var P = planW(wc); chg = (e0.w || "") !== P.w; ctx.setM({wc: clone(wc), w: P.w}, true); syncEx(wc, lbl()); }
    else { var Q = planC(cl); chg = (e0.c || "") !== Q.c; ctx.setM({cl: clone(cl), c: Q.c}, true); }
    try { save(); } catch(x){}
    if (msg) flash(msg);
    if (chg && ctx.repaint) setTimeout(function(){ try { ctx.repaint(); } catch(x){} }, 0);   /* 下の［壁］［天井］のボタンの色もそろえる */
  }
  function flash(t){ var f = q(".flash"); f.textContent = t; f.style.display = "block"; clearTimeout(flash.tm); flash.tm = setTimeout(function(){ f.style.display = "none"; }, 1700); }
  function stHTML(){
    if (ctx.tab !== "w") return "";
    var h = "", nk = wc.nk, kae = wc.kae, P = planW(wc);
    var seg = function(attr, list, cur){ return '<div class="g2">' + list.map(function(x){ return '<button type="button" class="o' + (String(cur) === String(x[0]) ? " on" : "") + '" ' + attr + '="' + x[0] + '">' + x[1] + "</button>"; }).join("") + "</div>"; };
    var stp = function(k, n){ return '<div class="g2" style="align-items:center"><span class="lb1034">' + (k === "nk" ? "根継ぎ" : "柱の取り替え") + " " + n + '本</span><button type="button" class="o" data-stp="' + k + '" data-d="-1">－</button><button type="button" class="o" data-stp="' + k + '" data-d="1">＋</button></div>'; };
    if (P.nk){ h += '<div class="lab">根継ぎ</div>' + stp("nk", P.nk) + seg("data-joint", JOINT, nk.joint || "kanawa") + '<div class="hint" style="margin-top:6px">継ぐ高さ（床から）</div>' + seg("data-jh", [[450, "450"], [600, "600"], [900, "900"], ["pad", ![450, 600, 900].includes(+nk.jh) ? fm(+nk.jh) : "数字"]], [450, 600, 900].includes(+nk.jh) ? +nk.jh : "pad"); }
    if (P.kae) h += '<div class="lab">柱の取り替え</div>' + stp("kae", P.kae);
    if (P.dodai){ h += '<div class="lab">土台差し替え</div><div class="g2"><button type="button" class="o" data-dlen>長さ ' + fm(+wc.dodai.len || 1.82, 2) + 'm（押して直す）</button></div><div class="hint" style="margin-top:6px">土台と基礎の緊結（必ず選ぶ・見積書に書きます）</div>' + seg("data-kin", KIN, wc.dodai.kin || "") +
      '<div class="kin1034"><b>ケミカルアンカー</b>：今の基礎に穴をあけ、薬剤で固めるボルトで土台と基礎をつなぐ。工期が短く、費用もおさえられる。<br><b>基礎増し打ち</b>：今の基礎の横に新しくコンクリートを打ち足し、アンカーボルトで土台を固定。基礎の補強にもなるが、費用と日数がかかる。</div>'; }
    if (P.nk || P.kae || P.dodai) h += '<div class="hint" style="margin-top:6px">見積の「追加の工事」にも入ります（そこでも直せます）</div>';
    return h;
  }
  function ui(){
    el.querySelectorAll("[data-tab]").forEach(function(b){ b.classList.toggle("on", b.dataset.tab === ctx.tab); });
    el.querySelectorAll("[data-na]").forEach(function(b){ b.classList.toggle("on", b.dataset.na === ctx.view); });
    if (ctx.fail) ctx.mode = "2d";
    var m2 = ctx.mode === "2d";
    el.querySelectorAll("[data-md]").forEach(function(b){ b.classList.toggle("on", (b.dataset.md === "2d") === m2); b.style.display = ctx.fail && b.dataset.md === "3d" ? "none" : ""; });
    q(".sv1033").style.display = m2 ? "" : "none"; q(".tags").style.display = m2 ? "none" : ""; if (ctx.R) ctx.R.domElement.style.display = m2 ? "none" : "";
    var W = ctx.tab === "w";
    q("[data-q]").textContent = W ? "壁：どこからやり直す？　絵を押す（柱の下＝根継ぎ・柱の上＝取り替え・土台＝差し替え）" : "天井：どこからやり直す？　絵を押す（下から見上げた絵）";
    q("[data-hint]").textContent = (m2 ? "" : "1本指で回す・2本指で拡大・") + "押して選ぶ" + (W ? "・長押しのまま柱をすべらせて何本でも" : "");
    var ue = q("[data-ue]"); ue.textContent = W ? "＋ 上に貼る（今の壁はそのまま）" : "＋ 上に貼る（今の天井はそのまま）"; ue.classList.toggle("on", W ? !!wc.ue : !!cl.ue);
    q("[data-st]").innerHTML = stHTML();
    var P = W ? planW(wc) : planC(cl);
    q(".r9res").innerHTML = esc(P.txt) + '<div class="chips">' + P.chips.map(function(c){ return '<span class="' + c[0] + '">' + esc(c[1]) + "</span>"; }).join("") + "</div>" + (P.warn ? '<div class="warn">⚠ ' + esc(P.warn) + "</div>" : "");
    if (m2) draw2D();
    if (ctx.T) rebuild();
  }
  ctx.ui = ui;
  /* ---------- 選ぶ（3Dも2Dも同じ）---------- */
  var paint = {on: false, add: true, k: ""};
  function pickU(u, long){
    if (!u) return; var k = u.k;
    if (NOSEL[k]){ flash(NOSEL[k]); return; }
    if (ctx.tab === "c"){ if (long) return; cl.ue = false; cl.sel = cl.sel === k ? null : k; commit(cl.sel ? NMC[k] + "から下をやり直す" : "天井は工事なし"); ui(); return; }
    if (k === "col"){
      var key = u.part === "low" ? "nk" : "kae", other = key === "nk" ? "kae" : "nk", L = wc[key].cols, i = u.i;
      if (long){ if (!paint.on){ paint.on = true; paint.k = key; paint.add = L.indexOf(i) < 0; } key = paint.k; L = wc[key].cols; other = key === "nk" ? "kae" : "nk";
        if (paint.add){ if (L.indexOf(i) < 0) L.push(i); wc[other].cols = wc[other].cols.filter(function(x){ return x !== i; }); } else wc[key].cols = L.filter(function(x){ return x !== i; });
        commit((key === "nk" ? "根継ぎ " : "柱の取り替え ") + nN(wc[key]) + "本"); ui(); return; }
      if (L.indexOf(i) >= 0) wc[key].cols = L.filter(function(x){ return x !== i; });
      else { L.push(i); wc[other].cols = wc[other].cols.filter(function(x){ return x !== i; }); }
      commit(key === "nk" ? (wc.nk.cols.indexOf(i) >= 0 ? "根継ぎ（柱の下の方を継ぐ）" : "根継ぎを外しました") : (wc.kae.cols.indexOf(i) >= 0 ? "柱の取り替え" : "柱の取り替えを外しました")); ui(); return;
    }
    if (long) return;
    if (k === "dodai"){ wc.dodai = wc.dodai ? null : {len: 1.82, kin: ""}; commit(wc.dodai ? "土台差し替え：緊結を選んでください" : "土台差し替えを外しました"); ui(); return; }
    wc.ue = false; wc.sel = wc.sel === k ? null : k; commit(wc.sel ? NMW[k] + "からやり直す" : "壁の仕上げは工事なし"); ui();
  }
  /* ---------- ボタン ---------- */
  el.addEventListener("click", function(ev){
    var b = ev.target.closest("button"); if (!b || !el.contains(b)) return; var d = b.dataset;
    if (d.tab){ if (ctx.tab === d.tab) return; ctx.tab = d.tab; if (ctx.T) resize(); }
    else if (d.na){ ctx.view = d.na; }
    else if (d.md){ ctx.mode = d.md; if (ctx.mode === "3d" && ctx.T) setTimeout(resize, 0); }
    else if (b.hasAttribute("data-ue")){ if (ctx.tab === "w"){ wc.ue = !wc.ue; if (wc.ue) wc.sel = null; } else { cl.ue = !cl.ue; if (cl.ue) cl.sel = null; } commit(); }
    else if (d.stp){ var x = wc[d.stp], n = nN(x) + (+d.d); if (n < 0) return; var c0 = (x.cols || []).length; if (n < c0){ x.cols = x.cols.slice(0, n); x.add = 0; } else x.add = n - c0; commit(); }
    else if (d.joint){ wc.nk.joint = d.joint; commit(); }
    else if (d.jh){ if (d.jh === "pad"){ if (typeof openPad === "function") openPad({title: "根継ぎの高さ", sub: "床から継ぐ所まで", unit: "mm", value: +wc.nk.jh || 600, done: function(v){ if (v > 0){ wc.nk.jh = Math.max(150, Math.min(1800, v)); commit(); ui(); } }}); return; } wc.nk.jh = +d.jh; commit(); }
    else if (b.hasAttribute("data-dlen")){ if (typeof openPad === "function") openPad({title: "土台差し替えの長さ", sub: "差し替える土台の長さ", unit: "m", value: +wc.dodai.len || 1.82, done: function(v){ if (v > 0){ wc.dodai.len = Math.min(30, v); commit(); ui(); } }}); return; }
    else if (d.kin){ wc.dodai.kin = d.kin; commit(d.kin === "mashi" ? "基礎増し打ち（見積書に書きます）" : "ケミカルアンカー（見積書に書きます）"); }
    else return;
    ui();
  });
  /* ---------- 2D（壁＝断面＋正面図、天井＝断面）---------- */
  var FL = {rm: "#ff8a8a", part: "#ffc46b", "new": "#8fb6ff"};
  function stL(P, k){ var A = ctx.view === "aft"; return A ? (P.rm[k] ? "new" : null) : (P.rm[k] ? "rm" : P.part[k] ? "part" : null); }
  function rc(x, y, w, h, c, st, ud){ var a = ud ? ' data-k="' + ud.k + '"' + (ud.i != null ? ' data-i="' + ud.i + '"' : "") + (ud.part ? ' data-p="' + ud.part + '"' : "") : "";
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + Math.max(1, h) + '" fill="' + (st ? FL[st] : c) + '" stroke="' + (st === "rm" ? "#c03030" : st === "new" ? "#2563b0" : "#6b7280") + '" stroke-width=".7"' + a + "/>" + (ud && (w < 8 || h < 8) ? '<rect x="' + (x + w / 2 - Math.max(w, 8) / 2) + '" y="' + (y + h / 2 - Math.max(h, 8) / 2) + '" width="' + Math.max(w, 8) + '" height="' + Math.max(h, 8) + '" fill="transparent"' + a + "/>" : ""); }
  function txt(x, y, t, cls, anc){ return '<text x="' + x + '" y="' + y + '" class="' + (cls || "") + '"' + (anc ? ' text-anchor="' + anc + '"' : "") + ">" + esc(t) + "</text>"; }
  function draw2D(){
    var bx = q(".sv1033"), A = ctx.view === "aft", g = "";
    if (ctx.tab === "w"){
      var P = planW(wc), cs = function(k){ return stL(P, k); };
      var clsK = function(k){ return A ? (P.rm[k] ? "b" : "") : (P.rm[k] ? "r" : ""); };
      /* 断面（左）：外壁｜断熱｜ボード｜クロス。下の方900（一部はがして戻す）は分けて塗る */
      var lay = [["soto", 8, 4, "#9aa3ad"], ["dan", 12, 24, "#a9d3f0"], ["board", 36, 5, "#f1f1ee"], ["cloth", 41, 3, "#faf3e3"]];
      lay.forEach(function(L){ var st = L[0] === "soto" ? null : cs(L[0]), ud = {k: L[0]};
        if (st === "part"){ g += rc(L[1], 30, L[2], 88, L[3], null, ud) + rc(L[1], 118, L[2], 52, L[3], "part", ud); } else g += rc(L[1], 30, L[2], 140, L[3], st, ud); });
      g += rc(8, 20, 28, 10, "#c49a62", null, {k: "keta"}) + rc(8, 170, 28, 8, "#b98f5a", P.dodai ? (A ? "new" : "rm") : null, {k: "dodai"}) + rc(6, 178, 32, 16, "#bdbdb6", null, {k: "kiso"});
      var sl = [["クロス", 44, 50, "cloth"], ["ボード12.5", 39, 66, "board"], ["断熱", 24, 82, "dan"], ["外壁", 10, 98, ""]];
      sl.forEach(function(s){ g += '<line x1="' + s[1] + '" y1="' + s[2] + '" x2="52" y2="' + s[2] + '" stroke="#9ca3af" stroke-width=".6"/>' + txt(54, s[2] + 3.5, (A && P.rm[s[3]] ? "新 " : "") + s[0], s[3] ? clsK(s[3]) : ""); });
      /* 正面図（右）：柱3本・間柱・土台・桁。1820の幅、床から900に点線 */
      var X0 = 126, Wd = 184, k = Wd / 1820, yT = 30, yB = 170, y9 = yB - 900 * (yB - yT) / 2400;
      g += rc(X0 - 6, 20, Wd + 12, 10, "#c49a62", null, {k: "keta"}) + txt(X0 + Wd / 2, 28, "桁", "", "middle");
      [455, 1365].forEach(function(mx){ var x = X0 + mx * k, st = cs("ma"); if (st === "part"){ g += rc(x - 1.5, yT, 3, y9 - yT, "#e0bf86", null, {k: "ma"}) + rc(x - 1.5, y9, 3, yB - y9, "#e0bf86", "part", {k: "ma"}); } else g += rc(x - 1.5, yT, 3, yB - yT, "#e0bf86", st, {k: "ma"}); });
      [0, 910, 1820].forEach(function(cx, i){ var x = X0 + cx * k - 5, nk = wc.nk.cols.indexOf(i) >= 0, kae = wc.kae.cols.indexOf(i) >= 0, sLow = nk || kae ? (A ? "new" : "rm") : null, sUp = kae ? (A ? "new" : "rm") : null;
        g += rc(x, yT, 10, y9 - yT, "#d9b57d", sUp, {k: "col", i: i, part: "up"}) + rc(x, y9, 10, yB - y9, "#d9b57d", sLow, {k: "col", i: i, part: "low"});
        if (nk){ var yj = yB - (+wc.nk.jh || 600) * (yB - yT) / 2400; g += '<line x1="' + (x - 3) + '" y1="' + yj + '" x2="' + (x + 13) + '" y2="' + yj + '" stroke="#1f2937" stroke-width="1.4"/>'; } });
      g += '<line x1="' + (X0 - 8) + '" y1="' + y9 + '" x2="' + (X0 + Wd + 8) + '" y2="' + y9 + '" stroke="#6b7280" stroke-width=".6" stroke-dasharray="3 2"/>' + txt(X0 + Wd + 10, y9 + 3, "900", "", "start");
      g += rc(X0 - 6, yB, Wd + 12, 8, "#b98f5a", P.dodai ? (A ? "new" : "rm") : null, {k: "dodai"}) + txt(X0 + Wd / 2, yB + 6.5, (A && P.dodai ? "新 " : "") + "土台", P.dodai ? (A ? "b" : "r") : "", "middle");
      g += rc(X0 - 8, yB + 8, Wd + 16, 16, "#bdbdb6", null, {k: "kiso"}) + txt(X0 + Wd / 2, yB + 19, "基礎", "", "middle");
      g += txt(X0 + Wd * 0.25, yT + 14, "柱の上＝取り替え", "s", "middle") + txt(X0 + Wd * 0.25, yB - 8, "柱の下＝根継ぎ", "s", "middle");
      bx.innerHTML = '<svg viewBox="0 12 320 186" preserveAspectRatio="xMidYMid meet">' + g + "</svg>";
    } else {
      var Q = planC(cl), cc = function(k){ return stL(Q, k); }, Lx = 10, Rx = 196, Wd2 = Rx - Lx, lb = [];
      var clC = function(k){ return A ? (Q.rm[k] ? "b" : "") : (Q.rm[k] ? "r" : ""); }, nw = function(k){ return A && Q.rm[k] ? "新 " : ""; };
      [0.15, 0.5, 0.85].forEach(function(f){ g += rc(Lx + Wd2 * f - 8, 40, 16, 14, "#c49a62", null, {k: "hari"}); });
      lb.push({t: "梁（選べません）", y: 47, c: ""});
      [0.15, 0.5, 0.85].forEach(function(f){ g += rc(Lx + Wd2 * f - 3, 54, 6, 46, "#d9b57d", cc("tsuri"), {k: "tsuri"}); }); lb.push({t: nw("tsuri") + "吊木", y: 77, c: clC("tsuri")});
      g += rc(Lx, 100, Wd2, 9, "#c9a66b", cc("uke"), {k: "uke"}); lb.push({t: nw("uke") + "野縁受け", y: 104.5, c: clC("uke")});
      for (var i = 0; i < 10; i++) g += rc(Lx + i * (Wd2 - 10) / 9, 109, 10, 10, "#e0bf86", cc("noen"), {k: "noen"}); lb.push({t: nw("noen") + "野縁45", y: 114, c: clC("noen")});
      g += rc(Lx, 119, Wd2, 5, "#f1f1ee", cc("board"), {k: "board"}); lb.push({t: nw("board") + "天井ボード9.5", y: 121.5, c: clC("board")});
      g += rc(Lx, 124, Wd2, 3, "#faf3e3", cc("cloth"), {k: "cloth"}); lb.push({t: nw("cloth") + "仕上げ（クロス）", y: 125.5, c: clC("cloth")});
      if (cl.ue){ g += A ? rc(Lx, 127, Wd2, 3, "#faf3e3", "new") : '<rect x="' + Lx + '" y="127" width="' + Wd2 + '" height="3" fill="#fff" stroke="#9ca3af" stroke-dasharray="3 2" stroke-width=".7"/>'; lb.push({t: (A ? "新 " : "（上に貼る）") + "仕上げ", y: 128.5, c: A ? "b" : ""}); }
      g += txt(Lx + Wd2 / 2, 146, "↑ 部屋から見上げた断面", "s", "middle");
      var ly = -99, tx = ""; lb.forEach(function(o){ var yy = Math.max(o.y, ly + 12); ly = yy; tx += '<line x1="' + (Rx + 2) + '" y1="' + o.y + '" x2="' + (Rx + 10) + '" y2="' + yy + '" stroke="#9ca3af" stroke-width=".6"/>' + txt(Rx + 12, yy + 3.5, o.t, o.c); });
      bx.innerHTML = '<svg viewBox="0 30 320 ' + Math.max(124, ly - 20) + '" preserveAspectRatio="xMidYMid meet">' + g + tx + "</svg>";
    }
  }
  (function(){
    var bx = q(".sv1033"), tm = null, t0 = 0, sx = 0, sy = 0, moved = false, last = "", pid = null;
    var at = function(x, y){ var e = document.elementFromPoint(x, y), t = e && e.closest ? e.closest("[data-k]") : null; return t && bx.contains(t) ? {k: t.getAttribute("data-k"), i: t.hasAttribute("data-i") ? +t.getAttribute("data-i") : null, part: t.getAttribute("data-p") || ""} : null; };
    bx.addEventListener("pointerdown", function(e){ pid = e.pointerId; try { bx.setPointerCapture(e.pointerId); } catch(x){} t0 = Date.now(); sx = e.clientX; sy = e.clientY; moved = false; paint.on = false; last = ""; clearTimeout(tm);
      tm = setTimeout(function(){ if (moved) return; var u = at(sx, sy); if (u && u.k === "col"){ moved = true; last = u.i + u.part; pickU(u, true); try { navigator.vibrate && navigator.vibrate(12); } catch(x){} } }, 450); });
    bx.addEventListener("pointermove", function(e){ if (e.pointerId !== pid) return; if (paint.on){ var u = at(e.clientX, e.clientY), kk = u && u.k === "col" ? u.i + u.part : ""; if (kk && kk !== last){ last = kk; pickU(u, true); } e.preventDefault(); return; } if (Math.hypot(e.clientX - sx, e.clientY - sy) > 8){ moved = true; clearTimeout(tm); } });
    bx.addEventListener("pointerup", function(e){ if (e.pointerId !== pid) return; pid = null; clearTimeout(tm); if (paint.on){ paint.on = false; return; } if (!moved && Date.now() - t0 < 480) pickU(at(e.clientX, e.clientY), false); });
    bx.addEventListener("pointercancel", function(){ pid = null; clearTimeout(tm); paint.on = false; });
    bx.addEventListener("contextmenu", function(e){ e.preventDefault(); });
  })();
  /* ---------- 3D ---------- */
  var T, R, scene, cam, root, picks = [], tags = [], CL = null;
  function setup(){
    T = window.THREE; ctx.T = T;
    try { R = new T.WebGLRenderer({antialias: true, preserveDrawingBuffer: true, alpha: true}); } catch(e){ R = null; }
    if (!R || !R.getContext()){ fail(); return; }
    ctx.R = R; R.setClearColor(0x000000, 0); R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    wrap.insertBefore(R.domElement, wrap.firstChild); var m = q(".msg"); if (m) m.remove();
    scene = new T.Scene(); cam = new T.PerspectiveCamera(32, 1, 0.05, 60);
    scene.add(new T.HemisphereLight(0xffffff, 0xa89f8f, 1.15));
    var s1 = new T.DirectionalLight(0xffffff, 1.0); s1.position.set(3, 6, 5); scene.add(s1);
    var s2 = new T.DirectionalLight(0xffffff, 0.45); s2.position.set(-3, -2, 4); scene.add(s2); var s3 = new T.DirectionalLight(0xffffff, 0.9); s3.position.set(1, -6, 2); scene.add(s3);   /* 天井を下から見上げても暗くならない */
    root = new T.Group(); scene.add(root); bindPtr(R.domElement); resize(); ui();
  }
  function fail(){ ctx.fail = true; ctx.mode = "2d"; var m = q(".msg"); if (m) m.remove(); ui(); }
  function box(x0, x1, y0, y1, z0, z1, color, ud, st, op){
    if (!CL) CL = {red: new T.Color(0xff5050), org: new T.Color(0xffa63d), blue: new T.Color(0x6fa2ff)};
    var g = new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), c = new T.Color(color);
    if (st === "rm") c.lerp(CL.red, 0.62); else if (st === "part") c.lerp(CL.org, 0.55); else if (st === "new") c.lerp(CL.blue, 0.55);
    var m = new T.Mesh(g, new T.MeshStandardMaterial({color: c, roughness: 0.9, metalness: 0, transparent: st === "rm" || !!op, opacity: st === "rm" ? 0.72 : (op || 1)}));
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    var e = new T.LineSegments(new T.EdgesGeometry(g), new T.LineBasicMaterial({color: st === "rm" ? 0xc03030 : st === "new" ? 0x2563b0 : 0x3f4650, transparent: true, opacity: st ? 0.9 : 0.5}));
    e.raycast = function(){}; m.add(e); if (ud){ m.userData = ud; picks.push(m); } root.add(m); return m;
  }
  function tag(t, p, cls){ tags.push({text: t, p: new T.Vector3(p[0], p[1], p[2]), cls: cls || ""}); }
  function split(x0, x1, y0, y1, z0, z1, col, k, st){   /* 一部はがして戻す＝下の方900だけオレンジ */
    if (st === "part"){ box(x0, x1, y0, Math.min(y1, 0.9), z0, z1, col, {k: k}, "part"); if (y1 > 0.9) box(x0, x1, 0.9, y1, z0, z1, col, {k: k}, null); }
    else box(x0, x1, y0, y1, z0, z1, col, {k: k}, st);
  }
  function buildWall(){
    var P = planW(wc), A = ctx.view === "aft", st = function(k){ return stL(P, k); }, cl9 = function(k){ return A ? (P.rm[k] ? "b" : "") : (P.rm[k] ? "r" : ""); }, nw = function(k){ return A && P.rm[k] ? "新 " : ""; };
    var H = 2.4, Y0 = 0.105, W = 1.82;
    var fl = new T.Mesh(new T.PlaneGeometry(6, 6), new T.MeshStandardMaterial({color: 0xd9d6cc, roughness: 1})); fl.rotation.x = -Math.PI / 2; fl.position.set(W / 2, -0.13, 1); root.add(fl);
    box(-0.12, W + 0.12, -0.13, 0, -0.01, 0.13, 0xbdbdb6, {k: "kiso"});
    box(-0.12, W + 0.12, 0, Y0, 0.0075, 0.1125, 0xb98f5a, {k: "dodai"}, P.dodai ? (A ? "new" : "rm") : null);
    box(-0.12, W + 0.12, H, H + 0.18, 0.0075, 0.1125, 0xc49a62, {k: "keta"});
    box(-0.12, W + 0.12, -0.05, H + 0.18, -0.03, 0.0075, 0x9aa3ad, {k: "soto"});
    [0, 0.91, 1.82].forEach(function(x, i){ var nk = wc.nk.cols.indexOf(i) >= 0, kae = wc.kae.cols.indexOf(i) >= 0;
      box(x - 0.0525, x + 0.0525, Y0, 0.9, 0.0075, 0.1125, 0xd9b57d, {k: "col", i: i, part: "low"}, nk || kae ? (A ? "new" : "rm") : null);
      box(x - 0.0525, x + 0.0525, 0.9, H, 0.0075, 0.1125, 0xd9b57d, {k: "col", i: i, part: "up"}, kae ? (A ? "new" : "rm") : null);
      if (nk && !kae){ var yj = (+wc.nk.jh || 600) / 1000; box(x - 0.056, x + 0.056, yj - 0.004, yj + 0.004, 0.004, 0.116, 0x1f2937); } });
    [0.455, 1.365].forEach(function(x){ split(x - 0.015, x + 0.015, Y0, H, 0.0075, 0.1125, 0xe0bf86, "ma", st("ma")); });
    [[0.0525, 0.44], [0.47, 0.8575], [0.9625, 1.35], [1.38, 1.7675]].forEach(function(xx){ split(xx[0], xx[1], Y0, H, 0.012, 0.108, 0xa9d3f0, "dan", st("dan")); });
    split(0, 1.3, Y0, H, 0.1125, 0.125, 0xf1f1ee, "board", st("board"));
    split(0, 0.8, Y0, H, 0.125, 0.128, 0xfaf3e3, "cloth", st("cloth"));
    if (wc.ue){ if (A) box(0, 0.8, Y0, H, 0.128, 0.131, 0xfaf3e3, null, "new"); }
    tag(nw("cloth") + "クロス", [0.4, 1.9, 0.13], cl9("cloth")); tag(nw("board") + "石膏ボード12.5", [1.05, 1.7, 0.125], cl9("board"));
    tag(nw("dan") + "断熱", [1.55, 1.5, 0.11], cl9("dan")); tag(nw("ma") + "間柱", [1.365, 2.1, 0.11], cl9("ma"));
    tag("柱105", [1.82, 1.7, 0.11], ""); tag((A && P.dodai ? "新 " : "") + "土台", [1.6, 0.05, 0.11], P.dodai ? (A ? "b" : "r") : ""); tag("基礎", [1.2, -0.08, 0.13], ""); tag("外壁", [1.9, 1.0, -0.03], ""); tag("桁", [1.0, 2.5, 0.11], "");
    if (wc.nk.cols.length) tag((A ? "新 " : "") + "根継ぎ（" + (wc.nk.joint === "daimochi" ? "台持ち" : "金輪") + "）", [0.91 * wc.nk.cols[0], (+wc.nk.jh || 600) / 1000, 0.12], A ? "b" : "r");
  }
  function buildCeil(){
    var P = planC(cl), A = ctx.view === "aft", st = function(k){ return stL(P, k); }, c9 = function(k){ return A ? (P.rm[k] ? "b" : "") : (P.rm[k] ? "r" : ""); }, nw = function(k){ return A && P.rm[k] ? "新 " : ""; };
    var X = 2.73, Z = 1.82, YC = 2.4;
    [0.3, 1.21, 2.12].forEach(function(x){ box(x - 0.06, x + 0.06, 2.95, 3.13, -0.1, Z + 0.1, 0xc49a62, {k: "hari"}); });
    [0.3, 1.21, 2.12].forEach(function(x){ [0.25, 1.16].forEach(function(z){ box(x - 0.015, x + 0.015, 2.53, 2.95, z - 0.02, z + 0.02, 0xd9b57d, {k: "tsuri"}, st("tsuri")); }); });
    [0.25, 1.16].forEach(function(z){ box(0, X, 2.49, 2.53, z - 0.02, z + 0.02, 0xc9a66b, {k: "uke"}, st("uke")); });
    for (var x = 0.05; x < X; x += 0.303) box(x - 0.0225, x + 0.0225, 2.445, 2.49, 0, Z, 0xe0bf86, {k: "noen"}, st("noen"));
    box(0, X, YC + 0.0325, 2.445, 0, 1.35, 0xf1f1ee, {k: "board"}, st("board"));
    box(0, X, YC + 0.03, YC + 0.0325, 0, 0.85, 0xfaf3e3, {k: "cloth"}, st("cloth"));
    if (cl.ue && A) box(0, X, YC + 0.027, YC + 0.03, 0, 0.85, 0xfaf3e3, null, "new");
    tag(nw("cloth") + "仕上げ（クロス）", [0.5, YC + 0.03, 0.5], c9("cloth")); tag(nw("board") + "天井ボード9.5", [1.6, YC + 0.035, 1.2], c9("board"));
    tag(nw("noen") + "野縁45（@303）", [2.4, 2.46, 1.6], c9("noen")); tag(nw("uke") + "野縁受け（@910）", [0.6, 2.51, 1.16], c9("uke"));
    tag(nw("tsuri") + "吊木（@910）", [1.21, 2.75, 1.16], c9("tsuri")); tag("梁", [2.12, 3.04, 1.8], "");
  }
  function rebuild(){ if (!R) return; scene.remove(root); root.traverse(function(o){ if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); root = new T.Group(); scene.add(root); picks = []; tags = []; if (ctx.tab === "w") buildWall(); else buildCeil(); draw(); }
  function placeCam(){ var v = V(); cam.position.set(v.tx + v.d * Math.cos(v.el) * Math.sin(v.az), v.ty + v.d * Math.sin(v.el), v.tz + v.d * Math.cos(v.el) * Math.cos(v.az)); cam.lookAt(v.tx, v.ty, v.tz); }
  function draw(){
    if (!R || ctx.mode === "2d") return; placeCam(); R.render(scene, cam);
    var w = wrap.clientWidth, h = wrap.clientHeight, tb = q(".tags"); tb.innerHTML = "";
    var na = q(".na"), md = q(".md1033"), placed = [{x: na.offsetLeft - 4, y: 0, w: na.offsetWidth + 8, h: na.offsetTop + na.offsetHeight + 3}, {x: 0, y: 0, w: md.offsetLeft + md.offsetWidth + 4, h: md.offsetTop + md.offsetHeight + 3}];
    tags.map(function(t){ var p = t.p.clone().project(cam); return {t: t, x: (p.x + 1) / 2 * w + 6, y: (1 - p.y) / 2 * h, z: p.z}; }).filter(function(o){ return o.z < 1 && o.y > -10 && o.y < h + 10; }).sort(function(a, b){ return a.y - b.y; }).forEach(function(o){
      var d = document.createElement("div"); d.className = "tag " + o.t.cls; d.textContent = o.t.text; tb.appendChild(d);
      var ww = d.offsetWidth, hh = 17, x = Math.max(2, Math.min(o.x, w - ww - 4)), yy = o.y - hh / 2;
      for (var k = 0; k < 3; k++) placed.forEach(function(qq){ if (x < qq.x + qq.w && x + ww > qq.x && yy < qq.y + qq.h && yy + hh > qq.y) yy = qq.y + qq.h + 1; });
      if (yy > h - hh){ d.remove(); return; }
      d.style.left = x + "px"; d.style.top = yy + "px"; placed.push({x: x, y: yy, w: ww, h: hh});
    });
  }
  function resize(){ if (!R) return; var w = wrap.clientWidth || 320, h = wrap.clientHeight || 300; R.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); rebuild(); }
  ctx.resize = resize;
  var rc0 = null, mv = null;
  function hit(cx, cy){ if (!rc0){ rc0 = new T.Raycaster(); mv = new T.Vector2(); } var b = R.domElement.getBoundingClientRect(); mv.set((cx - b.left) / b.width * 2 - 1, -((cy - b.top) / b.height) * 2 + 1); rc0.setFromCamera(mv, cam); var hh = rc0.intersectObjects(picks, false)[0]; return hh ? hh.object.userData : null; }
  function bindPtr(cv){
    var pts = new Map(), t0 = 0, moved = false, lp = null, pinch0 = 0, d0 = 0, last = "";
    cv.addEventListener("pointerdown", function(e){
      try { cv.setPointerCapture(e.pointerId); } catch(er){} pts.set(e.pointerId, {x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY});
      if (pts.size === 1){ t0 = Date.now(); moved = false; clearTimeout(lp); var cx = e.clientX, cy = e.clientY; paint.on = false; last = "";
        lp = setTimeout(function(){ if (!moved && pts.size === 1){ var u = hit(cx, cy); if (u && u.k === "col"){ moved = true; last = u.i + u.part; pickU(u, true); try { navigator.vibrate && navigator.vibrate(12); } catch(er){} } } }, 450); }
      if (pts.size === 2){ clearTimeout(lp); moved = true; var ab = Array.from(pts.values()); pinch0 = Math.hypot(ab[0].x - ab[1].x, ab[0].y - ab[1].y); d0 = V().d; }
    });
    var onMove = function(e){
      if (!cv.isConnected){ pts.clear(); return; } var p = pts.get(e.pointerId); if (!p) return; var dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (paint.on && pts.size === 1){ var u = hit(e.clientX, e.clientY), kk = u && u.k === "col" ? u.i + u.part : ""; if (kk && kk !== last){ last = kk; pickU(u, true); } return; }
      if (Math.hypot(p.x - p.sx, p.y - p.sy) > 8){ moved = true; clearTimeout(lp); }
      var v = V(), lo = ctx.tab === "c" ? -1.45 : 0.02, hi = ctx.tab === "c" ? -0.08 : 1.3;
      if (pts.size === 1 && moved){ v.az -= dx * 0.008; v.el = Math.max(lo, Math.min(hi, v.el + dy * 0.006)); draw(); }
      else if (pts.size === 2){ var ab = Array.from(pts.values()), d = Math.hypot(ab[0].x - ab[1].x, ab[0].y - ab[1].y); if (pinch0 > 0){ v.d = Math.max(1.2, Math.min(9, d0 * pinch0 / d)); draw(); } }
    };
    var up = function(e){ if (!pts.has(e.pointerId)) return; var was = pts.size; pts.delete(e.pointerId); clearTimeout(lp); if (paint.on){ if (!pts.size) paint.on = false; return; } if (was === 1 && !moved && Date.now() - t0 < 480) pickU(hit(e.clientX, e.clientY), false); };
    var cancel = function(e){ if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); clearTimeout(lp); paint.on = false; };
    window.addEventListener("pointermove", onMove); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", cancel);
    ctx.unbind = function(){ window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", cancel); };
    cv.addEventListener("wheel", function(e){ e.preventDefault(); var v = V(); v.d = Math.max(1.2, Math.min(9, v.d * (1 + e.deltaY * 0.001))); draw(); }, {passive: false});
    cv.addEventListener("contextmenu", function(e){ e.preventDefault(); });
  }
  ctx.pick = pickU; ctx.state = function(){ return {wc: wc, cl: cl}; };
  ctx.watch = setInterval(function(){ var md = document.getElementById("modal"); if (C === ctx && (!el.isConnected || !md || md.hidden)) dispose(); }, 1500);
  ui();
  loadThree().then(function(ok){ if (C !== ctx) return; if (ok) setup(); else fail(); });
}
(function(){ if (document.getElementById("wc1034css")) return; var c = document.createElement("style"); c.id = "wc1034css";
  c.textContent = ".wc1034 .lb1034{font-size:13px;font-weight:800;flex:1 1 auto}.wc1034 .kin1034{font-size:11.5px;color:#374151;background:#fff8e6;border:1px solid #f0d9a0;border-radius:9px;padding:6px 8px;margin-top:6px;line-height:1.55}.wc1034 .sv1033 text.s{font-size:8.5px;fill:#6b7280;font-weight:700}.wc1034 .g2 .o[data-tab]{min-height:40px;font-size:14px}";
  document.head.appendChild(c); })();
window.WC1034 = {mount: mount, dispose: dispose, planW: planW, planC: planC, initW: initW, initC: initC, syncEx: syncEx, mat: mat, danOn: danOn, short: short, ctx: function(){ return C; }};
})();
