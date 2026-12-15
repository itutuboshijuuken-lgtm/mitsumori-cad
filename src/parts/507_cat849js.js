
/* ---------- CAD-849：カタログ（商品と値段を見るだけ）（2026-12-01 Claude/Opus）----------
   翔伍 12/1「いくらぐらいだっけって思うことよくある。カタログ簡単に開けるとこつくれる？」「お客さんとの打ち合わせでは必ず使う。こんなにあるんだって驚かせれるポイント」
   ・メニューの一番上（見積の隣）から開く。家を開いていなくても見られる
   ・たどる（風呂 → メーカー → 商品）か、探す（「サザナ 1616」）
   ・値段は アプリの利益率を入れた「お客さんに出す値段」＋ 工事代（見積と同じ単価）＝ 合計（大きく）。仕入れ（定価×掛率）は［仕入れを見る］の時だけ
   ・本物のページは、メーカー公式のデジタルカタログを開く（アプリの中にページの写しは入れない）
   ・データは CAT705 と同じ（枝 data の index.json ＋ 前からの定価表）。じゅうちゃんがファイルを足すと、ここにも自動で出る */
(function(){
  "use strict";
  if (window.CATV849) return;
  var GN = { "ユニットバス": "風呂", "風呂": "風呂", "クロス": "クロス（壁紙）" };
  var ORDER = ["ユニットバス", "風呂", "キッチン", "トイレ", "洗面化粧台", "手洗い器", "鏡", "給湯器", "内窓", "サッシ", "外窓交換", "玄関ドア", "勝手口ドア", "室内ドア", "収納扉", "襖・障子",
    "フローリング", "クッションフロア", "フロアタイル", "置き床", "畳", "クロス", "エコカラット", "内装タイル", "羽目板", "腰壁パネル", "天井材", "額縁キット"];   /* CAD-850：床・壁・天井の材料も並べる */
  var WK = {
    ub: [["ubKaitai", "今の浴室の解体"], ["uKumi", "組立"], ["uSetsubi", "給排水・給湯の接続"], ["uDenki", "電気（換気扇・照明）"]],
    kitchen: [["kTear", "今のキッチンの撤去"], ["kWork", "施工費"], ["kSetsubi", "給排水・ガスの接続"], ["kHaiso", "配送費"], ["kGencho", "現地調査"]],
    toilet: [["tTear", "今のトイレの撤去"], ["tParts", "部材（止水栓・フレキなど）"], ["tWork", "取替の手間"]],
    senmen: [["sTear", "今の洗面台の撤去"], ["sWork", "取付・給排水"]],
    tearai: [["tearaiWork", "取付・給排水"]],
    kyuto: [["wKyutoKoji", "取替工事（撤去・取付・接続）"]]
  };
  var KEY = "gosei-cat849-v1", MEM = { fav: [], recent: [], cost: false };
  try { var m0 = JSON.parse(localStorage.getItem(KEY) || "null"); if (m0 && typeof m0 === "object") MEM = { fav: m0.fav || [], recent: m0.recent || [], cost: !!m0.cost }; } catch(e){}
  function keep(){ try { localStorage.setItem(KEY, JSON.stringify(MEM)); } catch(e){} }
  var ov = null, body = null, q = null, V = { at: "home" };
  function H(){ return window.CAT705 && CAT705.h849; }
  function esc(t){ return String(t == null ? "" : t).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function yen(n){ return Math.round(n || 0).toLocaleString("ja-JP"); }
  function man(n){ var v = Math.round((n || 0) / 1000) / 10; return v >= 1 ? v.toLocaleString("ja-JP") + "万円" : yen(n) + "円"; }
  function gname(g){ return GN[g] || g; }
  function mk(e){ var h = H(); return h ? h.mkName(e.maker) : String(e.maker || ""); }
  function title(e){ return mk(e) + " " + String(e.seriesName || e.series || ""); }
  /* お客さんに出す値段：見積と同じ（原価 ÷（1−利益率））。設備か大工・材料かも見積と同じ決め方 */
  function custOf(cost, row){ var mM = 30, mE = 15; try { mM = +S.margin; mE = (S.marginEq == null ? 15 : +S.marginEq); } catch(e){} var eq = false; try { eq = typeof isEq === "function" ? isEq(row) : false; } catch(e){} var m = eq ? mE : mM; return cost / (1 - Math.min(90, Math.max(0, m)) / 100); }
  /* 色の名前・記号から近い色（立体の扉の色と同じ当て方）。データに colHex が入ればそちらが優先 */
  var DOM851 = { lixil: "lixil.co.jp", toto: "jp.toto.com", panasonic: "sumai.panasonic.jp", takara: "takara-standard.co.jp", cleanup: "cleanup.jp", daiken: "daiken.jp", noda: "noda-co.jp", woodone: "woodone.co.jp", ykk: "ykkap.co.jp", sankyo: "alumi.st-grp.co.jp", eidai: "eidai.com", sangetsu: "sangetsu.co.jp", toli: "toli.co.jp", lilycolor: "lilycolor.co.jp", woodtec: "woodtec.co.jp", fukuvi: "fukuvi.co.jp", rinnai: "rinnai.co.jp", noritz: "noritz.co.jp" };
  var CID851 = { PW: "#f3f1ec", CT: "#e9dcc4", CO: "#cfae7f", CC: "#a86b47", CM: "#7b5c48", CD: "#523a2c", GL: "#cfcdc7" };
  var CNM851 = [[/ホワイト|白/, "#f3f1ec"], [/アイボリー/, "#e9dcc4"], [/ライトグレー|グレージュ/, "#cfcdc7"], [/ブラック|黒/, "#2e2c2b"], [/グレー/, "#a9a9a5"], [/ネイビー|紺/, "#2f3b52"], [/ブルー/, "#5d7896"], [/グリーン/, "#5f7a62"], [/イエロー/, "#d9b64a"], [/レッド/, "#a5483c"], [/ピンク/, "#d9a9a6"],
    [/ウォールナット|ウォルナット/, "#6b4a34"], [/チェリー/, "#b0714a"], [/ダーク|エボニー/, "#523a2c"], [/モカ|ブラウン|ティーク|チーク/, "#83593b"], [/オーク/, "#cfae7f"], [/メープル|ナチュラル|ペール|ライト|バーチ/, "#dcc49a"], [/シルバー|ステン/, "#c8ccd0"]];
  function colGuess851(v){ if (CID851[v.id]) return CID851[v.id]; var n = String(v.name || ""); for (var i = 0; i < CNM851.length; i++){ if (CNM851[i][0].test(n)) return CNM851[i][1]; } return ""; }
  var LINKS852 = null;
  function links852(){ if (LINKS852) return Promise.resolve(LINKS852); var base = (window.CAT705 && CAT705.base) ? CAT705.base() : ""; if (!base) return Promise.resolve({});
    return fetch(base + "links.json", { cache: "no-cache" }).then(function(r){ return r.ok ? r.json() : {}; }).catch(function(){ return {}; }).then(function(j){ LINKS852 = (j && typeof j === "object") ? j : {}; return LINKS852; }); }
  function workCost(k){ try { var w = workP(k); return w && w.p > 0 ? w.p : 0; } catch(e){ return 0; } }
  function css(){
    if (document.getElementById("cat849css")) return; var st = document.createElement("style"); st.id = "cat849css";
    st.textContent = "#cat849{position:fixed;inset:0;z-index:2147483300;background:#fff;display:flex;flex-direction:column;color:var(--ink,#18202A);font-family:inherit}"
      + "#cat849 .hd{display:flex;align-items:center;gap:8px;padding:calc(env(safe-area-inset-top,0px) + 10px) 12px 8px;border-bottom:1px solid var(--line,#E3E8EE)}"
      + "#cat849 .hd b{flex:1 1 auto;font-size:18px;font-weight:900}#cat849 .hd button{min-height:40px;padding:0 14px;border-radius:10px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:14px;font-weight:800}"
      + "#cat849 .sr{padding:8px 12px;border-bottom:1px solid var(--line,#EEF1F5)}#cat849 .sr input{width:100%;min-height:44px;border-radius:12px;border:1px solid var(--line,#DCE3EB);padding:0 14px;font:inherit;font-size:16px;box-sizing:border-box}"
      + "#cat849 .bd{flex:1 1 auto;overflow:auto;-webkit-overflow-scrolling:touch;padding:10px 12px calc(env(safe-area-inset-bottom,0px) + 24px)}"
      + "#cat849 h4{margin:14px 2px 8px;font-size:13px;font-weight:800;color:var(--sub,#5B6673)}"
      + "#cat849 .gr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}"
      + "#cat849 .cg{min-height:64px;border-radius:14px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:16px;font-weight:900;text-align:left;padding:10px 12px}#cat849 .cg small{display:block;font-size:12px;font-weight:700;color:var(--sub,#5B6673);margin-top:2px}"
      + "#cat849 .ch{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 8px}#cat849 .ch button{min-height:38px;padding:0 12px;border-radius:999px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:14px;font-weight:800}#cat849 .ch button[aria-pressed=true]{background:var(--ai,#2563B0);border-color:var(--ai,#2563B0);color:#fff}"
      + "#cat849 .it{display:flex;align-items:center;gap:10px;width:100%;min-height:58px;margin-bottom:8px;border-radius:12px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;text-align:left;padding:8px 12px}"
      + "#cat849 .it .n{flex:1 1 auto;min-width:0;font-size:15px;font-weight:800;line-height:1.3}#cat849 .it .n small{display:block;font-size:12px;font-weight:700;color:var(--sub,#5B6673)}#cat849 .it .n .sy{display:block;margin-top:2px;font-size:12.5px;font-weight:600;line-height:1.35;color:var(--sub,#5B6673)}#cat849 .szl1082{align-self:center;font-size:12.5px;font-weight:800;color:var(--sub,#5B6673);margin-right:2px}#cat849 .fam1082{margin-bottom:8px;border-radius:12px;border:1px solid var(--line,#DCE3EB);background:#fff;overflow:hidden}#cat849 .fh1082{display:flex;align-items:center;gap:10px;width:100%;min-height:58px;background:none;border:0;font:inherit;text-align:left;padding:8px 12px;color:inherit}#cat849 .fh1082 .n{flex:1 1 auto;min-width:0;font-size:16px;font-weight:800;line-height:1.3}#cat849 .fh1082 .n small{display:block;font-size:12px;font-weight:700;color:var(--sub,#5B6673)}#cat849 .fh1082 .rg{flex:0 0 auto;font-size:14px;font-weight:900;color:var(--pri,#2C5AA0)}#cat849 .fh1082 .ar{flex:0 0 auto;font-size:12px;color:var(--sub,#5B6673)}#cat849 .tl1082{padding:0 10px 6px}#cat849 .t1082{min-height:0;margin:0;border:0;border-top:1px solid var(--line,#E3E8EE);border-radius:0;padding:8px 2px}#cat849 .t1082 .br1082{display:block;height:6px;padding:0;border-radius:3px;background:#E9EEF3;margin-top:5px;overflow:hidden}#cat849 .t1082 .br1082 i{display:block;height:6px;border-radius:3px;background:#3F6FB5;width:0;transition:width .2s}#cat849 .fh1082 .n .sy{display:block;margin-top:3px;font-size:12.5px;font-weight:600;line-height:1.35;color:var(--ink,#18202A)}#cat849 .fh1082 .rg{text-align:right;line-height:1.25}#cat849 .fh1082 .rg small{display:block;font-size:10.5px;font-weight:700;color:var(--sub,#5B6673)}#cat849 .cp1084{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}#cat849 .cp1084 i{font-style:normal;font-size:11px;font-weight:700;line-height:1.3;padding:1px 6px;border-radius:6px;border:1px solid #C9D3DE;color:var(--sub,#5B6673)}#cat849 .t1082 .pl1084{color:#2E7D4F;font-weight:900;margin-right:3px}#cat849 .t1082 .p small.dl1084{color:#2E7D4F;font-size:11px}#cat849 .it .p{flex:0 0 auto;font-size:14px;font-weight:900;color:var(--ai,#2563B0);text-align:right}#cat849 .it .p small{display:block;font-size:10.5px;font-weight:700;color:var(--sub,#5B6673)}"
      + "#cat849 .pb{margin:12px 0;border-radius:14px;background:#F3F7FC;padding:12px 14px}#cat849 .pb .r{display:flex;justify-content:space-between;align-items:baseline;font-size:14.5px;font-weight:800;padding:3px 0}#cat849 .pb .r span:last-child{font-variant-numeric:tabular-nums}"
      + "#cat849 .pb .tot{border-top:1px solid #D5E2F2;margin-top:6px;padding-top:8px;font-size:15px}#cat849 .pb .tot span:last-child{font-size:26px;font-weight:900;color:var(--ai,#2563B0)}"
      + "#cat849 .pb .wk{font-size:12.5px;font-weight:700;color:var(--sub,#5B6673);padding:1px 0 1px 10px;display:flex;justify-content:space-between}"
      + "#cat849 .cost{margin-top:8px;font-size:12.5px;font-weight:700;color:var(--sub,#5B6673);line-height:1.6}"
      + "#cat849 .bt{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0}#cat849 .bt button{flex:1 1 40%;min-height:46px;border-radius:12px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:14px;font-weight:800}#cat849 .bt button.m{border-color:var(--ai,#2563B0);color:var(--ai,#2563B0)}"
      + "#cat849 .nt{font-size:11.5px;color:var(--sub,#5B6673);line-height:1.6;margin-top:8px}#cat849 details summary{font-size:14px;font-weight:800;padding:8px 2px;cursor:pointer}";
    document.head.appendChild(st);
  }
  function open(){
    css(); if (ov){ ov.style.display = "flex"; draw(); return; }
    ov = document.createElement("div"); ov.id = "cat849";
    ov.innerHTML = '<div class="hd"><b>カタログ</b><button type="button" data-x="back" style="display:none">◀ もどる</button><button type="button" data-x="close">閉じる</button></div>'
      + '<div class="sr"><input type="search" enterkeyhint="search" placeholder="探す（例：サザナ 1616、トイレ TOTO）" aria-label="商品を探す"></div><div class="bd"></div>';
    document.body.appendChild(ov); body = ov.querySelector(".bd"); q = ov.querySelector("input");
    ov.querySelector('[data-x="close"]').onclick = close; ov.querySelector('[data-x="back"]').onclick = back;
    q.addEventListener("input", function(){ V = q.value.trim() ? { at: "find", s: q.value.trim() } : { at: "home" }; draw(); });
    body.addEventListener("click", act);
    draw();
  }
  function close(){ if (ov) ov.style.display = "none"; }
  var HIST = [];
  function go(v){ HIST.push(V); V = v; draw(); try { body.scrollTop = 0; } catch(e){} }
  function back(){ V = HIST.pop() || { at: "home" }; draw(); }
  function load(){ var h = H(); if (!h || !CAT705.loadIndex) return Promise.reject(new Error("no")); return CAT705.loadIndex().then(function(){ return h.entries(); }); }
  function draw(){
    if (!body) return; ov.querySelector('[data-x="back"]').style.display = V.at === "home" ? "none" : "";
    body.innerHTML = '<p style="color:var(--sub,#5B6673);font-size:14px">読み込み中…</p>';
    load().then(function(L){ (V.at === "home" ? home : V.at === "grp" ? group : V.at === "find" ? find : detail)(L); })
      .catch(function(){ body.innerHTML = '<p style="font-size:14px">カタログを読み込めませんでした。電波を確かめてください。</p>'; });
  }
  function groupsOf(L){ var G = []; L.forEach(function(e){ if (G.indexOf(e.group) < 0) G.push(e.group); }); G.sort(function(a, b){ var ia = ORDER.indexOf(a), ib = ORDER.indexOf(b); return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib); }); return G; }   /* CAD-899：じゅうちゃんが新しい group を足したら、直さなくても一覧の最後に出る（前は並びに無い group は出なかった＝鏡が出なかった） */
  /* CAD-903：一覧の顔に、じゅうちゃんの形の絵（data/catalog-img/perse。シリーズごとの絵はまだ無いので、種類と名前から形を当てる） */
  function perse903(e){
    var g = String(e.group || ""), n = String(e.seriesName || e.series || "") + " " + String(e.file || ""), f = "";
    if (g === "キッチン") f = /ペニンシュラ|対面|peninsula/i.test(n) ? "kitchen-form-peninsula" : /L型|l-gata|lgata/i.test(n) ? "kitchen-form-l" : "kitchen-form-i";
    else if (g === "トイレ") f = /タンクレス|ネオレスト|サティス|アラウーノ|tankless|neorest|satis|alauno/i.test(n) ? "toilet-tankless" : "toilet-tank";
    else if (g === "洗面化粧台") f = "basin-vanity";
    else if (g === "ユニットバス" || g === "風呂") f = "bath-unit";
    else if (g === "室内ドア") f = "door-single-walnut";
    return f ? "<img src='https://raw.githubusercontent.com/itutuboshijuuken-lgtm/mitsumori-cad/data/data/catalog-img/perse/" + f + ".png' alt='' loading='lazy' style='flex:0 0 auto;width:56px;height:56px;object-fit:cover;border-radius:8px;background:#F4F1EA' onerror=\"this.remove()\">" : "";
  }
  function im903b(v){ return (v && typeof v.img === "string" && /^data\/[\w\-\/.]+\.(png|jpe?g|webp)$/i.test(v.img)) ? "<img src='https://raw.githubusercontent.com/itutuboshijuuken-lgtm/mitsumori-cad/data/" + v.img + "' alt='' loading='lazy' style='display:block;width:64px;height:64px;object-fit:contain;margin:0 auto 2px;border-radius:6px;background:#F4F1EA' onerror=\"this.remove()\">" : ""; }   /* CAD-903：選択肢の絵 */
  /* CAD-1081（翔伍 12/12「これなにが違うのか全然わかりません」）：同じ絵と名前だけでは違いが分からないので、グレード（普及・中級・高級）と、
     ひとこと（tags.say：何が標準か）を名前の下に出す。値段は、見えた行から読む（前は30種類より多いと値段を出していなかった） */
  function item(e, sub){ var tg = e.tags || {}, sb = [mk(e), tg.grade || "", sub || ""].filter(Boolean).join("・");
    return '<button type="button" class="it" data-f="' + esc(e.file) + '">' + perse903(e) + '<span class="n">' + esc(String(e.seriesName || e.series || "")) + "<small>" + esc(sb) + "</small>" + (tg.say ? '<span class="sy">' + esc(tg.say) + "</span>" : "") + "</span>" + '<span class="p" data-pf="' + esc(e.file) + '"></span></button>'; }
  function lazyPrices1080(E){
    if (!(window.IntersectionObserver)){ if (E.length <= 30) prices(E); return; }
    var io = new IntersectionObserver(function(es){ es.forEach(function(en){ if (!en.isIntersecting) return; io.unobserve(en.target); var f = en.target.getAttribute("data-f"), e = E.filter(function(x){ return x.file === f; })[0]; if (e) prices([e]); }); }, { rootMargin: "300px 0px" });
    body.querySelectorAll(".it[data-f]").forEach(function(b){ io.observe(b); });
  }
  function home(L){
    var G = groupsOf(L), h = "";
    var pick = function(arr){ return arr.map(function(f){ return L.filter(function(e){ return e.file === f; })[0]; }).filter(Boolean); };
    var F = pick(MEM.fav), R = pick(MEM.recent).slice(0, 5);
    if (F.length) h += "<h4>★ よく見る</h4>" + F.map(function(e){ return item(e, gname(e.group)); }).join("");
    if (R.length) h += "<h4>最近見た</h4>" + R.map(function(e){ return item(e, gname(e.group)); }).join("");
    h += "<h4>分けて見る</h4><div class=\"gr\">" + G.map(function(g){ var n = L.filter(function(e){ return e.group === g; }), ms = []; n.forEach(function(e){ var m = mk(e); if (ms.indexOf(m) < 0) ms.push(m); });
      return '<button type="button" class="cg" data-g="' + esc(g) + '">' + esc(gname(g)) + "<small>" + ms.length + "メーカー・" + n.length + "種類</small></button>"; }).join("") + "</div>";
    h += '<p class="nt">値段は「お客さんに出す値段」です（アプリの利益率を入れた値段）。仕入れの値段は、商品を開いて［仕入れを見る］を押した時だけ出ます。</p>';
    body.innerHTML = h; samePics1083(); prices(F.concat(R));
  }
  /* ===== CAD-1082（翔伍 12/12「まだわかりにくい」→ 選んだ案：大きさをそろえる・シリーズでまとめる）=====
     ① 上で大きさを選ぶと（風呂 1216/1616/1620・キッチン 1800〜2550・洗面 600〜900）、どの商品もその大きさの一番安い値段でくらべる。
        前は商品ごとに一番小さい大きさの値段だったので、大きさの違う物同士をくらべていた（シンラDは1216、ほかは1616）。
     ② 同じメーカーの同じシリーズ（リデア H・B・M・C など）は1枚にまとめ、値段の幅を出す。押すとタイプが安い順に並び、値段と棒で違いが分かる。
     値段は「お客さんに出す値段」（今までと同じ掛け方）。見えたシリーズから読むので、何十種類あっても重くならない */
  var SZ1082 = { "ユニットバス": ["1216", "1616", "1620"], "キッチン": ["1800", "2100", "2400", "2550"], "洗面化粧台": ["600", "750", "900"] }, SZD1082 = { "ユニットバス": "1616", "キッチン": "2550", "洗面化粧台": "750" };
  function famKey1082(e){ return mk(e) + "|" + String(e.seriesName || e.series || "").split(/[ 　（(]/)[0]; }
  function szHit1082(v, c){ var m = String(v == null ? "" : v).match(/\d+(?:\.\d+)?/), n = m ? parseFloat(m[0]) : 0; c = +c; return n === c || Math.round(n * 10) === c; }
  function cust1082(e, d){   /* その大きさの一番安い値段（お客さんへ）。大きさの段が無い物は全体の一番安い。その大きさが無ければ -1 */
    var h = H(); if (!h) return null; var sp = (d.pick || []).filter(function(p){ return p.id === "size" || p.id === "width"; })[0], c = V.sz && SZ1082[V.g] ? V.sz : "", mn = null;
    (d.base || []).forEach(function(r){ var t = +r.teika || 0; if (!(t > 0)) return; if (c && sp && !szHit1082(r[sp.id], c)) return; if (mn === null || t < mn) mn = t; });
    if (mn === null) return -1;
    return custOf(mn * h.rateD(d, mk(e)) / 100, { fix: { kind: "teika379", maker: mk(e) } });
  }
  /* CAD-1084（翔伍 12/12「ここでも何が違うか説明できないの？」→ 案の1〜3）：
     ① シリーズのカードに「売り」の1行（tags.fam）とグレード。1タイプの物（クリナップ）も同じ形のカードにそろえる
     ② 開いた中は、いちばん手頃なタイプから「＋何が付くか」（tags.plus）と「＋いくら」（いちばん手頃との差）
     ③ 印（tags.feat）は、その分類のほとんどに付いている物（掃除が楽・あたたか など）は出さず、他にない物だけ出す */
  function rare1084(A){ var n = {}, r = {}; A.forEach(function(e){ ((e.tags || {}).feat || []).forEach(function(f){ n[f] = (n[f] || 0) + 1; }); }); Object.keys(n).forEach(function(f){ if (A.length >= 4 && n[f] / A.length <= 0.4) r[f] = 1; }); return r; }
  function card1084(k, E, RA, op){
    var nm = E.length > 1 ? k.split("|")[1] : String(E[0].seriesName || E[0].series || ""), gs = [];
    E.forEach(function(e){ var g = (e.tags || {}).grade; if (g && gs.indexOf(g) < 0) gs.push(g); });
    var od = ["普及", "中級", "高級"]; gs.sort(function(a, b){ return od.indexOf(a) - od.indexOf(b); });
    var sb = [mk(E[0]), E.length > 1 ? E.length + "タイプ" : "", gs.length ? gs[0] + (gs.length > 1 ? "〜" + gs[gs.length - 1] : "") : ""].filter(Boolean).map(function(x){ return '<span style="white-space:nowrap">' + esc(x) + "</span>"; }).join("・");
    var ln = ""; E.forEach(function(e){ var t = e.tags || {}; if (!ln) ln = E.length > 1 ? (t.fam || "") : (t.fam || t.say || ""); });
    var cps = []; E.forEach(function(e){ ((e.tags || {}).feat || []).forEach(function(f){ if (RA[f] && cps.indexOf(f) < 0) cps.push(f); }); });
    var cp = cps.map(function(f){ var all = E.every(function(e){ return ((e.tags || {}).feat || []).indexOf(f) >= 0; }); return "<i>" + esc(f + (all ? "" : "（一部）")) + "</i>"; }).join("");
    var at = E.length > 1 ? ' data-fam1082="' + esc(k) + '"' : ' data-f="' + esc(E[0].file) + '"';
    return '<div class="fam1082" data-famk="' + esc(k) + '"><button type="button" class="fh1082"' + at + ">" + perse903(E[0]) + '<span class="n">' + esc(nm) + "<small>" + sb + "</small>" + (ln ? '<span class="sy">' + esc(ln) + "</span>" : "") + (cp ? '<span class="cp1084">' + cp + "</span>" : "") + '</span><span class="rg" data-rg1082="' + esc(k) + '"></span>' + (E.length > 1 ? '<span class="ar">' + (op ? "▲" : "▼") + "</span>" : "") + "</button>"
      + (op && E.length > 1 ? '<div class="tl1082">' + E.map(function(e){ var tn = String(e.seriesName || e.series || "").slice(nm.length).replace(/^[ 　]+/, "") || String(e.seriesName || e.series || ""), tg = e.tags || {};
          var tx = tg.plus ? '<span class="pl1084">＋</span>' + esc(tg.plus) : esc(tg.say || "");
          return '<button type="button" class="it t1082" data-f="' + esc(e.file) + '"><span class="n">' + esc(tn) + (tx ? '<span class="sy">' + tx + "</span>" : "") + '</span><span class="p" data-pf="' + esc(e.file) + '"></span></button>'; }).join("") + "</div>" : "") + "</div>";
  }
  function fams1082(B, A){
    var C = SZ1082[V.g], h = "", F = [], FM = {}, RA = rare1084(A || B);
    if (C){ if (V.sz === undefined) V.sz = SZD1082[V.g];
      h += '<div class="ch"><span class="szl1082">大きさをそろえる</span>' + C.map(function(c){ return '<button type="button" data-sz1082="' + c + '" aria-pressed="' + (V.sz === c) + '">' + c + "</button>"; }).join("") + '<button type="button" data-sz1082="" aria-pressed="' + !V.sz + '">ぜんぶ</button></div>'; }
    B.forEach(function(e){ var k = famKey1082(e); if (!FM[k]){ FM[k] = []; F.push(k); } FM[k].push(e); });
    return h + F.map(function(k){ return card1084(k, FM[k], RA, !!(V.op && V.op[k])); }).join("");
  }
  function fill1082(E, box){   /* シリーズ（または1つ）の値段を読んで、幅・値段・棒・並びを入れる */
    Promise.all(E.map(function(e){ return CAT705.loadFile(e.file).then(function(d){ return { e: e, c: cust1082(e, d) }; }).catch(function(){ return { e: e, c: null }; }); })).then(function(R){
      if (!body.contains(box)) return;
      var ok = R.filter(function(r){ return r.c > 0; }), lo = ok.length ? Math.min.apply(null, ok.map(function(r){ return r.c; })) : 0, hi = ok.length ? Math.max.apply(null, ok.map(function(r){ return r.c; })) : 0;
      var q = function(sel, f){ return box.querySelector("[" + sel + '="' + (window.CSS && CSS.escape ? CSS.escape(f) : f) + '"]'); };
      var lb = "<small>お客さんへ（" + (V.sz && SZ1082[V.g] ? V.sz : "商品") + "）</small>", bs = R.filter(function(r){ return r.c > 0 && !((r.e.tags || {}).plus); })[0], bc = bs ? bs.c : lo, lad = E.some(function(e){ return !!(e.tags || {}).plus; });   /* CAD-1084：差は「いちばん手頃なタイプ（＋の無い物）」から。窓の形・ドアの種類のように段になっていないシリーズ（＋が1つも無い）は、差を出さない */
      R.forEach(function(r){ var el = q("data-pf", r.e.file), d = r.c > 0 && E.length > 1 && lad ? r.c - bc : 0; if (el) el.innerHTML = r.c > 0 ? man(r.c) + (d >= 1000 ? '<small class="dl1084">＋' + man(d) + "</small>" : "") : r.c === -1 ? "<small>この大きさは無し</small>" : "";
        var br = q("data-bar1082", r.e.file); if (br) br.style.width = r.c > 0 ? (hi > lo ? 8 + 92 * (r.c - lo) / (hi - lo) : 100) + "%" : "0"; });
      var rg = box.querySelector("[data-rg1082]"); if (rg) rg.innerHTML = ok.length ? (ok.length > 1 && hi > lo ? man(lo).replace(/万円$/, "") + "〜" + man(hi) : man(lo) + "〜") + lb : (R.some(function(r){ return r.c === -1; }) ? "<small>この大きさは無し</small>" : "");
      var tl = box.querySelector(".tl1082"); if (tl){ var rows = Array.prototype.slice.call(tl.children); rows.sort(function(a, b){ var ca = (R.filter(function(r){ return r.e.file === a.dataset.f; })[0] || {}).c, cb = (R.filter(function(r){ return r.e.file === b.dataset.f; })[0] || {}).c; ca = ca > 0 ? ca : 1e12; cb = cb > 0 ? cb : 1e12; return ca - cb; }).forEach(function(x){ tl.appendChild(x); }); }
    });
  }
  /* CAD-1083（翔伍 12/12「絵も全部一緒ならなくていいね」）：一覧の見本の絵が全部同じ時は出さない（違いを見せない絵は場所を取るだけ）。
     キッチンの I型・L型・対面、トイレのタンク付き・タンクレスのように絵が分かれる時は残す */
  function samePics1083(){ var im = body.querySelectorAll('img[src*="catalog-img/perse/"]'), u = {}; im.forEach(function(x){ u[x.getAttribute("src")] = 1; }); if (Object.keys(u).length <= 1) im.forEach(function(x){ x.remove(); }); }
  function lazyFam1082(B){
    var F = {}; B.forEach(function(e){ var k = famKey1082(e); (F[k] = F[k] || []).push(e); });
    var boxes = []; body.querySelectorAll(".fam1082[data-famk]").forEach(function(x){ boxes.push([x, F[x.dataset.famk] || []]); });
    body.querySelectorAll(".it[data-f]").forEach(function(x){ if (!x.closest(".fam1082")){ var e = B.filter(function(y){ return y.file === x.dataset.f; })[0]; if (e) boxes.push([x, [e]]); } });
    if (!window.IntersectionObserver){ boxes.forEach(function(b){ fill1082(b[1], b[0]); }); return; }
    var io = new IntersectionObserver(function(es){ es.forEach(function(en){ if (!en.isIntersecting) return; io.unobserve(en.target); var b = boxes.filter(function(x){ return x[0] === en.target; })[0]; if (b) fill1082(b[1], b[0]); }); }, { rootMargin: "300px 0px" });
    boxes.forEach(function(b){ io.observe(b[0]); });
  }
  function group(L){
    var A = L.filter(function(e){ return e.group === V.g; }), ms = []; A.forEach(function(e){ var m = mk(e); if (ms.indexOf(m) < 0) ms.push(m); });
    var cm = V.m && ms.indexOf(V.m) >= 0 ? V.m : null, B = cm ? A.filter(function(e){ return mk(e) === cm; }) : A;
    var h = '<h4 style="margin-top:4px">' + esc(gname(V.g)) + "（" + A.length + "種類）</h4>";
    if (ms.length > 1) h += '<div class="ch"><button type="button" data-m="" aria-pressed="' + !cm + '">すべて</button>' + ms.map(function(m){ return '<button type="button" data-m="' + esc(m) + '" aria-pressed="' + (m === cm) + '">' + esc(m) + "</button>"; }).join("") + "</div>";
    h += fams1082(B, A);
    body.innerHTML = h; samePics1083(); lazyFam1082(B);
  }
  function find(L){
    var T = V.s.split(/[\s　]+/).filter(Boolean), W = T.filter(function(t){ return !/^\d{3,4}$/.test(t); });
    var R = L.filter(function(e){ var s = (mk(e) + " " + (e.seriesName || e.series || "") + " " + gname(e.group) + " " + e.group).toLowerCase(); return W.every(function(t){ return s.indexOf(t.toLowerCase()) >= 0; }); });
    body.innerHTML = R.length ? "<h4>" + R.length + "件</h4>" + R.slice(0, 60).map(function(e){ return item(e, gname(e.group)); }).join("") : '<p style="font-size:14px">見つかりませんでした。言葉を短くしてみてください（例：「サザナ」「トイレ」）。</p>';
    samePics1083(); lazyPrices1080(R.slice(0, 60));   /* CAD-1081：見えた行から値段を読む */
  }
  /* 並びの右に「お客さんに出す値段〜」。CAD-886(J)：stdSel（標準構成）があればその価格、無ければいちばん安い組み合わせ */
  function prices(E){
    var h = H(); if (!h) return;
    E.forEach(function(e){ CAT705.loadFile(e.file).then(function(d){
      var mn = null;
      /* CAD-886(J)：stdSel（標準構成の選択値）があれば、その行の定価を一覧価格にする。無ければ従来の最小 */
      var stdHit = false;
      if (d.stdSel){ (d.base || []).forEach(function(r){ var ok = true; for (var k in d.stdSel){ if (String(r[k]) !== String(d.stdSel[k])){ ok = false; break; } } if (ok){ var t2 = +r.teika || 0; if (t2 > 0){ mn = t2; stdHit = true; } } }); }
      if (mn === null){ (d.base || []).forEach(function(r){ var t = +r.teika || 0; if (t > 0 && (mn === null || t < mn)) mn = t; }); }
      if (mn === null) return;
      var c = custOf(mn * h.rateD(d, mk(e)) / 100, { fix: { kind: "teika379", maker: mk(e) } });
      var el = body && body.querySelector('[data-pf="' + (window.CSS && CSS.escape ? CSS.escape(e.file) : e.file) + '"]'); if (el) el.innerHTML = man(c) + "〜<small>お客さんへ（商品）" + (h.isNet(d) ? "・ネット価格から" : "") + "</small>" + (stdHit && d.stdLabel ? "<small>標準：" + esc(d.stdLabel) + "</small>" : "");
    }).catch(function(){}); });
  }
  function detail(L){
    var e = L.filter(function(x){ return x.file === V.f; })[0], h = H(); if (!e || !h){ body.innerHTML = "<p>見つかりませんでした。</p>"; return; }
    Promise.all([CAT705.loadFile(e.file), links852()]).then(function(r2){ var d = r2[0], lk = (r2[1] || {})[e.file] || null; if (typeof lk === "string") lk = { catalogUrl: lk };   /* CAD-858：URLだけ書いた形も読む */
      if (lk && typeof lk === "object") ["catalogUrl", "drawingUrl", "manualUrl", "colorUrl", "userManualUrl", "partsUrl"].forEach(function(k){ if (!d[k] && lk[k]) d[k] = lk[k]; });   /* CAD-852：じゅうちゃんの links.json（今ある品のURLを1つのファイルで） */
      if (!V.sel){ V.sel = {}; V.ad = {}; (d.adds || []).forEach(function(a){ V.ad[a.id] = h.addDefault(a); });
        var nums = (V.s0 || "").match(/\d{3,4}/g) || []; (d.pick || []).forEach(function(p){ (p.values || []).forEach(function(v){ if (nums.indexOf(String(v.id).replace(/^S/, "")) >= 0) V.sel[p.id] = v.id; }); }); }
      h.fix(d, V.sel);
      var P = h.priced(d), x = '<div style="font-size:12.5px;font-weight:800;color:var(--sub,#5B6673)">' + esc(gname(e.group) + "・" + mk(e)) + '</div><div style="font-size:20px;font-weight:900;line-height:1.3;margin:2px 0 6px">' + esc(String(d.seriesName || e.seriesName || "")) + "</div>";
      P.forEach(function(p, i){ if ((p.values || []).length < 2) return; var R = h.rowsFor(d, V.sel, i), ok = {}; R.forEach(function(r){ ok[r[p.id]] = 1; });
        var vs = p.values.filter(function(v){ return ok[v.id]; }); if (vs.length < 2) return;
        x += '<div style="font-size:13px;font-weight:800;margin-top:6px">' + esc(p.name) + '</div><div class="ch">' + vs.map(function(v){ var hx = /^#[0-9a-f]{3,8}$/i.test(String(v.colHex || "")) ? v.colHex : (/^(color|colour|iro)$/.test(p.id) || /色|カラー/.test(p.name || "") ? colGuess851(v) : "");   /* CAD-851：色は色見本つき（データに色が無い時は名前から近い色） */
          return '<button type="button" data-p="' + esc(p.id) + '" data-v="' + esc(v.id) + '" aria-pressed="' + (V.sel[p.id] === v.id) + '"' + (hx ? ' style="padding-left:6px"' : (im903b(v) ? ' style="border-radius:12px;padding:6px 8px"' : "")) + ">" + (hx ? '<span style="display:inline-block;width:22px;height:22px;border-radius:6px;border:1px solid #CBD3DC;background:' + hx + ';vertical-align:middle;margin-right:6px"></span>' : "") + im903b(v) + (function(n){ var m = n.match(/^(.*?)（(.*)）$/); return m && m[1] ? esc(m[1]) + '<small style="font-size:11px;font-weight:700;opacity:.75;margin-left:3px">' + esc(m[2]) + "</small>" : esc(n); })(String(v.name)) + "</button>"; }).join("") + "</div>"; });
      (d.pick || []).forEach(function(p){ var am = (d.adds || []).some(function(a){ return a.always && Array.isArray(a.match) && a.match.indexOf(p.id) >= 0; });   /* CAD-853：開き方・鍵など、枠や子扉の値段で変わる選び方も出す */
        if (P.indexOf(p) >= 0 || (p.values || []).length < 2 || (p.price !== false && !am)) return; if (V.sel[p.id] == null) V.sel[p.id] = p.values[0].id;   /* CAD-851：色など、値段の変わらない選び方も見せる（色は色見本つき） */
        var pv = am ? p.values.filter(function(v){ var s2 = Object.assign({}, V.sel); s2[p.id] = v.id; var t = h.total(d, s2, {}); return t && !t.miss.length; }) : p.values; if (pv.length < 2) return; if (pv.every(function(v){ return v.id !== V.sel[p.id]; })) V.sel[p.id] = pv[0].id;
        var cs = /^(color|colour|iro)$/.test(p.id) || /色|カラー/.test(p.name || "");
        x += '<div style="font-size:13px;font-weight:800;margin-top:6px">' + esc(p.name) + (am ? "" : '<small style="font-weight:700;color:var(--sub,#5B6673);margin-left:6px">値段は同じ</small>') + '</div><div class="ch">' + pv.map(function(v){ var hx = /^#[0-9a-f]{3,8}$/i.test(String(v.colHex || "")) ? v.colHex : (cs ? colGuess851(v) : "");
          return '<button type="button" data-p="' + esc(p.id) + '" data-v="' + esc(v.id) + '" aria-pressed="' + (V.sel[p.id] === v.id) + '"' + (hx ? ' style="padding-left:6px"' : (im903b(v) ? ' style="border-radius:12px;padding:6px 8px"' : "")) + ">" + (hx ? '<span style="display:inline-block;width:22px;height:22px;border-radius:6px;border:1px solid #CBD3DC;background:' + hx + ';vertical-align:middle;margin-right:6px"></span>' : "") + im903b(v) + esc(String(v.name)) + "</button>"; }).join("") + "</div>"; });
      var RR = h.rowsFor(d, V.sel), mat = RR.length > 1 && RR.some(function(r){ return r.name || r.hinban; });
      if (mat){   /* CAD-850：材料（床・壁・天井など）は、品ごとの一覧（お客さんに出す値段は 1㎡・1枚あたりの材料だけ） */
        var mkm = mk(e), rtm = h.rateD(d, mkm, e.group), nt41 = h.isNet(d);
        x += nt41 ? '<div style="margin:6px 0;padding:8px 10px;border-radius:10px;background:#FFF4D6;color:#7A5200;font-size:12.5px;font-weight:700;line-height:1.5">ネット価格（参考）：メーカーの定価が無い（オープン価格）ので、通販の何店かの本体の値段の真ん中を税抜にした値段です。' + (d.checked ? esc(d.checked) + "に調べた値段。" : "") + "値段はよく変わります</div>" : "";   /* CAD-1142 */
        x += '<div style="font-size:12px;font-weight:700;color:var(--sub,#5B6673);margin:6px 2px">' + RR.length + (nt41 ? "品・お客さんに出す値段（商品だけ。取付の工事は別）</div>" : "品・お客さんに出す値段（材料だけ。張る手間は別）</div>");
        RR.slice(0, 80).forEach(function(r){ var per = +r.perPrice || 0, base = per || (+r.teika || 0), unit = per ? (r.perUnit || "") : (r.unit || ""), c = base ? custOf(base * rtm / 100, nt41 ? { fix: { kind: "teika379", maker: mkm } } : { fix: { kind: "mat" } }) : 0;   /* CAD-1142：ネット価格の物（エアコンなど）は設備の利益率 */
          x += '<div class="it" style="cursor:default">' + (r.colHex ? '<span style="flex:0 0 auto;width:30px;height:30px;border-radius:6px;border:1px solid #D5DCE4;background:' + esc(r.colHex) + '"></span>' : "") + '<span class="n">' + esc(r.name || r.hinban || "") + "<small>" + esc([r.hinban, r.sizeW && r.sizeH ? r.sizeW + "×" + r.sizeH : "", r.teika ? (r.net1141 ? "ネット価格（参考）" + yen(r.teika) + "円" : "定価 " + yen(r.teika) + "円/" + (r.unit || "")) : ""].filter(Boolean).join("・")) + '</small></span><span class="p">' + (c ? yen(c) + "円<small>/" + esc(unit) + "</small>" : "") + "</span></div>"; });
        x += '<div class="bt"><button type="button" data-k="web" class="m">' + (d.catalogUrl ? "メーカーのカタログで見る" : "メーカーのページで見る") + "</button></div>";
        x += '<p class="nt">出典：' + esc(d.src || "") + (d.year ? "（" + esc(d.year) + "）" : "") + "</p>";
        body.innerHTML = x; V.d = d; V.e = e; return;
      }
      var T = h.total(d, V.sel, V.ad), mkn = mk(e), rt = h.rateD(d, mkn, e.group), eqk = h.eqOf(e.group), W = (WK[eqk] || []).map(function(w){ return [w[1], workCost(w[0]), w[0]]; }).filter(function(w){ return w[1] > 0; });
      if (T){
        var buy = T.teika * rt / 100, cP = custOf(buy, { fix: { kind: "teika379", maker: mkn } }), wC = 0, wS = "";
        W.forEach(function(w){ var c = custOf(w[1], { fix: { kind: "work", key: w[2] } }); wC += c; wS += '<div class="wk"><span>・' + esc(w[0]) + "</span><span>" + yen(c) + "円</span></div>"; });
        var co850 = ""; try { co850 = (typeof coInfo === "function" && coInfo().name) || ""; } catch(z){} var off850 = T.teika > 0 ? Math.round((1 - cP / T.teika) * 100) : 0;
        if (h.isNet(d)) x += '<div style="margin:6px 0;padding:8px 10px;border-radius:10px;background:#FFF4D6;color:#7A5200;font-size:12.5px;font-weight:700;line-height:1.5">ネット価格（参考）' + yen(T.teika) + '円：メーカーの定価が無い（オープン価格）ので、通販の何店かの本体の値段の真ん中を税抜にした値段です。' + (d.checked ? esc(d.checked) + "に調べた値段。" : "") + "値段はよく変わります</div>";   /* CAD-1142 */
        x += '<div class="pb">' + (off850 > 0 ? '<div style="font-size:13px;font-weight:800;color:var(--sub,#5B6673)">メーカー定価 ' + yen(T.teika) + '円</div><div style="font-size:15px;font-weight:900;margin:2px 0 6px">→ ' + esc(co850 || "当社") + "なら " + yen(cP) + '円 <span style="display:inline-block;padding:1px 8px;border-radius:999px;background:#C62828;color:#fff;font-size:13px">定価の' + off850 + "%引き</span></div>" : "")   /* CAD-850：お客さんに「定価よりこれだけ安い」とそのまま言える */
          + '<div class="r"><span>商品</span><span>' + yen(cP) + "円</span></div>"
          + (W.length ? '<div class="r"><span>工事代（取り替えの目安）</span><span>' + yen(wC) + "円</span></div>" + wS : "")
          + '<div class="r tot"><span>' + (W.length ? "合計の目安" : "お客さんに出す値段") + "</span><span>" + yen(cP + wC) + "円</span></div>"
          + '<div style="font-size:11.5px;font-weight:700;color:var(--sub,#5B6673);margin-top:4px">税抜・利益率込み（見積と同じ計算）。工事代は単価表の値段です</div>'
          + (MEM.cost ? '<div class="cost">' + (h.isNet(d) ? "ネット価格（参考）" + yen(T.teika) + "円（掛率なし）" : "定価 " + yen(T.teika) + "円 × 掛率 " + rt + "%（" + esc(mkn) + "）＝ 仕入れ " + yen(buy) + "円") + (W.length ? "<br>工事の原価 " + yen(W.reduce(function(a, w){ return a + w[1]; }, 0)) + "円" : "") + "</div>" : "") + "</div>";
      } else x += '<div class="pb">この組み合わせの値段は、カタログにありません。</div>';
      var AD = (d.adds || []).filter(function(a){ return !a.always && !Array.isArray(a.match) && (a.values || []).length; });
      if (AD.length){ x += "<details" + (V.opn ? " open" : "") + "><summary>オプション（" + AD.length + "）</summary>";
        AD.forEach(function(a){ var vs = a.values.filter(function(v){ return h.fitSel(d, v, V.sel); }); if (V.ad[a.id]) V.ad[a.id] = h.remap(d, a, V.ad[a.id], V.sel); if (!vs.length) return;
          x += '<div style="font-size:13px;font-weight:800;margin-top:6px">' + esc(a.name) + '</div><div class="ch">' + (a.included != null || h.noneOf(vs) ? [] : [{ id: "", name: "なし" }]).concat(vs).map(function(v){ var df = v.id ? h.addDiff(a, v.id) : 0, c = df ? Math.round(custOf(df * rt / 100, { fix: { kind: "teika379", maker: mkn } })) : 0;
          return '<button type="button" data-a="' + esc(a.id) + '" data-v="' + esc(v.id) + '" aria-pressed="' + ((V.ad[a.id] || "") === v.id || (!V.ad[a.id] && (v.id === "none" || v.name === "なし"))) + '">' + esc(String(v.name || v.hinban || v.id).slice(0, 26)) + (c ? "（" + (c > 0 ? "+" : "−") + man(Math.abs(c)) + "）" : "") + "</button>"; }).join("") + "</div>"; });
        x += "</details>"; }
      var fav = MEM.fav.indexOf(e.file) >= 0, pg = T && T.row && T.row.page ? T.row.page : null;
      x += '<div class="bt"><button type="button" data-k="fav" class="' + (fav ? "m" : "") + '">' + (fav ? "★ よく見るから外す" : "☆ よく見るに入れる") + '</button><button type="button" data-k="cost">' + (MEM.cost ? "仕入れを隠す" : "仕入れを見る") + "</button></div>";
      x += '<div class="bt"><button type="button" data-k="web" class="m">' + (d.catalogUrl ? "メーカーのカタログで見る" + (pg ? "（" + pg + "ページ）" : "") : "メーカーのページで見る") + "</button></div>";
      var LK851 = [["drawingUrl", "メーカーの図面（納まり図）"], ["manualUrl", "施工説明書"], ["colorUrl", "色の見本（メーカー）"], ["userManualUrl", "取扱説明書（お客さん用）"], ["partsUrl", "部品（修理・交換用）"]].filter(function(z){ return /^https:\/\//.test(String(d[z[0]] || "")); });   /* CAD-850・851：本物の図面・説明書・色見本・部品へ */
      if (LK851.length) x += '<div class="bt">' + LK851.map(function(z){ return '<button type="button" data-u="' + z[0] + '">' + z[1] + "</button>"; }).join("") + "</div>";
      x += '<p class="nt">出典：' + esc(d.src || "") + (d.year ? "（" + esc(d.year) + "）" : "") + "<br>メーカーのカタログはメーカーのサイトで開きます（アプリの中には写しを入れていません）。</p>";
      body.innerHTML = x; V.d = d; V.e = e; V.pg = pg;
    }).catch(function(){ body.innerHTML = "<p>読み込めませんでした。</p>"; });
  }
  function act(ev){
    var b = ev.target.closest ? ev.target.closest("button") : null; if (!b || !body.contains(b)) return;
    if (b.dataset.g != null){ go({ at: "grp", g: b.dataset.g }); return; }
    if (b.dataset.m != null && V.at === "grp"){ V.m = b.dataset.m || null; draw(); return; }
    if (b.dataset.sz1082 != null && V.at === "grp"){ V.sz = b.dataset.sz1082; draw(); return; }   /* CAD-1082：大きさをそろえる */
    if (b.dataset.fam1082 != null && V.at === "grp"){ V.op = V.op || {}; V.op[b.dataset.fam1082] = !V.op[b.dataset.fam1082]; draw(); return; }   /* CAD-1082：シリーズを開く・閉じる */
    if (b.dataset.f){ var f = b.dataset.f; MEM.recent = [f].concat(MEM.recent.filter(function(x){ return x !== f; })).slice(0, 12); keep(); go({ at: "det", f: f, s0: V.at === "find" ? V.s : "" }); return; }
    if (b.dataset.p){ V.sel[b.dataset.p] = b.dataset.v; draw(); return; }
    if (b.dataset.a){ V.ad[b.dataset.a] = b.dataset.v; V.opn = true; draw(); return; }
    var k = b.dataset.k;
    if (k === "fav"){ var i = MEM.fav.indexOf(V.f); if (i >= 0) MEM.fav.splice(i, 1); else MEM.fav.unshift(V.f); keep(); draw(); return; }
    if (k === "cost"){ MEM.cost = !MEM.cost; keep(); draw(); return; }
    if (b.dataset.u){ var u2 = cv858(String((V.d || {})[b.dataset.u] || "")); if (/^https:\/\//.test(u2)){ try { window.open(u2, "_blank", "noopener"); } catch(x){ location.href = u2; } } return; }
    if (k === "web"){ var d = V.d || {}, e = V.e || {}, sn = String(d.seriesName || e.seriesName || "").split(/[ 　（(・]/)[0], dom = DOM851[String(e.maker || d.maker || "").toLowerCase()] || "";   /* CAD-852：URLがまだ無い時は、メーカー公式サイトのその商品のページへ直接（検索の一覧は出さない） */
      var u = (d.catalogUrl && /^https:\/\//.test(String(d.catalogUrl))) ? String(d.catalogUrl) : "https://duckduckgo.com/?q=" + encodeURIComponent("\\" + (dom ? "site:" + dom + " " : mk(e) + " ") + sn + " " + gname(e.group).replace(/（.*?）/g, ""));
      u = cv858(u); try { window.open(u, "_blank", "noopener"); } catch(x){ location.href = u; } return; }
  }
  /* CAD-850：図面の建具・設備から、その品のカタログ（値段・本物のカタログ・図面）を開く */
  function openFile(file, sel, ad){ open(); HIST = [{ at: "home" }]; V = { at: "det", f: file, sel: sel ? Object.assign({}, sel) : null, ad: ad ? Object.assign({}, ad) : null }; if (V.sel && !V.ad) V.ad = {}; draw(); }
  /* CAD-858（翔伍 12/1「まだおかしい」）：LIXILのWebカタログは、まとめページ（小さい絵と文字だけ）でなく「カタログビュー」（本物のページをめくれる画面）をそのページで開く */
  function cv858(u){ var m = String(u || "").match(/^https:\/\/webcatalog\.lixil\.co\.jp\/iportal\/CatalogPageGroupDetail\.do\?(.*)$/); if (!m) return u;
    var q = {}; m[1].split("&").forEach(function(kv){ var z = kv.split("="); q[z[0]] = z[1] || ""; }); if (!q.catalogID || !q.pageGroupID) return u;
    return "https://webcatalog.lixil.co.jp/iportal/CatalogViewInterfaceStartUpAction.do?method=startUp&mode=PAGE&catalogCategoryId=&catalogId=" + q.catalogID + "&pageGroupId=" + q.pageGroupID + "&volumeID=" + (q.volumeID || "LXL13001") + "&keyword=&categoryID=&sortKey=&sortOrder=&designID=" + (q.designID || "oldinter") + "&designConfirmFlg="; }
  window.CATV849 = { v: 1, open: open, close: close, openFile: openFile, cv: cv858 };
  /* CAD-860：AIのページ（Claudeの中）から「アプリで開く」＝ ?cat=ファイル名 でその商品のカタログを開く */
  try { var q860 = new URLSearchParams(location.search).get("cat"); if (q860 && /^[a-z0-9_\-\/.:]+$/i.test(q860)) setTimeout(function(){ try { openFile(q860); } catch(e){} }, 1800); } catch(e){}
})();
