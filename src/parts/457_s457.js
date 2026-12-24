
/* ---------- CAD-705：カタログから選ぶ（定価×掛率）（2026-11-27 Claude/Opus）----------
   翔伍の頼み：見積でカタログの品をそのまま選び、メーカー定価×掛率で出したい（建具だけでも種類が多い）。
   データ：じゅうちゃんが集めたシリーズごとの値段の表（枝 data の data/catalog/index.json と lixil/〜.json、形 v2）。アプリが開いた時ではなく、［カタログ］を押した時に読む。
   選んだ物は、その建具の記録に sa.cat705 = {file, maker, label, teika, sel, adds, year, src} として控える（値段が後で変わっても、その見積は控えた値段のまま。選び直せば新しい値段）。
   見積は今の CAD-379 の「定価×掛率」の行（tkRowObj379）と同じ。掛率は単価表の「掛率の設定」（メーカー別）で、ここにカタログのメーカーも出る。
   データの置き場所は CAT705.base で差し替えられる（売る時に正式なデータへつなぎ替えるため）。保存キーは増やさない。 */
(function(){
  "use strict";
  if (window.CAT705) return;
  var BASE = window.CAT705_BASE || "data/catalog/";
  var MK = { odelic: "オーデリック", tachikawa: "タチカワブラインド", aiphone: "アイホン", ykkap: "YKK AP", lixil: "LIXIL", daiken: "大建工業", panasonic: "Panasonic", noda: "ノダ", woodone: "ウッドワン", toto: "TOTO", ykk: "YKK AP", takara: "タカラスタンダード", sankyo: "三協アルミ", eidai: "永大産業", cleanup: "クリナップ" };
  var GROUP = { "ユニットバス": ["ユニットバス"], "室内ドア": ["室内ドア", "襖・障子"], "クローゼット": ["収納扉", "クローゼット", "襖・障子"],   /* CAD-899：襖・障子（スマエル等）も選べる */ "掃き出し": ["サッシ", "窓"], "腰窓": ["サッシ", "窓"], "小窓": ["サッシ", "窓"], "FIX": ["サッシ", "窓"], "玄関": ["玄関ドア"], "勝手口": ["勝手口ドア", "玄関ドア"] };
  var idx = null, files = Object.create(null), seenMakers = [];
  function mkName(id){ return MK[id] || (window.MKJ1212 && MKJ1212[String(id || "").toLowerCase()]) || String(id || "").toUpperCase(); }   /* CAD-1212：名前の正本は 248（英字のままの60社を日本語に） */
  function get(url){ return fetch(url, { cache: "no-cache" }).then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function loadIndex(){ if (idx) return Promise.resolve(idx); return get(BASE + "index.json").then(function(j){ idx = Array.isArray(j) ? j : []; idx.forEach(function(e){ var n = mkName(e.maker); if (seenMakers.indexOf(n) < 0) seenMakers.push(n); }); return idx; }); }
  /* CAD-848：設備（見積の「設備」＝S.extras）も、枝dataの index.json の group で自動で出す（翔伍「住宅でいる物ぜんぶ」）。
     じゅうちゃんが決まった group 名でファイルを足せば、アプリを直さなくても選ぶ画面に出る。まだカタログが無いメーカーは、前からの定価表（TEIKA379）を1行の品として並べる */
  var EQG848 = { ub: ["ユニットバス", "風呂"], kitchen: ["キッチン"], toilet: ["トイレ"], senmen: ["洗面化粧台"], tearai: ["手洗い器"], kyuto: ["給湯器"], sw: ["スイッチ・コンセント"] };   /* CAD-1074：sw＝図面のスイッチ・コンセント（S.fx）から選ぶ */
  Object.defineProperty(EQG848, "setsubi", { value: ["給湯器"], enumerable: false });   /* CAD-855：設備工事の「ガス給湯器 取替」から給湯器の商品を選ぶ（一覧には出さない別名） */
  Object.defineProperty(EQG848, "hanger", { value: ["物干し"], enumerable: false });   /* CAD-1149：室内物干し */
  [["senpan", "洗濯機パン"], ["yukashu", "床下収納・点検口"], ["yukaten", "床下収納・点検口"], ["geta", "玄関収納"], ["mirror", "鏡"], ["paper", "トイレ小物"], ["towel", "トイレ小物"]].forEach(function(q){ Object.defineProperty(EQG848, q[0], { value: [q[1]], enumerable: false }); });   /* CAD-1147 */
  ["ltdown", "ltceil"].forEach(function(k){ Object.defineProperty(EQG848, k, { value: ["照明"], enumerable: false }); }); Object.defineProperty(EQG848, "rod", { value: ["カーテンレール"], enumerable: false }); Object.defineProperty(EQG848, "tesuri", { value: ["手すり"], enumerable: false }); Object.defineProperty(EQG848, "kanki", { value: ["換気扇"], enumerable: false });   /* CAD-1146：照明・カーテンレール・手すり・換気扇 */
  Object.defineProperty(EQG848, "aircon", { value: ["エアコン"], enumerable: false }); Object.defineProperty(EQG848, "doorphone", { value: ["インターホン"], enumerable: false });   /* CAD-1144：図面のエアコン・テレビドアホン（壁の物）から選ぶ */
  Object.defineProperty(EQG848, "makura", { value: ["収納部材"], enumerable: false }); Object.defineProperty(EQG848, "chudan", { value: ["収納部材"], enumerable: false });   /* CAD-1140：枕棚・中段棚のメーカーのセット品（一覧には出さない別名） */
  function tkKey848(m){ for (var k in MK){ if (MK[k] === m) return k; } return m; }
  function tkList848(sa, real){
    if (!sa || !EQG848[sa.k] || typeof TEIKA379 === "undefined") return [];
    return TEIKA379.filter(function(t){ return t.cat === sa.k; }).filter(function(t){
      var head = String(t.name).split(/[ 　（(]/)[0];   /* 同じメーカーの同じシリーズのカタログがある時は、古い1行の方は出さない */
      return !real.some(function(e){ return mkName(e.maker) === t.maker && String(e.seriesName || e.series || "").indexOf(head) === 0; });
    }).map(function(t){ return { file: "tk379:" + t.id, maker: tkKey848(t.maker), seriesName: t.name, group: (EQG848[sa.k] || [""])[0], tk848: t }; });
  }
  function loadFile(f){
    if (files[f]) return Promise.resolve(files[f]);
    if (String(f).indexOf("tk379:") === 0){ var t = (typeof TEIKA379 !== "undefined" ? TEIKA379 : []).filter(function(x){ return "tk379:" + x.id === f; })[0]; if (!t) return Promise.reject(new Error("no " + f));
      var d0 = { v: 2, maker: tkKey848(t.maker), series: t.id, seriesName: t.name, group: "", year: t.date, src: t.src + (t.from ? "（〜の開始価格）" : ""), tax: "税抜", pick: [], base: [{ teika: t.price }], adds: [] }; files[f] = d0; return Promise.resolve(d0); }
    return get(BASE + f).then(function(j){ norm941(j); files[f] = j; return j; });
  }
  /* CAD-941：選ぶ項目の名前が id ではなく key で書いてあるファイル（パナ・大建・永大・ウッドワン・YKK の建具 18件）も読めるように。
     前は id が無いので、押しても選ばれず、値段も出なかった */
  function norm941(j){ if (j && Array.isArray(j.pick)) j.pick.forEach(function(p){ if (p && !p.id && p.key) p.id = p.key; });
    /* CAD-1142：値段の欄の名前がちがうファイルも読む。ネット価格（priceType net）の行は net を、窓枠・額縁（大建）の行は price を、定価の欄（teika）として読む */
    var net = !!(j && j.priceType === "net"); if (j && Array.isArray(j.base)) j.base.forEach(function(r){ if (!r || +r.teika > 0) return; if (net && +r.net > 0){ r.teika = +r.net; r.net1141 = 1; } else if (typeof r.price === "number" && r.price > 0) r.teika = r.price; });
    return j; }
  function groupOf(sa){ if (!sa) return null; if (EQG848[sa.k] && sa.cat == null) return EQG848[sa.k]; if (sa.k === "ub") return ["ユニットバス"]; try { if (typeof sState === "function" && sState(sa) === "ip") return ["内窓"]; } catch(e){} var g = GROUP[sa.cat]; if (g && /^(掃き出し|腰窓|小窓|FIX)$/.test(sa.cat) && typeof S !== "undefined" && S.mode === "rf") g = g.concat(["外窓交換"]); return g || null; }   /* CAD-899：リフォームの窓は外窓交換（リプラス等・今の枠の上から付ける）も選べる ／ CAD-716：リフォームで「インプラス」の窓は内窓のカタログ */
  function list(sa){ var g = groupOf(sa) || [], L = (idx || []).filter(function(e){ return g.indexOf(e.group) >= 0 && winOk(sa, e); }); if (sa && EQG848[sa.k] && sa.cat == null) L = L.concat(tkList848(sa, L)); return L; }
  /* CAD-715：窓は、図面の窓の種類で出すシリーズを絞る（ツーバイフォーの「204」は出さない＝在来の家）。掃き出し＝テラス／腰窓＝引違いのマド／小窓＝引違い・すべり出し・倒し／FIX＝FIXのマド */
  function nm(e){ return String(e.seriesName || e.series || ""); }
  function winOk(sa, e){
    var n = nm(e); if (/204/.test(n)) return false;   /* CAD-729：ツーバイフォー用はどの種類でも出さない */
    if (e.group !== "サッシ") return true;
    var t = /テラス/.test(n);
    if (sa.cat === "掃き出し") return t;
    if (sa.cat === "腰窓") return !t && /引違い|上げ下げ|縦すべり出し/.test(n);
    if (sa.cat === "小窓") return !t && /引違い|すべり出し|倒し|上げ下げ/.test(n);
    if (sa.cat === "FIX") return !t && /FIX/.test(n);
    return true;
  }
  function lineOf(e){ var n = nm(e), m = n.match(/^(\S+)\s+(.*)$/); return m ? m[1] : n; }
  function typeOf(e){ var n = nm(e), m = n.match(/^(\S+)\s+(.*)$/); return (m ? m[2] : n).replace(/（単体）$/, "").replace(/（在来）|（在来・204）|（単体・在来テラス）/g, "") || n; }
  /* 窓の付属（雨戸・シャッター・面格子）が付いていれば、その形のシリーズを先に */
  function pickEnt(sa, L){
    var a = sa.acc || {}, want = a.amado === "e" ? /シャッター付.*電動/ : a.amado === "m" ? /雨戸付/ : a.koshi ? /面格子付/ : null;
    var f = want ? L.filter(function(e){ return want.test(nm(e)); })[0] : null;
    return f || L.filter(function(e){ return !/シャッター|雨戸|面格子/.test(nm(e)); })[0] || L[0];
  }
  /* 値段の表から：選んだ値で絞った行 */
  function priced(d){ return (d.pick || []).filter(function(p){ return p.price !== false && (!(d.base || []).length || (d.base || []).some(function(r){ return r[p.id] != null; })) && !oneVal740(d, p); }); }
  /* CAD-740：行には1つの値しか無いのに、項目には何通りもあり、足す部材（子扉など）がその項目で決まる時＝本体の値段は変わらない項目（ジエスタ2の開き方）→ 値段の軸にしない */
  function oneVal740(d, p){ if ((p.values || []).length < 2) return false; var seen = {}, n = 0; (d.base || []).forEach(function(r){ if (r[p.id] != null && !seen[r[p.id]]){ seen[r[p.id]] = 1; n++; } }); return n === 1 && (d.adds || []).some(function(a){ return a.always && Array.isArray(a.match) && a.match.indexOf(p.id) >= 0; }); }   /* CAD-739：どの行にも無い項目（キーセット・開き方など）は値段の軸にしない */
  function rowsFor(d, sel, upto){ var P = priced(d); return (d.base || []).filter(function(r){ for (var i = 0; i < P.length && (upto == null || i < upto); i++){ var id = P[i].id; if (sel[id] != null && r[id] !== sel[id]) return false; } return true; }); }
  function fix(d, sel){   /* 選べない組み合わせになったら、選べる最初の値に寄せる */
    var P = priced(d);
    P.forEach(function(p, i){ var R = rowsFor(d, sel, i), ok = {}; R.forEach(function(r){ ok[r[p.id]] = 1; }); if (!ok[sel[p.id]]){ var f = (p.values || []).filter(function(v){ return ok[v.id]; })[0]; sel[p.id] = f ? f.id : null; } });
    (d.pick || []).forEach(function(p){ if (P.indexOf(p) < 0 && sel[p.id] == null && p.values && p.values[0]) sel[p.id] = p.values[0].id; });   /* CAD-740：値段の軸でない項目（鍵など）も最初の値 */
    return sel;
  }
  function addDiff(a, vid){ var v = (a.values || []).filter(function(x){ return x.id === vid; })[0]; if (!v) return 0; if (a.included != null) return +v.teika || 0; if (a.id === "handle" && a.values[0]) return (+v.teika || 0) - (+a.values[0].teika || 0); return +v.teika || 0; }   /* ハンドルは差額（セットに標準が入っている）。included があればその値が差額 */
  /* CAD-715：窓の大きさのボタンは「枠外の寸法（呼称）」だけ短く */
  function shortP(p){ var o = (p.values || []).some(function(v){ return +v.outW > 0 || +v.outH > 0; }), k = o ? "（枠外）" : "（内法）"; return p.id === "sizeW" ? "幅" + k : p.id === "sizeH" ? "高さ" + k : p.name; }
  function shortV(v){ var o = +v.outW || +v.outH; return o > 0 ? { id: v.id, name: o.toLocaleString("ja-JP") + "（" + v.id + "）" } : v; }
  function matchId(a, sel){ return Array.isArray(a.match) ? a.match.map(function(k){ return sel[k] || ""; }).join("") : null; }   /* CAD-715：網戸など、呼称（幅＋高さ）ごとの値段 */
  function addDefault(a){ return a.included != null ? a.included : (a.id === "handle" && a.values[0] ? a.values[0].id : ""); }
  /* CAD-853：オプションの値に「開き方(open)・色(color)」など選ぶ項目と同じ名前の印があれば、今の選びに合う物だけ出す（片開き用・親子用の被りを消す） */
  function fitSel852(d, v, sel){ var ps = d.pick || []; for (var i = 0; i < ps.length; i++){ var k = ps[i].id; if (!v || v[k] == null || sel[k] == null) continue; var a = Array.isArray(v[k]) ? v[k].map(String) : String(v[k]).split("|"); if (a.indexOf(String(sel[k])) < 0) return false; } return true; }
  function remap852(d, a, vid, sel){ if (!vid) return vid; var vs = a.values || [], v = vs.filter(function(x){ return x.id === vid; })[0]; if (!v) return ""; if (fitSel852(d, v, sel)) return vid; var w = vs.filter(function(x){ return x.name && x.name === v.name && fitSel852(d, x, sel); })[0]; return w ? w.id : ""; }
  function noneOf852(vs){ return vs.some(function(v){ return v.id === "none" || v.name === "なし"; }); }
  function one1146(d, sel, R){   /* CAD-1146：値段に関わらない段（色など price:false）で行が分かれている時は、その段も使って1行にする。それでも複数で値段が同じなら、その値段 */
    if (R.length < 2) return R.length === 1 ? R[0] : null;
    var R2 = R.filter(function(r){ return (d.pick || []).every(function(p){ return sel[p.id] == null || r[p.id] == null || r[p.id] === sel[p.id]; }); });
    if (R2.length === 1) return R2[0];
    var L = R2.length ? R2 : R; return L.every(function(r){ return +r.teika === +L[0].teika; }) ? L[0] : null;
  }
  function total(d, sel, ad){ var R = rowsFor(d, sel); var r = one1146(d, sel, R); if (!r) return null; var t = +r.teika || 0, miss = [];
    (d.adds || []).forEach(function(a){ if (ad.keyset === "face" && (a.id === "handle" || a.id === "cylinder")) return;   /* CAD-740：顔認証はハンドル・シリンダー込み */
      if (a.always && Array.isArray(a.match)){ var mv = alwaysV(a, sel); if (mv) t += +mv.teika || 0; else miss.push(a.name); return; } var aid = remap852(d, a, ad[a.id], sel); if (aid) t += addDiff(a, aid); });
    return { teika: t, row: r, miss: miss }; }
  /* CAD-728：部材を足して1つの品にする（玄関ドアの枠など）。always の adds は選んだ組に合う値を必ず足す */
  function alwaysV(a, sel){ var mid = matchId(a, sel); return (a.values || []).filter(function(x){ return x.id === mid; })[0] || null; }
  function vname(d, pid, vid){ var p = (d.pick || []).filter(function(x){ return x.id === pid; })[0]; var v = p && (p.values || []).filter(function(x){ return x.id === vid; })[0]; return v ? v.name : (vid || ""); }
  function label(d, ent, sel, ad){
    var sn47 = (ent && ent.seriesName) || d.seriesName || d.seriesLabel || seriesTitle(d), parts = [mkName(d.maker), /／/.test(String(sn47 || "")) && (d.pick || []).length ? "" : sn47];   /* CAD-1147：「シーリングライト丸型／GX53ダウンライト／…」のように種類を並べたシリーズ名は、選んだ種類だけにする */
    var szW = null, szH = null;
    (d.pick || []).forEach(function(p){ if (sel[p.id] == null || (p.values || []).length < 2) return; if (d.series === "ridea" || /^ridea/.test(String(d.series || ""))){ if (p.id === "door") return; if (p.id === "size"){ parts.push(sel.size); return; } } var v = (p.values || []).filter(function(x){ return x.id === sel[p.id]; })[0];
      if (p.id === "sizeW" && v){ szW = v; return; } if (p.id === "sizeH" && v){ szH = v; if (szW) parts.push(szW.id + szH.id + "（" + (szW.outW || szW.w) + "×" + (szH.outH || szH.h) + "）"); return; }
      parts.push(vname(d, p.id, sel[p.id])); });
    (d.adds || []).forEach(function(a){ if (ad[a.id] && ad[a.id] !== "none" && ad[a.id] !== addDefault(a)) parts.push(Array.isArray(a.match) ? "＋" + a.name : vname({ pick: [a] }, a.id, ad[a.id])); });
    return parts.join(" ");
  }
  function seriesTitle(d){ if (d && d.seriesName) return String(d.seriesName); var s = String(d.src || "");   /* CAD-941：名前があれば名前（前は「esctlg カタログID…」が出ていた） */ var m = s.match(/（([^）]+)）/); return m ? m[1] : (d.series || ""); }
  function esc(t){ return String(t == null ? "" : t).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function rate(maker, grp){ try { return (typeof tkRatePct379 === "function") ? tkRatePct379(maker, grp) : 65; } catch(e){ return 65; } }
  function isNet1141(d){ return !!(d && d.priceType === "net"); }   /* CAD-1142（翔伍 12/15「オープン価格ならネットの価格でも。ネット価格とわかりやすく」）：通販の値段。掛率は掛けない */
  function rateD(d, maker, grp){ return isNet1141(d) ? 100 : rate(maker, grp); }
  /* サイズ（値段が同じ項目）は、図面のドアの幅に近い物を最初に選んでおく（値に w があれば w、無ければ型番の数字＝幅のcm） */
  function sizeFromDoor(d, sel, sa){
    if (sa && sa.k === "ub"){ if (sel.size == null && sa.size && (d.pick || []).some(function(p){ return p.id === "size" && (p.values || []).some(function(v){ return v.id === sa.size; }); })) sel.size = sa.size; return; }   /* CAD-741：浴室は見積の「基準サイズ」を先に選ぶ */
    /* CAD-715：窓は基本寸法（outW・outH）が図面の窓の幅・高さに一番近い物 */
    (d.pick || []).forEach(function(pp){ var key = pp.id === "sizeW" ? "outW" : pp.id === "sizeH" ? "outH" : null, tgt = pp.id === "sizeW" ? sa.w : sa.h; if (!key || sel[pp.id] != null || !(tgt > 0)) return;
      var b = null, bd = Infinity; (pp.values || []).forEach(function(v){ var x = +v[key] || +v[pp.id === "sizeW" ? "w" : "h"] || 0; if (x > 0 && Math.abs(x - tgt) < bd){ bd = Math.abs(x - tgt); b = v.id; } }); if (b) sel[pp.id] = b; });
    /* CAD-728：開き方（片開き・親子・袖付きなど）は図面の建具の名前から選んでおく */
    (d.pick || []).forEach(function(pp){ if (pp.id !== "open" || sel.open != null) return; var n = String(sa.name || ""); var v = (pp.values || []).filter(function(v){ var k = String(v.name || "").replace(/ドア$/, ""); return k && n.indexOf(k) >= 0; })[0]; if (v) sel.open = v.id; });
    var p = (d.pick || []).filter(function(x){ return x.id === "size"; })[0]; if (!p || sel.size != null || !(sa.w > 0)) return;
    var best = null, bd = Infinity;
    (p.values || []).forEach(function(v){ var w = v.w > 0 ? v.w : (function(){ var m = String(v.id).match(/(\d+)/); if (!m) return 0; var t = m[1]; return t.length >= 3 ? +t.slice(0, 3) * 10 : +t * 100; })(); if (w > 0 && Math.abs(w - sa.w) < bd){ bd = Math.abs(w - sa.w); best = v.id; } });
    if (best) sel.size = best;
  }
  var st = null;   /* 開いているシートの状態 */
  function open(si){
    var sa = (S.sashes || [])[si]; if (!sa) return;
    $("mbox").innerHTML = "<h3>カタログから選ぶ</h3><p class='hint'>読み込み中…</p>"; $("modal").hidden = false;
    loadIndex().then(function(){
      var L = list(sa);
      if (!L.length){ $("mbox").innerHTML = "<h3>カタログから選ぶ</h3><p class='hint'>この種類（" + esc(sa.cat) + "）のカタログは、まだありません。</p><div class='row'><button type='button' class='btn' id='c705x' style='width:100%;min-height:46px'>閉じる</button></div>"; $("c705x").onclick = function(){ $("modal").hidden = true; }; return; }
      var cur = sa.cat705 || null, ent = (cur && L.filter(function(e){ return e.file === cur.file; })[0]) || pickEnt(sa, L);
      return loadFile(ent.file).then(function(d){
        st = { si: si, sa: sa, L: L, ent: ent, d: d, sel: Object.assign({}, cur && cur.file === ent.file ? cur.sel : {}), ad: Object.assign({}, cur && cur.file === ent.file ? cur.adds : {}) };
        (d.adds || []).forEach(function(a){ if (st.ad[a.id] == null) st.ad[a.id] = addDefault(a); });
        sizeFromDoor(d, st.sel, sa); fix(d, st.sel); draw();
      });
    }).catch(function(e){ try { console.warn("[CAT705] 開く", e); } catch(x){} $("mbox").innerHTML = "<h3>カタログから選ぶ</h3><p class='hint'>カタログを読み込めませんでした（電波を確かめてください）。</p><div class='row'><button type='button' class='btn' id='c705x' style='width:100%;min-height:46px'>閉じる</button></div>"; $("c705x").onclick = function(){ $("modal").hidden = true; }; });
  }
  /* CAD-708：デザインの絵（アプリが描く共通の線の絵。どのメーカーも同じ。データは value.shape に12種の記号） */
  var SHAPE = { flush: "", panel: "<rect x='6' y='6' width='12' height='14' fill='none' stroke='#5B6673' stroke-width='1'/><rect x='6' y='24' width='12' height='14' fill='none' stroke='#5B6673' stroke-width='1'/>",
    slitC: "<rect x='10.5' y='6' width='3' height='32' fill='#85B7EB'/>", slitE: "<rect x='5' y='6' width='3' height='32' fill='#85B7EB'/>",
    slit2: "<rect x='7' y='6' width='2.5' height='32' fill='#85B7EB'/><rect x='14.5' y='6' width='2.5' height='32' fill='#85B7EB'/>",
    hslit: "<rect x='5' y='12' width='14' height='2' fill='#85B7EB'/><rect x='5' y='20' width='14' height='2' fill='#85B7EB'/><rect x='5' y='28' width='14' height='2' fill='#85B7EB'/>",
    upper: "<rect x='5' y='5' width='14' height='17' fill='#85B7EB'/>", small: "<rect x='8' y='7' width='8' height='8' fill='#85B7EB'/>",
    full: "<rect x='5' y='5' width='14' height='34' fill='#85B7EB'/>",
    grid: "<rect x='5' y='5' width='14' height='34' fill='#85B7EB'/><path d='M12 5V39M5 13.5H19M5 22H19M5 30.5H19' stroke='#fff' stroke-width='1.2'/>",
    louver: "<path d='M6 30H18M6 33H18M6 36H18' stroke='#5B6673' stroke-width='1'/>", mirror: "<rect x='6' y='6' width='12' height='32' fill='#DDE4EC' stroke='#9AA6B2' stroke-width='.8'/><path d='M8 14L12 10M8 20L14 14' stroke='#fff' stroke-width='1'/>" };
  /* CAD-941（翔伍 12/07「これわかりにくいよ。色とイラスト頼むよ」）：建具の絵を、線の絵から「色を塗った扉」に。
     形（shape）は立体（DSHAPE）と同じ割合の決まり。色は選んだ色（hex が無い時は色の名前から目安の色）。
     形のデータが無いデザインは、絵を出さずに「形の絵はデータ準備中」と書く（違う絵を出さない） */
  var SH941 = { flush: {}, slitC: { g: [[.425, .1, .575, .9]] }, slitE: { g: [[.15, .1, .3, .9]] }, slit2: { g: [[.25, .1, .375, .9], [.625, .1, .75, .9]] },
    hslit: { g: [[.15, .25, .85, .3], [.15, .45, .85, .5], [.15, .65, .85, .7]] }, upper: { g: [[.15, .075, .85, .5]] }, small: { g: [[.3, .125, .7, .325]] }, full: { g: [[.15, .075, .85, .925]] },
    grid: { g: [[.15, .075, .85, .925]], bu: [.5], bv: [.2875, .5, .7125] }, panel: { p: [[.2, .1, .8, .45], [.2, .55, .8, .9]] }, louver: { l: [.7, .735, .77, .805, .84, .875] }, mirror: { m: [.2, .1, .8, .9] },
    vgroove: { vg: [.3, .5, .7] }, hgroove: { hg: [.2, .35, .5, .65, .8] } };
  function hasShape941(k){ return !!k && SH941.hasOwnProperty(k); }
  function sh941(hx, f){ var c = [1, 3, 5].map(function(i){ return parseInt(hx.slice(i, i + 2), 16); }); return "#" + c.map(function(v){ v = Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f); return ("0" + Math.max(0, Math.min(255, v)).toString(16)).slice(-2); }).join(""); }
  function lum941(hx){ var c = [1, 3, 5].map(function(i){ return parseInt(hx.slice(i, i + 2), 16) / 255; }); return .3 * c[0] + .59 * c[1] + .11 * c[2]; }
  /* 色の名前 → 目安の色（カタログの色見本の代わり。データに colHex・hex があればそちら） */
  var COL941 = [[/ライトグレー|パールグレー|シルバー/, "#C8C9C7"], [/ホワイトオーク|ホワイトアッシュ|ホワイトパイン|ペール|ライトオーク|ライト|メープル|バーチ|シカモア/, "#E4CFAA"], [/グレージュ/, "#B9AD9D"], [/アイボリー|クリーム/, "#EFE6D3"],
    [/ホワイト|白|しっくい|ミルク|スノー/, "#F2F0EB"], [/パールグレー|ライトグレー|シルバー/, "#C8C9C7"], [/グレー|ストーン|モルタル|コンクリ/, "#9C9D9A"], [/ブラック|黒|ソイル|チャコール|墨/, "#34312E"],
    [/ウォールナット|ウォルナット|ダーク|ディープ|モカ|ブラウン|チョコ/, "#5E4636"], [/チェリー|マホガニー|レッド/, "#9B5A3C"], [/ミディアム|チーク|キャメル/, "#A77A50"], [/オーク|ナチュラル|アッシュ|パイン|スギ|ヒノキ|ナラ|ベージュ|木目/, "#CFAB7B"]];
  function colHex941(v){ if (!v) return null; var h = v.hex || v.colHex || ""; if (/^#[0-9a-f]{6}$/i.test(h)) return h.toLowerCase(); var n = String(v.name || "") + " " + String(v.id || ""); for (var i = 0; i < COL941.length; i++) if (COL941[i][0].test(n)) return COL941[i][1]; return null; }
  function isColPick941(pid){ var p = st && st.d ? (st.d.pick || []).filter(function(x){ return x.id === pid; })[0] : null; return pid === "color" || !!(p && /色|カラー/.test(p.name || "")); }
  function selHex941(){ if (!st || !st.d) return null; var p = (st.d.pick || []).filter(function(x){ return isColPick941(x.id); })[0], v = p && (p.values || []).filter(function(x){ return x.id === st.sel[p.id]; })[0]; return colHex941(v); }
  function selShape941(){ if (!st || !st.d) return null; var p = (st.d.pick || []).filter(function(x){ return x.id === "design"; })[0], v = p && (p.values || []).filter(function(x){ return x.id === st.sel.design; })[0]; return v && hasShape941(v.shape) ? v.shape : null; }
  var UID941 = 0;
  function door941(k, hx, W, H){
    var g = SH941[k] || {}, id = "d941_" + (++UID941); hx = /^#[0-9a-f]{6}$/i.test(hx || "") ? hx : "#D9BC8F"; W = W || 30; H = H || 56;
    var L = lum941(hx), lt = sh941(hx, .16), dk = sh941(hx, -.18), fr = L > .8 ? sh941(hx, -.12) : sh941(hx, -.3), x0 = 3, y0 = 3, w = W - 6, h = H - 4;
    var X = function(f){ return (x0 + f * w).toFixed(1); }, Y = function(f){ return (y0 + f * h).toFixed(1); }, s = "";
    s += "<svg width='" + W + "' height='" + H + "' viewBox='0 0 " + W + " " + H + "' style='flex:0 0 auto;display:block' aria-hidden='true'><defs>"
      + "<linearGradient id='" + id + "w' x1='0' x2='1'><stop offset='0' stop-color='" + lt + "'/><stop offset='.55' stop-color='" + hx + "'/><stop offset='1' stop-color='" + dk + "'/></linearGradient>"
      + "<linearGradient id='" + id + "g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#EAF3FB'/><stop offset='1' stop-color='#9DC2E3'/></linearGradient>"
      + "<linearGradient id='" + id + "m' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#F6F8FA'/><stop offset='1' stop-color='#AEB8C2'/></linearGradient></defs>";
    s += "<rect x='0' y='0' width='" + W + "' height='" + H + "' rx='1.5' fill='" + fr + "'/>";   /* 枠 */
    s += "<rect x='" + x0 + "' y='" + y0 + "' width='" + w + "' height='" + h + "' fill='url(#" + id + "w)'/>";   /* 扉 */
    if (L < .85) [.22, .47, .71, .86].forEach(function(f, i){ s += "<path d='M" + X(f) + " " + y0 + "V" + (y0 + h) + "' stroke='" + dk + "' stroke-opacity='" + (i % 2 ? .18 : .1) + "' stroke-width='.6'/>"; });   /* 木目 */
    (g.vg || []).forEach(function(f){ s += "<path d='M" + X(f) + " " + Y(.04) + "V" + Y(.96) + "' stroke='" + sh941(hx, -.35) + "' stroke-width='.9'/>"; });
    (g.hg || []).forEach(function(f){ s += "<path d='M" + X(.06) + " " + Y(f) + "H" + X(.94) + "' stroke='" + sh941(hx, -.35) + "' stroke-width='.9'/>"; });
    (g.p || []).forEach(function(r){ s += "<rect x='" + X(r[0]) + "' y='" + Y(r[1]) + "' width='" + ((r[2] - r[0]) * w).toFixed(1) + "' height='" + ((r[3] - r[1]) * h).toFixed(1) + "' fill='" + sh941(hx, -.06) + "' stroke='" + sh941(hx, -.32) + "' stroke-width='.8'/><path d='M" + X(r[0]) + " " + Y(r[3]) + "V" + Y(r[1]) + "H" + X(r[2]) + "' fill='none' stroke='" + sh941(hx, .3) + "' stroke-width='.7'/>"; });
    (g.g || []).forEach(function(r){ var a = X(r[0]), b = Y(r[1]), ww = ((r[2] - r[0]) * w), hh = ((r[3] - r[1]) * h);
      s += "<rect x='" + a + "' y='" + b + "' width='" + ww.toFixed(1) + "' height='" + hh.toFixed(1) + "' fill='url(#" + id + "g)' stroke='" + fr + "' stroke-width='.6'/>";
      if (ww > 3 && hh > 6) s += "<path d='M" + (+a + ww * .15).toFixed(1) + " " + (+b + hh * .55).toFixed(1) + "L" + (+a + ww * .7).toFixed(1) + " " + (+b + hh * .1).toFixed(1) + "' stroke='#fff' stroke-opacity='.75' stroke-width='" + Math.max(.6, Math.min(2, ww * .12)).toFixed(1) + "'/>"; });   /* ガラスの光 */
    if (g.bu) g.bu.forEach(function(f){ var r = g.g[0]; s += "<path d='M" + X(r[0] + (r[2] - r[0]) * f) + " " + Y(r[1]) + "V" + Y(r[3]) + "' stroke='" + fr + "' stroke-width='1.1'/>"; });
    if (g.bv) g.bv.forEach(function(f){ var r = g.g[0]; s += "<path d='M" + X(r[0]) + " " + Y(f) + "H" + X(r[2]) + "' stroke='" + fr + "' stroke-width='1.1'/>"; });
    (g.l || []).forEach(function(f){ s += "<path d='M" + X(.15) + " " + Y(f) + "H" + X(.85) + "' stroke='" + sh941(hx, -.4) + "' stroke-width='1.2'/>"; });
    if (g.m) s += "<rect x='" + X(g.m[0]) + "' y='" + Y(g.m[1]) + "' width='" + ((g.m[2] - g.m[0]) * w).toFixed(1) + "' height='" + ((g.m[3] - g.m[1]) * h).toFixed(1) + "' fill='url(#" + id + "m)' stroke='#8C97A2' stroke-width='.6'/>";
    s += "<circle cx='" + (x0 + w - 3.2).toFixed(1) + "' cy='" + Y(.52) + "' r='1.5' fill='#5A5D61'/><rect x='" + (x0 + w - 7.2).toFixed(1) + "' y='" + (+Y(.52) - .8).toFixed(1) + "' width='4.6' height='1.6' rx='.8' fill='#3B3E42'/>";   /* レバーハンドル */
    return s + "</svg>";
  }
  function swatch941(hx, n){ return "<span style='flex:0 0 auto;display:inline-block;width:" + n + "px;height:" + n + "px;border-radius:8px;border:1px solid rgba(0,0,0,.18);background:linear-gradient(90deg," + sh941(hx, .14) + "," + hx + " 55%," + sh941(hx, -.16) + ")'></span>"; }
  /* 1つのボタンの絵：デザインは扉の絵（今の色で）、色は色見本（形が決まっていればその扉をその色で） */
  function pic941(pid, v, big){
    var im = img903(v); if (im) return im;
    var W = big ? 34 : 24, H = big ? 62 : 44;
    if (hasShape941(v.shape)) return door941(v.shape, selHex941(), W, H);
    if (isColPick941(pid)){ var hx = colHex941(v); if (!hx) return ""; var shp = selShape941(); return shp ? door941(shp, hx, W, H) : swatch941(hx, big ? 40 : 28); }
    return "";
  }
  function shapeSvg(k){
    if (!k || !(k in SHAPE)) return "";
    return "<svg width='22' height='40' viewBox='0 0 24 44' style='flex:0 0 auto;display:block' aria-hidden='true'><rect x='2' y='2' width='20' height='40' rx='1' fill='#fff' stroke='#18202A' stroke-width='1.2'/>" + SHAPE[k] + "<circle cx='19' cy='23' r='1.2' fill='#18202A'/></svg>";
  }
  function chips(pid, title, values, cur, okSet){
    return "<div style='margin:10px 0 4px;font-size:13px;font-weight:800;color:var(--sub,#5B6673)'>" + esc(title) + "</div><div style='display:flex;flex-wrap:wrap;gap:6px'>" + values.map(function(v){ var on = v.id === cur, ok = !okSet || okSet[v.id]; return "<button type='button' class='btn sub' data-c705='" + esc(pid) + "' data-v='" + esc(v.id) + "'" + (on ? " aria-pressed='true'" : "") + (ok ? "" : " disabled") + " style='flex:0 1 auto;width:auto;max-width:100%;white-space:normal;text-align:left;min-height:40px;padding:4px 12px;font-size:14px;" + (on ? "background:#E6EFFA;border-color:var(--ai,#2563B0);color:var(--ai,#2563B0);" : "") + (ok ? "" : "opacity:.35;") + (pic941(pid, v) ? "display:inline-flex;align-items:center;gap:6px;padding:4px 10px 4px 6px;" : "") + "'>" + pic941(pid, v) + esc(v.name) + "</button>"; }).join("") + "</div>";
  }
  /* CAD-1043（翔伍 12/09「色変わらないけど」）：2階建ての家では、見積の計算（calc）が階ごとの記録を写し直すので、
     選ぶ画面を開いた時の物（st.sa）が古い写しになり、「これにする」で古い方に書いて消えていた（平屋では起きない）。書く前に今の S の物へ持ち替える */
  function live705(){
    if (!st || !st.sa || typeof S !== "object" || !S) return; var o = st.sa, L = ["sashes", "tenken", "extras"], i, A;
    for (i = 0; i < L.length; i++){ A = S[L[i]]; if (Array.isArray(A) && A.indexOf(o) >= 0) return; }
    if (st.exi != null && Array.isArray(S.extras) && S.extras[st.exi] && S.extras[st.exi].k === o.k){ st.sa = S.extras[st.exi]; return; }
    var key = o.nid || o.id; if (!key) return;
    for (i = 0; i < L.length; i++){ A = S[L[i]]; if (!Array.isArray(A)) continue; var f = A.filter(function(x){ return x && (x.nid === key || x.id === key); })[0]; if (f){ st.sa = f; return; } }
  }
  function draw(){
    live705();
    if (st.planOk){ var pp931 = (st.d.pick || []).filter(function(p){ return p.id === "plan"; })[0]; if (pp931){ var cv931 = (pp931.values || []).filter(function(v){ return v.id === st.sel.plan; })[0]; if (!cv931 || !st.planOk(cv931)){ var o931 = (pp931.values || []).filter(st.planOk), f931 = o931.filter(function(v){ return !/II型|2列|コンロ側|シンク側/.test(v.name || ""); })[0] || o931[0]; if (f931){ st.sel.plan = f931.id; if (!stepOn740()) fix(st.d, st.sel); } } } }   /* CAD-931 */
    if (k1038On()){ drawK1038(); return; }   /* CAD-1038：キッチンは「こんな感じ」で選べるかんたんな画面から */
    if (q1028On()){ if (!st.sd740){ var e28 = start740(); if (e28){ goFile740(e28); return; } } drawQ1028(); return; }   /* CAD-1028：室内ドアは、絵で選ぶかんたんな画面から */
    if (stepOn740()){ if (!st.sd740){ var e740 = start740(); if (e740){ goFile740(e740); return; } }
      if (st.planOk && st.pk931 !== st.ent.file && (st.d.pick || []).some(function(p){ return p.id === "plan"; })){ st.pk931 = st.ent.file; st.dn740 = st.dn740 || {}; st.dn740.plan = 1; fix740(); }   /* CAD-931：形で決めたプランは「決めた事」に（選び直しは上から） */
      drawStep740(); return; }
    var d = st.d, P = priced(d), h = "<h3>" + (st.planOk ? "キッチンを選ぶ" : d.src1140 ? "メーカーのセット品を選ぶ" : "カタログから選ぶ") + "</h3>";
    if (d.kit1148){ var Tk = total(d, st.sel, st.ad); h += "<p class='hint' style='margin:2px 0 6px'>長さ " + d.kit1148.L.toLocaleString("ja-JP") + "mm を、棒と受け金物で組んだ値段です" + (Tk && Tk.row ? "：" + esc(Tk.row.hinban || "") : "") + "（受けは" + "ピッチごと・棒は切って使う）</p>"; }   /* CAD-1149 */
    if (d.src1144 && st.sa && st.sa.k === "aircon"){ var jo44 = jo1144(st.sa); if (jo44 > 0) h += "<p class='hint' style='margin:2px 0 6px'>付けた部屋は約" + (Math.round(jo44 * 10) / 10) + "畳。合う機種を先に選んでいます。</p>"; }   /* CAD-1144 */
    if (d.src1140) h += "<p class='hint' style='margin:2px 0 6px'>この棚の幅（内々 " + shelfW1140(st.sa).toLocaleString("ja-JP") + "mm）から、間口「" + esc(vname(d, "size", st.sel.size)) + "」用を出しています。奥行はセットの決まった寸法です（カタログで確かめてください）。</p>";   /* CAD-1140 */
    if (st.L.length > 1 && (st.ent.group === "サッシ" || st.ent.group === "勝手口ドア")){   /* CAD-715：窓は「シリーズ」と「形」に分けて小分けに */
      var lines = [], ln = lineOf(st.ent); st.L.forEach(function(e){ var l = lineOf(e); if (lines.indexOf(l) < 0) lines.push(l); });
      if (lines.length > 1) h += chips("__line", "シリーズ", lines.map(function(l){ return { id: l, name: l }; }), ln);
      var TY = st.L.filter(function(e){ return lineOf(e) === ln; });
      if (TY.length > 1) h += chips("__series", "形", TY.map(function(e){ return { id: e.file, name: typeOf(e) }; }), st.ent.file);
    }
    else if (st.L.length > 1){
      var MKS = [], cm = mkName(st.ent.maker); st.L.forEach(function(e){ var m = mkName(e.maker); if (MKS.indexOf(m) < 0) MKS.push(m); });   /* CAD-848：メーカー → シリーズの順に小分け */
      if (MKS.length > 1) h += chips("__maker", "メーカー", MKS.map(function(m){ return { id: m, name: m }; }), cm);
      var SL = MKS.length > 1 ? st.L.filter(function(e){ return mkName(e.maker) === cm; }) : st.L;
      if (SL.length > 1) h += chips("__series", "シリーズ", SL.map(function(e){ return { id: e.file, name: (MKS.length > 1 ? "" : mkName(e.maker) + " ") + (e.seriesName || e.series) }; }), st.ent.file);
      else h += "<div style='font-size:13px;color:var(--sub,#5B6673);margin:4px 2px'>" + esc(seriesTitle(d)) + "</div>";
    }
    else h += "<div style='font-size:13px;color:var(--sub,#5B6673)'>" + esc(mkName(d.maker) + "　" + seriesTitle(d)) + "</div>";
    P.forEach(function(p, i){ if ((p.values || []).length < 2) return; var R = rowsFor(d, st.sel, i), ok = {}; R.forEach(function(r){ ok[r[p.id]] = 1; }); h += chips(p.id, shortP(p), p.values.filter(function(v){ return ok[v.id] && !(p.id === "plan" && st.planOk && !st.planOk(v)); }).map(shortV), st.sel[p.id], null); });
    (d.adds || []).forEach(function(a){ if (a.always && Array.isArray(a.match)){ var av = alwaysV(a, st.sel); h += '<div style="margin:6px 2px;font-size:12.5px;font-weight:700;color:' + (av ? "var(--sub,#5B6673)" : "#B91C1C") + '">＋' + esc(a.name) + "：" + (av ? (+av.teika || 0).toLocaleString("ja-JP") + "円（自動で足す）" : "この組み合わせの値段がありません") + "</div>"; return; }
      if (Array.isArray(a.match)){ var mid = matchId(a, st.sel), mv = (a.values || []).filter(function(x){ return x.id === mid; })[0]; if (st.ad[a.id] && (!mv || st.ad[a.id] !== mv.id)) st.ad[a.id] = mv ? mv.id : ""; h += chips("__add:" + a.id, a.name, [{ id: "", name: "なし" }].concat(mv ? [{ id: mv.id, name: "あり（+" + (+mv.teika || 0).toLocaleString("ja-JP") + "）" }] : []), st.ad[a.id] || "", null); return; }
      var vs852 = (a.values || []).filter(function(v){ return fitSel852(d, v, st.sel); }); if (st.ad[a.id]) st.ad[a.id] = remap852(d, a, st.ad[a.id], st.sel);
      var nid852 = (vs852.filter(function(v){ return v.id === "none" || v.name === "なし"; })[0] || {}).id;
      h += chips("__add:" + a.id, a.name, (a.included != null || a.id === "handle" || nid852 ? [] : [{ id: "", name: "なし" }]).concat(vs852.map(function(v){ var df = addDiff(a, v.id); return { id: v.id, name: (v.name || v.hinban || v.id) + (df ? "（" + (df > 0 ? "+" : "−") + Math.abs(df).toLocaleString("ja-JP") + "）" : "") }; })), st.ad[a.id] || nid852 || "", null); });
    (d.pick || []).forEach(function(p){ if (P.indexOf(p) < 0 && (p.values || []).length > 1) h += chips(p.id, p.name + (p.price === false ? "（値段は同じ）" : ""), p.values, st.sel[p.id], null); });
    var T = total(d, st.sel, st.ad), mk = mkName(d.maker), rt = rateD(d, mk, d.group || (st.ent && st.ent.group));
    h += "<div style='margin-top:12px;padding:10px;border-radius:10px;background:#F3F7FC;font-size:14px;line-height:1.6'>" + (T && isNet1141(d) ? "ネット価格（参考） <b>" + T.teika.toLocaleString("ja-JP") + "円</b>（通販の値段・掛率なし）" : T ? "定価 <b>" + T.teika.toLocaleString("ja-JP") + "円</b> × 掛率 " + rt + "%（" + esc(mk) + "）＝ <b>" + Math.round(T.teika * rt / 100).toLocaleString("ja-JP") + "円</b>" : "この組み合わせはカタログにありません") + "<div style='font-size:11px;color:var(--sub,#5B6673)'>" + esc(d.src || "") + "（" + esc(d.year || "") + "・" + esc(d.tax || "") + "）" + (isNet1141(d) ? "" : "　掛率は単価表の「掛率の設定」で変えられます") + "</div></div>";
    h += "<div class='row' style='margin-top:10px;display:flex;gap:8px'><button type='button' class='btn' id='c705ok' style='flex:1;min-height:46px'" + (T ? "" : " disabled") + ">これにする</button>" + (st.sa.cat705 ? "<button type='button' class='btn sub' id='c705rm' style='min-height:46px'>カタログを外す</button>" : "") + "<button type='button' class='btn sub' id='c705x' style='min-height:46px'>閉じる</button></div>";
    $("mbox").innerHTML = h;
    $("mbox").querySelectorAll("[data-c705]").forEach(function(b){ b.onclick = function(){
      var pid = b.dataset.c705, v = b.dataset.v;
      if (pid === "__line"){ var e0 = st.L.filter(function(x){ return lineOf(x) === v; }), ty0 = typeOf(st.ent), e1 = e0.filter(function(x){ return typeOf(x) === ty0; })[0] || pickEnt(st.sa, e0); if (e1) v = e1.file; pid = "__series"; }
      if (pid === "__maker"){ var em = st.L.filter(function(x){ return mkName(x.maker) === v; })[0]; if (!em) return; v = em.file; pid = "__series"; }
      if (pid === "__series"){ var e = st.L.filter(function(x){ return x.file === v; })[0]; if (!e) return; loadFile(e.file).then(function(dd){ var sh40 = !!(st.sa && SHK1140[st.sa.k] && e.group === "収納部材"); if (sh40) dd = shelfPrep1140(dd, st.sa) || dd; var it44 = !!(st.sa && IT1144[st.sa.k] && (e.group === "エアコン" || e.group === "インターホン")); if (it44) dd = itemPrep1144(dd);   /* CAD-1144 */ var p46 = st.ek1146 && PREP1146[st.ek1146]; if (p46) dd = p46(dd, st.sa) || dd;   /* CAD-1146 */   /* CAD-1140：棚のセット品はメーカーを替えても、その棚に合う物だけ */
        st.ent = e; st.d = dd; st.sel = {}; st.ad = {}; (dd.adds || []).forEach(function(a){ st.ad[a.id] = addDefault(a); }); if (sh40) shelfSel1140(dd, st.sa, st.sel, st.ad); else if (it44) itemSel1144(dd, st.sa, st.sel); else if (p46 && SEL1146[st.ek1146]) SEL1146[st.ek1146](dd, st.sa, st.sel); else if (p46) fix(dd, st.sel); else { sizeFromDoor(dd, st.sel, st.sa); fix(dd, st.sel); } draw(); }); return; }
      if (pid.indexOf("__add:") === 0) st.ad[pid.slice(6)] = v; else st.sel[pid] = v;
      fix(st.d, st.sel); draw();
    }; });
    bindEnd705();
  }
  function bindEnd705(){
    if ($("c705x")) $("c705x").onclick = function(){ $("modal").hidden = true; st = null; };
    if ($("c705rm")) $("c705rm").onclick = function(){ live705(); try { pushUndo(); var exi = st.exi; delete st.sa.cat705; save(); if (typeof drawPlan === "function") drawPlan(); if (exi != null && typeof drawExtras === "function") drawExtras(); } catch(e){} $("modal").hidden = true; st = null; };
    if ($("c705ok")) $("c705ok").onclick = function(){
      live705(); var T2 = total(st.d, st.sel, st.ad); if (!T2) return;
      try {
        pushUndo();
        (function(){ var pw = (st.d.pick || []).filter(function(x){ return x.id === "sizeW"; })[0], ph = (st.d.pick || []).filter(function(x){ return x.id === "sizeH"; })[0];
          var vw = pw && (pw.values || []).filter(function(x){ return x.id === st.sel.sizeW; })[0], vh = ph && (ph.values || []).filter(function(x){ return x.id === st.sel.sizeH; })[0];
          if (st.ent.group === "内窓") return;   /* 内窓は今ある窓の内側に付けるので、図面の窓の大きさは変えない */
          if (vw && +vw.outW > 0) st.sa.w = +vw.outW; if (vh && +vh.outH > 0) st.sa.h = +vh.outH; })();   /* CAD-715：図面の窓をカタログの基本寸法（枠外）に合わせる */
        var pv726 = function(id){ var p0 = (st.d.pick || []).filter(function(x){ return x.id === id; })[0]; return p0 && (p0.values || []).filter(function(v){ return v.id === st.sel[id]; })[0]; };   /* CAD-727：立体の扉にデザインと色を出すための控え（Fable の頼み） */
        var dz726 = pv726("design"), cl726 = pv726("color");
        st.sa.cat705 = { net1141: isNet1141(st.d) ? 1 : 0, shape: (dz726 && dz726.shape) || "", colorName: (cl726 && cl726.name) || "", colorHex: (cl726 && colHex941(cl726)) || "", grp: st.ent.group || "", file: st.ent.file, maker: mkName(st.d.maker), label: label(st.d, st.ent, st.sel, st.ad), teika: T2.teika, sel: Object.assign({}, st.sel), adds: Object.assign({}, st.ad), year: st.d.year || "", src: st.d.src || "", hinban: T2.row.hinban || "",
          shikii: T2.row.shikii === true ? true : T2.row.shikii === false ? false : (/[＋+]\s*敷居\s*[）)]/.test(String(st.d.note || "")) ? true : null) };   /* CAD-1126（翔伍 12/15「ドアのセットで敷居があるやつだけ敷居あり」）：セットに敷居が入っているか（データの shikii、無ければカタログの注記「…＋敷居）」）。分からない時は null */
        if (st.exi != null && st.sel.size && ["1216", "1616", "1620"].indexOf(st.sel.size) >= 0) st.sa.size = st.sel.size;   /* CAD-741：浴室の基準サイズも合わせる */
        save(); if (typeof drawPlan === "function") drawPlan(); try { if (st.exi != null && typeof drawExtras === "function") drawExtras(); } catch(x){}
      } catch(e){ try { console.warn("[CAT705] 選ぶ", e); } catch(x){} }
      var dn931 = st && st.done931, sa931 = st && st.sa, pn931 = ""; try { var pp = (st.d.pick || []).filter(function(p){ return p.id === "plan"; })[0], pv = pp && (pp.values || []).filter(function(v){ return v.id === st.sel.plan; })[0]; pn931 = pv ? pv.name : ""; } catch(e){}
      $("modal").hidden = true; st = null; try { window.SND1047 && SND1047.play("ok"); } catch(e){}   /* CAD-1047：決めた音 */
      if (dn931){ try { dn931(sa931, kf931(pn931)); } catch(e){} return; }   /* CAD-931：図面のキッチン */
      try { if (typeof toast === "function") toast("カタログの品にしました（見積は定価×掛率）"); } catch(e){}
    };
  }
  /* ---------- CAD-740：玄関ドア・勝手口ドアは「1つずつ決める」（2026-11-27 Claude/Opus）----------
     翔伍の決まり：選ぶ時は一度にたくさん出さず、小分けにして1つずつ（玄関→種類→開き方→大きさ）。決まっていない人のためにスキップ（とりあえず置ける）。
     ・上に「決めた事」を並べ、押すとそこへ戻る。下に［もどる］［スキップ（とりあえずこれで）］［やめる］。
     ・組み合わせが無い物、足す部材の値段が無くなる物（＝あり得ない組）は出さない。
     ・鍵が手動の時は FamiLock のキーセットを出さない。顔認証は AC100V式 の時だけ。顔認証の時は通常のハンドル・シリンダーを足さない（じゅうちゃんのメモ／カタログの決まり）。 */
  var ORD740 = ["open", "design", "spec", "glass", "dan", "sizeH", "color", "entry", "kaihei"];
  var HINT740 = {
    open: "今の図面の扉の形から、近い物を先に選んであります",
    dan: "k4仕様＝山口など温かい地域の標準の断熱／k2仕様＝さらに断熱が高い（寒い地域・こだわる人向け）",
    sizeH: "扉の高さ（今の玄関の高さで決まります。測ってから選び直せます）",
    entry: "手動＝ふつうの鍵／FamiLock＝カード・タグ・スマホで開く電気錠（電池式は配線いらず、AC100V式は電気工事が要る）",
    kaihei: "自動開閉は AC100V式 の時だけ選べます",
    size: "今の浴室の大きさに近い物を選びます（1616＝1坪）。壁の中の寸法は、図面と必ず合わせてください",
    door: "ドアの位置の記号です（値段は同じ）。分からなければスキップしてください",
    glass: "Low-E＝断熱の高いガラス／安全合わせ＝割れても飛び散りにくい"
  };
  var LINEHINT740 = { "ジエスタ2": "新築・建て替え向けの玄関ドア", "リシェント": "リフォーム用。今の枠の上から付けるので、壁を壊さず1日で交換できる" };
  function stepOn740(){ return !!(st && st.ent && (st.ent.group === "玄関ドア" || st.ent.group === "勝手口ドア" || st.ent.group === "ユニットバス" || STEP941.indexOf(st.ent.group) >= 0 || EQGRP848.indexOf(st.ent.group) >= 0) && !st.flat740); }
  var STEP941 = ["室内ドア", "収納扉", "クローゼット", "襖・障子"];   /* CAD-941（翔伍 12/07「わかりにくい」）：室内ドア・収納も1つずつ決める小分けに */   /* CAD-848：設備も小分けで */
  var EQGRP848 = ["風呂", "キッチン", "トイレ", "洗面化粧台", "手洗い器", "給湯器"];
  function isUb741(){ return !!(st && st.ent && st.ent.group === "ユニットバス"); }
  /* CAD-1027（翔伍 12/08「ラシッサDとSの時点でなに？何がちがうかもわからない」）：商品（シリーズ）の違いを、カタログの札（グレード・特長）と、選べる形（Vレール・アウトセットなど）から一行で出す */
  function lineHint1027(l, LK){
    var E = (LK || []).filter(function(e){ return lineOf(e) === l; }); if (!E.length) return "";
    var gc = {}, fc = {}, ty = [];
    E.forEach(function(e){ var t = e.tags || {}; if (t.grade) gc[t.grade] = (gc[t.grade] || 0) + 1; (t.feat || []).forEach(function(f){ fc[f] = (fc[f] || 0) + 1; });
      var m = nm(e).match(/（([^）]+)）/); if (/可動間仕切/.test(nm(e))){ if (ty.indexOf("可動間仕切り") < 0) ty.push("可動間仕切り"); } else if (m) m[1].replace(/方式/g, "").split("・").forEach(function(x){ x = x.trim(); if (x && ty.indexOf(x) < 0) ty.push(x); }); });
    var g = Object.keys(gc).sort(function(a, b){ return gc[b] - gc[a]; })[0] || "", f = Object.keys(fc).filter(function(k){ return fc[k] * 2 >= E.length; }).slice(0, 2), out = [];
    if (g) out.push(g + "グレード"); if (f.length) out.push(f.join("、"));
    if (ty.length && ty.length < 6) out.push(ty.join("・") + (ty.length > 1 ? "から選べる" : ""));
    if (E.length === 1 && E[0].tags && E[0].tags.say) out.push(E[0].tags.say);
    return out.join("｜");
  }
  function kind740(e){ return /引戸/.test(nm(e)) ? "引戸" : "ドア"; }
  function fileName740(e){ var n = nm(e).replace(/^\S+\s+/, "").replace(/^(玄関ドア\d*|玄関引戸\d*|勝手口ドア)\s*/, ""); return n || nm(e); }
  function pickById740(d, id){ return (d.pick || []).filter(function(p){ return p.id === id; })[0]; }
  function pickOrder740(d){
    var ids = (d.pick || []).map(function(p){ return p.id; });
    return ORD740.filter(function(k){ return ids.indexOf(k) >= 0; }).concat(ids.filter(function(k){ return ORD740.indexOf(k) < 0; }));
  }
  function isPricedId740(d, id){ return priced(d).some(function(p){ return p.id === id; }); }
  /* その項目で選べる値（決めた事と合う行があり、足す部材の値段も無くならない物） */
  function okVals740(pid, dn2){
    var d = st.d, p = pickById740(d, pid); if (!p) return [];
    var dn = dn2 || st.dn740 || {}, R = d.base || [];
    priced(d).forEach(function(q){ if (q.id !== pid && dn[q.id] && st.sel[q.id] != null) R = R.filter(function(r){ return r[q.id] === st.sel[q.id]; }); });
    var pr = isPricedId740(d, pid), have = {};
    if (pr) R.forEach(function(r){ have[r[pid]] = 1; });
    return (p.values || []).filter(function(v){
      if (pid === "plan" && st.planOk && !st.planOk(v)) return false;   /* CAD-931：選んだ形のプランだけ */
      if (pr && !have[v.id]) return false;
      if (v.only && Object.keys(v.only).some(function(k){ return st.sel[k] != null && (v.only[k] || []).indexOf(st.sel[k]) < 0; })) return false;   /* CAD-1029：その色が選べるレーベルだけ（ラシッサDの色はレーベルごと） */
      if (/AC100V式のみ/.test(v.name || "") && st.sel.entry && st.sel.entry !== "ac100v") return false;
      var s2 = Object.assign({}, st.sel); s2[pid] = v.id;
      return (d.adds || []).every(function(a){
        if (!(a.always && Array.isArray(a.match)) || a.match.indexOf(pid) < 0) return true;
        if (!a.match.every(function(k){ return k === pid || dn[k]; })) return true;
        return !!alwaysV(a, s2);
      });
    });
  }
  /* 決めていない所を、決めた事に合う値へ寄せる（決めた所は動かさない） */
  function fix740(){
    var d = st.d, dn = st.dn740 || {}, order = pickOrder740(d), tmp = Object.assign({}, dn);   /* CAD-941：前に埋めた項目も条件に入れる（スキップで、ありえない組み合わせ＝値段なし になっていた） */
    order.filter(function(k){ return !dn[k]; }).forEach(function(k){
      var ok = okVals740(k, tmp); if (!ok.length){ if (st.planOk && isPricedId740(d, k)) delete st.sel[k]; return; }   /* CAD-931：そのプランに無い項目（アイランドのグレード等）は外す */
      if (!ok.some(function(v){ return v.id === st.sel[k]; })) st.sel[k] = ok[0].id;
      tmp[k] = 1;
    });
    keyRule740(); reqFix740();
  }
  function manualKey740(){ return st.sel.entry === "shudo" || st.sel.entry === "manual"; }
  function keyRule740(){
    var ks = (st.d.adds || []).filter(function(a){ return a.id === "keyset"; })[0]; if (!ks) return;
    if (manualKey740() && st.ad.keyset) st.ad.keyset = "";
    if (st.ad.keyset === "face" && st.sel.entry !== "ac100v") st.ad.keyset = "";
  }
  function reqFix740(){
    (st.d.adds || []).forEach(function(a){ if (a.always) return; var vs = addVals740(a);
      if (!vs.some(function(v){ return v.id === st.ad[a.id]; })) st.ad[a.id] = reqAdd740(a) ? (vs[0] ? vs[0].id : "") : (vs.some(function(v){ return v.id === "none"; }) ? "none" : ""); });
  }
  /* 付ける物（なしでもよい物）。鍵の種類で出す物を絞る */
  function optAdds740(){
    return (st.d.adds || []).filter(function(a){
      if (a.always) return false;
      if ((a.id === "keyset" || a.id === "tenkey") && st.sel.entry && manualKey740()) return false;
      return (a.values || []).some(function(v){ return v.id !== "none"; });
    });
  }
  /* 「P11〜P29型用」のように型の範囲が名前にある物は、選んだデザインが範囲に入る物だけ */
  function fitDesign740(v){
    var m = String(v.name || "").match(/([A-Z]+)(\d+)〜([A-Z]+)?(\d+)型用/), dz = String(st.sel.design || "").match(/^([A-Z]+)(\d+)/);
    if (!m || !dz) return true;
    return dz[1] === m[1] && +dz[2] >= +m[2] && +dz[2] <= +m[4];
  }
  function fitSize741(v){
    var m = String(v.name || "").match(/（([\dS・]+)サイズ）/); if (m && st.sel.size && m[1].split("・").indexOf(st.sel.size) < 0) return false;
    if (/シャワーシステム選択時/.test(v.name || "")){ var su = (st.d.adds || []).filter(function(a){ return a.id === "suisen"; })[0], cv = su && (su.values || []).filter(function(x){ return x.id === st.ad.suisen; })[0]; if (!(cv && /シャワーシステム/.test(cv.name || ""))) return false; }
    return true;
  }
  function reqAdd740(a){ return a.id === "handle" && !a.always; }   /* 引戸のハンドルは必ず要る（なしは出さない） */
  function addVals740(a){
    var vs = (a.values || []).filter(function(v){ return !(a.id === "keyset" && v.id === "face" && st.sel.entry !== "ac100v") && fitDesign740(v) && fitSize741(v) && fitSel852(st.d, v, st.sel) && !(reqAdd740(a) && v.id === "none"); });
    if (st.ad && st.ad[a.id]) st.ad[a.id] = remap852(st.d, a, st.ad[a.id], st.sel);
    var hasNone = noneOf852(vs);
    return (a.included != null || a.id === "handle" || hasNone ? [] : [{ id: "", name: "なし" }]).concat(vs);
  }
  /* 段の一覧（毎回作り直す） */
  function steps740(){
    var S = [], sd = st.sd740 || {}, L = st.L;
    var kinds = []; L.forEach(function(e){ var k = kind740(e); if (kinds.indexOf(k) < 0) kinds.push(k); });
    var K = kind740(st.ent), LK = L.filter(function(e){ return kind740(e) === K; });
    var mks = []; LK.forEach(function(e){ var m = mkName(e.maker); if (mks.indexOf(m) < 0) mks.push(m); });   /* CAD-848：メーカーがいくつもある時は、先にメーカー */
    if (mks.length > 1){ var cm = mkName(st.ent.maker); S.push({ id: "__maker", name: "メーカー", vals: mks.map(function(m){ return { id: m, name: m }; }), cur: cm, done: sd.maker }); LK = LK.filter(function(e){ return mkName(e.maker) === cm; }); }
    if (kinds.length > 1) S.push({ id: "__kind", name: "形", vals: kinds.map(function(k){ return { id: k, name: k === "引戸" ? "引戸（引き戸）" : "ドア（開き戸）" }; }), cur: K, done: sd.kind });
    var lines = []; LK.forEach(function(e){ var l = lineOf(e); if (lines.indexOf(l) < 0) lines.push(l); });
    var ln = lineOf(st.ent), LL = LK.filter(function(e){ return lineOf(e) === ln; });
    if (lines.length > 1) S.push({ id: "__line", name: "商品", vals: lines.map(function(l){ return { id: l, name: l, sub: LINEHINT740[l] || lineHint1027(l, LK) }; }), cur: ln, done: sd.line });
    if (LL.length > 1) S.push({ id: "__file", name: isUb741() ? "タイプ" : /^ジエスタ/.test(ln) ? "型の組" : "仕様", vals: LL.map(function(e){ return { id: e.file, name: fileName740(e) }; }), cur: st.ent.file, done: sd.file });
    var dn = st.dn740 || {};
    pickOrder740(st.d).forEach(function(pid){
      var p = pickById740(st.d, pid); if (!p || (p.values || []).length < 2) return;
      var ok = okVals740(pid); if (ok.length < 2) return;   /* 選べる物が1つなら聞かない */
      if (pid === "open" && ok.some(function(v){ return RM740.test(v.name || ""); })){   /* 開き方とランマを分けて聞く（14個→7個＋あり／なし） */
        var cv = ok.filter(function(v){ return v.id === st.sel.open; })[0], cb = cv ? baseOf740(ok, cv) : null, base = ok.filter(function(v){ return !RM740.test(v.name || ""); });
        S.push({ id: "open", name: p.name || "開き方", vals: base, cur: cb && cb.id, done: dn.open, hint: HINT740.open });
        if (cb && rmOf740(ok, cb)) S.push({ id: "__ranma", name: "ランマ（扉の上の明かり窓）", vals: [{ id: "0", name: "ランマなし" }, { id: "1", name: "ランマ付" }], cur: cv && RM740.test(cv.name || "") ? "1" : "0", done: sd.ranma });
        return;
      }
      S.push({ id: pid, name: p.name || pid, vals: pid === "sizeW" || pid === "sizeH" ? ok.map(shortV) : ok.map(function(v){ return +v.outW > 0 && pid === "open" ? { id: v.id, name: v.name + "（幅" + (+v.outW).toLocaleString("ja-JP") + "）", shape: v.shape } : v; }), cur: st.sel[pid], done: dn[pid], hint: HINT740[pid] || (p.price === false ? "値段は同じです" : "") });
    });
    if (optAdds740().length) S.push({ id: "__adds", name: "付ける物", done: sd.adds });
    S.push({ id: "__ok", name: "確認" });
    return S;
  }
  var RM740 = /\s*ランマ付$/;
  function baseOf740(ok, v){ if (!RM740.test(v.name || "")) return v; var n = v.name.replace(RM740, ""); return ok.filter(function(x){ return x.name === n; })[0] || v; }
  function rmOf740(ok, b){ return ok.filter(function(x){ return RM740.test(x.name || "") && x.name.replace(RM740, "") === b.name; })[0] || null; }
  function curStep740(S){ for (var i = 0; i < S.length; i++) if (!S[i].done && S[i].id !== "__ok") return i; return S.length - 1; }
  var BTN740 = "min-height:44px;padding:6px 14px;font-size:15px;text-align:left;white-space:normal;width:auto;max-width:100%;flex:0 1 auto";
  /* CAD-903：選択肢に絵（じゅうちゃんが pick の values に書いた "img"。枝 data の場所）があれば、ボタンの左に出す */
  var IMG903 = (window.DATA1212 || "data/").replace(/data\/$/, "");   /* 絵の名前（v.img）が data/ から始まるので、その手前まで */
  function img903(v){ return (v && typeof v.img === "string" && /^data\/[\w\-\/.]+\.(png|jpe?g|webp)$/i.test(v.img)) ? "<img src='" + IMG903 + v.img + "' alt='' loading='lazy' style='flex:0 0 auto;width:52px;height:52px;object-fit:contain;border-radius:6px;background:#F4F1EA' onerror=\"this.remove()\">" : ""; }
  /* CAD-1026（翔伍 12/08「これ俺でもなに？ってなる」）：カタログの専門の名前（Vレール方式・アウトセットなど）に、押す前に分かる短い説明を付ける。上から順に最初に当たった物 */
  var DESC1026 = [
    [/可動間仕切/, "部屋を仕切る大きい引き戸。開けると2部屋が1つになる"],
    [/天井埋込/, "天井にレールを埋めて吊る。床も天井もすっきり（天井の下地工事が要る）"],
    [/アウトセット/, "壁の外にレールを付けて吊る。壁を壊さず付けられる（リフォーム向き）。すき間から音・光がもれやすい"],
    [/引き?込/, "開けると戸が壁の中に入る引き戸"],
    [/上吊|吊り?戸/, "上のレールに吊る引き戸。床にレールが無く、つまずかない・掃除が楽"],
    [/Vレール/, "床に細いレールを付けて走る、いちばん多い引き戸"],
    [/^(?!.*網戸).*引違/, "2枚の戸を左右どちらにも開けられる"],
    [/片引/, "1枚の戸を横にすべらせて開ける"],
    [/親子(?!入隅)(ドア)?$/, "大きい扉と小さい扉の2枚。ふだんは大きい方だけ開ける"],
    [/両開/, "2枚の扉を両側へ開く"],
    [/^開き戸|片開き/, "扉を手前か奥へ開く、いちばん普通のドア"],
    [/^折戸|折れ戸/, "折りたたんで開く戸（クローゼットに多い）"],
    [/ノンケーシング/, "枠のまわりに額縁が無い、すっきりした枠（クロスで巻き込む）"],
    [/ケーシング/, "枠のまわりに額縁が付く枠。角のクロスが傷みにくい"],
    [/ハイドア/, "天井近くまである背の高いドア（上の壁が無くすっきり）"],
    [/ソフトモーション/, "引出しが最後はゆっくり静かに閉まる"]
  ];
  function desc1026(n){ n = String(n || ""); for (var i = 0; i < DESC1026.length; i++) if (DESC1026[i][0].test(n)) return DESC1026[i][1]; return ""; }
  function vbtn740(sid, v, on){
    var im = pic941(sid, v, true);
    if (!v.sub){ var ds1026 = desc1026(v.name); if (ds1026) v = Object.assign({}, v, { sub: ds1026 }); }
    return "<button type='button' class='btn sub' data-s740='" + esc(sid) + "' data-v='" + esc(v.id) + "' style='" + BTN740 + ";" + (on ? "background:#E6EFFA;border-color:var(--ai,#2563B0);color:var(--ai,#2563B0);" : "") + (im ? "display:inline-flex;align-items:center;gap:8px;padding:4px 12px 4px 6px;" : "") + "'>" + im + "<span>" + esc(v.name) + (v.sub ? "<br><span style='font-size:12px;font-weight:600;color:var(--sub,#5B6673)'>" + esc(v.sub) + "</span>" : "") + "</span></button>";
  }
  /* ---------- CAD-1028（翔伍 12/08「アプリなんだからもっと直感的に選べる様に。カタログから選ぶのと一緒どころかそれ以下」→ 案に「いいやん。やって下さい」）----------
     室内ドアは、商品名ではなく「どう開く？」「見た目（デザインの絵・色）」「お値段（お手頃・標準・こだわり）」を絵で選ぶ。
     押すたびに、立体・図面のその扉がその場で変わる（試しに見せるだけ。［これにする］で決まる／［やめる］で元に戻る）。
     商品名・メーカーは最後に小さく。細かく決めたい人は［くわしく］から今までの1つずつ決める画面へ。 */
  var GR1028 = [["普及", "お手頃"], ["中級", "標準"], ["高級", "こだわり"]];
  var Q1030 = ["室内ドア", "収納扉", "クローゼット", "襖・障子", "玄関ドア", "勝手口ドア", "風呂", "ユニットバス", "トイレ", "洗面化粧台", "手洗い器", "給湯器", "サッシ", "内窓", "外窓交換"];   /* CAD-1035：窓（サッシ・内窓・外窓交換）も */   /* CAD-1030（翔伍「ドアと同じ様な決め方を（ほかのカタログも）」）：かんたんな選ぶ画面を広げる。図面のキッチン（形で絞る）は今まで通り */
  function q1028On(){ return !!(st && st.ent && st.q1028 !== 0 && !st.planOk && (Q1030.indexOf(st.ent.group) >= 0 || (st.exi != null && Q1030.indexOf(String(st.d && st.d.group || "")) >= 0))); }
  function isSash1030(){ return st.exi == null && (S.sashes || []).indexOf(st.sa) >= 0; }
  function grade1028(e){ return (e && e.tags && e.tags.grade) || ""; }
  function lvOf1028(l, Lm){ var gc = {}; Lm.filter(function(e){ return lineOf(e) === l; }).forEach(function(e){ var g = grade1028(e); if (g) gc[g] = (gc[g] || 0) + 1; }); var g = Object.keys(gc).sort(function(a, b){ return gc[b] - gc[a]; })[0] || "中級"; for (var i = 0; i < GR1028.length; i++) if (GR1028[i][0] === g) return i; return 1; }
  function icon1028(k, on){ var c = on ? "#1F6FB5" : "#5B6673";
    return k === "引戸" ? "<svg width='44' height='40' viewBox='0 0 44 40'><rect x='9' y='4' width='14' height='26' fill='none' stroke='" + c + "' stroke-width='1.6'/><rect x='19' y='6' width='14' height='24' fill='#fff' stroke='" + c + "' stroke-width='1.6'/><path d='M14 36H32M28 33L32 36L28 39' fill='none' stroke='" + c + "' stroke-width='1.4'/></svg>"
      : "<svg width='44' height='40' viewBox='0 0 44 40'><rect x='12' y='4' width='16' height='28' fill='none' stroke='" + c + "' stroke-width='1.6'/><path d='M28 32A16 16 0 0 0 14 16' fill='none' stroke='" + c + "' stroke-width='1.2' stroke-dasharray='3 2'/></svg>"; }
  /* ---------- CAD-1035（翔伍 12/09「かんたんな選ぶ画面」）：窓も「どう開く？（絵）→ 見た目（色）→ ガラス（ふつうの言葉）→ お値段」。大きさは図面の窓に合わせたまま ---------- */
  var WG1035 = ["サッシ", "内窓", "外窓交換"];
  function isWin1035(){ return !!(st && st.ent && WG1035.indexOf(st.ent.group) >= 0); }
  function wk1035(e){ var n = nm(e); return /上げ下げ/.test(n) ? "上げ下げ" : /縦すべり/.test(n) ? "縦すべり出し" : /横すべり|すべり出し/.test(n) ? "横すべり出し" : /内倒し|倒し/.test(n) ? "内倒し" : /FIX/.test(n) ? "FIX" : /開き/.test(n) ? "開き" : /ルーバー/.test(n) ? "ルーバー" : /片引き/.test(n) ? "片引き" : "引違い"; }
  function acc1035(e){ var n = nm(e); return /シャッター/.test(n) ? (/電動/.test(n) ? "se" : "sm") : /雨戸/.test(n) ? "am" : /面格子/.test(n) ? "kg" : ""; }
  function kq1035(e){ return isWin1035() ? wk1035(e) + "|" + acc1035(e) : kind740(e); }
  function wicon1035(k, on){ var c = on ? "#1F6FB5" : "#5B6673", f = "<rect x='8' y='5' width='28' height='26' fill='#EAF3FB' stroke='" + c + "' stroke-width='1.6'/>", l = function(d){ return "<path d='" + d + "' fill='none' stroke='" + c + "' stroke-width='1.2'/>"; };
    var g = k === "引違い" ? l("M22 5V31M16 36H28M25 33L28 36L25 39M19 33L16 36L19 39") : k === "上げ下げ" ? l("M8 18H36M40 12V24M37 15L40 12L43 15M37 21L40 24L43 21") : k === "片引き" ? l("M22 5V31M24 36H34M31 33L34 36L31 39")
      : k === "縦すべり出し" || k === "開き" ? l("M36 5L8 18L36 31") : k === "横すべり出し" ? l("M8 31L22 5L36 31") : k === "内倒し" ? l("M8 5L22 31L36 5") : k === "ルーバー" ? l("M11 10H33M11 15H33M11 20H33M11 25H33") : "<text x='22' y='22' text-anchor='middle' font-size='8' font-weight='800' fill='" + c + "'>FIX</text>";
    return "<svg width='44' height='40' viewBox='0 0 44 40'>" + f + g + "</svg>"; }
  function size1028(){ var pw = pickById740(st.d, "sizeW") || pickById740(st.d, "size"), ph = pickById740(st.d, "sizeH"), vw = pw && (pw.values || []).filter(function(x){ return x.id === st.sel[pw.id]; })[0], vh = ph && (ph.values || []).filter(function(x){ return x.id === st.sel.sizeH; })[0];
    var m = vw && String(vw.name || "").match(/(\d{3,4})\s*[×xX]\s*(\d{3,4})/);   /* 「W09（868×2023）」の様に名前に寸法がある時 */
    return { w: vw && +vw.outW > 0 ? +vw.outW : (m ? +m[1] : 0), h: vh && +vh.outH > 0 ? +vh.outH : (m ? +m[2] : 0) }; }
  function nameFor1028(){   /* 選んだ物に合う図面の扉の形（アプリの扉の名前） */
    var K = kind740(st.ent), tp = pickById740(st.d, "type"), tv = tp && (tp.values || []).filter(function(v){ return v.id === st.sel.type; })[0], tn = tv ? String(tv.name || "") : "", fn = nm(st.ent);
    if (K === "ドア") return /親子/.test(tn) ? "親子ドア" : "片開き";
    if (/引違/.test(tn)) return "引違い戸";
    return /上吊|アウトセット|天井/.test(fn) ? "片引き戸（上吊り）" : "片引き戸";
  }
  function kindOfSa1028(sa){ return /引/.test(String(sa.name || "")) ? "引戸" : "ドア"; }
  function restoreQ1028(){ var o = st && st.q1028o; if (!o) return; live705(); var sa = st.sa; if (o.has) sa.cat705 = o.c; else delete sa.cat705; sa.name = o.name; sa.w = o.w; sa.h = o.h; st.q1028o = null; }
  function sync1028(){ try { if (typeof drawPlan === "function") drawPlan(); } catch(e){} try { if (window.RITTAI && RITTAI.sync) RITTAI.sync(); } catch(e){} }
  function preview1028(){   /* その場で見せる（記録はしない。閉じる時に必ず元へ） */
    if (!isSash1030()) return;   /* 設備などは図面の物を替えない（決めた時に替わる） */
    live705(); var sa = st.sa; if (!st.q1028o) st.q1028o = { has: sa.hasOwnProperty("cat705"), c: sa.cat705 ? JSON.parse(JSON.stringify(sa.cat705)) : null, name: sa.name, w: sa.w, h: sa.h };
    var o = st.q1028o, K = kind740(st.ent), dz = pickById740(st.d, "design"), cl = (st.d.pick || []).filter(function(x){ return isColPick941(x.id); })[0];
    var dv = dz && (dz.values || []).filter(function(v){ return v.id === st.sel.design; })[0], cv = cl && (cl.values || []).filter(function(v){ return v.id === st.sel[cl.id]; })[0], sz = size1028();
    sa.cat705 = Object.assign({}, o.c || {}, { shape: (dv && dv.shape) || "", colorName: (cv && cv.name) || "", colorHex: (cv && colHex941(cv)) || "", grp: st.ent.group, file: st.ent.file, preview1028: 1 });
    if (st.ent.group === "室内ドア") sa.name = nameFor1028();
    if (sz.w) sa.w = sz.w; else sa.w = o.w; if (sz.h) sa.h = sz.h; else sa.h = o.h;
    sync1028();
  }
  function pickQ1028(kind, v){   /* kind＝"k"（開き方）／"lv"（お値段）／ピックのid */
    if (kind === "k" || kind === "lv"){
      var mk = st.ent.maker, K = kind === "k" ? (isWin1035() ? v + "|" + acc1035(st.ent) : v) : kq1035(st.ent), LK = st.L.filter(function(e){ return kq1035(e) === K && e.maker === mk; }); if (!LK.length) LK = st.L.filter(function(e){ return kq1035(e) === K; });
      if (!LK.length && isWin1035() && kind === "k") LK = st.L.filter(function(e){ return wk1035(e) === v; });   /* CAD-1035：同じ付属（シャッター等）が無い時は、開き方だけ合わせる */
      var lines = []; LK.forEach(function(e){ var l = lineOf(e); if (lines.indexOf(l) < 0) lines.push(l); });
      var want = kind === "lv" ? +v : lvOf1028(lineOf(st.ent), st.L.filter(function(e){ return e.maker === st.ent.maker; }));
      var ln = lines.filter(function(l){ return lvOf1028(l, LK) === want; })[0] || (lines.indexOf(lineOf(st.ent)) >= 0 ? lineOf(st.ent) : lines[0]);
      var e = LK.filter(function(x){ return lineOf(x) === ln && x.file === st.ent.file; })[0] || LK.filter(function(x){ return lineOf(x) === ln; })[0];
      if (!e) return; if (e.file === st.ent.file){ draw(); return; }
      goFile740(e); return;
    }
    var pk29 = pickById740(st.d, kind), vv29 = pk29 && (pk29.values || []).filter(function(x){ return x.id === v; })[0];
    if (vv29 && vv29.only) Object.keys(vv29.only).forEach(function(k){ if ((vv29.only[k] || []).indexOf(st.sel[k]) < 0){ st.sel[k] = vv29.only[k][0]; done740(k); } });   /* CAD-1029：色を押したら、その色のあるレーベルへ */
    st.sel[kind] = v; done740(kind); fix740(); draw();
  }
  /* CAD-1032（翔伍「（写真は）いれれないから、リンク飛ばしてみせる」）：メーカー公式のWebカタログを開く。選んでいるデザイン・色に url があればそのページ、無ければそのシリーズのカタログ */
  function cat1032(){ var d = st && st.d; if (!d) return ""; var u = "";
    ["design", "color", "type"].forEach(function(k){ if (u) return; var p = pickById740(d, k), v = p && (p.values || []).filter(function(x){ return x.id === st.sel[k]; })[0]; if (v && /^https?:/.test(v.url || "")) u = v.url; });
    if (!u && /^https?:/.test(d.designUrl || "")) u = d.designUrl;
    if (!u && /^https?:/.test(d.catalogUrl || "")) u = d.catalogUrl;
    return u; }
  /* CAD-1043：測った枠の内法（sa.mw・sa.mh）に入る大きさを選ぶ。true＝選べた／false＝入る物が無い／null＝まだ測っていない */
  function fit1043(P){
    P = P || (st.d.pick || []).filter(function(p){ return /size/i.test(p.id) && (p.values || []).some(function(v){ return v.fit; }); });
    var sa = st.sa, mw = +sa.mw || 0, mh = +sa.mh || 0; if (!mw && !mh) return null;
    var inR = function(f, a, lo, hi){ return !a || (f[lo] == null || a >= f[lo]) && (f[hi] == null || a <= f[hi]); }, all = true;
    P.forEach(function(p){ var V = (p.values || []).filter(function(v){ var f = v.fit; if (!f) return false; var useW = p.id !== "sizeH", useH = p.id !== "sizeW"; return (!useW || inR(f, mw, "wMin", "wMax")) && (!useH || inR(f, mh, "hMin", "hMax")); });
      if (!V.length){ all = false; return; } if (!V.some(function(v){ return v.id === st.sel[p.id]; })){ st.sel[p.id] = V[0].id; try { done740(p.id); } catch(e){} } });
    return all;
  }
  function drawQ1028(){
    if (!st.q1028t){ st.q1028t = 1; var tp0 = pickById740(st.d, "type"), on0 = String((st.q1028o && st.q1028o.name) || st.sa.name || "");   /* 最初は、今の図面の扉の形（引違い戸など）に合う種類を選んでおく */
      if (tp0 && /引違/.test(on0)){ var v0 = okVals740("type").filter(function(v){ return /引違/.test(v.name || ""); })[0]; if (v0){ st.sel.type = v0.id; done740("type"); fix740(); } }
      else if (tp0 && /片引き戸|上吊り/.test(on0)){   /* CAD-1071：片引き戸を開いた時は、片引戸（1枚）の種類から。引違い・2枚建に替わって戸袋が無くなるのを防ぐ（翔伍 12/11「吊り元、戸袋の反転が、なくなった」） */
        var cur71 = (tp0.values || []).filter(function(v){ return v.id === st.sel.type; })[0];
        if (!cur71 || !/片引/.test(cur71.name || "") || /枚建/.test(cur71.name || "")){ var v71 = okVals740("type").filter(function(v){ return /片引/.test(v.name || "") && !/枚建/.test(v.name || ""); })[0]; if (v71){ st.sel.type = v71.id; done740("type"); fix740(); } } } }
    var h = "", K = kq1035(st.ent), mk = st.ent.maker, Lm = st.L.filter(function(e){ return e.maker === mk; });
    var kinds = []; st.L.forEach(function(e){ var k = kind740(e); if (kinds.indexOf(k) < 0) kinds.push(k); }); kinds.sort(function(a, b){ return a === "ドア" ? -1 : 1; });
    var tile = "border:1.5px solid var(--line,#DCE3EB);background:#fff;border-radius:12px;font:inherit;font-weight:800;color:var(--ink,#18202A);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;", on = "border-color:#1F6FB5;background:#E6EFFA;color:#1F6FB5;";
    var head = function(t){ return "<div style='font-size:15px;font-weight:900;margin:12px 0 6px'>" + t + "</div>"; };
    var gn30 = isUb741() ? "ユニットバス" : (st.ent.group || "商品"), dr30 = /ドア|扉|クローゼット|襖/.test(gn30);
    h += "<h3 style='margin-bottom:2px'>" + esc(gn30) + "を選ぶ</h3><div style='font-size:12.5px;color:var(--sub,#5B6673)'>" + (isSash1030() ? "押すと、上の立体と図面がすぐ変わります" : "押すと、下の金額がすぐ変わります") + "</div>";
    if (st.ent.group === "室内ドア" && kinds.length > 1){ h += head("どう開く？") + "<div style='display:grid;grid-template-columns:repeat(" + kinds.length + ",1fr);gap:8px'>" + kinds.map(function(k){ return "<button type='button' data-q28='k' data-v='" + k + "' style='" + tile + "min-height:76px;" + (k === K ? on + "' aria-pressed='true" : "") + "'>" + icon1028(k, k === K) + "<span style='font-size:14px'>" + (k === "引戸" ? "横に引く" : "開く") + "</span></button>"; }).join("") + "</div>"; }
    if (isWin1035()){   /* CAD-1035：窓の開き方（今の図面の窓の種類で出せる物だけ） */
      var wa = acc1035(st.ent), wks = []; st.L.forEach(function(e){ if (acc1035(e) !== wa && st.L.some(function(x){ return acc1035(x) === wa; })) return; var k = wk1035(e); if (wks.indexOf(k) < 0) wks.push(k); });
      var wk0 = wk1035(st.ent);
      if (wks.length > 1) h += head("どう開く？") + "<div style='display:grid;grid-template-columns:repeat(" + Math.min(4, wks.length) + ",1fr);gap:8px'>" + wks.map(function(k){ return "<button type='button' data-q28='k' data-v='" + esc(k) + "' style='" + tile + "min-height:74px;" + (k === wk0 ? on + "' aria-pressed='true" : "") + "'>" + wicon1035(k, k === wk0) + "<span style='font-size:12.5px'>" + esc(k) + "</span></button>"; }).join("") + "</div>";
    }
    var ty28 = pickById740(st.d, "type"), tvals = ty28 ? okVals740("type") : [];   /* 標準・表示錠付・トイレ用など（名前がふつうの言葉の物） */
    var op30 = pickById740(st.d, "open"), ovals = op30 ? okVals740("open").filter(function(v){ return !RM740.test(v.name || ""); }) : [];   /* CAD-1030：玄関・勝手口の開き方（片開き・親子・両開きなど） */
    if (ovals.length > 1){ var co30 = ovals.filter(function(v){ return v.id === st.sel.open || (RM740.test(String((op30.values || []).filter(function(x){ return x.id === st.sel.open; }).map(function(x){ return x.name; })[0] || "")) && String(v.name) === String((op30.values || []).filter(function(x){ return x.id === st.sel.open; })[0].name).replace(RM740, "")); })[0];
      h += head("どう開く？") + "<div style='display:flex;flex-wrap:wrap;gap:6px'>" + ovals.map(function(v){ return "<button type='button' data-q28o='" + esc(v.id) + "' style='" + tile + "min-height:40px;padding:4px 12px;font-size:13.5px;" + (co30 === v ? on + "' aria-pressed='true" : "") + "'>" + esc(v.name) + "</button>"; }).join("") + "</div>"; }
    if (tvals.length > 8){   /* 種類が多い時（トイレの型番など）は、2段に分ける：シリーズ → その中の型 */
      var gk30 = function(v){ var n = String(v.name || "").trim(), i = n.lastIndexOf(" "); return i > 0 ? n.slice(0, i) : n; }, gs30 = [], cur30 = tvals.filter(function(v){ return v.id === st.sel.type; })[0], cg30 = cur30 ? gk30(cur30) : "";
      tvals.forEach(function(v){ var g = gk30(v); if (gs30.indexOf(g) < 0) gs30.push(g); });
      if (gs30.length > 1 && gs30.length < tvals.length){
        h += head("種類") + "<div style='display:flex;flex-wrap:wrap;gap:6px'>" + gs30.map(function(g){ var v0 = tvals.filter(function(v){ return gk30(v) === g; })[0]; return "<button type='button' data-q28='type' data-v='" + esc(v0.id) + "' style='" + tile + "min-height:40px;padding:4px 12px;font-size:13.5px;" + (g === cg30 ? on + "' aria-pressed='true" : "") + "'>" + esc(g) + "</button>"; }).join("") + "</div>";
        var sub30 = tvals.filter(function(v){ return gk30(v) === cg30; });
        if (sub30.length > 1) h += "<div style='display:flex;flex-wrap:wrap;gap:6px;margin-top:6px'>" + sub30.map(function(v){ var n = String(v.name).slice(cg30.length).trim() || v.name; return "<button type='button' data-q28='type' data-v='" + esc(v.id) + "' style='" + tile + "min-height:36px;padding:3px 10px;font-size:13px;" + (v.id === st.sel.type ? on + "' aria-pressed='true" : "") + "'>" + esc(n) + "</button>"; }).join("") + "</div>";
        tvals = [];
      }
    }
    if (tvals.length > 1) h += head(dr30 ? "どんなドア？" : "種類") + "<div style='display:flex;flex-wrap:wrap;gap:6px'>" + tvals.map(function(v){ return "<button type='button' data-q28='type' data-v='" + esc(v.id) + "' style='" + tile + "min-height:40px;padding:4px 12px;font-size:13.5px;" + (v.id === st.sel.type ? on + "' aria-pressed='true" : "") + "'>" + esc(v.name) + "</button>"; }).join("") + "</div>";
    var dz = pickById740(st.d, "design"), dvals = dz ? okVals740("design") : [];
    var cl = (st.d.pick || []).filter(function(x){ return isColPick941(x.id); })[0], cvals = cl ? ((cl.values || []).some(function(v){ return v.only; }) ? (cl.values || []) : okVals740(cl.id)) : [];   /* CAD-1029：色はレーベルをまたいで全部見せる（押すとレーベルも替わる） */
    if (dvals.length > 1 || cvals.length > 1){
      h += head("見た目");
      var T31 = total(st.d, st.sel, st.ad), dif31 = function(v){ if (!T31) return ""; var s2 = Object.assign({}, st.sel); s2.design = v.id; var t2 = total(st.d, s2, st.ad); if (!t2) return ""; var d = t2.teika - T31.teika; return d ? (d > 0 ? "+" : "−") + Math.abs(d).toLocaleString("ja-JP") + "円" : ""; };   /* CAD-1031（翔伍「なにがちがうん？」）：見た目が同じでも値段が違う物は、差額と違いの一言を出す */
      if (dvals.length > 1) h += "<div style='display:flex;gap:6px;overflow-x:auto;padding-bottom:4px;-webkit-overflow-scrolling:touch'>" + dvals.map(function(v){ var o2 = v.id === st.sel.design, df = o2 ? "" : dif31(v); return "<button type='button' data-q28='design' data-v='" + esc(v.id) + "' style='" + tile + "flex:0 0 auto;min-width:64px;max-width:96px;padding:6px 4px;" + (o2 ? on + "' aria-pressed='true" : "") + "'>" + (pic941("design", v, true) || "<span style='font-size:11px;font-weight:700;max-width:70px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap'>" + esc(v.name) + "</span>") + (df ? "<span style='font-size:10.5px;font-weight:800'>" + df + "</span>" : "") + (v.shapeNote ? "<span style='font-size:9.5px;font-weight:600;line-height:1.2;white-space:normal'>" + esc(v.shapeNote.replace(/（[^）]*キナリモダン[^）]*）/, "")) + "</span>" : "") + "</button>"; }).join("") + "</div>";
      if (cvals.length > 1) h += "<div style='display:flex;gap:8px;overflow-x:auto;padding:6px 0 4px;-webkit-overflow-scrolling:touch'>" + cvals.map(function(v){ var hx = colHex941(v), o3 = v.id === st.sel[cl.id]; return "<button type='button' data-q28='" + esc(cl.id) + "' data-v='" + esc(v.id) + "' aria-label='" + esc(v.name) + "'" + (o3 ? " aria-pressed='true'" : "") + " style='flex:0 0 auto;border:" + (o3 ? "3px solid #1F6FB5" : "1px solid var(--line,#DCE3EB)") + ";background:#fff;border-radius:12px;padding:3px;display:flex;flex-direction:column;align-items:center;gap:2px;width:62px'>" + (hx ? swatch941(hx, 40) : "<span style='width:40px;height:40px'></span>") + "<span style='font-size:10px;font-weight:700;line-height:1.2;max-width:56px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap'>" + esc(v.name) + "</span></button>"; }).join("") + "</div>";
    }
    var gp35 = isWin1035() ? pickById740(st.d, "glass") : null, gv35 = gp35 ? okVals740("glass") : [];   /* CAD-1035：ガラスはふつうの言葉で */
    if (gv35.length > 1){
      var sn35 = function(n){ return String(n || "").replace(/（[^）]*障子[^）]*）|（乾燥空気）|（中空層：[^）]*）|（アルゴンガス）/g, "").trim(); }, lo35 = function(v){ return /Low-?E|ＬｏｗＥ/i.test(v.name || ""); }, ku35 = function(v){ return /型|フロスト|乳白|すり|和紙|かすみ/.test(v.name || ""); };
      var cg35 = gv35.filter(function(v){ return v.id === st.sel.glass; })[0] || gv35[0];
      if (gv35.length <= 6) h += head("ガラス") + "<div style='display:flex;flex-wrap:wrap;gap:6px'>" + gv35.map(function(v){ return "<button type='button' data-q28='glass' data-v='" + esc(v.id) + "' style='" + tile + "min-height:40px;padding:4px 10px;font-size:13px;" + (v === cg35 ? on + "' aria-pressed='true" : "") + "'>" + esc(sn35(v.name)) + "</button>"; }).join("") + "</div>";
      else {
        var best35 = function(lo, ku){ return gv35.filter(function(v){ return lo35(v) === lo && ku35(v) === ku; }).sort(function(a, b){ return String(a.name).length - String(b.name).length; })[0]; };
        var ax35 = function(title, opts){ var ok = opts.filter(function(o){ return o[2]; }); if (ok.length < 2) return ""; return "<div style='font-size:12.5px;font-weight:800;color:var(--sub,#5B6673);margin:6px 0 4px'>" + title + "</div><div style='display:grid;grid-template-columns:repeat(" + ok.length + ",1fr);gap:6px'>" + ok.map(function(o){ return "<button type='button' data-q28='glass' data-v='" + esc(o[2].id) + "' style='" + tile + "min-height:42px;font-size:13.5px;" + (o[1] ? on + "' aria-pressed='true" : "") + "'>" + o[0] + "</button>"; }).join("") + "</div>"; };
        h += head("ガラス") + ax35("断熱", [["ふつう", !lo35(cg35), best35(false, ku35(cg35))], ["Low-E（高断熱）", lo35(cg35), best35(true, ku35(cg35))]]) + ax35("見え方", [["透明", !ku35(cg35), best35(lo35(cg35), false)], ["くもり（型・すり）", ku35(cg35), best35(lo35(cg35), true)]]) + "<div style='font-size:11.5px;color:var(--sub,#5B6673);margin-top:4px'>" + esc(sn35(cg35.name)) + "（ほかのガラスは［くわしく］）</div>";
      }
    }
    var fz43 = S.mode !== "zo" && st.exi == null ? (st.d.pick || []).filter(function(p){ return /size/i.test(p.id) && (p.values || []).some(function(v){ return v.fit; }); }) : [];   /* CAD-1043：今の枠の内法（実測）から入る大きさ（データの fit があるリフォーム品だけ） */
    var ok43 = null; if (fz43.length){ var sa43 = st.sa; ok43 = fit1043(fz43);
      h += head("今の枠の内法（実測）") + "<div style='display:flex;gap:6px'><button type='button' data-q43='mw' style='" + tile + "flex:1;min-height:44px;font-size:14px'>幅 " + (sa43.mw > 0 ? Math.round(sa43.mw).toLocaleString("ja-JP") : "入れる") + "</button><button type='button' data-q43='mh' style='" + tile + "flex:1;min-height:44px;font-size:14px'>高さ " + (sa43.mh > 0 ? Math.round(sa43.mh).toLocaleString("ja-JP") : "入れる") + "</button></div>"
        + "<div style='font-size:12.5px;margin-top:4px;color:" + (ok43 === false ? "#B91C1C" : "var(--sub,#5B6673)") + "'>" + (ok43 === true ? "測った寸法に入る大きさを選びました" : ok43 === false ? "この商品には、測った寸法に入る大きさがありません（ほかのシリーズ・メーカーを見てください）" : "測った寸法を入れると、入る大きさだけを選びます") + "</div>"; }
    if (isWin1035() && st.sa && st.sa.w > 0 && ok43 !== true) h += "<div style='font-size:12.5px;color:var(--sub,#5B6673);margin-top:10px'>大きさ：図面の窓（幅" + Math.round(st.sa.w).toLocaleString("ja-JP") + (st.sa.h > 0 ? "×高さ" + Math.round(st.sa.h).toLocaleString("ja-JP") : "") + "）に近い物を選んでいます。変える時は［くわしく］</div>";
    var LK = Lm.filter(function(e){ return kq1035(e) === K; }), lines = []; LK.forEach(function(e){ var l = lineOf(e); if (lines.indexOf(l) < 0) lines.push(l); });
    var lvs = []; lines.forEach(function(l){ var i = lvOf1028(l, LK); if (lvs.indexOf(i) < 0) lvs.push(i); }); lvs.sort();
    var curLv = lvOf1028(lineOf(st.ent), LK);
    if (lvs.length > 1) h += head("お値段") + "<div style='display:grid;grid-template-columns:repeat(" + lvs.length + ",1fr);gap:8px'>" + lvs.map(function(i){ return "<button type='button' data-q28='lv' data-v='" + i + "' style='" + tile + "min-height:46px;font-size:15px;" + (i === curLv ? on + "' aria-pressed='true" : "") + "'>" + GR1028[i][1] + "</button>"; }).join("") + "</div>";
    var T = total(st.d, st.sel, st.ad), rt = rate(mkName(st.d.maker), st.d.group || st.ent.group);
    h += "<div style='margin-top:12px;padding:8px 10px;border-radius:10px;background:#F3F7FC;font-size:13px;line-height:1.5'>" + (T ? "定価 <b>" + T.teika.toLocaleString("ja-JP") + "円</b> → 見積 <b>" + Math.round(T.teika * rt / 100).toLocaleString("ja-JP") + "円</b>（掛率" + rt + "%）" : "この組み合わせは値段がありません") +
      "<div style='font-size:11.5px;color:var(--sub,#5B6673);margin-top:2px'>" + esc(label(st.d, st.ent, st.sel, st.ad)) + "</div>" + (cat1032() ? "<button type='button' id='q28cat' style='margin-top:6px;border:1.5px solid #1F6FB5;background:#fff;color:#1F6FB5;border-radius:8px;font:inherit;font-size:13px;font-weight:800;padding:5px 12px'>📖 カタログで本物の写真を見る</button>" : "") +
      (isSash1030() ? "<button type='button' id='q45cmp' style='margin:6px 0 0 6px;border:1.5px solid #1F6FB5;background:#fff;color:#1F6FB5;border-radius:8px;font:inherit;font-size:13px;font-weight:800;padding:5px 12px'>⇄ 前と見比べ</button>" : "") +
      (window.MT1045 && T ? MT1045.bar(T.teika * rt / 100, (function(){ var c0 = st.q1028o ? st.q1028o.c : st.sa.cat705; return c0 && c0.teika > 0 ? c0.teika * rt / 100 : 0; })()) : "") + "</div>";   /* CAD-1045 */
    h += "<div style='display:flex;gap:6px;margin-top:10px'><button type='button' class='btn sub' id='q28more' style='flex:0 0 auto;width:auto;min-height:46px'>詳細オプション</button><button type='button' class='btn' id='c705ok' style='flex:1;min-height:46px'" + (T ? "" : " disabled") + ">これにする</button><button type='button' class='btn sub' id='c705x' style='flex:0 0 auto;width:auto;min-height:46px'>やめる</button></div>";
    $("mbox").innerHTML = h;
    $("mbox").querySelectorAll("[data-q28]").forEach(function(b){ b.onclick = function(){ pickQ1028(b.dataset.q28, b.dataset.v); }; });
    $("mbox").querySelectorAll("[data-q28o]").forEach(function(b){ b.onclick = function(){ choose740("open", b.dataset.q28o); }; });
    $("mbox").querySelectorAll("[data-q43]").forEach(function(b){ b.onclick = function(){ var k = b.dataset.q43, sa = st.sa; if (typeof openPad !== "function") return; openPad({ title: k === "mw" ? "今の枠の内法：幅" : "今の枠の内法：高さ", sub: "古い窓・ドアの枠の内側を測った寸法", unit: "mm", value: sa[k] || "", done: function(v){ if (v > 0) sa[k] = Math.round(v); else delete sa[k]; try { save(); } catch(e){} fit1043(); fix740(); draw(); } }); }; });
    if ($("q28cat")) $("q28cat").onclick = function(){ var u = cat1032(); if (u) try { window.open(u, "_blank", "noopener"); } catch(e){ location.href = u; } };
    if ($("q45cmp")) $("q45cmp").onclick = function(){ st.q45c = !st.q45c; if (st.q45c){ restoreQ1028(); sync1028(); this.textContent = "⇄ 今選んでいる物に戻す"; } else { preview1028(); this.textContent = "⇄ 前と見比べ"; } };   /* CAD-1045 */
    $("q28more").onclick = function(){ restoreQ1028(); sync1028(); st.q1028 = 0; st.sd740 = {}; st.dn740 = {}; draw(); };
    bindEnd705();
    var okH = $("c705ok") && $("c705ok").onclick;
    if (okH) $("c705ok").onclick = function(){ live705(); var sa = st.sa, o = st.q1028o, nm0 = o ? o.name : sa.name, nw = st.ent.group === "室内ドア" ? nameFor1028() : nm0, sz = size1028(); restoreQ1028(); okH(); try { if (nw !== nm0){ sa.name = nw; if (sz.w) sa.w = sz.w; if (sz.h) sa.h = sz.h; save(); } } catch(e){} sync1028(); };   /* 開き方を変えた時は、扉の形と大きさも選んだ物に */
    if ($("c705x")) $("c705x").onclick = function(){ restoreQ1028(); $("modal").hidden = true; st = null; sync1028(); };
    st.q45c = false; preview1028();
  }
  try { new MutationObserver(function(){ if ($("modal") && $("modal").hidden && st && st.q1028o){ restoreQ1028(); st = null; sync1028(); } }).observe(document.getElementById("modal"), { attributes: true, attributeFilter: ["hidden"] }); } catch(e){}   /* CAD-1028：ほかの閉じ方でも、見せていた扉を必ず元に戻す */
  /* ---------- CAD-1038（翔伍 12/09「キッチン選んで変えても形はかわるけど色とか変わらない。まだ選択させられる項目が多すぎる。詳細オプションぼたんも取り入れて、こだわる人用・詳細決めたい人用をつくろう。“こんな感じ”くらいしか決まってない人用に」）----------
     キッチンは「扉の色（白・木目…の入口で絞る）」「お値段（お手頃・標準・こだわり）」「食洗機（なし／あり）」の3つだけで決まる。
     間口は図面のキッチンの幅から自動、プランは選んだ形（壁付け・対面・アイランド）から自動。メーカー・プラン・天板・シンク・水栓・コンロ・フードなどは
     ［詳細オプション］の中（今までの1つずつ決める画面）。押すたびに立体のキッチンの扉の色がその場で変わる（［これにする］で決まる／［やめる］で元に戻る）。 */
  function k1038On(){ return !!(st && st.ent && st.ent.group === "キッチン" && st.q1038 !== 0 && !/^tk379:/.test(String(st.ent.file || "")) && (st.d.pick || []).length); }
  var TONE1038 = [["light", "白・明るい"], ["wood", "木目"], ["dark", "グレー・黒"], ["col", "色もの"]];
  var WOOD1038 = /木目|オーク|ウォ.?ルナット|チーク|ティーク|チェリー|メープル|アッシュ|パイン|ウッド|バーチ|ビーチ|ヒノキ|桧|杉|ナラ|楢|マホガニー|エルム/;
  function tone1038(v){
    var n = String(v.name || ""); if (WOOD1038.test(n)) return "wood";
    var hx = colHex941(v); if (!hx) return /ホワイト|白|アイボリー|ベージュ|クリーム|ミルク/.test(n) ? "light" : /ブラック|黒|グレー|ダーク/.test(n) ? "dark" : "col";
    var r = parseInt(hx.slice(1, 3), 16) / 255, g = parseInt(hx.slice(3, 5), 16) / 255, b = parseInt(hx.slice(5, 7), 16) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, sa = mx === mn ? 0 : (l > .5 ? (mx - mn) / (2 - mx - mn) : (mx - mn) / (mx + mn));
    return l > .8 ? "light" : (sa < .2 || l < .3) ? "dark" : "col";
  }
  function colPick1038(){ return (st.d.pick || []).filter(function(x){ return isColPick941(x.id); })[0]; }
  function dwOn1038(v){ return !!v && !/なし|無し|標準タイプ/.test(String(v.name || "")); }
  function gIx1038(e){ var g = grade1028(e); for (var i = 0; i < GR1028.length; i++) if (GR1028[i][0] === g) return i; return 1; }
  function selWith1038(cl, v){ var s2 = Object.assign({}, st.sel); if (v.only) Object.keys(v.only).forEach(function(k){ if ((v.only[k] || []).indexOf(s2[k]) < 0) s2[k] = v.only[k][0]; }); s2[cl.id] = v.id; return s2; }
  function applyCol1038(cl, v){ if (v.only) Object.keys(v.only).forEach(function(k){ if ((v.only[k] || []).indexOf(st.sel[k]) < 0){ st.sel[k] = v.only[k][0]; done740(k); } }); st.sel[cl.id] = v.id; done740(cl.id); fix740(); }
  function cols1038(cl){ return (cl.values || []).filter(function(v){ return !!total(st.d, selWith1038(cl, v), st.ad); }); }   /* 今のプラン・間口で値段がある色だけ */
  function mm1038(v){ var f = function(t){ var m = String(t || "").match(/\d+(?:\.\d+)?/); return m ? parseFloat(m[0]) : 0; }, n = f(v.id) || f(v.name);   /* CAD-1078：最初の数字だけ読む（ハウステックの「1500-2」「1800x1800」が 15002・18001800 になっていた） */
    return n > 0 && n < 1000 ? n * 10 : n; }
  function sizeFit1038(){   /* 間口は、図面のキッチンの幅に一番近い物 */
    var w = +(st.sa && st.sa.w) || 0; if (!(w > 0) || !pickById740(st.d, "size")) return;
    var b = null, bd = Infinity; okVals740("size", st.sel.plan != null ? { plan: 1 } : {}).forEach(function(v){ var x = mm1038(v), dd = Math.abs(x - w); if (x > 0 && dd < bd){ bd = dd; b = v; } });
    if (b){ st.sel.size = b.id; done740("size"); fix740(); }
  }
  function keep1038(kp){   /* シリーズを替えても、食洗機のあり・なしと、近い色を引き継ぐ */
    if (!kp) return;
    var dp = pickById740(st.d, "dw"); if (dp && kp.dw != null){ var v = okVals740("dw").filter(function(x){ return dwOn1038(x) === kp.dw; })[0]; if (v){ st.sel.dw = v.id; done740("dw"); fix740(); } }
    var cl = colPick1038(); if (cl && kp.hex){ var h0 = [1, 3, 5].map(function(i){ return parseInt(kp.hex.slice(i, i + 2), 16); }), b = null, bd = Infinity;
      cols1038(cl).forEach(function(v){ var hx = colHex941(v); if (!hx) return; var dd = [1, 3, 5].reduce(function(s2, i, j){ var q = parseInt(hx.slice(i, i + 2), 16) - h0[j]; return s2 + q * q; }, 0) + (tone1038(v) === kp.tone ? 0 : 6000) + (v.only && Object.keys(v.only).some(function(k){ var sv = st.d.stdSel && st.d.stdSel[k]; return sv != null && (v.only[k] || []).indexOf(sv) < 0; }) ? 2500 : 0); if (dd < bd){ bd = dd; b = v; } });
      if (b) applyCol1038(cl, b); }
  }
  function curKeep1038(){ var cl = colPick1038(), cv = cl && (cl.values || []).filter(function(v){ return v.id === st.sel[cl.id]; })[0], dv = (pickById740(st.d, "dw") || { values: [] }).values.filter(function(v){ return v.id === st.sel.dw; })[0];
    return { hex: cv ? colHex941(cv) : null, tone: cv ? tone1038(cv) : "", dw: dv ? dwOn1038(dv) : null }; }
  function base1038(){   /* はじめの選び方：プランは形に合うキッチン本体（周辺収納・カップボード・2列の片側などは外す）、扉のグループなどはカタログの標準（stdSel） */
    var pp = pickById740(st.d, "plan"), sd = (st.d.stdSel && typeof st.d.stdSel === "object") ? st.d.stdSel : {}, R = st.d.base || [];
    if (pp){ var good = function(v){ return (!st.planOk || st.planOk(v)) && !/収納|カップボード|カウンター|パッケージ|セット|パントリー|コンロ側|シンク側|II型|2列/.test(v.name || "") && (!R.length || R.some(function(r){ return r.plan === v.id; })); };
      var cur = (pp.values || []).filter(function(v){ return v.id === st.sel.plan; })[0];
      if (!(cur && good(cur))){ var v = (pp.values || []).filter(function(x){ return x.id === sd.plan && good(x); })[0] || (pp.values || []).filter(good)[0]; if (v) st.sel.plan = v.id; }
      if (st.sel.plan != null) done740("plan"); }
    Object.keys(sd).forEach(function(k){ if (k !== "plan" && k !== "size" && st.sel[k] == null && pickById740(st.d, k)) st.sel[k] = sd[k]; });
  }
  function goK1038(e, kp){
    return loadFile(e.file).then(function(dd){
      st.ent = e; st.d = dd; st.sel = {}; st.ad = {}; st.dn740 = {}; st.sd740 = {};
      (dd.adds || []).forEach(function(a){ st.ad[a.id] = addDefault(a); });
      base1038(); fix740(); sizeFit1038(); keep1038(kp); draw();
    });
  }
  function kPrev1038(){   /* 立体の扉の色をその場で見せる（記録はしない。閉じる時に必ず元へ） */
    if (!st.planOk || st.exi != null) return;
    live705(); var sa = st.sa; if (!st.k34o) st.k34o = { has: sa.hasOwnProperty("cat705"), c: sa.cat705 ? JSON.parse(JSON.stringify(sa.cat705)) : null };
    var cl = colPick1038(), cv = cl && (cl.values || []).filter(function(v){ return v.id === st.sel[cl.id]; })[0];
    sa.cat705 = Object.assign({}, st.k34o.c || {}, { colorName: (cv && cv.name) || "", colorHex: (cv && colHex941(cv)) || "", grp: "キッチン", file: st.ent.file, preview1038: 1 });
    sync1028();
  }
  function kRestore1038(){ var o = st && st.k34o; if (!o) return; live705(); if (o.has) st.sa.cat705 = o.c; else delete st.sa.cat705; st.k34o = null; }
  function drawK1038(){
    if (!st.k34i){ st.k34i = 1; st.sd740 = st.sd740 || {}; var had = st.sa && st.sa.cat705 && st.sa.cat705.file === st.ent.file && st.sa.cat705.sel; if (!had){ st.sel = {}; st.dn740 = {}; } base1038(); fix740(); if (!had) sizeFit1038(); }
    var h = "", tile = "border:1.5px solid var(--line,#DCE3EB);background:#fff;border-radius:12px;font:inherit;font-weight:800;color:var(--ink,#18202A);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;", on = "border-color:#1F6FB5;background:#E6EFFA;color:#1F6FB5;";
    var head = function(t, sub){ return "<div style='font-size:15px;font-weight:900;margin:12px 0 6px'>" + t + (sub ? "<span style='font-size:12px;font-weight:600;color:var(--sub,#5B6673);margin-left:6px'>" + sub + "</span>" : "") + "</div>"; };
    var T = total(st.d, st.sel, st.ad), yen = function(n){ var a = Math.abs(n); return (n > 0 ? "+" : "−") + (a >= 10000 ? (a >= 100000 ? Math.round(a / 10000) : Math.round(a / 1000) / 10) + "万円" : a.toLocaleString("ja-JP") + "円"); };   /* 差額は「−35万円」の短い形（色の札に入るように） */
    h += "<h3 style='margin-bottom:2px'>キッチンを選ぶ</h3><div style='font-size:12.5px;color:var(--sub,#5B6673)'>" + (st.planOk && st.exi == null ? "“こんな感じ”で大丈夫。押すと、上の立体がすぐ変わります" : "“こんな感じ”で大丈夫。押すと、下の金額がすぐ変わります") + "</div>";
    /* ① 扉の色：白・木目…の入口で絞ってから、実際の色 */
    var cl = colPick1038(), cv = cl ? cols1038(cl) : [];
    if (cv.length > 1){
      var cur = (cl.values || []).filter(function(v){ return v.id === st.sel[cl.id]; })[0], tones = TONE1038.filter(function(t){ return cv.some(function(v){ return tone1038(v) === t[0]; }); });
      var tn = st.k34tone && tones.some(function(t){ return t[0] === st.k34tone; }) ? st.k34tone : (cur ? tone1038(cur) : (tones[0] || [""])[0]);
      h += head("扉の色");
      if (tones.length > 1 && cv.length > 10) h += "<div style='display:grid;grid-template-columns:repeat(" + tones.length + ",1fr);gap:6px;margin-bottom:6px'>" + tones.map(function(t){ var sw = cv.filter(function(v){ return tone1038(v) === t[0]; }).slice(0, 3).map(function(v){ var hx = colHex941(v) || "#ccc"; return "<span style='width:12px;height:12px;border-radius:3px;border:1px solid rgba(0,0,0,.15);background:" + hx + "'></span>"; }).join(""); return "<button type='button' data-k34t='" + t[0] + "' style='" + tile + "min-height:52px;padding:4px 2px;font-size:13px;" + (t[0] === tn ? on + "' aria-pressed='true" : "") + "'><span style='display:flex;gap:2px'>" + sw + "</span>" + t[1] + "</button>"; }).join("") + "</div>";
      else tn = "";
      var shw = cv.filter(function(v){ return !tn || tone1038(v) === tn; });
      h += "<div style='display:grid;grid-template-columns:repeat(auto-fill,minmax(62px,1fr));gap:6px'>" + shw.map(function(v){ var hx = colHex941(v), o3 = v.id === st.sel[cl.id], t2 = o3 || !T ? null : total(st.d, selWith1038(cl, v), st.ad), df = t2 ? t2.teika - T.teika : 0;
        return "<button type='button' data-k34c='" + esc(v.id) + "' aria-label='" + esc(v.name) + "'" + (o3 ? " aria-pressed='true'" : "") + " style='border:" + (o3 ? "3px solid #1F6FB5" : "1px solid var(--line,#DCE3EB)") + ";background:#fff;border-radius:12px;padding:3px;display:flex;flex-direction:column;align-items:center;gap:2px'>" + (hx ? swatch941(hx, 40) : "<span style='width:40px;height:40px'></span>") + "<span style='font-size:10px;font-weight:700;line-height:1.2;max-width:58px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap'>" + esc(v.name) + "</span>" + (df ? "<span style='font-size:9.5px;font-weight:800;color:var(--sub,#5B6673)'>" + yen(df) + "</span>" : "") + "</button>"; }).join("") + "</div>";
    }
    else h += head("扉の色") + "<div style='font-size:12.5px;color:var(--sub,#5B6673)'>このキッチンの扉の色は、カタログのデータを準備中です（色は［詳細オプション］か、カタログの写真で確かめてください）</div>";
    /* ② お値段：お手頃・標準・こだわり（同じメーカーを先に。無ければほかのメーカー） */
    var LS = st.L.filter(function(e){ return !/^tk379:/.test(String(e.file || "")); }), lvs = [];
    LS.forEach(function(e){ var i = gIx1038(e); if (lvs.indexOf(i) < 0) lvs.push(i); }); lvs.sort();
    var cLv = gIx1038(st.ent), say = (st.ent.tags && st.ent.tags.say) || "";
    if (lvs.length > 1) h += head("お値段") + "<div style='display:grid;grid-template-columns:repeat(" + lvs.length + ",1fr);gap:8px'>" + lvs.map(function(i){ return "<button type='button' data-k34l='" + i + "' style='" + tile + "min-height:46px;font-size:15px;" + (i === cLv ? on + "' aria-pressed='true" : "") + "'>" + GR1028[i][1] + "</button>"; }).join("") + "</div>";
    /* ③ 食洗機：なし／あり */
    var dp = pickById740(st.d, "dw"), dv = dp ? okVals740("dw", st.sel.plan != null ? { plan: 1, size: 1 } : {}) : [], dOff = dv.filter(function(v){ return !dwOn1038(v); })[0], dOn = dv.filter(dwOn1038)[0];
    if (dOff && dOn){ var dCur = dv.filter(function(v){ return v.id === st.sel.dw; })[0], dSel = dCur ? dwOn1038(dCur) : false, dT = T ? total(st.d, Object.assign({}, st.sel, { dw: (dSel ? dOff : dOn).id }), st.ad) : null, dDf = dT ? dT.teika - T.teika : 0;
      h += head("食洗機") + "<div style='display:grid;grid-template-columns:1fr 1fr;gap:8px'>" + [[dOff, "なし"], [dOn, "あり"]].map(function(q){ var o4 = dwOn1038(q[0]) === dSel; return "<button type='button' data-k34d='" + esc(q[0].id) + "' style='" + tile + "min-height:44px;font-size:15px;" + (o4 ? on + "' aria-pressed='true" : "") + "'>" + q[1] + (!o4 && dDf ? "<span style='font-size:11px;font-weight:700'>" + yen(dDf) + "</span>" : "") + "</button>"; }).join("") + "</div>"; }
    /* 自動で決めた所（変えたい人は詳細オプション） */
    var pv = function(id){ var p0 = pickById740(st.d, id), v0 = p0 && (p0.values || []).filter(function(v){ return v.id === st.sel[id]; })[0]; return v0 ? String(v0.name || "") : ""; }, pn = pv("plan"), sz = pv("size"), wv = +(st.sa && st.sa.w) || 0;
    var rt = rate(mkName(st.d.maker), st.d.group || st.ent.group);
    h += "<div style='margin-top:12px;padding:8px 10px;border-radius:10px;background:#F3F7FC;font-size:13px;line-height:1.5'>" + (T ? "定価 <b>" + T.teika.toLocaleString("ja-JP") + "円</b> → 見積 <b>" + Math.round(T.teika * rt / 100).toLocaleString("ja-JP") + "円</b>（掛率" + rt + "%）" : "この組み合わせは値段がありません") +
      "<div style='font-size:12px;color:var(--ink,#18202A);margin-top:3px'>" + esc(mkName(st.d.maker) + " " + seriesTitle(st.d)) + (say ? "<span style='color:var(--sub,#5B6673)'>（" + esc(say) + "）</span>" : "") + "</div>" +
      "<div style='font-size:11.5px;color:var(--sub,#5B6673);margin-top:2px'>自動で決めた所：" + esc([pn, sz ? "間口" + sz + (wv ? "（図面の幅" + wv + "から）" : "") : ""].filter(Boolean).join("・")) + "。天板・水栓・コンロ・フードなどは標準のまま</div>" +
      (cat1032() ? "<button type='button' id='q28cat' style='margin-top:6px;border:1.5px solid #1F6FB5;background:#fff;color:#1F6FB5;border-radius:8px;font:inherit;font-size:13px;font-weight:800;padding:5px 12px'>📖 カタログで本物の写真を見る</button>" : "") +
      (st.planOk && st.exi == null ? "<button type='button' id='k45cmp' style='margin:6px 0 0 6px;border:1.5px solid #1F6FB5;background:#fff;color:#1F6FB5;border-radius:8px;font:inherit;font-size:13px;font-weight:800;padding:5px 12px'>⇄ 前と見比べ</button>" : "") +
      (window.MT1045 && T ? MT1045.bar(T.teika * rt / 100, (function(){ var c0 = st.k34o ? st.k34o.c : st.sa.cat705; return c0 && c0.teika > 0 ? c0.teika * rt / 100 : 0; })()) : "") + "</div>";   /* CAD-1045：前の色と見比べ・予算の残り */
    h += "<div style='display:flex;gap:6px;margin-top:10px'><button type='button' class='btn sub' id='k34more' style='flex:0 0 auto;width:auto;min-height:46px'>詳細オプション</button><button type='button' class='btn' id='c705ok' style='flex:1;min-height:46px'" + (T ? "" : " disabled") + ">これにする</button><button type='button' class='btn sub' id='c705x' style='flex:0 0 auto;width:auto;min-height:46px'>やめる</button></div>";
    $("mbox").innerHTML = h;
    $("mbox").querySelectorAll("[data-k34t]").forEach(function(b){ b.onclick = function(){ st.k34tone = b.dataset.k34t; draw(); }; });
    $("mbox").querySelectorAll("[data-k34c]").forEach(function(b){ b.onclick = function(){ var v = (cl.values || []).filter(function(x){ return x.id === b.dataset.k34c; })[0]; if (v){ st.k34tone = tone1038(v); applyCol1038(cl, v); } draw(); }; });
    $("mbox").querySelectorAll("[data-k34d]").forEach(function(b){ b.onclick = function(){ st.sel.dw = b.dataset.k34d; done740("dw"); fix740(); draw(); }; });
    $("mbox").querySelectorAll("[data-k34l]").forEach(function(b){ b.onclick = function(){ var lv = +b.dataset.k34l; if (lv === gIx1038(st.ent)) return; var C = LS.filter(function(e){ return gIx1038(e) === lv; }), e = C.filter(function(x){ return x.maker === st.ent.maker; })[0] || C[0]; if (e) goK1038(e, curKeep1038()); }; });
    if ($("q28cat")) $("q28cat").onclick = function(){ var u = cat1032(); if (u) try { window.open(u, "_blank", "noopener"); } catch(e){ location.href = u; } };
    if ($("k45cmp")) $("k45cmp").onclick = function(){ st.k45c = !st.k45c; if (st.k45c){ kRestore1038(); sync1028(); this.textContent = "⇄ 今選んでいる色に戻す"; } else { kPrev1038(); this.textContent = "⇄ 前と見比べ"; } };
    $("k34more").onclick = function(){ kRestore1038(); sync1028(); st.q1038 = 0; st.sd740 = {}; st.dn740 = {}; draw(); };
    bindEnd705();
    var okH = $("c705ok") && $("c705ok").onclick;
    if (okH) $("c705ok").onclick = function(){ kRestore1038(); okH(); };
    if ($("c705x")) $("c705x").onclick = function(){ kRestore1038(); $("modal").hidden = true; st = null; sync1028(); };
    st.k45c = false; kPrev1038();
  }
  try { new MutationObserver(function(){ if ($("modal") && $("modal").hidden && st && st.k34o){ kRestore1038(); st = null; sync1028(); } }).observe(document.getElementById("modal"), { attributes: true, attributeFilter: ["hidden"] }); } catch(e){}   /* CAD-1038：ほかの閉じ方でも、見せていたキッチンの色を必ず元に戻す */
  function drawStep740(){
    var S = steps740(), k = st.at740 != null && st.at740 < S.length ? st.at740 : curStep740(S), s = S[k], h = "";
    st.at740 = null;
    var grpN = isUb741() ? "ユニットバス" : st.ent.group === "勝手口ドア" ? "勝手口ドア" : st.ent.group === "玄関ドア" ? "玄関ドア" : (st.ent.group || "商品");
    h += "<h3 style='margin-bottom:4px'>" + grpN + "を選ぶ <span style='font-size:13px;font-weight:700;color:var(--sub,#5B6673)'>" + (k + 1) + "／" + S.length + "</span></h3>";
    /* 決めた事（押すと戻る） */
    var past = S.slice(0, k).map(function(x, i){ var v = x.vals && x.vals.filter(function(y){ return y.id === x.cur; })[0]; return "<button type='button' data-s740back='" + i + "' style='border:1px solid var(--line,#DCE3EB);background:#fff;border-radius:999px;padding:3px 10px;font:inherit;font-size:12.5px;font-weight:700;color:var(--ink,#18202A)'>" + esc(v ? v.name.replace(/<[^>]*>/g, "") : x.name) + "</button>"; });
    if (past.length) h += "<div style='display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin:4px 0 8px'><span style='font-size:12px;color:var(--sub,#5B6673)'>決めた事：</span>" + past.join("<span style='color:#9AA6B2'>›</span>") + "</div>";
    if (s.id === "__adds" && isUb741() && !st.ubAdd741){
      h += "<div style='font-size:16px;font-weight:800;margin:6px 0 2px'>変える所を選ぶ（変えなければ標準のまま）</div>";
      optAdds740().forEach(function(a){
        var vs = addVals740(a), cur = st.ad[a.id], cv = vs.filter(function(v){ return v.id === cur; })[0], df = cv && cur ? addDiff(a, cur) : 0, std = String(cur) === String(addDefault(a)) || cur == null || cur === "";
        h += "<button type='button' data-ub741='" + esc(a.id) + "' style='display:flex;width:100%;align-items:center;justify-content:space-between;gap:8px;min-height:44px;margin:4px 0;padding:6px 12px;border-radius:10px;border:1px solid " + (std ? "var(--line,#DCE3EB)" : "var(--ai,#2563B0)") + ";background:" + (std ? "#fff" : "#E6EFFA") + ";font:inherit;font-size:14px;text-align:left'><span style='font-weight:800'>" + esc(a.name) + "</span><span style='font-size:12.5px;color:var(--sub,#5B6673)'>" + (std ? "標準" : esc(((cv && cv.name) || "").slice(0, 16)) + (df ? "（" + (df > 0 ? "＋" : "") + df.toLocaleString("ja-JP") + "）" : "")) + " ›</span></button>";
      });
      h += "<div style='display:flex;gap:8px;margin-top:12px'><button type='button' class='btn' id='s740next' style='flex:1;min-height:46px'>次へ</button></div>";
    }
    else if (s.id === "__adds" && isUb741()){
      var ua = (st.d.adds || []).filter(function(a){ return a.id === st.ubAdd741; })[0];
      h += "<div style='font-size:16px;font-weight:800;margin:6px 0 2px'>" + esc(ua.name) + "</div><div style='display:flex;flex-direction:column;gap:6px'>" + addVals740(ua).map(function(v){ var df = v.id ? addDiff(ua, v.id) : 0; return vbtn740("__add:" + ua.id, { id: v.id, name: v.name + (df ? "（" + (df > 0 ? "＋" : "") + df.toLocaleString("ja-JP") + "円）" : "") }, v.id === st.ad[ua.id]); }).join("") + "</div>";
      h += "<div style='display:flex;gap:8px;margin-top:12px'><button type='button' class='btn sub' id='s740ubback' style='flex:1;min-height:44px'>一覧にもどる</button></div>";
    }
    else if (s.id === "__adds"){
      h += "<div style='font-size:16px;font-weight:800;margin:6px 0 2px'>付ける物（なしでもOK）</div>";
      optAdds740().forEach(function(a){
        var vs = addVals740(a), cur = st.ad[a.id] || (vs.some(function(v){ return v.id === "none"; }) ? "none" : "");
        h += "<div style='margin:10px 0 4px;font-size:13px;font-weight:800;color:var(--sub,#5B6673)'>" + esc(a.name) + "</div><div style='display:flex;flex-wrap:wrap;gap:6px'>" + vs.map(function(v){ var df = v.id && v.id !== "none" ? addDiff(a, v.id) : 0; return vbtn740("__add:" + a.id, { id: v.id, name: v.name + (df ? "（＋" + df.toLocaleString("ja-JP") + "円）" : "") }, v.id === cur); }).join("") + "</div>";
      });
      if (st.ad.keyset === "face") h += "<div style='margin-top:8px;font-size:12.5px;color:var(--sub,#5B6673)'>顔認証の時は、ハンドル・シリンダーは顔認証のセットに入っているので、別には足しません。</div>";
      h += "<div style='display:flex;gap:8px;margin-top:12px'><button type='button' class='btn' id='s740next' style='flex:1;min-height:46px'>次へ</button></div>";
    }
    else if (s.id === "__ok"){
      var T = total(st.d, st.sel, st.ad), mk = mkName(st.d.maker), rt = rate(mk, st.d.group || (st.ent && st.ent.group));
      h += "<div style='font-size:15px;font-weight:800;margin:6px 0'>" + esc(label(st.d, st.ent, st.sel, st.ad)) + "</div>";
      if (st.skip740) h += "<div style='font-size:12.5px;color:var(--sub,#5B6673);margin-bottom:6px'>決めていない所は、よく使う物で仮に選んでいます。上の「決めた事」から、いつでも選び直せます。</div>";
      h += "<div style='margin-top:8px;padding:10px;border-radius:10px;background:#F3F7FC;font-size:14px;line-height:1.6'>" + (T ? "定価 <b>" + T.teika.toLocaleString("ja-JP") + "円</b> × 掛率 " + rt + "%（" + esc(mk) + "）＝ <b>" + Math.round(T.teika * rt / 100).toLocaleString("ja-JP") + "円</b>" + (T.miss.length ? "<br><span style='color:#B91C1C'>値段の無い部材：" + esc(T.miss.join("・")) + "</span>" : "") : "<span style='color:#B91C1C'>この組み合わせの値段がカタログにありません。上から選び直してください。</span>") + "</div>";
      h += "<div style='display:flex;gap:8px;margin-top:10px'><button type='button' class='btn' id='c705ok' style='flex:1;min-height:46px'" + (T ? "" : " disabled") + ">これにする</button>" + (st.sa.cat705 ? "<button type='button' class='btn sub' id='c705rm' style='flex:0 0 auto;width:auto'>外す</button>" : "") + "</div>";
    }
    else {
      h += "<div style='font-size:16px;font-weight:800;margin:6px 0 2px'>" + esc(s.name) + "</div>";
      if (s.hint) h += "<div style='font-size:12.5px;color:var(--sub,#5B6673);margin-bottom:6px'>" + esc(s.hint) + "</div>";
      if (s.id === "design" && !s.vals.some(function(v){ return hasShape941(v.shape) || img903(v); })) h += "<div style='font-size:12.5px;color:var(--sub,#5B6673);margin-bottom:6px'>このメーカーのデザインの絵は、データを準備中です（記号はカタログの型の名前）。</div>";   /* CAD-941 */
      if (isColPick941(s.id) && s.vals.some(function(v){ return colHex941(v) && !(v.hex || v.colHex); })) h += "<div style='font-size:12.5px;color:var(--sub,#5B6673);margin-bottom:6px'>色見本は目安です（色の名前から出しています）。</div>";
      h += "<div style='display:flex;flex-wrap:wrap;gap:6px'>" + s.vals.map(function(v){ return vbtn740(s.id, v, v.id === s.cur); }).join("") + "</div>";
      var T0 = total(st.d, st.sel, st.ad); if (T0) h += "<div style='margin-top:10px;font-size:12.5px;color:var(--sub,#5B6673)'>今の選び方の定価：" + T0.teika.toLocaleString("ja-JP") + "円</div>";
    }
    h += "<div style='display:flex;gap:6px;margin-top:12px'>" + (k > 0 ? "<button type='button' class='btn sub' id='s740prev' style='flex:0 0 auto;width:auto;min-height:44px'>もどる</button>" : "") + (s.id !== "__ok" ? "<button type='button' class='btn sub' id='s740skip' style='flex:1;min-height:44px'>スキップ（とりあえずこれで）</button>" : "<span style='flex:1'></span>") + "<button type='button' class='btn sub' id='c705x' style='flex:0 0 auto;width:auto;min-height:44px'>やめる</button></div>";
    if (st.q1038 === 0 || st.q1028 === 0) h = h.replace("</h3>", "</h3><button type='button' id='s740easy' style='border:0;background:none;color:#1F6FB5;font:inherit;font-size:13px;font-weight:800;padding:2px 0;margin:-2px 0 4px'>‹ かんたんに選ぶ画面へ戻る</button>");   /* CAD-1038：詳細オプションから戻る */
    $("mbox").innerHTML = h;
    if ($("s740easy")) $("s740easy").onclick = function(){ st.q1038 = 1; st.q1028 = 1; draw(); };
    st.k740 = k;
    function back(i){ st.ubAdd741 = null; var S2 = steps740(); for (var j = i; j < S2.length; j++) undone740(S2[j].id); st.skip740 = false; st.at740 = null; draw(); }
    $("mbox").querySelectorAll("[data-s740back]").forEach(function(b){ b.onclick = function(){ back(+b.dataset.s740back); }; });
    $("mbox").querySelectorAll("[data-s740]").forEach(function(b){ b.onclick = function(){ choose740(b.dataset.s740, b.dataset.v); }; });
    if ($("s740prev")) $("s740prev").onclick = function(){ back(k - 1); };
    if ($("s740skip")) $("s740skip").onclick = function(){ fix740(); steps740().forEach(function(x){ done740(x.id); }); st.skip740 = true; draw(); };
    if ($("s740next")) $("s740next").onclick = function(){ done740("__adds"); draw(); };
    $("mbox").querySelectorAll("[data-ub741]").forEach(function(b){ b.onclick = function(){ st.ubAdd741 = b.dataset.ub741; draw(); }; });
    if ($("s740ubback")) $("s740ubback").onclick = function(){ st.ubAdd741 = null; draw(); };
    bindEnd705();
  }
  function done740(id){ st.sd740 = st.sd740 || {}; st.dn740 = st.dn740 || {}; if (id === "__maker") st.sd740.maker = 1; else if (id === "__kind") st.sd740.kind = 1; else if (id === "__line") st.sd740.line = 1; else if (id === "__file") st.sd740.file = 1; else if (id === "__adds") st.sd740.adds = 1; else if (id === "__ranma") st.sd740.ranma = 1; else if (id !== "__ok") st.dn740[id] = 1; }
  function undone740(id){ st.sd740 = st.sd740 || {}; st.dn740 = st.dn740 || {}; if (id === "__maker") delete st.sd740.maker; else if (id === "__kind") delete st.sd740.kind; else if (id === "__line") delete st.sd740.line; else if (id === "__file") delete st.sd740.file; else if (id === "__adds") delete st.sd740.adds; else if (id === "__ranma") delete st.sd740.ranma; else delete st.dn740[id]; }
  function goFile740(e){
    return loadFile(e.file).then(function(dd){
      st.ent = e; st.d = dd; st.sel = {}; st.ad = {}; st.dn740 = {};
      (dd.adds || []).forEach(function(a){ st.ad[a.id] = addDefault(a); });
      sizeFromDoor(dd, st.sel, st.sa); fix740(); draw();
    });
  }
  function choose740(sid, v){
    if (sid.indexOf("__add:") === 0){ st.ad[sid.slice(6)] = v === "none" ? "none" : v; if (isUb741()) st.ubAdd741 = null; keyRule740(); reqFix740(); draw(); return; }
    if (sid === "__maker"){ var em = st.L.filter(function(x){ return mkName(x.maker) === v; }), e0 = em.filter(function(x){ return x.file === st.ent.file; })[0] || em[0]; done740(sid); if (!e0) return; if (e0.file === st.ent.file){ draw(); return; } goFile740(e0); return; }
    if (sid === "__kind" || sid === "__line" || sid === "__file"){
      var K = sid === "__kind" ? v : kind740(st.ent), Lk = st.L.filter(function(e){ return kind740(e) === K; });
      var ln = sid === "__line" ? v : lineOf(st.ent), Ll = Lk.filter(function(e){ return lineOf(e) === ln; });
      if (!Ll.length) Ll = Lk;
      var e = sid === "__file" ? st.L.filter(function(x){ return x.file === v; })[0] : (Ll.filter(function(x){ return x.file === st.ent.file; })[0] || Ll[0]);
      done740(sid);
      if (!e) return;
      if (e.file === st.ent.file){ draw(); return; }
      goFile740(e); return;
    }
    if (sid === "open" || sid === "__ranma"){
      var okO = okVals740("open"), cur = okO.filter(function(x){ return x.id === st.sel.open; })[0], wantRm = sid === "__ranma" ? v === "1" : !!(cur && RM740.test(cur.name || ""));
      var b = sid === "open" ? okO.filter(function(x){ return x.id === v; })[0] : (cur && baseOf740(okO, cur));
      if (b){ var r = wantRm ? rmOf740(okO, b) : null; st.sel.open = r ? r.id : b.id; }
      if (sid === "__ranma") done740("__ranma"); else done740("open");
      fix740(); draw(); return;
    }
    st.sel[sid] = v; done740(sid); fix740(); draw();   /* fix740 の中で、デザインに合わない付ける物も寄せ直す */
  }
  /* 最初に開いた時：図面の扉（引き戸か）と、リフォームならリシェントを先に選んでおく */
  function start740(){
    st.sd740 = {}; st.dn740 = {}; st.skip740 = false;
    if (st.sa.cat705 && st.sa.cat705.file === st.ent.file){ fix740(); steps740().forEach(function(x){ done740(x.id); }); return null; }
    if (isWin1035()){ fix740(); return null; }   /* CAD-1035：窓は図面の窓の種類で選んだシリーズのまま（扉の決め方をしない） */
    var wantK = /引/.test(String(st.sa.name || "")) ? "引戸" : "ドア", rf = false; try { rf = S.mode === "rf"; } catch(e){}
    var C = st.L.filter(function(e){ return kind740(e) === wantK; }); if (!C.length) C = st.L;
    if (st.sa.cat === "勝手口"){ var G = C.filter(function(e){ return e.group === "勝手口ドア"; }); if (G.length) C = G; }
    var pref = (rf ? C.filter(function(e){ return lineOf(e) === "リシェント"; }) : C.filter(function(e){ return lineOf(e) !== "リシェント"; }))[0] || C[0];
    if (pref && pref.file !== st.ent.file) return pref;
    fix740(); return null;
  }
  /* CAD-741：ユニットバス（見積の「設備」の浴室＝S.extras の k:"ub"）をカタログから選ぶ。記録は e.cat705（建具と同じ形） */
  /* CAD-931：図面のキッチン（S.tenken）を、形（壁付け・対面・アイランド）で絞ったカタログのプランから選ぶ。選んだプランの形が、そのキッチンの形になる */
  function kf931(nm){ nm = String(nm || ""); return /アイランド/.test(nm) ? "island" : /ペニンシュラ|対面/.test(nm) ? "peni" : ""; }
  function openKitchen(o, shape, done){
    $("mbox").innerHTML = "<h3>キッチンを選ぶ</h3><p class='hint'>読み込み中…</p>"; $("modal").hidden = false;
    var ok = function(v){ return kf931(v.name) === shape; };
    var none = function(msg){ $("mbox").innerHTML = "<h3>キッチンを選ぶ</h3><p class='hint'>" + msg + "</p><div class='row'><button type='button' class='btn' id='c705x' style='width:100%;min-height:46px'>閉じる</button></div>"; $("c705x").onclick = function(){ $("modal").hidden = true; }; };
    loadIndex().then(function(){
      var L0 = list({ k: "kitchen" }).filter(function(e){ return e.file && !/^tk379:/.test(e.file); });
      return Promise.all(L0.map(function(e){ return loadFile(e.file).then(function(d){ return [e, d]; }, function(){ return null; }); })).then(function(R){
        var L = R.filter(function(x){ if (!x) return false; var pp = (x[1].pick || []).filter(function(p){ return p.id === "plan"; })[0]; return pp ? (pp.values || []).some(ok) : shape === ""; }).map(function(x){ return x[0]; });
        if (!L.length){ none("この形のキッチンは、カタログにまだありません。"); return; }
        var cur = o.cat705 || null, ent = (cur && L.filter(function(x){ return x.file === cur.file; })[0]) || L.filter(function(x){ return x.tags && x.tags.grade === "中級"; })[0] || L[0];   /* CAD-1038：はじめは「標準」のお値段から */
        return loadFile(ent.file).then(function(d){
          st = { si: -1, sa: o, L: L, ent: ent, d: d, sel: Object.assign({}, cur && cur.file === ent.file ? cur.sel : {}), ad: Object.assign({}, cur && cur.file === ent.file ? cur.adds : {}), exi: null, planOk: ok, done931: done };
          (d.adds || []).forEach(function(a){ if (st.ad[a.id] == null) st.ad[a.id] = addDefault(a); });
          fix(d, st.sel); draw();
        });
      });
    }).catch(function(x){ try { console.warn("[CAT705] キッチン", x); } catch(y){} none("カタログを読み込めませんでした（電波を確かめてください）。"); });
  }
  /* CAD-1043（翔伍 12/09「該当するもの試して、無いものには追加して」）：立体・図面に置いたトイレ・ユニットバス・洗面化粧台・手洗い器も、
     キッチンと同じく、その物からカタログの商品を選ぶ（記録は o.cat705。見積は calc0 の「図から」の設備がこの品の定価×掛率を使う） */
  /* ---------- CAD-1140（翔伍 12/15「ハンガーパイプとかはメーカーセット品である」）：枕棚・中段棚の、メーカーのセット品 ----------
     ・カタログは group「収納部材」のうち、選ぶ段「種類(kind)」に 枕棚(makura)／中段(chudan・tana) がある物（大建・パナソニック・ウッドワンのセット）。
     ・その棚に付く物だけ出す：種類はその棚の物、間口は内々の幅に合ういちばん小さい物（芯々−100 以上）、構成はセット、足す部材はパイプのセットだけ。
       合う間口が無いメーカーは出さない（あり得ない組み合わせを選ばせない）。
     ・決めたら、品の名前（メーカー・種類・間口・色）と、パイプが入っているか（pipe1140）・間口の長さ（mod1140）を控える。
       パイプ入りのセットにしたのに棚が「パイプなし」なら、棚の下に付ける形にそろえる（絵と見積を合わせる）。 */
  var SHK1140 = { makura: ["makura"], chudan: ["chudan", "tana"] };
  var MOD1140 = { "3": 910, "45": 1365, "6": 1820, "9": 2730, "05": 910, "075": 1365, "10": 1820, "15": 2730, "1m": 1000, "15m": 1500, "2m": 2000 };   /* 間口の呼び名 → 芯々の長さ */
  function shelfW1140(o){ var w = 0; try { if (typeof uchiW1065 === "function") w = +uchiW1065(o).w || 0; } catch(e){} return Math.round(w || +(o && o.w) || 0); }
  function shelfSize1140(d, o){
    var ks = SHK1140[o.k] || [], W = shelfW1140(o), ok = {};
    (d.base || []).forEach(function(r){ if (ks.indexOf(r.kind) >= 0 && (r.part == null || r.part === "set") && MOD1140[r.size] && MOD1140[r.size] - 100 >= W) ok[r.size] = 1; });
    return Object.keys(ok).sort(function(x, y){ return MOD1140[x] - MOD1140[y]; })[0] || "";
  }
  function shelfPrep1140(d, o){   /* その棚に付く物だけにした写し。合う物が無ければ null */
    var ks = SHK1140[o && o.k]; if (!ks || !d) return d;
    var sz = pickById740(d, "kind") ? shelfSize1140(d, o) : ""; if (!sz) return null;
    var only = function(p, f){ return Object.assign({}, p, { values: (p.values || []).filter(function(v){ return f(v.id); }) }); };
    return Object.assign({}, d, { src1140: d,
      base: (d.base || []).filter(function(r){ return ks.indexOf(r.kind) >= 0 && r.size === sz && (r.part == null || r.part === "set"); }),
      pick: (d.pick || []).map(function(p){ return p.id === "kind" ? only(p, function(id){ return ks.indexOf(id) >= 0; }) : p.id === "size" ? only(p, function(id){ return id === sz; }) : p.id === "part" ? only(p, function(id){ return id === "set"; }) : p; }),
      adds: (d.adds || []).filter(function(x){ return x.id === "pipe"; }) });
  }
  function shelfSel1140(d, o, sel, ad){   /* 最初の選び：在来用・棚のパイプに合わせる */
    var tp = pickById740(d, "type"), pp = pickById740(d, "pipe");
    if (tp && sel.type == null && (tp.values || []).some(function(v){ return v.id === "eco"; })) sel.type = "eco";
    if (pp && sel.pipe == null) sel.pipe = o.hp1118 ? "ari" : "nashi";
    fix(d, sel);
    var a = (d.adds || []).filter(function(x){ return x.id === "pipe"; })[0]; if (!a) return;
    var fit = (a.values || []).filter(function(x){ return fitSel852(d, x, sel); })[0];
    if (ad.pipe ? !(fit && (a.values || []).some(function(x){ return x.id === ad.pipe && fitSel852(d, x, sel); })) : !!o.hp1118) ad.pipe = fit ? fit.id : "";
  }
  function shelfDone1140(sa){
    try { var c = sa && sa.cat705; if (!c) return; var d = files[c.file], q = c.sel || {};
      if (d){ var n = function(pid){ return q[pid] != null && pickById740(d, pid) ? vname(d, pid, q[pid]) : ""; }, a = (d.adds || []).filter(function(x){ return x.id === "pipe"; })[0], av = !!(a && c.adds && c.adds.pipe);
        c.label = [mkName(d.maker), n("kind"), n("type"), n("size"), q.pipe === "ari" ? "パイプハンガー付き" : "", av ? "＋" + a.name : "", n("color")].filter(Boolean).join(" ");
        c.colorName = n("color"); c.pipe1140 = (q.pipe === "ari" || av) ? 1 : 0; c.mod1140 = MOD1140[q.size] || 0;
        if (c.pipe1140 && !sa.hp1118) sa.hp1118 = "shita"; }
      if (typeof save === "function") save(); if (typeof drawPlan === "function") drawPlan();
    } catch(e){ try { console.warn("[CAT705] 棚のセット品", e); } catch(x){} }
  }
  /* ---------- CAD-1144（翔伍 12/15「作って」）：図面に置いたエアコン・テレビドアホンから、カタログ（いまはネット価格）の機種を選ぶ ----------
     ・ネット価格のファイルは選ぶ段が無く、機種が行で並んでいるだけ → 選ぶ段「機種」を作って1台を選べるようにする（写しだけ。ファイルはそのまま）。
     ・エアコンは、付けた部屋の広さ（畳）に合う「主に○畳用」を最初に選んでおく（部屋が分からない時は一番小さい物）。 */
  var IT1144 = { aircon: 1, doorphone: 1 };
  function itemPrep1144(d){
    if (!d || (d.pick || []).length || (d.base || []).length < 2) return d;
    var V = [], B = (d.base || []).map(function(r, i){ var id = "m" + i; V.push({ id: id, name: String(r.name || r.hinban || ("機種" + (i + 1))).replace(/^.*?シリーズ\s*/, "") }); return Object.assign({}, r, { item1144: id }); });
    return Object.assign({}, d, { src1144: d, base: B, pick: [{ id: "item1144", name: "機種", values: V }] });
  }
  function jo1144(o){   /* そのエアコンを付けた部屋の広さ（畳）。分からなければ 0 */
    try { if (typeof fxRoom839 !== "function" || typeof fxProj !== "function") return 0; var cid = fxRoom839(fxProj(), o); if (cid == null) return 0; var r = roomsCalc().byCid[cid]; return r && r.area > 0 ? r.area / 1.62 : 0; } catch(e){ return 0; }
  }
  function itemSel1144(d, o, sel){
    var pp = pickById740(d, "item1144"); if (!pp || sel.item1144 != null) { fix(d, sel); return; }
    if (o && o.k === "aircon"){ var jo = jo1144(o), best = null;
      d.base.forEach(function(r){ var m = String(r.name || "").match(/主に\s*(\d+(?:\.\d+)?)\s*畳/); if (!m) return; var t = +m[1]; if (jo > 0 && t + 0.5 >= jo && (!best || t < best.t)) best = { t: t, id: r.item1144 }; });
      if (!best) d.base.forEach(function(r){ var m = String(r.name || "").match(/主に\s*(\d+(?:\.\d+)?)\s*畳/); if (m && (jo > 0 ? (!best || +m[1] > best.t) : (!best || +m[1] < best.t))) best = { t: +m[1], id: r.item1144 }; });   /* 部屋が広すぎ→一番大きい物／分からない→一番小さい物 */
      if (best) sel.item1144 = best.id; }
    fix(d, sel);
  }
  /* ---------- CAD-1146（翔伍 12/15「お願い」）：照明（DL・CL）・カーテンレール・手すり・換気扇も、図面の物からカタログの品を選ぶ ----------
     ・その物に付く品だけを出す（PREP1146：合わない段の値を外す。合う品が無いファイルは出さない）。最初の選び（SEL1146）は図面から。
       ダウンライト＝種類の名前に「ダウンライト」／シーリング＝「シーリング」。シーリングは付けた部屋の畳に合う「〜○畳」。
       カーテンレール＝シングル／ダブルは図面の印のまま、正面付けを先に。長さはレールの長さ以上の物だけ（いちばん短い物を先に）。
       手すり＝今は I型のセット品だけ（長さ 600・800）。長い手すりは棒と受け金物の組み合わせなので、ここでは出さない（単価表の材工のまま）。 */
  function cut1146(d, pid, ok){
    var pp = pickById740(d, pid); if (!pp) return d;
    var vals = (pp.values || []).filter(function(v){ return ok(v.id, v.name || ""); }); if (!vals.length) return null;
    var ids = vals.map(function(v){ return v.id; });
    return Object.assign({}, d, { src1146: d.src1146 || d, pick: d.pick.map(function(q){ return q.id === pid ? Object.assign({}, q, { values: vals }) : q; }),
      base: (d.base || []).filter(function(r){ return r[pid] == null || ids.indexOf(r[pid]) >= 0; }) });
  }
  function ltCut1146(re){ return function(d){
    if (!d || d.group !== "照明") return null;
    var pid = ["kind", "type", "model"].filter(function(k){ var pp = pickById740(d, k); return pp && (pp.values || []).some(function(v){ return /ダウンライト|シーリング/.test(v.name || ""); }); })[0];
    if (pid) return cut1146(d, pid, function(id, nm){ return re.test(nm); });
    return re.test(String(d.seriesName || "") + String(d.series || "")) ? d : null; }; }
  var RODMM1146 = function(id){ return /^\d+$/.test(String(id)) ? +id * 10 : 0; };
  function rodLen1146(o){ return Math.round(+(o && o.len) || 0); }
  var TES1146 = { setI600: 600, setI600v: 600, setI800: 800, setI800v: 800, setI: 800, setIv: 800 };   /* I型セットの長さ（パナソニックのI型は800とみる） */
  var PREP1146 = {
    ltdown: ltCut1146(/ダウンライト/), ltceil: ltCut1146(/シーリング/),
    rod: function(d, o){ var x = cut1146(d, "spec", function(id){ return /^(single|double)-(front|ceiling)$/.test(id); }); if (!x) return null;
      var L = rodLen1146(o); return cut1146(x, "size", function(id){ var mm = RODMM1146(id); return mm > 0 && mm >= L - 5; }); },
    tesuri: function(d, o){ var L = Math.round(+(o && o.len) || 0); var x = L <= 805 ? cut1146(d, "cat", function(id){ return /^(set32|set|setv)$/.test(id); }) : null;
      var y = x ? cut1146(x, "item", function(id){ return TES1146[id] && TES1146[id] >= L - 5; }) : null;
      return y || kit1148(d, o); },   /* CAD-1149：セット品が無い長さは、棒と受け金物で組む */
    hanger: hangerPrep1148,
    kanki: function(d){ return d; }
  };
  function jo1146(o){   /* 照明（点）を付けた部屋の畳。分からなければ 0 */
    try { var r = roomAt(o.x, o.y); return r && r.area > 0 ? r.area / 1.62 : 0; } catch(e){ return 0; }
  }
  var SEL1146 = {
    ltceil: function(d, o, sel){ var jo = jo1146(o); ["size", "jo"].forEach(function(pid){ var pp = pickById740(d, pid); if (!pp || sel[pid] != null || !(jo > 0)) return; var best = null;
      (pp.values || []).forEach(function(v){ var m = String(v.name || "").match(/(\d+)\s*畳/); if (m && +m[1] + 0.5 >= jo && (!best || +m[1] < best.t)) best = { t: +m[1], id: v.id }; }); if (best) sel[pid] = best.id; }); fix(d, sel); },
    rod: function(d, o, sel){ var sp = pickById740(d, "spec"), sz = pickById740(d, "size");
      if (sp && sel.spec == null){ var want = (o.rd === "d" ? "double" : "single") + "-front"; if ((sp.values || []).some(function(v){ return v.id === want; })) sel.spec = want; }
      if (sz && sel.size == null){ var best = null; (sz.values || []).forEach(function(v){ var mm = RODMM1146(v.id); if (mm && (!best || mm < best.mm)) best = { mm: mm, id: v.id }; }); if (best) sel.size = best.id; }
      fix(d, sel); },
    tesuri: function(d, o, sel){ var it = pickById740(d, "item"); if (it && sel.item == null){ var best = null; (it.values || []).forEach(function(v){ var mm = TES1146[v.id]; if (mm && !/v$/.test(v.id) && (!best || mm < best.mm)) best = { mm: mm, id: v.id }; }); if (best) sel.item = best.id; } fix(d, sel); }
  };
  var NONE1146 = {
    ltdown: "ダウンライトのカタログが、まだありません。", ltceil: "シーリングライトのカタログが、まだありません。",
    rod: "この長さ（{L}mm）のカーテンレールがカタログにありません（4mまで）。単価表の材工のままにしてください。",
    tesuri: "この長さ（{L}mm）の手すりを組める部材のカタログがありません。単価表の材工のままにしてください。",
    hanger: "この付け方の室内物干しのカタログがありません。",
    kanki: "換気扇のカタログが、まだありません。"
  };
  /* ---------- CAD-1147（翔伍 12/15「続きお願い」）：洗濯機パン・床下収納と点検口・玄関収納・鏡・紙巻器とタオル掛けも、図面の物から ---------- */
  function drop1147(d, pid){ return Object.assign({}, d, { src1146: d.src1146 || d, pick: (d.pick || []).filter(function(p){ return p.id !== pid; }), base: (d.base || []).filter(function(r){ return r[pid] == null; }) }); }
  function item1147(d){   /* 品番だけで分かれている行（TOTOの紙巻器など）は、品番の段を作って安い順に並べる */
    if (!d || (d.base || []).length < 2 || pickById740(d, "item1147")) return d;
    var V = [], B = d.base.slice().sort(function(a, b){ return (+a.teika || 0) - (+b.teika || 0); }).map(function(r, i){ var id = "h" + i; V.push({ id: id, name: String(r.name || r.hinban || ("品" + (i + 1))) + "（定価" + (+r.teika || 0).toLocaleString("ja-JP") + "円）" }); return Object.assign({}, r, { item1147: id }); });
    return Object.assign({}, d, { base: B, pick: (d.pick || []).concat([{ id: "item1147", name: "品番", values: V }]) });
  }
  function num1147(id){ var m = String(id).match(/^(\d+)/); return m ? +m[1] : 0; }
  function jotoBox1147(d){   /* 城東：点検口の行（hatch）と収納庫の行（size）が1つのファイル → 点検口を選び、収納庫は足す部材にする */
    var box = (d.base || []).filter(function(r){ return r.size != null && r.size !== "kago"; }), sp = pickById740(d, "size");
    var x = drop1147(d, "size"); if (!box.length) return x;
    var nm = function(id){ var v = sp ? (sp.values || []).filter(function(q){ return q.id === id; })[0] : null; return v ? v.name : id; };
    x.adds = [{ id: "box1147", name: "収納庫（中の箱）", values: box.map(function(r){ return { id: String(r.size), name: nm(r.size) + "（" + (r.hinban || "") + "）", teika: +r.teika || 0 }; }) }].concat(x.adds || []);
    return x;
  }
  Object.assign(PREP1146, {
    senpan: function(d){ return d; },
    yukaten: function(d){ if (pickById740(d, "hatch")) return drop1147(d, "size"); return cut1146(d, "kind", function(id, nm){ return /hatch|点検口/.test(id + nm); }); },
    yukashu: function(d){ if (pickById740(d, "hatch")) return jotoBox1147(d); return cut1146(d, "kind", function(id, nm){ return /unit|収納/.test(id + nm) && !/hatch/.test(id); }); },
    geta: function(d, o){ var W = Math.round(+(o && o.w) || 0); return W > 0 ? cut1146(d, "width", function(id){ var w = num1147(id); return w > 0 && w <= W + 10; }) : d; },
    mirror: function(d){ return d; },
    paper: function(d){ return item1147(cut1146(d, "type", function(id, nm){ return /paper|紙巻/.test(id + nm); })); },
    towel: function(d){ return item1147(cut1146(d, "type", function(id, nm){ return /towel|タオル/.test(id + nm); })); }
  });
  Object.assign(SEL1146, {
    senpan: function(d, o, sel){ var sz = pickById740(d, "size"), W = Math.round(+(o && o.w) || 640), best = null; if (sz && sel.size == null){ (sz.values || []).forEach(function(v){ var w = num1147(v.id); if (w && w >= W - 10 && (!best || w < best.w)) best = { w: w, id: v.id }; }); if (best) sel.size = best.id; } fix(d, sel); },
    geta: function(d, o, sel){ var sh = pickById740(d, "shape"), wd = pickById740(d, "width"), vr = pickById740(d, "variant"), want = o.gs === "2" ? "ni" : o.gs === "K" ? "ko" : "low";
      if (vr && sel.variant == null && (vr.values || []).some(function(v){ return v.id === "shoes"; })) sel.variant = "shoes";   /* 靴の収納を先に */
      if (sh && sel.shape == null && (sh.values || []).some(function(v){ return v.id === want; })) sel.shape = want;
      if (wd && sel.width == null){ var best = null; (wd.values || []).forEach(function(v){ var w = num1147(v.id); if (w && (!best || w > best.w)) best = { w: w, id: v.id }; }); if (best) sel.width = best.id; }
      fix(d, sel); },
    mirror: function(d, o, sel){ var sz = pickById740(d, "size"); if (sz && sel.size == null && o && o.len > 0){ var best = null; (sz.values || []).forEach(function(v){ var m = String(v.id).match(/^(\d+)x(\d+)$/); if (!m) return; var e = Math.abs(+m[1] - o.len) + Math.abs(+m[2] - (+o.hgt || +m[2])); if (!best || e < best.e) best = { e: e, id: v.id }; }); if (best) sel.size = best.id; } fix(d, sel); }
  });
  SEL1146.hanger = function(d, o, sel){ var sz = pickById740(d, "size"); if (sz && sel.size == null && (sz.values || []).some(function(v){ return v.id === "std"; })) sel.size = "std"; fix(d, sel); };   /* CAD-1149：ホスクリーンは標準の長さを先に（天井高2400前後） */
  Object.assign(NONE1146, { senpan: "洗濯機パンのカタログが、まだありません。", yukaten: "床下点検口のカタログが、まだありません。", yukashu: "床下収納庫のカタログが、まだありません。",
    geta: "この幅（{W}mm）に入る玄関収納がカタログにありません（幅740から）。今は単価表の造作のままです。", mirror: "鏡のカタログが、まだありません。", paper: "紙巻器のカタログが、まだありません。", towel: "タオル掛けのカタログが、まだありません。" });
  var SELADD1147 = function(d, sel, ad){ var a = (d.adds || []).filter(function(x){ return x.id === "box1147"; })[0]; if (!a || ad.box1147) return; var h = String(sel.hatch || ""), m = h.match(/(4560|6060|9060)/), pre = m ? m[1] : "4560";
    var v = (a.values || []).filter(function(x){ return String(x.id).indexOf(pre) === 0; })[0] || a.values[0]; if (v) ad.box1147 = v.id; };
  /* ---------- CAD-1149（翔伍 12/15「全部お願い」）：長い手すりは、棒と受け金物を数えて組む／室内物干し ----------
     ・まっすぐの手すり（長さ L）＝ 棒（長い棒で足りるだけ、余りはそれ以上のいちばん短い棒）＋ 両端のエンドブラケット2個
       ＋ 途中の受け（壁付けブラケット。ピッチ以内ごと）＋ 棒のつなぎ（棒の本数−1）。色は棒の色、金物は色で値段が変わらない。
     ・メーカーごとの部材の品（カタログの item の id）は KIT1148。数え方の結果（何を何個）は行の「品番」の欄に書いて、見積の行にも出す。 */
  var KIT1148 = {
    daiken: [{ id: "B", name: "ベーシック（丸棒φ35）", cat: "sys35", bars: { 4000: "barB4000", 2700: "barB2700" }, mid: "brY", end: "endb", join: "jointk", pitch: 900 },
             { id: "G", name: "ゴム集成材（丸棒φ35）", cat: "sys35", bars: { 4000: "barG4000", 2700: "barG2700" }, mid: "brY", end: "endb", join: "jointk", pitch: 900 }],
    lixil: [{ id: "round", name: "ラウンド（丸）", cat: "round", bars: { 4000: "bar400", 3000: "bar300", 2000: "bar200", 600: "bar060" }, mid: "wallbr", end: "endbr", join: "conn", pitch: 900 },
            { id: "square", name: "スクエア（角）", cat: "square", bars: { 4000: "sbar400", 3000: "sbar300", 2000: "sbar200" }, mid: "swallbr", end: "sendbr", join: "sconn", pitch: 900 }],
    panasonic: [{ id: "s900", name: "連続手すり 900mmピッチ", cat: "s900", bars: { 4000: "bar4000", 2700: "bar2700" }, mid: "kabe", end: "endb", join: "flex", pitch: 900 },
                { id: "s1500", name: "連続手すり 1500mmピッチ", cat: "s1500", bars: { 4000: "bar4000", 2700: "bar2700" }, mid: "kabe", end: "endb", join: "flex", pitch: 1500 }]
  };
  function bars1148(L, lens){ lens = lens.slice().sort(function(a, b){ return a - b; }); var mx = lens[lens.length - 1], out = [];
    var ge = function(x){ return lens.filter(function(l){ return l >= x; })[0] || mx; };
    if (L <= mx){ out.push(ge(L)); return out; } var n = Math.floor(L / mx), rem = L - n * mx; for (var i = 0; i < n; i++) out.push(mx); if (rem > 30) out.push(ge(rem)); return out; }
  function kit1148(d, o){
    var K = KIT1148[String(d.maker || "").toLowerCase()], L = Math.round(+(o && o.len) || 0); if (!K || !(L > 0)) return null;
    var cp = pickById740(d, "color"), cname = function(id){ var v = cp ? (cp.values || []).filter(function(x){ return x.id === id; })[0] : null; return v ? v.name : id; };
    var price = function(cat, item, color){ var R = (d.base || []).filter(function(r){ return r.cat === cat && r.item === item; }); if (!R.length) return null; var r = R.filter(function(x){ return x.color === color; })[0] || R[0]; return +r.teika || 0; };
    var V = [], rows = [], cols = {};
    K.forEach(function(k){
      var B = bars1148(L, Object.keys(k.bars).map(Number)), sup = Math.ceil(L / k.pitch) + 1, mid = Math.max(0, sup - 2), jn = Math.max(0, B.length - 1);
      var colsK = {}; (d.base || []).forEach(function(r){ if (r.cat === k.cat && r.item === k.bars[B[0]] && r.color && r.color !== "NA") colsK[r.color] = 1; });
      var ok = false;
      Object.keys(colsK).forEach(function(c){
        var t = 0, bad = false, add = function(cat, item, n, col){ if (!n) return; var pr = price(cat, item, col); if (pr == null) bad = true; else t += pr * n; };
        B.forEach(function(bl){ add(k.cat, k.bars[bl], 1, c); }); add(k.cat, k.end, 2); add(k.cat, k.mid, mid); add(k.cat, k.join, jn);
        if (bad || !(t > 0)) return; ok = true; cols[c] = 1;
        var bs = {}; B.forEach(function(bl){ bs[bl] = (bs[bl] || 0) + 1; });
        rows.push({ kitser1148: k.id, color: c, teika: t, kit1148: 1, hinban: Object.keys(bs).map(function(bl){ return "棒" + bl + "×" + bs[bl]; }).join("・") + "・端の受け×2" + (mid ? "・途中の受け×" + mid : "") + (jn ? "・つなぎ×" + jn : "") });
      });
      if (ok) V.push({ id: k.id, name: k.name });
    });
    if (!rows.length) return null;
    return Object.assign({}, d, { src1146: d, kit1148: { L: L }, base: rows, adds: [],
      pick: [{ id: "kitser1148", name: "種類", values: V }, { id: "color", name: "色", values: Object.keys(cols).map(function(c){ return { id: c, name: cname(c) }; }) }] });
  }
  function hangerPrep1148(d, o){ var wall = !!(o && o.hk === "wall"), t = JSON.stringify((d.pick || []).map(function(p){ return (p.values || []).map(function(v){ return v.name; }); })) + String(d.seriesName || "");
    return (/壁付/.test(t) === wall) ? d : null; }
  function openEq1043(o, ek, done){
    $("mbox").innerHTML = "<h3>商品を選ぶ</h3><p class='hint'>読み込み中…</p>"; $("modal").hidden = false;
    var none = function(msg){ $("mbox").innerHTML = "<h3>商品を選ぶ</h3><p class='hint'>" + msg + "</p><div class='row'><button type='button' class='btn' id='c705x' style='width:100%;min-height:46px'>閉じる</button></div>"; $("c705x").onclick = function(){ $("modal").hidden = true; }; };
    loadIndex().then(function(){
      var L = list({ k: ek }).filter(function(e){ return e.file && !/^tk379:/.test(e.file); });
      /* CAD-1138（翔伍 12/15「はい」）：スイッチは「1か所の一式」の形（選ぶ段に ren＝連数 がある）に直ったカタログだけ出す。直っていない物は、じゅうちゃんの直しが届いたら自動で出る */
      return (ek === "sw" ? Promise.all(L.map(function(e){ return loadFile(e.file).then(function(d){ return (d.pick || []).some(function(p){ return p.id === "ren"; }) ? e : null; }, function(){ return null; }); })).then(function(R){ return R.filter(Boolean); }) : (SHK1140[ek] || PREP1146[ek]) ? Promise.all(L.map(function(e){ return loadFile(e.file).then(function(d){ return (SHK1140[ek] ? shelfPrep1140(d, o) : PREP1146[ek](d, o)) ? e : null; }, function(){ return null; }); })).then(function(R){ return R.filter(Boolean); }) : Promise.resolve(L)).then(function(L2){ L = L2;   /* CAD-1140：棚は、その幅に合うセットがあるメーカーだけ */
      if (ek === "geta") L = L.filter(function(e){ return e.maker === "lixil"; }).concat(L.filter(function(e){ return e.maker !== "lixil"; }));   /* CAD-1147：まっすぐの下駄箱（ローカウンター）の幅がそろっている LIXIL を先に */
      if (ek === "doorphone") L = L.filter(function(e){ return !/子機/.test(e.seriesName || ""); }).concat(L.filter(function(e){ return /子機/.test(e.seriesName || ""); }));   /* CAD-1144：ドアホンは親機と子機のセットを先に（玄関子機だけの品は後ろ） */
      if (!L.length){ none(NONE1146[ek] ? NONE1146[ek].replace("{L}", Math.round(+(o && o.len) || 0).toLocaleString("ja-JP")).replace("{W}", Math.round(+(o && o.w) || 0).toLocaleString("ja-JP")) : SHK1140[ek] ? "この棚の幅（内々 " + shelfW1140(o).toLocaleString("ja-JP") + "mm）に合うメーカーのセット品がありません（セット品は9尺・1.5間まで）。［自分で作る］のままにしてください。" : "この設備のカタログは、まだありません。"); return; }
      var cur = o.cat705 || null, ent = (cur && L.filter(function(x){ return x.file === cur.file; })[0]) || L.filter(function(x){ return x.tags && x.tags.grade === "中級"; })[0] || L[0];
      return loadFile(ent.file).then(function(d){
        if (SHK1140[ek]) d = shelfPrep1140(d, o) || d;   /* CAD-1140 */
        if (IT1144[ek]) d = itemPrep1144(d);   /* CAD-1144 */
        if (PREP1146[ek]) d = PREP1146[ek](d, o) || d;   /* CAD-1146 */
        st = { si: -1, sa: o, L: L, ent: ent, d: d, sel: Object.assign({}, cur && cur.file === ent.file ? cur.sel : {}), ad: Object.assign({}, cur && cur.file === ent.file ? cur.adds : {}), exi: null, done931: SHK1140[ek] ? function(sa){ shelfDone1140(sa); if (done) done(sa); } : done };
        (d.adds || []).forEach(function(a){ if (st.ad[a.id] == null) st.ad[a.id] = addDefault(a); });
        if (ek === "ub" && st.sel.size == null && o.ubSize && (d.pick || []).some(function(p){ return p.id === "size" && (p.values || []).some(function(v){ return v.id === o.ubSize; }); })) st.sel.size = o.ubSize;   /* 浴室の大きさ（図面の浴室の広さから） */
        st.ek1146 = ek;
        if (SHK1140[ek]) shelfSel1140(d, o, st.sel, st.ad); else if (IT1144[ek]) itemSel1144(d, o, st.sel); else if (SEL1146[ek]) SEL1146[ek](d, o, st.sel); else fix(d, st.sel);
        if (ek === "yukashu") SELADD1147(d, st.sel, st.ad);   /* CAD-1147：城東は点検口の大きさに合う収納庫を足しておく */
        draw();
      });
      });
    }).catch(function(x){ try { console.warn("[CAT705] 設備", x); } catch(y){} none("カタログを読み込めませんでした（電波を確かめてください）。"); });
  }
  function openExtra(i){
    var e = (S.extras || [])[i]; if (!e || !EQG848[e.k]) return;
    $("mbox").innerHTML = "<h3>カタログから選ぶ</h3><p class='hint'>読み込み中…</p>"; $("modal").hidden = false;
    loadIndex().then(function(){
      var L = list(e); if (!L.length){ $("mbox").innerHTML = "<h3>商品を選ぶ</h3><p class='hint'>カタログは、まだありません。</p><div class='row'><button type='button' class='btn' id='c705x' style='width:100%;min-height:46px'>閉じる</button></div>"; $("c705x").onclick = function(){ $("modal").hidden = true; }; return; }
      var cur = e.cat705 || null, ent = (cur && L.filter(function(x){ return x.file === cur.file; })[0]) || (e.tk379 && L.filter(function(x){ return x.file === "tk379:" + e.tk379; })[0]) || L[0];
      return loadFile(ent.file).then(function(d){
        st = { si: -1, sa: e, L: L, ent: ent, d: d, sel: Object.assign({}, cur && cur.file === ent.file ? cur.sel : {}), ad: Object.assign({}, cur && cur.file === ent.file ? cur.adds : {}), exi: i };
        (d.adds || []).forEach(function(a){ if (st.ad[a.id] == null) st.ad[a.id] = addDefault(a); });
        if (st.sel.size == null && e.size && (d.pick || []).some(function(p){ return p.id === "size" && (p.values || []).some(function(v){ return v.id === e.size; }); })) st.sel.size = e.size;
        fix(d, st.sel); draw();
      });
    }).catch(function(x){ try { console.warn("[CAT705] 浴室", x); } catch(y){} $("mbox").innerHTML = "<h3>カタログから選ぶ</h3><p class='hint'>カタログを読み込めませんでした（電波を確かめてください）。</p><div class='row'><button type='button' class='btn' id='c705x' style='width:100%;min-height:46px'>閉じる</button></div>"; $("c705x").onclick = function(){ $("modal").hidden = true; }; });
  }
  /* CAD-849：カタログの画面（値段を見るだけ）が使う道具 */
  var H849 = { rateD: rateD, isNet: isNet1141, fitSel: fitSel852, remap: remap852, noneOf: noneOf852, priced: priced, rowsFor: rowsFor, total: total, addDefault: addDefault, fix: fix, label: label, addDiff: addDiff, mkName: mkName, rate: rate,
    entries: function(){ var L = (idx || []).slice(); Object.keys(EQG848).forEach(function(k){ L = L.concat(tkList848({ k: k }, L.filter(function(e){ return EQG848[k].indexOf(e.group) >= 0; }))); }); return L; },
    eqOf: function(group){ for (var k in EQG848){ if (EQG848[k].indexOf(group) >= 0) return k; } return null; } };
  window.CAT705 = { v: 1, h849: H849, eqKinds: function(){ return Object.keys(EQG848); }, openExtra: openExtra, openKitchen: openKitchen, openEq: openEq1043, base: function(){ return BASE; }, setBase: function(b){ BASE = b; idx = null; files = Object.create(null); }, groupOf: groupOf, open: open, loadIndex: loadIndex, loadFile: loadFile, makers: function(){ var m = seenMakers.slice(); (S && S.sashes || []).forEach(function(sa){ if (sa.cat705 && m.indexOf(sa.cat705.maker) < 0) m.push(sa.cat705.maker); }); return m; }, _total: total, _fix: fix };
  /* 単価表の掛率の一覧にカタログのメーカーを早めに出すため、静かに一覧だけ読む（失敗しても何もしない） */
  setTimeout(function(){ try { loadIndex().catch(function(){}); } catch(e){} }, 4000);
})();
