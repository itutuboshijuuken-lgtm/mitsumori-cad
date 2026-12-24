
/* ---------- CAD-935（翔伍 12/07）：造作材（じゅうちゃんの枝 data/catalog/○○/zousaku.json：上り框・玄関巾木・巾木・見切り）を自動で読む。
   index.json で group が「造作材」の物を全部読む（じゅうちゃんがメーカーを足せば、アプリを直さなくても入る）。
   読んだ物は端末に控えて、次からは電波が無くても使う。框・玄関巾木の見積（famPick926）が、玄関の床のメーカー・色に合わせてここから選ぶ ---------- */
(function(){
  "use strict";
  var MK = { daiken: ["daiken", "大建工業"], eidai: ["eidai", "永大産業"], lixil: ["lixil", "LIXIL"], panasonic: ["panasonic", "Panasonic"], woodone: ["woodone", "ウッドワン"], woodtec: ["asahi", "朝日ウッドテック"], asahi: ["asahi", "朝日ウッドテック"], noda: ["noda", "ノダ"], toyotex: ["toyotex", "東洋テックス"], fukuvi: ["fukuvi", "フクビ化学工業"], sangetsu: ["sangetsu", "サンゲツ"], toli: ["toli", "東リ"], tajima: ["tajima", "タジマ"] };   /* CAD-1125：じゅうちゃんが足すメーカーの名前も先に */
  var KEY = "zou936c", Z = { ready: false, rows: [], at: 0 };
  function base(){ return window.CAT705_BASE || "data/catalog/"; }
  function get(u){ return fetch(u, { cache: "no-cache" }).then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); }); }
  var KP1213 = /^(madowaku|dan|kekomi|sasara|kaidanKamachi)$/;   /* CAD-1213：窓枠と階段は、形（しゃくり付き・箱型・オープン型…）が（ ）の中に書いてあるので、大きさの（ ）だけ取る */
  function flat(e, d){
    var m = MK[e.maker] || [String(e.maker || "").toLowerCase(), e.maker], out = [];
    (d && Array.isArray(d.base) ? d.base : []).forEach(function(r){
      if (!r || !r.kind || !(+r.price > 0) || !(+r.L > 0)) return;
      var hb = String(r.hb || ""), nm0 = String(r.name || ""), q = +r.caseQty > 1 ? +r.caseQty : +((nm0.match(/(\d+)本入/) || [])[1] || 1);   /* CAD-948：じゅうちゃんの caseQty（梱・ケースの入数）を先に（永大 FMU は名前に入数が無い） */ out.push({ k: r.kind, mk: m[0], maker: m[1], n: nm0.split(hb).join("").replace(KP1213.test(r.kind) ? /（[\d,.×xX\s]+）/g : /（[^）]*）/g, "").replace(/・?\d+本入り?梱?/, "").replace(/\s+/g, " ").replace(/\s*・\s*/g, "・").trim(), hb: hb, price: +r.price, q: q > 1 ? q : 1, L: +r.L, H: +r.H || 0, D: +r.D || 0, col: String(r.col || "") });   /* q＝1梱の本数（値段は梱の値段） */   /* n＝品番と大きさを抜いた名前（端末の控えを軽く） */
    });
    return out;
  }
  /* CAD-1197：カタログの控えは IndexedDB（大きい入れ物）に。localStorage（約5MB）に入れていたら造作材だけで いっぱい（約5M字）になり、
     現場の保存まで書けなくなっていた（見回り 12/18：QuotaExceededError）。前の控えは localStorage から消して空ける */
  var KV1197 = (function(){ var dbp = null; function db(){ return dbp || (dbp = new Promise(function(ok, ng){ try { var r = indexedDB.open("mitsumori-cache", 1); r.onupgradeneeded = function(){ r.result.createObjectStore("kv"); }; r.onsuccess = function(){ ok(r.result); }; r.onerror = function(){ ng(r.error); }; } catch(e){ ng(e); } })); }
    return { get: function(k){ return db().then(function(d){ return new Promise(function(ok){ try { var t = d.transaction("kv").objectStore("kv").get(k); t.onsuccess = function(){ ok(t.result || null); }; t.onerror = function(){ ok(null); }; } catch(e){ ok(null); } }); }).catch(function(){ return null; }); },
      set: function(k, v){ return db().then(function(d){ return new Promise(function(ok){ try { var tx = d.transaction("kv", "readwrite"); tx.objectStore("kv").put(v, k); tx.oncomplete = function(){ ok(true); }; tx.onerror = function(){ ok(false); }; } catch(e){ ok(false); } }); }).catch(function(){ return false; }); } };
  })();
  function oldLS1197(k){ var c = null; try { var s = localStorage.getItem(k); if (s){ c = JSON.parse(s); localStorage.removeItem(k); } } catch(e){ try { localStorage.removeItem(k); } catch(x){} } return c; }
  (function(){ var use = function(c){ if (c && Array.isArray(c.rows) && c.rows.length && !Z.rows.length){ Z.rows = c.rows; Z.at = c.at || 0; Z.ready = true; } };
    var o = oldLS1197(KEY); if (o){ use(o); KV1197.set(KEY, o); } else KV1197.get(KEY).then(use); KV1197.set("zou936b", null); })();   /* CAD-1213：名前の取り方が変わったので控えの名前も替え、前の控えは空ける */
  function redraw(){ try { var m = document.getElementById("mat"); if (m && m.offsetParent && typeof drawEst === "function") drawEst(); } catch(e){} try { if (window.EST721 && EST721.saiga) EST721.saiga(); } catch(e){} }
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
        KV1197.set(KEY, { at: Z.at, rows: rows });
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
    var A = Z.rows.filter(function(r){ return (kind === "doumikiri" ? (r.k === "mikiri" && /胴見切/.test(r.n)) : r.k === kind) && (!mk || r.mk === mk) && r.L <= 4000 && !(kind === "mikiri" && WALL.test(r.n)); });   /* 材は4mまで（翔伍の決まり）。CAD-1151：胴見切り＝見切りのうち「胴見切」の物（階段の吹き抜けに回す） */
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
  var KN = { kamachi: "上り框", genkanHaba: "玄関巾木", habaki: "巾木", mikiri: "見切り", mawaribuchi: "回り縁", doumikiri: "胴見切り", madowaku: "窓枠", kaidan: "階段" };   /* CAD-1151：胴見切り（階段の吹き抜け） */   /* CAD-1127：回り縁も選べる */
  /* CAD-1087：お客さんにも分かるように、何の材か（読み方・どこ・何のため）と、形の名前の意味を1行で */
  var KX1087 = { kamachi: "上り框（あがりかまち）：玄関の段差の角に付ける横の材。一番よく踏まれる所です。", genkanHaba: "玄関巾木（げんかんはばき）：玄関の段差の立ち上がり（框の下の面）に張る板。靴が当たっても傷まないようにします。", habaki: "巾木（はばき）：壁の一番下、床との境目に付ける細い板。掃除機や足が当たっても、壁が傷まないようにします。", mikiri: "見切り：床の材料が変わる所や、床の端に付ける細い材。継ぎ目をきれいにして、めくれを防ぎます。" };
  KX1087.mawaribuchi = "回り縁（まわりぶち）：天井と壁の角に回す細い材。天井の端のすき間を隠します。";
  KX1087.doumikiri = "胴見切り（どうみきり）：壁の途中に横に回す細い板です。階段の吹き抜けでは、2階の床の高さに回して、1階と2階の壁の継ぎ目を隠します。";
  function kx(kind){ return KX1087[kind] ? '<p class="hint" style="margin:0 0 6px;font-size:13px;line-height:1.5">' + e936(KX1087[kind]) + "</p>" : ""; }
  var DS1087 = [
    [/リフォーム/, { habaki: "背が高く、前の巾木の跡を隠せるリフォーム向け", kamachi: "今の框にかぶせて付けるリフォーム向け", "": "リフォーム向け" }],
    [/気密/, "床と壁のすき間をふさぐ気密タイプ"], [/スライド/, "床の凸凹に合わせて上下に動かせる形（すき間が出にくい）"], [/薄型/, "薄くてすっきり見える"], [/20m巻/, "長い巻き物で、継ぎ目が出にくい"],
    [/L型/, { kamachi: "今の框にかぶせて付ける形（リフォーム向け）", mikiri: "床の端や段の角を納めるL字の形", "": "" }], [/芯あり/, "中まで材が詰まった框"],
    [/WPC/, "樹脂と木の粉でできた材。水や傷に強い"], [/突板/, "表面が本物の木の薄い板"], [/化粧シート/, "木目を印刷したシート張り（手頃）"], [/和風/, "和風の玄関向け"], [/集合住宅/, "マンション向けの小さい框"],
    [/石目/, "石のような柄"], [/鏡面/, "つやのある仕上げ"], [/艶消し/, "つやを抑えた仕上げ"],
    [/段差|スロープ/, "高さの違う床の境目に付ける（つまずきにくい）"], [/T型/, "同じ高さの床の継ぎ目に付ける"], [/和洋室|和室/, "畳とフローリングの境目に付ける"], [/建具用クロス/, "ドア枠まわりのクロスの端を押さえる"], [/クロス見切/, "クロスの端を押さえて、めくれを防ぐ"],
    [/タイル見切/, "タイルの端をきれいに納める"], [/胴見切/, "壁の途中で、材料を張り分ける所に付ける"], [/継手/, "床材のつなぎ目に付ける"], [/壁見切|壁際|壁付け/, "床の端の、壁際に付ける"], [/出隅/, "壁の出っぱった角を守る"],
    [/コーナー/, "巾木の角に付ける部材"], [/ジョイナー/, "板と板のつなぎ目に入れる部材"], [/リフォームフロア|薄床|6mmタイプ|1\.5mmタイプ/, "上から張る薄い床の端を納める"], [/アルミ/, "アルミ製"]
  ];
  function desc1087(kind, n){ var o = []; DS1087.forEach(function(d){ if (o.length >= 2 || !d[0].test(String(n || ""))) return; var t = typeof d[1] === "string" ? d[1] : (d[1][kind] != null ? d[1][kind] : d[1][""]); if (t && o.indexOf(t) < 0) o.push(t); }); return o.join("。"); }
  function short1087(kind, n){ var t = String(n || "").replace(new RegExp("^" + KN[kind] + "\\s*・\\s*"), "").trim(); return t || KN[kind]; }
  function dims1087(kind, H, D){ if (!(+H > 0) && !(+D > 0)) return ""; if (kind === "habaki") return (+H > 0 ? "高さ" + H + "mm・" : "") + (+D > 0 ? "厚み" + D + "mm・" : ""); return "断面 " + (+H > 0 ? H : "－") + "×" + (+D > 0 ? D : "－") + "mm・"; }
  function e936(t){ return String(t == null ? "" : t).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function yen(v){ return Math.round(v).toLocaleString("ja-JP"); }
  function S936(){ return typeof S !== "undefined" && S ? S : null; }
  function open(kind, done, opt){
    if ((kind === "madowaku" || kind === "kaidan") && window.KS1213){ KS1213.open(kind, done); return; }   /* CAD-1213：窓枠・階段（src/ks1213.js） */
    /* CAD-1125：opt.set(v)＝ドア1か所だけに付ける（家じゅうの設定は変えない）。opt.auto＝「自動」のボタンの字（false＝出さない） */
    var mb = document.getElementById("mbox"), md = document.getElementById("modal"); if (!mb || !md) return;
    var BT = 'style="display:block;width:100%;text-align:left;min-height:48px;padding:6px 12px;margin-top:6px;font-size:15px;white-space:normal"';
    function btn(a, t, sub, sw){ return '<button type="button" ' + a + ' ' + BT + '>' + (sw ? '<span style="float:left;width:44px;height:44px;margin:2px 10px 2px 0;border-radius:6px;border:1px solid rgba(0,0,0,.18);background:' + sw + '"></span>' : '') + '<b>' + e936(t) + '</b>' + (sub ? '<br><span style="font-size:12.5px;line-height:1.45;color:#4A5563">' + e936(sub).replace(/\n/g, "<br>") + '</span>' : '') + '</button>'; }
    function finish(v){ md.hidden = true; var s = S936(); if (!s) return; try { pushUndo(); } catch(e){}
      if (opt && opt.set){ opt.set(v); try { save(); } catch(e){} try { toast(KN[kind] + (v ? "を「" + v.label + "」にしました" : "は家じゅうの物と同じにしました")); } catch(e){} if (done) done(); return; } s.zou936 = s.zou936 || {}; if (v) s.zou936[kind] = v; else delete s.zou936[kind]; if (kind === "mikiri") delete s.tkMikiri388;
      try { save(); } catch(e){} try { toast(KN[kind] + (v ? "を「" + v.label + "」にしました" : "は床に合わせて自動にしました")); } catch(e){} if (done) done(); }
    function show(title, h, back){ mb.innerHTML = "<h3>" + e936(title) + "</h3>" + h + (back ? btn('data-z936b="1"', "◀ 戻る") : "") + '<button type="button" data-z936x="1" style="width:100%;margin-top:10px;min-height:44px">閉じる</button>';
      md.hidden = false; mb.querySelector("[data-z936x]").onclick = function(){ md.hidden = true; }; var b = mb.querySelector("[data-z936b]"); if (b) b.onclick = back; }
    function lens(f){   /* CAD-1087（翔伍 12/12「巾木とかの類わかりやすくして」）：「2,700 23,300円/10本入り梱」→「長さ 2.7m・10本入り・1mあたり 定価863円」 */
      var R = f.rows.slice().sort(function(a, b){ return a.L - b.L; }), pm = R.map(function(r){ return r.price / (r.q || 1) / (r.L / 1000); }), lo = Math.min.apply(null, pm), hi = Math.max.apply(null, pm);
      var qs = R.map(function(r){ return r.q || 1; }).filter(function(q, i, a){ return a.indexOf(q) === i; });
      return "長さ " + R.map(function(r){ return +(r.L / 1000).toFixed(2) + "m"; }).filter(function(x, i, a){ return a.indexOf(x) === i; }).join("・") + (qs.length === 1 && qs[0] > 1 ? "・" + qs[0] + "本入り" : "") + "・1mあたり 定価" + yen(lo) + (Math.round(hi) > Math.round(lo) ? "〜" + yen(hi) : "") + "円";
    }
    function maker(){
      if (!Z.rows.length){ show(KN[kind], "<p class='hint'>造作材のカタログを読み込み中です。少し待ってから、もう一度押してください</p>"); load(); return; }
      var F = fams(kind), M = [];
      F.forEach(function(f){ if (!M.some(function(m){ return m.mk === f.mk; })) M.push({ mk: f.mk, maker: f.maker, n: 0 }); });
      M.forEach(function(m){ m.n = F.filter(function(f){ return f.mk === m.mk; }).length; });
      if (!M.length){ show(KN[kind], "<p class='hint'>" + KN[kind] + "は、まだカタログのデータがありません</p>"); return; }
      show(KN[kind] + "：メーカー", kx(kind) + (opt && opt.auto === false ? "" : btn('data-z936a="1"', opt && opt.auto ? opt.auto : "床に合わせて自動（おすすめ）", "床のメーカー・色に近い物をアプリが選びます")) + M.map(function(m, i){ return btn('data-z936m="' + i + '"', m.maker, m.n + "種類"); }).join(""));
      var za = mb.querySelector("[data-z936a]"); if (za) za.onclick = function(){ finish(null); };
      mb.querySelectorAll("[data-z936m]").forEach(function(b){ b.onclick = function(){ shape(M[+b.dataset.z936m]); }; });
    }
    function shape(m){
      var F = fams(kind, m.mk), G = [];
      F.forEach(function(f){ var k = f.n + "|" + f.H + "|" + f.D, g = G.filter(function(x){ return x.k === k; })[0]; if (!g){ g = { k: k, n: f.n, H: f.H, D: f.D, F: [] }; G.push(g); } g.F.push(f); });
      if (G.length === 1){ color(m, G[0], maker); return; }
      show(KN[kind] + "：" + m.maker, kx(kind) + G.map(function(g, i){ var d = desc1087(kind, g.n); return btn('data-z936g="' + i + '"', short1087(kind, g.n), (d ? d + "\n" : "") + dims1087(kind, g.H, g.D) + "色" + g.F.length + "種類\n" + lens(g.F[0])); }).join(""), maker);
      mb.querySelectorAll("[data-z936g]").forEach(function(b){ b.onclick = function(){ color(m, G[+b.dataset.z936g], function(){ shape(m); }); }; });
    }
    function color(m, g, back){
      if (g.F.length === 1){ pickF(g.F[0]); return; }
      show(KN[kind] + "：色", "<p class='hint' style='margin:0 0 4px'>" + e936(m.maker + " " + (g.n || "") + (g.H ? "（" + g.H + "×" + g.D + "）" : "")) + "</p>" + g.F.map(function(f, i){ return btn('data-z936c="' + i + '"', f.col || "（色の名前なし）", lens(f) + "\n品番 " + f.rows.map(function(r){ return r.hb; }).join("・"), window.KS1213 ? KS1213.hex(f.col, 1) : ""); }).join(""), back);   /* CAD-1213：色の四角（名前からの目安）を左に */
      mb.querySelectorAll("[data-z936c]").forEach(function(b){ b.onclick = function(){ pickF(g.F[+b.dataset.z936c]); }; });
    }
    function pickF(f){ finish({ key: f.key, label: f.maker + " " + out(f, "").label, H: +f.H || 0, D: +f.D || 0, col: f.col || "" }); }   /* CAD-1122：立体の巾木の高さ・厚み・色にも使う */
    maker();
  }
  /* 仕様の床の画面に出す4行（今の物と［選ぶ］） */
  function specHtml(){
    var s = S936() || {};
    return '<div class="z936box"><div class="sub2" style="margin-top:10px">造作材（上り框・玄関巾木・巾木・見切り・窓枠・階段）</div>' + ["kamachi", "genkanHaba", "habaki", "mikiri", "madowaku", "kaidan"].map(function(k){
      var c = s.zou936 && s.zou936[k], lg = k === "mikiri" && !c && s.tkMikiri388 && typeof tkEntry388A === "function" && tkEntry388A(s.tkMikiri388);
      return '<div style="display:flex;align-items:center;gap:8px;margin-top:6px"><div style="flex:0 0 64px;font-size:13px;font-weight:700">' + KN[k] + '</div><div style="flex:1;font-size:13px;line-height:1.35">' + e936(c ? c.label : lg ? lg.maker + " " + lg.name : k === "madowaku" ? "単価表の値段のまま" : k === "kaidan" ? "おまかせ（ノダ カナエル）" : "自動（床に合わせる）") + '</div><button type="button" data-z936="' + k + '" style="flex:0 0 auto;min-height:40px;padding:4px 14px">選ぶ</button></div>';
    }).join("") + '</div>';
  }
  function wire(el, done){ el.querySelectorAll("[data-z936]").forEach(function(b){ b.onclick = function(){ open(b.dataset.z936, done); }; }); }
  window.ZOU935 = { pick: pick, load: load, open: open, specHtml: specHtml, wire: wire, kn: function(k){ return KN[k] || k; },
    has: function(k){ return k === "doumikiri" ? fams(k).length > 0 : Z.rows.some(function(r){ return r.k === k; }); },   /* CAD-1125：その種類のデータがあるか（無い物は選ばせない） */
    autoDou1151: function(){   /* CAD-1151：胴見切りを「おまかせ」にした時の物。白だと付いているのが分からない（翔伍 12/15）ので、木の色（オーカー・ベージュ・ブラウン）を先に。データが無い時は null */
      var F = fams("doumikiri"); if (!F.length) return null;
      var rk = function(f){ var c = String(f.col || ""); return /オーカー/.test(c) ? 0 : /ベージュ|ナチュラル|オーク/.test(c) ? 1 : /ブラウン|チェリー|ウォ/.test(c) ? 2 : /ホワイト|白/.test(c) ? 9 : 5; };
      var f = F.slice().sort(function(a, b){ return rk(a) - rk(b) || (b.rows.length - a.rows.length); })[0];
      return { key: f.key, label: f.maker + " " + out(f, "").label, H: +f.H || 0, D: +f.D || 0, col: f.col || "", auto: 1 }; },
    byKey: function(k, key){ if (!key) return null; var f = fams(k, String(key).split("|")[0]).filter(function(x){ return x.key === key; })[0]; return f ? out(f, "・選んだ物") : null; }, get ready(){ return Z.ready; }, get rows(){ return Z.rows; } };
  setTimeout(load, 1500);
})();
