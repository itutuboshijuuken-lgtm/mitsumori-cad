
/* ---------- CAD-778：新しい画面の見積を作り替え（2026-11-29 Claude/Opus。CAD-721 の置き換え）----------
   翔伍の実機の困りごと（11/28〜29）：「トイレいくら？」「基礎工事いくら？」「ここのサッシいくらだっけ？」「なんのトイレがつく見積り？」が探しにくい。
   ・開いたら全部の行が並ぶ（たたまない）。工事は工程の順（仮設→解体→基礎→構造材→…→諸経費）に細かく分け、見出しに小計。見出しは上に残る。
   ・上の工事ボタンで、その工事だけ。検索（品名・中身・場所・工事名）。「変わった所」ボタン。
   ・並び：［工事順］［新しく足した順］。新しく足した順＝最後に増えた・変わった行が上（保存のたびに、行ごとの「変わった時刻」を S.est776 に記録）。
   ・前に見積を見た時から、合計と行ごとの増減（＋／−／新／なくなった）。前に見た時の控えも S.est776（現場の保存と同じ所。保存キーは増やさない）。
   ・計算は calc() をそのまま使う。行の工事分けは表示だけなので、合計は変わらず、二重に数えることもない。
   ・次の段：図面の物⇔見積の行のつなぎ（図面で場所を見る・物をタップで金額）、品名・品番（定価データ）、お客さんに見せる。 */
(function(){
  "use strict";
  if (window.EST721) return;
  var CATS = ["仮設工事", "解体・撤去・処分", "基礎工事", "構造材・金物", "合板・ボード", "大工手間", "屋根・板金・雨樋", "外壁", "断熱", "サッシ・窓", "玄関・外部ドア", "室内建具", "造作・階段", "内装仕上げ", "キッチン", "浴室・洗面", "トイレ", "給排水・給湯", "電気", "空調・換気", "外構", "清掃・そのほか", "諸経費・申請"];
  /* 元の見出しで決まる物（木材・合板などは、元の見出しのまま） */
  var GSRC = { "木材": 3, "合板・ボード・金物": 4, "断熱材": 8, "足場工事": 0, "諸経費": 22, "交通費・移動": 22, "近隣挨拶": 22 };
  /* 場所の札にしない見出し（工事の種類の見出し） */
  var GEN = { "工事": 1, "そのほかの工事": 1, "木材": 1, "合板・ボード・金物": 1, "断熱材": 1, "諸経費": 1, "交通費・移動": 1, "足場工事": 1, "近隣挨拶": 1 };
  /* 品名で決める物。上から順に当てて、最初に当たった工事に入れる（[工事, 当たる言葉, 当たっても外す言葉]） */
  var RULES = [
    /* CAD-1212：「清掃・そのほか」に迷い込んでいた行（壁・天井の商品、FIX・掃き出し、点検口、地盤調査、木くずなど）を、その工事へ。［職人さんに送る］もこの分けを使うので、内装屋さん・サッシ屋さんの拾い出しから抜けていた */
    [13, /^(壁|天井|アクセント|壁の一部|壁（この面）)[ 　].*（(材料|張り手間|材工|下地調整)）/],
    [9, /^(FIX|掃き出し|上げ下げ|縦すべり|横すべり|すべり出し|ルーバー|オーニング|出窓|面格子)/],
    [22, /諸経費|確認申請|設計料|検査|交通費|移動の手間|近隣挨拶|申請/],
    [0, /仮設|足場|支柱|踏み板|壁つなぎ|養生|^手すり（1\.8m）/],
    [1, /解体|撤去|処分|はつり|壁を消す|木くず|廃プラ|がれき|ボードくず/],
    [2, /基礎|生コン|人通口|アンカー|差し筋|地盤/],
    [6, /屋根|瓦|小屋裏換気|軒天|雨樋|竪樋|軒樋|庇|板金/],
    [7, /外壁|サイディング|透湿|胴縁|水切り|コーキング|モルタル/],
    [8, /断熱/],
    [10, /玄関|勝手口|親子ドア|オーバースライダー/, /巾木|幅木|框|ボンド|土間|タイル|ポーチ|床/],   /* CAD-1073：玄関巾木・框・ボンドは「玄関」の字があってもドアではない（内装・造作へ） */
    [11, /ドア|引き戸|引戸|引違い戸|折れ戸|片開き|片引き|建具|襖|障子|ランマ|クローゼット/, /窓|サッシ/],
    [9, /サッシ|窓|ガラス|シャッター|網戸|雨戸/],
    [16, /トイレ|便器|便座|紙巻/],
    [14, /キッチン|コンロ|レンジフード|食洗/],
    [15, /ユニットバス|浴室|浴槽|洗面|洗濯|タオル/],
    [17, /給水|排水|給湯|配管|水栓|エコキュート/],
    [18, /コンセント|スイッチ|照明|分電盤|電気|火災警報|ダウンライト|シーリング|配線|ブレーカー|^DL|^CL|LAN|テレビ|インターホン/],
    [19, /エアコン|換気/],
    [20, /外構|フェンス|柵|カーポート|駐車|門柱|門扉|ブロック|土間コン|デッキ|ポーチ/],
    [12, /階段|造作|収納|棚|カウンター|巾木受け|垂れ壁|ニッチ|框|戸袋|点検口|手すり|下地補強|吊戸/],
    [13, /クロス|壁紙|^床 |フローリング|フロアタイル|クッションフロア|ＣＦ|畳|幅木|巾木|見切り|塗装|パテ/],
    [4, /合板|ボード|鋼製束|釘|ビス/],
    [5, /大工手間|手間|人工/],
    [3, /プレカット|刻み|金物|短冊|火打|米松|檜|杉|ヒノキ|スギ|梁|桁|柱|土台|大引|垂木|母屋|束/],
    [21, /清掃|美装/]
  ];
  var V = null, mode = "koji", fil = "all", q = "", noteOpen = false;
  function fm(n){ return Math.round(n || 0).toLocaleString("ja-JP"); }
  function esc(t){ return String(t == null ? "" : t).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function hl(t, k){ var s = esc(t); if (!k) return s; var e = esc(k); return s.split(e).join("<mark>" + e + "</mark>"); }
  function pad(n){ return (n < 10 ? "0" : "") + n; }
  function when(t){ if (!t) return ""; var d = new Date(t), n = new Date(); return (d.toDateString() === n.toDateString() ? "今日 " : (d.getMonth() + 1) + "/" + d.getDate() + " ") + d.getHours() + ":" + pad(d.getMinutes()); }
  function css(){
    if (document.getElementById("e7css")) return;
    var st = document.createElement("style"); st.id = "e7css";
    st.textContent = "#est721{--e7ink:#382E24;--e7sub:#6B5B45;--e7line:#D8CBB2;--e7card:#FFFAF0}"
      + "#est721 .e7card{background:var(--e7card);border:1px solid var(--e7line);border-radius:10px}"
      + "#est721 .e7c{position:sticky;top:0;z-index:3;background:#F3EBDD;padding:8px 0 6px}"
      + "#est721 .e7s{display:flex;align-items:center;gap:6px;background:var(--e7card);border:1px solid #AB9479;border-radius:8px;padding:0 10px}"
      + "#est721 .e7s input{flex:1;min-width:0;border:0;background:transparent;height:40px;font:inherit;font-size:16px;color:var(--e7ink);outline:none}"
      + "#est721 .e7bar{display:flex;gap:6px;overflow-x:auto;padding:8px 0 2px;-webkit-overflow-scrolling:touch;scrollbar-width:none}"
      + "#est721 .e7bar::-webkit-scrollbar{display:none}"
      + "#est721 .e7chip{flex:0 0 auto;min-height:34px;padding:0 12px;border-radius:17px;border:1px solid #AB9479;background:var(--e7card);font:inherit;font-size:13.5px;font-weight:700;color:var(--e7ink);white-space:nowrap}"
      + "#est721 .e7chip.on{background:#E9CF94;border:2px solid #8A6A3A;padding:0 11px}"
      + "#est721 .e7chip.chg{color:#B45309;border-color:#E3A86A}"
      + "#est721 .e7seg{display:flex;gap:0;margin-top:6px;border:1px solid #AB9479;border-radius:8px;overflow:hidden}"
      + "#est721 .e7seg button{flex:1;min-height:34px;border:0;background:var(--e7card);font:inherit;font-size:13px;font-weight:700;color:var(--e7ink)}"
      + "#est721 .e7seg button.on{background:#E9CF94;color:#3D2C1C}"
      + "#est721 .e7list{margin-top:4px}"
      + "#est721 .e7h{position:sticky;top:var(--e7top,120px);z-index:2;display:flex;gap:8px;align-items:baseline;padding:7px 12px;background:#E6D9BE;border-radius:6px;margin-top:8px;font-weight:800;font-size:14px}"
      + "#est721 .e7h b{margin-left:auto}"
      + "#est721 .e7r{padding:8px 12px;border-bottom:1px solid #EFE6D3;background:var(--e7card)}"
      + "#est721 .e7a{display:flex;gap:8px;align-items:baseline}"
      + "#est721 .e7n{flex:1;min-width:0;font-size:14px;font-weight:700}"
      + "#est721 .e7a b{white-space:nowrap;font-size:14px}"
      + "#est721 .e7b{font-size:12px;color:var(--e7sub);margin-top:2px;word-break:break-all}"
      + "#est721 .e7tag{display:inline-block;font-size:11px;font-weight:700;background:#EFE6D3;border-radius:4px;padding:0 6px;margin-right:4px;color:var(--e7sub)}"
      + "#est721 .e7up{font-size:11.5px;font-weight:800;color:#B45309;white-space:nowrap}"
      + "#est721 .e7dn{font-size:11.5px;font-weight:800;color:#047857;white-space:nowrap}"
      + "#est721 .e7d{margin-top:6px;padding:8px;border-radius:6px;background:#F7EEDD;font-size:12.5px;line-height:1.6}"
      + "#est721 .e7zero .e7n,#est721 .e7zero b{color:var(--e7sub);font-weight:600}"
      + "#est721 .e7gone .e7n{text-decoration:line-through;color:var(--e7sub)}"
      + "#est721 mark{background:#F3DFAF;color:inherit;border-radius:2px;padding:0 1px}";
    document.head.appendChild(st);
  }

  /* ===== CAD-1002（翔伍 12/08 決定）：仮の値段を1件ずつ埋める =====
     ・見積の上の「仮の値段が あと○件（合計の○%）」を押すと、仮を金額の大きい順に1件ずつ出す。入れたら同じ場所に次の1件
     ・選ぶ：自分の単価／業者さんの金額（この現場だけ一式＝S.gyo1000）／別途にする（S.betsu1000）／あとで（この時だけ）
     ・鍵は［外す］と同じ k790（見出し|品名）。calc() は数えるだけで、二重に数えない（別途は0円、一式は元の金額の代わり）
     ・手間で「人工」の単位の物は、人工の小数を聞かず「1日で何m」「1坪に何日」で聞いて、割り算はアプリがやる */
  var F7 = { box: null, skip: {}, cur: "" };
  function kariOf(x){ return !!(x && x.r && !x.off && !x.bt && (x.r.miss || (x.r.avg && !x.r.note))); }
  function fillList(){
    var C = null; try { C = calc(); } catch(e){ return []; }
    if (!C || !C.rows) return [];
    return rowsOf(C).rows.filter(kariOf).sort(function(a, b){ return (b.r.cost || 0) - (a.r.cost || 0); });
  }
  function fillShut(){ if (F7.box){ F7.box.remove(); F7.box = null; } var ix = document.getElementById("e7idx"); if (ix) ix.style.display = "flex"; }   /* CAD-1212："" に戻すと縦並びが崩れて、開き直した後の目次が上に寄っていた */
  function fillOpen(k){
    var v = frame(); fillShut(); F7.skip = {}; F7.cur = k || "";
    var p = document.createElement("div"); p.id = "e7fill";
    var top = v.mid.offsetTop, bot = v.box.clientHeight - (v.mid.offsetTop + v.mid.offsetHeight);
    p.style.cssText = "position:absolute;left:0;right:0;top:" + top + "px;bottom:" + Math.max(0, bot) + "px;z-index:7;overflow:auto;-webkit-overflow-scrolling:touch;background:#F3EBDD;padding:12px 12px 20px";
    v.box.appendChild(p); F7.box = p; var ix = document.getElementById("e7idx"); if (ix) ix.style.display = "none";   /* 右の目次は隠す */
    p.addEventListener("click", function(e){ var t = e.target.closest && e.target.closest("[data-fa]"); if (t) fillAct(t.dataset.fa); });
    fillDraw();
  }
  function waitClosed(cb){
    var t0 = Date.now(), iv = setInterval(function(){
      var pd = document.getElementById("pad"), md = document.getElementById("modal");
      if (!((pd && !pd.hidden) || (md && !md.hidden)) || Date.now() - t0 > 600000){ clearInterval(iv); cb(); }
    }, 250);
  }
  function fillDraw(){
    if (!F7.box) return;
    var L = fillList(), rest = L.filter(function(x){ return !F7.skip[x.k790]; }), sk = L.length - rest.length;
    var x = (F7.cur && rest.filter(function(y){ return y.k790 === F7.cur; })[0]) || rest[0]; F7.cur = x ? x.k790 : ""; F7.x = x;
    var BT = "display:block;width:100%;min-height:52px;padding:6px 14px;border-radius:10px;border:1px solid #AB9479;background:#FFFAF0;font:inherit;font-size:16px;font-weight:800;color:#382E24;text-align:left";
    var h = '<div style="display:flex;align-items:center;gap:8px"><b style="flex:1;font-size:16px">仮の値段を埋める</b><span style="font-size:13px;font-weight:700;color:#6B5B45">あと' + rest.length + '件</span><button type="button" class="e7chip" data-fa="x">とじる</button></div>';
    if (!x){
      h += '<div class="e7card" style="margin-top:12px;padding:22px 14px;text-align:center"><div style="font-size:17px;font-weight:800">' + (sk ? "あとは「あとで」にした " + sk + "件です" : "仮の値段はもうありません") + "</div></div>"
        + '<div style="display:flex;flex-direction:column;gap:8px;margin-top:12px">' + (sk ? '<button type="button" style="' + BT + '" data-fa="again">「あとで」の物をもう一度見る</button>' : "") + '<button type="button" style="' + BT + ';text-align:center" data-fa="x">見積に戻る</button></div>';
      F7.box.innerHTML = h; return;
    }
    var r = x.r, f = r.fix || {}, own = !!(r.fix && f.kind !== "sash" && f.kind !== "shokei" && f.kind !== "kotsu");
    h += '<div class="e7card" style="margin-top:12px;padding:14px">'
      + '<div style="font-size:12.5px;color:#6B5B45;font-weight:700">' + esc(CATS[x.cat] || "") + (x.place ? "・" + esc(x.place) : "") + "</div>"
      + '<div style="font-size:19px;font-weight:800;margin-top:2px;line-height:1.35">' + esc(x.name) + "</div>"
      + (r.qty ? '<div style="margin-top:6px;font-size:14px">この家の数量：<b style="font-size:16px">' + esc(r.qty) + (r.unit ? " " + esc(r.unit) : "") + "</b></div>" : "")
      + (r.spec ? '<div style="margin-top:4px;font-size:12.5px;color:#6B5B45;word-break:break-all">' + esc(r.spec) + "</div>" : "")
      + '<div style="margin-top:10px;font-size:14px">今の仮（原価）：<b style="font-size:21px">' + fm(r.cost) + '</b>円</div>' + (x.c > (+r.cost || 0) + 1 ? '<div style="font-size:12px;color:#6B5B45;margin-top:2px">見積の一覧では利益込みで ' + fm(x.c) + '円</div>' : "") + '</div>'   /* CAD-1008：原価と一覧の金額が違って見えるので、両方出す */
      + '<div style="display:flex;flex-direction:column;gap:8px;margin-top:12px">'
      + (own ? '<button type="button" style="' + BT + '" data-fa="own">' + (f.kind === "wcat1212" ? "商品を選び直す" : "自分の単価を入れる") + '</button>' : "")
      + (zk1213(x) ? '<button type="button" style="' + BT + '" data-fa="zk">カタログの商品から選ぶ</button>' : "")
      + '<button type="button" style="' + BT + '" data-fa="gyo">業者さんの金額<small style="display:block;font-size:12px;font-weight:600;color:#6B5B45">この現場だけ・一式</small></button>'
      + '<button type="button" style="' + BT + '" data-fa="bt">別途にする<small style="display:block;font-size:12px;font-weight:600;color:#6B5B45">合計から外して、見積書に「別途工事」</small></button>'
      + '<button type="button" style="' + BT + ';background:transparent;border-style:dashed;color:#6B5B45" data-fa="later">あとで</button></div>';
    F7.box.innerHTML = h; F7.box.scrollTop = 0;
  }
  function workPad(key, after){   /* 手間の単価。人工の単位は「1日で何m」「1坪に何日」で聞く */
    var w = (typeof WORK !== "undefined" ? WORK : []).filter(function(y){ return y[0] === key; })[0]; if (!w) return false;
    var u = String(w[2]), m = u.match(/^人工\/(.+)$/), cur = +PR.work[key] || 0;
    var put = function(val){ PR.work[key] = val > 0 ? val : 0; PR.myw = PR.myw || {}; if (val > 0) PR.myw[key] = 1; else delete PR.myw[key]; try { saveP(); } catch(e){} };
    if (m && m[1] === "坪") openPad({ title: w[1], sub: "大工1人で、1坪に何日かかりますか", unit: "日/坪", value: cur || "", done: function(v){ put(+v || 0); } });
    else if (m) openPad({ title: w[1], sub: "大工1人で、1日に何" + m[1] + "できますか", unit: m[1] + "/日", value: cur > 0 ? Math.round(1 / cur * 10) / 10 : "", done: function(v){ put(v > 0 ? 1 / v : 0); } });
    else openPad({ title: w[1], sub: "原価の単価", unit: u, value: cur || "", done: function(v){ put(+v || 0); } });
    waitClosed(after); return true;
  }
  function fillAct(a){
    var x = F7.x, k = x && x.k790, again = function(){ fillDraw(); };
    if (a === "x"){ fillShut(); draw(); return; }
    if (a === "again"){ F7.skip = {}; F7.cur = ""; fillDraw(); return; }
    if (!x) return;
    if (a === "zk"){ ZOU935.open(zk1213(x), again); return; }   /* CAD-1213 */
    if (a === "later"){ F7.skip[k] = 1; F7.cur = ""; fillDraw(); return; }
    if (a === "bt"){ var o = S.betsu1000 = (S.betsu1000 && typeof S.betsu1000 === "object") ? S.betsu1000 : {}; o[k] = 1; try { save(); } catch(e){} try { toast("「" + x.name + "」を別途にしました"); } catch(e){} F7.cur = ""; fillDraw(); return; }
    if (a === "gyo"){
      openPad({ title: "業者さんの金額", sub: x.name + "（この現場だけ・一式・原価）", unit: "円", value: "", done: function(v){ if (v > 0){ var g = S.gyo1000 = (S.gyo1000 && typeof S.gyo1000 === "object") ? S.gyo1000 : {}; g[k] = +v; try { save(); } catch(e){} } } });
      waitClosed(again); return;
    }
    if (a === "own"){
      var f = x.r.fix || {};
      if (window.TE1004){ var tk = f.kind === "daikuBase391" ? "daikuTsubo" : f.kind === "work" ? f.key : ""; if (tk && TE1004.has(tk) && TE1004.ask(tk, again, tk === "daikuTsubo" && V && V.C && V.C.nobeT > 0 ? { tsubo: V.C.nobeT } : null)) return; }   /* CAD-1005：押して選ぶ（1日でどれだけ） */
      if ((f.kind === "work" || f.kind === "ninku") && workPad(f.kind === "ninku" ? "ninku" : f.key, again)) return;
      try { fixRow(x.r); } catch(e){ try { toast("単価の画面を開けませんでした"); } catch(y){} return; }
      waitClosed(again);
    }
  }
  /* CAD-1213：カタログの商品から選べる行（窓枠・階段・上り框・玄関巾木・巾木・見切り・回り縁）。それ以外は "" */
  function zk1213(x){ if (!x || x.gone || !window.ZOU935) return ""; var r = x.r || {}, n = String(r.name || ""); if (r.zk) return r.zk;
    var k = /取付手間|加工|撤去/.test(n) ? "" : /^上り框/.test(n) ? "kamachi" : /^玄関巾木/.test(n) ? "genkanHaba" : /^(幅木|巾木)/.test(n) ? "habaki" : /^見切り材/.test(n) ? "mikiri" : /^回り縁/.test(n) ? "mawaribuchi" : ""; return k && ZOU935.has(k) ? k : ""; }
  /* 見積の行の中のボタン（この行を埋める・別途） */
  function rowAct(e){
    var t = e.target && e.target.closest && e.target.closest("[data-e7act]"); if (!t) return;
    e.stopPropagation(); e.preventDefault();
    var k = t.getAttribute("data-k"), a = t.dataset.e7act, y = V.mid.scrollTop;
    if (a === "fill"){ fillOpen(k); return; }
    if (a === "zk"){ ZOU935.open(k, function(){ back7(y); }); return; }   /* CAD-1213 */
    if (a === "bt1" || a === "bt0"){ var o = S.betsu1000 = (S.betsu1000 && typeof S.betsu1000 === "object") ? S.betsu1000 : {}; if (a === "bt1") o[k] = 1; else delete o[k]; }
    if (a === "gy0" && S.gyo1000) delete S.gyo1000[k];
    try { save(); } catch(x){} back7(y);
  }
  function back7(y){ draw(); V.mid.scrollTop = y; try { V.mid.dispatchEvent(new Event("scroll")); } catch(x){} }   /* CAD-1213：描き直した後も、右の見出しの青い印を今の所に合わせる（一番上の「仮設」に戻っていた） */
  function frame(){
    if (V) return V;
    css();
    var box = document.createElement("div"); box.id = "est721";
    box.style.cssText = "position:fixed;inset:0;z-index:2147483050;display:none;flex-direction:column;background:#F3EBDD;color:#382E24;font-size:14px;line-height:1.45";
    var top = document.createElement("div"); top.style.cssText = "padding:calc(env(safe-area-inset-top,0px) + 8px) 12px 8px;background:#3D2C1C;color:#F7EEDD;font-size:13px;font-weight:700;letter-spacing:.05em";
    top.dataset.ttl1107 = "見積"; top.textContent = ((typeof mode1107 === "function") ? mode1107()[1] : "見積即答CAD") + "　見積";   /* CAD-1109：題は現場の種類 */
    var mid = document.createElement("div"); mid.style.cssText = "flex:1;min-height:0;overflow:auto;-webkit-overflow-scrolling:touch;padding:10px 10px 16px";
    var bot = document.createElement("div"); bot.style.cssText = "display:flex;gap:8px;align-items:center;padding:6px 8px calc(env(safe-area-inset-bottom,0px) + 6px);background:#43301d;border-top:1px solid #2a1d12";
    var B = "flex:0 0 auto;min-height:44px;padding:0 14px;border-radius:6px;border:1px solid #AB9479;background:#FFFAF0;font:inherit;font-size:14px;font-weight:800;color:#382E24";
    var b1 = document.createElement("button"); b1.type = "button"; b1.textContent = "◀ 図面"; b1.style.cssText = B; b1.onclick = close;
    var sp = document.createElement("span"); sp.style.flex = "1";
    var b2 = document.createElement("button"); b2.type = "button"; b2.textContent = "見積書・細かい設定"; b2.style.cssText = B; b2.onclick = function(){ close(); try { HUB720.oldMitsu(); } catch(e){} };
    var b3 = document.createElement("button"); b3.type = "button"; b3.innerHTML = '<span aria-hidden="true" style="font-size:16px">&#x2B06;&#xFE0E;</span> 共有'; b3.style.cssText = B; b3.onclick = share790;   /* CAD-790：iPhone の共有 */
    bot.appendChild(b1); bot.appendChild(sp); bot.appendChild(b3); bot.appendChild(b2);
    box.appendChild(top); box.appendChild(mid); box.appendChild(bot); document.body.appendChild(box);
    mid.addEventListener("click", rowAct, true);
    V = { box: box, mid: mid }; return V;
  }
  /* calc() の行 → 表示の行（工事・場所・金額・覚えるための名前） */
  function rowsOf(C){
    var out = [], notes = [], src = "", seen = {};
    (C.rows || []).forEach(function(r, i){
      if (r.grp != null && r.grp !== ""){ src = String(r.grp).replace(/^■\s*/, "").replace(/　(小計|原価).*$/, "").trim(); return; }
      if ((r.hide && !r.off790) || !r.name) return;
      if (src === "ご注意"){ notes.push(r); return; }
      var trade = /の工事$/.test(src), nm = String(r.name), gi = Object.prototype.hasOwnProperty.call(GSRC, src) ? GSRC[src] : -1;
      if (gi < 0){ for (var k = 0; k < RULES.length; k++){ var R = RULES[k]; if (R[1].test(nm) && !(R[2] && R[2].test(nm))){ gi = R[0]; break; } } }
      if (gi < 0) gi = 21;
      var place = (!src || trade || GEN[src]) ? "" : src, key = place + "|" + nm;
      if (seen[key]){ seen[key]++; key += "#" + seen[key]; } else seen[key] = 1;
      out.push({ r: r, i: i, cat: gi, place: place, key: key, name: nm, c: (+r.cost || 0) * (+r.mk || 1), off: !!r.off790, k790: r.k790 || "", bt: !!r.betsu1000, gy: !!r.gyo1000, c0: r.off790 ? (+r.cost790 || 0) / (1 - ((+S.margin || 0) / 100)) : 0 });
    });
    return { rows: out, notes: notes };
  }
  /* 行ごとの「変わった時刻」と、前に見た時の控え（S.est776。現場の保存と同じ所に入る） */
  function st(){ if (!S.est776 || typeof S.est776 !== "object") S.est776 = {}; var o = S.est776; if (!o.t) o.t = {}; if (!o.a) o.a = {}; return o; }
  function persist(){ try { LSs("zochiku-p-" + PJ.cur, S); } catch(e){} }
  function stamp(rows){
    var first = !S.est776 || !S.est776.a, o = st(), now = Date.now(), seen = {}, ch = false;
    rows.forEach(function(x){ seen[x.key] = 1; var a = Math.round(x.c); if (!Object.prototype.hasOwnProperty.call(o.a, x.key)){ o.a[x.key] = a; o.t[x.key] = first ? 0 : now; ch = true; } else if (o.a[x.key] !== a){ o.a[x.key] = a; o.t[x.key] = now; ch = true; } });
    Object.keys(o.a).forEach(function(k){ if (!seen[k]){ delete o.a[k]; delete o.t[k]; ch = true; } });
    return ch;
  }
  var tm = 0, busy = false;
  function tick(){   /* 保存のたびに呼ばれる（1.2秒まとめて）。見積の行の増減を見て、変わった時刻を付ける */
    if (busy) return; clearTimeout(tm);
    tm = setTimeout(function(){ busy = true; try { if (typeof S === "undefined" || !S || !S.edges || !S.edges.length) return; var C = calc(); if (!C || !C.rows) return; if (stamp(rowsOf(C).rows)) persist(); } catch(e){} finally { busy = false; } }, 1200);
  }
  try { HB.__est776Tick = tick; } catch(e){}
  function lastSnap(){ var o = S.est776; return (o && o.last && o.last.rows) ? o.last : null; }
  /* CAD-956：契約の控え（現場の保存と同じ所 S.est776.kei） */
  function keiSet(){
    if (!V || !V.C || !V.R) return; var o = st(), had = !!o.kei;
    var go = function(){ var m = {}; V.R.forEach(function(x){ m[x.key] = Math.round(x.c); }); o.kei = { t: Date.now(), total: Math.round(V.C.mitsu), rows: m }; persist(); try { save(); } catch(e){} try { toast("今の見積を契約の控えにしました（" + fm(V.C.mitsu * 1.1) + "円・税込）"); } catch(e){} fil = "all"; draw(); };
    if (!had){ go(); return; }
    var md = document.getElementById("modal"), mb = document.getElementById("mbox"); if (!md || !mb){ go(); return; }
    mb.innerHTML = "<h3>控え直しますか？</h3><p style='font-size:14px;line-height:1.6'>今の契約の控え（" + esc(when(o.kei.t)) + "・" + fm(o.kei.total * 1.1) + "円）を、今の見積に置き換えます。変更契約をした時に使います。</p><div style='display:flex;gap:8px;margin-top:10px'><button type='button' id='kei956no' class='btn' style='flex:1;min-height:48px'>やめる</button><button type='button' id='kei956ok' class='btn' style='flex:1;min-height:48px'>控え直す</button></div>";
    md.hidden = false; document.getElementById("kei956no").onclick = function(){ md.hidden = true; }; document.getElementById("kei956ok").onclick = function(){ md.hidden = true; go(); };
  }
  function keiText(){
    if (!V || !V.K) return; var K = V.K, rows = V.R.filter(function(x){ return Math.abs(x.dk) >= 1; }).concat(V.goneK), tot = 0;
    var t = "【追加・変更のお見積り】\n" + (S.genba ? S.genba + "\n" : "") + "ご契約時（" + when(K.t) + "）からの変更です。\n\n";
    rows.forEach(function(x){ var d = x.dk; tot += d; t += "・" + (x.place ? x.place + " " : "") + x.name + (x.gone ? "（取りやめ）" : x.nwk ? "（追加）" : "") + "　" + (d >= 0 ? "＋" : "−") + fm(Math.abs(d)) + "円\n"; });
    var rs = (Math.round(V.C.mitsu) - K.total) - tot; if (Math.abs(rs) >= 1){ t += "・端数の調整　" + (rs >= 0 ? "＋" : "−") + fm(Math.abs(rs)) + "円\n"; tot += rs; }   /* 合計を見積の金額とそろえる */
    t += "\n変更の合計（税抜）　" + (tot >= 0 ? "＋" : "−") + fm(Math.abs(tot)) + "円\n消費税　" + (tot >= 0 ? "＋" : "−") + fm(Math.abs(Math.round(tot * 0.1))) + "円\n変更の合計（税込）　" + (tot >= 0 ? "＋" : "−") + fm(Math.abs(Math.round(tot * 1.1))) + "円\n\nご契約金額（税込）　" + fm(K.total * 1.1) + "円\n変更後の金額（税込）　" + fm(Math.round((K.total + tot) * 1.1)) + "円";
    var ok = function(){ try { toast("お客さんに送る文をコピーしました。LINEに貼ってください"); } catch(e){} };
    try { navigator.clipboard.writeText(t).then(ok, function(){ prompt("コピーしてください", t); }); } catch(e){ prompt("コピーしてください", t); }
  }
  function keep(){ if (!V || !V.C || !V.R) return; var o = st(), m = {}; V.R.forEach(function(x){ m[x.key] = Math.round(x.c); }); o.last = { t: Date.now(), total: Math.round(V.C.mitsu), rows: m }; persist(); }
  function draw(){
    var v = frame(), C = null;
    try { C = calc(); } catch(e){ v.mid.innerHTML = '<div style="padding:30px 10px;text-align:center;font-weight:700">見積を出せませんでした。外形と寸法を確かめてください。</div>'; return; }
    if (!C || !C.rows || !(C.genka > 0)){ v.mid.innerHTML = '<div style="padding:30px 10px;text-align:center;font-weight:700">まだ見積がありません。図面で外形を描いてください。</div>'; V.C = null; return; }
    var RR = rowsOf(C), R = RR.rows, L = lastSnap(), tax = Math.round(C.mitsu * 0.1);
    if (stamp(R)) persist();
    var o = st();
    R.forEach(function(x){ x.t = o.t[x.key] || 0; x.d = L ? Math.round(x.c) - (L.rows[x.key] || 0) : 0; x.nw = !!(L && !Object.prototype.hasOwnProperty.call(L.rows, x.key) && Math.round(x.c)); x.kari = !!(x.r.miss || (x.r.avg && !x.r.note)); });
    var now = {}; R.forEach(function(x){ now[x.key] = 1; });
    var gone = L ? Object.keys(L.rows).filter(function(k){ return !now[k] && L.rows[k]; }).map(function(k){ var p = k.indexOf("|"), nm = k.slice(p + 1).replace(/#\d+$/, ""); return { gone: true, key: k, name: nm, place: k.slice(0, p), c: 0, d: -L.rows[k], cat: -1, r: {} }; }) : [];
    /* CAD-956（翔伍 12/07「全部やろう」：追加・変更の見積）：契約した時の見積の控え S.est776.kei＝{t, total, rows}。そこからの増減（x.dk）となくなった行（goneK） */
    var K = o.kei && o.kei.rows ? o.kei : null;
    R.forEach(function(x){ x.dk = K ? Math.round(x.c) - (K.rows[x.key] || 0) : 0; x.nwk = !!(K && !Object.prototype.hasOwnProperty.call(K.rows, x.key) && Math.round(x.c)); });
    var goneK = K ? Object.keys(K.rows).filter(function(k){ return !now[k] && K.rows[k]; }).map(function(k){ var p = k.indexOf("|"), nm = k.slice(p + 1).replace(/#\d+$/, ""); return { gone: true, key: k, name: nm, place: k.slice(0, p), c: 0, d: -K.rows[k], dk: -K.rows[k], cat: -1, r: {} }; }) : [];
    V.K = K; V.goneK = goneK;
    V.C = C; V.R = R; V.L = L; V.gone = gone; V.notes = RR.notes;
    var miss = R.filter(function(x){ return x.kari; }).length, kC = 0, aC = 0; R.forEach(function(x){ aC += x.c; if (x.kari) kC += x.c; });
    var pct = aC > 0 ? kC / aC * 100 : 0, pctS = pct < 1 ? "1%未満" : Math.round(pct) + "%";
    var h = '<div class="e7card" style="padding:12px 14px;background:#3D2C1C;border-color:#2a1d12;color:#F7EEDD">'
      + '<div style="font-size:12px;font-weight:700;opacity:.85">見積金額（税込）</div>'
      + '<div style="font-size:30px;font-weight:800;letter-spacing:.01em;margin-top:2px">' + fm(C.mitsu + tax) + '<small style="font-size:15px;margin-left:2px">円</small></div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-top:8px">'
      + [["税抜", C.mitsu], ["原価", C.genkaReal || C.genka], ["利益", C.mitsu - (C.genkaReal || C.genka)]].map(function(x){ return '<div style="padding:5px 8px;border-radius:6px;background:rgba(255,250,240,.12)"><div style="font-size:11px;opacity:.85">' + x[0] + '</div><div style="font-size:14px;font-weight:800">' + fm(x[1]) + "</div></div>"; }).join("")
      + "</div>" + (window.MK815 ? MK815.estRow() : "") + (miss ? '<button type="button" data-e7fill="1" style="display:flex;width:100%;margin-top:8px;align-items:center;gap:8px;min-height:44px;padding:0 12px;border-radius:8px;border:1px solid #F3C77A;background:rgba(243,199,122,.14);font:inherit;font-size:14px;font-weight:800;color:#F3C77A"><span style="flex:1;text-align:left">仮の値段が あと' + miss + '件（合計の' + pctS + '）</span><span>埋める ▶</span></button>' : "") + "</div>";
    /* CAD-956：契約の控え。無ければ［この見積で契約の控えを残す］、あれば「契約から 追加・変更」 */
    if (K){
      var dK = Math.round(C.mitsu) - K.total, nK = R.filter(function(x){ return Math.abs(x.dk) >= 1; }).length + goneK.length;
      h += '<div class="e7card" style="margin-top:8px;padding:10px 12px;background:#F3F6FB;border-color:#2563B0">'
        + '<div style="display:flex;gap:10px;align-items:center"><div style="flex:1;min-width:0"><div style="font-size:12px;color:#33507A;font-weight:700">契約（' + esc(when(K.t)) + '・' + fm(K.total * 1.1) + '円）から 追加・変更</div>'
        + '<div style="font-size:17px;font-weight:800;color:' + (dK > 0 ? "#B45309" : dK < 0 ? "#047857" : "#18202A") + '">' + (Math.abs(dK) < 1 ? "なし" : (dK >= 0 ? "＋" : "−") + fm(Math.abs(dK * 1.1)) + '円<small style="font-size:11px;color:#6B5B45;margin-left:4px">税込・' + nK + "行</small>") + "</div></div>"
        + (nK ? '<button type="button" data-e7kei="1" class="e7chip chg">追加・変更を見る</button>' : "") + "</div>"
        + '<div style="display:flex;gap:6px;margin-top:8px">' + (nK ? '<button type="button" data-e7keitx="1" class="e7chip" style="flex:1">お客さんに送る文をコピー</button>' : "") + '<button type="button" data-e7keiset="1" class="e7chip" style="flex:1">今の見積で控え直す</button></div></div>';
    } else h += '<div class="e7card" style="margin-top:8px;padding:8px 12px;display:flex;gap:8px;align-items:center"><div style="flex:1;font-size:12px;color:#6B5B45;font-weight:700">契約したら、この見積を控えておくと、あとの追加・変更が「＋いくら」で出せます</div><button type="button" data-e7keiset="1" class="e7chip">契約の控えを残す</button></div>';
    if (L){
      var dt = Math.round(C.mitsu) - L.total, nch = R.filter(function(x){ return Math.abs(x.d) >= 1; }).length + gone.length;
      if (Math.abs(dt) >= 1 || nch){
        var up = dt > 0, col = up ? "#B45309" : "#047857";
        h += '<div class="e7card" style="margin-top:8px;padding:10px 12px;display:flex;gap:10px;align-items:center;background:' + (up ? "#FFF4E5" : "#EAF6EF") + '">'
          + '<div style="flex:1;min-width:0"><div style="font-size:12px;color:#6B5B45;font-weight:700">前に見た時（' + esc(when(L.t)) + '）から</div>'
          + '<div style="font-size:17px;font-weight:800;color:' + col + '">' + (dt >= 0 ? "＋" : "−") + fm(Math.abs(dt * 1.1)) + '円<small style="font-size:11px;color:#6B5B45;margin-left:4px">税込・' + nch + "行</small></div></div>"
          + '<button type="button" data-e7chg="1" class="e7chip chg">変わった所を見る</button></div>';
      } else h += '<div style="margin:8px 4px 0;font-size:12px;color:#6B5B45;font-weight:700">前に見た時（' + esc(when(L.t)) + '）から変わっていません</div>';
    }
    if (RR.notes.length){
      h += '<div class="e7card" style="margin-top:8px;padding:8px 12px"><button type="button" data-e7note="1" style="border:0;background:none;padding:0;font:inherit;font-weight:800;color:#6B5B45;width:100%;text-align:left">ご注意（' + RR.notes.length + '）' + (noteOpen ? "▲" : "▼") + "</button>"
        + (noteOpen ? RR.notes.map(function(r){ return '<div style="font-size:12.5px;margin-top:6px"><b>' + esc(r.name) + '</b><div style="color:#6B5B45">' + esc(r.spec || "") + "</div></div>"; }).join("") : "") + "</div>";
    }
    if (window.TR1037) h += '<button type="button" data-e7trade="1" class="e7chip" style="display:block;width:100%;margin-top:8px;min-height:44px;font-size:14px">👷 職人さんに送る（職種ごとの拾い出し・金額なし）</button>';   /* CAD-1036 */
    if (window.HJ1041 && S.mode !== "zo") h += '<button type="button" data-e7hj="1" class="e7chip" style="display:block;width:100%;margin-top:6px;min-height:44px;font-size:14px">💴 使えそうな補助金（要確認）</button>';   /* CAD-1040 */
    if (window.PL1040) h += '<button type="button" data-e7plan="1" class="e7chip" style="display:block;width:100%;margin-top:6px;min-height:44px;font-size:14px">🎋 3案で比べる（松・竹・梅）' + (S.plan1040 && S.plan1040.take ? "　※今は竹以外の案" : "") + '</button>';   /* CAD-1039 */
    if (window.MT1045){ var bg45 = MT1045.budget(); h += '<div style="display:flex;gap:6px;margin-top:6px"><button type="button" data-e7mt="list" class="e7chip" style="flex:1;min-height:44px;font-size:14px">📋 決まった事・まだの事</button><button type="button" data-e7mt="bud" class="e7chip" style="flex:0 0 auto;min-height:44px;font-size:14px">💰 ' + (bg45 ? "予算 " + Math.round(bg45 / 10000) + "万" : "予算") + '</button></div>' + (bg45 ? '<div class="e7card" style="margin-top:6px;padding:6px 12px 8px">' + MT1045.bar(null, null) + '</div>' : ""); }   /* CAD-1045：打ち合わせの一覧・予算 */
    h += '<div class="e7c" id="e7c"></div><div class="e7list" id="e7list"></div>'
      + '<p style="font-size:11.5px;color:#6B5B45;margin:10px 2px 0">● は単価が「仮」（全国の目安）の行。上の［埋める］で1件ずつ入れられます。</p>';
    v.mid.innerHTML = h;
    var b = v.mid.querySelector("[data-e7chg]"); if (b) b.onclick = function(){ fil = "chg"; ctl(); list(); };
    var bf = v.mid.querySelector("[data-e7fill]"); if (bf) bf.onclick = function(){ fillOpen(); };
    var bk = v.mid.querySelector("[data-e7kei]"); if (bk) bk.onclick = function(){ fil = "kei"; ctl(); list(); };
    [].forEach.call(v.mid.querySelectorAll("[data-e7keiset]"), function(bs){ bs.onclick = function(){ keiSet(); }; });
    var bt = v.mid.querySelector("[data-e7keitx]"); if (bt) bt.onclick = function(){ keiText(); };
    var btr = v.mid.querySelector("[data-e7trade]"); if (btr) btr.onclick = function(){ try { TR1037.open(); } catch(e){} };
    var bhj = v.mid.querySelector("[data-e7hj]"); if (bhj) bhj.onclick = function(){ try { HJ1041.open(); } catch(e){} };
    var bpl = v.mid.querySelector("[data-e7plan]"); if (bpl) bpl.onclick = function(){ try { PL1040.open(); } catch(e){} };
    var n = v.mid.querySelector("[data-e7note]"); if (n) n.onclick = function(){ noteOpen = !noteOpen; var y = v.mid.scrollTop; draw(); v.mid.scrollTop = y; };
    if (fil === "chg" && !L) fil = "all";
    if (fil === "kei" && !K) fil = "all";
    ctl(); list();
  }
  /* 検索・工事ボタン・並び（打つたびに計算し直さない） */
  function ctl(){
    var c = document.getElementById("e7c"); if (!c || !V.R) return;
    var used = {}; V.R.forEach(function(x){ used[x.cat] = 1; });
    var nch = V.L ? V.R.filter(function(x){ return Math.abs(x.d) >= 1; }).length + V.gone.length : 0;
    var nK2 = V.K ? V.R.filter(function(x){ return Math.abs(x.dk) >= 1; }).length + (V.goneK || []).length : 0;   /* CAD-956 */
    var chips = '<button type="button" class="e7chip' + (fil === "all" ? " on" : "") + '" data-f="all">すべて</button>'
      + (nch ? '<button type="button" class="e7chip chg' + (fil === "chg" ? " on" : "") + '" data-f="chg">変わった所 ' + nch + "</button>" : "")
      + (V.K && nK2 ? '<button type="button" class="e7chip chg' + (fil === "kei" ? " on" : "") + '" data-f="kei">契約から ' + nK2 + "</button>" : "")
      + CATS.map(function(nm, i){ return used[i] ? '<button type="button" class="e7chip' + (fil === String(i) ? " on" : "") + '" data-f="' + i + '">' + esc(nm) + "</button>" : ""; }).join("");
    if (!c.firstChild){
      c.innerHTML = '<div class="e7s"><span aria-hidden="true" style="color:#6B5B45">&#128269;</span><input type="text" id="e7q" autocomplete="off" placeholder="トイレ、基礎、サッシ、品番…" aria-label="見積の中を探す" enterkeyhint="search"><button type="button" id="e7x" aria-label="検索を消す" style="border:0;background:none;font-size:18px;color:#6B5B45;display:none">×</button></div>'
        + '<div class="e7bar" id="e7bar"></div>'
        + '<div class="e7seg"><button type="button" data-m="koji">工事順</button><button type="button" data-m="new">新しく足した順</button></div>'
        + '<div id="e7sum" style="font-size:12px;font-weight:700;color:#6B5B45;margin-top:6px;display:none"></div>';
      var qi = document.getElementById("e7q"), x = document.getElementById("e7x");
      qi.value = q; x.style.display = q ? "" : "none";
      qi.oninput = function(){ q = qi.value.trim(); x.style.display = q ? "" : "none"; list(); };
      x.onclick = function(){ qi.value = ""; q = ""; x.style.display = "none"; list(); };
      [].forEach.call(c.querySelectorAll("[data-m]"), function(bt){ bt.onclick = function(){ mode = bt.dataset.m; ctl(); list(); }; });
    }
    var bar = document.getElementById("e7bar"), sl = bar.scrollLeft; bar.innerHTML = chips; bar.scrollLeft = sl;
    [].forEach.call(bar.querySelectorAll("[data-f]"), function(bt){ bt.onclick = function(){ fil = bt.dataset.f; ctl(); list(); }; });
    [].forEach.call(c.querySelectorAll("[data-m]"), function(bt){ bt.classList.toggle("on", bt.dataset.m === mode); });
  }
  function hit(x){ if (!q) return true; return ((CATS[x.cat] || "") + " " + x.name + " " + (x.r.spec || "") + " " + x.place).indexOf(q) >= 0; }
  function rowHtml(x, j, showCat){
    var badge = x.bt ? '<span class="e7dn" style="color:#6B5B45">別途</span>' : x.off ? '<span class="e7dn" style="color:#9A3412">外し中</span>' : x.gone ? '<span class="e7dn">なくなった</span>' : x.nw ? '<span class="e7up">新</span>' : x.d >= 1 ? '<span class="e7up">＋' + fm(x.d) + "</span>" : x.d <= -1 ? '<span class="e7dn">−' + fm(-x.d) + "</span>" : "";
    var tags = (x.gy ? '<span class="e7tag">業者さん一式</span>' : "") + (x.place ? '<span class="e7tag">' + esc(x.place) + "</span>" : "") + (showCat && CATS[x.cat] ? '<span class="e7tag">' + esc(CATS[x.cat]) + "</span>" : "") + (mode === "new" && x.t ? '<span class="e7tag">' + esc(when(x.t)) + "</span>" : "");
    var zero = !x.gone && !Math.round(x.c);
    return '<div class="e7r' + (zero ? " e7zero" : "") + (x.gone ? " e7gone" : "") + '" data-j="' + j + '"><div class="e7a"><span class="e7n">' + (x.kari ? '<span style="color:#B45309">● </span>' : "") + hl(x.name, q) + "</span>" + badge + "<b>" + (x.off ? '<s style="color:#9C8F7C;font-weight:600">' + fm(x.c0) + "</s>" : zero || x.gone ? "" : fm(x.c)) + "</b></div>"
      + ((tags || x.r.spec) ? '<div class="e7b">' + tags + hl(x.r.spec || "", q) + "</div>" : "") + "</div>";
  }
  function detail(x){
    var r = x.r || {}, L = V.L, a = [];
    if (x.gone){ a.push((fil === "kei" ? "契約の時は" : "前に見た時は") + "あった行です（" + fm(-x.d) + "円）。今の見積にはありません。"); }
    else {
      if (r.qty) a.push("数量：" + esc(r.qty) + (r.unit ? " " + esc(r.unit) : ""));
      if (r.spec) a.push("中身：" + esc(r.spec));
      a.push("見積の金額（税抜）：" + fm(x.c) + "円" + (x.kari ? "（単価は「仮」）" : ""));
      if (L) a.push("前に見た時：" + (Object.prototype.hasOwnProperty.call(L.rows, x.key) ? fm(L.rows[x.key]) + "円" : "なかった行"));
      if (V.K) a.push("契約の時：" + (Object.prototype.hasOwnProperty.call(V.K.rows, x.key) ? fm(V.K.rows[x.key]) + "円" : "なかった行（追加）"));   /* CAD-956 */
      if (x.t) a.push("最後に増えた・変わった時：" + esc(when(x.t)));
      if (r.note) a.push(esc(r.note));
      var z13 = zk1213(x); if (z13) a.push('<span style="display:flex;margin-top:6px"><button type="button" class="e7chip" data-e7act="zk" data-k="' + z13 + '">カタログの商品から選ぶ</button></span>');   /* CAD-1213 */
      if (x.k790){   /* CAD-1002：この行を埋める／別途 */
        var kk = esc(x.k790), B7 = function(act, t){ return '<button type="button" class="e7chip" data-e7act="' + act + '" data-k="' + kk + '">' + t + "</button>"; };
        a.push('<span style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">' + (x.kari ? B7("fill", "この行を埋める") : "") + (x.bt ? B7("bt0", "別途をやめる") : x.off ? "" : B7("bt1", "別途にする")) + (x.gy ? B7("gy0", "業者さんの金額をやめる") : "") + "</span>");
      }
    }
    return '<div class="e7d">' + a.join("<br>") + "</div>";
  }
  function list(){
    var el = document.getElementById("e7list"); if (!el || !V.R) return;
    V.R.forEach(function(x){ if (x.d0 !== undefined){ x.d = x.d0; x.nw = x.nw0; delete x.d0; delete x.nw0; } });   /* CAD-956：契約からの表示を元に戻す */
    if (fil === "kei" && V.K){ V.R.forEach(function(x){ x.d0 = x.d; x.nw0 = x.nw; x.d = x.dk; x.nw = x.nwk; }); }
    var R = V.R.filter(function(x){ return (fil === "all" || (fil === "chg" ? Math.abs(x.d) >= 1 : fil === "kei" ? Math.abs(x.dk) >= 1 : String(x.cat) === fil)) && hit(x); });
    if (fil === "chg") R = R.concat(V.gone.filter(hit));
    if (fil === "kei") R = R.concat((V.goneK || []).filter(hit));
    var h = "", all = V.R.concat(V.gone, V.goneK || []), idx = function(x){ return all.indexOf(x); };
    if (!R.length){ h = '<div class="e7card" style="padding:20px;text-align:center;font-weight:700;margin-top:8px">' + (q ? "「" + esc(q) + "」は見積にありません" : "この中に行はありません") + "</div>"; }
    else if (mode === "new"){
      R = R.slice().sort(function(a, b){ return (b.t || 0) - (a.t || 0) || (a.i || 0) - (b.i || 0); });
      h = '<div class="e7card" style="overflow:hidden;margin-top:8px">' + R.map(function(x){ return rowHtml(x, idx(x), true); }).join("") + "</div>";
    } else {
      CATS.forEach(function(nm, ci){
        var rs = R.filter(function(x){ return x.cat === ci; }); if (!rs.length) return;
        var sub = V.R.filter(function(x){ return x.cat === ci; }).reduce(function(s, x){ return s + x.c; }, 0);
        h += '<div class="e7h" data-c="' + ci + '"><span>' + esc(nm) + "</span><b>" + fm(sub) + "</b></div>" + rs.map(function(x){ return rowHtml(x, idx(x), false); }).join("");
      });
      var gs = R.filter(function(x){ return x.gone; });
      if (gs.length) h += '<div class="e7h"><span>なくなった行</span><b></b></div>' + gs.map(function(x){ return rowHtml(x, idx(x), false); }).join("");
    }
    el.innerHTML = h;
    var sm = document.getElementById("e7sum");
    if (sm){ var part = fil !== "all" || q; if (part){ var s = R.reduce(function(t, x){ return t + (x.gone ? 0 : x.c); }, 0); sm.textContent = "絞った分の合計（税抜）：" + fm(s) + "円・" + R.length + "行"; } sm.style.display = part ? "" : "none"; }
    var c = document.getElementById("e7c"); if (c) V.mid.style.setProperty("--e7top", c.offsetHeight + "px");
    [].forEach.call(el.querySelectorAll(".e7r"), function(rw){ rw.onclick = function(){ if (rw.dataset.sw790 === "1"){ swClose(rw); return; } var d = rw.querySelector(".e7d"); if (d){ d.remove(); return; } var x = all[+rw.dataset.j]; if (x) rw.insertAdjacentHTML("beforeend", detail(x)); }; var x0 = all[+rw.dataset.j]; if (x0 && x0.k790 && !x0.gone) swipe(rw, x0); });
    V.mid.style.overflowX = "hidden";   /* スワイプの［外す］が横にはみ出しても横に動かない（並びの箱には付けない＝見出しの止まり方が変わるため） */
    idx790(mode !== "new" && fil === "all" && !q);
  }
  /* ===== CAD-790：iPhone のメールと同じ、行を左にスワイプ→［外す］（外した行は［戻す］）。大きくスワイプしたら、そのまま外す ===== */
  function swClose(rw){ rw.style.transition = "transform .18s ease-out"; rw.style.transform = ""; rw.dataset.sw790 = ""; setTimeout(function(){ var b = rw.querySelector(".e7sw"); if (b && rw.dataset.sw790 !== "1") b.remove(); }, 200); }
  function swAct(x){
    var o = S.est790off = (S.est790off && typeof S.est790off === "object") ? S.est790off : {};
    if (x.off) delete o[x.k790]; else o[x.k790] = 1;
    try { save(); } catch(e){}
    var y = V.mid.scrollTop; draw(); V.mid.scrollTop = y;
    try { toast(x.off ? "「" + x.name + "」を見積に戻しました" : "「" + x.name + "」を見積から外しました（もう一度スワイプで戻せます）"); } catch(e){}
  }
  function swipe(rw, x){
    var t0 = null;
    rw.style.position = "relative";
    rw.addEventListener("touchstart", function(e){ if (e.touches.length !== 1) return; var t = e.touches[0]; t0 = { x: t.clientX, y: t.clientY, go: false, dx: 0, open: rw.dataset.sw790 === "1" }; }, { passive: true });
    rw.addEventListener("touchmove", function(e){
      if (!t0) return; var t = e.touches[0], dx = t.clientX - t0.x, dy = t.clientY - t0.y;
      if (!t0.go){
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.3){
          t0.go = true; rw.style.transition = "none";
          if (!rw.querySelector(".e7sw")){ var b = document.createElement("button"); b.type = "button"; b.className = "e7sw"; b.textContent = x.off ? "戻す" : "外す"; b.style.cssText = "position:absolute;top:0;bottom:0;left:100%;width:96px;border:0;color:#fff;font:inherit;font-size:15px;font-weight:800;background:" + (x.off ? "#2F80ED" : "#D93025"); b.onclick = function(ev){ ev.stopPropagation(); swAct(x); }; rw.appendChild(b); }
        } else if (Math.abs(dy) > 10){ t0 = null; return; } else return;
      }
      e.preventDefault(); var base = t0.open ? -96 : 0; t0.dx = Math.min(0, Math.max(-rw.offsetWidth * .8, base + dx)); rw.style.transform = "translateX(" + t0.dx + "px)";
    }, { passive: false });
    rw.addEventListener("touchend", function(){
      if (!t0) return; var s = t0; t0 = null; if (!s.go) return;
      rw.style.transition = "transform .18s ease-out";
      if (s.dx < -rw.offsetWidth * .55){ rw.style.transform = "translateX(-100%)"; setTimeout(function(){ swAct(x); }, 180); return; }
      if (s.dx < -50){ rw.style.transform = "translateX(-96px)"; rw.dataset.sw790 = "1"; } else swClose(rw);
    });
  }
  /* ===== CAD-790：連絡先アプリと同じ、右端の目次（工事の頭の字）。なぞるとその工事へ飛ぶ ===== */
  var SH790 = { "解体・撤去・処分": "解体", "構造材・金物": "構造", "合板・ボード": "合板", "屋根・板金・雨樋": "屋根", "サッシ・窓": "窓", "玄関・外部ドア": "玄関", "室内建具": "建具", "造作・階段": "造作", "内装仕上げ": "内装", "キッチン": "台所", "浴室・洗面": "浴室", "給排水・給湯": "給排", "空調・換気": "空調" };
  function idx790(show){
    var bx = V && V.box, ix = document.getElementById("e7idx"); if (!bx) return;
    if (!show){ if (ix) ix.remove(); V.mid.style.paddingRight = ""; return; }
    var hs = [].slice.call(V.mid.querySelectorAll(".e7h[data-c]")).filter(function(h){ var b = h.querySelector("b"), v = b ? +String(b.textContent).replace(/[^\d\-]/g, "") : 1; return v !== 0; });   /* CAD-1043（翔伍「見積もり項目がないのは出さなくていい」）：合計0円の工事は目次に出さない */
    if (hs.length < 4){ if (ix) ix.remove(); V.mid.style.paddingRight = ""; return; }
    V.mid.style.paddingRight = "36px";   /* 目次の分、金額とカードの枠が隠れないように（目次の幅 33） */
    if (!ix){
      ix = document.createElement("div"); ix.id = "e7idx"; bx.insertBefore(ix, bx.lastElementChild);   /* CAD-1212：いちばん後ろ（下のボタンの帯の後）に足すと、白い画面の色付け（最後の箱＝下の帯）が目次に付いて、カードの右端を白く隠していた */
      ix.style.cssText = "position:absolute;right:1px;z-index:5;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:4px 0;touch-action:none;user-select:none;-webkit-user-select:none";
      var go = function(cy){
        var r = ix.getBoundingClientRect(), its = ix.children; if (!its.length) return;
        var k = 0, bd = Infinity; [].forEach.call(its, function(e2, i){ var q = e2.getBoundingClientRect(), d = cy < q.top ? q.top - cy : cy > q.bottom ? cy - q.bottom : 0; if (d < bd){ bd = d; k = i; } });   /* CAD-1040：指の下の字（字は真ん中に寄せてあるので、高さの割り算だとずれていた） */
        var c = its[k].dataset.c, h = V.mid.querySelector('.e7h[data-c="' + c + '"]'); if (!h) return;
        var top = parseFloat(getComputedStyle(V.mid).getPropertyValue("--e7top")) || 120;
        V.mid.scrollTop = h.offsetTop - top - 4; cur1040(c); bub1040(h, c);
      };
      ix.addEventListener("touchstart", function(e){ e.preventDefault(); go(e.touches[0].clientY); }, { passive: false });
      ix.addEventListener("touchmove", function(e){ e.preventDefault(); go(e.touches[0].clientY); }, { passive: false });
      ix.addEventListener("touchend", function(){ bub1040(null); });
      ix.addEventListener("touchcancel", function(){ bub1040(null); });
      ix.addEventListener("pointerdown", function(e){ if (e.pointerType === "mouse"){ go(e.clientY); setTimeout(function(){ bub1040(null); }, 600); } });
    }
    if (!V.mid.dataset.ix1040){ V.mid.dataset.ix1040 = "1"; var tq = 0; V.mid.addEventListener("scroll", function(){ if (tq) return; tq = requestAnimationFrame(function(){ tq = 0; here1040(); }); }, { passive: true }); }
    /* CAD-1212：目次は、一覧の右端の空けてある帯（36px）の上から下までを使う。前は「検索の下」から始めていたので、開いた時は残りが低く、
       はみ出した字が下の［見積書・細かい設定］に重なっていた。低い画面（横向き）は字を小さく詰め、それでも入らない時は間引く（iPhone の連絡先と同じ） */
    var mr = V.mid.getBoundingClientRect(), br = bx.getBoundingClientRect(), H = mr.height - 12, one = H / hs.length, sm = one < 15.2, nth = Math.max(1, Math.ceil(10.5 * hs.length / Math.max(1, H)));
    ix.style.top = (mr.top - br.top + 6) + "px"; ix.style.bottom = (br.bottom - mr.bottom + 6) + "px"; ix.style.overflow = "hidden"; ix.style.padding = sm ? "0" : "4px 0";
    ix.innerHTML = hs.filter(function(h, i){ return i % nth === 0; }).map(function(h){ var nm = CATS[+h.dataset.c] || ""; return '<div data-c="' + h.dataset.c + '" style="flex:0 0 auto;font-size:' + (sm ? "9px;line-height:10px;padding:0 4px" : "10.5px;line-height:1.25;padding:1px 4px") + ';font-weight:800;color:#8A6A3A;margin:0 2px;border-radius:6px">' + esc(SH790[nm] || nm.replace(/工事$/, "").slice(0, 2)) + "</div>"; }).join("");
    here1040();
  }
  window.addEventListener("resize", function(){ if (V && V.open && !F7.box && document.getElementById("e7idx")) idx790(true); });   /* CAD-1212：横向きにした時も、目次の高さを取り直す */
  /* ===== CAD-1040（翔伍 12/09「右の仮設、解体、基礎って書いてあるだけだから、今見てるところ色つけた方がわかりやすくないか？もっといい案」）=====
     ① 右の目次は、今見ている工事に色の札（スクロールに合わせて動く）
     ② 目次をなぞっている間は、iPhone の連絡先の大きい字と同じく、真ん中に工事の名前とその合計を大きく出す（離すと消える） */
  function cur1040(c){ var ix = document.getElementById("e7idx"); if (!ix) return; var K = [].map.call(ix.children, function(e2){ return +e2.dataset.c; }); if (K.indexOf(+c) < 0) c = K.filter(function(k){ return k < +c; }).pop(); [].forEach.call(ix.children, function(e2){ var on = e2.dataset.c === String(c); e2.style.background = on ? "#1F6FB5" : ""; e2.style.color = on ? "#fff" : ""; }); }
  function here1040(){
    if (!V || !V.mid) return; var hs = [].slice.call(V.mid.querySelectorAll(".e7h[data-c]")); if (!hs.length) return;
    var top = parseFloat(getComputedStyle(V.mid).getPropertyValue("--e7top")) || 120, y = V.mid.getBoundingClientRect().top + top + 14, c = hs[0].dataset.c;
    hs.forEach(function(h){ if (h.getBoundingClientRect().top <= y) c = h.dataset.c; });   /* 見えている所（上の検索・切り替えの下）にかかっている工事 */
    if (V.mid.scrollTop + V.mid.clientHeight >= V.mid.scrollHeight - 4) c = hs[hs.length - 1].dataset.c;   /* いちばん下まで来たら最後の工事 */
    cur1040(c);
  }
  function bub1040(h, c){
    var b = document.getElementById("e7bub");
    if (!h){ if (b){ clearTimeout(b._t); b._t = setTimeout(function(){ if (b.parentNode) b.remove(); }, 250); } return; }
    if (!b){ b = document.createElement("div"); b.id = "e7bub"; b.style.cssText = "position:fixed;left:50%;top:45%;transform:translate(-50%,-50%);z-index:2147483600;pointer-events:none;min-width:150px;max-width:78vw;padding:14px 22px;border-radius:16px;background:rgba(24,32,42,.88);color:#fff;text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.25)"; document.body.appendChild(b); }
    clearTimeout(b._t);
    var nm = CATS[+c] || "", m = String(h.textContent || "").replace(/\s+/g, "").match(/([\d,]{2,})円?$/);
    b.innerHTML = '<div style="font-size:24px;font-weight:900;line-height:1.3">' + esc(nm) + '</div>' + (m ? '<div style="font-size:15px;font-weight:700;opacity:.85;margin-top:2px">' + esc(m[1]) + '円</div>' : "");
  }
  /* ===== CAD-790：共有（iPhone の共有の画面）。見積書のPDF（宛名を入れる画面へ）／金額のまとめを文字で（LINE にそのまま） ===== */
  function share790(){
    var old = document.getElementById("e7share"); if (old){ old.remove(); return; }
    var cv = document.createElement("div"); cv.id = "e7share"; cv.style.cssText = "position:fixed;inset:0;z-index:2147483120;background:rgba(0,0,0,.25);display:flex;flex-direction:column;justify-content:flex-end;padding:10px 10px calc(env(safe-area-inset-bottom,0px) + 10px)";
    var B2 = "display:block;width:100%;min-height:52px;border:0;background:rgba(250,248,244,.97);font:inherit;font-size:17px;font-weight:700;color:#2F80ED";
    cv.innerHTML = '<div style="border-radius:13px;overflow:hidden;margin-bottom:8px"><div style="padding:10px;text-align:center;font-size:13px;color:#7A6E5E;background:rgba(250,248,244,.97);border-bottom:1px solid rgba(0,0,0,.08)">見積を送る</div><button type="button" data-a="pdf" style="' + B2 + ';border-bottom:1px solid rgba(0,0,0,.08)">見積書（PDF）を作って送る</button><button type="button" data-a="txt" style="' + B2 + '">金額のまとめを文字で送る</button></div><button type="button" data-a="x" style="' + B2 + ';border-radius:13px;font-weight:800">やめる</button>';
    document.body.appendChild(cv);
    cv.onclick = function(e){
      var a = e.target && e.target.dataset ? e.target.dataset.a : null; if (e.target === cv || a === "x"){ cv.remove(); return; } if (!a) return; cv.remove();
      if (a === "pdf"){ try { pdfSheet(); } catch(x){ try { toast("見積書の画面を開けませんでした"); } catch(y){} } return; }
      var t = sumText790();
      if (navigator.share) navigator.share({ text: t }).catch(function(){});
      else { try { navigator.clipboard.writeText(t); toast("金額のまとめを写しました（LINE などに貼り付けてください）"); } catch(x){} }
    };
  }
  function sumText790(){
    var C = V && V.C, R = V && V.R; if (!C || !R) return "";
    var by = {}; R.forEach(function(x){ if (!x.gone && !x.off) by[x.cat] = (by[x.cat] || 0) + x.c; });
    var nm = ""; try { nm = S.genba || ""; } catch(e){}
    var L = [(nm ? nm + "　" : "") + "お見積り（概算）"]; CATS.forEach(function(c, i){ if (by[i] >= 1) L.push("・" + c + "　" + fm(by[i]) + "円"); });
    var tax = Math.round(C.mitsu * 0.1); L.push("合計（税抜）" + fm(C.mitsu) + "円"); L.push("消費税 " + fm(tax) + "円"); L.push("合計（税込）" + fm(C.mitsu + tax) + "円");
    var bt7 = R.filter(function(x){ return x.bt; }).map(function(x){ return x.name; }); if (bt7.length) L.push("別途工事（含みません）：" + bt7.join("・"));
    return L.join("\n");
  }
  /* ===== CAD-790：iPhone の文字の大きさ（設定→画面表示と明るさ→テキストサイズ）に合わせて、見積と下から出る画面の字を大きくする ===== */
  (function(){
    function dt(){ var p = document.createElement("span"); p.style.cssText = "position:absolute;visibility:hidden;font:-apple-system-body"; p.textContent = "あ"; document.body.appendChild(p); var fs = parseFloat(getComputedStyle(p).fontSize) || 17; p.remove(); var k = fs / 17; k = (k > 1.05 && /iPhone|iPad|Mac/.test(navigator.userAgent || "")) ? Math.min(1.45, k) : 1; document.documentElement.style.setProperty("--dt790", String(k)); return k; }
    var st = document.createElement("style"); st.textContent = "#est721 .e7n,#est721 .e7a b{font-size:calc(14px * var(--dt790,1))}#est721 .e7b{font-size:calc(12px * var(--dt790,1))}#est721 .e7d{font-size:calc(12.5px * var(--dt790,1))}#est721 .e7h{font-size:calc(13.5px * var(--dt790,1))}#est721 .e7chip{font-size:calc(13.5px * var(--dt790,1))}body.k2z #mbox h3{font-size:calc(18px * var(--dt790,1))}body.k2z #mbox p,body.k2z #mbox .hint{font-size:calc(14px * var(--dt790,1))}";
    document.head.appendChild(st);
    try { dt(); } catch(e){}
    document.addEventListener("visibilitychange", function(){ if (!document.hidden) try { dt(); } catch(e){} });
  })();

  function open(){ var v = frame(); v.box.style.display = "flex"; v.open = true; fil = "all"; q = ""; var c = document.getElementById("e7c"); if (c) c.innerHTML = ""; draw(); v.mid.scrollTop = 0; }
  function close(){ fillShut(); if (!V) return; keep(); V.box.style.display = "none"; V.open = false; }
  window.EST721 = { v: 2, open: open, close: close, saiga: function(){ if (V && V.open && !F7.box){ back7(V.mid.scrollTop); } },   /* CAD-1212：後から読んだカタログの値段で描き直す */ fill: function(k){ fillOpen(k); }, isOpen: function(){ return !!(V && V.open); },
    _groups: function(){ try { var R = rowsOf(calc()).rows, g = {}; R.forEach(function(x){ var n = CATS[x.cat]; g[n] = g[n] || [n, 0, 0]; g[n][1]++; g[n][2] += Math.round(x.c); }); return CATS.map(function(n){ return g[n]; }).filter(Boolean); } catch(e){ return null; } },
    _rows: function(){ try { return rowsOf(calc()).rows.map(function(x){ return [CATS[x.cat], x.name, Math.round(x.c), x.place]; }); } catch(e){ return null; } },
    _tick: tick, _cats: CATS,
    _rowsCost: function(){ try { return rowsOf(calc()).rows.filter(function(x){ return !x.off && !x.bt; }).map(function(x){ var f = x.r.fix || {}; return { k: x.key, cat: CATS[x.cat], name: x.name, place: x.place, qty: String(x.r.qty || ""), cost: +x.r.cost || 0, kind: f.kind || "", key: f.key || "", gy: x.gy }; }); } catch(e){ return null; } },   /* CAD-1139：工事台帳の予算に渡す（原価・行の鍵・工事の分け。外した行と別途は渡さない） */
    _rowsFull: function(){ try { return rowsOf(calc()).rows.filter(function(x){ return !x.off; }).map(function(x){ return { cat: CATS[x.cat], name: x.name, place: x.place, qty: String(x.r.qty || ""), spec: String(x.r.spec || ""), q: x.r.q, wcg: x.r.wcg || "" }; }); } catch(e){ return null; } } };   /* CAD-1036：職種ごとの拾い出し（金額なし）に渡す */
})();
