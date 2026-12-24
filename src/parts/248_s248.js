
/* ===== CAD-379：定価×掛率（第1弾） =====
   データは teika-*.md（第1〜5弾）の「そのまま入れる」分だけ（税抜・メーカー公式で直接確認済み）。
   旧価格の印つき・保留・裏取れずは入れていない。各行：[id, カテゴリ, メーカー, 名前, 定価（税抜・円）, 〜開始価格か, 出典, 確認日]
   価格は商品のみで工事費は含まない（取付・撤去などの行は従来どおり別に出る）。
   掛率の保存キー gosei-kakeritsu-v1 は、利用者が掛率を変えた時だけ書く（読み込みでは書かない）。 */
const TEIKA379 = [
  ["t-rs", "toilet", "TOTO", "ネオレスト RS（タンクレス）", 327000, 1, "TOTO公式「ネオレスト タイプと価格一覧」", "2026-11-17"],
  ["t-as", "toilet", "TOTO", "ネオレスト AS（タンクレス）", 409000, 1, "TOTO公式「ネオレスト タイプと価格一覧」", "2026-11-17"],
  ["t-ls", "toilet", "TOTO", "ネオレスト LS（タンクレス）", 478000, 1, "TOTO公式「ネオレスト タイプと価格一覧」", "2026-11-17"],
  ["t-exn", "toilet", "TOTO", "ピュアレストEX セット（手洗なし・ウォシュレット付）", 373900, 0, "TOTO公式「ピュアレストEX」商品ページ", "2026-11-17"],
  ["t-ext", "toilet", "TOTO", "ピュアレストEX セット（手洗あり・ウォシュレット付）", 380700, 0, "TOTO公式「ピュアレストEX」商品ページ", "2026-11-17"],
  ["t-f4a", "toilet", "TOTO", "ウォシュレット アプリコットF4A（便座のみ）", 218500, 0, "TOTO公式「ピュアレストEX」商品ページ（セット内訳）", "2026-11-17"],
  ["t-ss", "toilet", "LIXIL", "サティスS（タンクレス）", 356000, 1, "LIXIL公式「サティス」", "2026-11-17"],
  ["t-sg", "toilet", "LIXIL", "サティスG（タンクレス）", 417000, 1, "LIXIL公式 サティススペシャルサイト", "2026-11-17"],
  ["t-sx", "toilet", "LIXIL", "サティスX（タンクレス）", 547000, 1, "LIXIL公式 サティススペシャルサイト", "2026-11-17"],
  ["t-alcf", "toilet", "Panasonic", "アラウーノ L-CLASS（床置き）", 352000, 1, "Panasonic公式ニュースリリース（2026-09-02）", "2026-11-17"],
  ["t-alcs", "toilet", "Panasonic", "アラウーノ L-CLASS（セミフロート）", 382000, 1, "Panasonic公式ニュースリリース（2026-09-02）", "2026-11-17"],
  ["t-as160", "toilet", "Panasonic", "アラウーノ S160", 279000, 1, "Panasonic公式「アラウーノ S160」プランページ", "2026-11-17"],
  ["s-lum", "senmen", "LIXIL", "ルミシス（ボウル一体タイプ）", 330000, 1, "LIXIL公式「洗面化粧室」", "2026-11-17"],
  ["s-cre", "senmen", "LIXIL", "クレヴィ", 400000, 1, "LIXIL公式「洗面化粧台・ランドリールーム」", "2026-11-17"],
  ["s-pia", "senmen", "LIXIL", "ピアラ", 210000, 1, "LIXIL公式「洗面化粧台・ランドリールーム」", "2026-11-17"],
  ["s-oft", "senmen", "LIXIL", "オフト", 130000, 1, "LIXIL公式「洗面化粧台・ランドリールーム」", "2026-11-17"],
  ["s-cus", "senmen", "LIXIL", "カスタム バニティ（ミラー・下棚なし）", 240000, 1, "LIXIL公式「洗面化粧室」", "2026-11-17"],
  ["s-use", "senmen", "Panasonic", "ウツクシーズSE", 259900, 1, "Panasonic公式 ハウジング商品連絡（2026年9月度）", "2026-11-17"],
  ["s-user", "senmen", "Panasonic", "ウツクシーズSE 代表構成（間口750・引出・3面鏡）", 324900, 0, "Panasonic公式「ウツクシーズSE」紹介ページ", "2026-11-17"],
  ["w-kyo", "tearai", "LIXIL", "狭小手洗シリーズ", 63000, 1, "LIXIL公式「手洗キャビネット・手洗カウンター・手洗器」", "2026-11-17"],
  ["w-cof", "tearai", "LIXIL", "コフレル（手洗キャビネット）", 114000, 1, "LIXIL公式「手洗キャビネット・手洗カウンター・手洗器」", "2026-11-17"],
  ["w-cap", "tearai", "LIXIL", "キャパシア（手洗キャビネット）", 136900, 1, "LIXIL公式「手洗キャビネット・手洗カウンター・手洗器」", "2026-11-17"],
  ["u-sn", "ub", "TOTO", "サザナ Nタイプ（1616・基本仕様）", 904000, 0, "TOTO公式「サザナ タイプと価格一覧」", "2026-11-17"],
  ["u-ss", "ub", "TOTO", "サザナ Sタイプ（1616・基本仕様）", 1126000, 0, "TOTO公式「サザナ タイプと価格一覧」", "2026-11-17"],
  ["u-st", "ub", "TOTO", "サザナ Tタイプ（1616・基本仕様）", 1181000, 0, "TOTO公式「サザナ タイプと価格一覧」", "2026-11-17"],
  ["u-sp", "ub", "TOTO", "サザナ Pタイプ（1616・基本仕様）", 1368000, 0, "TOTO公式「サザナ タイプと価格一覧」", "2026-11-17"],
  ["u-sf", "ub", "TOTO", "サザナ Fタイプ（1616・基本仕様）", 1564000, 0, "TOTO公式「サザナ タイプと価格一覧」", "2026-11-17"],
  ["u-omin", "ub", "Panasonic", "オフローラ ミニマムセレクト（1616）", 1070850, 0, "Panasonic公式「オフローラ ベースプラン」", "2026-11-17"],
  ["u-obase", "ub", "Panasonic", "オフローラ ベースプラン（1616）", 1273250, 0, "Panasonic公式「オフローラ ベースプラン」", "2026-11-17"],
  ["u-osugo", "ub", "Panasonic", "オフローラ スゴピカクリーン（1616）", 1359600, 0, "Panasonic公式「オフローラ ベースプラン」", "2026-11-17"],
  ["k-shi", "kitchen", "LIXIL", "シエラ（I型255・パッケージ）", 738000, 1, "LIXIL公式「シエラ」商品ページ", "2026-11-18"],
  ["k-noc", "kitchen", "LIXIL", "ノクト（I型255・フロアユニットのみ）", 1111000, 1, "LIXIL公式「ノクト」商品ページ", "2026-11-18"],
  ["k-ric", "kitchen", "LIXIL", "リシェル（I型255・パッケージ）", 1028000, 1, "LIXIL公式「リシェル」商品ページ", "2026-11-18"],
  ["k-ess", "kitchen", "Panasonic", "ラクシーナ エッセンシャルプラン（I型2550）", 1365100, 0, "Panasonic公式「ラクシーナ エッセンシャルプラン」", "2026-11-18"],
  ["k-cen", "kitchen", "クリナップ", "セントロ（I型255）", 1477000, 1, "クリナップ公式「キッチン」", "2026-11-18"],
  ["k-ste", "kitchen", "クリナップ", "ステディア（I型255）", 910000, 1, "クリナップ公式「キッチン」", "2026-11-18"],
  ["k-rak", "kitchen", "クリナップ", "ラクエラ（I型255）", 709000, 1, "クリナップ公式「キッチン」", "2026-11-18"]
].map(a => ({id: a[0], cat: a[1], maker: a[2], name: a[3], price: a[4], from: !!a[5], src: a[6], date: a[7]}));
var KAKE379 = {all: 65, by: {}};   /* 掛率（%）。初期値：全体65%・メーカー別なし */
try { const k379 = JSON.parse(localStorage.getItem("gosei-kakeritsu-v1") || "null"); if (k379 && k379.all > 0) KAKE379 = {all: +k379.all, by: k379.by || {}, byg: k379.byg || {}, my: k379.my || {}}; } catch (e) {}
KAKE379.byg = KAKE379.byg || {};
function saveKake379(){ try { localStorage.setItem("gosei-kakeritsu-v1", JSON.stringify(KAKE379)); } catch (e) {} }
try { if (!localStorage.getItem("kake873")){ if (KAKE379.all === 65) KAKE379.all = 31; saveKake379(); localStorage.setItem("kake873", "1"); } } catch (e) {}
try { if (!localStorage.getItem("kake880")){   /* CAD-880（翔伍 12/2「タカラとか掛け率もっとたかい」「頼んだ事ない物は仮に」「どのぐらいか予測も」）
     実際の見積・請求で分かっている掛率だけ「自分」（KAKE379.my）。他は予測の値で「仮」。
     予測：三和の住設（定価の30〜32%）を基準に、ショールーム直売中心のタカラは値引きが小さいので高め、建材メーカーは中くらい */
  KAKE379.my = KAKE379.my || {};
  if (KAKE379.all === 31 || KAKE379.all === 65) KAKE379.all = 55;
  const P = { "TOTO": 35, "LIXIL": 35, "Panasonic": 35, "クリナップ": 40, "タカラスタンダード": 65, "大建工業": 45, "ノダ": 45, "永大産業": 45, "ウッドワン": 55, "三協アルミ": 52, "YKK AP": 50 };
  Object.keys(P).forEach(k => { if (!(KAKE379.by[k] > 0)) KAKE379.by[k] = P[k]; });
  ["日立", "LIXIL|内窓", "LIXIL|玄関ドア", "LIXIL|勝手口ドア", "YKK AP|サッシ"].forEach(k => { KAKE379.my[k] = 1; });   /* 実際の見積から */
  saveKake379(); localStorage.setItem("kake880", "1"); } } catch (e) {}
KAKE379.my = KAKE379.my || {};
try { if (!localStorage.getItem("kake879")){   /* CAD-879：ウベモクの見積（2026/3〜6）から。サッシはトイレ等（三和31%）と掛率が違うので、メーカー×種類で持つ */
  const G = { "LIXIL|内窓": 51.6, "LIXIL|外窓交換": 51.6, "LIXIL|玄関ドア": 60.3, "LIXIL|勝手口ドア": 56.4, "YKK AP|サッシ": 52.3 };
  Object.keys(G).forEach(k => { if (!(KAKE379.byg[k] > 0)) KAKE379.byg[k] = G[k]; }); saveKake379(); localStorage.setItem("kake879", "1"); } } catch (e) {}
try { if (!localStorage.getItem("kake874")){ if (!KAKE379.by["日立"]) KAKE379.by["日立"] = 23.5; saveKake379(); localStorage.setItem("kake874", "1"); } } catch (e) {}   /* CAD-874：日立（エコキュート）は定価の23.5%（4/12 の内訳書） */   /* CAD-873：翔伍が三和から買う掛率（定価の30〜32%）。初期の65%のままなら31%に */
function tkEntry379(id){ return TEIKA379.find(t => t.id === id) || null; }
function cat705Tk(e){ const c = e && e.cat705; return (c && c.teika > 0) ? {id: "cat705", price: c.teika, maker: c.maker, name: c.label, from: false, net1141: c.net1141 ? 1 : 0} : null; }   /* CAD-848：設備をカタログから選んだ時は、その定価を使う */
/* CAD-1212：メーカーの名前の正本（data 枝の記号 → 画面に出す名前）。前は部材ごとに表があり、カタログの画面では60社が「SANGETSU」「KMEW」の様に英字のままで、
   掛け率の一覧にも「SANGETSU」と「サンゲツ」、「DAIKEN」と「大建工業」が別々に並んでいた（名前が違うので、大建の天井材・羽目板に大建工業の掛け率が効いていなかった）。
   メーカーを足した時は、ここに1つ足す */
window.MKJ1212 = { lixil: "LIXIL", toto: "TOTO", panasonic: "Panasonic", takara: "タカラスタンダード", cleanup: "クリナップ", toclas: "トクラス", housetec: "ハウステック", daiken: "大建工業", noda: "ノダ", woodone: "ウッドワン", eidai: "永大産業",
  woodtec: "朝日ウッドテック", asahi: "朝日ウッドテック", ikuta: "イクタ", toyotex: "東洋テックス", ykk: "YKK AP", ykkap: "YKK AP", sankyo: "三協アルミ", odelic: "オーデリック", tachikawa: "タチカワブラインド", aiphone: "アイホン",
  sangetsu: "サンゲツ", toli: "東リ", lilycolor: "リリカラ", sincol: "シンコール", tokiwa: "トキワ", runon: "ルノン", tajima: "タジマ", nagoyamosaic: "名古屋モザイク", aica: "アイカ工業", bankyo: "万協", fukuvi: "フクビ化学工業", joto: "城東テクノ", kgpaltec: "ケージーパルテック",
  mitsubishi: "三菱電機", hitachi: "日立", corona: "コロナ", daikin: "ダイキン", noritz: "ノーリツ", rinnai: "リンナイ", toshiba: "東芝ライテック", jimbo: "神保電器", daiko: "大光電機", koizumi: "コイズミ照明", dnlighting: "DNライティング", endo: "遠藤照明", maxray: "マックスレイ",
  nichiha: "ニチハ", kmew: "ケイミュー", igkogyo: "アイジー工業", shizureki: "静岡瀝青工業", nisshin: "日新工業", sekino: "セキノ興産", gantan: "元旦ビューティ工業", inagaki: "稲垣商事", tanita: "タニタハウジングウェア", yodoko: "ヨドコウ", jfekouhan: "JFE鋼板", nipponsteel: "日鉄鋼板",
  shinto: "新東", marusugi: "マルスギ", maruso: "丸惣", kawara100: "石州瓦", nipponpaint: "日本ペイント", kansai: "関西ペイント", skkaken: "エスケー化研", astec: "アステックペイント", mizutani: "水谷ペイント", rockpaint: "ロックペイント", seim: "セイム",
  toso: "トーソー", kawaguchigiken: "川口技研", technotech: "テクノテック", naka: "ナカ工業", matsuroku: "マツ六", tanaka: "タナカ", kaneshin: "カネシン", nafco: "ナフコ", cainz: "カインズ", konan: "コーナン", komeri: "コメリ" };
window.mkJ1212 = function(m){ const s = String(m == null ? "" : m); return window.MKJ1212[s.toLowerCase()] || s; };   /* 記号でも、前に英字で保存した名前（SANGETSU・DAIKEN）でも、今の名前に */
{ let ch = false; ["by", "my"].forEach(b => { const o = KAKE379[b] || {}; Object.keys(o).forEach(k => { const a = k.split("|"), n = [mkJ1212(a[0])].concat(a.slice(1)).join("|"); if (n !== k){ if (o[n] == null) o[n] = o[k]; delete o[k]; ch = true; } }); }); if (ch) saveKake379(); }   /* 英字の名前で入れてあった掛け率も、今の名前へ */
function tkRatePct379(maker, grp){ maker = mkJ1212(maker); const g = grp && KAKE379.byg ? KAKE379.byg[maker + "|" + grp] : 0; if (g > 0) return g; const b = KAKE379.by[maker]; return (b > 0 ? b : KAKE379.all); }   /* CAD-879：メーカー×種類（例 LIXIL|内窓）の掛率があればそれを使う */
function tkUnit379(t){ return Math.round(t.price * tkRatePct379(t.maker, t.grp || t.group) / 100); }
function tkRowObj379(name, t, n2){
  if (t && t.net1141) return {name, spec: `${n2}台 × ${fmt(t.price)}円（ネット価格・参考。通販の値段なので掛率なし・${t.maker}）`, qty: "", cost: t.price * n2, avg: false, fix: {kind: "teika379", maker: t.maker}, q: n2};   /* CAD-1142 */
  const u = tkUnit379(t);
  return {name, spec: `${n2}台 × ${fmt(u)}円（定価${fmt(t.price)}円${t.from ? "〜" : ""} × 掛率${fmt(tkRatePct379(t.maker, t.grp || t.group), 1)}%・${t.maker}${t.grp ? "・" + t.grp : ""}）`, qty: "", cost: u * n2, avg: false, fix: {kind: "teika379", maker: t.maker}, q: n2};
}
function tkSelHTML379(e, i){
  const list = TEIKA379.filter(t => t.cat === e.k);
  if (!list.length) return "";
  const cur = e.tk379 ? tkEntry379(e.tk379) : null;
  let h = `<div class="sub2" style="margin-top:6px">種類（定価から選ぶ）</div><select data-tk379="${i}" style="width:100%;margin-top:2px"><option value="">指定なし（今の単価）</option>` +
    list.map(t => `<option value="${t.id}"${e.tk379 === t.id ? " selected" : ""}>${esc(t.maker)} ${esc(t.name)}（定価 ${fmt(t.price)}円${t.from ? "〜" : ""}）</option>`).join("") + `</select>`;
  if (cur) h += `<p class="hint" style="margin:4px 2px 0">本体の単価＝定価 ${fmt(cur.price)}円 × 掛率${fmt(tkRatePct379(cur.maker), 1)}%（${esc(cur.maker)}）＝ <b>${fmt(tkUnit379(cur))}円</b>（商品のみ・税抜）<br>出典：${esc(cur.src)}／確認日 ${cur.date}</p>`;
  else h += `<p class="hint" style="margin:4px 2px 0">選ぶと、本体の単価が「メーカー定価 × 掛率」になります。掛率は単価表の画面で変えられます。</p>`;
  return h;
}
function drawKake379(){
  const el = document.getElementById("kakeList379"); if (!el) return;
  const makers = []; TEIKA379.concat(typeof TEIKA386!== "undefined"? TEIKA386: []).forEach(t => { if (!makers.includes(t.maker)) makers.push(t.maker);}); try { (window.CAT705 ? window.CAT705.makers() : []).forEach(mk => { if (!makers.includes(mk)) makers.push(mk); }); } catch(e){} try { (S.wcat827 || []).concat(...(S.fl || []).map((f, i) => i !== S.fi && f && f.snap && f.snap.wcat827 || [])).forEach(o => ["w", "c"].forEach(k => { const mk = o[k] && o[k].maker; if (mk && !makers.includes(mk)) makers.push(mk); })); } catch(e){} { const u = [...new Set(makers.map(m => mkJ1212(m)))]; makers.length = 0; makers.push(...u); }   /* CAD-1212：同じメーカーを2つの名前で並べない */   /* CAD-831：壁・天井で選んだメーカーも */   /* CAD-705：カタログのメーカーも並べる */ /* CAD-386：第2弾のメーカーも並べる */
  const tg880 = k => (KAKE379.my || {})[k] ? `<span class="my873">自分</span> ` : `<span class="kari">仮</span> `, sm880 = k => (KAKE379.my || {})[k] ? "" : "予測の値・";   /* CAD-880 */
  let h = `<button class="set" data-kake379="__all" type="button"><span>${tg880("__all")}全体の掛率<small>${sm880("__all")}メーカー別が無い時に使う</small></span><b>${fmt(KAKE379.all, 1)}%</b></button>`;
  h += makers.map(mk => { const b = KAKE379.by[mk]; return `<button class="set" data-kake379="${esc(mk)}" type="button"><span>${tg880(mk)}${esc(mk)}<small>${sm880(mk)}${b ? "メーカー別の掛率" : "全体の掛率を使用中"}</small></span><b>${fmt(b || KAKE379.all, 1)}%</b></button>`; }).join("");
  const gk879 = Object.keys(KAKE379.byg || {});
  if (gk879.length) h += `<div class="sub2" style="margin:10px 2px 2px;font-weight:800">メーカー×種類の掛率（こちらが優先）</div>` + gk879.map(k => { const a = k.split("|"); return `<button class="set" data-kakeg879="${esc(k)}" type="button"><span>${tg880(k)}${esc(a[0])}（${esc(a[1])}）<small>${(KAKE379.my || {})[k] ? "ウベモクの見積から" : "予測の値（見積なし）"}</small></span><b>${fmt(KAKE379.byg[k], 1)}%</b></button>`; }).join("");
  h += `<p class="hint">種類（定価）を選んだ商品は、単価＝メーカー定価（税抜）×掛率 で計算します。材料屋との掛率に合わせて変えてください。</p>`;
  el.innerHTML = h;
  el.querySelectorAll("[data-kakeg879]").forEach(b => b.onclick = () => { const k = b.dataset.kakeg879, a = k.split("|"); openPad({title: `${a[0]}（${a[1]}）の掛率`, sub: "空のまま決定で、この行を消してメーカーの掛率に戻ります", unit: "%", value: KAKE379.byg[k] || "", done: v => { KAKE379.my = KAKE379.my || {}; if (v == null || !(v > 0)){ delete KAKE379.byg[k]; delete KAKE379.my[k]; } else { KAKE379.byg[k] = v; KAKE379.my[k] = 1; } saveKake379(); drawPrice(); }}); });   /* CAD-879・880 */
  el.querySelectorAll("[data-kake379]").forEach(b => b.onclick = () => {
    const mk = b.dataset.kake379;
    if (mk === "__all") openPad({title: "全体の掛率", sub: "メーカー別の掛率が無い時に使います", unit: "%", value: KAKE379.all, done: v => { if (v != null && v > 0){ KAKE379.all = v; KAKE379.my = KAKE379.my || {}; KAKE379.my.__all = 1; } saveKake379(); drawPrice(); }});
    else openPad({title: `${mk} の掛率`, sub: "空のまま決定で、全体の掛率に戻ります", unit: "%", value: KAKE379.by[mk] || "", done: v => { KAKE379.my = KAKE379.my || {}; if (v == null || !(v > 0)){ delete KAKE379.by[mk]; delete KAKE379.my[mk]; } else { KAKE379.by[mk] = v; KAKE379.my[mk] = 1; } saveKake379(); drawPrice(); }});
  });
}
window.__drawKake379 = drawKake379;
