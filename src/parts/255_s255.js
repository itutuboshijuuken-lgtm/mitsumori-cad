
/* ================= CAD-390：プレカット図面「カット寸法・本数」 =================
   翔伍の指示（2026-11-19）：プレカット図面の欄に、各部屋の天井の縁（野縁）の
   カット寸法と本数、大引、骨組みのカット寸法と本数、ボードのカット寸法と
   枚数を入れる。階段 発注図（CAD-377）は無変更で、切り替えに
   「カット寸法・本数」を足す形。
   ・骨組み・床組み（階ごと）：見積の材料取り（__capCut368・CAD-368 と同じ
     窓口）をそのまま使うので、見積と全く同じ長さ・本数になる。
     大引は CAD-390 の新しい長さ（芯々−土台幅＋大入れ両端30）。
   ・天井の野縁（部屋ごと）：見積の tenjo() と同じ式を、部屋の寸法
     （roomStats の外形）で部屋ごとに回す。新築の見積は家全体で計算して
     いるため、本数は見積と合わない事がある（画面に明記）。
   ・ボード（部屋ごと）：割り付けは本人の確定ルール
     （study-board-layout-2026-11-18）＝パターンA（部屋の芯から芯・
     両端の余りは同じ寸法）／ジョイントは910ずらす／天井先行の時は
     端のボードを切らずにそのまま張り出す／壁先行の時は910を10mm
     切って900から始める。AとBの使い分け基準は未確定のため、
     標準はパターンA（画面に明記）。開口（窓・ドア）の分は引いて
     いないので、枚数は見積（面積から）より多くなる（画面に明記）。
   見るだけで、見積・保存は一切変えない。保存キーは追加しない。 */
(function(){
  "use strict";
  var tab390 = "stair", lastSig390 = "";
  var POST120 = {"柱": 1, "通し柱": 1, "1階 管柱": 1, "2階 管柱": 1, "内部の柱": 1, "下屋 柱": 1};
  var FLOORGRP = {"大引": 1, "小つなぎ": 1, "床根太": 1, "置き床 際根太": 1};
  function n390(v){ return Math.round(v).toLocaleString("ja-JP"); }
  function esc390(s){ return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
  function lenTxt390(needs){
    var m = {}, ks = [];
    needs.forEach(function(v){ var r = Math.round(v); if (!(r in m)){ m[r] = 0; ks.push(r); } m[r]++; });
    ks.sort(function(a, b){ return b - a; });
    return ks.map(function(r){ return n390(r) + " × " + m[r] + "本"; }).join("／");
  }

  /* 窓枠（窓ごと）：CAD-368 の sashParts368 と同じ取り方 */
  function sashParts390(){
    var out = [];
    try {
      (S.sashes || []).forEach(function(s){
        if (typeof wakuLen206 !== "function" || !(wakuLen206(s) > 0)) return;
        var w = +s.w || 0, h = +s.h || 0;
        out.push({cat: s.cat || "窓", w: w, h: h, n: s.n || 1, ue: w, shita: /掃き出し/.test(s.cat || "") ? 0 : w, tate: h + 40});
      });
    } catch(e){}
    return out;
  }

  /* 部屋の控え（roomStats を表示用に整える） */
  function rooms390(){
    try {
      if (typeof roomStats !== "function") return [];
      return roomStats(S.ch || 2400).map(function(m){
        var ch = S.ch || 2400;
        try { ch = (typeof roomChOf === "function" && roomChOf(m.r)) || ch; } catch(e){}
        var cb951 = coreBB951(m);
        return {lbl: roomLbl(m.r), w: Math.round(cb951.w), h: Math.round(cb951.h), cw: m.w, cc: m.c, ch: ch, sd954: sides954(cb951)};
      });
    } catch(e){ return []; }
  }

  /* calc() を1回回して材料取りを階ごとに集める（CAD-368 の collect368 と同じ窓口＋部屋の控え） */
  function collect390(){
    var caps = [], sashSnaps = [sashParts390()], roomSnaps = [rooms390()];
    window.__capCut368 = caps;
    var origLoad = window.flLoad;
    window.flLoad = function(o){
      var r = origLoad.apply(this, arguments);
      try { sashSnaps.push(sashParts390()); } catch(e){ sashSnaps.push([]); }
      try { roomSnaps.push(rooms390()); } catch(e){ roomSnaps.push([]); }
      if (window.__capCut368) window.__capCut368.push({mark368: 1});
      return r;
    };
    var C = null;
    try { C = calc(); } catch(e){ C = null; }
    window.flLoad = origLoad;
    window.__capCut368 = null;
    var segs = [[]];
    caps.forEach(function(c){ if (c.mark368) segs.push([]); else segs[segs.length - 1].push(c); });
    var nonEmpty = [];
    segs.forEach(function(s, i){ if (s.length) nonEmpty.push({caps: s, sash: sashSnaps[i] || [], rooms: roomSnaps[i] || []}); });
    var nf = 1; try { if (S.fl && S.fl.length) nf = S.fl.length; } catch(e){}
    var floors = [], geya = [];
    if (nf > 1 && nonEmpty.length >= 2){
      nonEmpty.forEach(function(x, k){
        if (k < nf) floors.push({label: (S.fl[k] && S.fl[k].name) || (k + 1) + "階", caps: x.caps, sash: x.sash, rooms: x.rooms});
        else x.caps.forEach(function(c){ if (/^下屋/.test(c.name) || c.name === "垂木掛け") geya.push(c); });
      });
      if (geya.length) floors.splice(1, 0, {label: "下屋", caps: geya, sash: [], rooms: []});
    } else if (nonEmpty.length){
      var all = []; nonEmpty.forEach(function(x){ all = all.concat(x.caps); });
      floors.push({label: nf > 1 ? "1〜2階（まとめて計算）" : null, caps: all, sash: nonEmpty[0].sash, rooms: nonEmpty[0].rooms});
    }
    try { if (typeof mergeHabaki478 === "function") mergeHabaki478(floors); } catch(e){}   /* CAD-478：巾木受けを足す（見積は変えない） */
    return {floors: floors, rows: C && C.rows ? C.rows : []};
  }

  /* 天井の野縁：見積の tenjo() と同じ式を部屋の寸法で回す */
  function noji390(w, h, kataO, sd){
    if (!(w > 0 && h > 0)) return null;
    var sec = tjA840();
    var wall = S.ceilOrder === "wall", cc = ceilCut954(sd, wall);   /* CAD-954：4辺それぞれの壁の中（柱/2、壁先行は＋ボード） */
    var cut = cc.w, wf = w - cc.w, hf = h - cc.h, T = 45, TL = +S.tsuriLen || 250;
    if (wf <= 0 || hf <= 0) return null;
    var kata = kataO || (S.ceilKata === "chote" ? "chote" : "tante");
    var sh = Math.min(wf, hf), lo = Math.max(wf, hf);
    var nLen = kata === "tante" ? sh : lo, nSpan = kata === "tante" ? lo : sh;
    var nN = Math.max(0, Math.ceil(nSpan / 303) - 1), nU = Math.max(0, Math.ceil(nLen / 910) - 1);
    var lN = nLen - 2 * T, lU = nSpan - 2 * T, nT = nU * Math.max(0, Math.ceil(nSpan / 910) - 1);
    return {sec: sec, kata: kata, wf: wf, hf: hf, wall: wall, cut: cut, cl: cc.l, ct: cc.t, fuchi: [nSpan, nSpan, lN, lN],
      noji: nN > 0 ? {len: lN, n: nN} : null,
      uke: nU > 0 ? {len: lU, n: nU} : null,
      tsuri: nT > 0 ? {len: TL, n: nT} : null};
  }

  /* CAD-414（Opus）：部屋ごとの野縁の向き。S.ceilDir413[部屋] が無ければ「4m材のロスが少ない向き」を自動で選ぶ（同じなら全体の設定） */
  function stock414(pieces){
    var bins = [], full = 0, ps = [];
    /* CAD-951：4mを超える材は数えていなかった（長手に流す向きが少なく見えていた）。4m材で継ぐ：継ぎ目1か所150mm（翔伍さんの決まり） */
    pieces.forEach(function(L){ while (L > 4000){ full++; L = L - 4000 + 150; } ps.push(L); });
    ps.sort(function(a, b){ return b - a;}).forEach(function(L){ var i = bins.findIndex(function(r){ return r >= L + 5;}); if (i >= 0) bins[i] -= L + 5; else bins.push(4000 - L - 5);});   /* 鋸の刃の分 5mm */
    return {n: bins.length + full, rest: Math.round(bins.reduce(function(a, b){ return a + Math.max(0, b);}, 0))};
  }
  function pieces414(nj){ var p = nj.fuchi.slice(); if (nj.noji) for (var i = 0; i < nj.noji.n; i++) p.push(nj.noji.len); if (nj.uke) for (var j = 0; j < nj.uke.n; j++) p.push(nj.uke.len); return p; }
  function nojiRoom414(rm){
    var key = rm.lbl + ":" + rm.w + "x" + rm.h, set = (S.ceilDir413 || {})[key];
    if (set === "tante" || set === "chote"){ var r0 = noji390(rm.w, rm.h, set, rm.sd954); if (r0){ r0.key = key; r0.auto = false; r0.stock = stock414(pieces414(r0)); } return r0; }
    var a = noji390(rm.w, rm.h, "tante", rm.sd954), c = noji390(rm.w, rm.h, "chote", rm.sd954); if (!a || !c) return a || c;
    a.stock = stock414(pieces414(a)); c.stock = stock414(pieces414(c));
    /* CAD-951：材料が少ない方＝4m材の本数＋天井ボードの枚数（ボードはいつも野縁と直角に張る）。同じなら端材が少ない方、それも同じなら全体の設定 */
    var bA = ceilBoard390(rm.w, rm.h, "tante", rm.sd954), bC = ceilBoard390(rm.w, rm.h, "chote", rm.sd954);
    a.mat = a.stock.n + (bA ? bA.tot : 0); c.mat = c.stock.n + (bC ? bC.tot : 0);
    var pick = a.mat !== c.mat ? (a.mat < c.mat ? a : c) : a.stock.rest !== c.stock.rest ? (a.stock.rest < c.stock.rest ? a : c) : (S.ceilKata === "chote" ? c : a);
    pick.key = key; pick.auto = true; return pick;
  }
  /* 部屋の天井下地の図：柱面の内側。縁（太）・野縁（細・@303）・野縁受け（点線・@910）、寸法 */
  function nojiSvg414(nj){
    var W = 300, Hm = 190, m = 26, sc = Math.min((W - 2 * m) / nj.wf, (Hm - 2 * m) / nj.hf), w = nj.wf * sc, h = nj.hf * sc, x0 = (W - w) / 2, y0 = m, T = 45 * sc;
    var horizLong = nj.wf >= nj.hf, nojiAlongX = (nj.kata === "tante") ? !horizLong : horizLong;   /* 野縁が x 方向に伸びるか */
    var g = "<svg viewBox='0 0 " + W + " " + (h + 2 * m) + "' style='width:100%;max-width:420px;display:block;margin:4px 0;background:#fff;border:1px solid #ddd'>";
    g += "<rect x='" + x0 + "' y='" + y0 + "' width='" + w + "' height='" + h + "' fill='#fafafa' stroke='#999' stroke-width='0.8'/>";
    g += "<rect x='" + (x0 + T / 2) + "' y='" + (y0 + T / 2) + "' width='" + (w - T) + "' height='" + (h - T) + "' fill='none' stroke='#111' stroke-width='" + Math.max(1.6, T) + "' opacity='0.85'/>";
    var span = nojiAlongX ? nj.hf : nj.wf, len = nojiAlongX ? nj.wf : nj.hf, k;
    if (nj.uke) for (k = 1; k <= nj.uke.n; k++){ var pu = len * k / (nj.uke.n + 1) * sc; g += nojiAlongX ? "<line x1='" + (x0 + pu) + "' y1='" + (y0 + T) + "' x2='" + (x0 + pu) + "' y2='" + (y0 + h - T) + "' stroke='#0a58ca' stroke-width='2' stroke-dasharray='5 3'/>" : "<line x1='" + (x0 + T) + "' y1='" + (y0 + pu) + "' x2='" + (x0 + w - T) + "' y2='" + (y0 + pu) + "' stroke='#0a58ca' stroke-width='2' stroke-dasharray='5 3'/>"; }
    if (nj.noji) for (k = 1; k <= nj.noji.n; k++){ var pn = Math.min(span - 45, k * 303) * sc; g += nojiAlongX ? "<line x1='" + (x0 + T) + "' y1='" + (y0 + pn) + "' x2='" + (x0 + w - T) + "' y2='" + (y0 + pn) + "' stroke='#111' stroke-width='0.9'/>" : "<line x1='" + (x0 + pn) + "' y1='" + (y0 + T) + "' x2='" + (x0 + pn) + "' y2='" + (y0 + h - T) + "' stroke='#111' stroke-width='0.9'/>"; }
    g += "<text x='" + (x0 + w / 2) + "' y='" + (y0 - 8) + "' text-anchor='middle' style='font-size:10px;fill:#111'>" + n390(nj.wf) + "</text>";
    g += "<text x='" + (x0 - 8) + "' y='" + (y0 + h / 2) + "' text-anchor='middle' transform='rotate(-90 " + (x0 - 8) + " " + (y0 + h / 2) + ")' style='font-size:10px;fill:#111'>" + n390(nj.hf) + "</text>";
    g += "<text x='" + (x0 + w / 2) + "' y='" + (y0 + h + 16) + "' text-anchor='middle' style='font-size:9px;fill:#444'>" + (nj.wall ? "壁先行（柱面−ボード厚×2）" : "天井先行（柱面）") + "　細線＝野縁@303　青点線＝野縁受け@910</text>";
    return g + "</svg>";
  }
  /* 長さ方向の割り付け（パターンA：両端の余りは同じ。stag=true の列はジョイントを910ずらす） */
  function segsA390(lo, stag){
    var nF = Math.floor(lo / 1820), rem = lo - nF * 1820, e = rem / 2, s = [], i;
    if (!stag){
      if (e > 0) s.push(e);
      for (i = 0; i < nF; i++) s.push(1820);
      if (e > 0) s.push(e);
      if (!s.length) s.push(lo);
      return s;
    }
    if (nF >= 1){ s.push(e + 910); for (i = 0; i < nF - 1; i++) s.push(1820); s.push(910 + e); return s; }
    if (lo > 910) return [910, lo - 910];
    return [lo];
  }

  /* 天井ボード（910×1820）の割り付け。柱面（野縁と同じ寸法）で割る */
  /* CAD-952（Opus）：天井ボードの割り付けは通り芯で見る（翔伍 12/07「いの通り真物で始めたら終わりが真物にならない。おかしい」）。
     D＝芯々、c＝芯から見えている面まで（天井先行＝柱の半分、壁先行＝さらに壁ボード厚）、P＝割る幅（910 か 1820）、ph＝目地の位置（芯からの距離 mod P）。
     返すのは見えている面の端から端までの切り寸の並び */
  function cuts952(D, c, P, ph, c2){
    var a = c, b = D - (c2 == null ? c : c2), out = [],   /* CAD-954：c2＝反対側の端（壁の中が違う時） */ j = ((ph % P) + P) % P, last = a;
    while (j <= a + 1) j += P;
    for (; j < b - 1; j += P){ out.push(j - last); last = j; }
    out.push(b - last);
    return out;
  }
  /* 芯割り：部屋の真ん中から割って、両端が同じ寸法。真ん中が目地か、真ん中が板の中心かの2つから、端が大きい方（細い切り物を作らない方）。
     910モジュールの部屋なら、目地が通り芯にそろい、両端は真物の柱の分だけ切った物になる */
  function phase952(D, c, P, c2){
    var A = D / 2, B = D / 2 + P / 2, mA = Math.min.apply(null, cuts952(D, c, P, A, c2)), mB = Math.min.apply(null, cuts952(D, c, P, B, c2));
    return mB > mA + 1 ? B : A;
  }
  function ceilBoard390(w, h, kata, sd){
    var wallFirst = S.ceilOrder === "wall", cc = ceilCut954(sd, wallFirst);   /* CAD-954：4辺それぞれの壁の中 */
    var wf = w - cc.w, hf = h - cc.h;
    if (wf <= 0 || hf <= 0) return null;
    /* CAD-951：ボードは野縁と直角。野縁が短手（tante）→ボードの長手は長い方、野縁が長手（chote）→ボードの長手は短い方 */
    var turn = kata === "chote", alongX = (w >= h) !== turn, L = alongX ? w : h, B = alongX ? h : w;
    var cL0 = alongX ? cc.l : cc.t, cL1 = alongX ? cc.r : cc.b, cB0 = alongX ? cc.t : cc.l, cB1 = alongX ? cc.b : cc.r;
    /* CAD-952：芯割り（標準）か真物スタート（い・1の通り芯から真物）。長手は1列おきに910ずらす */
    var mode = S.bdLay952 === "mamono" ? "mamono" : "shin";
    var strips = cuts952(B, cB0, 910, mode === "mamono" ? 0 : phase952(B, cB0, 910, cB1), cB1);
    var ph0 = mode === "mamono" ? 0 : phase952(L, cL0, 1820, cL1);
    var pieces = {}, order = [], tot = 0, layout = [];
    strips.forEach(function(sw, si){
      var sg = cuts952(L, cL0, 1820, ph0 + (si % 2) * 910, cL1); layout.push([sw, sg]);
      sg.forEach(function(sl){
        var key = Math.round(sw) + "×" + Math.round(sl);
        if (!(key in pieces)){ pieces[key] = 0; order.push(key); }
        pieces[key]++; tot++;
      });
    });
    return {pieces: pieces, order: order, tot: tot, wallFirst: wallFirst, layout: layout, alongX: alongX, mode: mode};
  }

  /* 壁ボード（910×規格長さ）の割り付け。壁の長さは芯々（パターンA） */
  function wallBoard390(w, h, ch){
    var gs = ch <= 2420 ? 2420 : 2730;
    var pieces = {}, order = [], tot = 0;
    [w, h, w, h].forEach(function(L){
      if (!(L > 0)) return;
      var nF = Math.floor(L / 910), rem = L - nF * 910, e = rem / 2, ws = [], i;
      if (e > 0) ws.push(e);
      for (i = 0; i < nF; i++) ws.push(910);
      if (e > 0) ws.push(e);
      if (!ws.length) ws.push(L);
      ws.forEach(function(bw){
        var key = Math.round(bw) + "×" + gs;
        if (!(key in pieces)){ pieces[key] = 0; order.push(key); }
        pieces[key]++; tot++;
      });
    });
    return {pieces: pieces, order: order, tot: tot, gs: gs};
  }

  function piecesTxt390(P){
    return P.order.map(function(k){ var ab = k.split("×"); return n390(+ab[0]) + " × " + n390(+ab[1]) + " … " + P.pieces[k] + "枚"; }).join("／");
  }

  /* 1階分の材料取りを「骨組み」「床組み」「筋かい」に分ける */
  function segGroups390(fl){
    var order = [], map = {};
    fl.caps.forEach(function(c){
      if (/天井 (縁|野縁受け|野縁|吊木)$/.test(c.name)) return;   /* 天井下地は部屋ごとの節で出す */
      var needs = c.needs.slice();
      if (POST120[c.name]) needs = needs.map(function(v){ return v - 120; });
      var k = c.name + "|" + c.a + "x" + c.b + "|" + c.sp;
      if (!map[k]){ map[k] = {name: c.name, key: c.key, a: c.a, b: c.b, sp: c.sp, needs: []}; order.push(map[k]); }
      map[k].needs = map[k].needs.concat(needs);
    });
    var frame = [], floorG = [], suji = null;
    order.forEach(function(e){
      if (e.key === "suji"){ suji = e; return; }
      if (FLOORGRP[e.name]) floorG.push(e); else frame.push(e);
    });
    return {frame: frame, floorG: floorG, suji: suji};
  }

  function entry390(e){
    return "<div class='pM'><b>" + esc390(e.name) + "</b> <span class='pS'>" + esc390(e.sp) + " " + n390(e.a) + "×" + n390(e.b) + "</span><br>" + (e.key === "habakiUke478" && typeof lenTxtDec478 === "function" ? lenTxtDec478(e.needs) : lenTxt390(e.needs)) + "</div>";   /* CAD-478：巾木受けだけ 387.5 のような端数を出す */
  }

  function render390(){
    var box = document.getElementById("pcList390"); if (!box) return;
    var D = collect390();
    var rf = S.mode === "rf";
    var h = "<div class='pH'>カット寸法と本数</div>";
    h += "<div class='pN'>プレカットと刻みに出すための、材料ごとの長さと本数です。見るだけの画面で、見積と保存は変わりません。</div>";
    h += "<div class='pN'>大引の長さは「土台の芯々 − 土台の厚み ＋ 大入れ分（両端15mmずつ）」で出しています。</div>";
    try { if (D.floors.some(function(fl){ return fl.caps.some(function(c){ return c.key === "habakiUke478"; }); })) h += "<div class='pN'>巾木受け：柱と間柱の面と面の間を1本ずつ数えています（巾木受けを先に打って、入隅を後から打つやり方です）。浴室の内側には入れていません。和室と土間は、合板が壁まで伸びていないので45幅では巾木の受けにならないため、30×105をおすすめします。</div>"; } catch(e){}   /* CAD-478 */
    if (!D.floors.length) h += "<div class='pM'>まだ図面がありません。</div>";

    /* 骨組み（階ごと） */
    h += "<div class='pH'>骨組み（階ごと・刻み用）</div>";
    var anyFrame = false;
    D.floors.forEach(function(fl){
      var G = segGroups390(fl);
      if (!G.frame.length && !fl.sash.length && !G.suji) return;
      anyFrame = true;
      if (fl.label) h += "<div class='pF'>■ " + esc390(fl.label) + "</div>";
      G.frame.forEach(function(e){ h += entry390(e); });
      if (fl.sash && fl.sash.length){
        h += "<div class='pM'><b>窓枠</b> <span class='pS'>窓ごと・1台分</span></div>";
        fl.sash.forEach(function(w){
          h += "<div class='pM'>" + esc390(w.cat) + " " + n390(w.w) + "×" + n390(w.h) + (w.n > 1 ? "（" + w.n + "台）" : "") + "<br>上枠 " + n390(w.ue) + (w.shita ? "・下枠 " + n390(w.shita) : "・下枠なし") + "・縦枠 " + n390(w.tate) + " × 2本</div>";
        });
      }
      if (G.suji) h += "<div class='pM'><b>筋かい</b> <span class='pS'>" + n390(G.suji.a) + "×" + n390(G.suji.b) + "</span><br>" + G.suji.needs.length + "本（1本の長さ " + n390(G.suji.needs[0] || 0) + "・入れる位置はまだ決めていません）</div>";
    });
    if (!anyFrame && D.floors.length) h += "<div class='pM'>（ありません）</div>";

    /* 床組み（階ごと） */
    h += "<div class='pH'>床組み（階ごと）</div>";
    var anyFloor = false;
    D.floors.forEach(function(fl){
      var G = segGroups390(fl);
      if (!G.floorG.length) return;
      anyFloor = true;
      if (fl.label) h += "<div class='pF'>■ " + esc390(fl.label) + "</div>";
      G.floorG.forEach(function(e){ h += entry390(e); });
    });
    var tsukaN = 0;
    (D.rows || []).forEach(function(r){ if (r && r.name === "鋼製束"){ var q = parseInt(String(r.qty || "0"), 10); if (q > 0) tsukaN += q; } });
    if (tsukaN > 0){ anyFloor = true; h += "<div class='pM'><b>鋼製束</b><br>" + n390(tsukaN) + "本（910間隔・見積の行から）</div>"; }
    if (!anyFloor && D.floors.length) h += "<div class='pM'>（ありません）</div>";

    /* 部屋ごと（野縁・ボード）。部屋は今開いている階の物だけ取れるので、
       階を分けて計算できなかった時（まとめて計算）は階の名札を付けない */
    var roomSecs = [], merged390 = false;
    D.floors.forEach(function(fl){
      var mrg = fl.label === "1〜2階（まとめて計算）";
      if (mrg) merged390 = true;
      (fl.rooms || []).forEach(function(rm){ roomSecs.push({fl: mrg ? null : fl.label, rm: rm}); });
    });
    h += "<div class='pH'>天井の野縁（部屋ごと）</div>";
    var anyNoji = false;
    roomSecs.forEach(function(rs){
      if (rf && rs.rm.cc !== "frame") return;
      var nj = nojiRoom414(rs.rm);
      if (!nj) return;
      anyNoji = true;
      h += "<div class='pF'>" + esc390(rs.rm.lbl) + (rs.fl ? "（" + esc390(rs.fl) + "）" : "") + " <span class='pS'>芯々 " + n390(rs.rm.w) + "×" + n390(rs.rm.h) + "・下地の内々 " + n390(nj.wf) + "×" + n390(nj.hf) + "</span></div>";
      h += "<div class='pM'><button type='button' data-cd413='" + esc390(nj.key) + "' data-cur='" + nj.kata + "' style='font-size:13px;padding:6px 10px;border-radius:8px;border:1px solid #0a58ca;background:#e8f0fe;color:#0a58ca'>野縁の向き：" + (nj.kata === "tante" ? "短手" : "長手") + (nj.auto ? "（自動・ロスが少ない方）" : "（手で選んだ）") + "　▶ 切り替え</button></div>";
      h += nojiSvg414(nj);
      h += "<div class='pM'><b>縁</b> <span class='pS'>" + nj.sec + "×45</span><br>" + lenTxt390(nj.fuchi) + "</div>";
      if (nj.noji) h += "<div class='pM'><b>野縁</b> <span class='pS'>" + nj.sec + "×45・@303</span><br>" + n390(nj.noji.len) + " × " + nj.noji.n + "本</div>";
      if (nj.uke) h += "<div class='pM'><b>野縁受け</b> <span class='pS'>" + nj.sec + "×45・@910</span><br>" + n390(nj.uke.len) + " × " + nj.uke.n + "本</div>";
      if (nj.tsuri) h += "<div class='pM'><b>吊木</b> <span class='pS'>" + nj.sec + "×45・@910×910</span><br>" + n390(nj.tsuri.len) + " × " + nj.tsuri.n + "本</div>";
      if (nj.stock) h += "<div class='pM'><b>木取り</b> <span class='pS'>縁・野縁・野縁受け</span><br>4m材 " + nj.stock.n + "本（端材の合計 " + n390(nj.stock.rest) + "）</div>";
    });
    if (!anyNoji) h += "<div class='pM'>（部屋が取れていないか、天井下地の工事がありません）</div>";
    h += "<div class='pN'>野縁は見積と同じ式で部屋ごとに計算しています。新築の見積は家全体で計算しているため、本数は見積と合わない事があります。</div>";

    h += "<div class='pH'>ボード（部屋ごと）</div>";
    var anyBoard = false;
    roomSecs.forEach(function(rs){
      var cb = null, wb = null;
      if (!rf || ["board", "frame", "base"].indexOf(rs.rm.cc) >= 0){ var nj951 = nojiRoom414(rs.rm); cb = ceilBoard390(rs.rm.w, rs.rm.h, nj951 ? nj951.kata : null, rs.rm.sd954); }
      if (!rf || ["board", "base"].indexOf(rs.rm.cw) >= 0) wb = wallBoard390(rs.rm.w, rs.rm.h, rs.rm.ch);
      if (!cb && !wb) return;
      anyBoard = true;
      h += "<div class='pF'>" + esc390(rs.rm.lbl) + (rs.fl ? "（" + esc390(rs.fl) + "）" : "") + " <span class='pS'>" + n390(rs.rm.w) + "×" + n390(rs.rm.h) + "</span></div>";
      if (cb) h += "<div class='pM'><b>天井ボード</b> <span class='pS'>" + esc390(typeof gbCcur1186 === "function" ? gbCcur1186() : S.gbC) + "（910×1,820）" + (cb.wallFirst ? "・壁先行" : "・天井先行") + "</span><br>" + piecesTxt390(cb) + "<br>合計 " + cb.tot + "枚</div>";
      if (wb) h += "<div class='pM'><b>壁ボード</b> <span class='pS'>" + esc390(S.gbW) + "（910×" + n390(wb.gs) + "）</span><br>" + piecesTxt390(wb) + "<br>合計 " + wb.tot + "枚</div>";
    });
    if (!anyBoard) h += "<div class='pM'>（部屋が取れていないか、ボードの工事がありません）</div>";
    h += "<div class='pN'>天井ボードは通り芯で割り付けています（芯割り＝両端が同じ寸法、真物スタート＝い・1の通り芯から真物。仕様の天井で切り替え）。ボードは野縁と直角、長手は1列おきに910ずらしています。開口（窓・ドア）の分は引いていないので、枚数は見積（面積から出した数）より多くなります。</div>";
    if (merged390) h += "<div class='pN'>部屋ごとの寸法（野縁・ボード）は、今開いている階の部屋で計算しています。もう1つの階は、階を切り替えてから開き直してください。</div>";

    box.innerHTML = h;
    if (!box.__cd414){ box.__cd414 = true; box.addEventListener("click", function(e){ var b = e.target && e.target.closest ? e.target.closest("[data-cd413]") : null; if (!b) return;
      var key = b.getAttribute("data-cd413"), cur = b.getAttribute("data-cur"), m = Object.assign({}, S.ceilDir413 || {}), was = m[key];
      /* 押すと反対の向き（手で選んだ）、もう一度押すと自動（ロスが少ない方）に戻る */
      if (!was) m[key] = cur === "tante" ? "chote" : "tante"; else delete m[key];
      S.ceilDir413 = m; try { save(); } catch(er){} render390(); }); }
    var lg = document.getElementById("pvLegend");
    if (lg) lg.textContent = "プレカット図面：カット寸法と本数です。見積は変わりません。";
  }

  function sig390(){
    try { return [S.mode, S.fi, S.precut ? 1 : 0, (S.edges || []).length, JSON.stringify(S.edges || []).length, (S.sashes || []).length, (S.tenken || []).length, (S.parts2D || []).length, (S.zones || []).length, (S.tatami || []).length, (S.geya || []).length, (S.fl || []).length, S.ch || "", S.ch2 || "", S.ceilOrder || "", S.ceilKata || "", S.gbW || "", S.gbC || "", (S.roomFin || []).length, S.mabaSec || "", S.mabaKata || "", S.tenjoSec || "", S.ceilFrame || "", S.joistSec || "", S.floorKoho || ""].join("|"); } catch(e){ return ""; }   /* CAD-479：仕様の部材設定（間柱の断面・型ほか）も署名に入れる。設定を変えて戻ってもカット寸法・本数が古いまま残る不具合の修正（巾木受け・間柱の行が連動しなかった） */
  }

  function setTab390(t){
    tab390 = t;
    var cut = t === "cut";
    var l377 = document.getElementById("pcList377"), bx = document.getElementById("pcBox390");
    if (l377) l377.style.display = cut ? "none" : "";
    if (bx) bx.style.display = cut ? "block" : "none";
    var sb = document.querySelector("#pcSeg377 [data-pc='stair']"), cb = document.getElementById("pcCutBtn390");
    if (sb) sb.setAttribute("aria-pressed", String(!cut));
    if (cb) cb.setAttribute("aria-pressed", String(cut));
    if (cut){ render390(); lastSig390 = sig390(); }
  }

  function init390(){
    var host = document.getElementById("pcBox377");
    if (host && !document.getElementById("pcBox390")){
      var d = document.createElement("div");
      d.id = "pcBox390"; d.style.display = "none";
      d.innerHTML = "<div id='pcList390'></div>";
      host.appendChild(d);
    }
    var seg = document.getElementById("pcSeg377");
    if (seg && !document.getElementById("pcCutBtn390")){
      var b = document.createElement("button");
      b.type = "button"; b.id = "pcCutBtn390"; b.dataset.pc = "cut"; b.textContent = "カット寸法・本数";
      b.setAttribute("aria-pressed", "false");
      seg.appendChild(b);
      b.addEventListener("click", function(){ setTab390("cut"); });
      seg.addEventListener("click", function(e){
        var t = e.target && e.target.closest ? e.target.closest("[data-pc]") : null;
        if (t && t.dataset.pc === "stair") setTab390("stair");
      });
    }
  }

  init390();
  setInterval(function(){
    try {
      init390();
      var on = false;
      try { on = !!(window.HB && HB.__pc377 && HB.__pc377.on()); } catch(e){}
      if (on && tab390 === "cut"){
        var bx = document.getElementById("pcBox390");
        if (bx && bx.style.display !== "block") setTab390("cut");
        var sg = sig390();
        if (sg && sg !== lastSig390){ lastSig390 = sg; render390(); }
      }
    } catch(e){}
  }, 700);
  HB.__pc390 = {tab: function(){ return tab390; }, setTab: setTab390, render: render390};
  HB.__pc390.tj = {room: nojiRoom414, board: ceilBoard390, segs: segsA390};   /* CAD-951：天井下地伏図・ボード割付図が同じ式を使う */
})();
