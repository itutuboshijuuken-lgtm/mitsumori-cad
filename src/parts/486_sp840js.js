
/* ===== CAD-840：仕様の画面を作り直す（翔伍 11/30「仕様わかりにくいし要らなそうなものが多い。せいりして」「画面の並び配置も自由に決めていい」
   「単価もどこで入れるかわかりにくい。それぞれ自分の単価、自分の使い慣れた材料があるだろうから、各部材、材の太さ、好きなものに変えてボタンにできる様にしてほしい。単価も」）
   ・タブ：床｜壁｜天井｜建具｜（内装）部屋ごと／（新築）外まわり｜その他。部分工事だけの時はタブなし。
   ・どのボタンにも、その単価を小さく出す。［✎ 自分用］で 名前・単価・隠す・自分の材料（太さ・厚み）を足す。
     単価は単価表と同じ所（PR）に入る＝二重にならない。名前・隠す・足した物は端末に覚える（PR.my840）。
   ・今までの細かい部品（床の範囲・壁/天井の工事の木・断熱・建具・構造・部分工事・部屋ごと）は、そのまま移して使う（計算は1文字も変えない）。
   ・古い並び（#st4 の中の残り）は隠すだけ。値は S の同じ所を使う。 */
(function(){
  "use strict";
  var $ = function(id){ return document.getElementById(id); };
  function esc(t){ return String(t == null ? "" : t).replace(/[&<>"']/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fm(n){ return Math.round(+n || 0).toLocaleString("ja-JP"); }
  function pro(){ try { return localStorage.getItem("exp259") === "1"; } catch(e){ return false; } }
  function md(){ return S.mode === "zo" ? "zo" : S.mode === "pt" ? "pt" : "rf"; }
  function clk(sel){ var b = document.querySelector(sel); if (b){ b.click(); return true; } return false; }
  function after(){ try { save(); } catch(e){} try { drawSpec(); } catch(e){} }
  function setS(k, v){ try { pushUndo(); } catch(e){} if (v === undefined) delete S[k]; else S[k] = v; after(); }
  function my(){ PR.my840 = PR.my840 || {}; return PR.my840; }
  function myRow(id){ var M = my(); M[id] = M[id] || { lab: {}, hide: [], add: [] }; return M[id]; }
  function sel840(){ S.my840sel = S.my840sel || {}; return S.my840sel; }

  /* ---------- 単価（単価表と同じ所） ---------- */
  function unitOf(key){ for (var i = 0; i < WORK.length; i++) if (WORK[i][0] === key) return WORK[i][2].replace(/^円/, ""); return ""; }
  function pw(key){ return function(){ var w = workP(key); if (/^dan[FWC]$/.test(key) && typeof danPrice266 === "function") w = danPrice266(key);
    var u = unitOf(key); return { p: w.p, avg: !!w.avg, u: u, pct: u === "%", what: "work:" + key, set: function(v){ PR.work[key] = v; } }; }; }
  function upItem(match, mk, v){
    var hit = PR.items.filter(match);
    var real = hit.filter(function(it){ return !it.kari; }), it = (real.length ? real : hit)[0];
    if (it){ it.price = v; it.qty = 1; it.kari = false; it.unit = it.unit || mk.unit; }
    else PR.items.push(Object.assign(mk, { price: v, qty: 1 }));
  }
  function psh(cat, t){ return function(){ var r = null; try { r = sheetPrice(cat, t, 910, 1820); } catch(e){} return { p: r ? r.p : 0, avg: r ? !!r.avg : true, u: "/枚", what: "sheet:" + cat + ":" + t,
    set: function(v){ upItem(function(it){ return it.cat === cat && Math.abs((it.t || 0) - t) < .6 && ((Math.abs(it.w - 910) < 15 && Math.abs(it.len - 1820) < 15) || (Math.abs(it.w - 1820) < 15 && Math.abs(it.len - 910) < 15)); },
      { name: cat + " " + t + "mm 3×6（自分の単価）", cat: cat, sp: "", t: t, w: 910, len: 1820, unit: "枚" }, v); } }; }; }
  function plm(spKey, a, b){ return function(){ var sp = (S.sp && S.sp[spKey]) || "スギ", r = null; try { r = lumberPrice(sp, a, b, 4000); } catch(e){}
    return { p: r ? r.p : 0, avg: r ? !!r.avg : true, u: "/本（4m）", sp: sp, what: "lum:" + sp + ":" + a + "x" + b,
      set: function(v){ upItem(function(it){ return it.cat === "木材" && normSp(it.sp) === sp && secEq(it, a, b) && Math.abs((it.len || 0) - 4000) < 60; },
        { name: sp + " " + a + "×" + b + " 4m（自分の単価）", cat: "木材", sp: sp, t: a, w: b, len: 4000, unit: "本" }, v); } }; }; }
  function ptxt(P){ if (!P) return ""; if (!(P.p > 0)) return '<i class="miss840">単価なし</i>';
    return (P.pct ? fm(P.p) + "%" : fm(P.p) + "円" + P.u) + (P.avg ? "<em>（仮）</em>" : ""); }

  /* ---------- 項目の決まり ---------- */
  var GBK = [["石膏ボード", "石膏"], ["強化石膏ボード", "強化"], ["シージングボード", "シージング"], ["ラワン合板", "ラワン"], ["ケイカル板", "ケイカル"], ["Mクロス", "Mクロス"]];
  function gbShort(v){ var p = gbParse(v), k = GBK.filter(function(x){ return x[0] === p[0]; })[0]; return (k ? k[1] : p[0]) + " " + p[1]; }
  function gbOpts(list){ return list.map(function(v){ var p = gbParse(v); return [v, gbShort(v), psh(p[0], p[1]), /シージング|ラワン/.test(v)]; }); }
  var PLASTER = { diato: 1, shikkui: 1, juraku: 1 };
  function rfW(){ return S.rfWall || "none"; } function rfC(){ return S.rfCeil || "none"; }
  function wallMatNow(){ return md() === "zo" && S.cloth === false ? "none" : (S.rfWallMat || "cloth"); }
  function ceilWood(){ return S.ceilFrame !== "lgs"; }
  function plasterAny840(){ try { var w = wallMatNow(); if (w === "diato" || w === "juraku") return true;   /* CAD-841：聚楽・珪藻土がどこかにある時だけ、付け柱の行を出す */
    if ((S.fx || []).some(function(f){ return f && f.k === "accent" && f.pat === "cat" && f.cat && f.cat.g === "塗り壁" && (f.cat.k841 === "diato" || f.cat.k841 === "juraku"); })) return true;
    return /"wm":"(diato|juraku)"/.test(JSON.stringify([S.roomFin || null, S.roomRecs || null])); } catch(e){ return false; } }
  function ceilDeep(){ return md() === "zo" || rfC() === "frame"; }
  var CHS = [2200, 2300, 2400, 2500, 2600];
  function chOpts(k){ var cur = +S[k] || 2400, L = CHS.map(function(v){ return [String(v), fm(v)]; }); if (CHS.indexOf(cur) < 0) L.push([String(cur), fm(cur)]); L.push(["pad", "ほか"]); return L; }
  function chSet(k){ return function(v){ if (v === "pad"){ openPad({ title: "天井の高さ（床から天井まで）", unit: "mm", value: +S[k] || 2400, done: function(n){ if (n > 1500 && n < 6000){ setS(k, Math.round(n)); try { drawSec(); } catch(e){} } } }); return; }
    setS(k, +v); try { drawSec(); } catch(e){} }; }

  var ROWS = [
    /* 床 */
    { id: "rfCur", tab: "床", m: "rf", t: "今の床", sub: "家でいちばん広い床（はがす手間に使います）", get: function(){ return S.rfCur || "wood"; }, cols: 2,
      opts: function(){ return [["wood", "フローリング"], ["tatami", "畳"], ["cf", "CF・タイル"], ["dobuki", "土間"]]; }, set: function(v){ clk('[data-rfcur="' + v + '"]'); } },
    { id: "rfFloor", tab: "床", m: "rf", t: "床の工事", sub: "部屋ごとに変える時は、図面で部屋を押して決めます", get: function(){ return S.rfFloor || "none"; }, cols: 2,   /* CAD-961：部屋の3Dの画面と同じ言葉に */
      opts: function(){ return [["none", "工事なし"], ["fin", "上に貼る（はがさない）"], ["base", "上に合板＋仕上げを貼る"], ["strip", "下地からはがして張り替え"], ["tat", "畳をやめて床にする"], ["frame", "大引からやり直す（1階）"], ["joist", "根太からやり直す（2階など）"], ["new", "土間に床を作る"], ["oki", "置き床"]]; },
      set: function(v){ clk('[data-rff="' + v + '"]'); } },
    { id: "tatami958", tab: "床", show: function(){ return false; },   /* CAD-961：畳の大きさは「この家で使う床」の畳の行［大きさ］へ移した */ t: "畳の大きさ", sub: "帖の数え方と、畳の枚数に使います",   /* CAD-958 */
      get: function(){ return S.tatami958 || "chukyo"; }, cols: 2,
      opts: function(){ return [["kyo", "京間（955×1910）"], ["chukyo", "中京間（910×1820）"], ["edo", "江戸間（880×1760）"], ["danchi", "団地間（850×1700）"]]; },
      set: function(v){ setS("tatami958", v); try { drawPlan(); } catch(e){} } },
    { block: "fl", tab: "床", t: "この家で使う床", sub: "押すと、カタログの商品から選べます", ids: ["specFl138"] },
    { id: "flBaseT", tab: "床", m: "rf", show: function(){ return S.rfFloor === "base"; }, t: "下地の合板の厚み", get: function(){ return String(S.rfFloorBaseT == null ? 12 : S.rfFloorBaseT); },
      opts: function(){ return [9, 12, 15].map(function(t){ return [String(t), t + "mm", psh("構造用合板", t)]; }); }, set: function(v){ setS("rfFloorBaseT", +v); },
      add: { kind: "thick", cat: "構造用合板", key: "rfFloorBaseT", unit: "mm" } },
    { id: "joistSec", tab: "床", m: "rf", pro: true, show: function(){ return S.rfFloor === "joist"; }, t: "根太の太さ", get: function(){ return String(jsB840()); },
      opts: function(){ return [45, 60].map(function(b){ return [String(b), "45×" + b, plm("taruki", 45, b)]; }); }, set: function(v){ setS("joistSec", String(v)); },
      add: { kind: "joist" } },
    { block: "danF", tab: "床", m: "rf", t: "床の断熱", dan: "danF" },   /* CAD-1007：新築・増築は［断熱・気密］のタブへ */
    /* 壁 */
    { block: "rfWall", tab: "壁", m: "rf", t: "壁の工事", ids: ["rfWall"] },
    { id: "wallMat", tab: "壁", show: function(){ return md() === "zo" || rfW() !== "none"; }, t: "壁の仕上げ", get: wallMatNow, cols: 3, clone: true,
      opts: function(){ var zo = md() === "zo", L = [["cloth", "クロス", pw(zo ? "clothNew" : "cloth")], ["paint", "塗装", pw("wallPaint")], ["diato", "珪藻土", pw("wallDiato")], ["shikkui", "漆喰", pw("wallShikkui")], ["juraku", "聚楽", pw("wallJuraku")], ["seni", "繊維壁（砂壁）", pw("wallSeni")], ["ita", "板張り（羽目板）", pw("wallIta")], ["kesho", "化粧合板", pw("wallKesho")]];   /* CAD-959：シンプルでも全部出す */
        if (zo) L.push(["none", "仕上げなし（天井も）"]); return L; },
      set: function(v){ if (md() === "zo"){ if (v === "none"){ clk('[data-cl="0"]'); return; } if (S.cloth === false) clk('[data-cl="1"]'); } clk('[data-rfwm="' + v + '"]'); } },
    { id: "sakan", tab: "壁", show: function(){ return !!PLASTER[wallMatNow()]; }, t: "塗り壁の下地調整", get: function(){ return S.rfSakanBase !== false ? "1" : "0"; },
      opts: function(){ return [["1", "付ける", pw("wallShitaji")], ["0", "付けない"]]; }, set: function(v){ clk('[data-rfsb="' + v + '"]'); } },
    { id: "tsuke", tab: "壁", show: plasterAny840, t: "付け柱", sub: "聚楽・珪藻土の壁に立てる柱（見付け105・塗り壁より15前に出る）", get: function(){ return S.tsuke841 === false ? "0" : "1"; },
      opts: function(){ return [["1", "立てる", pw("tsuke841")], ["0", "立てない"]]; }, set: function(v){ setS("tsuke841", v === "1" ? undefined : false); } },
    { id: "tsukeP", tab: "壁", pro: true, show: function(){ return plasterAny840() && S.tsuke841 !== false; }, t: "付け柱の間隔", get: function(){ return S.tsukeP841 === 1820 ? "1820" : "910"; },
      opts: function(){ return [["910", "910（半間）"], ["1820", "1,820（1間）"]]; }, set: function(v){ setS("tsukeP841", v === "1820" ? 1820 : undefined); } },
    { id: "gbW", tab: "壁", show: function(){ return md() === "zo" || rfW() === "base" || rfW() === "board"; }, t: "壁のボード", sub: "3×6 1枚の単価", get: function(){ return S.gbW || "石膏ボード 12.5"; }, cols: 3,
      opts: function(){ return gbOpts(GBW); }, set: function(v){ setS("gbW", v); }, add: { kind: "board", key: "gbW" } },
    { id: "danPW", tab: "断熱・気密", show: function(){ return md() === "zo" && !!S.danW; }, t: "壁の断熱材", sub: "立体の見た目と見積（アクリアは設計価格×掛率）", get: function(){ return S.danPW || "acria_w"; }, cols: 2,   /* CAD-1182 */
      opts: function(){ return [["gw", "グラスウール（袋なし・黄）", ""], ["acria_w", "アクリアネクスト 14K（フィルム付き）", ""], ["acria_wa", "アクリアネクストα 20K（高性能）", ""], ["acria_wool", "アクリアウールα（袋なし・白）", ""], ["rw", "ロックウール", ""], ["spray", "吹付けウレタン", ""]]; }, set: function(v){ setS("danPW", v); } },
    { id: "danPC", tab: "断熱・気密", show: function(){ return md() === "zo" && !!S.danC; }, t: "天井の断熱材", sub: "立体の見た目（色・表面）", get: function(){ return S.danPC || "acria_c"; }, cols: 2,
      opts: function(){ return [["gw", "グラスウール（袋なし・黄）", ""], ["acria_c", "アクリアマット 14K（フィルム付き）", ""], ["acria_ca", "アクリアマットα 20K（高性能）", ""], ["rw", "ロックウール", ""], ["cell", "セルロース（吹込み）", ""], ["spray", "吹付けウレタン", ""]]; }, set: function(v){ setS("danPC", v); } },
    { id: "danPF", tab: "断熱・気密", show: function(){ return md() === "zo" && !!S.danF; }, t: "1階の床の断熱材", sub: "立体の見た目（色・表面）", get: function(){ return S.danPF || "xps_p"; }, cols: 2,
      opts: function(){ return [["xps_p", "押出法PS（カネライト・ピンク）", ""], ["xps_b", "押出法PS（スタイロ・青）", ""], ["acria_f", "アクリアUボード（グラスウール板）", ""], ["spray", "吹付けウレタン", ""]]; }, set: function(v){ setS("danPF", v); } },
    { id: "kado1181", tab: "壁", show: function(){ return md() === "zo" || rfW() === "base" || rfW() === "board"; }, t: "窓・ドアの角の鉄板", sub: "ボード・クロスの割れ防止。窓 1か所8枚・ドア 4枚・間仕切りは両面", get: function(){ return S.kado1181 ? "on" : "off"; }, cols: 2,   /* CAD-1181 */
      opts: function(){ return [["off", "入れない", ""], ["on", "入れる", ""]]; }, set: function(v){ setS("kado1181", v === "on"); } },
    { block: "danW", tab: "壁", m: "rf", t: "壁の断熱", dan: "danW" },
    { id: "mabaSec", tab: "壁", pro: true, t: "間柱の太さ", sub: "新しく立てる壁", get: function(){ return S.mabaSec || "45x105"; }, cols: 4,
      opts: function(){ return ["45x105", "30x105", "30x90", "45x90"].map(function(v){ var a = v.split("x"); return [v, a[0] + "×" + a[1], plm("mabashira", +a[0], +a[1])]; }); },
      set: function(v){ setS("mabaSec", v); }, add: { kind: "lumber", key: "mabaSec", sp: "mabashira" } },
    { id: "wallFr", tab: "壁", m: "rf", pro: true, t: "間仕切りの下地", get: function(){ return S.wallFrame478 || "wood"; },
      opts: function(){ return [["wood", "木下地"], ["lgs", "LGS（軽天を自組み）", pw("lgsWall478")]]; }, set: function(v){ setS("wallFrame478", v); } },
    /* 天井 */
    { block: "rfCeil", tab: "天井", m: "rf", t: "天井の工事", ids: ["rfCeil"] },
    { id: "ceilMat", tab: "天井", show: function(){ return md() === "zo" ? S.cloth !== false : rfC() !== "none"; }, t: "天井の仕上げ", get: function(){ return S.rfCeilMat || "cloth"; }, clone: true,
      opts: function(){ return [["cloth", "クロス", pw(md() === "zo" ? "clothNew" : "cloth")], ["paint", "塗装", pw("ceilPaint")], ["lami", "ラミテン", psh("ラミテン", +S.lamiT || 5.5)], ["ita", "板張り（杉・桧）", pw("ceilIta")], ["kesho", "目透し天井（化粧合板）", pw("ceilKesho")], ["gyp", "ジプトーン（化粧石膏ボード）", pw("ceilGyp")]]; },
      set: function(v){ clk('[data-rfcm="' + v + '"]'); } },
    { note: "ceilNone", tab: "天井", show: function(){ return md() === "zo" && S.cloth === false; }, txt: "「仕上げなし」にしているので、天井の仕上げはありません（壁タブの「壁の仕上げ」で変えられます）" },
    { id: "ch", tab: "天井", t: function(){ return md() === "zo" && S.floors === 2 ? "天井の高さ（1階）" : "天井の高さ"; }, sub: "床から天井まで（mm）", get: function(){ return String(+S.ch || 2400); }, cols: 3,
      opts: function(){ return chOpts("ch"); }, set: chSet("ch") },
    { id: "ch2", tab: "天井", m: "zo", show: function(){ return S.floors === 2; }, t: "天井の高さ（2階）", get: function(){ return String(+S.ch2 || 2400); }, cols: 3, opts: function(){ return chOpts("ch2"); }, set: chSet("ch2") },
    { note: "rch1088", tab: "天井", m: null, html: function(){ return rchHtml1088(); }, sig: function(){ return rchSig1088(); } },   /* CAD-1088：部屋ごとの天井の高さ */
    /* CAD-1186（翔伍 12/16「1階の天井は強化ボード。平屋の時も強化ボード」）：新築・増築は1階の天井（S.gbC1・基本＝強化12.5）と2階の天井（S.gbC）を分ける */
    { id: "gbC1", tab: "天井", show: function(){ return (S.rfCeilMat || "cloth") !== "lami" && md() === "zo"; }, t: function(){ return S.floors === 2 ? "1階の天井のボード" : "天井のボード"; }, sub: "3×6 1枚の単価（基本は強化）", get: function(){ return S.gbC1 || "強化石膏ボード 12.5"; }, cols: 3,
      opts: function(){ return gbOpts(GBC); }, set: function(v){ setS("gbC1", v); }, add: { kind: "board", key: "gbC1" } },
    { id: "gbC", tab: "天井", show: function(){ return (S.rfCeilMat || "cloth") !== "lami" && ((md() === "zo" && S.floors === 2) || (md() !== "zo" && /^(base|board|frame)$/.test(rfC()))); }, t: function(){ return md() === "zo" ? "2階の天井のボード" : "天井のボード"; }, sub: "3×6 1枚の単価", get: function(){ return S.gbC || "石膏ボード 9.5"; }, cols: 3,
      opts: function(){ return gbOpts(GBC); }, set: function(v){ setS("gbC", v); }, add: { kind: "board", key: "gbC" } },
    { id: "shorei1181", tab: "天井", show: function(){ return md() === "zo"; }, t: "省令準耐火", sub: "天井のボードの継ぎ目に鋼板（0.4×90）。ボードが足りない時は見積に警告", get: function(){ return S.shorei1181 ? "on" : "off"; }, cols: 2,   /* CAD-1181 */
      opts: function(){ return [["off", "しない", ""], ["on", "する", ""]]; }, set: function(v){ setS("shorei1181", v === "on"); } },
    { id: "lamiT", tab: "天井", show: function(){ return S.rfCeilMat === "lami" && (md() === "zo" || rfC() !== "none"); }, t: "ラミテンの厚み", sub: "化粧してある石膏ボード（クロスは貼らない）", get: function(){ return String(+S.lamiT || 5.5); },
      opts: function(){ return [2, 3.2, 5.5].map(function(t){ return [String(t), t + "mm", psh("ラミテン", t)]; }); }, set: function(v){ setS("lamiT", +v); }, add: { kind: "thick", cat: "ラミテン", key: "lamiT", unit: "mm" } },
    { block: "danC", tab: "天井", m: "rf", t: "天井の断熱", dan: "danC" },
    { block: "dk1006", tab: "断熱・気密", m: "zo", ids: ["dk1006box"] },   /* CAD-1007：床・基礎／壁／天井・屋根／矢切／家ぜんぶ */
    { id: "mawari", tab: "天井", show: function(){ return md() === "zo" || rfC() !== "none"; }, t: "回り縁", sub: "天井と壁の取り合いの見切り", get: function(){ return S.rfMawari ? "1" : "0"; },
      opts: function(){ return [["1", "回す", pw("mawari")], ["0", "回さない（突きつけ）"]]; }, set: function(v){ setS("rfMawari", v === "1"); } },
    { id: "ceilFrame", tab: "天井", pro: true, show: ceilDeep, t: "天井の下地", get: function(){ return S.ceilFrame === "lgs" ? "lgs" : "wood"; },
      opts: function(){ return [["wood", "木（野縁）"], ["lgs", "LGS（軽鉄）", pw("lgsCeil")]]; }, set: function(v){ setS("ceilFrame", v); } },
    { id: "tenjoSec", tab: "天井", pro: true, show: function(){ return ceilDeep() && ceilWood(); }, t: "野縁の太さ", sub: "縁・野縁受け・吊木も同じ材", get: function(){ return tjA840() + "x" + tjB840(); },
      opts: function(){ return [["36x45", "36×45"], ["30x45", "30×45"]].map(function(o){ var a = o[0].split("x"); return [o[0], o[1], plm("tenjo", +a[0], +a[1])]; }); },
      set: function(v){ var a = v.split("x"); try { pushUndo(); } catch(e){} S.tenjoSec = +a[0]; if (+a[1] === 45) delete S.tenjoSecB; else S.tenjoSecB = +a[1]; after(); }, add: { kind: "lumber", key: "tenjoSec", sp: "tenjo" } },
    { id: "ceilKata", tab: "天井", pro: true, show: function(){ return ceilDeep() && ceilWood(); }, t: "野縁の流し方", get: function(){ return S.ceilKata === "chote" ? "chote" : "tante"; },
      opts: function(){ return [["tante", "短手に流す"], ["chote", "長手に流す"]]; }, set: function(v){ try { localStorage.setItem("gosei-ceilkata-v1", v); } catch(e){} setS("ceilKata", v); } },
    { note: "ceilCat", tab: "天井", txt: "部屋ごとに天井の商品（天井材・羽目板など）を選ぶ時は、図面で部屋を押して［仕上げ］、または立体で天井を触って［仕上げ］から。" },
    /* 建具 */
    { block: "sash", tab: "建具", t: "サッシ・ドア", ids: ["sashList"] },
    { block: "tategu", tab: "建具", t: "室内ドア・クローゼット", ids: ["tateguList"] },
    { block: "tfr", tab: "建具", pro: true, t: "建具枠", ids: ["tfrList"] },
    { block: "pil", tab: "建具", ids: ["pilBox"] },
    { note: "tgNote", tab: "建具", txt: "ドア・窓は図面（または立体）で壁を触って置きます。ここでは単価と、新設・そのままを直せます。" },
    /* 外まわり（新築・増築） */
    { id: "modul957", tab: "外まわり", m: "zo", t: "モジュール", sub: "なぞった時のそろえ・坪数から四角・通り芯・柱の間隔", get: function(){ return S.modul === "1000" ? "1000" : "910"; },
      opts: function(){ return [["910", "尺モジュール（910）"], ["1000", "メーターモジュール（1000）"]]; }, set: function(v){ try { pushUndo(); } catch(e){} S.modul = v; try { S.colP = colPEff183(); } catch(e){} after(); } },   /* CAD-957 */
    { block: "kiso", tab: "外まわり", m: "zo", t: "基礎", ids: ["kisoSeg"] },
    { block: "kisoH", tab: "外まわり", m: "zo", t: "基礎の立ち上がり（GLから）", ids: ["kisoCh", "kisoBeta", "colBox"] },
    { block: "gai", tab: "外まわり", m: "zo", t: "外壁", ids: ["ghSeg", "ghHint", "gaiBox", "ashBox"] },
    { block: "tr", tab: "外まわり", m: "zo", pro: true, t: "耐力壁", ids: ["trSeg", "trBox"] },
    /* CAD-1191（翔伍 12/16「分けて拾おう。シート遮熱とかもあるし、胴縁も厚みとかあるし」） */
    { id: "tsK1191", tab: "外まわり", show: function(){ return gaiSheet1191(); }, t: "透湿防水シート", sub: "タイベックの設計価格×掛率。1本1m×50m", get: function(){ return tsKey1191(); }, cols: 1,
      opts: function(){ return [["tyH", "タイベック ハウスラップ（ハード）", ""], ["tyS", "タイベック ハウスラップ ソフト", ""], ["tySv", "タイベック シルバー（遮熱）", ""]]; }, set: function(v){ setS("tsK1191", v); } },
    { id: "dobT1191", tab: "外まわり", show: function(){ return gaiSheet1191(); }, t: "通気胴縁の厚み", sub: "通気層の厚み。455間隔", get: function(){ return String(dobT1191()); }, cols: 3,
      opts: function(){ return [["15", "15×45"], ["18", "18×45"], ["21", "21×45"]].map(function(o){ return [o[0], o[1], plm("tenjo", +o[0], 45)]; }); }, set: function(v){ setS("dobT1191", +v); } },
    /* CAD-1189（翔伍 12/16）：外壁の耐力面材の種類。壁倍率が違うので壁量の計算も変わる */
    { id: "mzK1189", tab: "外まわり", show: function(){ return md() === "zo" && (S.tr === "menzai" || S.tr === "suji"); }, t: "外壁の面材", sub: "壁倍率が違うので壁量の計算も変わります", get: function(){ return mzKey1189(); }, cols: 1,
      opts: function(){ return [["tex", "タイガーEXボード 9.5（吉野石膏・倍率2.3）", ""], ["thx", "タイガーEXハイパー 9.5（吉野石膏・倍率2.7）", ""], ["gohan", "構造用合板 9mm（倍率2.5）", ""]]; }, set: function(v){ setS("mzK1189", v); } },
    { block: "pc", tab: "外まわり", m: "zo", pro: true, t: "構造材の出し方", ids: ["pcSeg", "pcHint"] },
    { block: "sp", tab: "外まわり", m: "zo", pro: true, t: "部材ごとの木", ids: ["spList"] },
    { block: "rg", tab: "外まわり", m: "zo", pro: true, t: "地域区分（断熱の厚さ）", ids: ["danRegion266"] },
    { block: "nw", tab: "外まわり", m: "zo", pro: true, t: "壁のない辺", sub: "増築で既存の家とつながる辺", ids: ["noWall"] },
    { block: "jn", tab: "外まわり", m: "zo", pro: true, t: "既存とのつなぎ方", ids: ["join490", "join490h"] },
    /* 部屋ごと（内装） */
    { block: "rooms", tab: "部屋ごと", m: "rf", t: "部屋ごとの設定", sub: "全体とちがう部屋だけ直します。×で、その部屋は工事なし", ids: ["rfRoomsHint", "rfRooms"] },
    /* その他 */
    { id: "bisou", tab: "その他", t: "完了清掃（美装）", sub: "工事した床の広さ × ㎡単価（最低料金あり）", get: function(){ return S.bisou === false ? "0" : "1"; },
      opts: function(){ return [["1", "入れる", pw("bisou")], ["0", "なし"]]; }, set: function(v){ clk('[data-bs="' + v + '"]'); } },
    { id: "kozo", tab: "その他", m: "rf", t: "建物の構造", sub: "鉄骨・RCは大工手間に割増", get: function(){ return S.kozo478 || "wood"; },
      opts: function(){ return [["wood", "木造"], ["steel", "鉄骨造", pw("kozoS478")], ["rc", "RC造（マンション）", pw("kozoR478")]]; }, set: function(v){ setS("kozo478", v === "wood" ? undefined : v); } },
    { block: "ex", tab: "その他", t: "部分工事", sub: "屋根・外壁の一面・浴室・土台の差し替えなど", ids: function(){ return md() === "zo" ? ["exList", "exAdd", "ceHost4", "uxAddBtn"] : ["exList", "ashBox", "exAdd", "ceHost4", "uxAddBtn"]; } },
    { block: "res", tab: "その他", m: "rf", t: "広さ（自動）", ids: ["rfRes"] }
  ];
  function tabsNow(){ var m = md(); return m === "pt" ? ["その他"] : m === "zo" ? ["床", "壁", "天井", "断熱・気密", "建具", "外まわり", "その他"] : ["床", "壁", "天井", "建具", "部屋ごと", "その他"]; }
  function inMode(r){ var m = md(); if (m === "pt") return r.tab === "その他" && (r.block === "ex" || r.id === "bisou"); return !r.m || r.m === m; }
  function vis(r){ if (!inMode(r)) return false; if (r.pro && !pro()) return false; try { return !r.show || !!r.show(); } catch(e){ return false; } }
  function gaiSheet1191(){ try { return (md() === "zo" && S.gaiheki !== "nuri") || (S.extras || []).some(function(e){ return e && e.k === "gaiheki" && e.sheet; }); } catch(e){ return false; } }
  function T(r){ return typeof r.t === "function" ? r.t() : r.t; }

  /* ---------- ボタン（自分の名前・隠す・足した物） ---------- */
  function optsOf(r){
    var M = myRow(r.id), base = r.opts(), cur = r.get(), sc = sel840()[r.id], out = [];
    base.forEach(function(o){ out.push({ v: o[0], label: M.lab[o[0]] || o[1], def: o[1], P: o[2] || null, proOnly: !!o[3], hid: M.hide.indexOf(o[0]) >= 0 }); });
    M.add.forEach(function(a){
      if (a.kind === "clone"){ var b = base.filter(function(o){ return o[0] === a.base; })[0]; if (!b) return;
        out.push({ v: "my:" + a.id, label: a.label, def: a.label, base: a.base, clone: a, P: function(){ var bp = b[2] ? b[2]() : { u: "" }; return { p: a.price || 0, avg: false, u: bp.u || "", set: function(v){ a.price = v; } }; }, hid: M.hide.indexOf("my:" + a.id) >= 0, my: true }); return; }
      if (base.some(function(o){ return o[0] === a.v; })) return;
      out.push({ v: a.v, label: a.label, def: a.label, P: a.P ? a.P : priceOfAdd(r, a), hid: M.hide.indexOf(a.v) >= 0, my: true });
    });
    out.forEach(function(o){ o.on = o.clone ? sc === o.clone.id && cur === o.base : (!sc || !out.some(function(q){ return q.clone && q.clone.id === sc && q.base === cur; })) && String(cur) === String(o.v); });
    if (!out.some(function(o){ return o.on; }) && cur != null && cur !== "" && r.id !== "ch" && r.id !== "ch2"){ out.push({ v: String(cur), label: r.id === "gbW" || r.id === "gbC" || r.id === "gbC1" ? gbShort(cur) : String(cur).replace("x", "×"), P: null, on: true }); }
    return out;
  }
  function priceOfAdd(r, a){
    var k = r.add && r.add.kind;
    if (k === "board"){ var p = gbParse(a.v); return psh(p[0], p[1]); }
    if (k === "thick") return psh(r.add.cat, +a.v);
    if (k === "lumber"){ var s = String(a.v).split("x"); return plm(r.add.sp, +s[0], +s[1]); }
    if (k === "joist") return plm("taruki", 45, +a.v);
    return null;
  }

  /* ---------- 描く ---------- */
  var root = null, cur = "床", sigLast = "", built = false;
  function rowHtml(r){
    var L = optsOf(r), ex = pro(), on = L.filter(function(o){ return !o.hid && (ex || !o.proOnly || o.on); });
    if (!on.some(function(o){ return o.on; })) L.forEach(function(o){ if (o.on && on.indexOf(o) < 0) on.push(o); });
    var cols = r.cols || (on.length <= 2 ? 2 : on.length === 3 ? 3 : on.length === 4 ? 4 : 3);
    var editable = L.some(function(o){ return o.P; }) || !!r.add || !!r.clone;
    var h = '<div class="h840"><div class="t840">' + esc(T(r)) + (r.sub ? "<small>" + esc(r.sub) + "</small>" : "") + "</div>" + (editable ? '<button type="button" class="ed840" data-ed840="' + r.id + '">✎ 自分用</button>' : "") + "</div>";
    h += '<div class="g840" style="grid-template-columns:repeat(' + Math.min(cols, on.length || 1) + ',minmax(0,1fr))">';
    on.forEach(function(o){ var P = null; try { P = o.P ? o.P() : null; } catch(e){}
      h += '<button type="button" aria-pressed="' + !!o.on + '" class="o840' + (o.on ? " on" : "") + (o.my ? " my" : "") + '" data-r840="' + r.id + '" data-v="' + esc(o.v) + '"><b>' + esc(o.label) + "</b>" + (P ? "<span>" + ptxt(P) + "</span>" : "") + "</button>"; });
    return h + "</div>";
  }
  function noteHtml(r){ if (r.html){ try { return r.html(); } catch(e){ return ""; } } return '<p class="n840">' + esc(r.txt) + "</p>"; }
  /* ---------- CAD-1088（翔伍 12/12「天井高部屋ごとに違う時の設定しようがない」「座上げされてる部屋は自動で計算してあげてよ」）：
     天井タブに部屋の一覧。押すと高さを選ぶ。データはリフォームの「部屋の仕上げ」の天井の高さ（roomFin の ch）と同じ物。
     座上げ（小上がり・置き床）の部屋は、部屋の中の床から天井までを自動で低く出す（roomRaise1088）。見積の壁の面積も同じ高さで数える ---------- */
  function fl1088(){ return md() === "zo" && S.floors === 2 && Array.isArray(S.fl) && S.fl.length > 1 ? [1, 2] : [0]; }
  function base1088(f){ return f === 2 ? (+S.ch2 || +S.ch || 2400) : (+S.ch || 2400); }
  function rooms1088(f){
    var run = function(){ var bc = base1088(f), L = [];
      try { roomStats(bc).forEach(function(m){ if (!(m.area >= 0.5)) return; var e = roomFinOf(m.r) || {}; L.push({ cid: m.cid, nm: roomLbl(m.r), ch: +e.ch || 0, sl: !!(e.sl && e.sl.lo > 0), raise: m.raise || 0, base: bc }); }); } catch(e){}
      return L; };
    try { return f ? withFloor416(f, run) : run(); } catch(e){ return []; }
  }
  function rchSig1088(){ return fl1088().map(function(f){ return rooms1088(f).map(function(o){ return o.cid + o.nm + o.ch + o.raise + (o.sl ? "s" : "") + o.base; }).join(","); }).join("/"); }
  function txt1088(o){ var eff = (o.ch || o.base) - o.raise; return o.sl ? "勾配天井" : fmt(eff) + (o.raise ? "（座上げ" + fmt(o.raise) + "）" : o.ch ? "（変えた）" : "（同じ）"); }
  function rchHtml1088(){
    var F = fl1088(), h = '<div class="h840"><div class="t840">部屋ごとの天井の高さ<small>変えていない部屋は、上の天井の高さと同じ。座上げの部屋は、その分だけ自動で低くなります</small></div></div>', n = 0;
    F.forEach(function(f){ var L = rooms1088(f); if (!L.length) return; n += L.length;
      if (F.length > 1) h += '<div style="font-size:13px;font-weight:800;margin:10px 0 0">' + (f === 2 ? "2階" : "1階") + "</div>";
      h += L.map(function(o){ var chg = !!(o.ch || o.raise || o.sl);
        return '<button type="button" data-rch1088="' + f + "|" + esc(o.cid) + '" style="display:flex;justify-content:space-between;align-items:center;gap:8px;width:100%;min-height:46px;margin-top:6px;padding:0 12px;font-size:15px;text-align:left"><span>' + esc(o.nm) + '</span><b style="font-weight:' + (chg ? 800 : 500) + ";color:" + (chg ? "#2563B0" : "#6B7280") + '">' + esc(txt1088(o)) + "</b></button>"; }).join("");
    });
    return n ? h : "";
  }
  function set1088(f, cid, v){
    var run = function(){ var R = roomsCalc(), r = R.byCid[cid]; if (!r) return null;
      var at = function(e){ var i = Math.floor((e.p[0] - R.b.x0) / R.st), j = Math.floor((e.p[1] - R.b.y0) / R.st); return i >= 0 && j >= 0 && i < R.NX && j < R.NY && R.comp[j * R.NX + i] === r.cid; };
      var cur = Object.assign({}, roomFinOf(r) || {}); delete cur.p; if (v) cur.ch = v; else delete cur.ch;
      var A = (S.roomFin || []).filter(function(e){ return !at(e); });
      if (cur.f || cur.w || cur.c || cur.t || cur.cur || cur.wm || cur.cm || cur.cc || cur.mw || cur.manual || cur.ch || cur.sl || cur.rr || cur.wc || cur.cl) A.push(Object.assign({ p: r.p.slice() }, cur));
      return A; };
    var idx = f === 2 ? 1 : 0, other = !!f && Array.isArray(S.fl) && S.fl.length > 1 && idx !== S.fi;
    var A = null; try { A = f ? withFloor416(f, run) : run(); } catch(e){} if (!A) return;
    try { pushUndo(); } catch(e){}
    if (other){ var sn = S.fl[idx] && S.fl[idx].snap; if (sn) sn.roomFin = A; } else S.roomFin = A;
    try { save(); } catch(e){} render(true);
  }
  function open1088(key){
    var k = String(key).split("|"), f = +k[0], cid = k.slice(1).join("|"), o = rooms1088(f).filter(function(x){ return String(x.cid) === cid; })[0];
    var mb = $("mbox"), mo = $("modal"); if (!o || !mb || !mo) return;
    var V = [2100, 2200, 2300, 2400, 2500, 2600, 2700], cur = o.ch || 0;
    var chip = function(v, t){ return '<button type="button" data-v1088="' + v + '" aria-pressed="' + (cur === v) + '" style="min-height:48px;font-size:15px;' + (cur === v ? "background:#1F2937;color:#fff" : "") + '">' + t + "</button>"; };
    mb.innerHTML = "<h3>" + esc(o.nm) + "の天井の高さ</h3><p class='hint' style='margin:0 0 6px'>床（FL）から天井まで（mm）" + (o.raise ? "。この部屋は座上げ" + fmt(o.raise) + "なので、部屋の中の床からは " + fmt(o.raise) + " 低くなります（自動）" : "") + (o.sl ? "。勾配天井にしてある部屋は、勾配の高さが先に使われます" : "") + "</p>"
      + '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px">' + chip(0, "同じ（" + fmt(o.base) + "）") + V.filter(function(v){ return v !== o.base; }).map(function(v){ return chip(v, fmt(v)); }).join("") + '<button type="button" data-v1088="pad" style="min-height:48px;font-size:15px">ほか</button></div>'
      + '<button type="button" data-x1088="1" style="width:100%;margin-top:10px;min-height:44px">閉じる</button>';
    mo.hidden = false;
    mb.querySelector("[data-x1088]").onclick = function(){ mo.hidden = true; };
    mb.querySelectorAll("[data-v1088]").forEach(function(b){ b.onclick = function(){ var v = b.dataset.v1088; mo.hidden = true;
      if (v === "pad"){ openPad({ title: o.nm + "の天井の高さ", sub: "床（FL）から天井まで", unit: "mm", value: cur || o.base, done: function(x){ if (x) set1088(f, cid, Math.max(1800, Math.min(9000, Math.round(x)))); } }); return; }
      set1088(f, cid, +v || 0); }; });
  }
  document.addEventListener("click", function(ev){ var b = ev.target && ev.target.closest && ev.target.closest("[data-rch1088]"); if (!b) return; ev.preventDefault(); ev.stopPropagation(); open1088(b.dataset.rch1088); }, true);
  function danHtml(key){ var P = pw(key)(); return '<div class="pl840"><span>単価 ' + ptxt(P) + '</span><button type="button" class="ed840" data-dan840="' + key + '">✎ 単価</button></div>'; }
  function danRow(key){ var b = document.querySelector('#st4 .sprow [data-dan="' + key + '"]'); return b ? b.closest(".sprow") : null; }
  function build(st){
    root = document.createElement("div"); root.id = "sp840";
    root.innerHTML = '<div class="top840"><div class="ex840"><button type="button" data-e840="0">かんたん</button><button type="button" data-e840="1">くわしく</button></div></div><div class="tabs840"></div><div class="body840"></div><div class="foot840"><button type="button" id="sp840Tab">単価表を開く（全部の単価）</button></div>';
    var body = root.querySelector(".body840");
    ROWS.forEach(function(r){
      var d = document.createElement("section"); d.className = "s840"; d.dataset.k = r.id || r.block || r.note; d.dataset.tab = r.tab;
      if (r.block){ d.innerHTML = (r.t ? '<div class="h840"><div class="t840">' + esc(r.t) + (r.sub ? "<small>" + esc(r.sub) + "</small>" : "") + "</div></div>" : "") + '<div class="slot840"></div>' + (r.dan ? '<div class="dp840"></div>' : ""); }
      body.appendChild(d); r.el = d;
    });
    st.insertBefore(root, st.firstChild);
    root.addEventListener("click", onClick);
    built = true;
  }
  function slotIds(r){ return typeof r.ids === "function" ? r.ids() : (r.ids || []); }
  function place(){
    ROWS.forEach(function(r){
      if (!r.block) return;
      var slot = r.el.querySelector(".slot840"), list = [];
      if (r.dan){ if (vis(r)){ var dr = danRow(r.dan); if (dr) list.push(dr); } }   /* CAD-1007：新築・増築の時は［断熱・気密］のタブが持つ */
      else if (vis(r)) slotIds(r).forEach(function(id){ var e = $(id); if (e) list.push(e); });
      var prev = null;
      list.forEach(function(e){
        if (e.parentNode !== slot){ if (prev && prev.parentNode === slot) prev.after(e); else slot.appendChild(e); }
        else if (prev && (e.compareDocumentPosition(prev) & 4)) prev.after(e);   /* 自分の部品どうしの順番だけ直す（ほかの部品が間に入るのはそのまま） */
        e.classList.remove("hid254"); e.querySelectorAll(".hid254").forEach(function(x){ x.classList.remove("hid254"); });
        prev = e;
      });
    });
  }
  function render(force){
    var st = $("st4"); if (!st) return;
    if (!built || !root || !root.isConnected) build(st);
    st.classList.add("v840");
    var tabs = tabsNow(); if (tabs.indexOf(cur) < 0) cur = tabs[0];
    var sig = [md(), cur, pro(), JSON.stringify(PR.my840 || {}), JSON.stringify(S.my840sel || {})].join("|") + "|" + ROWS.map(function(r){
      if (!vis(r)) return "-"; if (r.block) return r.dan ? r.dan + (S[r.dan] ? 1 : 0) + pw(r.dan)().p : "b" + slotIds(r).map(function(id){ var e = $(id); return e && !e.hidden ? 1 : 0; }).join("");
      if (r.note){ var sg = ""; try { sg = r.sig ? r.sig() : ""; } catch(e){} return "n" + sg; } var L; try { L = optsOf(r); } catch(e){ return "e"; }
      return r.get() + ":" + L.map(function(o){ var P = null; try { P = o.P ? o.P() : null; } catch(e){} return o.label + (P ? P.p + (P.avg ? "a" : "") : ""); }).join(",") + T(r); }).join("|");
    place();
    if (!force && sig === sigLast) return; sigLast = sig;
    var ex = pro(); root.classList.toggle("pro840", ex); root.querySelectorAll("[data-e840]").forEach(function(b){ b.setAttribute("aria-pressed", String((b.dataset.e840 === "1") === ex)); });
    root.querySelector(".top840").hidden = md() === "pt";
    var tb = root.querySelector(".tabs840"); tb.hidden = tabs.length < 2;
    tb.innerHTML = tabs.map(function(t){ return '<button type="button" data-t840="' + t + '" aria-pressed="' + (t === cur) + '">' + t + "</button>"; }).join("");
    ROWS.forEach(function(r){
      var v = vis(r) && r.tab === cur; r.el.hidden = !v; if (!v) return;
      if (r.block){ if (r.dan){ var dp = r.el.querySelector(".dp840"); if (dp) dp.innerHTML = danRow(r.dan) ? danHtml(r.dan) : ""; }
        var sl = r.el.querySelector(".slot840"); if (sl && ![].some.call(sl.children, function(c){ return !c.hidden && getComputedStyle(c).display !== "none"; })) r.el.hidden = true;   /* 中身が無い時（独立柱が無い家など）は出さない */
        return; }
      r.el.innerHTML = r.note ? noteHtml(r) : rowHtml(r);
    });
  }

  /* ---------- 押した時 ---------- */
  function rowById(id){ return ROWS.filter(function(r){ return r.id === id; })[0]; }
  function onClick(e){
    var b = e.target.closest("button"); if (!b || !root.contains(b)) return;
    if (b.dataset.t840){ cur = b.dataset.t840; render(true); try { window.scrollTo({ top: 0 }); } catch(x){} return; }
    if (b.dataset.e840 != null){ var eb = document.querySelector('#exp259 [data-e="' + b.dataset.e840 + '"]'); if (eb) eb.click(); try { localStorage.setItem("exp259", b.dataset.e840); } catch(x){}   /* 古い切り替え（CAD-259）にも伝える＝細かい部品の出し隠しがそろう */ try { if (window.__ceilX837) window.__ceilX837(); } catch(x){} render(true); return; }
    if (b.id === "sp840Tab"){ openTable(); return; }
    if (b.dataset.dan840){ editDan(b.dataset.dan840); return; }
    if (b.dataset.ed840){ edit(rowById(b.dataset.ed840)); return; }
    if (b.dataset.r840){ var r = rowById(b.dataset.r840), v = b.dataset.v; if (!r) return;
      var SC = sel840();
      if (v.indexOf("my:") === 0){ var a = myRow(r.id).add.filter(function(x){ return "my:" + x.id === v; })[0]; if (!a) return; SC[r.id] = a.id; if (r.get() !== a.base) r.set(a.base); else after(); }
      else { delete SC[r.id]; r.set(v); }
      setTimeout(function(){ render(true); }, 30); }
  }
  function openTable(){ var t = [].slice.call(document.querySelectorAll("button")).filter(function(x){ return x.offsetParent && x.textContent.trim() === "単価表"; })[0]; if (t) t.click(); else toast("単価表は、上の［単価表］から開けます"); }

  /* ---------- 自分用に変える（名前・単価・隠す・足す） ---------- */
  function num(v){ v = String(v == null ? "" : v).replace(/[,，円\s]/g, "").replace(/[０-９．]/g, function(c){ return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); }); return v === "" ? null : +v; }
  function editDan(key){
    var P = pw(key)(), mb = $("mbox");
    mb.innerHTML = '<div class="e840"><h3>断熱の単価</h3><p class="hint">' + esc((WORK.filter(function(w){ return w[0] === key; })[0] || [0, key])[1]) + '</p><label class="f840"><span>単価（' + esc(P.u) + '）</span><input id="e840p" inputmode="decimal" placeholder="' + (P.avg ? "仮 " + fm(P.p) : "") + '" value="' + (P.avg ? "" : P.p) + '"></label><p class="hint">空にすると、仮の単価（厚さで変わる目安）に戻ります。</p><div class="eb840"><button type="button" class="btn pri" id="e840ok">これでいい</button><button type="button" class="btn" id="e840x">やめる</button></div></div>';
    $("modal").hidden = false;
    $("e840x").onclick = function(){ $("modal").hidden = true; };
    $("e840ok").onclick = function(){ var v = num($("e840p").value); PR.work[key] = v > 0 ? v : 0; try { saveP(); } catch(x){} $("modal").hidden = true; after(); render(true); toast("単価を直しました（単価表と同じ所に入ります）"); };
  }
  function edit(r){
    if (!r) return; var L = optsOf(r).filter(function(o){ return o.def != null; }), M = myRow(r.id), mb = $("mbox"), ad = r.add || (r.clone ? { kind: "clone" } : null);
    var h = '<div class="e840"><h3>' + esc(T(r)) + '：自分のボタン</h3><p class="hint">名前と単価を、いつも使う物に直せます。使わない物は「出す」を外すと隠れます。単価は単価表と同じ所に入ります。</p>';
    L.forEach(function(o, i){ var P = null; try { P = o.P ? o.P() : null; } catch(e){}
      h += '<div class="er840" data-i="' + i + '"><div class="er1"><input class="nm" value="' + esc(o.label) + '" aria-label="名前">' + (o.on ? '<span class="now840">選択中</span>' : '<label class="sh840"><input type="checkbox" class="hd"' + (o.hid ? "" : " checked") + '>出す</label>') + (o.my ? '<button type="button" class="dl840" data-del="' + i + '">消す</button>' : "") + "</div>"
        + (P ? '<div class="er2"><span>単価</span><input class="pr" inputmode="decimal" placeholder="' + (P.p > 0 && P.avg ? "仮 " + fm(P.p) : "") + '" value="' + (P.avg || !(P.p > 0) ? "" : P.p) + '"><span>' + esc(P.pct ? "%" : "円" + P.u) + (P.sp ? "・" + esc(P.sp) : "") + "</span></div>" : "") + "</div>"; });
    if (ad){
      h += '<div class="ad840"><div class="adt">＋ 自分の物を足す</div>';
      if (ad.kind === "board") h += '<div class="er2"><select id="a840k">' + GBK.map(function(k){ return '<option value="' + k[0] + '">' + k[0] + "</option>"; }).join("") + '</select><input id="a840t" inputmode="decimal" placeholder="厚み"><span>mm</span></div>';
      if (ad.kind === "thick") h += '<div class="er2"><span>厚み</span><input id="a840t" inputmode="decimal" placeholder="例 4"><span>mm</span></div>';
      if (ad.kind === "lumber") h += '<div class="er2"><span>太さ</span><input id="a840a" inputmode="decimal" placeholder="例 40"><span>×</span><input id="a840b" inputmode="decimal" placeholder="例 40"><span>mm</span></div>';
      if (ad.kind === "joist") h += '<div class="er2"><span>太さ 45×</span><input id="a840b" inputmode="decimal" placeholder="例 50"><span>mm</span></div>';
      if (ad.kind === "clone") h += '<div class="er2"><span>計算は</span><select id="a840c">' + r.opts().filter(function(o){ return (CLONEKEY[r.id] || {})[o[0]]; }).map(function(o){ return '<option value="' + o[0] + '">' + esc(o[1]) + "と同じ数え方</option>"; }).join("") + "</select></div>";
      h += '<div class="er2"><span>名前</span><input id="a840n" placeholder="' + (ad.kind === "clone" ? "例 ジョリパット" : "空なら太さ・厚みの名前") + '"></div><div class="er2"><span>単価</span><input id="a840p" inputmode="decimal" placeholder="自分の値段"><span id="a840u"></span></div></div>';
    }
    h += '<div class="eb840"><button type="button" class="btn pri" id="e840ok">これでいい</button><button type="button" class="btn" id="e840x">やめる</button></div></div>';
    mb.innerHTML = h; $("modal").hidden = false;
    var del = {};
    mb.querySelectorAll("[data-del]").forEach(function(b){ b.onclick = function(){ var i = +b.dataset.del; del[i] = 1; b.closest(".er840").style.opacity = ".35"; b.textContent = "消します"; }; });
    $("e840x").onclick = function(){ $("modal").hidden = true; };
    $("e840ok").onclick = function(){
      try {
        L.forEach(function(o, i){ var row = mb.querySelector('.er840[data-i="' + i + '"]'); if (!row) return;
          if (del[i]){ if (o.clone) M.add = M.add.filter(function(a){ return a !== o.clone; }); else M.add = M.add.filter(function(a){ return a.v !== o.v; }); if (o.clone && sel840()[r.id] === o.clone.id) delete sel840()[r.id]; return; }
          var nm = row.querySelector(".nm").value.trim();
          if (o.my){ var A = o.clone || M.add.filter(function(a){ return a.v === o.v; })[0]; if (A && nm) A.label = nm; }
          else { if (nm && nm !== o.def) M.lab[o.v] = nm; else delete M.lab[o.v]; }
          var hd = row.querySelector(".hd"); if (hd){ var k = M.hide.indexOf(o.v); if (!hd.checked && k < 0) M.hide.push(o.v); if (hd.checked && k >= 0) M.hide.splice(k, 1); }
          var pi = row.querySelector(".pr"); if (pi && o.P){ var v = num(pi.value), P = o.P(); if (v != null && v >= 0 && !(Math.abs(v - P.p) < .5 && !P.avg)) P.set(v); else if (v == null && o.clone) P.set(0); }
        });
        if (ad){ var nn = ($("a840n") || {}).value, pv = num(($("a840p") || {}).value), A2 = null;
          if (ad.kind === "board"){ var t = num($("a840t").value); if (t > 0 && t < 60){ var v = $("a840k").value + " " + t; A2 = { v: v, label: (nn || "").trim() || gbShort(v) }; } }
          if (ad.kind === "thick"){ var t2 = num($("a840t").value); if (t2 > 0 && t2 < 60) A2 = { v: String(t2), label: (nn || "").trim() || t2 + "mm" }; }
          if (ad.kind === "lumber"){ var a1 = num($("a840a").value), b1 = num($("a840b").value); if (a1 >= 15 && a1 <= 120 && b1 >= 15 && b1 <= 240) A2 = { v: a1 + "x" + b1, label: (nn || "").trim() || a1 + "×" + b1 }; }
          if (ad.kind === "joist"){ var b2 = num($("a840b").value); if (b2 >= 30 && b2 <= 150) A2 = { v: String(b2), label: (nn || "").trim() || "45×" + b2 }; }
          if (ad.kind === "clone" && (nn || "").trim()) A2 = { kind: "clone", id: "c" + Date.now().toString(36), base: $("a840c").value, label: nn.trim(), price: pv > 0 ? pv : 0 };
          if (A2){ if (A2.kind !== "clone" && !M.add.some(function(a){ return a.v === A2.v; })) M.add.push(A2); else if (A2.kind === "clone") M.add.push(A2);
            if (A2.kind !== "clone" && pv > 0){ var PP = priceOfAdd(r, A2); if (PP) PP().set(pv); } }
        }
        saveP();
      } catch(err){ try { console.warn("CAD-840", err); } catch(x){} }
      $("modal").hidden = true; after(); render(true); toast("自分のボタンを直しました");
    };
  }

  /* ---------- 見積：自分で足した仕上げ（○○と同じ数え方）は、その名前と単価にする ---------- */
  var CLONEKEY = { wallMat: { paint: ["wallPaint", /塗装/], diato: ["wallDiato", /珪藻土/], shikkui: ["wallShikkui", /漆喰/], juraku: ["wallJuraku", /聚楽/], seni: ["wallSeni", /繊維壁/], ita: ["wallIta", /板張り/], kesho: ["wallKesho", /化粧合板/] }, ceilMat: { paint: ["ceilPaint", /塗装/], ita: ["ceilIta", /板張り/], kesho: ["ceilKesho", /目透し/], gyp: ["ceilGyp", /ジプトーン/] } };
  var SHEETROW = { gbW: function(v){ return gbParse(v); }, gbC: function(v){ return gbParse(v); }, lamiT: function(v){ return ["ラミテン", +v]; }, flBaseT: function(v){ return ["構造用合板", +v]; } };
  function fixRows(res){
    try {
      var SC = S.my840sel || {}, rows = res && res.rows; if (!rows) return res;
      Object.keys(SC).forEach(function(rid){ var a = ((PR.my840 || {})[rid] || { add: [] }).add.filter(function(x){ return x.kind === "clone" && x.id === SC[rid]; })[0]; if (!a) return;
        var r = rowById(rid); if (!r || r.get() !== a.base) return;
        var ck = (CLONEKEY[rid] || {})[a.base]; if (!ck) return;
        rows.forEach(function(x){ if (!x.fix || x.fix.kind !== "work" || x.fix.key !== ck[0] || !(x.q > 0)) return;
          x.name = ck[1].test(x.name) ? x.name.replace(ck[1], a.label).replace(/（塗り）|（下地処理込み）/, "") : x.name + "（" + a.label + "）";
          if (a.price > 0){ x.cost = a.price * x.q; x.avg = false; x.miss = false; x.spec = (Math.round(x.q * 10) / 10).toLocaleString("ja-JP") + unitOf(x.fix.key).replace("/", "") + " × " + fm(a.price) + "円（自分の単価）"; } });
      });
      /* 名前を自分用にしたボード・合板・ラミテンは、見積の行にもその名前を添える */
      Object.keys(SHEETROW).forEach(function(rid){ var r = rowById(rid); if (!r) return; var v = r.get(), lab = (((PR.my840 || {})[rid] || {}).lab || {})[v];
        var ad = (((PR.my840 || {})[rid] || {}).add || []).filter(function(x){ return x.v === v && x.kind !== "clone"; })[0]; if (ad && ad.label) lab = ad.label; if (!lab) return;
        var ct = SHEETROW[rid](v); rows.forEach(function(x){ if (x.fix && x.fix.kind === "sheet" && x.fix.cat === ct[0] && Math.abs((x.fix.t || 0) - ct[1]) < .6 && x.name.indexOf(lab) < 0) x.name += "（" + lab + "）"; }); });
    } catch(e){}
    return res;
  }
  function wrapCalc(){ if (typeof calc !== "function" || calc.__s840) return; var c0 = calc, w = function(){ return fixRows(c0.apply(this, arguments)); }; try { Object.keys(c0).forEach(function(k){ w[k] = c0[k]; }); } catch(e){} w.__s840 = true; window.calc = w; }
  window.addEventListener("load", function(){ setTimeout(wrapCalc, 0); });
  if (document.readyState === "complete") setTimeout(wrapCalc, 0);

  /* ---------- 動かす ---------- */
  function tick(){ try { var st = $("st4"); if (!st || !st.getClientRects().length) return; if (typeof S === "undefined" || !S) return; render(false); } catch(e){ try { console.warn("CAD-840", e); } catch(x){} } }
  setInterval(tick, 500);
  window.SPEC840 = { v: 1, render: function(){ render(true); }, tab: function(t){ cur = t; render(true); }, rows: function(){ return ROWS.filter(vis).map(function(r){ return { id: r.id || r.block || r.note, tab: r.tab }; }); }, opts: function(id){ var r = rowById(id); return r ? optsOf(r).map(function(o){ var P = null; try { P = o.P ? o.P() : null; } catch(e){} return { v: o.v, label: o.label, on: o.on, hid: o.hid, p: P ? P.p : null, avg: P ? P.avg : null }; }) : null; } };
})();
