
/* ---------- CAD-828：壁・天井のカタログ（じゅうちゃんの枝 data/catalog：クロス・羽目板・腰壁パネル・内装タイル・エコカラット・天井材）。
   アプリには入れず、［選ぶ］を押した時に枝から読む（アプリは重くならない）。選んだ物は S.wcat827（部屋の中の1点＋壁 w／天井 c の商品・色・大きさ）に記録。
   立体の壁・天井は、その商品の色（クロスは色を選ぶ）。見積はまだ今まで通り ---------- */
(function(){
  "use strict";
  var MKN = { lixil: "LIXIL", LIXIL: "LIXIL", daiken: "DAIKEN", sangetsu: "サンゲツ", lilycolor: "リリカラ", panasonic: "Panasonic", woodone: "ウッドワン", noda: "ノダ", nagoyamosaic: "名古屋モザイク", toli: "東リ" };
  var TX = { "クロス": "cloth", "羽目板": "wtPanel", "腰壁パネル": "wtPanel", "内装タイル": "wtStone", "エコカラット": "wtRelief", "天井材": "cloth" };   /* CAD-836：写真調の柄 */
  var idx = null, files = {};
  function base(){ return window.CAT705_BASE || "https://raw.githubusercontent.com/itutuboshijuuken-lgtm/mitsumori-cad/data/data/catalog/"; }
  function get(u){ return fetch(u, { cache: "no-cache" }).then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function loadIdx(){ return idx ? Promise.resolve(idx) : get(base() + "index.json").then(function(j){ idx = Array.isArray(j) ? j : []; return idx; }); }
  function size(r){ if (r.size) return String(r.size); if (r.sizeW && r.sizeH) return r.sizeW + "×" + r.sizeH + (r.thickness ? "×" + r.thickness : "") + "mm"; if (r.sizeMeji) return String(r.sizeMeji); if (r.width) return "幅 " + r.width; return ""; }
  function rows(group){
    return loadIdx().then(function(I){
      var E = I.filter(function(e){ return e.group === group; });
      return Promise.all(E.map(function(e){ return files[e.file] ? Promise.resolve(files[e.file]) : get(base() + e.file).then(function(d){ return (files[e.file] = d); }).catch(function(){ return null; }); })).then(function(D){
        var out = [];
        D.forEach(function(d, i){ if (!d) return; var e = E[i], mk = MKN[e.maker] || e.maker, SN = {};
          try { (Array.isArray(d.pick) ? d.pick : []).forEach(function(pk){ (pk && Array.isArray(pk.values) ? pk.values : []).forEach(function(v){ if (v && v.id && v.name) SN[v.id] = v.name; }); }); } catch(x){}   /* CAD-832：シリーズの英字の名前（deepbasalt）を日本語（ディープバサルト）に */
          (d.base || []).forEach(function(r){ if (!r || typeof r !== "object") return;
          var nm = r.name || [SN[r.series] || r.series, r.shape, r.rank ? "ランク" + r.rank : "", r.kind === "general" ? "一般壁紙" : ""].filter(Boolean).join(" ");
          var tx = TX[group] || "cloth"; if (group === "天井材" && /羽目|ウッド|木/.test(nm)) tx = "wtPanel"; if (group === "内装タイル" && /モザイク|25mm|角ネット|ネット張|小口/.test(nm + " " + (r.shape || ""))) tx = "wtMosaic";
          var part = /小端|役物|コーナー|見切|入隅|出隅|ジョイナー|笠木|部材|端部|廻り縁/.test(nm + " " + (r.shape || "")) && !(r.perUnit === "㎡" && r.perPrice > 0);   /* 角・端の部材は、壁の面には選ばせない */
          if (part) return;
          out.push({ g: group, maker: mk, ser: e.seriesName || d.series || "", name: nm, hb: r.hinban || "", price: r.perUnit === "㎡" ? (r.perPrice || 0) : 0, unit: r.perUnit || r.unit || "", hex: /^#[0-9a-f]{6}$/i.test(r.colHex || "") ? r.colHex.toLowerCase() : "", size: size(r), col: r.color || "", tx: tx }); }); });
        return out;
      });
    });
  }
  /* クロスは品番ごとの色が無いので、よく使う色から選ぶ */
  var PAL = [["ホワイト", "#f4f2ed"], ["オフホワイト", "#eee8db"], ["ベージュ", "#e4d9c6"], ["ライトグレー", "#d8d8d4"], ["グレー", "#a7a8a5"], ["チャコール", "#5b5a57"], ["ブルーグレー", "#9aa6ae"], ["グリーン", "#a7b49b"], ["ピンクベージュ", "#e6d1c5"], ["木目調（明るい）", "#cfae84"], ["木目調（濃い）", "#7a5a43"]];
  function list(){ if (!Array.isArray(S.wcat827)) S.wcat827 = []; return S.wcat827; }
  function recAt(cid){ var L = list(), hit = null; L.forEach(function(o){ try { var q = roomAt(o.x, o.y); if (q && q.cid === cid) hit = o; } catch(e){} }); return hit; }
  function set(r, part, item){ if (!r || !r.p) return; var o = recAt(r.cid); if (!o){ o = { x: r.p[0], y: r.p[1] }; list().push(o); } if (item) o[part] = item; else delete o[part]; if (!o.w && !o.c) S.wcat827 = list().filter(function(x){ return x !== o; }); }
  /* 立体：その部屋の壁・天井の材料の名前（"wc:柄:色"）。無ければ null */
  function mat(cid, part){ var o = recAt(cid), it = o && o[part]; return it && it.hex ? "wc:" + (it.tx || "cloth") + ":" + it.hex : null; }
  /* CAD-828：壁・天井の商品（カタログ）。種類 → メーカー → 商品（クロスは → 色）の順に小分け。選ばなくてもよい */
  var WG828 = { p: ["エコカラット", "内装タイル", "羽目板", "腰壁パネル"], w: ["クロス", "羽目板", "腰壁パネル", "内装タイル", "エコカラット"], c: ["クロス", "天井材", "羽目板"], a: ["エコカラット", "内装タイル", "クロス", "羽目板", "腰壁パネル"] }, pick828cb = null;
  function sw828(hex, n, tx){ var im = null; try { im = tx && window.RITTAI && RITTAI.swatchTx ? RITTAI.swatchTx(tx, hex, 96) : null; } catch(e){}
    if (im) return '<img src="' + im + '" alt="" style="flex:0 0 auto;width:' + n + 'px;height:' + n + 'px;border-radius:7px;border:1px solid rgba(0,0,0,.18);object-fit:cover;margin-right:6px">';   /* CAD-839：立体と同じ柄の見本 */
    return hex ? '<span style="flex:0 0 auto;display:inline-block;width:' + n + 'px;height:' + n + 'px;border-radius:5px;border:1px solid rgba(0,0,0,.18);background:' + hex + ';vertical-align:-3px;margin-right:6px"></span>' : ""; }
  function wcRow828(r){
    
    var o = recAt(r.cid) || {}, one = function(part, lb){ var it = o[part];
      return '<div style="display:flex;gap:8px;align-items:center;margin-top:6px"><div style="flex:0 0 40px;font-size:13px;font-weight:700;color:#6B5B45">' + lb + '</div><div style="flex:1;font-size:14px;font-weight:700">' + (it ? sw828(it.hex, 18) + esc(it.maker + " " + it.name) + (it.colName ? "（" + esc(it.colName) + "）" : "") + (it.size ? '<br><small style="font-weight:600;color:#6B5B45">' + esc(it.size) + "</small>" : "") : '<span style="color:#9C8F7C">選んでいません</span>') + '</div><button type="button" data-wc828="' + part + '" style="flex:0 0 auto;min-height:44px;padding:0 14px">' + (it ? "変える" : "選ぶ") + "</button></div>"; };
    return '<div style="margin-top:12px;padding:8px 10px;border:1px solid #D8CBB2;border-radius:6px;background:#FFFAF0"><div style="font-size:13px;font-weight:700;color:#6B5B45">壁・天井の商品（カタログ）</div>' + one("w", "壁") + one("c", "天井") + "</div>";
  }
  /* CAD-832：品の色違いを、色の欄（"DPB1 グレー／DPB2 ダークグレー"）から取り出す。色見本は代表色を色の名前で明るく・暗く */
  function shade832(hx, f){ var c = [1, 3, 5].map(function(i){ return parseInt(hx.slice(i, i + 2), 16); }); c = c.map(function(v){ return Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f); }); return "#" + c.map(function(v){ return ("0" + Math.max(0, Math.min(255, v)).toString(16)).slice(-2); }).join(""); }
  function vars832(t){
    var s = String(t.col || ""); if (!t.hex || !/[／\/、,]/.test(s)) return [];
    return s.split(/[／\/、,]/).map(function(x){ return x.trim(); }).filter(Boolean).slice(0, 12).map(function(nm){
      var f = /ダーク|ブラック|黒|チャコール|ディープ/.test(nm) ? -.38 : /ホワイト|白|アイボリー|ライト|ベージュ|クリーム/.test(nm) ? .42 : /グレー|ミディアム|ナチュラル/.test(nm) ? 0 : 0;
      return { name: nm, hex: f ? shade832(t.hex, f) : t.hex };
    });
  }
  function wcPick828(r, part, st, again, onPick){
    if (onPick !== undefined || !st || (!st.g && !st._in)) pick828cb = onPick || null;   /* CAD-832：アクセントの面など、選んだ物を別の所へ渡す時（CAD-839：種類から始める時も・戻るで消えない） */
    st = st || {}; var mb = $("mbox"), lb = part === "w" ? "壁" : part === "c" ? "天井" : "この面", title = part === "a" ? "この面（アクセント）：" : part === "p" ? "一部分に貼る：" : esc(roomLbl(r)) + "の" + lb + "：";
    var B = function(a, t, sub, hex, tx){ return '<button type="button" ' + a + ' style="display:flex;align-items:center;gap:10px;width:100%;text-align:left;min-height:48px;padding:6px 12px;margin-top:6px;font-size:15px">' + sw828(hex, tx ? 48 : 34, tx) + "<span>" + t + (sub ? '<br><small style="font-weight:600;color:#6B5B45">' + sub + "</small>" : "") + "</span></button>"; };
    var foot = function(){ return (st.g ? B('data-bk828="1"', "◀ 戻る") : "") + '<button type="button" id="wc828X" style="width:100%;margin-top:10px;min-height:44px">閉じる</button>'; };
    var done = function(it){ $("modal").hidden = true; if (pick828cb){ var cb = pick828cb; pick828cb = null; cb(it); return; } if (typeof again === "function") setTimeout(again, 0); pushUndo(); set(r, part, it); save(); toast(it ? lb + "を「" + it.maker + " " + it.name + (it.colName ? "・" + it.colName : "") + "」にしました（立体の" + lb + "がこの色になります）" : lb + "の商品を外しました"); };
    var wire = function(){ $("wc828X").onclick = function(){ $("modal").hidden = true; pick828cb = null; }; var bk = mb.querySelector("[data-bk828]"); if (bk) bk.onclick = function(){ wcPick828(r, part, st.it ? { g: st.g, m: st.m } : st.m ? { g: st.g } : { _in: 1 }, again); };   /* 色の画面から戻る＝商品の一覧 */ };
    if (!st.g){
      mb.innerHTML = "<h3>" + title + "種類</h3>" + WG828[part].map(function(g){ return B('data-g828="' + g + '"', g); }).join("") + B('data-none828="1"', "選ばない（今のまま）") + foot();
      $("modal").hidden = false; wire();
      mb.querySelectorAll("[data-g828]").forEach(function(b){ b.onclick = function(){ wcPick828(r, part, { g: b.dataset.g828 }, again); }; });
      mb.querySelector("[data-none828]").onclick = function(){ done(null); };
      return;
    }
    if (st.it && st.vs){   /* CAD-832：同じ品の色違い（例：DPB1 グレー／DPB2 ダークグレー）。色見本はカタログの代表色を、色の名前で明るく・暗くした目安 */
      mb.innerHTML = "<h3>" + title + "色</h3><p class='hint' style='margin:0 0 6px'>" + esc(st.it.name) + "　色見本は目安です</p>" + st.vs.map(function(v, i){ return B('data-v832="' + i + '"', esc(v.name), "", v.hex, st.it.tx || "cloth"); }).join("") + foot(); wire();
      mb.querySelectorAll("[data-v832]").forEach(function(b){ b.onclick = function(){ var v = st.vs[+b.dataset.v832]; done(Object.assign({}, st.it, { hex: v.hex, colName: v.name })); }; });
      return;
    }
    if (st.it){   /* クロス：色を選ぶ */
      mb.innerHTML = "<h3>" + title + "色</h3>" + PAL.map(function(c, i){ return B('data-c828="' + i + '"', c[0], "", c[1], (st.it && st.it.tx) || "cloth"); }).join("") + foot(); wire();
      mb.querySelectorAll("[data-c828]").forEach(function(b){ b.onclick = function(){ var c = PAL[+b.dataset.c828], it = Object.assign({}, st.it, { hex: c[1], colName: c[0] }); done(it); }; });
      return;
    }
    mb.innerHTML = "<h3>" + title + esc(st.g) + "</h3><p class='hint' id='wc828L'>カタログを読んでいます…</p>" + foot(); $("modal").hidden = false; wire();
    rows(st.g).then(function(R){
      if (!document.getElementById("wc828L")) return;
      if (!R.length){ $("wc828L").textContent = "カタログが読めませんでした（電波を確かめてください）"; return; }
      if (!st.m){
        var M = []; R.forEach(function(t){ if (M.indexOf(t.maker) < 0) M.push(t.maker); });
        if (M.length === 1){ wcPick828(r, part, { g: st.g, m: M[0] }, again); return; }
        $("wc828L").outerHTML = M.map(function(m){ return B('data-m828="' + esc(m) + '"', esc(m), R.filter(function(t){ return t.maker === m && (t.price || t.hex); }).length + "件"); }).join("");
        mb.querySelectorAll("[data-m828]").forEach(function(b){ b.onclick = function(){ wcPick828(r, part, { g: st.g, m: b.dataset.m828 }, again); }; });
        return;
      }
      var A = R.filter(function(t){ return t.maker === st.m && (t.price || t.hex); });   /* 入隅・出隅・見切などの部材（㎡の値段も色も無い行）は、ここでは出さない */
      $("wc828L").outerHTML = A.map(function(t, i){ return B('data-i828="' + i + '"', esc(t.name), [t.price ? "定価 " + fmt(t.price) + "円/㎡" : "", t.size, t.hb, t.col].filter(Boolean).map(esc).join("・"), t.hex, t.tx || "cloth"); }).join("");
      mb.querySelectorAll("[data-i828]").forEach(function(b){ b.onclick = function(){ var t = A[+b.dataset.i828], vs = vars832(t);
        if (t.g === "クロス" || !t.hex) wcPick828(r, part, { g: st.g, m: st.m, it: t }, again);
        else if (vs.length > 1) wcPick828(r, part, { g: st.g, m: st.m, it: t, vs: vs }, again);   /* 色が何種類かある品は、色を選ぶ */
        else done(t); }; });
    }).catch(function(){ var L = document.getElementById("wc828L"); if (L) L.textContent = "カタログが読めませんでした（電波を確かめてください）"; });
  }
  window.WCAT828 = { vars: vars832, rows: rows, PAL: PAL, recAt: recAt, set: set, mat: mat, TX: TX, row: wcRow828, pick: wcPick828 };
  /* CAD-931：アクセントの「種類から探す」。種類＝柄（木目・石目タイル・柄）と、無地の色の系統。中身はカタログの実際の商品だけ */
  (function(){
    var GR = WG828.a;
    function hsl(hx){ var c = [1, 3, 5].map(function(i){ return parseInt(hx.slice(i, i + 2), 16) / 255; }), mx = Math.max.apply(null, c), mn = Math.min.apply(null, c), l = (mx + mn) / 2, d = mx - mn, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0, h = 0;
      if (d){ h = mx === c[0] ? ((c[1] - c[2]) / d) % 6 : mx === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4; h = (h * 60 + 360) % 360; } return { h: h, s: s, l: l }; }
    var plain = function(t){ return /^#[0-9a-f]{6}$/i.test(t.hex || "") && !/wood|panel|stone|mosaic|relief|tile|pattern/i.test(t.tx || ""); };
    var C = [
      ["dark", "ダーク系", function(t, q){ return plain(t) && q.l < .35; }],
      ["gray", "グレー系", function(t, q){ return plain(t) && q.l >= .35 && q.l < .82 && q.s < .14; }],
      ["tile", "タイル調", function(t){ return /stone|mosaic|relief|tile/i.test(t.tx || ""); }],
      ["pattern", "柄物", function(t){ return /pattern/i.test(t.tx || ""); }],
      ["wood", "木目調", function(t){ return /wood|panel/i.test(t.tx || ""); }],
      ["white", "白・アイボリー系", function(t, q){ return plain(t) && q.l >= .82; }],
      ["beige", "ベージュ系", function(t, q){ return plain(t) && q.l >= .35 && q.l < .82 && q.s >= .14 && q.h >= 20 && q.h < 65; }],
      ["blue", "空色・青系", function(t, q){ return plain(t) && q.l >= .35 && q.l < .82 && q.s >= .14 && q.h >= 170 && q.h < 260; }],
      ["green", "グリーン系", function(t, q){ return plain(t) && q.l >= .35 && q.l < .82 && q.s >= .14 && q.h >= 65 && q.h < 170; }],
      ["pink", "ピンク系", function(t, q){ return plain(t) && q.l >= .35 && q.l < .82 && q.s >= .14 && (q.h >= 300 || q.h < 20); }]
    ];
    function load(){ return Promise.all(GR.map(function(g){ return rows(g).then(function(R){ return R.map(function(t){ return Object.assign({ g: g }, t); }); }, function(){ return []; }); })).then(function(L){ return [].concat.apply([], L).filter(function(t){ return t.price && /^#[0-9a-f]{6}$/i.test(t.hex || ""); }); }); }   /* 値段と色がある品だけ（部材の行や、色の分からない品は出さない） */
    function cats(A){ return C.map(function(c){ return { id: c[0], name: c[1], items: A.filter(function(t){ return c[2](t, hsl(t.hex)); }) }; }).filter(function(c){ return c.items.length; }); }
    function img(t){ try { return window.RITTAI && RITTAI.swatchTx ? RITTAI.swatchTx(t.tx || "cloth", t.hex, 96) : null; } catch(e){ return null; } }
    function list(c, pick, back, mk){
      var M = []; c.items.forEach(function(t){ if (M.indexOf(t.maker) < 0) M.push(t.maker); });
      if (!mk && M.length > 1 && c.items.length > 12){ var sh = window.sheet744 || null;
        say744(c.name + "：メーカー", M.map(function(m){ return { t: m, sub: c.items.filter(function(t){ return t.maker === m; }).length + "件", fn: function(){ list(c, pick, back, m); } }; }), back); return; }
      var I = c.items.filter(function(t){ return !mk || t.maker === mk; }), B = I.map(function(t){ return { t: t.name, sub: (M.length > 1 && !mk ? t.maker + "・" : "") + t.g + (t.price ? "・定価" + Math.round(t.price).toLocaleString("ja-JP") + "円/" + (t.unit || "㎡") : ""), img: img(t), fn: function(){ var vs = vars832(t); if (vs.length > 1) say744(t.name + "：色", vs.map(function(v){ return { t: v.name, img: img({ tx: t.tx, hex: v.hex }), fn: function(){ pick(Object.assign({}, t, { hex: v.hex, colName: v.name })); } }; }), function(){ list(c, pick, back, mk); }); else pick(t); } }; });
      say744(c.name + (mk ? "：" + mk : ""), B, function(){ if (mk && M.length > 1 && c.items.length > 12) list(c, pick, back); else back(); });
    }
    var say744 = function(title, B, back){ if (window.SHEET931) SHEET931(title, B, back); };
    window.ACCG931 = { load: load, cats: cats, img: img, list: list };
  })();
})();
