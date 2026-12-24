/* ---------- ④ 仕様 ---------- */
/* CAD-405：この表の w・h は全て枠外寸法（ドアも窓と同じ物差し。本人の決定 2026-11-15／2026-11-20）。
   ドアの数値は本人の決定で現行のまま枠外寸法として扱う。根拠と照合結果は
   harness/audit-door-wakugai-2026-11-20.md。開口（建具なし）だけは開口そのものの寸法。
   CAD-406：本人の決定「数字はメーカーを信じて下さい」（2026-11-20）で、カタログの
   枠外寸法と食い違う2件をカタログどおりに直した：片開き 778→780、玄関シングル
   922→920。保存済みの家の数字は書き換えない（この表と初期値だけの変更）。
   CAD-416：建具詳細の調査（materials/tategu-shosai-2026-11-20.md 7・9・11節）で
   公式規格と食い違う3件を直した：玄関シングル 920→922（YKKヴェナートD30・
   三協ファノーバ2の枠外。LIXILジエスタ2は924でメーカー差あり）、勝手口
   785→780（YKKエピソードII NEO 呼称07420＝780×2030。785×2030の製品は無い）、
   玄関引き戸 片引き 1235×2230→1675×2200（三協ファノーバSD片引きの標準
   サイズ。片引きの枠総幅は開口＋引込み部で、枠外1235の規格は無い）。
   保存済みの家の数字は書き換えない（この表だけの変更）。 */
/* CAD-967：測って入れた窓の下の高さ（sa.sill）があれば、決まり（上端2030・種類ごとの高さ）より優先する */
function MS966(s){ return (s && s.sill != null && s.sill !== "" && isFinite(+s.sill)) ? +s.sill : null; }
const SASH = [
  {cat:"掃き出し", name:"16520", w:1690, h:2030}, {cat:"掃き出し", name:"16522", w:1690, h:2230}, {cat:"掃き出し", name:"11920", w:1235, h:2030}, {cat:"掃き出し", name:"25620（4枚建）", w:2600, h:2030},
  {cat:"腰窓", name:"16511", w:1690, h:1170}, {cat:"腰窓", name:"16509", w:1690, h:970}, {cat:"腰窓", name:"11911", w:1235, h:1170}, {cat:"腰窓", name:"11909", w:1235, h:970}, {cat:"腰窓", name:"07411", w:780, h:1170},
  {cat:"小窓", name:"07409", w:780, h:970}, {cat:"小窓", name:"07407", w:780, h:770}, {cat:"小窓", name:"07405", w:780, h:570}, {cat:"小窓", name:"03605", w:405, h:570},
  {cat:"FIX", name:"07407", w:780, h:770}, {cat:"FIX", name:"11905", w:1235, h:570}, {cat:"FIX", name:"16505", w:1690, h:570},
  {cat:"玄関", name:"シングル（片開き）", w:922, h:2330}, {cat:"玄関", name:"親子ドア", w:1235, h:2330}, {cat:"玄関", name:"引き戸 片引き", w:1675, h:2200}, {cat:"玄関", name:"引き戸 2枚建", w:1690, h:2230}, {cat:"勝手口", name:"ドア", w:780, h:2030},
  {cat:"室内ドア", name:"片開き", w:780, h:2033}, {cat:"室内ドア", name:"片引き戸", w:1645, h:2033}, {cat:"室内ドア", name:"引違い戸", w:1645, h:2033}, {cat:"室内ドア", name:"片引き戸（上吊り）", w:1645, h:2033},
  {cat:"クローゼット", name:"折れ戸 2枚", w:850, h:2033}, {cat:"クローゼット", name:"折れ戸 4枚", w:1645, h:2033},
  {cat:"シャッター", name:"手動", w:2000, h:2000}, {cat:"シャッター", name:"手動", w:2560, h:2200}, {cat:"シャッター", name:"手動", w:3000, h:2400},
  {cat:"シャッター", name:"電動", w:2000, h:2000}, {cat:"シャッター", name:"電動", w:2560, h:2200}, {cat:"シャッター", name:"電動", w:3000, h:2400},
  {cat:"シャッター", name:"オーバースライダー", w:2560, h:2200},
  {cat:"開口", name:"建具なし", w:1690, h:2030}, {cat:"開口", name:"建具なし", w:2560, h:2200}, {cat:"開口", name:"建具なし", w:910, h:1800}
];
/* CAD-1215：窓の呼び名（16509 など）は、大きさから決める。大きさだけ変えると、名前が前の大きさのまま残って、見積に「腰窓 16511・枠外 1690×770」と出ていた（建材屋さんに頼む時に間違える）。
   前の3けた＝幅、後ろの2けた＝高さ（日本サッシ協会の呼び寸法・枠外）。表に無い大きさは「寸法指定」。カタログから選んだ窓（cat705）は触らない */
function sashYobi1215(s){
  const YOBI1215 = sashYobi1215.T || (sashYobi1215.T = { w: {405: "036", 640: "060", 730: "069", 780: "074", 820: "078", 870: "083", 1185: "114", 1235: "119", 1320: "128", 1370: "133", 1540: "150", 1640: "160", 1690: "165", 1800: "176", 1845: "180", 1900: "186", 2550: "251", 2600: "256"},
  h: {370: "03", 570: "05", 770: "07", 970: "09", 1170: "11", 1370: "13", 1570: "15", 1830: "18", 2030: "20", 2230: "22"} });   /* 関数の中に置く（開いた直後の読み込み（01）から、この表より先に呼ばれるため） */
  if (!s || s.cat705 || !/^(掃き出し|腰窓|小窓|FIX)$/.test(s.cat || "")) return false;
  const m = String(s.name || "").match(/^\d{5}(.*)$/); if (!m && s.name !== "寸法指定") return false;
  const W = YOBI1215.w[Math.round(+s.w)], H = YOBI1215.h[Math.round(+s.h)], nm = W && H ? W + H + (+s.w >= 2550 && /掃き出し/.test(s.cat) ? "（4枚建）" : "") : "寸法指定";
  if (nm === s.name) return false; s.name = nm; return true;
}
const MEMBERS = [
  ["dodai", "土台", "105角"], ["obiki", "大引", "105角"], ["hashira", "柱", "105角"], ["mabashira", "間柱", ""], ["suji", "筋交い", "45×105"],
  ["keta", "桁・胴差", ""], ["hari", "小屋梁", ""], ["tsuka", "小屋束", ""], ["moya", "母屋・棟木", ""], ["taruki", "垂木", "45×60"], ["hafu", "破風・鼻隠し", "24×180"], ["sumigi", "隅木", "105×150"], ["yukabari", "2階床梁", ""], ["tenjo", "天井下地（野縁・野縁受け・吊木）", "36×45"]
];
const GBW = ["石膏ボード 9.5", "石膏ボード 12.5", "石膏ボード 15", "強化石膏ボード 12.5", "強化石膏ボード 15", "シージングボード 9.5", "シージングボード 12.5", "ラワン合板 5.5", "ラワン合板 9", "ラワン合板 12"];
const GBC = ["石膏ボード 9.5", "石膏ボード 12.5", "強化石膏ボード 12.5", "強化石膏ボード 15", "ケイカル板 6"];
const edgeName = i => { const e = S.edges[i]; return `辺${i + 1}（${{R:"上側",L:"下側",D:"右側",U:"左側",A:"斜め"}[e.d] || ""}・${fmt(e.v)}）`; };
function wallLabel(i){
  if (i == null || i < 0 || !S.edges || !S.edges[i]) return "間仕切りの壁";
  const e = S.edges[i];
  if (e.d === "A"){ const n = edgeOutNormal(i), ang = Math.atan2(n[0], -n[1]) * 180 / Math.PI; return `${["上側", "右上", "右側", "右下", "下側", "左下", "左側", "左上"][Math.round(((ang % 360) + 360) % 360 / 45) % 8]}の斜めの壁 ${fmt(e.v)}`; }   /* CAD-785 */
  const side = posWord(edgeOutNormal(i));
  return `${side}の壁 ${fmt(e.v)}${i === S.house ? "（母屋）" : ""}`;
}
function gaiOn(i, f){ return !(S.gaiFace && S.gaiFace[i + "-" + f] === false); }
function renderGai(){
  const box = $("gaiBox"); if (!box) return;
  if (!S.edges || unknown()){ box.innerHTML = ""; return; }
  const pick = S.gaiMode === "pick", two = S.floors === 2 && S.mode !== "rf", fls = two ? [1, 2] : [1];
  const gd = S.gaiDir || (S.gaiheki === "yakisugi" ? "tate" : "yoko");
  let h = S.gaiheki === "nuri" ? "" : `<div class="seg" style="margin-top:6px"><button data-gd="yoko" aria-pressed="${gd === "yoko"}" type="button">横貼り</button><button data-gd="tate" aria-pressed="${gd === "tate"}" type="button">縦貼り</button></div>${two ? (() => { const gx = S.gaiMid || "auto", on = gx === "yes" || (gx === "auto" && gd === "tate"); return `<div class="seg" style="margin-top:8px"><button data-gx="auto" aria-pressed="${gx === "auto"}" type="button">おまかせ</button><button data-gx="yes" aria-pressed="${gx === "yes"}" type="button">入れる</button><button data-gx="no" aria-pressed="${gx === "no"}" type="button">入れない</button></div><p class="hint">中間水切り（1階と2階の境）：${gx === "auto" ? (gd === "tate" ? "縦貼りなので、入れます。" : "横貼りなので、入れません。") : on ? "入れます。" : "入れません。"}</p>`; })() : `<p class="hint">${gd === "tate" ? "縦貼りは、2階建てのとき、1階と2階の境に「中間水切り」を入れます。" : "横貼りは、中間水切りを入れません（土台と窓の上だけ）。"}</p>`}`;
  /* CAD-689：サイディングの出し方。㎡単価（材工）か、建材屋の値段で材料を拾う（板・出隅・金具・テープ・ジョイナー＋張り手間） */
  if (S.gaiheki === "siding"){ const sm = S.sidMat || ""; h += `<div class="sub2" style="margin-top:8px">サイディングの出し方</div><div class="seg"><button data-sm="" aria-pressed="${!sm}" type="button">㎡単価</button><button data-sm="16" aria-pressed="${sm === "16"}" type="button">材料を拾う 16mm</button><button data-sm="14" aria-pressed="${sm === "14"}" type="button">材料を拾う 14mm</button></div>${sm ? `<p class="hint" style="margin:4px 2px 0">板（455×3030・ロス1割）・同質出隅・本体金具・防水テープ・目地ジョイナーを建材屋の値段で、張り手間を㎡で出します。胴縁・シートは「透湿防水シート・胴縁」の行のままです。</p>` : ""}`; }
  h += `<div class="seg" style="margin-top:6px"><button data-gm="all" aria-pressed="${!pick}" type="button">ぜんぶの面</button><button data-gm="pick" aria-pressed="${pick}" type="button">面・階を選ぶ</button></div>`;
  if (pick){
    h += `<p class="hint">張る面をタップ（青＝張る）。選んだ面だけ、面積・シート・胴縁・役物・コーキングを出します。</p>`;
    S.edges.forEach((e, i) => { if (i === S.house) return;
      h += `<div style="display:flex;align-items:center;gap:6px"><span style="flex:1;font-size:14px">${wallLabel(i)}</span><span class="chips" style="margin:2px 0">${fls.map(f => `<button data-gf="${i}-${f}" aria-pressed="${gaiOn(i, f)}" type="button">${two ? f + "階" : "張る"}</button>`).join("")}</span></div>`; });
    if (isRect()) h += `<div class="chips"><button data-gg="1" aria-pressed="${!!S.gaiGable}" type="button">妻の三角部分も張る</button></div>`;
    h += `<div class="chips">${two ? `<button data-gq="1" type="button">1階ぜんぶ</button><button data-gq="2" type="button">2階ぜんぶ</button>` : ""}<button data-gq="all" type="button">ぜんぶ張る</button><button data-gq="none" type="button">ぜんぶ外す</button></div>`;
  }
  box.innerHTML = h;
  box.querySelectorAll("[data-gd]").forEach(b => b.onclick = () => { S.gaiDir = b.dataset.gd; save(); drawSpec(); });
  box.querySelectorAll("[data-gx]").forEach(b => b.onclick = () => { S.gaiMid = b.dataset.gx; save(); drawSpec(); });
  box.querySelectorAll("[data-gm]").forEach(b => b.onclick = () => { S.gaiMode = b.dataset.gm; save(); drawSpec(); });
  box.querySelectorAll("[data-sm]").forEach(b => b.onclick = () => { S.sidMat = b.dataset.sm || ""; save(); drawSpec(); });
  box.querySelectorAll("[data-gf]").forEach(b => b.onclick = () => { S.gaiFace = S.gaiFace || {}; const k = b.dataset.gf; S.gaiFace[k] = S.gaiFace[k] === false; save(); drawSpec(); });
  box.querySelectorAll("[data-gg]").forEach(b => b.onclick = () => { S.gaiGable = !S.gaiGable; save(); drawSpec(); });
  box.querySelectorAll("[data-gq]").forEach(b => b.onclick = () => { const q = b.dataset.gq; S.gaiFace = {}; if (q !== "all") S.edges.forEach((e, i) => { fls.forEach(f => { if (q === "none" || +q !== f) S.gaiFace[i + "-" + f] = false; }); }); save(); drawSpec(); });
}
function segBind(sel, key, conv, after){
  document.querySelectorAll(sel).forEach(b => {
    const v = conv(b.dataset[Object.keys(b.dataset)[0]]);
    b.setAttribute("aria-pressed", String(S[key] === v));
    b.onclick = () => { S[key] = v; save(); after(); };
  });
}
function sujiAuto(){
  /* ===== 段階1・周辺一本化：sujiAuto（旧連鎖 blk30 → 本体 を畳み込み） ===== フォールバック型：新方式 sujiWall() を試し、例外時のみ旧方式（下の本体）へ落ちる。
     sujiWall は blk30 の全局関数のため直接呼ぶ。blk30 評価前の呼び出しではラッパー自体が無く本体だけだった元の姿に合わせ、定義済みの時だけ試す。
     sujiWall() が返した物の .n を返す点も元のまま（例外でない限り旧方式へは落ちない）。 */
  if (typeof sujiWall === "function"){ try { return sujiWall().n; } catch(e){} }
  const per = S.edges.reduce((a, e, i) => a + (i === S.house || i === S.noWall ? 0 : e.v), 0); const bays = Math.ceil(per / 1820); return Math.max(4, Math.ceil(bays / 2)) * (S.suji === "tasuki" ? 2 : 1);
}
/* ---------- 仕様：壁・天井の工事は「枝分かれ」で選ぶ（選んだ道だけが育つ） ---------- */
const rfTreeUI = {w: false, wm: false, c: false, cm: false};
function rfVerbW(){ const m = S.rfWallMat || "cloth"; return m === "paint" ? "塗装の塗り替え" : m === "diato" ? "珪藻土の塗り替え" : m === "shikkui" ? "漆喰の塗り替え" : m === "juraku" ? "聚楽の塗り替え" : "クロス張替え"; }
function rfVerbC(){ const m = S.rfCeilMat || "cloth"; return m === "paint" ? "塗装の塗り替え" : m === "lami" ? "ラミテン張替え" : "クロス張替え"; }
function rfTBtn(on, label, act, full){ return `<button type="button" data-tree="${act}" aria-pressed="${!!on}"${full ? ' style="grid-column:1/-1"' : ""}>${label}</button>`; }
function rfTRow(){ return `<div class="seg v">${[...arguments].join("")}</div>`; }
function rfTSet(act){
  const [t, v] = act.split(":");
  if (t === "w"){
    if (v === "reform"){ rfTreeUI.w = true; }
    else if (v === "mashi"){ rfTreeUI.wm = true; }
    else { S.rfWall = v; if (v === "none" || v === "cloth"){ rfTreeUI.w = false; rfTreeUI.wm = false; } save(); }
  } else {
    if (v === "reform"){ rfTreeUI.c = true; }
    else if (v === "mashi"){ rfTreeUI.cm = true; }
    else { S.rfCeil = v; if (v === "none" || v === "cloth"){ rfTreeUI.c = false; rfTreeUI.cm = false; } save(); }
  }
  drawSpec();
}
function drawRfTrees(){
  const LBLW = {none: "工事なし", fin: "増し貼り（仕上げのみ）", base: "増し貼り（下地ボード＋仕上げ）", board: "ボード張替え"};
  const LBLC = {none: "工事なし", fin: "増し貼り（仕上げのみ）", base: "増し貼り（下地ボード＋仕上げ）", board: "ボード張替え", frame: "下地から改修"};
  const wv = S.rfWall || "none", wDeep = wv === "fin" || wv === "base" || wv === "board", wMashi = wv === "fin" || wv === "base";
  const wOpen = wDeep || rfTreeUI.w, wMOpen = wMashi || rfTreeUI.wm;
  const wt = $("rfWallTop"), wd = $("rfWallDeep");
  if (wt && wd){
    wt.innerHTML = rfTRow(rfTBtn(wv === "none", "工事なし", "w:none"), rfTBtn(wv === "cloth", rfVerbW(), "w:cloth"), rfTBtn(wDeep, "リフォーム", "w:reform", true));
    let h = "";
    if (wOpen){
      h += `<div class="sub2">リフォーム：今の壁をどうするか</div>` + rfTRow(rfTBtn(wMashi, "増し貼り", "w:mashi"), rfTBtn(wv === "board", "ボード張替え", "w:board"));
      if (wMOpen) h += `<div class="sub2">増し貼りの内容</div>` + rfTRow(rfTBtn(wv === "fin", "仕上げのみ", "w:fin"), rfTBtn(wv === "base", "下地ボード＋仕上げ", "w:base"));
    }
    h += `<p class="hint" style="margin:6px 2px 0">今の設定：${wv === "cloth" ? rfVerbW() : LBLW[wv] || wv}</p>`;
    wd.innerHTML = h;
  }
  const cv = S.rfCeil || "none", cDeep = cv === "fin" || cv === "base" || cv === "board" || cv === "frame", cMashi = cv === "fin" || cv === "base";
  const cOpen = cDeep || rfTreeUI.c, cMOpen = cMashi || rfTreeUI.cm;
  const ct = $("rfCeilTop"), cd = $("rfCeilDeep"), cw = $("rfCeilCurWrap");
  if (ct && cd){
    ct.innerHTML = rfTRow(rfTBtn(cv === "none", "工事なし", "c:none"), rfTBtn(cv === "cloth", rfVerbC(), "c:cloth"), rfTBtn(cDeep, "リフォーム", "c:reform", true));
    if (cw) cw.style.display = cOpen ? "" : "none";
    let h = "";
    if (cOpen){
      h += `<div class="sub2">リフォーム：どこまでやり変えるか</div>` + rfTRow(rfTBtn(cMashi, "増し貼り", "c:mashi"), rfTBtn(cv === "board", "ボード張替え", "c:board"), rfTBtn(cv === "frame", "下地から改修", "c:frame", true));
      if (cMOpen) h += `<div class="sub2">増し貼りの内容</div>` + rfTRow(rfTBtn(cv === "fin", "仕上げのみ", "c:fin"), rfTBtn(cv === "base", "下地ボード＋仕上げ", "c:base"));
    }
    h += `<p class="hint" style="margin:6px 2px 0">今の設定：${cv === "cloth" ? rfVerbC() : LBLC[cv] || cv}</p>`;
    cd.innerHTML = h;
  }
  document.querySelectorAll("[data-tree]").forEach(b => { b.onclick = () => rfTSet(b.dataset.tree); });
}
let hdmMk1080 = "";   /* CAD-1080：仕様の画面で、今ひらいているホールダウンのメーカー（画面だけの控え） */
function drawSpec(){ if (!S.rfCur) S.rfCur = "wood"; try { drawRfRec(); } catch(e){} if (!S.rfWallMat) S.rfWallMat = "cloth"; if (!S.rfCeilMat) S.rfCeilMat = "cloth"; if (!S.rfCeilCur) S.rfCeilCur = "board"; try { drawRfRooms(); } catch(e){}
  /* ===== 段階1・周辺一本化：drawSpec（旧連鎖 blk66 → 本体 を畳み込み） =====
     本体の文面は無変更。旧 blk66 ラッパーは後段のみ（specList138）で、本体・ラッパーとも戻り値は
     実質 undefined のため、統合後も戻り値なしで一致する。本体が例外を投げれば後段は走らず伝播する
     点も元の連鎖（apply は try の外）と同じ。後段は末尾に置く。 */
  document.querySelectorAll("[data-dan]").forEach(b => { const k = b.dataset.dan, v = b.dataset.v === "1"; b.setAttribute("aria-pressed", String(!!S[k] === v)); b.onclick = () => { S[k] = v; save(); drawSpec(); }; });
  drawExtras();
  segBind("[data-bs]", "bisou", v => v === "1", drawSpec);
  segBind("[data-rff]", "rfFloor", v => v, drawSpec);
  try { drawRfTrees(); } catch(e){}
segBind("[data-rfwm]", "rfWallMat", v => v, drawSpec);
segBind("[data-rfcur]", "rfCur", v => v, drawSpec);
segBind("[data-rfcm]", "rfCeilMat", v => v, drawSpec);
segBind("[data-rfcc]", "rfCeilCur", v => v, drawSpec);
{ const mw = document.querySelectorAll("[data-rfmw]"); mw.forEach(b => { b.setAttribute("aria-pressed", String(!!S.rfMawari === (b.dataset.rfmw === "1"))); b.onclick = () => { S.rfMawari = b.dataset.rfmw === "1"; save(); drawSpec(); }; }); }
{ const sb = document.querySelectorAll("[data-rfsb]"); sb.forEach(b => { b.setAttribute("aria-pressed", String((S.rfSakanBase !== false) === (b.dataset.rfsb === "1"))); b.onclick = () => { S.rfSakanBase = b.dataset.rfsb === "1"; save(); drawSpec(); }; }); }   /* CAD-221: 左官の下地調整の付け外し（未設定＝付ける） */
  segBind("[data-kn]", "kisoNew", v => v === "1", drawSpec);
  const KH = [300, 400, 450, 500, 600];
  $("kisoCh").innerHTML = KH.map(v => `<button data-v="${v}" aria-pressed="${S.kiso === v}" type="button">${v}</button>`).join("") + `<button data-v="o" type="button">${KH.includes(S.kiso) ? "ほか" : fmt(S.kiso)}</button>`;
  $("kisoCh").querySelectorAll("button").forEach(b => b.onclick = () => { if (b.dataset.v === "o") openPad({title: "基礎の立ち上がり（GLから）", value: S.kiso, done: v => { if (v){ S.kiso = v; save(); drawSpec(); } }}); else { S.kiso = +b.dataset.v; save(); drawSpec(); } });
  segBind("[data-fl]", "floor", v => v, drawSpec);
  segBind("[data-tr]", "tr", v => v, drawSpec);
  segBind("[data-cl]", "cloth", v => v === "1", drawSpec);
  segBind("[data-pc]", "precut", v => v === "1", drawSpec);
  segBind("[data-gh]", "gaiheki", v => v, drawSpec);
  $("ghHint").textContent = S.gaiheki === "metal" ? "防水シート・胴縁＋金属サイディング＋コーナー役物を㎡で、水切りをmで出します。" : S.gaiheki === "siding" ? "防水シート・胴縁＋サイディング＋コーナー役物＋コーキングを㎡で、水切りをmで出します。" : S.gaiheki === "yakisugi" ? "防水シート・胴縁＋焼杉＋役物を㎡で、水切りをmで出します。" : "塗り壁を㎡で、水切りをmで出します。";
  renderGai();
  $("pcHint").textContent = S.precut ? "材木は単価表の材木の値段で全部出します（工場で長さ通りに切って配達する前提で、継ぎの見込みと4mの制限はかけません）。違いは「プレカット加工費」と「プレカット運搬費」の行だけです（加工費は坪単価×延床坪数。最低額を設定した場合は、その額が下限になります）。大工手間は「基本（坪単価×延床）＋箇所ごと」で、刻みも基本に含まれます。" : "単価表の材木の値段で全部出します。大工手間は「基本（坪単価×延床）＋箇所ごと」で出します（刻みも基本に含まれます）。";   /* CAD-391：文言を新しい方式に */
  if (S.tr === "suji"){
    const n = S.sujiN ?? sujiAuto();
    $("trBox").innerHTML = `<div class="seg" style="margin-top:6px"><button data-sj="kata" aria-pressed="${S.suji === "kata"}" type="button">片筋交い</button><button data-sj="tasuki" aria-pressed="${S.suji === "tasuki"}" type="button">たすき掛け</button></div>
      <button class="set" id="sujiNBtn" type="button"><span>筋交いの本数<small>${S.sujiN == null ? "自動（壁量計算の目安・余裕1.2倍）" : "手で入れた本数"}</small></span><b>${n}本</b></button>`;
    $("trBox").querySelectorAll("[data-sj]").forEach(b => b.onclick = () => { S.suji = b.dataset.sj; S.sujiN = null; save(); drawSpec(); });
    $("sujiNBtn").onclick = () => openPad({title: "筋交いの本数", unit: "本", value: n, extra: [{label: "自動に戻す", fn: () => { S.sujiN = null; save(); closePad(); drawSpec(); }}], done: v => { if (v){ S.sujiN = Math.round(v); save(); drawSpec(); } }});
  } else $("trBox").innerHTML = `<p class="hint">構造用合板 9mm を外まわりに貼り、N50 釘を150間隔で打つ計算をします。</p>`;
  /* CAD-409（Opus）：構造の設定。1か所にまとめ、最初の設定のままで使える。押したらすぐ見積に反映 */
  try {
    const row = (lbl, key, opts) => `<div class="sub2" style="margin-top:8px">${lbl}</div><div class="seg">${opts.map(o => `<button type="button" data-k409="${key}" data-v="${o[0]}" aria-pressed="${String((S[key] ?? "__u") === o[0] || (S[key] === true && o[0] === "true") || (S[key] === false && o[0] === "__u") || (typeof S[key] === "number" && String(S[key]) === o[0]))}">${o[1]}</button>`).join("")}</div>`;
    const box = document.createElement("div");
    box.innerHTML = row("梁の材", "hariMat", [["__u", "製材（樹種の設定どおり）"], ["glu", "集成材"]])
      + row("梁の等級（製材の強さの区分・CAD-769）", "hariGrade", [["__u", "無等級"], ["E70", "E70"], ["E90", "E90"], ["E110", "E110（標準）"]])
      + row("基礎の種類", "kisoType", [["__u", "ベタ基礎"], ["nuno", "布基礎"]])
      + row("ホールダウン金物（柱を基礎に引きつける金物）", "hdMk", [["__u", "タナカ（標準）"], ["other", "ほかのメーカー"]])   /* CAD-914 */
      + (S.hdMk === "other" ? "" : `<p class="hint" style="margin:3px 2px 0">タナカ＝ビスどめホールダウンU。アンカーは柱の面から27.5（105角の柱で柱芯から80）。基礎伏図にこの寸法で書きます。</p>`)   /* CAD-1075 */
      + (S.hdMk === "other" ? (() => {   /* CAD-1080（Fable）：メーカー → 製品 の順に選ぶだけ（じゅうちゃんの寸法の表が届いている時）。表に無い金物は、今まで通り数字で入れる */
          let L = []; try { L = KOZO.hdMakers(() => { try { drawSpec(); } catch(e){} }); } catch(e){ L = []; }
          const mks = []; L.forEach(q => { if (mks.indexOf(q.maker) < 0) mks.push(q.maker); }); const cur = mks.indexOf(S.hdMaker) >= 0 ? S.hdMaker : (mks.indexOf(hdmMk1080) >= 0 ? hdmMk1080 : "");
          return (mks.length ? `<div class="seg" style="margin-top:4px;flex-wrap:wrap">` + mks.map(m => `<button type="button" data-hdmk="${esc(m)}" aria-pressed="${cur === m}">${esc(m)}</button>`).join("") + `</div>`
              + (cur ? L.map((q, i) => q.maker !== cur ? "" : `<button class="set" type="button" data-hdm="${i}"><span>${esc(q.name)}<small>柱の面から${q.face}${q.note ? "・" + esc(q.note) : ""}</small></span><b>${(S.hdMaker === q.maker && S.hdProd === q.name) ? "✓ " : ""}柱芯から${Math.round(52.5 + q.face)}</b></button>`).join("") : `<p class="hint" style="margin:3px 2px 0">メーカーを押すと、製品が出ます。選ぶと、基礎伏図に書く寸法が入ります。</p>`) : "")
            + `<div class="seg" style="margin-top:4px"><button type="button" id="hdOffBtn914">${mks.length ? "数字で入れる　" : ""}柱芯からの寄り：${(+S.hdOff >= 30 && +S.hdOff <= 300) ? Math.round(S.hdOff) + "mm" : "未入力（押して入れる）"}</button></div>`; })() : "")
      + row("太陽光パネル", "solar", [["__u", "なし"], ["true", "あり"]])
      + row("断熱等級（新築・増築）", "dannetsuGrade", [["__u", "等級4"], ["5", "等級5"], ["6", "等級6"]])
      + `<details style="margin-top:8px"><summary class="hint">細かい設定（地盤・風）</summary>`
      + row("地盤", "softGround", [["__u", "ふつう"], ["true", "軟弱（役所の指定）"]])
      + row("地盤の強さ（地盤調査の結果・kN/㎡）", "jitai", [["__u", "まだ"], ["10", "20未満"], ["20", "20〜30"], ["30", "30〜50"], ["50", "50〜70"], ["70", "70以上"]])   /* CAD-901（Fable）：基礎の種類の判定に使う（告示1347号）。入れていない家は今まで通り */
      + row("風の強さ", "windC", [["__u", "ふつう"], ["60", "強い"], ["75", "とても強い"]]) + `</details>`
      + `<p class="hint" style="margin-top:6px">筋交い・面材の位置は「完成図→伏図→耐力壁」でタップして変えられます。</p>`;
    $("trBox").appendChild(box);
    { const hb = box.querySelector("#hdOffBtn914"); if (hb) hb.onclick = () => openPad({title: "ホールダウンのアンカー 柱芯からの寄り", unit: "mm", value: +S.hdOff || 80, done: v => { if (v >= 30 && v <= 300){ S.hdOff = Math.round(v); delete S.hdMaker; delete S.hdProd; delete S.hdFace; delete S.hdEmbed; save(); drawSpec(); } else if (v) alert("30〜300mmの間で入れてください（金物のカタログの寸法）"); }}); }
    box.querySelectorAll("[data-hdmk]").forEach(b => b.onclick = () => { hdmMk1080 = b.dataset.hdmk; drawSpec(); });   /* CAD-1080：メーカーを押す → その製品が出る */
    box.querySelectorAll("[data-hdm]").forEach(b => b.onclick = () => { let L = []; try { L = KOZO.hdMakers(); } catch(e){} const q = L[+b.dataset.hdm]; if (!q) return; S.hdOff = Math.round(52.5 + q.face); S.hdMaker = q.maker; S.hdProd = q.name; S.hdFace = q.face; if (q.embed) S.hdEmbed = q.embed; else delete S.hdEmbed; save(); drawSpec(); });
    box.querySelectorAll("[data-k409]").forEach(b => b.onclick = () => { const k = b.dataset.k409, v = b.dataset.v; if (v === "__u") delete S[k]; else S[k] = v === "true" ? true : (isNaN(+v) ? v : +v); save(); drawSpec(); });
  } catch(e){}
  /* CAD-427：建て方の目安の設定（翔伍の追加指示 2026-11-20） */
  try {
    const mc427 = meyasu427Cfg();
    const mbox427 = document.createElement("div");
    mbox427.innerHTML = `<div class="sub2" style="margin-top:10px">建て方の目安（見積に出る表示だけの設定）</div>`
      + `<button class="set" id="meyasuPerBtn" type="button"><span>建て方の目安：何坪に1人<small>延床○坪ごとに大工1人で数えます</small></span><b>${meyasu427Txt(mc427.per)}坪</b></button>`
      + `<button class="set" id="meyasuUpBtn" type="button"><span>建て方の目安：面材の時は○割増し<small>耐力面材を使う家は、目安の人数を増やします</small></span><b>${meyasu427Txt(mc427.up)}割増し</b></button>`;
    $("trBox").appendChild(mbox427);
    $("meyasuPerBtn").onclick = () => openPad({title: "建て方の目安：何坪に1人", unit: "坪", value: mc427.per, done: v => { if (v && v > 0){ const c = meyasu427Cfg(); c.per = v; try { localStorage.setItem("gosei-meyasu-v1", JSON.stringify(c)); } catch(e){} drawSpec(); } }});
    $("meyasuUpBtn").onclick = () => openPad({title: "建て方の目安：面材の時は○割増し", unit: "割", value: mc427.up, done: v => { if (v != null && v >= 0){ const c = meyasu427Cfg(); c.up = v; try { localStorage.setItem("gosei-meyasu-v1", JSON.stringify(c)); } catch(e){} drawSpec(); } }});
  } catch(e){}
  const chipsOf = (el, list, key) => { el.innerHTML = list.map(v => `<button data-v="${v}" aria-pressed="${S[key] === v}" type="button">${v.replace("石膏ボード ", "").replace("強化", "強化 ")}</button>`).join(""); el.querySelectorAll("button").forEach(b => b.onclick = () => { S[key] = b.dataset.v; save(); drawSpec(); }); };
  chipsOf($("gbW"), GBW, "gbW"); chipsOf($("gbC"), GBC, "gbC");
  const chipsN = (el, list, key, def) => { if (!el) return; el.innerHTML = list.map(v => `<button data-v="${v}" aria-pressed="${(S[key] == null ? def : S[key]) === v}" type="button">${v}mm</button>`).join(""); el.querySelectorAll("button").forEach(b => b.onclick = () => { S[key] = +b.dataset.v; save(); drawSpec(); }); };
  chipsN($("flBaseT"), [9, 12, 15], "rfFloorBaseT", 12); chipsN($("lamiT"), [2, 3.2, 5.5], "lamiT", 5.5);
  { const el = $("tenjoSec"); if (el){ el.innerHTML = [[36, "36×45（標準）"], [30, "30×45"]].map(([v, n]) => `<button data-v="${v}" aria-pressed="${(S.tenjoSec === 30 ? 30 : 36) === v}" type="button">${n}</button>`).join(""); el.querySelectorAll("button").forEach(b => b.onclick = () => { S.tenjoSec = +b.dataset.v; save(); drawSpec(); }); } }
  { const el = $("ceilKata"); if (el){ el.innerHTML = [["tante", "野縁は短手に流す"], ["chote", "野縁は長手に流す"]].map(([v, n]) => `<button data-v="${v}" aria-pressed="${(S.ceilKata === "chote" ? "chote" : "tante") === v}" type="button">${n}</button>`).join(""); el.querySelectorAll("button").forEach(b => b.onclick = () => { S.ceilKata = b.dataset.v; try { localStorage.setItem("gosei-ceilkata-v1", b.dataset.v); } catch(e){} save(); drawSpec(); }); } }
  { const el = $("ceilFrame"); if (el){ el.innerHTML = [["wood", "木下地（野縁）"], ["lgs", "LGS（軽鉄）"]].map(([v, n]) => `<button data-v="${v}" aria-pressed="${(S.ceilFrame === "lgs" ? "lgs" : "wood") === v}" type="button">${n}</button>`).join(""); el.querySelectorAll("button").forEach(b => b.onclick = () => { S.ceilFrame = b.dataset.v; save(); drawSpec(); }); } }
  const chipsKV = (id, opts, key, def) => { const el = $(id); if (!el) return; el.innerHTML = opts.map(([v, n]) => `<button data-v="${v}" aria-pressed="${(S[key] || def) === v}" type="button">${n}</button>`).join(""); el.querySelectorAll("button").forEach(b => b.onclick = () => { S[key] = b.dataset.v; save(); drawSpec(); }); };
  { const el = $("noWall"); if (el){ const opts = [[-1, "なし（全部の辺に壁）"]].concat((S.edges || []).map((e, i) => [i, `辺${i + 1}（${fmt(e.v)}mm）${i === S.house ? "・母屋側" : ""}`])); el.innerHTML = opts.map(([v, n]) => `<button data-v="${v}" aria-pressed="${(S.noWall == null ? -1 : S.noWall) === v}" type="button">${n}</button>`).join(""); el.querySelectorAll("button").forEach(b => b.onclick = () => { S.noWall = +b.dataset.v; save(); drawSpec(); }); } }
  chipsKV("join490", [["ittai", "一体（既存の壁を抜いてつなぐ）"], ["betsu", "別棟（エキスパンションで縁を切る）"]], "join490", "ittai");
  { const h = $("join490h"); if (h) h.textContent = S.join490 === "betsu" ? "つなぐ辺にも新しい壁・柱・基礎を立て、既存との間は隙間を取ってカバー金物で納めます。既存の家は今の基準で見直さずに済む場合が多い（確認申請で設計士さんが決める所）。" : "既存の外壁を撤去してつなぎます。既存の壁の開口に梁の補強、既存の基礎とは差し筋（ケミカルアンカー）で緊結します（基礎の増し打ちでつなぐ方法もあります）。"; }
  chipsKV("mabaSec", [["45x105", "45×105（標準）"], ["30x105", "30×105"], ["30x90", "30×90"], ["45x90", "45×90"]], "mabaSec", "45x105");
  chipsKV("mabaKata", [["all", "全部 同じ太さ"], ["mix", "柱間30厚間柱"]], "mabaKata", "all");
  chipsKV("joistSec", [["45", "45×45（標準）"], ["60", "45×60"]], "joistSec", "45");
  chipsKV("underMat", [["gohan", "合板（材工）"], ["mc95", "Mクロス 9.5"], ["mc125", "Mクロス 12.5"]], "underMat", "gohan");
  chipsKV("kPanelG", [["std", "標準"], ["mid", "中級"], ["high", "高級"]], "kPanelG", "std");
  $("spList").innerHTML = MEMBERS.filter(([k]) => !RF() || (k === "obiki" && (S.rfFloor === "frame" || S.rfFloor === "new")) || (k === "tenjo" && S.rfCeil === "frame")).filter(([k]) => RF() || !(k === "obiki" && S.floor === "doma") && !(k === "suji" && S.tr !== "suji") && !(k === "sumigi" && S.roof !== "yose") && !(k === "yukabari" && S.floors !== 2)).map(([k, n, sz]) => {
    const size = sz || (k === "mabashira" ? (S.mabaSec || "45x105").replace("x", "×") : k === "keta" ? `105×${fmt(S.keta)}` : k === "hari" ? `105×${fmt(S.hari)}` : k === "yukabari" ? `105×${fmt(S.dosa)}` : k === "tsuka" ? `${fmt(S.tsuka)}角` : `${fmt(S.moya)}角`);
    return `<div class="sprow"><div>${n}<small>${size}</small></div><select data-sp="${k}">${SPECIES.map(s => `<option ${S.sp[k] === s ? "selected" : ""}>${s}</option>`).join("")}</select></div>`;
  }).join("");
  $("spList").hidden = $("spH").hidden = !$("spList").innerHTML.trim();
  $("spList").querySelectorAll("[data-sp]").forEach(sel => sel.onchange = () => { S.sp[sel.dataset.sp] = sel.value; save(); });
  drawSash();
  /* --- 後段（旧 blk66）：「床の範囲」一覧を足す。実体 specList138 は blk66 の IIFE 局所関数のため、
     旧ラッパー位置に HB.__specList138 として登録だけ残してある（registry の94種には含めない HB 内部専用の口）。
     登録が無い間（blk66 評価前）の呼び出しでは後段が無かった元の姿と一致する --- */
  try { if (HB.__specList138) HB.__specList138(); } catch(e){}
}
function sashIcon(cat, name){
  const st = 'fill="#fff" stroke="#3E4A57" stroke-width="2"', gl = 'fill="#CFE2F3" stroke="#3E4A57" stroke-width="1.5"';
  let b = "";
  if (/室内ドア|玄関|勝手口/.test(cat)){
    if (/引違い/.test(name)) b = `<rect x="6" y="4" width="20" height="40" ${st}/><rect x="22" y="4" width="20" height="40" ${st}/><line x1="12" y1="24" x2="12" y2="28" stroke="#3E4A57" stroke-width="2"/><line x1="36" y1="24" x2="36" y2="28" stroke="#3E4A57" stroke-width="2"/>`;
    else if (/引戸|引き戸/.test(name)) b = `<rect x="6" y="4" width="36" height="40" fill="#EEF2F6" stroke="#9AA5B1" stroke-dasharray="3 2"/><rect x="18" y="4" width="22" height="40" ${st}/><line x1="22" y1="22" x2="22" y2="28" stroke="#3E4A57" stroke-width="2"/>`;
    else b = `<rect x="12" y="4" width="24" height="40" ${/玄関/.test(cat) ? 'fill="#B58A5A" stroke="#3E4A57" stroke-width="2"' : st}/><circle cx="31" cy="25" r="2" fill="#3E4A57"/>`;
  } else if (/クローゼット/.test(cat)) b = `<path d="M6 4 L16 8 L6 44 M16 8 L16 44 L6 44 Z M16 8 L26 4 L26 44 L16 44 M26 4 L36 8 L36 44 L26 44 M36 8 L42 4 L42 44 L36 44" ${st}/>`;
  else if (/開口/.test(cat)) b = `<rect x="8" y="4" width="32" height="40" fill="none" stroke="#3E4A57" stroke-width="2" stroke-dasharray="4 3"/>`;
  else if (/シャッター/.test(cat)) b = `<rect x="6" y="6" width="36" height="36" ${st}/><line x1="6" y1="15" x2="42" y2="15" stroke="#3E4A57" stroke-width="1.5"/><line x1="6" y1="24" x2="42" y2="24" stroke="#3E4A57" stroke-width="1.5"/><line x1="6" y1="33" x2="42" y2="33" stroke="#3E4A57" stroke-width="1.5"/>`;
  else if (/FIX/.test(cat)) b = `<rect x="6" y="14" width="36" height="22" ${gl}/>`;
  else if (/掃き出し/.test(cat)) b = `<rect x="6" y="4" width="36" height="40" fill="#fff" stroke="#3E4A57" stroke-width="2"/><rect x="9" y="7" width="15" height="34" ${gl}/><rect x="24" y="7" width="15" height="34" ${gl}/>`;
  else if (/小窓/.test(cat)) b = `<rect x="12" y="14" width="24" height="20" fill="#fff" stroke="#3E4A57" stroke-width="2"/><rect x="14" y="16" width="10" height="16" ${gl}/><rect x="24" y="16" width="10" height="16" ${gl}/>`;
  else b = `<rect x="6" y="10" width="36" height="26" fill="#fff" stroke="#3E4A57" stroke-width="2"/><rect x="9" y="13" width="15" height="20" ${gl}/><rect x="24" y="13" width="15" height="20" ${gl}/>`;
  return `<svg viewBox="0 0 48 48" style="width:44px;height:44px;flex:none;background:#F7F9FC;border-radius:8px">${b}</svg>`;
}
/* ---------- 垂れ壁（天井から下がる短い壁）。部屋は分けない ---------- */
const TARE_H = [300, 400, 500, 600];
const tareRows = () => (S.tare || []).map(q => { const L = Math.hypot(q.x2 - q.x1, q.y2 - q.y1) / 1000, h = (q.h || 400) / 1000, a = L * h, w = workP("tareWall"); return a > 0 ? {name: "垂れ壁（下地・ボード・クロス）", spec: `長さ${fmt(L, 2)}m × 天井から${Math.round(h * 1000)}mm下がり（両面）・${fmt(w.p)}円/㎡`, qty: `${fmt(a, 2)}㎡`, cost: w.p * a, avg: w.avg, fix: {kind: "work", key: "tareWall"}} : null; }).filter(Boolean);
function tareSvg(P){
  return (S.tare || []).map(q => { const a = P([q.x1, q.y1]), b = P([q.x2, q.y2]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    return `<g pointer-events="none"><line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#8A5A2B" stroke-width="5" stroke-dasharray="10 6" stroke-linecap="round"/><text x="${mx}" y="${my - 8}" text-anchor="middle" class="halo" style="font-size:11px;font-weight:800;fill:#8A5A2B">垂れ壁 天井から${q.h || 400}</text></g>`; }).join("");
}
function drawTare(){
  const b = $("tareList"); if (!b) return; S.tare = S.tare || [];
  b.innerHTML = S.tare.length ? S.tare.map((q, i) => `<div class="sash"><div class="top2" style="display:flex;gap:8px;align-items:center"><b style="flex:1">垂れ壁　長さ ${fmt(Math.round(Math.hypot(q.x2 - q.x1, q.y2 - q.y1)))}mm</b><button type="button" data-trd="${i}" style="min-height:42px;color:#C62828">消す</button></div><button type="button" data-trp="${i}" style="width:100%;margin-top:6px;min-height:46px;font-size:15px;font-weight:800">天井から ${q.h || 400}mm 下がり　（タップして数字で直す）</button><div class="seg" style="margin-top:6px">${TARE_H.map(h => `<button type="button" data-trh="${i}" data-v="${h}" aria-pressed="${(q.h || 400) === h}">${h}</button>`).join("")}</div></div>`).join("") : `<div class="hint">垂れ壁は、まだありません。間取りの画面の「間仕切」→「垂れ壁」で入れます。</div>`;
  b.querySelectorAll("[data-trh]").forEach(x => x.onclick = () => { S.tare[+x.dataset.trh].h = +x.dataset.v; save(); drawTare(); drawPlanSafe(); try { drawEst(); } catch(e){} });
  b.querySelectorAll("[data-trp]").forEach(x => x.onclick = () => { const q = S.tare[+x.dataset.trp]; openPad({title: "天井からの下がり", unit: "mm", value: q.h || 400, done: v => { if (v > 0){ q.h = Math.round(v); save(); drawTare(); drawPlanSafe(); try { drawEst(); } catch(e){} } }}); });
  b.querySelectorAll("[data-trd]").forEach(x => x.onclick = () => { S.tare.splice(+x.dataset.trd, 1); save(); drawTare(); drawPlanSafe(); try { drawEst(); } catch(e){} });
}
function drawPlanSafe(){ try { drawPlan(); } catch(e){} }
/* ---------- 建具枠（ドア枠・クローゼット枠）。窓とは別の項目 ---------- */
const TFR = {door: ["ドア枠", "tfrDoor", "固定枠・取付", "tfrDoorC"], closet: ["クローゼット枠", "tfrCloset", "固定枠・取付", "tfrClosetC"]};
const tfrRows = () => (S.tfr || []).map(f => { const t = TFR[f.k]; if (!t) return null; const cs = f.t === "casing", key = cs ? t[3] : t[1], w = workP(key); return {name: t[0] + "（" + (cs ? "ケーシング枠" : "固定枠") + "）", spec: `${cs ? "ケーシング枠・取付" : t[2]}・${fmt(w.p)}円/か所`, qty: `${f.n}か所`, cost: w.p * f.n, avg: w.avg, fix: {kind: "work", key}}; }).filter(Boolean);
function sashSplit(){
  const a = $("sashList"), b = $("tateguList"); if (!a || !b) return; b.innerHTML = "";
  a.querySelectorAll(".sash").forEach(el => { const sx = el.querySelector("[data-sx]"), s = sx && S.sashes[+sx.dataset.sx]; if (s && /室内ドア|クローゼット/.test(s.cat)) b.appendChild(el); });
  if (!b.children.length) b.innerHTML = `<div class="hint">室内ドア・クローゼットは、まだありません（間取りの画面で置きます）。</div>`;
}
function drawTfr(){
  const b = $("tfrList"); if (!b) return; S.tfr = S.tfr || [];
  b.innerHTML = S.tfr.map((f, i) => `<div class="sash"><div class="top2" style="display:flex;gap:8px;align-items:center"><b style="flex:1">${TFR[f.k] ? TFR[f.k][0] : f.k}</b><button type="button" data-tfn="${i}" style="min-height:42px">${f.n}か所</button><button type="button" data-tfd="${i}" style="min-height:42px;color:#C62828">消す</button></div><div class="seg" style="margin-top:6px">${[["fixed", "固定枠"], ["casing", "ケーシング枠"]].map(([v, n]) => `<button type="button" data-tft="${i}" data-tfv="${v}" aria-pressed="${(f.t || "fixed") === v}">${n}</button>`).join("")}</div></div>`).join("") + `<div class="hint">扉は付けずに枠だけの箇所です（間取りで入れた分だけが出ます）。枠だけの工事を足す時は、下の「部分工事」で入れてください。</div>`;
  b.querySelectorAll("[data-tfn]").forEach(x => x.onclick = () => { const f = S.tfr[+x.dataset.tfn]; openPad({title: f ? TFR[f.k][0] + "の数" : "数", unit: "か所", value: f ? f.n : 1, done: v => { if (f && v){ f.n = Math.round(v); save(); drawTfr(); try { drawEst(); } catch(e){} } }}); });
  b.querySelectorAll("[data-tfd]").forEach(x => x.onclick = () => { S.tfr.splice(+x.dataset.tfd, 1); save(); drawTfr(); try { drawEst(); } catch(e){} });
  b.querySelectorAll("[data-tft]").forEach(x => x.onclick = () => { const f = S.tfr[+x.dataset.tft]; if (f){ f.t = x.dataset.tfv; save(); drawTfr(); try { drawEst(); } catch(e){} } });
}
// 独立柱：あるときだけ、仕上げ（既存のまま／ボード巻き／短板貼り／塗装）を選ぶ
const PIL_FIN = {keep: ["既存のまま", null, ""], board: ["ボード巻き", "pilBoard", "下地・ボード・クロス"], tan: ["短板貼り", "pilTan", "短板貼り"], paint: ["塗装", "pilPaint", "塗装"]};
const pillarRows = () => { const by = {}; (S.tenken || []).forEach(o => { if (o.k === "pillar"){ const f = o.fin || "keep"; by[f] = (by[f] || 0) + 1; } }); return Object.keys(by).filter(f => PIL_FIN[f] && PIL_FIN[f][1]).map(f => { const tt = PIL_FIN[f], w = workP(tt[1]); return {name: "独立柱 " + tt[0], spec: `${tt[2]}・${fmt(w.p)}円/本`, qty: by[f] + "本", cost: w.p * by[f], avg: w.avg, fix: {kind: "work", key: tt[1]}}; }); };
function drawPil(){
  const box = $("pilBox"), b = $("pilList"); if (!box || !b) return;
  const ps = (S.tenken || []).map((o, i) => [o, i]).filter(([o]) => o.k === "pillar");
  box.hidden = !ps.length; if (!ps.length){ b.innerHTML = ""; return; }
  b.innerHTML = ps.map(([o, i], n) => `<div class="sash"><div class="top2" style="display:flex;gap:8px;align-items:center"><b style="flex:1">独立柱 ${n + 1}　${o.w}角</b></div><div class="seg" style="margin-top:6px">${Object.keys(PIL_FIN).map(k => `<button type="button" data-pf="${i}" data-v="${k}" aria-pressed="${(o.fin || "keep") === k}">${PIL_FIN[k][0]}</button>`).join("")}</div></div>`).join("");
  b.querySelectorAll("[data-pf]").forEach(x => x.onclick = () => { S.tenken[+x.dataset.pf].fin = x.dataset.v; save(); drawPil(); try { drawEst(); } catch(e){} });
}
// 見る人（職種）：電気を選ぶと、電気の工事が図で光り、見積・仕様の先頭に出る
HB.__trade = ""; try { HB.__trade = localStorage.getItem("rcad_trade") || ""; } catch(e){}
const TRADES = {elec: {n: "電気", i: "⚡", re: /コンセント|スイッチ|照明|分電盤|電気|火災警報|ダウンライト|シーリング|配線|ブレーカー|^DL|^CL/}, cross: {n: "クロス", i: "🧱", re: /クロス|壁紙|ボード巻き|パテ/}};
// クロスを張る部屋か（壁または天井の仕上げがクロス）
function crossOf(r){ const e = roomFinOf(r) || {}, w = e.w || S.rfWall || "none", c = e.c || S.rfCeil || "none", wm = e.wm || S.rfWallMat || "cloth", cm = e.cm || S.rfCeilMat || "cloth"; return {w, c, wm, cm, wall: w !== "none" && wm === "cloth", ceil: c !== "none" && cm === "cloth"}; }
// 壁のこの点（見える側）の部屋が、壁クロスか
function crossWallAtPt(x, y){ const r = roomAt(x, y); return r ? crossOf(r).wall : crossWallOn(); }
function crossWallOn(){ const sr = selRoom(); return sr ? crossOf(sr).wall : (S.rfWall !== "none" && (S.rfWallMat || "cloth") === "cloth"); }
/* CAD-577（翔伍の実機動画の指摘 2026-11-23）：工事種別（クロス）を選んでいると、対象の全部屋が
   selBlink（2.4秒周期）で黄色く点滅し、間取り全体が光って見えた。本人の確定ルール「画面全体・
   面全体を光らせるな。光るのは触る場所・対象の物だけ」に反するため、範囲の塗りと印は
   点滅させず静かに出す形に変えた（色・濃さ・範囲の判定は従来どおり）。 */
function tradeLayer(P, sc){
  const tr = HB.__trade; if (!tr || !HB.__pageM) return "";
  const glow = c => `<circle cx="${c[0]}" cy="${c[1]}" r="32" fill="#FFD400" fill-opacity=".22" stroke="#E0A800" stroke-width="1.8" stroke-dasharray="4 3" pointer-events="none"/>`;
  const wallLine = (a, c, w2) => `<line x1="${a[0]}" y1="${a[1]}" x2="${c[0]}" y2="${c[1]}" stroke="#FFD400" stroke-opacity=".75" stroke-width="${w2}" stroke-dasharray="6 4" pointer-events="none"/>`;
  let g = tr === "cross" ? "" : `<rect x="-20000" y="-20000" width="60000" height="60000" fill="#fff" fill-opacity=".55" pointer-events="none"/>`; /* CAD-578: クロスでは白いかぶせも部屋の黄色塗りも出さない */
  if (tr === "elec"){
    (S.lights || []).forEach(l => { g += glow(P([l.x, l.y])); });
    g += ltSvg(P, sc).replace(/<text[\s\S]*?<\/text>/g, "");
    (S.tenken || []).forEach((o, i) => { if (o.k === "acout") g += glow(P([o.x, o.y])) + tenkenSvg(o, i, P); });
  }
  if (tr === "cross"){
    const R = roomsCalc();
    R.rooms.forEach(r => {
      const x = crossOf(r); if (!x.wall && !x.ceil) return;
      const rows = {}; r.cells.forEach(k => { const i = k % R.NX, j = (k - i) / R.NX; (rows[j] = rows[j] || []).push(i); });
      let fills = "";
      Object.keys(rows).forEach(j => { const is = rows[j].sort((a, b) => a - b); let a0 = is[0], pv = is[0]; const fl = (i0, i1) => { const A = P([R.b.x0 + i0 * R.st, R.b.y0 + (+j) * R.st]), Z = P([R.b.x0 + (i1 + 1) * R.st, R.b.y0 + (+j + 1) * R.st]); fills += `<rect x="${Math.min(A[0], Z[0])}" y="${Math.min(A[1], Z[1])}" width="${Math.abs(Z[0] - A[0]) + 0.6}" height="${Math.abs(Z[1] - A[1]) + 0.6}"/>`; }; for (let q = 1; q < is.length; q++){ if (is[q] !== pv + 1){ fl(a0, pv); a0 = is[q]; } pv = is[q]; } fl(a0, pv); });
      /* CAD-578: 部屋ぜんぶの黄色塗りは出さない（対象の部屋は下のカードの一覧で見る）。fills は計算のみ */
    });
    const pol = pts(), segOf = k => k < 100 ? [pol[k], pol[(k + 1) % pol.length]] : (S.parts2D && S.parts2D[k - 100] ? [[S.parts2D[k - 100].x1, S.parts2D[k - 100].y1], [S.parts2D[k - 100].x2, S.parts2D[k - 100].y2]] : null);
    (S.fx || []).forEach(f => { if (f.k !== "accent") return; const sg = segOf(f.w); if (sg) g += wallLine(P(sg[0]), P(sg[1]), 10); });
    (S.tare || []).forEach(q => { g += wallLine(P([q.x1, q.y1]), P([q.x2, q.y2]), 8); });
    (S.tenken || []).forEach(o => { if (o.k === "pillar" && (o.fin || "keep") === "board") g += glow(P([o.x, o.y])); });
  }
  return g;
}
function drawTradeBox(){
  const b = $("tradeBox"); if (!b) return; const tr = HB.__trade;
  if (tr === "elec"){
    const L = S.lights || [], cnt = (k, a) => L.filter(l => l.k === k && (l.act || "new") === a).length;
    const lt = [["down", "ダウンライト"], ["ceil", "シーリングライト"], ["rail", "ライティングレール"]].map(([k, n]) => { const ps = [["new", "新設"], ["swap", "交換"], ["remove", "撤去"]].filter(([a]) => cnt(k, a)).map(([a, an]) => `${an}${cnt(k, a)}`); return ps.length ? `<div>・${n}：${ps.join("・")}</div>` : ""; }).join("");
    const ac = (S.tenken || []).filter(o => o.k === "acout").length, oc = (S.fx || []).filter(f => f.k === "outlet").length, sw = (S.fx || []).filter(f => f.k === "switch").length, den = (S.extras || []).find(e => e.k === "denki");
    b.innerHTML = `<div class="card" style="border:2px solid #FFD400;background:#FFFBE6"><b style="font-size:16px">⚡ 電気の工事（あなたの担当）</b><div style="font-size:14px;margin-top:6px;line-height:1.6">${lt}${ac ? `<div>・エアコン用コンセント（天井付け）：${ac}か所</div>` : ""}${oc ? `<div>・コンセント増設：${oc}か所</div>` : ""}${sw ? `<div>・スイッチ増設：${sw}か所</div>` : ""}${!lt && !ac && !oc && !sw ? "<div>図に置いた電気の工事は、まだありません。</div>" : ""}${den ? `<div>・電気工事（追加項目）：取替${den.kae || 0}・増設${den.zou || 0}・移設${den.iso || 0}・照明取付${den.light || 0}</div>` : `<button type="button" id="trAdd" class="btn" style="margin-top:6px;width:100%">＋ 電気工事（取替・移設・分電盤）を追加</button>`}</div></div>`;
    if ($("trAdd")) $("trAdd").onclick = () => { const e = {k: "denki"}; EXT.denki.f.forEach(([f, , , v]) => e[f] = v); Object.assign(e, JSON.parse(JSON.stringify(EXT.denki.d))); S.extras.push(e); save(); drawExtras(); drawTradeBox(); };
    return;
  }
  if (tr === "cross"){
    const MT = {cloth: "クロス", paint: "塗装", diato: "珪藻土", shikkui: "漆喰", juraku: "聚楽"}, R = roomsCalc();
    const rows = R.rooms.map(r => ({r, x: crossOf(r)})).filter(o => o.x.wall || o.x.ceil).map(({r, x}) => `<div>・${esc(roomLbl(r))}（${fmt(r.area, 1)}㎡）：壁 ${x.wall ? "クロス" : (x.w === "none" ? "なし" : MT[x.wm] || "クロス以外")}／天井 ${x.ceil ? "クロス" : (x.c === "none" ? "なし" : MT[x.cm] || "クロス以外")}</div>`).join("");
    const ac = (S.fx || []).filter(f => f.k === "accent").length, ni = (S.fx || []).filter(f => f.k === "niche").length, tr2 = (S.tare || []), ta = tr2.reduce((a, q) => a + Math.hypot(q.x2 - q.x1, q.y2 - q.y1) / 1000 * (q.h || 400) / 1000, 0), pb = (S.tenken || []).filter(o => o.k === "pillar" && (o.fin || "keep") === "board").length;
    b.innerHTML = `<div class="card" style="border:2px solid #FFD400;background:#FFFBE6"><b style="font-size:16px">🧱 クロスの工事（あなたの担当）</b><div style="font-size:14px;margin-top:6px;line-height:1.6">${rows || "<div>クロスを張る部屋は、まだありません（下の「壁」「天井」で、仕上げをクロスにすると出ます）。</div>"}${ac ? `<div>・アクセントクロス：${ac}面</div>` : ""}${ni ? `<div>・ニッチ（クロス巻き）：${ni}か所</div>` : ""}${tr2.length ? `<div>・垂れ壁：${tr2.length}本（${fmt(ta, 2)}㎡・両面）</div>` : ""}${pb ? `<div>・独立柱 ボード巻き：${pb}本</div>` : ""}</div></div>`;
    return;
  }
  b.innerHTML = "";
}
function tradeUI(){ document.querySelectorAll("[data-trade]").forEach(b => b.setAttribute("aria-pressed", String((b.dataset.trade || "") === HB.__trade))); }
document.querySelectorAll("[data-trade]").forEach(b => b.addEventListener("click", () => { HB.__trade = b.dataset.trade || ""; try { localStorage.setItem("rcad_trade", HB.__trade); } catch(e){} tradeUI(); try { go(step); } catch(e){} toast(TRADES[HB.__trade] ? TRADES[HB.__trade].n + "の工事を光らせます" : "すべての工事を見ます"); }));
tradeUI();
function drawSash(){ drawSash0(); try { sashSplit(); drawTfr(); drawTare(); drawPil(); sashMini(); drawTradeBox(); } catch(e){} }
const sashWhere = s => { if (s.drawn && s.host){ const nm = s.host.t === "e" ? wallLabel(s.host.i) : "間仕切りの壁"; return `場所：${nm}・端から${fmt(Math.round(s.pos || 0))}`; } return s.wall >= 0 ? `場所：${wallLabel(s.wall)}（図にはまだ置いていません）` : "場所：図にはまだ置いていません"; };
const sashPlace = (s, i) => `<div style="display:flex;gap:6px;align-items:center;margin-top:6px"><span style="flex:1;font-size:13px;color:var(--sub);font-weight:700">${sashWhere(s)}</span><button type="button" data-sview="${i}" style="min-height:38px;padding:0 10px;border:1px solid var(--line);border-radius:8px;background:#fff;font-weight:800;color:#2563B0;font-size:13px">${HB.__sview === i ? "図を閉じる" : "📍 図で見る"}</button></div>`;
// 「図で見る」：仕様の画面の中に小さな図を出して、そのサッシを光らせる
function sashMini(){
  document.querySelectorAll(".sviewBox").forEach(x => x.remove());
  const k = HB.__sview; if (k == null || !S.sashes[k] || !S.edges) return;
  const btn = document.querySelector(`[data-sview="${k}"]`); if (!btn) return;
  const pol = pts(), b = bbox(), pad = 30, W = 340, sc = Math.min((W - pad * 2) / ((b.x1 - b.x0) || 1), 230 / ((b.y1 - b.y0) || 1)), H = (b.y1 - b.y0) * sc + pad * 2, P = q => [pad + (q[0] - b.x0) * sc, pad + (q[1] - b.y0) * sc];
  let g = `<polygon points="${pol.map(a => P(a).join(",")).join(" ")}" fill="#F2F6FB" stroke="#2563B0" stroke-width="3"/>`;
  (S.parts2D || []).forEach(q => { if (pState(q) === "remove") return; const a = P([q.x1, q.y1]), c = P([q.x2, q.y2]); g += `<line x1="${a[0]}" y1="${a[1]}" x2="${c[0]}" y2="${c[1]}" stroke="#8A96A3" stroke-width="2"/>`; });
  const geo = o => { const sg = hostSeg(o.host); if (!sg) return null; const [a, c] = sg, L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, u = [(c[0] - a[0]) / L, (c[1] - a[1]) / L], p0 = Math.max(0, Math.min(o.pos || 0, L - o.w)), A = [a[0] + u[0] * p0, a[1] + u[1] * p0], B = [A[0] + u[0] * Math.min(o.w, L), A[1] + u[1] * Math.min(o.w, L)]; let n = [-u[1], u[0]]; const m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; if (!inside([m[0] + n[0] * 60, m[1] + n[1] * 60], pol)) n = [-n[0], -n[1]]; return {A, B, m, n}; };
  S.sashes.forEach((o, j) => { if (j === k || !o.drawn || !o.host) return; const q = geo(o); if (!q) return; const a = P(q.A), c = P(q.B), m = P(q.m); g += `<line x1="${a[0]}" y1="${a[1]}" x2="${c[0]}" y2="${c[1]}" stroke="#5EB5A8" stroke-width="5" stroke-linecap="round"/><circle cx="${m[0]}" cy="${m[1] + 0}" r="0"/>`; const nb = P([q.m[0] + q.n[0] * 22 / sc, q.m[1] + q.n[1] * 22 / sc]); g += `<circle cx="${nb[0]}" cy="${nb[1]}" r="7" fill="#8A96A3" stroke="#fff" stroke-width="1"/><text x="${nb[0]}" y="${nb[1] + 3.5}" text-anchor="middle" style="font-size:9px;font-weight:800;fill:#fff">${j + 1}</text>`; });
  const s = S.sashes[k];
  if (s.drawn && s.host && geo(s)){ const q = geo(s), a = P(q.A), c = P(q.B), m = P(q.m), nb = P([q.m[0] + q.n[0] * 30 / sc, q.m[1] + q.n[1] * 30 / sc]); g += `<circle cx="${m[0]}" cy="${m[1]}" r="22" fill="#FFD400" fill-opacity=".45" stroke="#B38600" stroke-width="2"/><line x1="${a[0]}" y1="${a[1]}" x2="${c[0]}" y2="${c[1]}" stroke="#E8742C" stroke-width="7" stroke-linecap="round"/><circle cx="${nb[0]}" cy="${nb[1]}" r="11" fill="#FFD400" stroke="#B38600" stroke-width="1.5"/><text x="${nb[0]}" y="${nb[1] + 4.5}" text-anchor="middle" style="font-size:13px;font-weight:900;fill:#222">${k + 1}</text>`; }
  else if (s.wall >= 0 && pol[s.wall]){ const a = P(pol[s.wall]), c = P(pol[(s.wall + 1) % pol.length]); g += `<line x1="${a[0]}" y1="${a[1]}" x2="${c[0]}" y2="${c[1]}" stroke="#FFD400" stroke-width="9" stroke-linecap="round" opacity=".9"/><line x1="${a[0]}" y1="${a[1]}" x2="${c[0]}" y2="${c[1]}" stroke="#B38600" stroke-width="2"/>`; }
  btn.parentNode.insertAdjacentHTML("afterend", `<div class="sviewBox" style="margin-top:6px"><svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;background:#fff;border:1px solid var(--line);border-radius:10px">${g}</svg></div>`);
}
function drawSash0(){
  S.sashes.forEach(s => { if (s.cat === "クローゼット" && s.st === "shoji") s.st = "fusuma"; });
  const opts = s => SASH.map((x, j) => `<option value="${j}" ${x.cat === s.cat && x.name === s.name ? "selected" : ""}>${x.cat} ${x.name}（${wakuLbl405(x.cat)}${x.w}×${x.h}）</option>`).join("");
  const walls = s => S.edges.map((e, i) => `<option value="${i}" ${s.wall === i ? "selected" : ""}>${wallLabel(i)}</option>`).join("");
  $("sashList").innerHTML = S.sashes.length ? S.sashes.map((s, i) => `<div class="sash"><div class="top2"><b class="sno" style="min-width:26px;height:26px;border-radius:13px;background:#2563B0;color:#fff;display:flex;align-items:center;justify-content:center;font-size:14px">${i + 1}</b>${sashIcon(s.cat, s.name)}<select data-sx="${i}">${opts(s)}</select></div>
    <div class="seg" style="margin-top:6px">${sOptsShown(s).map(k => `<button type="button" data-sst="${i}" data-v="${k}" aria-pressed="${sState(s) === k}">${SST[k][0]}</button>`).join("")}</div>
    ${sState(s) === "new" && /室内ドア|クローゼット/.test(s.cat) ? `<div class="hint" style="margin:6px 2px 0">枠の種類</div><div class="seg" style="margin-top:2px">${[["fixed", "固定枠"], ["casing", "ケーシング枠"]].concat(s.cat === "室内ドア" && /引/.test(s.name) ? [["outset", "アウトセット"]] : []).map(([v, n]) => `<button type="button" data-sfr="${i}" data-v="${v}" aria-pressed="${(s.frame || "fixed") === v}">${n}</button>`).join("")}</div>` : ""}
    ${sashPlace(s, i)}<div class="bot"><select data-sw="${i}" style="grid-column:1/${S.floors === 2 ? 2 : 3}">${walls(s)}</select>${S.floors === 2 ? `<select data-sf="${i}"><option value="1" ${s.fl !== 2 ? "selected" : ""}>1階</option><option value="2" ${s.fl === 2 ? "selected" : ""}>2階</option></select>` : ""}<button data-sn="${i}" type="button">${s.n}<small>台</small></button><button class="del" data-sd="${i}" type="button" aria-label="消す">×</button>
    ${sState(s) === "keep" ? `<div class="hint" style="grid-column:1/5;margin:4px 2px">既存のまま（見積に入りません）</div>` : sState(s) === "waku" ? `<div class="hint" style="grid-column:1/5;margin:4px 2px">窓はそのまま、窓枠だけ交換（枠の材料・取付・撤去を見積に入れます）</div>` : sState(s) === "fusuma" || sState(s) === "shoji" ? `<div class="hint" style="grid-column:1/5;margin:4px 2px">既存の枠・建具はそのまま、${sPanels(s) * s.n}枚を張替え（単価は見積の行で）</div>` : sState(s) === "ip" ? `<button data-sp2="${i}" type="button" style="grid-column:1/5">${s.ipPrice ? "インプラス " + fmt(s.ipPrice) + " 円/台（原価・材工）" : `インプラスの単価を入れる（今は平均 ${fmt(AVG_IP[s.cat] || 60000)}円・仮）`}</button>` : s.cat === "開口" ? `<div class="hint" style="grid-column:1/5;margin:4px 2px">建具なし開口：金額は無し。壁の面積から、開口の分を引きます</div>` : `<button data-sp2="${i}" type="button" style="grid-column:1/5">${s.price ? fmt(s.price) + " 円/台（原価）" : s.cat === "シャッター" ? (shutterPrice(s).p ? `単価を入れる（今はサイズ帯 ${fmt(shutterPrice(s).p)}円・仮）` : "単価を入れる（オーバースライダー）") : `単価を入れる（今は平均 ${fmt(AVG_SASH[s.cat] || 50000)}円・仮）`}</button>`}</div></div>`).join("")
    : `<p class="hint">まだありません。「＋ サッシを追加」で入れてください。</p>`;
  $("sashList").querySelectorAll("[data-sx]").forEach(el => el.onchange = () => { const x = SASH[+el.value], s = S.sashes[+el.dataset.sx]; Object.assign(s, {cat: x.cat, name: x.name, w: x.w, h: x.h}); if (!sOpts(s).includes(sState(s))) s.st = "new"; save(); drawSash(); });
  $("sashList").querySelectorAll("[data-sw]").forEach(el => el.onchange = () => { S.sashes[+el.dataset.sw].wall = +el.value; save(); });
  $("sashList").querySelectorAll("[data-sf]").forEach(el => el.onchange = () => { S.sashes[+el.dataset.sf].fl = +el.value; save(); });
  $("sashList").querySelectorAll("[data-sn]").forEach(el => el.onclick = () => { const s = S.sashes[+el.dataset.sn]; openPad({title: "台数", unit: "台", value: s.n, done: v => { if (v){ s.n = Math.round(v); save(); drawSash(); } }}); });
  $("sashList").querySelectorAll("[data-sp2]").forEach(el => el.onclick = () => { const s = S.sashes[+el.dataset.sp2], ip = sState(s) === "ip"; openPad({title: ip ? `インプラス ${s.cat} ${s.name} の単価` : `${s.cat} ${s.name} の単価`, sub: ip ? "材料＋取付の原価" : "", unit: "円", value: (ip ? s.ipPrice : s.price) || "", done: v => { if (ip) s.ipPrice = v || 0; else s.price = v || 0; save(); drawSash(); } }); });
  $("sashList").querySelectorAll("[data-sst]").forEach(el => el.onclick = () => { S.sashes[+el.dataset.sst].st = el.dataset.v; save(); drawSash(); });
  $("sashList").querySelectorAll("[data-sfr]").forEach(el => el.onclick = () => { S.sashes[+el.dataset.sfr].frame = el.dataset.v; save(); drawSash(); try { drawPlan(); } catch(e){} });
  $("sashList").querySelectorAll("[data-sd]").forEach(el => el.onclick = () => { S.sashes.splice(+el.dataset.sd, 1); HB.__sview = null; save(); drawSash(); });
  $("sashList").querySelectorAll("[data-sview]").forEach(el => el.onclick = () => { const k = +el.dataset.sview; HB.__sview = HB.__sview === k ? null : k; drawSash(); });
}

/* ---------- 追加の工事（部分工事） ---------- */
const EXT = {
  gaiheki: {n: "外壁張替え（一面・部分）", f: [["w", "幅", "m", 3.64], ["h", "高さ", "m", 2.7], ["minus", "窓など引く", "㎡", 0]], d: {type: "siding", kaitai: true, sheet: true, mizu: false, ashiba: true}},
  tosou: {n: "外壁塗装", f: [["w", "幅", "m", 10], ["h", "高さ", "m", 3], ["minus", "窓など引く", "㎡", 0], ["nA", "軒天の面積", "㎡", 0], ["fM", "破風・鼻隠し・雨樋", "m", 0], ["yA", "屋根塗装の面積", "㎡", 0]], d: {senjo: true, yojo: true, ashiba: true}},
  shikkui: {n: "漆喰塗り（内壁）", f: [["a", "塗る面積", "㎡", 25]], d: {yojo: true, gbTear: false}},
  shinchiku: {n: "新築の費用（地盤・申請・仮設・引込・防蟻）", f: [["jiban", "地盤調査", "回", 1], ["jbk", "地盤改良（表層）の面積", "㎡", 0], ["kakunin", "確認申請・検査", "件", 1], ["kasetsu", "仮設（電気・水道・トイレ・仮囲い）", "式", 1], ["hikomi", "水道・排水の引込", "式", 1], ["denkiHik", "電気の引込", "式", 1], ["chouki", "長期優良住宅の申請（1＝する）", "件", 0], ["tq3", "耐震等級3の上乗せ（1＝する）", "式", 0], ["junT", "省令準耐火（1＝する・延床で計算）", "", 0], ["boui", "防蟻・防腐（0＝1階の床面積）", "㎡", 0], ["kashi", "瑕疵保険（新築は必要）", "件", 1], ["jousou", "浄化槽（下水が無い所）", "基", 0], ["jichin", "地鎮祭（1＝する）", "回", 0], ["ltFix", "シーリングライトの器具も入れる（1＝入れる）", "", 0]], d: {v24: ""}},
  gaiko: {n: "外構工事（土間コン・フェンス・門まわり）", f: [["dt", "土間 縦", "m", 0], ["dy", "土間 横", "m", 0], ["doma", "土間（直接入力・縦×横が優先）", "㎡", 0], ["fence", "フェンス", "m", 0], ["fh", "フェンスの高さ", "m", 1.2], ["car", "カーポート", "台", 0], ["mon", "門まわり", "式", 0]], d: {}},
  denki: {n: "電気工事", f: [["kae", "コンセント・スイッチ取替", "か所", 0], ["hik", "天井引掛取替", "か所", 0], ["zou", "コンセント増設", "か所", 0], ["iso", "コンセント移設", "か所", 0], ["light", "照明取付", "か所", 0]], d: {panel: false, tekkyo: false}},
  aircon: {n: "エアコン本体 取付・取替", f: [["n", "台数", "台", 1]], d: {tear: true}},
  balcony: {n: "バルコニー（木造・FRP防水・手すり）", f: [["a", "床の広さ", "㎡", 3.6], ["rail", "手すりの長さ", "m", 5.4]], d: {}},   /* CAD-695 */
  loft: {n: "ロフト（床・はしご）", f: [["a", "ロフトの広さ", "㎡", 6.6], ["n", "はしご", "台", 1]], d: {}},
  slope: {n: "スロープ（玄関まわり・手すり）", f: [["len", "長さ", "m", 3], ["rail", "手すり（1＝付ける）", "", 1]], d: {}},
  battery: {n: "家庭用蓄電池（本体・設置・配線）", f: [["n", "台数", "台", 1]], d: {}},
  eco: {n: "エコキュート取替（日立 370L）", f: [["n", "台数", "台", 1]], d: {tear: true, base: true, denki: true, hosho: true}},
  glassFilm: {n: "ガラスフィルム（遮熱・目隠し・ミラー）", f: [["a", "貼る面積", "㎡", 5]], d: {}},   /* CAD-877 */
  yane: {n: "屋根", f: [["a", "屋根の面積", "㎡", 20], ["H", "軒の高さ", "m", 3]], d: {kaitai: true, noji: true, yaku: true, ashiba: true}},
  nokiten: {n: "軒天", f: [["len", "長さ", "m", 5], ["d", "出幅", "m", 0.45], ["H", "軒の高さ", "m", 3]], d: {kaitai: true, ashiba: true}},
  toi: {n: "雨樋", f: [["len", "軒樋", "m", 8], ["tn", "竪樋", "本", 1], ["th", "竪樋の長さ", "m", 3]], d: {kaitai: true, ashiba: true}},
  dodai: {n: "土台差し替え", f: [["len", "差し替える長さ", "m", 1.82]], d: {method: "anchor", fukkyu: true}},
  hashira: {n: "柱の差し替え・根継ぎ", f: [["n", "本数", "本", 1]], d: {fukkyu: true}},
  furo: {n: "浴室解体（在来・ユニットバス）", f: [["L", "縦", "m", 1.82], ["W", "横", "m", 1.82], ["wh", "タイルをはがす壁の高さ", "m", 1.2], ["ft", "床はつりの厚み", "mm", 100], ["dig", "掘る深さ（土）", "mm", 0], ["dt", "土間の厚み", "mm", 120]], d: {type: "tile", doma: true, method: "auto", saiseki: true, mesh: true}},
  doma: {n: "土間打ち", f: [["L", "縦", "m", 1.82], ["W", "横", "m", 1.82], ["dt", "厚み", "mm", 120]], d: {method: "auto", saiseki: true, mesh: true}},
  porch: {n: "玄関ポーチ", f: [["rise", "高低差", "mm", 450], ["dan", "段数", "段", 2], ["w", "全体の幅", "m", 1.82], ["d", "全体の奥行き", "m", 0.91], ["tread", "階段の踏み面", "mm", 300]], d: {fin: "mortar"}},
  toilet: {n: "トイレ取替え", f: [["n", "台数", "台", 1], ["fa", "トイレの床の広さ", "㎡", 1.66]], d: {type: "qr", tearai: false, remodel: false, cf: true, cross: true, acc: true, tesuri: false, consent: false}},
  washlet: {n: "ウォシュレット取替（便座だけ）", f: [["n", "台数", "台", 1]], d: {}},
  kitchen: {n: "キッチン取替え", f: [["w", "間口", "mm", 2550], ["n", "台数", "台", 1]], d: {tear: true, setsubi: true, ih: false, duct: true, panel: true, kbase: true, floor: false, dish: false}},
  hood: {n: "レンジフード本体 取替", f: [["n", "台数", "台", 1]], d: {}},
  ub: {n: "ユニットバス取替え", f: [["n", "台数", "台", 1]], d: {size: "1616", from: "ub", tear: true, setsubi: true, denki: true, waku: true, dan: false, maker: "", kan: "", osoji: false, wipe: false, light: false, bar: false, jet: false, pack: false, tub: "keep", onsen: "", mir: "", grip: false, floorheat: false}},
  hisashi: {n: "庇工事", f: [["w", "幅", "m", 1.8], ["d", "出幅", "m", 0.6], ["n", "か所", "か所", 1], ["H", "取付の高さ", "m", 2.4]], d: {type: "alu", kaitai: false, ashiba: false}},
  wayo: {n: "和室→洋室", f: [["a", "床の広さ", "㎡", 9.72], ["tt", "畳の枚数", "枚", 6], ["up", "床上げの高さ", "mm", 45], ["wa", "大壁にする壁の面積", "㎡", 0], ["ca", "天井上張りの面積", "㎡", 0], ["os", "押入→クローゼット", "か所", 1], ["sk", "敷居撤去・段差調整", "か所", 1]], d: {}},
  tearai: {n: "手洗い器 取付", f: [["n", "台数", "台", 1]], d: {}},
  senmen: {n: "洗面化粧台 交換", f: [["n", "台数", "台", 1]], d: {size: "750", tear: true, cf: true}},
  parts: {n: "建材を選んで追加（点検口・枠・巾木など）", f: [["q", "数量", "", 1]], d: {key: "pTenkenF"}},
  uchimado: {n: "内窓（インプラス等）", f: [["s", "小", "か所", 0], ["m", "中（腰窓）", "か所", 2], ["l", "大（掃き出し）", "か所", 0]], d: {}},
  bousui: {n: "ベランダ防水", f: [["a", "床の面積", "㎡", 6], ["r", "立ち上がりの長さ", "m", 8]], d: {type: "top", drain: false}},
  deck: {n: "ウッドデッキ", f: [["a", "面積", "㎡", 10], ["rail", "手すり", "m", 0], ["step", "階段", "か所", 1], ["naname", "斜めに切る辺", "m", 0], ["rr", "Rの辺", "m", 0]], d: {type: "hard"}},   /* CAD-782：斜め・R の辺の長さ */
  fence: {n: "フェンス・柵", f: [["len", "長さ", "m", 10], ["h", "高さ", "m", 1.2]], d: {type: "hinoki"}},
  clean: {n: "ハウスクリーニング", f: [["a", "床・部屋", "㎡", 0], ["kit", "キッチン", "か所", 0], ["bath", "浴室", "か所", 0], ["toi", "トイレ", "か所", 0], ["sen", "洗面所", "か所", 0], ["ac", "エアコン", "台", 0], ["win", "窓・サッシ", "か所", 0]], d: {}},
  repair: {n: "リペア・小さな補修", f: [["fl", "フローリング補修", "か所", 0], ["tg", "建具の調整", "か所", 0], ["cr", "クロス部分補修", "か所", 0], ["am", "網戸の張り替え", "枚", 0], ["sh", "障子・襖", "枚", 0], ["na", "床鳴り補修", "か所", 0], ["te", "戸車の交換", "か所", 0], ["ck", "水まわりコーキング", "か所", 0]], d: {}},
  caulk: {n: "コーキング打ち替え", f: [["len", "打ち替え", "m", 20], ["mashi", "増し打ち", "m", 0], ["H", "一番高い所", "m", 3]], d: {ashiba: false}},   /* CAD-1161：増し打ちの長さを足した */
  kabeCover: {n: "外壁 重ね張り（カバー工法）", f: [["w", "幅", "m", 10], ["h", "高さ", "m", 3], ["minus", "窓など引く", "㎡", 0]], d: {ashiba: true}},   /* CAD-1161：外の工事で「重ねて張る」 */
  futai1156: {n: "破風・鼻隠し・雨樋の直し", f: [["maki", "破風・鼻隠し 板金巻き", "m", 0], ["kae", "破風・鼻隠し 取り替え", "m", 0], ["toiFix", "雨樋 補修", "か所", 0], ["H", "軒の高さ", "m", 6]], d: {ashiba: true}},   /* CAD-1161：外の工事で「板金で巻く」「取り替える」「直す（金具・継ぎ手）」 */
  ashi: {n: "足場だけ（外周と高さ）", f: [["len", "建物の外周", "m", 30], ["H", "軒の高さ", "m", 6]], d: {ashiba: true}},
  setsubi: {n: "設備工事（水栓・給排水・給湯器・換気扇）", f: [["suisen", "水栓（蛇口）取替", "か所", 0], ["kyusui", "給水・給湯管 引き直し", "m", 0], ["haisui", "排水管 引き直し", "m", 0], ["kyuto", "ガス給湯器 取替", "台", 0], ["kanki", "換気扇 取替", "台", 0], ["sentaku", "洗濯機パン・水栓", "か所", 0], ["ana", "配管の穴あけ・貫通", "か所", 0]], d: {}},
  kaidan: {n: "階段", f: [["dan", "段数", "段", 13], ["rail", "手すりの長さ", "m", 0]], d: {type: "ue", non: true}},
  free: {n: "自由項目", f: [["q", "数量", "", 1], ["p", "単価（原価）", "円", 0]], d: {name: "", unit: "式"}}
};
// 土間の材料（1立米あたり 1:2:4）
function domaCalc(L, W, dt, e){
  const a = L * W, v = a * dt / 1000 * 1.1, te = e.method === "te" || (e.method === "auto" && v < 0.3);
  const cKg = Math.ceil(v * 320), cB = Math.ceil(cKg / 25), sM = v * 0.45, gM = v * 0.9;
  return {a, v, te, cKg, cB, sM, gM, sKg: Math.round(sM * 1600), gKg: Math.round(gM * 1650), sB: Math.ceil(sM * 1600 / 20), gB: Math.ceil(gM * 1650 / 20), sk: e.saiseki ? a * 0.05 * 1.2 : 0, mN: e.mesh && dt >= 80 ? Math.ceil(a / 1.8) : 0};
}
// 解体ゴミ（ばらした時の体積 立米/㎡ と 重さ kg/㎡）
const GOMI = {floor: [0.08, 25, "wood"], wall: [0.03, 11, "board"], ceil: [0.04, 10, "board"], gaiheki: [0.05, 18, "gareki"], roof: [0.05, 22, "gareki"], nokiten: [0.03, 8, "gareki"]};
const GCAT = [["wood", "木くず", "gWood"], ["board", "廃石膏ボード", "gBoard"], ["pla", "廃プラスチック", "gPla"], ["gareki", "その他がれき類", "gGareki"], ["con", "コンクリート・モルタルがら", "gCon"], ["toki", "ガラス・陶磁器くず", "gToki"], ["zan", "残土", "gomiZan"]];
// 足場の自動面積（㎡）
function ashibaAuto(e){
  if (S.ashPro && window.ASH230X){ try { const v = window.ASH230X(e); if (v != null) return v; } catch(x){} }
  if (e.k === "ashi") return (e.len + 7.2) * (e.H + 1);
  if (e.k === "gaiheki" || e.k === "tosou") return (e.w + 1.8) * (e.h + 1);
  if (e.k === "nokiten") return (e.len + 1.8) * (e.H + 1);
  if (e.k === "hisashi") return (e.w + 1.8) * (e.H + 1) * (e.n || 1);
  if (e.k === "toi") return (e.len + 1.8) * (e.th + 1);
  if (e.k === "yane") return (4 * Math.sqrt(e.a) + 7.2) * (e.H + 1);
  if (e.k === "caulk") return ((e.len + (e.mashi || 0)) / 2 + 1.8) * (e.H + 1);
  if (e.k === "kabeCover") return (e.w + 1.8) * (e.h + 1);   /* CAD-1161 */
  if (e.k === "futai1156") return ((e.maki || 0) + (e.kae || 0) + (e.toiFix || 0) * 2 + 1.8) * (e.H + 1);
  return 0;
}
const ashibaOf = e => e.ashA > 0 ? e.ashA : ashibaAuto(e);
function normEx(e){ const d = EXT[e.k]; if (!d) return e; d.f.forEach(([f, , , v]) => { if (e[f] == null) e[f] = v; }); Object.keys(d.d).forEach(k => { if (e[k] == null) e[k] = d.d[k]; }); return e; }
function drawExtras(){
  $("exAdd").innerHTML = `<option value="">＋ 工事を追加</option>` + Object.keys(EXT).map(k => `<option value="${k}">${EXT[k].n}</option>`).join("");
  $("exAdd").onchange = () => { const k = $("exAdd").value; if (!k) return; const e = {k}; EXT[k].f.forEach(([f, , , v]) => e[f] = v); Object.assign(e, JSON.parse(JSON.stringify(EXT[k].d))); S.extras.push(e); save(); drawExtras(); };
  const tg = (i, key, on, off) => `<div class="seg"><button data-ti="${i}" data-tk="${key}" data-tv="1" aria-pressed="${!!S.extras[i][key]}" type="button">${on}</button><button data-ti="${i}" data-tk="${key}" data-tv="0" aria-pressed="${!S.extras[i][key]}" type="button">${off}</button></div>`;
  S.extras.forEach(normEx);
  $("exList").innerHTML = S.extras.map((e, i) => {
    const d = EXT[e.k]; if (!d || (e.k === "shinchiku" && S.mode !== "zo")) return ""; /* CAD-163: 新築の費用のカードも新築・増築の時だけ出す（データは残し、戻せば再び出る） */
    let h = `<div class="ex"><div class="hd"><span>${d.n}</span><button data-xd="${i}" type="button" aria-label="消す">×</button></div>`;
    if (e.k === "free") h += `<input class="nm" data-xn="${i}" placeholder="項目の名前（例：手すり取付）" value="${esc(e.name || "")}">`;
    h += `<div class="fs">${d.f.map(([f, n, u]) => `<button data-xi="${i}" data-xf="${f}" type="button">${fmt(e[f], 2)}${u}<small>${n}</small></button>`).join("")}</div>`;
    if (e.k === "setsubi"){ const pp = (S.tenken || []).filter(o => o.k === "senpan").length; if (pp) h += `<p class="hint" style="margin:6px 2px 0">洗濯機パンは図面に${pp}か所あるので、その分は引いて計算します。</p>`; }   /* CAD-224: 図面分と二重にならない事の表示 */
    if ((e.k === "gaiheki" || e.k === "tosou") && S.edges && !unknown()) h += `<select data-xw="${i}" style="width:100%;margin-top:6px"><option value="">図面の壁から幅を入力…</option>${S.edges.map((ed, j) => `<option value="${j}">${wallLabel(j)}</option>`).join("")}</select>`;
    if (e.k === "gaiheki") h += `<div class="seg">${[["siding", "サイディング"], ["yakisugi", "焼杉"], ["nuri", "塗り壁"]].map(([v, n]) => `<button data-ti="${i}" data-tk="type" data-tv="${v}" aria-pressed="${e.type === v}" type="button">${n}</button>`).join("")}</div>`;
    if (e.k === "yane" && e.r973){ h += `<p class="hint" style="margin:6px 2px 0">屋根の画面の［② 工事の選び方］で決めた工事です${window.RW974 && RW974.summary() ? "（" + esc(RW974.summary()) + "）" : ""}。面積・棟・谷などの長さは屋根の形から出します。</p><button class="set" type="button" onclick="try{roof805()}catch(e){}"><span>屋根の画面で直す<small>めくる所・あとの屋根・商品</small></span></button>`; }
    if ("kaitai" in e && !(e.k === "yane" && e.r973)) h += tg(i, "kaitai", e.k === "toi" ? "既存樋の撤去（処分込み）" : "既存撤去（処分込み）", "撤去なし");
    if ("sheet" in e) h += tg(i, "sheet", "防水シート・胴縁 交換", "交換なし");
    if ("mizu" in e) h += tg(i, "mizu", "水切り 交換", "交換なし");
    if ("senjo" in e) h += tg(i, "senjo", "高圧洗浄", "なし");
    if ("yojo" in e) h += tg(i, "yojo", "養生", "養生なし");
    if ("gbTear" in e) h += tg(i, "gbTear", "既存ボード解体（ラスボード貼り）", "今の壁に塗る");
    if (e.k === "kaidan") h += `<div class="seg">${[["ue", "上張り"], ["kake", "架け替え"], ["none", "手すりだけ"]].map(([v, n]) => `<button data-ti="${i}" data-tk="type" data-tv="${v}" aria-pressed="${e.type === v}" type="button">${n}</button>`).join("")}</div>` + tg(i, "non", "滑り止め", "滑り止めなし");
    if (e.k === "denki") h += tg(i, "panel", "分電盤取替", "分電盤そのまま") + tg(i, "tekkyo", "撤去工事", "撤去なし");
    if (e.k === "aircon") h += tg(i, "tear", "既存エアコン撤去", "撤去なし");
    if (e.k === "shinchiku") h += `<div class="sub2" style="margin-top:6px">24時間換気の方式</div><div class="seg">${[["", "なし（今まで通り）"], ["third", "第3種（自然給気・機械排気）"], ["first", "第1種（機械給排気・熱交換）"]].map(([v, n]) => `<button data-ti="${i}" data-tk="v24" data-tv="${v}" aria-pressed="${(e.v24 || "") === v}" type="button">${n}</button>`).join("")}</div>`;
    if (e.k === "eco") h += tg(i, "tear", "既存撤去", "撤去なし") + tg(i, "base", "据置台（基礎）", "台そのまま") + tg(i, "denki", "電気配線", "配線そのまま") + tg(i, "hosho", "10年保証", "保証なし");
    if ("noji" in e && !e.r973) h += tg(i, "noji", "野地合板 増し張り", "増し張りなし");
    if ("yaku" in e && !e.r973) h += tg(i, "yaku", "役物（棟・ケラバ・水切り）", "役物なし");
    if (e.k === "parts"){ const DUPP = ["pTenkenF", "pTenkenC", "pDeSumi16", "pFloorOne", "pMadowakuA", "pMadowakuA2", "pMadowaku3900"].concat(S.sidMat ? ["pSiding16", "pSiding14", "pKanagu", "pBousuiTape", "pJoiner"] : []); h += `<div style="margin-top:6px;padding:8px 10px;border-radius:8px;background:#FFF4E0;border:1px solid #E8A33D;font-size:12.5px;line-height:1.5">自動で計算済みの物（点検口・出隅・フローリングなど）を、ここで足すと二重になります</div><select data-px="${i}" style="width:100%;margin-top:6px">${WORK.filter(w => /^p[A-Z]/.test(w[0])).map(w => `<option value="${w[0]}" ${e.key === w[0] ? "selected" : ""}>${w[1]}${DUPP.includes(w[0]) ? "（自動計算と重なります）" : ""}（${fmt(PR.work[w[0]] || w[4])}${w[2].replace("円", "円")}）</option>`).join("")}</select>`; }
    if (e.k === "senmen") h += `<div class="seg" style="margin-top:6px">${[["750", "W750 三面鏡"], ["600", "W600 二面鏡"]].map(([v, n]) => `<button data-ti="${i}" data-tk="size" data-tv="${v}" aria-pressed="${e.size === v}" type="button">${n}</button>`).join("")}</div><div class="sub2">クリナップ ファンシオ</div>` + tg(i, "tear", "既存撤去", "撤去なし") + tg(i, "cf", "床CF張替え", "床そのまま");
    if (e.k === "bousui") h += `<div class="seg" style="margin-top:6px">${[["top", "トップコート塗り替え"], ["frp", "FRPやり直し"]].map(([v, n]) => `<button data-ti="${i}" data-tk="type" data-tv="${v}" aria-pressed="${e.type === v}" type="button">${n}</button>`).join("")}</div>` + tg(i, "drain", "ドレン改修", "ドレンそのまま");
    if (e.k === "porch") h += `<div class="sub2" style="margin-top:6px">仕上げ</div><div class="seg" style="flex-wrap:wrap">${[["mortar", "モルタル金ゴテ"], ["brush", "刷毛引き"], ["araidashi", "洗い出し"], ["tile", "タイル張り"], ["stone", "石張り"], ["sanwado", "三和土"], ["ptile", "Pタイル"], ["stamp", "スタンプ"], ["color", "カラー"], ["tousui", "透水性"]].map(([v, n]) => `<button data-ti="${i}" data-tk="fin" data-tv="${v}" aria-pressed="${e.fin === v}" type="button">${n}</button>`).join("")}</div><p class="hint" style="margin:6px 2px 0">蹴上は約${e.dan > 0 ? Math.round(e.rise / e.dan) : 0}mm／段。コンクリートは全体の大きさ（㎡）、仕上げは天端と階段（踏み面・蹴上）で計算します。</p>`;
    if (e.k === "deck") h += `<div class="seg" style="margin-top:6px">${[["hard", "ハードウッド"], ["jinko", "人工木"], ["hinoki", "ヒノキ・杉"]].map(([v, n]) => `<button data-ti="${i}" data-tk="type" data-tv="${v}" aria-pressed="${e.type === v}" type="button">${n}</button>`).join("")}</div>`;
    if (e.k === "fence") h += `<div class="seg" style="margin-top:6px">${[["hinoki", "ヒノキの柵"], ["alu", "アルミ"]].map(([v, n]) => `<button data-ti="${i}" data-tk="type" data-tv="${v}" aria-pressed="${e.type === v}" type="button">${n}</button>`).join("")}</div>`;
    if (e.k === "wayo") h += `<p class="hint" style="margin:6px 2px 0">床は「仕様」の「床の範囲」で計算します。押入の扉（折れ戸）は、間取りの画面で置いてください。</p>`;
    if (e.k === "kitchen"){
      h += `<div class="sub2" style="margin-top:6px">基準：I型・標準グレード（シエラS・ミッテ・ラクエラ クラス）</div>`;
      h += tg(i, "tear", "既存撤去", "撤去なし") + tg(i, "setsubi", "給排水・ガス接続", "なし") + tg(i, "duct", "レンジフード ダクト接続", "なし") + tg(i, "panel", "キッチンパネル（壁）", "パネルなし") + tg(i, "kbase", "壁下地補強", "補強なし") + tg(i, "ih", "IH用 200V回路", "ガスのまま") + tg(i, "floor", "キッチンの床張替え", "床そのまま") + tg(i, "dish", "食洗機（ビルトイン）", "食洗機なし");
    }
    if (e.k === "ub"){
      const mkName201 = e.maker === "toto" ? "TOTO サザナ" : e.maker === "lixil" ? "LIXIL リデア" : e.maker === "takara" ? "タカラ グランスパ" : "標準グレード（メーカー未選択）";
      if (!window.CAT705) h += `<div class="sub2" style="margin-top:6px">メーカー</div><div class="seg">${[["", "未選択"], ["toto", "TOTO"], ["lixil", "LIXIL"], ["takara", "タカラ"]].map(([v, n]) => `<button data-ti="${i}" data-tk="maker" data-tv="${v}" aria-pressed="${(e.maker || "") === v}" type="button">${n}</button>`).join("")}</div>`;
      h += `<div class="sub2" style="margin-top:6px">基準：${mkName201}</div><div class="seg">${["1216", "1616", "1620"].map(v => `<button data-ti="${i}" data-tk="size" data-tv="${v}" aria-pressed="${e.size === v}" type="button">${v}</button>`).join("")}</div>`;
      h += `<div class="seg">${[["ub", "ユニットバスから"], ["zairai", "在来浴室から"]].map(([v, n]) => `<button data-ti="${i}" data-tk="from" data-tv="${v}" aria-pressed="${e.from === v}" type="button">${n}</button>`).join("")}</div>`;
      if (e.from === "zairai") h += `<p class="hint" style="margin:6px 2px 0">在来浴室のはつり・土間打ちは「浴室解体」を一緒に追加してください。</p>`;
      else h += tg(i, "tear", "既存ユニットバス解体", "解体なし");
      h += tg(i, "setsubi", "給排水・給湯接続", "なし") + tg(i, "denki", "電気（換気扇・照明）", "なし") + tg(i, "waku", "入口まわり補修", "補修なし") + tg(i, "dan", "保温・断熱グレードアップ", "標準のまま");
      if (!e.maker) h += `<div class="sub2" style="margin-top:6px">浴室換気暖房乾燥機</div><div class="seg">${[["", "なし"], ["gen", "付ける"]].map(([v, n]) => `<button data-ti="${i}" data-tk="kan" data-tv="${v}" aria-pressed="${(e.kan || "") === v}" type="button">${n}</button>`).join("")}</div>`;   /* CAD-221: メーカー未選択でも換気暖房乾燥機を選べるように */
      // CAD-201: メーカーに実在するオプションだけを出す（裏取り: audit-bath-maker-options-2026-11-13）
      if (e.maker === "toto"){
        h += `<div class="sub2" style="margin-top:6px">三乾王（換気暖房乾燥機）</div><div class="seg">${[["", "なし"], ["1", "1室換気"], ["2", "2室換気"], ["3", "3室換気"]].map(([v, n]) => `<button data-ti="${i}" data-tk="kan" data-tv="${v}" aria-pressed="${(e.kan || "") === v}" type="button">${n}</button>`).join("")}</div>`;
        h += tg(i, "osoji", "おそうじ浴槽", "なし") + tg(i, "wipe", "床ワイパー洗浄", "なし") + tg(i, "light", "ダウンライト（LED）", "標準照明") + tg(i, "bar", "手すり（インテリア・バー）", "手すりなし");
      }
      if (e.maker === "lixil"){
        h += `<div class="sub2" style="margin-top:6px">換気乾燥暖房機</div><div class="seg">${[["", "なし"], ["std", "換気乾燥暖房機"], ["pla", "プラズマクラスター"]].map(([v, n]) => `<button data-ti="${i}" data-tk="kan" data-tv="${v}" aria-pressed="${(e.kan || "") === v}" type="button">${n}</button>`).join("")}</div>`;
        h += tg(i, "jet", "アクアジェット", "なし") + tg(i, "osoji", "おそうじ浴槽", "なし") + tg(i, "pack", "サポートパック（手すり）", "手すりなし");
      }
      if (e.maker === "takara"){
        h += `<div class="sub2" style="margin-top:6px">浴槽の種類</div><div class="seg">${[["keep", "キープクリーン浴槽"], ["frp", "FRP浴槽"]].map(([v, n]) => `<button data-ti="${i}" data-tk="tub" data-tv="${v}" aria-pressed="${(e.tub || "keep") === v}" type="button">${n}</button>`).join("")}</div>`;
        if (e.tub !== "frp") h += `<div class="sub2" style="margin-top:6px">温浴（どれか1つ）</div><div class="seg" style="flex-wrap:wrap">${[["", "なし"], ["kata", "肩包み湯"], ["jet", "ヘルシージェット"], ["uru", "うるぽか湯"], ["wash", "オートウォッシュ"]].map(([v, n]) => `<button data-ti="${i}" data-tk="onsen" data-tv="${v}" aria-pressed="${(e.onsen || "") === v}" type="button">${n}</button>`).join("")}</div>`;
        else h += `<p class="hint" style="margin:6px 2px 0">FRP浴槽では温浴オプションは選べません。</p>`;
        h += `<div class="sub2" style="margin-top:6px">浴室暖房乾燥機</div><div class="seg">${[["", "なし"], ["100", "100V"], ["200", "200V"]].map(([v, n]) => `<button data-ti="${i}" data-tk="kan" data-tv="${v}" aria-pressed="${(e.kan || "") === v}" type="button">${n}</button>`).join("")}</div>`;
        h += `<div class="sub2" style="margin-top:6px">ミラー</div><div class="seg">${[["", "標準"], ["lux", "ラグジュアリーミラー"], ["wide", "ワイドクリアミラー"]].map(([v, n]) => `<button data-ti="${i}" data-tk="mir" data-tv="${v}" aria-pressed="${(e.mir || "") === v}" type="button">${n}</button>`).join("")}</div>`;
        h += tg(i, "grip", "浴槽ハンドグリップ", "なし") + tg(i, "floorheat", "ガス温水式床暖房", "なし");
      }
    }
    if (e.k === "hisashi"){
      h += `<div class="seg" style="margin-top:6px">${[["alu", "アルミ庇（既製品）"], ["wood", "木製庇（板金）"]].map(([v, n]) => `<button data-ti="${i}" data-tk="type" data-tv="${v}" aria-pressed="${e.type === v}" type="button">${n}</button>`).join("")}</div>`;
    }
    if (e.k === "toilet"){
      h += `<div class="seg v" style="margin-top:6px">${[["qr", "組み合わせ（ピュアレストQR＋ウォシュレットSB）"], ["ittai", "一体型"], ["tankless", "タンクレス"]].map(([v, n]) => `<button data-ti="${i}" data-tk="type" data-tv="${v}" aria-pressed="${e.type === v}" type="button">${n}</button>`).join("")}</div>`;
      if (e.type === "qr") h += tg(i, "tearai", "手洗い付きタンク", "手洗いなし");
      h += tg(i, "remodel", "リモデル排水（排水位置の調整）", "排水はそのまま") + tg(i, "cf", "床CF張替え", "床そのまま") + tg(i, "cross", "壁・天井クロス張替え", "クロスそのまま") + tg(i, "acc", "紙巻器・タオル掛け交換", "交換なし") + tg(i, "tesuri", "手すり取付", "手すりなし") + tg(i, "consent", "コンセント新設", "コンセントあり");
    }
    if (e.k === "furo") h += `<div class="seg">${[["tile", "在来浴室"], ["ub", "ユニットバス"]].map(([v, n]) => `<button data-ti="${i}" data-tk="type" data-tv="${v}" aria-pressed="${e.type === v}" type="button">${n}</button>`).join("")}</div>` + tg(i, "doma", "土間打ちあり", "土間打ちなし");
    if (e.k === "doma" || (e.k === "furo" && e.doma)){
      h += `<div class="sub2" style="margin-top:6px">打設方法</div><div class="seg">${[["auto", "自動"], ["te", "手練り"], ["nama", "生コン"]].map(([v, n]) => `<button data-ti="${i}" data-tk="method" data-tv="${v}" aria-pressed="${e.method === v}" type="button">${n}</button>`).join("")}</div>`;
      h += tg(i, "saiseki", "砕石 50mm", "砕石なし") + tg(i, "mesh", "ワイヤーメッシュ", "なし");
      const dc = domaCalc(e.L, e.W, e.dt, e);
      h += `<div class="card" style="margin-top:6px;font-size:13px;background:var(--ai-soft);border:0"><b>土間 ${fmt(dc.v, 2)}立米（${fmt(e.L * e.W, 2)}㎡ × ${fmt(e.dt)}mm＋10%）</b>${dc.te ? `<br>セメント 25kg × <b>${dc.cB}袋</b>（${fmt(dc.cKg)}kg）<br>砂 <b>${fmt(dc.sM, 2)}立米</b>（約${fmt(dc.sKg)}kg・20kg袋なら${dc.sB}袋）<br>砂利 <b>${fmt(dc.gM, 2)}立米</b>（約${fmt(dc.gKg)}kg・20kg袋なら${dc.gB}袋）<br><small>配合 1:2:4（セメント:砂:砂利）</small>` : `<br>生コン <b>${fmt(Math.max(dc.v, 0.5), 2)}立米</b>で注文${dc.v < 0.5 ? "（最低0.5立米）" : ""}`}${dc.sk ? `<br>砕石 ${fmt(dc.sk, 2)}立米` : ""}${dc.mN ? `<br>メッシュ ${dc.mN}枚` : ""}</div>`;
    }
    if ("fukkyu" in e) h += tg(i, "fukkyu", "周辺の床・壁 解体復旧", "復旧なし");
    if ("ashiba" in e){ h += tg(i, "ashiba", "足場あり", "足場なし"); if (e.ashiba) h += `<button class="set" data-xa="${i}" type="button"><span>足場の面積<small>${e.ashA > 0 ? "手で入れた面積" : "大きさから自動（タップで変更）"}</small></span><b>${fmt(ashibaOf(e), 1)}㎡</b></button>`; }
    if (e.k === "hashira" && e.nk) h += `<div class="seg">${[["kanawa", "金輪継ぎ"], ["daimochi", "台持ち継ぎ"]].map(([v, n]) => `<button data-ti="${i}" data-tk="joint" data-tv="${v}" aria-pressed="${(e.joint || "kanawa") === v}" type="button">${n}</button>`).join("")}</div><div class="seg">${[450, 600, 900].map(v => `<button data-ti="${i}" data-tk="jh" data-tv="${v}" aria-pressed="${+e.jh === v}" type="button">継ぐ高さ ${v}</button>`).join("")}</div>`;   /* CAD-1034 */
    if (e.w1034) h += `<p class="hint" style="margin:6px 2px 0">部屋の［壁・天井の中］で選んだ工事です${e.w1034L ? "（" + esc(e.w1034L) + "）" : ""}。部屋の画面で選び直すと、ここも変わります</p>`;
    if (e.k === "dodai") h += `<div class="seg">${[["anchor", "ケミカルアンカー"], ["mashi", "基礎増し打ち"]].map(([v, n]) => `<button data-ti="${i}" data-tk="method" data-tv="${v}" aria-pressed="${e.method === v}" type="button">${n}</button>`).join("")}</div><p class="hint" style="margin:6px 2px 0">お客様向けの見積には、両工法の説明も記載されます。</p>`;
    if (window.CAT705 && CAT705.eqKinds && (CAT705.eqKinds().indexOf(e.k) >= 0 || (e.k === "setsubi" && e.kyuto > 0))){   /* CAD-848：設備の商品は1つのボタンから（メーカー→シリーズ→大きさ→オプション）。カタログが増えると自動でここに出る */
      const c848 = e.cat705 ? String(e.cat705.label || "") : (e.tk379 && tkEntry379(e.tk379) ? tkEntry379(e.tk379).maker + " " + tkEntry379(e.tk379).name : "");
      h += `<div style="margin:8px 0 2px"><button type="button" class="btn" data-cat741="${i}" style="min-height:46px;width:100%;text-align:left;padding:6px 12px">${c848 ? `<span style="display:block;font-size:11px;font-weight:700;color:var(--sub,#5B6673)">選んだ商品（押すと選び直す）</span>${esc(c848)}` : (e.k === "setsubi" ? "給湯器の商品を選ぶ（メーカー・シリーズ・号数）" : "商品を選ぶ（メーカー・シリーズ・大きさ）")}</button></div>`;
    } else h += tkSelHTML379(e, i);   /* CAD-379：種類（定価×掛率）の選択欄（対象カテゴリだけ出る） */
    if (e.k === "setsubi" && e.kanki > 0 && window.CAT705 && CAT705.openEq) h += `<div style="margin:8px 0 2px"><button type="button" class="btn" data-kk1146="${i}" style="min-height:46px;width:100%;text-align:left;padding:6px 12px">${e.kanki705 ? `<span style="display:block;font-size:11px;font-weight:700;color:var(--sub,#5B6673)">選んだ換気扇（押すと選び直す）</span>${esc(e.kanki705.label || "")}` : "換気扇の商品を選ぶ（メーカー・種類）"}</button></div>`;   /* CAD-1146 */
    return h + `</div>`;
  }).join("");
  $("exList").querySelectorAll("[data-xw]").forEach(el => el.onchange = () => { if (el.value === "") return; S.extras[+el.dataset.xw].w = S.edges[+el.value].v / 1000; save(); drawExtras(); });
  $("exList").querySelectorAll("[data-xa]").forEach(b => b.onclick = () => { const e = S.extras[+b.dataset.xa]; openPad({title: "足場の面積", sub: `自動だと ${fmt(ashibaAuto(e), 1)}㎡。空のまま決定で自動に戻ります`, unit: "㎡", value: e.ashA || "", done: v => { e.ashA = v || 0; save(); drawExtras(); }}); });
  $("exList").querySelectorAll("[data-px]").forEach(el => el.onchange = () => { S.extras[+el.dataset.px].key = el.value; save(); drawExtras(); });
  $("exList").querySelectorAll("[data-xd]").forEach(b => b.onclick = () => { S.extras.splice(+b.dataset.xd, 1); save(); drawExtras(); });
  $("exList").querySelectorAll("[data-xn]").forEach(el => el.oninput = () => { S.extras[+el.dataset.xn].name = el.value; save(); });
  $("exList").querySelectorAll("[data-xi]").forEach(b => b.onclick = () => { const e = S.extras[+b.dataset.xi], f = EXT[e.k].f.find(x => x[0] === b.dataset.xf); openPad({title: `${EXT[e.k].n}：${f[1]}`, unit: f[2] || "", value: e[f[0]], done: v => { e[f[0]] = v || 0; save(); drawExtras(); }}); });
  $("exList").querySelectorAll("[data-ti]").forEach(b => b.onclick = () => { const e = S.extras[+b.dataset.ti], v = b.dataset.tv; e[b.dataset.tk] = v === "1" ? true : v === "0" ? false : v; save(); drawExtras(); });
  $("exList").querySelectorAll("[data-cat741]").forEach(b => b.onclick = () => { try { window.CAT705 && CAT705.openExtra(+b.dataset.cat741); } catch(x){} });   /* CAD-741 */
  $("exList").querySelectorAll("[data-kk1146]").forEach(b => b.onclick = () => { const e = S.extras[+b.dataset.kk1146]; if (!e || !window.CAT705) return; const px = {k: "kanki", cat705: e.kanki705};   /* CAD-1146：換気扇は e.kanki705 に控える（給湯器の e.cat705 と分ける） */
    CAT705.openEq(px, "kanki", sa => { if (sa.cat705) e.kanki705 = sa.cat705; save(); try { drawExtras(); } catch(x){} }); });
  $("exList").querySelectorAll("[data-tk379]").forEach(el => el.onchange = () => { const e = S.extras[+el.dataset.tk379]; if (el.value) e.tk379 = el.value; else delete e.tk379; save(); drawExtras(); });   /* CAD-379 */
}
