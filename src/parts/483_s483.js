
/* ---------- CAD-935（翔伍 12/07）：造作材（じゅうちゃんの枝 data/catalog/○○/zousaku.json：上り框・玄関巾木・巾木・見切り）を自動で読む。
   index.json で group が「造作材」の物を全部読む（じゅうちゃんがメーカーを足せば、アプリを直さなくても入る）。
   読んだ物は端末に控えて、次からは電波が無くても使う。框・玄関巾木の見積（famPick926）が、玄関の床のメーカー・色に合わせてここから選ぶ ---------- */
(function(){
  "use strict";
  var MK = { daiken: ["daiken", "大建工業"], eidai: ["eidai", "永大産業"], lixil: ["lixil", "LIXIL"], panasonic: ["panasonic", "Panasonic"], woodone: ["woodone", "ウッドワン"], woodtec: ["asahi", "朝日ウッドテック"], asahi: ["asahi", "朝日ウッドテック"], noda: ["noda", "ノダ"] };
  var KEY = "zou936b", Z = { ready: false, rows: [], at: 0 };
  function base(){ return window.CAT705_BASE || "https://raw.githubusercontent.com/itutuboshijuuken-lgtm/mitsumori-cad/data/data/catalog/"; }
  function get(u){ return fetch(u, { cache: "no-cache" }).then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function flat(e, d){
    var m = MK[e.maker] || [String(e.maker || "").toLowerCase(), e.maker], out = [];
    (d && Array.isArray(d.base) ? d.base : []).forEach(function(r){
      if (!r || !r.kind || !(+r.price > 0) || !(+r.L > 0)) return;
      var hb = String(r.hb || ""), nm0 = String(r.name || ""), q = +r.caseQty > 1 ? +r.caseQty : +((nm0.match(/(\d+)本入/) || [])[1] || 1);   /* CAD-948：じゅうちゃんの caseQty（梱・ケースの入数）を先に（永大 FMU は名前に入数が無い） */ out.push({ k: r.kind, mk: m[0], maker: m[1], n: nm0.split(hb).join("").replace(/（[^）]*）/g, "").replace(/・?\d+本入り?梱?/, "").replace(/\s+/g, " ").replace(/\s*・\s*/g, "・").trim(), hb: hb, price: +r.price, q: q > 1 ? q : 1, L: +r.L, H: +r.H || 0, D: +r.D || 0, col: String(r.col || "") });   /* q＝1梱の本数（値段は梱の値段） */   /* n＝品番と大きさを抜いた名前（端末の控えを軽く） */
    });
    return out;
  }
  try { var c = JSON.parse(localStorage.getItem(KEY) || "null"); if (c && Array.isArray(c.rows) && c.rows.length){ Z.rows = c.rows; Z.at = c.at || 0; Z.ready = true; } } catch(e){}
  function redraw(){ try { var m = document.getElementById("mat"); if (m && m.offsetParent && typeof drawEst === "function") drawEst(); } catch(e){} }
  function load(){
    return get(base() + "index.json").then(function(I){
      var E = (Array.isArray(I) ? I : []).filter(function(e){ return e && e.group === "造作材" && e.file; });
      if (!E.length) return;
      return Promise.all(E.map(function(e){ return get(base() + e.file).then(function(d){ return flat(e, d); }, function(){ return null; }); })).then(function(D){
        var rows = [], miss = {};
        D.forEach(function(x, i){ if (x) rows = rows.concat(x); else miss[(MK[E[i].maker] || [E[i].maker])[0]] = 1; });
        rows = rows.concat(Z.rows.filter(function(r){ return miss[r.mk]; }));   /* 読めなかったメーカーは前の控えを使う */
        if (!rows.length) return;
        Z.rows = rows; Z.at = Date.now(); Z.ready = true;
        try { localStorage.setItem(KEY, JSON.stringify({ at: Z.at, rows: rows })); } catch(e){}
        redraw();
      });
    }).catch(function(){ if (Z.rows.length) Z.ready = true; });
  }
  /* 色合わせ：床の商品の名前・色に出てくる言葉と、造作材の色の言葉がいくつ同じか */
  var KW = ["ホワイト", "白", "アイボリー", "ナチュラル", "ベージュ", "ライト", "ミディアム", "ダーク", "ブラック", "黒", "グレー", "ブラウン", "オーク", "ウォールナット", "ウォルナット", "チェリー", "メープル", "アッシュ", "チーク", "パイン", "スギ", "杉", "ヒノキ", "桧", "バーチ", "シカモア", "チェスナット", "マホガニー", "ナラ", "タモ", "カバ", "ビーチ", "クリア", "ウォーム", "クール", "ペール"];
  var LAST = {};   /* メーカーごとに、框で決まった色 */
  var DEF = { noda: { kamachi: "150×90", genkanHaba: "150×30" } };   /* CAD-939：色が合わない時の大きさ（ノダは今までの FA12R 138×80・FHS 150×30） */
  var STD950 = { kamachi: "150×90", genkanHaba: "150×30" };   /* CAD-950（翔伍 12/07「俺は150框使うから標準は150の框にして」）：框は 150×90、玄関巾木は 150×30 をどのメーカーでも先に（色より先）。無いメーカーは今まで通り */
  function words(s){ s = String(s || ""); return KW.filter(function(w){ return s.indexOf(w) >= 0; }); }
  /* kind（kamachi／genkanHaba）・mk（メーカー）・fe（玄関の床の商品）→ 1つの品（色・大きさ）の定尺の並び */
  var WALL = /壁|クロス|胴見切|タイル見切|建具/;   /* 見切りのうち壁・建具まわりの物（床の見切りには出さない） */
  function fams(kind, mk){
    var A = Z.rows.filter(function(r){ return r.k === kind && (!mk || r.mk === mk) && r.L <= 4000 && !(kind === "mikiri" && WALL.test(r.n)); });   /* 材は4mまで（翔伍の決まり） */
    var G = {};
    A.forEach(function(r){ var k = [r.mk, r.n, r.col, r.H, r.D].join("|"); (G[k] = G[k] || []).push(r); });
    return Object.keys(G).map(function(k){ var seen = {}, L = G[k].slice().sort(function(a, b){ return a.L - b.L || a.price - b.price; }).filter(function(r){ if (seen[r.L]) return false; seen[r.L] = 1; return true; }); return { key: k, rows: L, mk: L[0].mk, maker: L[0].maker, n: L[0].n, col: L[0].col, H: L[0].H, D: L[0].D }; });
  }
  function out(f, kari){
    var t0 = f.rows[0];
    return { fam: f.rows.map(function(r){ return { t: { maker: r.maker, name: r.n + " " + r.hb, price: r.price / (r.q || 1), pack: r.q || 1, packPrice: r.price, hb: r.hb, grp: "造作材" }, L: r.L }; }),
      label: t0.hb + (f.rows.length > 1 ? " ほか" : "") + "（" + (f.H ? f.H + "×" + f.D + "・" : "") + f.col + "）", kari: kari, col: f.col, maker: f.maker };
  }
  /* 選んだ物（S.zou936[kind]＝{key}）。無い・データから消えた時は null */
  function chosen(kind){ var c = typeof S !== "undefined" && S && S.zou936 && S.zou936[kind]; if (!c || !c.key) return null; var f = fams(kind, c.key.split("|")[0]).filter(function(x){ return x.key === c.key; })[0]; if (f && kind === "kamachi") LAST[f.mk] = f.col; return f ? out(f, "・選んだ色「" + f.col + "」") : null; }
  function pick(kind, mk, fe){
    var ch = chosen(kind); if (ch) return ch;
    var F = fams(kind, mk);
    if (!F.length) return null;
    var sz = {}; F.forEach(function(f){ var s = f.H + "×" + f.D; sz[s] = (sz[s] || 0) + 1; });
    var std = STD950[kind] && sz[STD950[kind]] ? STD950[kind] : (DEF[mk] && DEF[mk][kind]) || Object.keys(sz).sort(function(a, b){ return sz[b] - sz[a]; })[0], stFirst = std === STD950[kind];
    var fw = words((fe ? (fe.col || "") + " " + (fe.name || "") : "") + (kind === "genkanHaba" && LAST[mk] ? " " + LAST[mk] : ""));   /* 玄関巾木は框と同じ色にそろえる（巾木・見切りは床に合わせる） */
    F.forEach(function(f){ var cw = words(f.col), hit = cw.filter(function(w){ return fw.indexOf(w) >= 0; }).length; f.sc = hit ? hit - (cw.length - hit) * .5 : 0;   /* 床に無い色の言葉（例：床は「ウォールナット」、框は「ウォールナット（グレー）」）は少し下げる */ f.st = (f.H + "×" + f.D) === std ? 1 : 0; f.nt = /ナチュラル|ミディアム/.test(f.col) ? 1 : 0; f.pm = f.rows[f.rows.length - 1].price / (f.rows[f.rows.length - 1].q || 1) / f.rows[f.rows.length - 1].L; });
    F.sort(function(a, b){ return (stFirst ? b.st - a.st : 0) || b.sc - a.sc || b.st - a.st || b.rows.length - a.rows.length || a.pm - b.pm || b.nt - a.nt; });   /* 最後は落ち着いた色（ナチュラル・ミディアム）を先に */   /* 色が合う → よくある大きさ → 定尺の長さがそろっている → m当たり安い */
    var f = F[0];
    if (kind === "kamachi") LAST[mk] = f.col;
    return out(f, f.sc > 0 ? (kind === "genkanHaba" && LAST[mk] && words(LAST[mk]).some(function(w){ return words(f.col).indexOf(w) >= 0; }) && !(fe && words((fe.col || "") + " " + (fe.name || "")).length) ? "・色は框に合わせて「" + f.col + "」" : "・色は玄関の床に合わせて「" + f.col + "」") : (fe ? "・床の色に合う色が造作材のデータに無いので「" : "・床をまだ選んでいないので「") + f.col + "」で計算（仕様の［造作材］で選び直せます）");
  }
  /* CAD-936（翔伍 12/07「要ります」）：上り框・玄関巾木・巾木・見切りを、カタログの実際の商品から選び直す。メーカー → 形 → 色の順に小分け。いつでも「床に合わせて自動」に戻せる */
  var KN = { kamachi: "上り框", genkanHaba: "玄関巾木", habaki: "巾木", mikiri: "見切り" };
  function e936(t){ return String(t == null ? "" : t).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function yen(v){ return Math.round(v).toLocaleString("ja-JP"); }
  function S936(){ return typeof S !== "undefined" && S ? S : null; }
  function open(kind, done){
    var mb = document.getElementById("mbox"), md = document.getElementById("modal"); if (!mb || !md) return;
    var BT = 'style="display:block;width:100%;text-align:left;min-height:48px;padding:6px 12px;margin-top:6px;font-size:15px;white-space:normal"';
    function btn(a, t, sub){ return '<button type="button" ' + a + ' ' + BT + '><b>' + e936(t) + '</b>' + (sub ? '<br><span style="font-size:12px;color:#6B5B45">' + e936(sub) + '</span>' : '') + '</button>'; }
    function finish(v){ md.hidden = true; var s = S936(); if (!s) return; try { pushUndo(); } catch(e){} s.zou936 = s.zou936 || {}; if (v) s.zou936[kind] = v; else delete s.zou936[kind]; if (kind === "mikiri") delete s.tkMikiri388;
      try { save(); } catch(e){} try { toast(KN[kind] + (v ? "を「" + v.label + "」にしました" : "は床に合わせて自動にしました")); } catch(e){} if (done) done(); }
    function show(title, h, back){ mb.innerHTML = "<h3>" + e936(title) + "</h3>" + h + (back ? btn('data-z936b="1"', "◀ 戻る") : "") + '<button type="button" data-z936x="1" style="width:100%;margin-top:10px;min-height:44px">閉じる</button>';
      md.hidden = false; mb.querySelector("[data-z936x]").onclick = function(){ md.hidden = true; }; var b = mb.querySelector("[data-z936b]"); if (b) b.onclick = back; }
    function lens(f){ return f.rows.map(function(r){ return (r.L).toLocaleString("ja-JP") + " " + yen(r.price) + "円" + (r.q > 1 ? "/" + r.q + "本入り梱" : ""); }).join("・"); }
    function maker(){
      if (!Z.rows.length){ show(KN[kind], "<p class='hint'>造作材のカタログを読み込み中です。少し待ってから、もう一度押してください</p>"); load(); return; }
      var F = fams(kind), M = [];
      F.forEach(function(f){ if (!M.some(function(m){ return m.mk === f.mk; })) M.push({ mk: f.mk, maker: f.maker, n: 0 }); });
      M.forEach(function(m){ m.n = F.filter(function(f){ return f.mk === m.mk; }).length; });
      show(KN[kind] + "：メーカー", btn('data-z936a="1"', "床に合わせて自動（おすすめ）", "床のメーカー・色に近い物をアプリが選びます") + M.map(function(m, i){ return btn('data-z936m="' + i + '"', m.maker, m.n + "種類"); }).join(""));
      mb.querySelector("[data-z936a]").onclick = function(){ finish(null); };
      mb.querySelectorAll("[data-z936m]").forEach(function(b){ b.onclick = function(){ shape(M[+b.dataset.z936m]); }; });
    }
    function shape(m){
      var F = fams(kind, m.mk), G = [];
      F.forEach(function(f){ var k = f.n + "|" + f.H + "|" + f.D, g = G.filter(function(x){ return x.k === k; })[0]; if (!g){ g = { k: k, n: f.n, H: f.H, D: f.D, F: [] }; G.push(g); } g.F.push(f); });
      if (G.length === 1){ color(m, G[0], maker); return; }
      show(KN[kind] + "：" + m.maker, G.map(function(g, i){ return btn('data-z936g="' + i + '"', (g.n || KN[kind]) + (g.H ? "（" + g.H + "×" + g.D + "）" : ""), "色 " + g.F.length + "種類・" + lens(g.F[0])); }).join(""), maker);
      mb.querySelectorAll("[data-z936g]").forEach(function(b){ b.onclick = function(){ color(m, G[+b.dataset.z936g], function(){ shape(m); }); }; });
    }
    function color(m, g, back){
      if (g.F.length === 1){ pickF(g.F[0]); return; }
      show(KN[kind] + "：色", "<p class='hint' style='margin:0 0 4px'>" + e936(m.maker + " " + (g.n || "") + (g.H ? "（" + g.H + "×" + g.D + "）" : "")) + "</p>" + g.F.map(function(f, i){ return btn('data-z936c="' + i + '"', f.col || "（色の名前なし）", f.rows.map(function(r){ return r.hb; }).join("・") + "／" + lens(f)); }).join(""), back);
      mb.querySelectorAll("[data-z936c]").forEach(function(b){ b.onclick = function(){ pickF(g.F[+b.dataset.z936c]); }; });
    }
    function pickF(f){ finish({ key: f.key, label: f.maker + " " + out(f, "").label }); }
    maker();
  }
  /* 仕様の床の画面に出す4行（今の物と［選ぶ］） */
  function specHtml(){
    var s = S936() || {};
    return '<div class="z936box"><div class="sub2" style="margin-top:10px">造作材（上り框・玄関巾木・巾木・見切り）</div>' + ["kamachi", "genkanHaba", "habaki", "mikiri"].map(function(k){
      var c = s.zou936 && s.zou936[k], lg = k === "mikiri" && !c && s.tkMikiri388 && typeof tkEntry388A === "function" && tkEntry388A(s.tkMikiri388);
      return '<div style="display:flex;align-items:center;gap:8px;margin-top:6px"><div style="flex:0 0 64px;font-size:13px;font-weight:700">' + KN[k] + '</div><div style="flex:1;font-size:13px;line-height:1.35">' + e936(c ? c.label : lg ? lg.maker + " " + lg.name : "自動（床に合わせる）") + '</div><button type="button" data-z936="' + k + '" style="flex:0 0 auto;min-height:40px;padding:4px 14px">選ぶ</button></div>';
    }).join("") + '</div>';
  }
  function wire(el, done){ el.querySelectorAll("[data-z936]").forEach(function(b){ b.onclick = function(){ open(b.dataset.z936, done); }; }); }
  window.ZOU935 = { pick: pick, load: load, open: open, specHtml: specHtml, wire: wire, get ready(){ return Z.ready; }, get rows(){ return Z.rows; } };
  setTimeout(load, 1500);
})();
