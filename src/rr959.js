// @block rr959
/* ===== CAD-959：部屋ごとの「3Dで選ぶ」床（翔伍 12/07 の打ち合わせ。引き継ぎ-3Dで選ぶ床壁天井-1207）=====
   部屋を押す →「○○の仕上げ」の一番上に ①今の床 ②あとの床 ＋ 3D。押す＝そこから上ぜんぶやり直す、長押しでなぞる＝1本ずつ。
   持ち方：部屋の仕上げ S.roomFin の1件に rr ＝ {now, aft, sel, ones:{"neda:3":{k,i}}, ue, oki}。
     部屋は位置で持つ（cid は描き直すと変わるので、今の S.roomFin と同じ持ち方にした）。
   計算：RR959.plan(rr, ㎡) が「はがす・新しく作る・高さ合わせ・見積の行」を1か所で決める。見積はこれを見る（二重計算しない）。
     今までの f（rfFloor の値）も近い物を入れておく（図面・立体など他の所が使うため）。
   CAD-1033（翔伍 12/09「仕様の床」）：［3D｜2D］の切り替え（2D＝断面の絵。押す・長押しですべらせる、は3Dと同じ。選んだ物は同じ rr）と
     ［部屋ぜんぶ｜一部だけ］（上から見た部屋の絵で指で引っぱって四角 → 数字で直す。rr.rect＝[x0,y0,x1,y1] 図面のmm）。一部だけの時、見積はその広さ（RR959.rectA）
   壁・天井は src/wc1034.js */
(function(){
  var ORD = ["fin", "ply", "neda", "obiki", "tsuka"], NM = {fin: "仕上げ", ply: "下地板", neda: "根太", obiki: "大引", tsuka: "束"};
  var FIN = {wood: {n: "フローリング", t: 12, c: 0xc99a68}, tatami: {n: "畳", t: 55, c: 0xbfc882}, cf: {n: "CF", t: 4, c: 0xe8e4da}};
  var PLY = {wood: {n: "合板", t: 12, c: 0xe6d3ad}, tatami: {n: "荒床", t: 12, c: 0xd6bb8a}, cf: {n: "合板", t: 12, c: 0xe6d3ad}};
  var NE = 45, CUR2NOW = {wood: "wood", tatami: "tatami", cf: "cf", dobuki: "doma"}, NOW2CUR = {wood: "wood", tatami: "tatami", cf: "cf", doma: "dobuki"};
  var WOODT = ["flComp", "flSheet", "flMuku", "flMuku30", "flHerring"], CFT = ["flCF", "floorFin", "flCarpet"];   /* CAD-1124：タイルカーペットも「CF・タイル」の仲間（置き床・OAフロアの上など。今までは3Dの床を触るとCFに戻されていた） */
  function clone(o){ return JSON.parse(JSON.stringify(o)); }
  /* ===== CAD-965（翔伍 12/07「布基礎の時防湿フィルムを敷く。除湿剤を敷き詰める、炭…住宅用思い当たるものいれて」「立体にも表示できるね」）=====
     ④ 床下でやる事。rr.gnd＝床下の地面（soil 土／con コンクリート）、rr.yk＝{film, con, chosi, sumi, ari, dan, kanki}。土間の部屋には出さない。
     あり得ない組み合わせは止める：地面がコンクリートなら防湿フィルム・防湿コンクリートは出さない／防湿コンクリートの下のフィルムは込み／調湿材と木炭はどちらか1つ。
     二重計算しない：仕様の床断熱（S.danF）で数える部屋、白蟻の補修（S.hgAri）を見る時は「込み」にして数えない。見積は mat の最後の ykMat だけ */
  var YK = [["film", "防湿フィルム"], ["con", "防湿コンクリート"], ["chosi", "調湿材（除湿剤）"], ["sumi", "調湿木炭"], ["ari", "防蟻処理"], ["dan", "床断熱"], ["kanki", "床下換気扇"]];
  var YKN = {film: "防湿フィルム 0.15mm", con: "防湿コンクリート 60mm", chosi: "調湿材（除湿剤）", sumi: "調湿木炭", ari: "防蟻処理（土・木）", dan: "床断熱（大引の間）", kanki: "床下換気扇"};
  var YKKEY = {film: "ykFilm", con: "kisoBoshitsu", chosi: "ykChosi", sumi: "ykSumi", ari: "bouiBouyou", dan: "danF", kanki: "ykKanki"};
  var YKINC = {film: "防湿コンクリートの下に入っています", ari: "白蟻の補修（防蟻込み）に入っています", dan: "仕様の床断熱で入っています"};
  function ykOn(rr){ var y = (rr && rr.yk) || {}; return Object.keys(y).some(function(k){ return y[k]; }); }
  function ykState(rr, P){
    var g = rr.gnd || "soil", y = rr.yk || {}, o = {};
    YK.forEach(function(it){ o[it[0]] = y[it[0]] ? "on" : "off"; });
    if (g === "con"){ o.film = "hide"; o.con = "hide"; }
    else if (y.con) o.film = "inc";
    try { if (S.hgAri === "maybe") o.ari = "inc"; if (S.danF && P && P.dan) o.dan = "inc"; } catch(e){}
    return o;
  }
  function nmF(k){ return k === "tatami" ? "畳" : k === "cf" ? "CF・タイル" : "フローリング"; }

  /* 今の設定（rr が無い部屋）から、最初の選び方を作る */
  function init(e){
    e = e || {};
    if (e.rr) { var r0 = clone(e.rr); r0.ones = r0.ones || {}; return r0; }
    var now = CUR2NOW[e.cur || S.rfCur || "wood"] || "wood", f = e.f || S.rfFloor || "fin", t = e.t || S.flType || "";
    var aft = CFT.indexOf(t) >= 0 ? "cf" : WOODT.indexOf(t) >= 0 ? "wood" : "none";
    var rr = {now: now, aft: aft, sel: null, ones: {}, ue: false, oki: f === "oki"};
    if (now === "doma"){ if (f === "none") rr.aft = "none"; else if (rr.aft === "none") rr.aft = "wood"; return rr; }
    if (now === "tatami" && rr.aft === "none" && f !== "none") rr.aft = "wood";
    rr.sel = {none: null, fin: now === "tatami" ? "fin" : null, base: now === "tatami" ? "fin" : null, strip: "ply", tat: "fin", joist: "neda", frame: "obiki", "new": "obiki", oki: "obiki"}[f];
    if (rr.sel === undefined) rr.sel = null;
    if ((f === "fin" || f === "base") && now !== "tatami") rr.ue = true;
    return rr;
  }

  /* 計算（mm）。area＝部屋の㎡ */
  function plan(rr, area){
    var P = plan0(rr, area); rr = rr || {};
    P.yk = []; P.gnd = rr.gnd || "soil";
    if ((rr.now || "wood") === "doma") return P;
    var st = ykState(rr, P);
    YK.forEach(function(it){ if (st[it[0]] === "on") P.yk.push(it[0]); });
    if (P.yk.length) P.chips = P.chips.concat([["b", "床下：" + P.yk.map(function(k){ return YKN[k]; }).join("・")]]);
    return P;
  }
  function plan0(rr, area){
    rr = rr || {}; area = +area || 0;
    var now = rr.now || "wood", fa = rr.aft === "none" || !rr.aft ? now : rr.aft;
    var P = {now: now, fa: fa, rm: {}, part: {}, warn: "", adjM: null, adjTxt: "", neH: NE, f: "none", finNew: false, finKind: null, ft: rr.ft || "",
             demoA: 0, tatTear: false, ones: {neda: 0, obiki: 0, tsuka: 0}, nin: [], car: false, dan: false, legacy: false, txt: "", chips: []};
    if (now === "doma"){
      if (rr.aft === "none" || !rr.aft){ P.txt = "土間のまま（床は工事なし）"; return P; }
      P.f = rr.oki ? "oki" : "new"; P.legacy = !!rr.oki; P.finNew = true; P.finKind = fa; P.car = true; P.dan = true;
      if (rr.oki && rr.ok) P.ok = rr.ok;   /* CAD-1124：置き床の組み方（src/ok1124.js）。無い時は今までの計算（支持脚＋PB20） */
      var okN23 = rr.oki && rr.ok && window.OK1124 ? "（" + OK1124.name(rr.ok) + "）" : "";
      if (!rr.oki){ ORD.forEach(function(q){ P.rm[q] = true; }); P.nin.push(["床組", area * 0.12]); }   /* 土間の上は束から全部新しく（解体なし） */
      P.txt = "土間の上に" + (rr.oki ? "置き床" : "木で床を組んで") + "、" + nmF(fa);
      P.chips = [["b", "新設：" + (rr.oki ? "置き床" + okN23 : "束・大引・根太・" + PLY[fa].n + "12") + "・" + nmF(fa)]];
      return P;
    }
    if (rr.ue){
      var k = !rr.aft || rr.aft === "none" ? (now === "cf" ? "cf" : "wood") : rr.aft === "cf" ? "cf" : "wood";
      P.f = "fin"; P.finNew = true; P.finKind = k; P.fa = k;
      P.txt = "今の床の上に " + nmF(k) + " を貼る（はがさない）";
      P.chips = [["b", "新設：" + nmF(k)], ["", "床が " + FIN[k].t + "mm 上がる：ドアの下・見切りに注意"]];
      return P;
    }
    var ok = Object.keys(rr.ones || {}).map(function(q){ return rr.ones[q]; });
    if (ok.length){
      ok.forEach(function(o){ if (P.ones[o.k] != null) P.ones[o.k]++; });
      var mi = Math.min.apply(null, ok.map(function(o){ return ORD.indexOf(o.k); }));
      for (var j = 0; j < mi; j++) P.part[ORD[j]] = true;
      var L = ORD.filter(function(q){ return P.ones[q]; }).map(function(q){ return NM[q] + " " + P.ones[q] + "本"; }).join("・");
      P.f = P.ones.obiki || P.ones.tsuka ? "frame" : "joist"; P.car = true;
      P.nin.push(["床の部材 取り替え（1本ずつ）", Math.round((P.ones.neda * 0.2 + P.ones.obiki * 0.4 + P.ones.tsuka * 0.15) * 100) / 100]);
      P.txt = L + " を選んで取り替え（上の床は一部はがして戻す）";
      P.chips = [["r", "撤去：" + L], ["y", "一部はがして戻す：上の床"], ["b", "新設：" + L]];
      return P;
    }
    var i = ORD.indexOf(rr.sel);
    if (i < 0){ P.txt = "床は工事なし（絵を押すと選べます）"; return P; }
    for (var jj = 0; jj <= i; jj++) P.rm[ORD[jj]] = true;
    var FL0 = NE + PLY[now].t + FIN[now].t, adj = 0;
    P.finNew = true; P.finKind = fa; P.car = true;
    if (P.rm.neda){
      if (P.rm.obiki){ P.neH = NE; P.neNote = "高さは束で合わせる"; }
      else { P.neH = FL0 - FIN[fa].t - PLY[fa].t; if (P.neH < 30) P.warn = "根太が " + P.neH + "mm になり細すぎます。大引から選んでください"; }
    }
    else if (P.rm.ply) adj = FL0 - (NE + PLY[fa].t + FIN[fa].t);
    else adj = FL0 - (NE + PLY[now].t + FIN[fa].t);
    if (adj > 3){
      if (P.rm.ply && adj >= 15){ P.adjM = {neda: adj, under: true}; P.adjTxt = "根太の上に高さ合わせの材 " + adj + "mm"; }   /* 下地板もはがす時は、根太の上で高さを合わせる（合板を2枚にしない） */
      else if (adj >= 24){ P.adjM = {neda: adj - 12, ply: 12}; P.adjTxt = "高さ合わせの根太 " + (adj - 12) + "mm ＋ 合板12"; }
      else { P.adjM = {ply: adj}; P.adjTxt = "合板 " + adj + "mm で高さ合わせ"; }
    } else if (adj < -3) P.warn = (fa === "tatami" ? "畳" : "仕上げ") + "の方が厚いので、床が " + (-adj) + "mm 上がります。下地（" + PLY[now].n + "・根太）から選ぶと高さを合わせられます";
    /* 今までの f（他の画面用） */
    P.f = P.rm.obiki ? "frame" : P.rm.neda ? "joist" : now === "tatami" ? "tat" : "strip";
    /* 解体 */
    if (now === "tatami"){ P.tatTear = true; if (P.rm.ply) P.demoA = 1; }
    else P.demoA = 1;
    /* 大工の手間（人工）。今までの決め方（床組0.12・根太0.06・合板0.03 /㎡）にそろえる */
    if (P.rm.obiki) P.nin.push(["床組", area * 0.12]); else if (P.rm.neda) P.nin.push(["床組（根太）", area * 0.06]); else if (P.rm.ply) P.nin.push(["床下地合板", area * 0.03]);
    if (P.adjM) P.nin.push(["床 高さ合わせ", area * 0.03]);
    P.dan = !!P.rm.obiki;
    /* 文 */
    var n0 = {fin: FIN[now].n, ply: PLY[now].n, neda: "根太", obiki: "大引", tsuka: "束"};
    var rmL = ORD.filter(function(q){ return P.rm[q]; }), keep = ORD.filter(function(q){ return !P.rm[q]; }).map(function(q){ return n0[q]; });
    var nw = rmL.map(function(q){ return q === "fin" ? FIN[fa].n : q === "ply" ? PLY[fa].n : q === "neda" && P.neH !== NE ? "根太（" + P.neH + "mm）" : n0[q]; });
    P.txt = rmL.map(function(q){ return n0[q]; }).join("・") + "をはがして、" + (P.rm.neda && !P.rm.obiki && P.neH !== NE ? "根太で床の高さを合わせ、" : P.adjTxt ? P.adjTxt + "、" : "") + (fa === "tatami" ? PLY.tatami.n + "＋畳" : PLY[fa].n + "＋" + FIN[fa].n);
    P.chips = [["r", "撤去：" + rmL.map(function(q){ return n0[q]; }).join("・")], ["b", "新設：" + nw.join("・") + (P.adjM ? "・高さ合わせ" : "")]].concat(keep.length ? [["", "そのまま：" + keep.join("・")]] : []);
    return P;
  }
  /* 部屋の一覧に出す短い文 */
  function short(e){
    var s0 = short0(e), rr = e && e.rr; if (!rr || rr.now === "doma") return s0;
    var n = plan(rr, 0).yk.length; return n ? s0 + "・床下" + n : s0;
  }
  function short0(e){
    var rr = e && e.rr; if (!rr) return "";
    var P = plan(rr, 0);
    if (rr.now === "doma") return rr.aft === "none" || !rr.aft ? "土間のまま" : "土間に" + (rr.oki ? "置き床" : "床") + "・" + nmF(P.fa);
    if (rr.ue) return "上に貼る・" + nmF(P.fa);
    var ok = Object.keys(rr.ones || {}).length; if (ok) return ORD.filter(function(q){ return P.ones[q]; }).map(function(q){ return NM[q] + P.ones[q] + "本"; }).join("・") + " 取り替え";
    if (!rr.sel) return "工事なし";
    return (rr.sel === "fin" ? (rr.now === "tatami" ? "畳から" : "仕上げから") : NM[rr.sel] + "から") + "・" + nmF(P.fa);
  }
  /* 床の仕上げの種類（e.t）。選んでいる物が合わない時だけ替える */
  function ftFor(P, t){
    if (!P.finNew || P.finKind === "tatami") return t || "";
    if (P.finKind === "cf") return CFT.indexOf(t) >= 0 ? t : "flCF";
    return WOODT.indexOf(t) >= 0 ? t : "flComp";
  }

  /* ===== 見積（scMaterials から呼ぶ）。A＝{lum, sheet, rows, ap, simplePrice, joistFrame, work, fmt} ===== */
  function mat(sc, A){ mat0(sc, A); ykMat(sc, A); }
  function ykMat(sc, A){
    var P = sc.rp; if (!P || !P.yk || !P.yk.length) return;
    var a = +sc.area || 0;
    P.yk.forEach(function(k){
      if (k === "kanki") A.work("ykKanki", "床下換気扇（本体・取付・電源）", 1, "台", "1台（床下の湿気を外へ出す）");
      else if (a > 0) A.work(YKKEY[k], "床下 " + YKN[k], a, "㎡");
    });
  }
  function mat0(sc, A){
    var P = sc.rp; if (!P || P.legacy) return;
    var a0 = sc.area, nSh = Math.ceil(a0 / 1.6562 * 1.05), PIL = +S.pil || 105, sec = function(h){ return h <= 45 ? 45 : h <= 60 ? 60 : 90; };
    var o = P.ones, tot = o.neda + o.obiki + o.tsuka;
    if (tot){
      var dim = sc.dim && sc.dim[0] > 0 ? sc.dim : [3640, 3640], wf = dim[0] - PIL, hf = dim[1] - PIL, lo = Math.max(wf, hf), sh = Math.min(wf, hf);
      var along = S.obikiDir === "short" ? sh : lo, across = S.obikiDir === "short" ? lo : sh; if (along > 4000 && across <= 4000){ var t0 = along; along = across; across = t0; }
      if (o.neda) A.lum("taruki", "床根太（取り替え）", 45, 45, Array(o.neda).fill(Math.round(across)), "45×45・" + o.neda + "本×" + A.fmt(across) + "mm（傷んだ所だけ1本ずつ）", false);
      if (o.obiki) A.lum("obiki", "大引（取り替え）", 105, 105, Array(o.obiki).fill(Math.round(along - PIL + 30)), "105角・" + o.obiki + "本（大入れ両端30）", false);
      if (o.tsuka){ var p = A.simplePrice("鋼製束"); A.rows.push(Object.assign({name: "鋼製束（取り替え）", spec: o.tsuka + "本", qty: o.tsuka + "本"}, A.ap(p, o.tsuka), {fix: {kind: "simple", cat: "鋼製束", name: "鋼製束"}})); }
      var pl = Math.ceil(o.neda / 3) + o.obiki + Math.ceil(o.tsuka / 3);
      A.work("fukkyu", "床の一部はがし戻し（部材の取り替え）", pl, "か所", "根太3本で1か所・大引1本で1か所・束3本で1か所 ＝ " + pl + "か所");
      return;
    }
    if (P.rm.obiki){
      var JR = sc.jr();
      A.lum("obiki", "大引", 105, 105, JR.raw.map(function(L){ return L - PIL + 30; }), "105角・910間隔", false);   /* CAD-1186：大引は105角が基本 */
      if (P.rm.tsuka){ var pp = A.simplePrice("鋼製束"); A.rows.push(Object.assign({name: "鋼製束", spec: "910間隔", qty: JR.posts + "本"}, A.ap(pp, JR.posts), {fix: {kind: "simple", cat: "鋼製束", name: "鋼製束"}})); }
    }
    if (P.rm.neda) A.joistFrame(sc, sec(Math.max(30, P.neH)), "床根太" + (P.neH < 30 ? "（※高さが合いません）" : P.neH !== NE ? "（高さ " + P.neH + "mm）" : ""));
    if (P.rm.ply) A.sheet("構造用合板", 12, P.fa === "tatami" ? "床 荒床 12mm（畳の下）" : "床 下地合板 12mm", 910, 1820, nSh, "床 " + A.fmt(a0, 1) + "㎡");
    if (P.adjM){
      if (P.adjM.neda) A.joistFrame(sc, sec(P.adjM.neda), "床 高さ合わせ 根太（" + P.adjM.neda + "mm" + (P.adjM.under ? "・根太の上" : "") + "）");
      if (P.adjM.ply){ var tk = [9, 12, 15, 18, 21, 24].filter(function(x){ return x >= P.adjM.ply - 1.5; })[0] || 24;
      A.sheet("構造用合板", tk, "床 高さ合わせ 合板 " + tk + "mm" + (tk !== P.adjM.ply ? "（すき間 " + P.adjM.ply + "mm）" : ""), 910, 1820, nSh, "床 " + A.fmt(a0, 1) + "㎡"); }
    }
  }

  /* ===== 3D の画面 ===== */
  var C3 = null;   /* {cid, el, ...} 開いている部屋の1つだけ */
  var threeP = null;
  function loadThree(){
    if (window.THREE) return Promise.resolve(true);
    if (threeP) return threeP;
    threeP = new Promise(function(res){
      setTimeout(function(){
        try {
          var bin = atob(document.getElementById("threeSrc254").textContent.replace(/\s+/g, "")), by = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) by[i] = bin.charCodeAt(i);
          var sc = document.createElement("script"); sc.textContent = new TextDecoder("utf-8").decode(by); document.head.appendChild(sc);
        } catch(e){}
        if (!window.THREE) threeP = null;
        res(!!window.THREE);
      }, 20);
    });
    return threeP;
  }
  function dispose(){
    if (!C3) return;
    try { clearInterval(C3.watch); } catch(e){}
    try { if (C3.unbind) C3.unbind(); } catch(e){}
    try { if (C3.R){ C3.R.dispose(); if (C3.R.forceContextLoss) C3.R.forceContextLoss(); } } catch(e){}
    C3 = null;
  }

  /* ===== CAD-1033：一部だけ（四角）。部屋のマス目と四角の重なりで広さを出す（L字の部屋でも部屋の外は数えない）===== */
  function cellsOf(r){
    var R = null; try { R = roomsCalc(); } catch(e){} if (!R || !r || !r.cells) return null;
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, C = [];
    r.cells.forEach(function(c){ var i = c % R.NX, j = (c - i) / R.NX, cx = R.b.x0 + i * R.st, cy = R.b.y0 + j * R.st; C.push([cx, cy]); x0 = Math.min(x0, cx); y0 = Math.min(y0, cy); x1 = Math.max(x1, cx + R.st); y1 = Math.max(y1, cy + R.st); });
    return {C: C, st: R.st, bb: {x0: x0, y0: y0, x1: x1, y1: y1}};
  }
  function rectA(r, rc){
    if (!rc || rc.length !== 4) return null; var K = cellsOf(r); if (!K) return null;
    var x0 = Math.min(rc[0], rc[2]), x1 = Math.max(rc[0], rc[2]), y0 = Math.min(rc[1], rc[3]), y1 = Math.max(rc[1], rc[3]), A = 0, cnt = 0;
    K.C.forEach(function(p){ var ow = Math.max(0, Math.min(x1, p[0] + K.st) - Math.max(x0, p[0])), oh = Math.max(0, Math.min(y1, p[1] + K.st) - Math.max(y0, p[1])); if (ow > 0 && oh > 0){ A += ow * oh; cnt++; } });
    var full = K.C.length * K.st * K.st, k = full > 0 && r.area > 0 ? r.area * 1e6 / full : 1;   /* 部屋の㎡（芯々の合わせ）に比率でそろえる */
    var a = A / 1e6 * k; if (!(a > 0)) return null;
    return {a: Math.round(a * 100) / 100, w: x1 - x0, h: y1 - y0, bb: {x0: x0, y0: y0, x1: x1, y1: y1, w: x1 - x0, h: y1 - y0}, poly: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]};
  }

  /* host：入れる場所、r：部屋、getE：今の部屋の仕上げ、commit(rr, plan)：保存 */
  function mount(host, r, getE, commit){
    if (!host) return;
    if (C3 && C3.cid === r.cid && C3.el){ host.appendChild(C3.el); C3.getE = getE; C3.commit = commit; C3.reload(); C3.ui(); C3.resize(); return; }
    dispose();
    var el = document.createElement("div"); el.className = "rr959";
    el.innerHTML = '<div class="lab">① 今の床</div><div class="g" data-g="now">' + [["wood", "フローリング"], ["tatami", "畳"], ["cf", "CF・タイル"], ["doma", "土間"]].map(function(x){ return '<button type="button" class="o" data-now="' + x[0] + '">' + x[1] + "</button>"; }).join("") +
      '</div><div class="lab">② あとの床</div><div class="g" data-g="aft">' + [["wood", "フローリング"], ["tatami", "畳"], ["cf", "CF・タイル"], ["none", "今のまま"]].map(function(x){ return '<button type="button" class="o" data-aft="' + x[0] + '">' + x[1] + "</button>"; }).join("") +
      '</div><div class="g2" data-pa style="margin-top:8px"><button type="button" class="o" data-pav="all">部屋ぜんぶ</button><button type="button" class="o" data-pav="part">一部だけ</button></div><div data-rect1033 style="display:none"></div>' +
      '<div class="lab" data-q3>③ どこからやり直す？　絵を押す</div>' +
      '<div class="wrap"><div class="tags"></div><div class="sv1033" style="display:none"></div><div class="md1033"><button type="button" data-md1033="3d" class="on">3D</button><button type="button" data-md1033="2d">2D</button></div><div class="na"><button type="button" data-na="now" class="on">今</button><button type="button" data-na="aft">あと</button></div><div class="flash"></div><div class="msg">立体を用意しています…</div></div>' +
      '<div class="hint" data-hint1033>1本指で回す・2本指で拡大・押して選ぶ・長押しのまま指をすべらせて何本でも選ぶ</div>' +
      '<button type="button" class="o ue" data-ie968>🏠 家全体の骨組みで見る</button>' +
      '<div class="fb" data-fb style="display:none"></div>' +
      '<button type="button" class="o ue" data-ue>＋ 上に貼る（今の床はそのまま）</button><div class="g2" data-oki style="display:none"><button type="button" class="o" data-okv="0">木で床を組む</button><button type="button" class="o" data-okv="1">置き床</button></div><button type="button" class="o ue" data-ok1124 style="display:none"></button>' +
      '<div class="leg"><span><i style="background:#ff8a8a"></i>はがす</span><span><i style="background:#ffc46b"></i>一部はがして戻す</span><span><i style="background:#8fb6ff"></i>新しく作る</span><span><i style="background:#ddd;border:1px solid #bbb"></i>そのまま</span></div>' +
      '<div data-ykw><div class="lab">④ 床下でやる事 <small style="font-weight:600;color:#6b7280">押すと「あと」の立体と見積に入ります</small></div>' +
      '<div class="g2" style="margin-top:0;align-items:center"><span style="font-size:12px;font-weight:800;color:#374151;flex:0 0 auto">今の床下の地面</span><button type="button" class="o" data-gnd="soil">土</button><button type="button" class="o" data-gnd="con">コンクリート</button></div>' +
      '<div class="g" style="grid-template-columns:repeat(2,1fr);margin-top:6px">' + YK.map(function(it){ return '<button type="button" class="o" data-yk="' + it[0] + '">' + it[1] + "</button>"; }).join("") + '</div>' +
      '<div class="hint" data-ykh style="display:none"></div></div>' +
      '<div class="r9res"></div>';
    host.appendChild(el);
    var q = function(s){ return el.querySelector(s); }, wrap = q(".wrap");
    var ctx = {cid: r.cid, el: el, getE: getE, commit: commit, view: "now", V: {az: 0.72, el: 0.62, d: 6.2, tx: 1.3, ty: 0.25, tz: 0.85}};
    C3 = ctx;
    var rr = init(getE());
    function aR(){ var q = rr && rr.rect ? rectA(r, rr.rect) : null; return q ? q.a : r.area; }   /* CAD-1033：一部だけの時はその広さ */
    function save1(msg){ var e = ctx.getE() || {}; rr.ft = ftFor(plan(rr, aR()), e.t || S.flType || ""); ctx.commit(clone(rr), plan(rr, aR())); if (msg) flash(msg); }
    function flash(t){ var f = q(".flash"); f.textContent = t; f.style.display = "block"; clearTimeout(flash.tm); flash.tm = setTimeout(function(){ f.style.display = "none"; }, 1600); }
    function openOk1124(){   /* CAD-1124：置き床の組み方を決める画面（src/ok1124.js）。決めたら rr.ok に入れる */
      if (!window.OK1124) return;
      var e = ctx.getE() || {}, P0 = plan(rr, aR()), fk = P0.fa === "tatami" ? "tatami" : (rr.ft || e.t || S.flType || "floorFin"), bw = 0, bh = 0, nm = "";
      var PIL = +S.pil || 105, a23 = aR(), per23 = 0;   /* 材料の目安は、見積（scMaterials → okiRows）と同じ広さ・寸法で数える */
      try { if (rr.rect){ var q23 = rectA(r, rr.rect); bw = q23.w - PIL; bh = q23.h - PIL; per23 = 2 * (q23.w + q23.h); }
        else { var m23 = roomStats(S.ch).filter(function(x){ return x.cid === r.cid; })[0], c23 = coreBB951(m23); bw = c23.w - PIL; bh = c23.h - PIL; per23 = m23.per; a23 = m23.area; } } catch(e2){}
      try { nm = roomLbl(r); } catch(e3){}
      var old = null; OK1124.PRE.forEach(function(p){ if (p.id === "niju") old = p.ok; });
      OK1124.open(rr.ok || old, {title: nm + "　" + (Math.round(a23 * 10) / 10) + "㎡", area: a23, per: per23, w: bw, hh: bh, finK: fk, nfRow: true}, function(ok){
        rr.ok = ok; rr.oki = true;
        if (ok.ts === "oa" && (rr.aft !== "cf" || (rr.ft || e.t) !== "flCarpet")){ rr.aft = "cf"; rr.ft = "flCarpet"; ctx.commit(clone(rr), plan(rr, aR())); flash("仕上げをタイルカーペットにしました"); }
        else save1();
        ui();
      });
    }
    function ui(){
      el.querySelectorAll("[data-now]").forEach(function(b){ b.classList.toggle("on", b.dataset.now === rr.now); });
      el.querySelectorAll("[data-aft]").forEach(function(b){ b.classList.toggle("on", b.dataset.aft === (rr.aft || "none")); });
      el.querySelectorAll("[data-na]").forEach(function(b){ b.classList.toggle("on", b.dataset.na === ctx.view); });
      var ue = q("[data-ue]"); ue.style.display = rr.now === "doma" ? "none" : ""; ue.classList.toggle("on", !!rr.ue);
      var ok = q("[data-oki]"); ok.style.display = rr.now === "doma" && rr.aft !== "none" ? "" : "none";
      ok.querySelectorAll("[data-okv]").forEach(function(b){ b.classList.toggle("on", (b.dataset.okv === "1") === !!rr.oki); });
      var ob23 = q("[data-ok1124]");   /* CAD-1124：置き床の組み方（押すと1枚の画面で決める） */
      if (ob23){ var on23 = rr.now === "doma" && rr.aft !== "none" && !!rr.oki && !!window.OK1124; ob23.style.display = on23 ? "" : "none";
        if (on23){ var e23 = ctx.getE() || {}, bad23 = rr.ok && rr.ok.ts === "oa" && (e23.t || rr.ft || "") !== "flCarpet";
          ob23.textContent = "置き床の組み方：" + OK1124.short(rr.ok) + "　▸" + (bad23 ? "　⚠ 上はタイルカーペットにしてください" : ""); } }
      q("[data-q3]").textContent = rr.now === "doma" ? "③ 土間の上に床を作る（②で、あとの床を選ぶ）" : "③ どこからやり直す？　絵を押す";
      var P = plan(rr, aR()), ys = ykState(rr, P), yw = q("[data-ykw]");
      yw.style.display = rr.now === "doma" ? "none" : "";
      el.querySelectorAll("[data-gnd]").forEach(function(b){ b.classList.toggle("on", b.dataset.gnd === (rr.gnd || "soil")); });
      el.querySelectorAll("[data-yk]").forEach(function(b){ var v = ys[b.dataset.yk]; b.style.display = v === "hide" ? "none" : ""; b.classList.toggle("on", v === "on"); b.style.borderStyle = v === "inc" ? "dashed" : ""; b.style.color = v === "inc" ? "#6b7280" : ""; b.textContent = YK.filter(function(it){ return it[0] === b.dataset.yk; })[0][1] + (v === "inc" ? "（込み）" : ""); });
      var yh = q("[data-ykh]"), open9 = P.rm.ply || P.rm.neda || P.rm.obiki;
      yh.textContent = P.yk.length && !open9 ? "床をはがさない時は、点検口から床下にもぐって作業します（点検口が無ければ作ります）" : (rr.gnd === "con" ? "地面がコンクリートなので、防湿フィルム・防湿コンクリートは要りません" : "");
      yh.style.display = yh.textContent ? "" : "none";
      q(".r9res").innerHTML = esc9(P.txt) + '<div class="chips">' + P.chips.map(function(c){ return '<span class="' + c[0] + '">' + esc9(c[1]) + "</span>"; }).join("") + "</div>" + (P.warn ? '<div class="warn">⚠ ' + esc9(P.warn) + "</div>" : "");
      var fb = q("[data-fb]");
      if (ctx.fail && rr.now !== "doma"){ fb.style.display = ""; fb.innerHTML = ORD.map(function(k){ return '<button type="button" class="o' + (rr.sel === k ? " on" : "") + '" data-fbk="' + k + '">' + (k === "fin" ? FIN[rr.now].n : k === "ply" ? PLY[rr.now].n : NM[k]) + "</button>"; }).join(""); }
      else fb.style.display = "none";
      /* CAD-1033：［部屋ぜんぶ｜一部だけ］［3D｜2D］ */
      var dm = rr.now === "doma";
      q("[data-pa]").style.display = dm ? "none" : "";
      el.querySelectorAll("[data-pav]").forEach(function(b){ b.classList.toggle("on", (b.dataset.pav === "part") === !!rr.rect); });
      var rb = q("[data-rect1033]"); rb.style.display = rr.rect && !dm ? "" : "none"; if (rr.rect && !dm) drawRect();
      if (ctx.fail) ctx.mode = "2d";
      var m2 = ctx.mode === "2d";
      el.querySelectorAll("[data-md1033]").forEach(function(b){ b.classList.toggle("on", (b.dataset.md1033 === "2d") === m2); b.style.display = ctx.fail && b.dataset.md1033 === "3d" ? "none" : ""; });
      q(".sv1033").style.display = m2 ? "" : "none"; q(".tags").style.display = m2 ? "none" : "";
      if (ctx.R) ctx.R.domElement.style.display = m2 ? "none" : "";
      q("[data-hint1033]").textContent = m2 ? "押して選ぶ・長押しのまま指をすべらせて何本でも選ぶ（3Dと同じ所が選ばれます）" : "1本指で回す・2本指で拡大・押して選ぶ・長押しのまま指をすべらせて何本でも選ぶ";
      if (m2) draw2D();
      if (ctx.T) rebuild();
    }
    ctx.ui = ui; ctx.reload = function(){ rr = init(ctx.getE()); };
    /* ===== CAD-1033：2D＝断面の絵（選んだ物は3Dと同じ rr。根太・束は1本ずつ番号も3Dと同じ）===== */
    function draw2D(){
      var bx = q(".sv1033"); if (!bx) return;
      var P = plan(rr, aR()), A = ctx.view === "aft", now = rr.now, fa = P.fa, FL = {rm: "#ff8a8a", part: "#ffc46b", "new": "#8fb6ff"};
      var stK = function(k){ return A ? (P.rm[k] ? "new" : null) : (P.rm[k] ? "rm" : P.part[k] ? "part" : null); };
      var stI = function(k, i){ return (rr.ones || {})[k + ":" + i] ? (A ? "new" : "rm") : stK(k); };
      var hx = function(n){ return "#" + ("000000" + n.toString(16)).slice(-6); };
      var Lx = 10, Rx = 196, Wd = Rx - Lx, g = "", lb = [], top = 96;
      var rc = function(x, y, w, h, c, st, k, i){ var a = k ? ' data-k="' + k + '"' + (i != null ? ' data-i="' + i + '"' : "") : "";
        return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + Math.max(1, h) + '" fill="' + (st ? FL[st] : c) + '" stroke="' + (st === "rm" ? "#c03030" : st === "new" ? "#2563b0" : "#6b7280") + '" stroke-width=".7"' + a + "/>" + (k && h < 9 ? '<rect x="' + x + '" y="' + (y + h / 2 - 5) + '" width="' + w + '" height="10" fill="transparent"' + a + "/>" : ""); };
      var lab = function(t, y, cls){ lb.push({t: t, y: y, c: cls || ""}); };
      var cl = function(k){ return A ? (P.rm[k] ? "b" : "") : (P.rm[k] ? "r" : ""); }, nw = function(k){ return A && P.rm[k] ? "新 " : ""; };
      g += '<line x1="4" y1="172" x2="' + (Rx + 6) + '" y2="172" stroke="#9b8466" stroke-width="1.4"/>';
      if (now === "doma"){
        g += rc(Lx, 150, Wd, 22, "#bdbdb6"); lab("土間コンクリート", 161);
        if (A && rr.aft !== "none"){
          if (rr.oki){ g += rc(Lx, 120, Wd, 30, "#d8c7a0", "new"); lab("新 置き床", 135, "b"); }
          else { [0.15, 0.5, 0.85].forEach(function(f){ g += rc(Lx + Wd * f - 5, 128, 10, 22, "#c9a66b", "new"); }); g += rc(Lx, 118, Wd, 10, "#c49a62", "new"); for (var d = 0; d < 10; d++) g += rc(Lx + d * (Wd - 12) / 9, 108, 12, 10, "#e0bf86", "new"); g += rc(Lx, 102, Wd, 6, "#e6d3ad", "new"); lab("新 束・大引・根太・合板", 118, "b"); }
          var fy = rr.oki ? 114 : 96; g += rc(Lx, fy, Wd, 6, hx(FIN[fa].c), "new"); lab("新 " + FIN[fa].n, fy + 3, "b");
        }
      } else {
        var f0 = FIN[now], p0 = PLY[now], finN = f0, plyN = p0;
        if (A && (P.rm.fin || P.rm.ply || P.rm.neda)){ finN = P.rm.fin ? FIN[fa] : f0; plyN = P.rm.ply ? PLY[fa] : p0; }
        [0.15, 0.5, 0.85].forEach(function(f, b){ var x = Lx + Wd * f; g += rc(x - 9, 156, 18, 8, "#bab8b0") + rc(x - 5, 124, 10, 32, "#c9a66b", stI("tsuka", b), "tsuka", b); });
        g += '<rect x="' + Lx + '" y="164" width="' + Wd + '" height="8" fill="' + ((rr.gnd || "soil") === "con" ? "#b4b4ad" : "#a98f6c") + '"/>';
        lab(((rr.gnd || "soil") === "con" ? "床下：コンクリート" : "床下：土") , 168);
        g += rc(Lx, 112, Wd, 12, "#c49a62", stI("obiki", 0), "obiki", 0); lab(nw("obiki") + "大引105", 118, cl("obiki"));
        lab(nw("tsuka") + "束", 140, cl("tsuka"));
        var nh = A && P.rm.neda && P.neH !== NE ? Math.max(4, 12 * P.neH / NE) : 12, y = 112 - nh;
        for (var i = 0; i < 10; i++) g += rc(Lx + i * (Wd - 12) / 9, y, 12, nh, "#e0bf86", stI("neda", i), "neda", i);
        lab(nw("neda") + "根太" + (A && P.rm.neda ? P.neH : NE) + (A && P.rm.neda && P.neH !== NE ? " 高さ合わせ" : ""), y + nh / 2, cl("neda"));
        if (A && P.adjM && P.adjM.under){ var hu = Math.max(3, 12 * P.adjM.neda / NE); y -= hu; for (var u = 0; u < 10; u++) g += rc(Lx + u * (Wd - 12) / 9, y, 12, hu, "#e0bf86", "new"); lab("新 高さ合わせ " + P.adjM.neda + "mm", y + hu / 2, "b"); }
        var one = Object.keys(rr.ones || {}).length > 0, pS = one ? (P.part.ply && !A ? "part" : null) : stK("ply");
        y -= 6; g += rc(Lx, y, Wd, 6, hx(plyN.c), pS, "ply"); lab(nw("ply") + plyN.n + plyN.t, y + 3, cl("ply"));
        if (A && P.adjM && !P.adjM.under){ var ha = Math.max(3, ((P.adjM.neda || 0) + (P.adjM.ply || 0)) / 4); y -= ha; g += rc(Lx, y, Wd, ha, "#e6d3ad", "new"); lab("新 高さ合わせ " + ((P.adjM.neda || 0) + (P.adjM.ply || 0)) + "mm", y + ha / 2, "b"); }
        var fh = finN.t >= 40 ? 16 : finN.t >= 10 ? 6 : 3, fS = one ? (P.part.fin && !A ? "part" : null) : stK("fin");
        y -= fh; g += rc(Lx, y, Wd, fh, hx(finN.c), fS, "fin"); lab(nw("fin") + finN.n + (finN.t >= 10 ? finN.t : ""), y + fh / 2, cl("fin"));
        top = y;
        if (rr.ue){ var fu = FIN[P.fa]; y -= 5; top = y; g += A ? rc(Lx, y, Wd, 5, hx(fu.c), "new") : '<rect x="' + Lx + '" y="' + y + '" width="' + Wd + '" height="5" fill="#fff" fill-opacity=".5" stroke="#9ca3af" stroke-dasharray="3 2" stroke-width=".7"/>'; lab((A ? "新 " : "（上に貼る）") + fu.n + fu.t, y + 2.5, A ? "b" : ""); }
      }
      /* 名前の札：絵の右に。重なったら下へずらす（文字を重ねない） */
      lb.sort(function(a, b){ return a.y - b.y; }); var ly = -99, tx = "";
      lb.forEach(function(o){ var yy = Math.max(o.y, ly + 12); ly = yy; tx += '<line x1="' + (Rx + 2) + '" y1="' + o.y + '" x2="' + (Rx + 10) + '" y2="' + yy + '" stroke="#9ca3af" stroke-width=".6"/><text x="' + (Rx + 12) + '" y="' + (yy + 3.5) + '" class="' + o.c + '">' + esc9(o.t) + "</text>"; });
      var v0 = Math.min(top, lb.length ? lb[0].y : top) - 14, v1 = Math.max(178, ly + 8);
      bx.innerHTML = '<svg viewBox="0 ' + v0 + ' 320 ' + (v1 - v0) + '" preserveAspectRatio="xMidYMid meet">' + g + tx + "</svg>";
    }
    /* 2Dの押す・長押しですべらせる（3Dと同じ動き） */
    (function(){
      var bx = q(".sv1033"), tm = null, t0 = 0, sx = 0, sy = 0, moved = false, last = "", pid = null;
      var at = function(x, y){ var e = document.elementFromPoint(x, y), t = e && e.closest ? e.closest("[data-k]") : null; return t && bx.contains(t) ? {k: t.getAttribute("data-k"), i: t.hasAttribute("data-i") ? +t.getAttribute("data-i") : null} : null; };
      bx.addEventListener("pointerdown", function(e){ pid = e.pointerId; try { bx.setPointerCapture(e.pointerId); } catch(x){} t0 = Date.now(); sx = e.clientX; sy = e.clientY; moved = false; paint.on = false; paint.add = true; last = ""; clearTimeout(tm);
        tm = setTimeout(function(){ if (moved) return; var u = at(sx, sy); if (u && u.i != null){ moved = true; last = u.k + ":" + u.i; pickU(u, true); try { navigator.vibrate && navigator.vibrate(12); } catch(x){} } }, 450); });
      bx.addEventListener("pointermove", function(e){ if (e.pointerId !== pid) return; if (paint.on){ var u = at(e.clientX, e.clientY), k = u && u.i != null ? u.k + ":" + u.i : ""; if (k && k !== last){ last = k; pickU(u, true); } e.preventDefault(); return; } if (Math.hypot(e.clientX - sx, e.clientY - sy) > 8){ moved = true; clearTimeout(tm); } });
      var up = function(e){ if (e.pointerId !== pid) return; pid = null; clearTimeout(tm); if (paint.on){ paint.on = false; return; } if (!moved && Date.now() - t0 < 480){ var u = at(e.clientX, e.clientY); if (u) pickU(u, false); } };
      bx.addEventListener("pointerup", up); bx.addEventListener("pointercancel", function(){ pid = null; clearTimeout(tm); paint.on = false; });
      bx.addEventListener("contextmenu", function(e){ e.preventDefault(); });
    })();
    /* ===== CAD-1033：一部だけ（上から見た部屋の絵。指で引っぱって四角 → 数字で直す）===== */
    function drawRect(){
      var rb = q("[data-rect1033]"), K = cellsOf(r); if (!K){ rb.innerHTML = ""; return; }
      var bb = K.bb, W = bb.x1 - bb.x0, H = bb.y1 - bb.y0, rows = {}, cs = "";
      K.C.forEach(function(p){ (rows[p[1]] = rows[p[1]] || []).push(p[0]); });
      Object.keys(rows).forEach(function(y){ var xs = rows[y].sort(function(a, b){ return a - b; }), a = xs[0], pv = xs[0]; var fl = function(i0, i1){ cs += '<rect x="' + i0 + '" y="' + y + '" width="' + (i1 - i0 + K.st) + '" height="' + (K.st + 1) + '"/>'; }; for (var t = 1; t < xs.length; t++){ if (xs[t] !== pv + K.st){ fl(a, pv); a = xs[t]; } pv = xs[t]; } fl(a, pv); });
      var q1 = rectA(r, rr.rect), rc = rr.rect, x0 = Math.min(rc[0], rc[2]), y0 = Math.min(rc[1], rc[3]);
      rb.innerHTML = '<div class="hint" style="margin:6px 2px 4px">上から見た部屋。指で引っぱって四角を描きます（赤い所だけ工事）。数字を押すと直せます</div>' +
        '<div class="rv1033"><svg viewBox="' + (bb.x0 - 60) + " " + (bb.y0 - 60) + " " + (W + 120) + " " + (H + 120) + '" preserveAspectRatio="xMidYMid meet"><g fill="#eef2f7" stroke="#eef2f7">' + cs + '</g><rect x="' + bb.x0 + '" y="' + bb.y0 + '" width="' + W + '" height="' + H + '" fill="none" stroke="#8A96A3" stroke-width="' + Math.max(W, H) / 160 + '" stroke-dasharray="' + Math.max(W, H) / 60 + '"/>' +
        '<rect data-rc1033 x="' + x0 + '" y="' + y0 + '" width="' + Math.abs(rc[2] - rc[0]) + '" height="' + Math.abs(rc[3] - rc[1]) + '" fill="#ff5050" fill-opacity=".35" stroke="#e05252" stroke-width="' + Math.max(W, H) / 110 + '"/></svg></div>' +
        '<div class="g2 nm1033"><button type="button" class="o" data-rw1033>横 ' + fmt9(Math.abs(rc[2] - rc[0])) + '</button><span>×</span><button type="button" class="o" data-rh1033>奥 ' + fmt9(Math.abs(rc[3] - rc[1])) + '</button><span>＝ ' + (q1 ? q1.a.toFixed(1) : "0") + '㎡</span></div>';
      var sv = rb.querySelector("svg"), drag = null;
      var mm = function(e){ var m = sv.getScreenCTM(); if (!m) return null; var pt = sv.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; var p = pt.matrixTransform(m.inverse()); return [Math.max(bb.x0, Math.min(bb.x1, Math.round(p.x / 10) * 10)), Math.max(bb.y0, Math.min(bb.y1, Math.round(p.y / 10) * 10))]; };
      var show = function(a){ var e = sv.querySelector("[data-rc1033]"); e.setAttribute("x", Math.min(a[0], a[2])); e.setAttribute("y", Math.min(a[1], a[3])); e.setAttribute("width", Math.abs(a[2] - a[0])); e.setAttribute("height", Math.abs(a[3] - a[1])); };
      sv.addEventListener("pointerdown", function(e){ var p = mm(e); if (!p) return; try { sv.setPointerCapture(e.pointerId); } catch(x){} drag = [p[0], p[1], p[0], p[1]]; e.preventDefault(); });
      sv.addEventListener("pointermove", function(e){ if (!drag) return; var p = mm(e); if (!p) return; drag[2] = p[0]; drag[3] = p[1]; show(drag); e.preventDefault(); });
      sv.addEventListener("pointerup", function(){ if (!drag) return; var d = drag; drag = null; if (Math.abs(d[2] - d[0]) < 150 || Math.abs(d[3] - d[1]) < 150){ show(rr.rect); flash("もう少し大きく引っぱってください"); return; } rr.rect = [Math.min(d[0], d[2]), Math.min(d[1], d[3]), Math.max(d[0], d[2]), Math.max(d[1], d[3])]; save1("一部だけ：" + rectA(r, rr.rect).a.toFixed(1) + "㎡"); ui(); });
    }
    function fmt9(n){ try { return fmt(Math.round(n)); } catch(e){ return String(Math.round(n)); } }
    function padRect(wh){
      var rc = rr.rect, K = cellsOf(r); if (!rc || !K || typeof openPad !== "function") return;
      var cur = wh === "w" ? Math.abs(rc[2] - rc[0]) : Math.abs(rc[3] - rc[1]);
      openPad({title: "一部だけ：" + (wh === "w" ? "横" : "奥行"), sub: "工事する所の長さ（左上はそのまま）", unit: "mm", value: Math.round(cur), done: function(v){
        if (!(v > 0)) return; var bb = K.bb, x0 = Math.min(rc[0], rc[2]), y0 = Math.min(rc[1], rc[3]);
        var fit = function(a0, lo, hi){ if (a0 + v > hi) a0 = Math.max(lo, hi - v); return [a0, Math.min(hi, a0 + v)]; };   /* 部屋からはみ出す時は左上を寄せる */
        if (wh === "w"){ var X = fit(x0, bb.x0, bb.x1); rr.rect = [X[0], Math.min(rc[1], rc[3]), X[1], Math.max(rc[1], rc[3])]; }
        else { var Y = fit(y0, bb.y0, bb.y1); rr.rect = [Math.min(rc[0], rc[2]), Y[0], Math.max(rc[0], rc[2]), Y[1]]; }
        save1(); ui(); }});
    }
    /* --- ボタン --- */
    el.addEventListener("click", function(ev){
      var b = ev.target.closest("button"); if (!b || !el.contains(b)) return;
      if (b.hasAttribute("data-ie968")){ var md9 = document.getElementById("modal"); if (md9) md9.hidden = true; if (window.IE968) IE968.open(); return; }   /* CAD-968 */
      if (b.dataset.now){ rr.now = b.dataset.now; rr.sel = rr.now === "doma" ? null : "fin"; rr.ones = {}; rr.ue = false; if (rr.now === "doma" && rr.aft === "none") rr.aft = "wood"; save1(); }
      else if (b.dataset.aft){ rr.aft = b.dataset.aft; save1(); }
      else if (b.dataset.na){ ctx.view = b.dataset.na; }
      else if (b.dataset.md1033){ ctx.mode = b.dataset.md1033; }   /* CAD-1033 */
      else if (b.dataset.pav){
        if (b.dataset.pav === "all"){ if (!rr.rect) return; delete rr.rect; save1("部屋ぜんぶ"); }
        else { if (rr.rect) return; var K = cellsOf(r); if (!K) return; var bb = K.bb, w = bb.x1 - bb.x0, h = bb.y1 - bb.y0;
          rr.rect = [bb.x0, bb.y0, bb.x0 + Math.round(w / 2 / 10) * 10, bb.y1]; save1("左半分にしました。指で引っぱって直せます"); }
      }
      else if (b.hasAttribute("data-rw1033")){ padRect("w"); return; }
      else if (b.hasAttribute("data-rh1033")){ padRect("h"); return; }
      else if (b.hasAttribute("data-ue")){
        if (rr.now === "tatami"){ flash("畳の上には貼れません。畳を押して「畳から床へ」にしてください"); return; }
        rr.ue = !rr.ue; if (rr.ue){ rr.sel = null; rr.ones = {}; if (rr.aft === "tatami") rr.aft = "wood"; } save1();
      }
      else if (b.dataset.okv != null){ rr.oki = b.dataset.okv === "1"; if (rr.oki && !rr.ok && window.OK1124) rr.ok = OK1124.def(); save1(); }   /* CAD-1124：新しく置き床を選んだ時から、組み方が入る */
      else if (b.hasAttribute("data-ok1124")){ openOk1124(); return; }
      else if (b.dataset.gnd){ rr.gnd = b.dataset.gnd; if (rr.gnd === "con" && rr.yk){ delete rr.yk.film; delete rr.yk.con; } save1(); }
      else if (b.dataset.yk){
        var yk = b.dataset.yk, yv = ykState(rr, plan(rr, aR()))[yk];
        if (yv === "inc"){ flash(YKINC[yk] || "込みです"); return; }
        rr.yk = rr.yk || {};
        if (rr.yk[yk]) delete rr.yk[yk];
        else {
          rr.yk[yk] = true; ctx.view = "aft";
          if (yk === "chosi" && rr.yk.sumi){ delete rr.yk.sumi; save1("調湿材と木炭は、どちらか1つで足ります（木炭を外しました）"); ui(); return; }
          if (yk === "sumi" && rr.yk.chosi){ delete rr.yk.chosi; save1("調湿材と木炭は、どちらか1つで足ります（調湿材を外しました）"); ui(); return; }
          if (yk === "con") delete rr.yk.film;
        }
        save1();
      }
      else if (b.dataset.fbk){ rr.ue = false; rr.ones = {}; rr.sel = rr.sel === b.dataset.fbk ? null : b.dataset.fbk; save1(); }
      else return;
      ui();
    });
    /* --- 3D --- */
    var T, R, scene, cam, root, picks = [], tags = [];
    function setup(){
      T = window.THREE; ctx.T = T;
      try { R = new T.WebGLRenderer({antialias: true, preserveDrawingBuffer: true, alpha: true}); } catch(e){ R = null; }
      if (!R || !R.getContext()){ fail(); return; }
      ctx.R = R; R.setClearColor(0x000000, 0); R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      wrap.insertBefore(R.domElement, wrap.firstChild);
      var m = q(".msg"); if (m) m.remove();
      scene = new T.Scene(); cam = new T.PerspectiveCamera(32, 1, 0.05, 60);
      scene.add(new T.HemisphereLight(0xffffff, 0xa89f8f, 1.15));
      var s1 = new T.DirectionalLight(0xffffff, 1.1); s1.position.set(3, 6, 5); scene.add(s1);
      var s2 = new T.DirectionalLight(0xffffff, 0.35); s2.position.set(-4, 2, 3); scene.add(s2);
      root = new T.Group(); scene.add(root);
      bindPtr(R.domElement);
      resize(); ui();
    }
    function fail(){ ctx.fail = true; ctx.mode = "2d"; var m = q(".msg"); if (m) m.textContent = "この端末では立体が出せません。下のボタンで選べます"; wrap.style.height = "60px"; ui(); }
    var CL = null;
    function box(x0, x1, y0, y1, z0, z1, color, ud, st, op){
      if (!CL) CL = {red: new T.Color(0xff5050), org: new T.Color(0xffa63d), blue: new T.Color(0x6fa2ff)};
      var g = new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), c = new T.Color(color);
      if (st === "rm") c.lerp(CL.red, 0.62); else if (st === "part") c.lerp(CL.org, 0.55); else if (st === "new") c.lerp(CL.blue, 0.55);
      var m = new T.Mesh(g, new T.MeshStandardMaterial({color: c, roughness: 0.9, metalness: 0, transparent: st === "rm" || !!op, opacity: st === "rm" ? 0.72 : (op || 1)}));
      m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      var e = new T.LineSegments(new T.EdgesGeometry(g), new T.LineBasicMaterial({color: st === "rm" ? 0xc03030 : st === "new" ? 0x2563b0 : 0x3f4650, transparent: true, opacity: st ? 0.9 : 0.55}));
      e.raycast = function(){}; m.add(e);
      if (ud){ m.userData = ud; picks.push(m); }
      root.add(m); return m;
    }
    function tag(text, p, cls){ tags.push({text: text, p: new T.Vector3(p[0], p[1], p[2]), cls: cls || ""}); }
    var X = 2.73, Z = 1.82, Y_OB = 0.40, OB = 0.105, NEm = 0.045, Y_NE = Y_OB + OB, ZEND = {fin: 0.72, ply: 1.02, neda: 1.4};
    function buildFrame(y0, aft, st){
      [0.1, 0.91, 1.72].forEach(function(z){ [0.3, 1.21, 2.12].forEach(function(x){ box(x - 0.045, x + 0.045, y0, y0 + 0.12, z - 0.045, z + 0.045, 0xc9a66b, null, st); }); box(0, X, y0 + 0.12, y0 + 0.21, z - 0.045, z + 0.045, 0xc49a62, null, st); });
      for (var x = 0.05; x < X; x += 0.303) box(x - 0.0225, x + 0.0225, y0 + 0.21, y0 + 0.255, 0, 1.4, 0xe0bf86, null, st);
      box(0, X, y0 + 0.255, y0 + 0.267, 0, 1.02, PLY[aft].c, null, st);
      box(0, X, y0 + 0.267, y0 + 0.267 + FIN[aft].t / 1000, 0, 0.72, FIN[aft].c, null, st);
    }
    function buildFloor(){
      var now = rr.now, P = plan(rr, aR()), A = ctx.view === "aft", fa = P.fa;
      var gnd = new T.Mesh(new T.PlaneGeometry(9, 9), new T.MeshStandardMaterial({color: 0xd9d6cc, roughness: 1})); gnd.rotation.x = -Math.PI / 2; gnd.position.set(X / 2, -0.001, Z / 2); root.add(gnd);
      if (now === "doma"){
        box(0, X, 0, 0.12, 0, Z, 0xbdbdb6, {k: "doma"});
        tag("土間コンクリート", [X, 0.06, Z]);
        if (A && rr.aft !== "none"){
          if (rr.oki){ box(0, X, 0.12, 0.27, 0, 1.4, 0xd8c7a0, null, "new"); box(0, X, 0.27, 0.27 + FIN[fa].t / 1000, 0, 0.72, FIN[fa].c, null, "new"); tag("新 置き床", [X, 0.2, 1.4], "b"); }
          else { buildFrame(0.12, fa, "new"); tag("新 束・大引・根太", [X, 0.3, 1.4], "b"); }
          tag("新 " + FIN[fa].n, [X, 0.4, 0.72], "b");
        }
        return P;
      }
      var f0 = FIN[now], p0 = PLY[now], one = Object.keys(rr.ones || {}).length > 0;
      var st = function(k){ return A ? (P.rm[k] ? "new" : null) : (P.rm[k] ? "rm" : P.part[k] ? "part" : null); };
      var isOne = function(k, i){ return !!(rr.ones || {})[k + ":" + i]; };
      var OBZ = [0.1, 0.91, 1.72], TX = [0.3, 1.21, 2.12];
      OBZ.forEach(function(z, a){
        TX.forEach(function(x, b){
          box(x - 0.09, x + 0.09, 0, 0.12, z - 0.09, z + 0.09, 0xbab8b0);
          var s = isOne("tsuka", a * 3 + b) ? (A ? "new" : "rm") : st("tsuka");
          box(x - 0.045, x + 0.045, 0.12, Y_OB, z - 0.045, z + 0.045, 0xc9a66b, {k: "tsuka", i: a * 3 + b}, s);
        });
        var s2 = isOne("obiki", a) ? (A ? "new" : "rm") : st("obiki");
        box(0, X, Y_OB, Y_OB + OB, z - OB / 2, z + OB / 2, 0xc49a62, {k: "obiki", i: a}, s2);
      });
      /* CAD-965：床下の地面（今）と、④ で選んだ床下の物（あと）。物の色はそのままの色（青く染めない）で、札に「新」 */
      var gC = (rr.gnd || "soil") === "con", on9 = {}; (P.yk || []).forEach(function(k){ on9[k] = 1; });
      box(0, X, -0.004, gC ? 0.05 : 0, 0, Z, gC ? 0xb4b4ad : 0xa98f6c);
      tag(gC ? "床下：コンクリート" : "床下：土", [0, 0.02, Z], "");
      if (A && P.yk && P.yk.length){
        var yb = gC ? 0.05 : 0;
        if (on9.con){ box(0, X, 0, 0.06, 0, Z, 0xc4c4bd, null, "new"); yb = 0.06; tag("新 防湿コンクリート60（下にフィルム）", [X * 0.5, 0.06, Z], "b"); }
        else if (on9.film){ box(0, X, yb, yb + 0.004, 0, Z, 0xe4eef5, null, null, 0.8); yb += 0.004; tag("新 防湿フィルム0.15", [X * 0.2, yb, Z], "b"); }
        if (on9.ari){ box(0, X, yb, yb + 0.003, 0, Z, 0x9fd18b, null, null, 0.4); yb += 0.003; tag("新 防蟻処理（土・木）", [X * 0.8, yb, Z], "b"); }
        if (on9.chosi || on9.sumi){
          var bc = on9.sumi ? 0x34363a : 0xf3f1ea;
          [0.75, 1.66, 2.5].forEach(function(x){ [0.5, 1.3].forEach(function(z){ box(x - 0.17, x + 0.17, yb, yb + 0.05, z - 0.12, z + 0.12, bc); }); });
          tag("新 " + (on9.sumi ? "調湿木炭（袋）" : "調湿材（袋）"), [2.5, yb + 0.05, 1.42], "b");
        }
        if (on9.dan){ [[0.145, 0.865], [0.955, 1.675]].forEach(function(zz){ box(0, X, Y_OB + 0.01, Y_OB + OB, zz[0], zz[1], 0xa9d3f0, null, null, 0.92); }); tag("新 床断熱", [X, Y_OB + OB / 2, 1.3], "b"); }
        if (on9.kanki){ box(X - 0.36, X - 0.04, yb, yb + 0.22, Z / 2 - 0.16, Z / 2 + 0.16, 0x6b7280); tag("新 床下換気扇", [X - 0.2, yb + 0.22, Z / 2], "b"); }
      }
      var neH = NEm, plyN = p0, finN = f0;
      if (A && (P.rm.fin || P.rm.ply || P.rm.neda)){ finN = P.rm.fin ? FIN[fa] : f0; plyN = P.rm.ply ? PLY[fa] : p0; if (P.rm.neda) neH = Math.max(0.02, P.neH / 1000); }
      var NX = []; for (var x = 0.05; x < X; x += 0.303) NX.push(x); NX.push(X - 0.03);
      var zN = A && P.rm.neda ? Z : ZEND.neda;
      NX.forEach(function(x, i){ var s = isOne("neda", i) ? (A ? "new" : "rm") : st("neda"); box(x - 0.0225, x + 0.0225, Y_NE, Y_NE + neH, 0, zN, 0xe0bf86, {k: "neda", i: i}, s); });
      var y = Y_NE + neH;
      if (A && P.adjM && P.adjM.under){ var hu = P.adjM.neda / 1000; NX.forEach(function(x){ box(x - 0.0225, x + 0.0225, y, y + hu, 0, zN, 0xe0bf86, null, "new"); }); y += hu; }
      var zP = ZEND.ply, ps = one ? (P.part.ply ? (A ? null : "part") : null) : st("ply");
      var yP = y; box(0, X, y, y + plyN.t / 1000, 0, zP, plyN.c, {k: "ply"}, ps); y += plyN.t / 1000;
      if (A && P.adjM && !P.adjM.under){
        if (P.adjM.neda){ var h = P.adjM.neda / 1000; NX.forEach(function(x){ box(x - 0.0225, x + 0.0225, y, y + h, 0, ZEND.fin, 0xe0bf86, null, "new"); }); y += h; }
        if (P.adjM.ply){ box(0, X, y, y + P.adjM.ply / 1000, 0, ZEND.fin, 0xe6d3ad, null, "new"); y += P.adjM.ply / 1000; }
      }
      var fs = one ? (P.part.fin ? (A ? null : "part") : null) : st("fin");
      box(0, X, y, y + finN.t / 1000, 0, ZEND.fin, finN.c, {k: "fin"}, fs); y += finN.t / 1000;
      if (rr.ue){ var fu = FIN[P.fa]; if (A) box(0, X, y, y + fu.t / 1000, 0, ZEND.fin, fu.c, null, "new"); else box(0, X, y + 0.004, y + 0.004 + fu.t / 1000, 0, ZEND.fin, 0xffffff, null, null, 0.25); if (A) tag("新 " + fu.n + fu.t, [X, y + fu.t / 2000, ZEND.fin * 0.6], "b"); }
      var cl = function(k){ return A ? (P.rm[k] ? "b" : "") : (P.rm[k] ? "r" : ""); }, nw = function(k){ return A && P.rm[k] ? "新 " : ""; };
      tag(nw("fin") + finN.n + (finN.t >= 10 ? finN.t : ""), [X, y - finN.t / 2000, ZEND.fin], cl("fin"));
      tag(nw("ply") + plyN.n + plyN.t, [X, yP + plyN.t / 2000, ZEND.ply], cl("ply"));
      tag(nw("neda") + "根太" + Math.round(neH * 1000) + (A && P.rm.neda && P.neH !== NE ? "（高さ合わせ）" : ""), [X - 0.03, Y_NE + neH / 2, zN], cl("neda"));
      tag(nw("obiki") + "大引105", [X, Y_OB + OB / 2, 1.72 + 0.045], cl("obiki"));
      tag(nw("tsuka") + "束", [2.12, 0.26, 1.72 + 0.05], cl("tsuka"));
      if (A && P.adjM) tag("新 高さ合わせ " + (P.adjM.under ? P.adjM.neda : (P.adjM.neda || 0) + (P.adjM.ply || 0)) + "mm", [0, P.adjM.under ? Y_NE + neH + 0.01 : yP + plyN.t / 1000 + 0.01, ZEND.fin * 0.3], "b");
      return P;
    }
    function rebuild(){
      if (!R) return;
      scene.remove(root); root.traverse(function(o){ if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      root = new T.Group(); scene.add(root); picks = []; tags = [];
      buildFloor(); draw();
    }
    function placeCam(){ var v = ctx.V; cam.position.set(v.tx + v.d * Math.cos(v.el) * Math.sin(v.az), v.ty + v.d * Math.sin(v.el), v.tz + v.d * Math.cos(v.el) * Math.cos(v.az)); cam.lookAt(v.tx, v.ty, v.tz); }
    function draw(){
      if (!R) return;
      placeCam(); R.render(scene, cam);
      var w = wrap.clientWidth, h = wrap.clientHeight, tb = q(".tags"); tb.innerHTML = "";
      var na = q(".na"), placed = [{x: na.offsetLeft - 4, y: 0, w: na.offsetWidth + 8, h: na.offsetTop + na.offsetHeight + 3}];   /* 札は［今｜あと］に重ねない（下から出す） */
      tags.map(function(t){ var p = t.p.clone().project(cam); return {t: t, x: (p.x + 1) / 2 * w + 6, y: (1 - p.y) / 2 * h, z: p.z}; })
        .filter(function(o){ return o.z < 1; }).sort(function(a, b){ return a.y - b.y; }).forEach(function(o){
          var d = document.createElement("div"); d.className = "tag " + o.t.cls; d.textContent = o.t.text; tb.appendChild(d);
          var ww = d.offsetWidth, hh = 17, x = Math.max(2, Math.min(o.x, w - ww - 4)), yy = o.y - hh / 2;
          for (var k = 0; k < 3; k++) placed.forEach(function(qq){ if (x < qq.x + qq.w && x + ww > qq.x && yy < qq.y + qq.h && yy + hh > qq.y) yy = qq.y + qq.h + 1; });
          d.style.left = x + "px"; d.style.top = yy + "px"; placed.push({x: x, y: yy, w: ww, h: hh});
        });
    }
    function resize(){ if (!R) return; var w = wrap.clientWidth || 320, h = wrap.clientHeight || 300; R.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); draw(); }
    ctx.resize = resize;
    /* --- 押す --- */
    var rc = null, mv = null;
    function hit(cx, cy){ if (!rc){ rc = new T.Raycaster(); mv = new T.Vector2(); } var b = R.domElement.getBoundingClientRect(); mv.set((cx - b.left) / b.width * 2 - 1, -((cy - b.top) / b.height) * 2 + 1); rc.setFromCamera(mv, cam); var hh = rc.intersectObjects(picks, false)[0]; return hh ? {ud: hh.object.userData, pt: hh.point} : null; }
    var paint = {on: false, add: true};
    function tapAt(cx, cy, long){
      var h = hit(cx, cy); if (!h) return; pickU(h.ud, long);
    }
    function pickU(u, long){   /* CAD-1033：3Dでも2Dでも同じ選び方 */
      if (rr.now === "doma"){ flash(rr.aft === "none" ? "②で、あとの床を選んでください" : "土間の上に床を作ります（［あと］で見られます）"); return; }
      rr.ue = false;
      if (long){
        if (u.i == null) return;
        var key = u.k + ":" + u.i; rr.ones = rr.ones || {};
        if (!paint.on) paint.add = !rr.ones[key];
        if (paint.add) rr.ones[key] = {k: u.k, i: u.i}; else delete rr.ones[key];
        rr.sel = null; paint.on = true; flash("なぞって選ぶ：" + Object.keys(rr.ones).length + "本");
        save1(); ui(); return;
      }
      rr.ones = {}; rr.sel = rr.sel === u.k ? null : u.k;
      flash(rr.sel ? NM[u.k] + "から上をやり直す" : "床は工事なし");
      save1(); ui();
    }
    function bindPtr(cv){
      var pts = new Map(), t0 = 0, moved = false, lp = null, pinch0 = 0, d0 = 0, lastHit = "";
      cv.addEventListener("pointerdown", function(e){
        try { cv.setPointerCapture(e.pointerId); } catch(er){}
        pts.set(e.pointerId, {x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY});
        if (pts.size === 1){ t0 = Date.now(); moved = false; clearTimeout(lp); var cx = e.clientX, cy = e.clientY; paint.on = false; paint.add = true; lastHit = "";
          lp = setTimeout(function(){ if (!moved && pts.size === 1){ moved = true; var h = hit(cx, cy); lastHit = h ? h.ud.k + ":" + h.ud.i : ""; tapAt(cx, cy, true); try { navigator.vibrate && navigator.vibrate(12); } catch(er){} } }, 450); }
        if (pts.size === 2){ clearTimeout(lp); moved = true; var ab = Array.from(pts.values()); pinch0 = Math.hypot(ab[0].x - ab[1].x, ab[0].y - ab[1].y); d0 = ctx.V.d; }
      });
      /* 動かす・離すは window で受ける（押している間に画面が描き直されても、指を見失わない） */
      var onMove = function(e){
        if (!cv.isConnected){ pts.clear(); return; }
        var p = pts.get(e.pointerId); if (!p) return; var dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
        if (Math.hypot(p.x - p.sx, p.y - p.sy) > 8 && !paint.on){ moved = true; clearTimeout(lp); }
        var v = ctx.V;
        if (paint.on && pts.size === 1){ var hh = hit(e.clientX, e.clientY), key = hh && hh.ud.i != null ? hh.ud.k + ":" + hh.ud.i : ""; if (key && key !== lastHit){ lastHit = key; tapAt(e.clientX, e.clientY, true); } return; }
        if (pts.size === 1 && moved){ v.az -= dx * 0.008; v.el = Math.max(0.05, Math.min(1.45, v.el + dy * 0.006)); draw(); }
        else if (pts.size === 2){ var ab = Array.from(pts.values()), d = Math.hypot(ab[0].x - ab[1].x, ab[0].y - ab[1].y); if (pinch0 > 0){ v.d = Math.max(1.2, Math.min(9, d0 * pinch0 / d)); draw(); } }
      };
      var up = function(e){ if (!pts.has(e.pointerId)) return; var was = pts.size; pts.delete(e.pointerId); clearTimeout(lp); if (paint.on){ if (!pts.size) paint.on = false; return; } if (was === 1 && !moved && Date.now() - t0 < 480) tapAt(e.clientX, e.clientY, false); };
      var cancel = function(e){ if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); clearTimeout(lp); paint.on = false; };
      window.addEventListener("pointermove", onMove); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", cancel);
      ctx.unbind = function(){ window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", cancel); };
      cv.addEventListener("wheel", function(e){ e.preventDefault(); ctx.V.d = Math.max(1.2, Math.min(9, ctx.V.d * (1 + e.deltaY * 0.001))); draw(); }, {passive: false});
      cv.addEventListener("contextmenu", function(e){ e.preventDefault(); });
    }
    ctx.tap = tapAt; ctx.hit = function(){ return hit.apply(null, arguments); }; ctx.rr = function(){ return rr; };
    ctx.watch = setInterval(function(){ var md = document.getElementById("modal"); if (C3 === ctx && (!el.isConnected || !md || md.hidden)) dispose(); }, 1500);   /* 閉じたら3Dを片付ける */
    ui();
    loadThree().then(function(ok){ if (C3 !== ctx) return; if (ok) setup(); else fail(); });
  }
  function esc9(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  (function(){ if (document.getElementById("rr1033css")) return; var c = document.createElement("style"); c.id = "rr1033css";
    c.textContent = ".rr959 .md1033{position:absolute;left:8px;top:8px;display:flex;border:1.5px solid #d5dde8;border-radius:11px;overflow:hidden;background:#fff;z-index:2}.rr959 .md1033 button{border:0;background:#fff;padding:6px 12px;font:inherit;font-weight:800;font-size:14px;color:#18202a}.rr959 .md1033 button.on,#mbox .rr959 .md1033 button.on{background:#1f2937!important;color:#fff!important}"
      + ".rr959 .sv1033{position:absolute;inset:44px 4px 4px 4px;touch-action:none}.rr959 .sv1033 svg{width:100%;height:100%;display:block}.rr959 .sv1033 text{font-size:9.5px;font-weight:700;fill:#111}.rr959 .sv1033 text.r{fill:#c03030}.rr959 .sv1033 text.b{fill:#2563b0}.rr959 .sv1033 [data-k]{cursor:pointer}"
      + ".rr959 .rv1033{background:#fbfcfe;border:1px solid #e3e8ef;border-radius:10px;height:150px;touch-action:none}.rr959 .rv1033 svg{width:100%;height:100%;display:block;touch-action:none}.rr959 .nm1033{align-items:center}.rr959 .nm1033 span{font-size:13px;font-weight:800;flex:0 0 auto}";
    document.head.appendChild(c); })();
  window.RR959 = {rectA: rectA, plan: plan, init: init, short: short, mat: mat, mount: mount, dispose: dispose, ftFor: ftFor, NOW2CUR: NOW2CUR, ctx: function(){ return C3; }};
})();
