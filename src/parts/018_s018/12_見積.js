/* ---------- ⑤ 見積 ---------- */
// 材の長さ：個人事業主が運べるのは4mまで（6mは使わない）。4mより長い所は、4m材を継いで数える。通し柱だけは6mまで（継げない）
// 3m・4m材の組み合わせを探す：必要な長さを4m単位に分け、余りの切れ端を、ほかの所にも使う（同じ樹種・断面の材の余りも）
const STOCK_JOINT = 150, STOCK_MINLEFT = 900;
function packStock(needs, pool){
  // 1本の長さの切り分け方：A＝4mを先に取って残りを短く／B＝均等に分ける／C＝1本ずつ、買う材が少ない方
  const sizeOf = p => p <= 3000 ? 3000 : 4000, sumOf = a => a.reduce((x, p) => x + sizeOf(p), 0);
  const splitA = n => { const A = []; let R = n; while (R > 4000){ A.push(4000); R = R - 4000 + STOCK_JOINT; } if (R > 0.5) A.push(R); return A; };
  const splitB = n => { const k = Math.ceil((n - STOCK_JOINT) / (4000 - STOCK_JOINT)), len = Math.ceil((n + STOCK_JOINT * (k - 1)) / k / 5) * 5; return len <= 4000 ? Array(k).fill(len) : splitA(n); };
  const mk = f => { const p = []; needs.forEach(n => (n <= 4000 ? [n] : f(n)).forEach(x => p.push(x))); return p.sort((a, b) => b - a); };
  const sets = [mk(splitA), mk(splitB), mk(n => { const A = splitA(n), B = splitB(n); return sumOf(B) < sumOf(A) ? B : A; })];
  const run = (pieces, mode) => {
    const P = pool.slice(), bins = []; let up = 0;
    pieces.forEach(p => {
      let bi = -1; P.forEach((x, i) => { if (x >= p - 0.5 && (bi < 0 || x < P[bi])) bi = i; });
      if (bi >= 0){ P[bi] -= p; up++; return; }
      let bj = -1; bins.forEach((b, i) => { const fr = b.size - b.used; if (fr >= p - 0.5 && (bj < 0 || fr < bins[bj].size - bins[bj].used)) bj = i; });
      if (bj >= 0){ bins[bj].used += p; return; }
      bins.push({size: mode === "big" ? 4000 : (p <= 3000 ? 3000 : 4000), used: p});
    });
    if (mode === "big") bins.forEach(b => { if (b.used <= 3000) b.size = 3000; });
    return {bins, len: bins.reduce((a, b) => a + b.size, 0), up, left: P.filter(x => x >= STOCK_MINLEFT).concat(bins.map(b => b.size - b.used).filter(x => x >= STOCK_MINLEFT))};
  };
  let best = null;
  sets.forEach(ps => ["fit", "big"].forEach(md => { const r = run(ps, md); if (!best || r.len < best.len) best = r; }));
  const m = {}; best.bins.forEach(b => { m[b.size] = (m[b.size] || 0) + 1; });
  pool.length = 0; best.left.forEach(x => pool.push(x));
  return {m, up: best.up};
}
const STOCK = [3000, 4000], STOCK_T = [3000, 4000, 6000];
function stocks(needs, allow6){ const m = {}, ST = allow6 ? STOCK_T : STOCK; needs.forEach(n => { const s = ST.find(x => n <= x); if (s) m[s] = (m[s] || 0) + 1; else { const k = Math.floor(n / 4000), r = n - k * 4000; m[4000] = (m[4000] || 0) + k; if (r > 0.5){ const s2 = ST.find(x => x <= 4000 && r <= x) || 4000; m[s2] = (m[s2] || 0) + 1; } } }); return m; }
const stockTxt = m => Object.keys(m).sort((a, b) => b - a).map(k => `${k / 1000}m×${m[k]}`).join("、");
function openArea(){ return S.sashes.reduce((a, s) => a + opW308(s) * s.h * s.n, 0) / 1e6; }   /* CAD-308：片引き（戸袋あり）は開口の半分だけ引く */
const EQ_KEYS = new Set(["wKyuto","wKyutoKoji","wKanki","tatamiNew","tatamiOmote","kHon","kSetsubi","kHaiso","kGencho","kWork","kIH","kDuct","kPanel","kPanelM","kPanelH","paraVent","kasagi","ventIn","tQR","tSB","tIttai","tIttaiR","tTankless","tWork","tParts","tTear","tTearai","tRemodel","tAcc","tTesuri","rpFloor","rpCross","rpAmido","rpShoji","tConsent","uHon1216","uHon1616","uHon1620","uKumi","uSetsubi","uDenki","uDan","ubKaitai","uToKan1","uToKan2","uToKan3","uToOsoji","uToWipe","uToLight","uToBar","uLiKan","uLiKanP","uLiJet","uLiOsoji","uLiPack","uTaKata","uTaJet","uTaUru","uTaWash","uTaKan1","uTaKan2","uTaMirL","uTaMirW","uTaGrip","uTaFloor","uKan","kDish","kHood","eLockB","eLockS","eLockE","tWash","sHon","sHon600","sWork","sTear","tearaiHon","tearaiWork","ecoTank","ecoHP","ecoLeg","ecoRemo","ecoWork","ecoTear","ecoBase","eKae","eHik","eIsetsu","eLight","eTekkyo","ePanel","eEco","eAircon","eAirconTear","cloth","clothNew","cfShiki","flCF","floorFin","flSheet","flMuku","flHerring","flCarpet","tosou","tNoki","tFutai","tYane","tYojo","senjo","sYojo","sDown","sUp","siding","yakisugi","nuri","yakumono","caulk","caulkM","roofFin","roofYaku","nokiten","toi","tatedoi","toiKaitai","umS","umM","umL","umWork","bTop","bFrp","bTearF","bDrain","deckHard","deckJinko","deckHinoki","deckRail","deckStep","fenceHinoki","fenceAlu","kisoBase","kisoRise","domaCon","domaFin","namakon","kuuzumi","ashiba","precut","toriai","precutUnpan","gWood","gBoard","gPla","gGareki","gCon","gToki","gomiZan","bisou","hcFloor","hcKitchen","hcBath","hcToilet","hcSenmen","hcAircon","hcWindow","hAlu","hAluWork","pGenkan"]);
["jibanSurvey", "jibanKairyo", "kakuninShinsei", "kakuninShinsei1", "kashiHoken", "jousouSet", "jichinsai", "ltCeilFix", "hikomi", "denkiHik478", "chouki478", "tq3_478", "gaikoDoma", "gaikoFence", "gaikoMon", "gaikoCar", "v24First", "v24Third"].forEach(k => EQ_KEYS.add(k));
function isEq(r){ const f = r.fix || {}; if (r.gyo1000) return true; return f.kind === "sash" || f.kind === "teika379" || f.kind === "wcat1212" || EQ_KEYS.has(f.key); }   /* CAD-850：カタログ・定価から選んだ機器も「設備機器・外注」の利益率（前は大工・材料の利益率になっていた。翔伍OK 12/1） */
/* CAD-718（Fable）：1階と2階の外形が同じか。形（辺の向き・長さ・始点）だけでくらべる。
   前は JSON の文字どうしでくらべていたので、辺の控え（b0＝なぞった寸法の土台・auto の印。solve が後から書く）の有り無しだけで「ちがう」になり、
   階を足した直後（1階の保管にはまだ b0 が無い）は総2階の計算にならなかった。形は pts() と同じく po・d・v だけで決まる */
function sameOutline2F(a, b){
  const ea = (a && a.edges) || [], eb = (b && b.edges) || [];
  if (!ea.length || ea.length !== eb.length) return false;
  for (let i = 0; i < ea.length; i++){ if (!ea[i] || !eb[i] || ea[i].d !== eb[i].d || Math.abs((+ea[i].v || 0) - (+eb[i].v || 0)) > 0.5) return false; }
  const pa = a.po || [0, 0], pb = b.po || [0, 0];
  return Math.abs((+pa[0] || 0) - (+pb[0] || 0)) <= 0.5 && Math.abs((+pa[1] || 0) - (+pb[1] || 0)) <= 0.5;
}
// 「外周が同じを2階建て」の計算で、③階の図面の中身（窓・ドア・設備・間仕切りなど）も足して数える
function mergeUpperFloor(b){
  if (!b) return; const cl = v => JSON.parse(JSON.stringify(v));
  /* CAD-1212：2階の間仕切りに付けた物（スイッチ・コンセント・紙巻器・手すり・壁掛けテレビなど）も足す。前は壁の番号が1階の間仕切りとぶつかるので外壁の物だけを足していて、間仕切りの物は見積から抜けていた。
     番号は、足した後の並び（1階の間仕切りの後ろ）に付け替える */
  const n1212 = (S.parts2D || []).length, mp1212 = {}; { let k = 0; (b.parts2D || []).forEach((q, j) => { if (pState(q) !== "remove") mp1212[100 + j] = 100 + n1212 + k++; }); }
  S.sashes = (S.sashes || []).concat((b.sashes || []).map(s => Object.assign(cl(s), {fl: 2, host: null, drawn: false})));
  S.parts2D = (S.parts2D || []).concat(cl((b.parts2D || []).filter(q => pState(q) !== "remove")).map(q => Object.assign(q, {fl2: 1})));   /* CAD-1009：2階の間仕切りの印（壁のボードを階ごとに分けるため） */
  S.zones = (S.zones || []).concat(cl((b.zones || []).filter(z => z.k === "ub" || z.k === "toilet")));
  S.extras = (S.extras || []).concat(cl(b.extras || []));
  S.tenken = (S.tenken || []).concat(cl(b.tenken || []));
  S.lights = (S.lights || []).concat(cl(b.lights || []));
  S.fx = (S.fx || []).concat(cl((b.fx || []).filter(f => f.w < 100 || mp1212[f.w]).map(f => f.w < 100 ? f : Object.assign({}, f, {w: mp1212[f.w]}))));
  S.tare = (S.tare || []).concat(cl(b.tare || []));
}
function calc(){
  /* CAD-1197：何も描いていない現場（外形が無い）は、空の見積を返す（前は止まっていた。見回り 12/18） */
  if (!S.edges || !S.edges.length) return {R: {W: 0, D: 0}, rows: [{grp: "ご注意"}, {name: "外形がまだ描かれていません", spec: "図面で家（工事する部屋）の外形を描くと、見積が出ます", qty: "", cost: 0, zoNote: true}], genka: 0, mitsu: 0, area: 0, tsubo: 0, nobe: 0, nobeT: 0, wallA: 0, roofA: 0, genEq: 0, genkaReal: 0, ouen: {T: 0, H: 0, diff: 0, wN: 0, wO: 0}, kara1197: true};
  /* ===== 段階1・心臓部一本化：calc（旧連鎖 blk30 → blk29 → blk28 → blk27 → 本体 を畳み込み） =====
     実行順は元の連鎖通り（外側→内側）：旧 blk30・blk29 は前段なし、旧 blk28 が around（S.colP の一時差し替え）、旧 blk27 は前段なし、本体。戻り値は全ラッパーが同じオブジェクト C をそのまま伝播し、後段で C.rows を書き換える形だったため、統合後も同じ順序で同じオブジェクトを書き換えて返す：後段は巻き戻し順＝旧 blk27（ご注意行を先頭へ）→ 差し替え復元 → 旧 blk29（内部の柱・基礎の行）→ 旧 blk30（筋交いの行）。
     around（旧 blk28）の包む範囲は元のまま厳密に守る：S.colP の差し替えが効くのは内側（旧 blk27 の後段＋本体）だけで、旧 blk29・blk30 の後段は差し替え復元の後に置く（元の連鎖でも blk29・blk30 の後段は復元後に走っていた）。例外時も finally で必ず元に戻し、本体が例外を投げた場合は後段を全て飛ばしてそのまま伝播する（元の連鎖と同じ）。
     本体は return が3か所ある（単階なら calcFloor()／増築2階の同形なら calcFloor()／多階の合算結果）ため、本体の文面を1行も変えず無名関数として内側に置き、戻り値を C で受ける形にした。本体は this・arguments を使わず calc 自身も呼ばない事を事前調査で確認済み（本体から先の calcFloor → calc0 → calc00 の関係は不変。calc00・exRows には触っていない）。
     差し替え値 colPEff183()（blk28）と後段の相方（zoAttached/zoBeta＝blk27、roof/zoInt/beamNeeded＝blk29、sujiWall＝blk30）は各ブロックのグローバル関数のまま残してあり、呼び出し時に解決される。各段は元の try/catch をそのまま持つため、それらのブロックの読み込み前に calc が呼ばれた場合も、元の連鎖（その時点ではラッパー自体が無かった）と同じく後段・差し替えが無言で飛び、本体だけの結果になる。 */
  let C;
  /* --- 差し替え開始：旧 blk28（別名 c0・around 型）--- calc の間だけ S.colP をモジュール基準の値（910→1820／1000→2000）に差し替える */
    const sv = S.colP; let on = false;
    try { if (S.mode === "zo"){ S.colP = colPEff183(); on = true; } } catch(e){}

  try {
    /* --- 本体（旧 blk02 本体そのまま）＋ 旧 blk27 後段：どちらも差し替えの内側 --- */
    C = (function(){
  if (!Array.isArray(S.fl) || S.fl.length < 2) return calcFloor();
  flEnsure();
  if (S.mode === "zo" && S.fl.length === 2){
    // 増築で、2階の外周が1階と同じなら、細かい項目（通し柱・管柱・胴差・2階床梁・階段など）の入った「2階建」の計算を使う
    const keep0 = flSnap(), fl00 = S.floors, a = S.fi === 0 ? keep0 : S.fl[0].snap, b = S.fi === 1 ? keep0 : S.fl[1].snap;
    /* CAD-477：2階が1階を全部覆って外に出ている（はね出し・玄関の引っ込み）時も、この2階建の計算を使い、出た所の分（軒天・水切り・床の断熱・受け梁・柱）を足す */
    const hEq477 = a && b && JSON.stringify(a.house) === JSON.stringify(b.house);
    const same477 = hEq477 && sameOutline2F(a, b);   /* CAD-718（Fable）：形でくらべる（前は JSON の文字どうし） */
    const oh477 = (!same477 && hEq477 && S.oh477 !== false && typeof ohInfo477 === "function") ? ohInfo477(a, b) : null;
    if (same477 || oh477){
      /* CAD-765（Fable）：合算中（1階に2階の間仕切り・窓を足した状態）でも、耐力壁・N値は階ごとの本当の壁で数える。
         合算する前の1階と2階を控え（__pure765）、withFloor416 がそれを使う。前は合算した壁のまま1階の耐力壁を置いていたので、
         見積の筋交いの本数・柱頭柱脚の金物の数が、耐力壁図・金物図と違っていた。 */
      try { flLoad(a); S.floors = 2; window.__pure765 = {a: flSnap(), b: b}; mergeUpperFloor(b); window.__oh477 = oh477; return calcFloor(); }
      finally { window.__pure765 = null; window.__oh477 = null; flLoad(keep0); S.floors = fl00; }
    }
  }
  const cur = S.fi, keep = flSnap(), parts = [], fl0 = S.floors; if (S.mode === "zo") S.floors = 1;
  try { window.__pf775 = (S.mode === "zo" && S.fl.length === 2) ? {a: cur === 0 ? keep : S.fl[0].snap, b: cur === 1 ? keep : S.fl[1].snap, floors: fl0, i: -1} : null; } catch(e){ window.__pf775 = null; }   /* CAD-775 */   // 増築：階ごとに1階建として数え、下の仕分けで、基礎・土台は1階だけ、屋根は最上階だけにする
  const ashWL291 = [], ashPick291 = [];   /* CAD-291: 足場を建物全体で拾い直すため、階ごとの外周と（面ごとに選ぶ場合の）選んだ面の長さ・区間の数を控える */
  try { S.fl.forEach((f, i) => { if (window.__pf775) window.__pf775.i = i; flLoad(i === cur ? keep : f.snap);
    window.__fl1111 = {i: i, below: i > 0 ? (i - 1 === cur ? keep : (S.fl[i - 1] && S.fl[i - 1].snap)) : null};   /* CAD-1112：この階の番号と下の階（階段の穴を引く） */
    try { ashWL291[i] = S.edges ? S.edges.reduce((a, e, j) => a + (j !== S.house && j !== S.noWall ? e.v : 0), 0) : 0; } catch(e){ ashWL291[i] = 0; }
    try { if (S.gaiMode === "pick" && S.edges){ const nE = S.edges.length, on291 = j => j !== S.house && !(S.gaiFace && S.gaiFace[j + "-1"] === false); let L = 0, runs = 0; S.edges.forEach((e, j) => { if (!on291(j)) return; L += e.v; if (!on291((j + nE - 1) % nE)) runs++; }); ashPick291[i] = {L, runs}; } } catch(e){}
    try { parts.push(S.edges ? calc0() : null); } catch(e){ parts.push(null); } }); }
  finally { window.__pf775 = null; window.__fl1111 = null; flLoad(keep); S.floors = fl0; }
  const rows = [], gomi = {}, num = k => parts.reduce((a, p) => a + (p ? +p[k] || 0 : 0), 0);
  let ashAt291 = -1, ashFl291 = 0, ashSeq291 = 0, labAt291 = -1, labFl291 = 0, labSeq291 = 0, seq291 = 0; const labKind291 = {}; let unpSeen291 = false;   /* CAD-291: 建物に1つしかない物の差し込み位置と順番 */
  parts.forEach((p, i) => {
    if (!p) return;
    rows.push({grp: "■ " + S.fl[i].name, flHead: i});
    const GROUND = /^(土台|大引|鋼製束|基礎|断熱 床|内部の基礎|断熱受けピン)/, ROOF = /^(小屋梁|小屋束|母屋|垂木|破風板|鼻隠し|野地合板|屋根|軒天|雨樋)/, last = parts.reduce((a, q, k) => q ? k : a, -1);
    p.rows.forEach(r => {
      /* CAD-291: 足場は建物全体で1回だけ（階ごと分は全部落とし、合算の後で建物全体の行を差し込む） */
      if (r.ash || /^足場/.test(r.name || "")){ if (ashAt291 < 0){ ashAt291 = rows.length; ashFl291 = i; ashSeq291 = ++seq291; } return; }
      /* CAD-291: 延床で決まる人工（刻み・プレカット加工費・大工手間）は階ごと分を落とし、合算の後で延床の合計から作り直す */
      if (S.mode === "zo" && (r.name === "刻み人工" || r.name === "プレカット加工費" || r.name === "大工手間" || r.name === "大工手間（基本）")){ if (labAt291 < 0){ labAt291 = rows.length; labFl291 = i; labSeq291 = ++seq291; } labKind291[r.name] = true; return; }
      /* CAD-291: プレカット運搬費（1式）は最初の1行だけ残す */
      if (r.name === "プレカット運搬費"){ if (unpSeen291) return; unpSeen291 = true; }
      if (!r.grp){
        if (S.mode === "zo" && i > 0 && GROUND.test(r.name || "")) return;
        if (S.mode === "zo" && i < last && ROOF.test(r.name || "")) return;
        if (i > 0 && r.fix && r.fix.kind === "shobun") return;
        if (S.mode === "zo" && i > 0 && /^1階 /.test(r.name || "")) r.name = r.name.replace(/^1階 /, (i + 1) + "階 ");
      }
      r.fl = i; rows.push(r);
    });
    Object.keys(p.gomi || {}).forEach(k => { const g = gomi[k] = gomi[k] || {m3: 0, kg: 0}; g.m3 += p.gomi[k].m3; g.kg += p.gomi[k].kg; });
  });
  /* ===== CAD-291: 建物に1つしかない物を、建物全体で1回だけ拾い直す ===== */
  if (S.mode === "zo" && labAt291 >= 0){
    const nobeT291 = num("nobeT"), labRows291 = [];
    if (labKind291["プレカット加工費"]){ const w = workP("precut"), wm = workP("precutMin"), raw = w.p * nobeT291; labRows291.push({name: "プレカット加工費", spec: raw < wm.p ? `最低額 ${fmt(wm.p)}円（${fmt(w.p)}円/坪 × ${fmt(nobeT291, 2)}坪 ＝ ${fmt(Math.round(raw))}円のため）` : `${fmt(w.p)}円/坪 × ${fmt(nobeT291, 2)}坪`, qty: `${fmt(nobeT291, 2)}坪`, cost: Math.max(raw, wm.p), avg: w.avg || wm.avg, fix: {kind: "work", key: "precut"}}); }
    if (labKind291["大工手間（基本）"]) labRows291.push(...daikuBaseRows391(nobeT291));   /* CAD-391：基本は建物全体の延床で1回だけ */
    if (labKind291["刻み人工"]){ const wk = workP("kizami"), wn = workP("ninku"), kRate291 = wk.avg && nobeT291 <= 15 ? 2 : wk.p, nk291 = kRate291 * nobeT291; labRows291.push({name: "刻み人工", spec: `${fmt(nk291, 1)}人工 × ${fmt(wn.p)}円（${fmt(kRate291, 1)}人工/坪 × ${fmt(nobeT291, 2)}坪${kRate291 !== wk.p ? "・15坪以下は2.0人工/坪" : ""}）`, qty: "", cost: nk291 * wn.p, avg: wk.avg || wn.avg, fix: {kind: "work", key: "kizami"}}); }
    if (labKind291["大工手間"]){ const nk = S.ninkuN ? {n: S.ninkuN, avg: false} : (() => { const w = workP("ninkuT"); return {n: Math.ceil(nobeT291 * w.p * 2) / 2, avg: true}; })();
      const np1 = workP("ninku"), note291 = `${S.precut ? "・プレカット加工費は別行" : "・刻み人工は別行"}・間仕切りは${rows.some(r => r.name === "大工手間（新設間仕切り）") ? "別行" : "この人工に含む"}`;
      labRows291.push({name: "大工手間", spec: `${fmt(nk.n, 1)}人工 × ${fmt(np1.p)}円${nk.avg ? `（坪${fmt(workP("ninkuT").p, 1)}人工で計算）` : ""}${note291}`, qty: "", cost: nk.n * np1.p, avg: nk.avg, fix: {kind: "ninku"}}); }
    labRows291.forEach(r => { r.fl = labFl291; });
    rows.splice(labAt291, 0, ...labRows291);
    if (ashAt291 > labAt291 || (ashAt291 === labAt291 && ashSeq291 > labSeq291)) ashAt291 += labRows291.length;
  }
  if (ashAt291 >= 0){
    try {
      const lastF291 = parts.reduce((a, q, k) => q ? k : a, -1);
      let wallLen291 = 0; parts.forEach((p, i) => { if (p && (ashWL291[i] || 0) > wallLen291) wallLen291 = ashWL291[i]; });
      /* 建物全体の高さ: 最上階の屋根の上り（topRise）と、1階の状態で2階建として読んだ桁の高さ（Hk）から、calc00 と同じ topGL を作る */
      const keep291 = flSnap(), fl291 = S.floors; let Hk291 = 0, Rt291 = null, gable291 = 0;
      try {
        try { flLoad(lastF291 === cur ? keep291 : S.fl[lastF291].snap); S.floors = 2; Rt291 = roof();
          if (isRect() && S.roof !== "yose"){ const W291 = Rt291.W, t291 = Rt291.t, gb291 = S.roof === "kata" ? W291 * W291 * t291 / 2 : Rt291.mune ? (Rt291.mp * Rt291.mp + (W291 - Rt291.mp) * (W291 - Rt291.mp)) * t291 / 2 : W291 * (W291 / 2 * t291) / 2; [Rt291.kerA, Rt291.kerB].forEach(k => { if (k > 0) gable291 += gb291 / 1e6; }); }
        } catch(e){ Rt291 = null; }
        try { flLoad(0 === cur ? keep291 : S.fl[0].snap); S.floors = 2; Hk291 = roof().Hk; } catch(e){ Hk291 = 0; }
      } finally { try { flLoad(keep291); } catch(e){} S.floors = fl291; }
      if (!Rt291 && parts[lastF291]) Rt291 = parts[lastF291].R;
      if (!Hk291){ const ch0291 = (S.fl[0] && S.fl[0].snap && S.fl[0].snap.ch) || S.ch; Hk291 = (S.dfl + ch0291 + S.fuko) + S.dosa + (40 + S.ch2 + S.fuko) + S.keta; }
      const topGL291 = Hk291 + Rt291.topRise + 60 * Rt291.n + 105 + S.kiso;
      let ashG291 = null;
      if (S.gaiMode === "pick"){ let pk291 = null; parts.forEach((p, i) => { if (p && ashPick291[i] && (!pk291 || ashPick291[i].L > pk291.L)) pk291 = ashPick291[i]; }); if (pk291 && pk291.L > 0) ashG291 = {L: pk291.L, runs: pk291.runs, hh: topGL291, full: false}; }
      if (!ashG291) ashG291 = {L: wallLen291, runs: 0, hh: topGL291, full: true};
      let ashibaA291 = ashG291.full ? (ashG291.L + 2000) * (topGL291 + 1000) / 1e6 : (ashG291.L > 0 ? (ashG291.L + 2000 * Math.max(1, ashG291.runs)) * (topGL291 + 1000) / 1e6 : 0);
      const ashRows291 = [];
      const work291 = (key, name, qty, unit, spec) => { const w = workP(key); ashRows291.push({name, spec: spec || `${fmt(qty, 1)}${unit} × ${fmt(w.p)}円`, qty: "", cost: w.p * qty, avg: w.avg, miss: !w.p, fix: {kind: "work", key}, q: qty}); };
      let ashPro291 = null; try { if (S.ashPro && window.ASH230P) ashPro291 = window.ASH230P(ashG291, {Hk: Hk291, R: Rt291, kata: S.roof === "kata", topGL: topGL291, D: Rt291.D, gableA: (ashG291.full || S.gaiGable) ? gable291 : 0}); } catch(e){}
      if (ashPro291){ ashibaA291 = ashPro291.A; ashRows291.push({grp: "足場工事", ash: true}); }
      work291(S.ashK === "waku" ? "ashibaW" : "ashiba", "足場" + (S.ashK === "waku" ? "（枠組）" : "（くさび式）"), ashibaA291, "㎡", ashPro291 ? `${ashPro291.spec} × ${fmt(workP(S.ashK === "waku" ? "ashibaW" : "ashiba").p)}円` : undefined);
      try { if (window.ASH230) window.ASH230(ashRows291, work291, ashibaA291, ashG291.L, topGL291, true, ashPro291); } catch(e){}
      ashRows291.forEach(r => { r.fl = ashFl291; });
      rows.splice(ashAt291, 0, ...ashRows291);
    } catch(e){}
  }
  /* ===== CAD-293: 合算経路で抜ける建物単位の行（下屋・自動の階段）を差し込む =====
     階ごとに平屋として数えるため、calc00 の two（2階建て判定）の時だけ作られる行が抜けていた。
     (a) 下屋：S.geya があっても GY が空になり行が出ない。(b) 自動の階段：「階段 1か所」が出ない。 */
  let gyNobe293 = 0;
  if (S.mode === "zo" && parts.length >= 2){
    /* (b) 自動の階段：どの階にも階段が置かれていない時だけ、calc00 と同じ行を足場の直後へ */
    try {
      const hasStair293 = parts.some((p, i) => { const sn293 = i === cur ? keep : (S.fl[i] && S.fl[i].snap); return sn293 && (sn293.tenken || []).some(o => o && o.k === "stair"); });
      if (!hasStair293){
        const w293 = workP("kaidan");
        const fl293 = ashAt291 >= 0 ? ashFl291 : (labAt291 >= 0 ? labFl291 : 0);
        const rows293 = (typeof stairAuto389 === "function" && w293.avg) ? stairAuto389(kaidaka1208()) : [{name: "階段", spec: `${fmt(1, 1)}か所 × ${fmt(w293.p)}円`, qty: "", cost: w293.p, avg: w293.avg, miss: !w293.p, fix: {kind: "work", key: "kaidan"}, q: 1}];   /* CAD-389：自動の階段は積み上げ（材料）＋手間の2行。単価を自分で入れている時は従来の1行 */
        rows293.forEach(r293 => { r293.fl = fl293; });
        let ins293 = rows.length;
        if (ashAt291 >= 0){ let j293 = ashAt291; while (j293 < rows.length && (rows[j293].ash || /^足場/.test(rows[j293].name || ""))) j293++; ins293 = j293; }
        rows.splice(ins293, 0, ...rows293);
      }
    } catch(e){}
    /* (a) 下屋：総2階の近道パスと同じ状態（1階＋2階の要素・S.floors=2）で calc0 を1回回し、下屋グループの行だけを抜き出して1階の節へ */
    if ((S.geya || []).length){
      try {
        const keep293 = flSnap(), fl293 = S.floors;
        try {
          const a293 = cur === 0 ? keep : S.fl[0].snap, b293 = cur === 1 ? keep : (S.fl[1] && S.fl[1].snap);
          flLoad(a293); S.floors = 2; if (b293) mergeUpperFloor(b293);
          const C293 = calc0();
          const gyRows293 = []; let inGy293 = false;
          (C293.rows || []).forEach(r => { if (r.grp){ inGy293 = /^下屋/.test(r.grp); if (inGy293) gyRows293.push(r); return; } if (inGy293) gyRows293.push(r); });
          if (gyRows293.length){
            gyNobe293 = (S.geya || []).map(g => geyaDim(g, C293.R)).reduce((x, g) => x + g.L * g.d, 0) / 1e6;
            gyRows293.forEach(r => { r.fl = 0; });
            let at293 = rows.findIndex(r => r.flHead === 1); if (at293 < 0) at293 = rows.length;
            rows.splice(at293, 0, ...gyRows293);
          }
        } finally { try { flLoad(keep293); } catch(e){} S.floors = fl293; }
      } catch(e){}
    }
  }
  if (!rows.length) return calcFloor();
  const C = calcFloor({rows, fields: {genka: num("genka"), area: num("area"), tsubo: num("tsubo"), nobe: num("nobe") + gyNobe293, nobeT: num("nobeT") + gyNobe293 * 0.3025, wallA: num("wallA"), roofA: num("roofA"), gomi}});
  const sums = {}; C.rows.forEach(r => { if (r.fl != null && r.cost) sums[r.fl] = (sums[r.fl] || 0) + r.cost * (r.mk || 1); });
  C.rows.forEach(r => { if (r.flHead != null) r.grp = "■ " + S.fl[r.flHead].name + "　小計 " + fmt(Math.round(sums[r.flHead] || 0)) + "円（税抜）"; });
  return C;
    })();
    /* --- 後段：旧 blk27（別名 c0）--- 増築のご注意行（既存の解体／ベタ基礎）を先頭へ */
    try {
      const ns = [];
      if (zoAttached()) ns.push({name: "既存の解体工事", spec: "増築の取り合いで、既存を壊す工事は", note: "この見積に含まれていません"});
      if (zoBeta()) if (S.danNew266 && S.mode === "zo") ns.push({name: "断熱", spec: `断熱等級${+S.dannetsuGrade || 4}の目安の厚さで見積もっています（地域${region266()}）`, note: "窓の性能で等級は変わります。設計の確認が必要です"});
      try { const nn1211 = (window.KOZO && KOZO.nanameTxt) ? KOZO.nanameTxt() : null; if (nn1211) ns.push({name: nn1211.name, spec: nn1211.spec, note: nn1211.note}); } catch(e){}   /* CAD-897（翔伍の指示 11/29） */
      ns.push(S.kisoType === "nuno" ? {name: "基礎の形", spec: "基礎は、布基礎（床下は防湿コンクリート）として見積もっています", note: "ベタ基礎は「基礎の種類」で切り替えられます"} : {name: "基礎の形", spec: "基礎は、ベタ基礎として見積もっています", note: "布基礎は「基礎の種類」で切り替えられます"});
      if (ns.length && C && Array.isArray(C.rows) && !C.rows.some(r => r.zoNote)) C.rows.unshift({grp: zoAttached() ? "ご注意（増築）" : "ご注意"}, ...ns.map(n => Object.assign({qty: "", cost: 0, zoNote: true}, n)));
    } catch(e){}

  } finally { if (on) S.colP = sv; }   /* 旧 blk28：例外時も必ず S.colP を元に戻す（ここから先は差し替えの外側） */
  /* --- 後段：旧 blk29（別名 c0）--- 内部の柱・基礎の行を、最後の zoNote の直後へ */
    try {
      if (S.mode === "zo" && C && Array.isArray(C.rows) && !C.rows.some(r => r.intNote)){
        const R = roof(), zi = zoInt(R.W, R.D, S.roof === "yose", R.two);
        const rows = [];
        const KN897 = (() => { try { return (window.KOZO && KOZO.koya && KOZO.koya().ok) ? (KOZO.koyaNote() || 0) : null; } catch(e){ return null; } })();   /* CAD-897：新しい決まりの家は、その言葉で */
        if (KN897) rows.push({name: KN897.name, spec: KN897.spec, qty: "", cost: 0, note: KN897.note, intNote: true, zoNote: true});
        else if (KN897 === null && zi.rows > 0){ const need = beamNeeded(R.W), ipn = intPostList().n, G402 = intGirderH(); rows.push({name: "内部の柱・基礎", spec: `梁間${fmt(R.W)}は、梁せい${fmt(S.hari)}・${roofNm410()}屋根では飛ばせない目安（上限${fmt(zi.lim)}）→ 内部の柱${ipn}本・立ち上がり${zi.rows}列を入れています${G402.msg}`, qty: "", cost: 0, note: (need ? `梁せい${need}にすると不要です` : "梁を大きくすると不要です") + (G402.warn ? `　⚠ ${G402.warn}` : ""), intNote: true, zoNote: true}); }  /* CAD-344：柱の本数は intPostList（間仕切りとの交点だけ） */
        if (rows.length){ let last = -1; C.rows.forEach((r, i) => { if (r.zoNote) last = i; }); if (last >= 0) C.rows.splice(last + 1, 0, ...rows); else C.rows.unshift({grp: "ご注意"}, ...rows); }
      }
    } catch(e){}

  /* --- 後段：旧 blk30（別名 c0）--- 筋交い（壁量）の行を、最後の zoNote の直後へ */
    try {
      if (S.mode === "zo" && (S.tr === "suji" || S.tr === "menzai") && C && Array.isArray(C.rows) && !C.rows.some(r => r.sjNote)){
        const w = sujiWall(), n = S.tr === "menzai" ? w.n : (S.sujiN ?? w.n);
        const base = `${w.two ? "2階建の1階" : "平屋"}・${roofNm410()}屋根・${S.gaiheki === "nuri" ? "塗り壁" : S.gaiheki === "metal" ? "金属サイディング" : "サイディング等"} ${w.coef}cm/㎡ × 床面積${fmt(w.area, 1)}㎡ ＝ 必要壁量${fmt(w.req)}cm（縦・横それぞれ・2025年の新基準）`;
        const windT = w.wind ? `。風の力（見付面積×${+S.windC || 50}）の方が大きいので 横${fmt(w.rx)}・縦${fmt(w.ry)}cmで計算` : "";
        const colT = w.col120 ? "　⚠ 2階建の1階・瓦＋塗り壁は、1階の柱（杉）は120角が目安です（ヒノキ等の強い材なら105角でも可の場合あり）" : "";
        const tail = windT + (w.menzai ? ` → 面材（${mz1189().n}・倍率${mzBai1189()}）で 横${fmt(w.hx)}・縦${fmt(w.hy)}cm${n > 0 ? `、足りない分は筋交い${n}本（横${w.nx}・縦${w.ny}）` : "で足ります"}（余裕1.2倍）` : ` → 筋交い${n}本${S.sujiN == null ? "（余裕1.2倍）" : "（手で入れた本数）"}`);
        const row = {name: w.menzai ? "耐力面材＋筋交い（壁量）" : "筋交い（壁量）", spec: base + (S.solar ? "・太陽光パネルあり" : "") + tail, qty: "", cost: 0, note: (w.q && w.q.x && w.q.y ? `四分割法 横${w.q.x.ok ? "OK" : "NG"}・縦${w.q.y.ok ? "OK" : "NG"}（耐力壁図）` : "簡易計算") + colT + (() => { try { const NV = nValue406(); return (NV.unplaced > 0 ? `　⚠ 筋交いを置ける壁が${NV.unplaced}本分足りません。たすき掛けか耐力面材にしてください` : "") + (NV.over > 0 ? `　⚠ 金物の強さが足りない柱が${NV.over}か所あります（N値5.6超・構造計算が必要）` : "") + (NV.n ? `　柱頭・柱脚の金物はN値計算（耐力壁図の配置から）` : ""); } catch(e){ return ""; } })(), sjNote: true, zoNote: true};
        let last = -1; C.rows.forEach((r, i) => { if (r.zoNote) last = i; });
        if (last >= 0) C.rows.splice(last + 1, 0, row); else C.rows.unshift({grp: "ご注意"}, row);
      }
    } catch(e){}
  try { kana884(C); } catch(e){}
  return C;
}
/* CAD-884（翔伍 12/2「見積の金物代は一式でいい」「使いそうなものと数量予測して」）：
   釘・ビス・金物の行を1行「金物代（釘・ビス・金物）一式」にまとめる。金額は、使いそうな物と数量を予測して足した合計（内訳は小さく残す）。
   ・ケミカルアンカー（土台と基礎の緊結）はお客さんに説明する所なので、まとめずに残す。通気金物・笠木は材料なので残す。
   ・ボードのビスは、ピッチ150で1枚ごとに打つ本数を数え、箱で何箱いるか（CAD-1179）。床・壁の合板は、N50の釘が無い時だけ 枚数×30本（3.8×41）。 */
function kana884(C){
  if (!C || !Array.isArray(C.rows)) return;
  const RX = /釘|ビス|ステープル|タッカー|ピン/, NO = /金物|ボルト|アンカー|緊結|プレート/;   /* 翔伍「金物代は釘とかビス、タッカー関係」。構造の金物（筋交い金物・ホールダウン等）はまとめない */
  const hit = [], keep = [];
  let first = -1;
  C.rows.forEach((r, i) => { if (!r.grp && r.name && RX.test(r.name) && !NO.test(r.name) && !r.kana884){ if (first < 0) first = keep.length; hit.push(r); } else keep.push(r); });
  const per = (re, def) => { const it = PR.items.find(x => x.cat === "ビス" && re.test(x.name || "")); return it ? unitP(it) : def; };
  const sheets = re => C.rows.filter(r => !r.grp && r.name && re.test(r.name) && !RX.test(r.name)).reduce((a, r) => { const m = String(r.qty || "").match(/([\d,]+)\s*枚/); return a + (m ? +m[1].replace(/,/g, "") : 0); }, 0);
  const add = [];
  /* CAD-1179（翔伍 12/16「ビスピッチは150で、家全体でビスが何本いって、箱買いするなら何箱いるか」）：
     前は「ボード1枚×25本」の目安。ボード1枚ごとに、実際に打つ本数で数える（ピッチ S.bisP・なければ150）：
     壁＝幅910を柱・間柱（455）の3列 ×（長さ÷ピッチ＋1）／天井＝野縁（303）と直交して張る：野縁を渡る列（長さ÷303＋1）×（幅÷ピッチ＋1）＋長い辺の継ぎ目（受けの木を入れて150ピッチ）の残り。
     箱は単価表の「ロール連結ビス 3.8×28」の入り数（なければ2000本）で、何箱いるか。金額は箱で買った値段 */
  { const PIT = +S.bisP > 0 ? +S.bisP : 150, BR = C.rows.filter(r => !r.grp && r.name && /ボード|ケイカル/.test(r.name) && !RX.test(r.name) && !/合板/.test(r.name));
    let nb = 0, n = 0;
    BR.forEach(r => { const m = String(r.qty || "").match(/([\d,]+)\s*枚/); if (!m) return; const k = +m[1].replace(/,/g, ""), f = r.fix || {}, nm = r.name + " " + (r.spec || "");
      const LN = {6: 1820, 8: 2420, 9: 2730, 10: 3030}, mm = nm.match(/3×(\d+)/), L = +f.len > 0 ? +f.len : (mm && LN[mm[1]]) || 1820, W = +f.w > 0 ? +f.w : (/メーター/.test(nm) ? 1000 : 910);
      const nob = Math.floor(L / 303) + 1, one = /天井/.test(nm) ? nob * (Math.ceil(W / PIT) + 1) + 2 * Math.max(0, Math.ceil(L / PIT) + 1 - nob) : (Math.floor(W / 455) + 1) * (Math.ceil(L / PIT) + 1);   /* 天井：野縁の上（303ごと）に150ピッチ＋長い辺の継ぎ目は受けの木に150ピッチ（翔伍 12/16） */
      nb += k; n += k * one; });
    if (n > 0){ const bx = PR.items.find(x => x.cat === "ビス" && /3\.8×28/.test(x.name || "")), q = bx && +bx.qty > 1 ? +bx.qty : 2000, boxes = Math.ceil(n / q), bp = bx ? +bx.price || 0 : 0;
      add.push({name: "ボード用ビス 3.8×28（ピッチ" + PIT + "・ボード" + fmt(nb) + "枚）", qty: n, unit: "本＝" + boxes + "箱（" + fmt(q) + "本入り）", cost: bp ? boxes * bp : Math.round(n * per(/3\.8×28/, 1.2))}); } }
  if (!hit.some(r => /N50/.test(r.name))){ const ng = sheets(/合板/); if (ng > 0){ const n = ng * 30, u = per(/3\.8×41/, 1.75); add.push({name: "合板用ビス 3.8×41", qty: n, cost: Math.round(n * u)}); } }
  /* CAD-1181（翔伍 12/16）：仕様で「入れる」を選んだ時だけ。
     ① 窓・ドアの角の鉄板（ボード・クロスの割れ防止）：窓＝4つの角に2枚ずつ（1か所8枚）、ドア＝上の2つの角に2枚ずつ（4枚）。間仕切りは両面、外壁は内側だけ
     ② 省令準耐火：天井のボードの継ぎ目に鋼板 0.4×90（住宅金融支援機構の仕様。当て木30×38の代わり）。長さ＝天井のボードの枚数×1.82m（長い辺の継ぎ目） */
  let warn1181 = null; const putWarn1181 = () => { if (!warn1181) return; const gi = C.rows.findIndex(r => r.grp && /ご注意/.test(r.grp)); if (gi >= 0) C.rows.splice(gi + 1, 0, warn1181); else C.rows.unshift({grp: "ご注意"}, warn1181); };   /* 一覧を差し替えた後に入れる */
  const box1183 = (re, n, df) => { const it = PR.items.find(x => re.test(x.name || "")) || df; if (!it) return { cost: 0, t: "" };   /* 単価表に無い時（前からの人）は df＝奥地建産の値段 */ const q = +it.qty > 1 ? +it.qty : 1, b = Math.ceil(n / q); return { cost: q > 1 ? b * (+it.price || 0) : n * (+it.price || 0), t: q > 1 ? "＝" + b + "箱（" + q + "本入り）" : "" }; };   /* CAD-1183：箱で買う値段 */
  if (S.kado1181){ let nk = 0, nw = 0, nd = 0; const FL = Array.isArray(S.fl) && S.fl.length ? S.fl.map((f, i) => i === (S.fi || 0) ? (S.sashes || []) : ((f && f.snap && f.snap.sashes) || [])) : [S.sashes || []];
    FL.forEach(L => L.forEach(q => { if (!q || !q.host) return; const win = /窓|サッシ|FIX|ＦＩＸ/.test(String(q.cat || "") + String(q.name || "")), faces = q.host.t === "p" ? 2 : 1; nk += (win ? 8 : 4) * faces; if (win) nw++; else nd++; }));
    if (nk > 0){ const B = box1183(/クラックガード I型/, nk, { qty: 50, price: 8600 }); add.push({name: "クラックガード I型（開口部の角の鉄板・割れ防止・窓" + nw + "か所×8・ドア" + nd + "か所×4・間仕切りは両面）", qty: nk, unit: "枚" + B.t, cost: B.cost}); } }
  if (S.shorei1181){ const nF = +S.floors || 1, upF = r => { const m = String(r.name).match(/^(\d)階/); return !!m && +m[1] < nF; };   /* 目地の鋼板は「上に床がある天井」だけ（2階建の1階）。屋根の下の天井は不要 */
    const cs = C.rows.filter(r => !r.grp && r.name && /天井/.test(r.name) && /ボード/.test(r.name) && !RX.test(r.name) && upF(r)).reduce((a, r) => { const m = String(r.qty || "").match(/([\d,]+)\s*枚/); return a + (m ? +m[1].replace(/,/g, "") : 0); }, 0);
    if (cs > 0){ const m = Math.ceil(cs * 1.82), pc = Math.ceil(m / 1.815), B = box1183(/省令準耐火構造向けT型/, pc, { qty: 25, price: 19000 }); add.push({name: "クラックガード 省令準耐火T型 1815（天井目地の鋼板 0.4×90・上に床がある天井のボード" + fmt(cs) + "枚の継ぎ目 " + m + "m）", qty: pc, unit: "本" + B.t, cost: B.cost}); }
    const tW = (gbParse(S.gbW) || [])[1] || 0, g1186 = gbCf1186(1), tC = (gbParse(g1186) || [])[1] || 0, warn = [];
    if (!(tW >= 12)) warn.push("壁のボードが " + S.gbW + "。省令準耐火は 12.5 以上（または 9.5 の2枚張り）");
    if ((S.floors || 1) >= 2 && !/強化/.test(String(g1186))) warn.push("2階建の1階の天井（上に床がある所）は 強化石膏ボード 12.5 以上（または 9.5 の2枚張り）。今は " + g1186);
    else if (!(tC >= 12)) warn.push("1階の天井のボードが " + g1186 + "。省令準耐火は 12.5 以上（または 9.5 の2枚張り）");
    if (warn.length) warn1181 = {name: "⚠ 省令準耐火の仕様に足りない所", spec: warn.join("／"), qty: "", cost: 0, zoNote: true, shorei1181: true}; }
  { const sa = C.rows.filter(r => !r.grp && r.name && /透湿|防水シート|ルーフィング|防湿|断熱/.test(r.name)).reduce((a, r) => { const m = String(r.qty || "").match(/([\d,.]+)\s*㎡/); return a + (m ? +m[1].replace(/,/g, "") : 0); }, 0);
    if (sa > 0){ const n = Math.max(1, Math.ceil(sa / 50)); add.push({name: "タッカーの針（ステープル）", qty: n, unit: "箱", cost: n * 900}); } }   /* シート・断熱 50㎡に1箱（仮 900円） */
  if (!hit.length && !add.length){ putWarn1181(); return; }
  const sum0 = hit.reduce((a, r) => a + (r.cost || 0), 0), sumA = add.reduce((a, r) => a + r.cost, 0);
  const parts = hit.map(r => r.name + (r.qty ? " " + r.qty : "")).concat(add.map(r => r.name + " " + fmt(r.qty) + (r.unit || "本")));
  const row = {name: "金物代（釘・ビス・タッカー）", spec: "一式（" + parts.join("・") + "）", qty: "一式", cost: sum0 + sumA, kana884: true, avg: hit.some(r => r.avg)};
  if (first < 0) first = keep.length;
  keep.splice(first, 0, row);
  C.rows = keep; putWarn1181();
  if (sumA && typeof C.genka === "number"){ C.genka += sumA; if (typeof C.mitsu === "number") C.mitsu += sumA / (1 - (S.margin || 0) / 100); }
}
function calcFloor(extra){
const C = calc0(); if (extra){ Object.assign(C, extra.fields); C.rows = extra.rows; } S.shokei = S.shokei || {mode: "pct", v: 5};
  if (S.aisatsu > 0){ const w = workP("aisatsu"); C.rows.push({grp: "近隣挨拶"}); C.rows.push({name: "近隣挨拶（粗品）", spec: `${S.aisatsu}軒 × ${fmt(w.p)}円`, qty: "", cost: w.p * S.aisatsu, avg: w.avg, fix: {kind: "work", key: "aisatsu"}}); }
  { const K = S.kotsu || {}, km = +K.km || 0;
    if (km > 0){
      const d = Math.max(1, Math.round(+K.days || HB.__kouteiDays || 1)), nin = Math.max(1, +K.nin || 1), w = workP("kotsuKm"), np = workP("ninku");
      const min = Math.round(km / 40 * 60), cars = Math.max(1, +K.cars || 1);
      C.rows.push({grp: "交通費・移動"});
      C.rows.push({name: "交通費（車）", spec: `片道${fmt(km, 1)}km × 往復 × ${d}日${cars > 1 ? ` × ${cars}台` : ""} × ${fmt(w.p)}円`, qty: "", cost: km * 2 * d * cars * w.p, avg: w.avg, fix: {kind: "work", key: "kotsuKm"}});
      if (K.tesu !== false && min * 2 >= 30){
        const h = min * 2 / 60, nk = Math.round(h / 8 * d * nin * 10) / 10;
        C.rows.push({name: "移動の手間", spec: `往復 約${fmt(h, 1)}時間 × ${d}日 × ${nin}人 = ${fmt(nk, 1)}人工 × ${fmt(np.p)}円`, qty: "", cost: nk * np.p, avg: np.avg, fix: {kind: "kotsu"}});
      }
    }
  }
  try { if (window.DK1006) DK1006.rows(C); } catch(e){ console.error("CAD-1007", e); }
  try { if (window.RM1039) RM1039.rows(C); } catch(e){ console.error("CAD-1038", e); }   /* CAD-1038：撤去（ふさぐ）にした窓・ドア */   /* CAD-1007：断熱の場所（基礎・外張り・屋根・矢切）と気密 */
  try { if (window.TE1004) TE1004.rows(C); } catch(e){ console.error("CAD-1005", e); }   /* CAD-1005：耐力面材の枚数・階段のか所から手間（1日でどれだけ） */
  /* CAD-790：見積の画面で左にスワイプ→［外す］にした行（S.est790off。鍵＝見出し|品名）。金額を0にして見積書には出さない（hide）。見積の画面では「外し中」として残し、戻せる。
     諸経費（％）の計算より前に外すので、諸経費も合計もずれない */
  try { const OFF = (S.est790off && typeof S.est790off === "object") ? S.est790off : {}, BET = (S.betsu1000 && typeof S.betsu1000 === "object") ? S.betsu1000 : {}, GYO = (S.gyo1000 && typeof S.gyo1000 === "object") ? S.gyo1000 : {}; let src = "", any = false; const seen = {};
    C.rows.forEach(r => { if (r.grp != null && r.grp !== ""){ src = String(r.grp).replace(/^■\s*/, "").replace(/　(小計|原価).*$/, "").trim(); return; } if (!r.name) return; let k = src + "|" + r.name; seen[k] = (seen[k] || 0) + 1; if (seen[k] > 1) k += "#" + seen[k]; r.k790 = k; if (OFF[k]){ r.off790 = 1; r.cost790 = +r.cost || 0; r.cost = 0; r.hide = true; any = true; } else if (BET[k]){ r.betsu1000 = 1; r.cost1000 = +r.cost || 0; r.cost = 0; r.avg = false; r.miss = false; any = true; } else if (+GYO[k] > 0){ r.gyo1000 = +GYO[k]; r.cost1000 = +r.cost || 0; r.cost = +GYO[k]; r.avg = false; r.miss = false; r.qty = "一式"; r.spec = "業者さんの金額（この現場だけ）"; any = true; } });
    if (any) C.genka = C.rows.reduce((a, r) => a + (r.grp ? 0 : (r.cost || 0)), 0); } catch(e){ console.error("外した行", e); }
  try { if (typeof kozo478 === "function" && kozo478(C)) C.genka = C.rows.reduce((a, r) => a + (r.grp ? 0 : (r.cost || 0)), 0); } catch(e){ console.error("kozo478", e); }
  try { if (window.EL1109 && EL1109.put) EL1109.put(C); } catch(e){ console.warn("CAD-1109", e); }   /* CAD-1109：電気の配線の行（諸経費・利益の前に入れる） */
  try { if (window.KAN1140 && KAN1140.put) KAN1140.put(C); } catch(e){ console.warn("CAD-1141", e); }   /* CAD-1141：■ 間接照明（造作・LED・電源・取付） */
  const sk = S.shokei.mode === "pct" ? C.genka * S.shokei.v / 100 : S.shokei.v;
  if (sk > 0){ C.rows.push({grp: "諸経費"}); C.rows.push({name: "諸経費（現場管理費・交通費・駐車場など）", spec: S.shokei.mode === "pct" ? `工事費の${fmt(S.shokei.v, 1)}%` : "1式", qty: "", cost: sk, fix: {kind: "shokei"}}); }
  C.genka = C.rows.reduce((a, r) => a + (r.cost || 0), 0);
  const mM = S.margin, mE = S.marginEq ?? 15;
  C.mitsu = 0; C.genEq = 0;
  C.rows.forEach(r => { if (r.grp || !r.cost) return; const eq = isEq(r); r.mk = 1 / (1 - (eq ? mE : mM) / 100); if (eq) C.genEq += r.cost; C.mitsu += r.cost * r.mk; });
  // 応援大工：お客様の金額はそのまま、原価だけ下がる
  let T = 0; C.rows.forEach(r => { if (r.nin391 != null){ T += r.nin391; return; } if (/^大工手間/.test(r.name)){ const m = String(r.spec).match(/([\d.]+)人工/); if (m) T += +m[1]; } });   /* CAD-391：基本の行は換算人工（nin391）で数える */
  const H = Math.min(S.ouenN || 0, T), wN = workP("ninku").p, wO = workP("ouen").p, diff = H * (wN - wO);
  C.ouen = {T, H, diff, wN, wO};
  C.genkaReal = C.genka - diff;
  return C;
}
// 図に置いた浴室・トイレから、設備（ユニットバス・トイレ）を見積に自動で入れる（増築・新築。手で足した分は引く）
// CAD-198: 洗面台の立つ床が「床の範囲」の記録で仕上げを指定済みかどうか（その床は記録側で払う）
function floorRecAt198(o){ return (S.tatami || []).some(r => r && r.fk && o.x > r.x0 && o.x < r.x1 && o.y > r.y0 && o.y < r.y1); }
function calc0(...a){
  const added = [], lent43 = [];
  try {
    /* CAD-1043：見積の「設備」に手で足したトイレ・キッチンなどがある時も、図面・立体のその物で選んだ商品（cat705）を使う（計算の間だけ貸す。前から順に） */
    try { const EQK43 = {kitchen: "kitchen", wc: "toilet", bath: "ub", senmen: "senmen", tearai: "tearai"};
      Object.keys(EQK43).forEach(tk => { const T = (S.tenken || []).filter(o => o.k === tk); let j = 0; (S.extras || []).filter(e => e.k === EQK43[tk] && !e.auto).forEach(e => { const o = T[j]; j += Math.max(1, Math.round(e.n || 1)); if (!e.cat705 && o && o.cat705 && o.cat705.teika > 0){ e.cat705 = o.cat705; lent43.push(e); } }); }); } catch(e){}
    if (S.mode === "zo"){
      const zs = k => (S.zones || []).filter(z => z.k === k), exN = k => (S.extras || []).filter(e => e.k === k).reduce((s, e) => s + Math.max(1, Math.round(e.n || 1)), 0);
      const mk = (ek, over) => { const e = {k: ek, auto: true}; EXT[ek].f.forEach(([f, , , v]) => e[f] = v); Object.assign(e, JSON.parse(JSON.stringify(EXT[ek].d)), over); S.extras = S.extras || []; S.extras.push(e); added.push(e); };
      const in43 = (o, z) => o.x > Math.min(z.x0, z.x1) && o.x < Math.max(z.x0, z.x1) && o.y > Math.min(z.y0, z.y1) && o.y < Math.max(z.y0, z.y1);   /* CAD-1043：立体・図面の物で選んだ商品（cat705）を、その部屋の「図から」の設備へ */
      zs("ub").slice(exN("ub")).forEach(z => { const w = Math.abs(z.x1 - z.x0), h = Math.abs(z.y1 - z.y0), lo = Math.min(w, h), hi = Math.max(w, h), tb = (S.tenken || []).filter(o => o.k === "bath" && o.cat705 && o.cat705.teika > 0 && in43(o, z))[0]; mk("ub", Object.assign({n: 1, tear: false, size: lo < 1500 ? "1216" : hi >= 2000 ? "1620" : "1616"}, tb ? {cat705: tb.cat705} : {})); });
      const nt = zs("toilet").length - exN("toilet"); if (nt > 0){ const wc43 = (S.tenken || []).filter(o => o.k === "wc").slice(exN("toilet"), exN("toilet") + nt).filter(o => o.cat705 && o.cat705.teika > 0); wc43.forEach(o => mk("toilet", {n: 1, nw: true, cf: false, cross: false, acc: false, cat705: o.cat705})); if (nt > wc43.length) mk("toilet", {n: nt - wc43.length, nw: true, cf: false, cross: false, acc: false}); }
    } else {
      /* CAD-1121（翔伍 12/15「ユニットバスの詳細設定できないやん」）：リフォームでも、立体・図面の浴室・トイレで商品を選んだら、手で足した設備が無い分を見積に入れる。
         設備の中身はリフォームの「取替え」の標準（今の物の撤去・設備・電気・枠など）＋選んだ商品の定価×掛率。手で足した設備がある時は、前から順にその設備へ商品を貸す（CAD-1043） */
      const exN = k => (S.extras || []).filter(e => e.k === k).reduce((s2, e) => s2 + Math.max(1, Math.round(e.n || 1)), 0);
      const mkR = (ek, over) => { const e = {k: ek, auto: true}; EXT[ek].f.forEach(([f, , , v]) => e[f] = v); Object.assign(e, JSON.parse(JSON.stringify(EXT[ek].d)), over); S.extras = S.extras || []; S.extras.push(e); added.push(e); };
      (S.tenken || []).filter(o => o.k === "bath" && o.state !== "remove" && o.cat705 && o.cat705.teika > 0).slice(exN("ub")).forEach(o => mkR("ub", {n: 1, size: o.ubSize || "1616", cat705: o.cat705}));
      (S.tenken || []).filter(o => o.k === "wc" && o.state !== "remove" && o.cat705 && o.cat705.teika > 0).slice(exN("toilet")).forEach(o => mkR("toilet", {n: 1, cat705: o.cat705}));
    }
    (() => {
      const mkE = (ek, over) => { const e = {k: ek, auto: true}; EXT[ek].f.forEach(([f, , , v]) => e[f] = v); Object.assign(e, JSON.parse(JSON.stringify(EXT[ek].d)), over); S.extras = S.extras || []; S.extras.push(e); added.push(e); };
      const nw = S.mode === "zo", man = k => (S.extras || []).filter(e => e.k === k && !e.auto).reduce((s, e) => s + Math.max(1, Math.round(e.n || 1)), 0);
      (S.tenken || []).filter(o => o.k === "kitchen").slice(man("kitchen")).forEach(o => mkE("kitchen", Object.assign({n: 1, w: o.w, tear: !nw, floor: false, kf: o.kf || ""}, o.kf ? {panel: false, kbase: false} : {}, o.cat705 ? {cat705: o.cat705} : {})));   /* CAD-931：図面のキッチンで選んだ商品 */   /* CAD-929：形（対面・アイランド） */
      (S.tenken || []).filter(o => o.k === "tearai").slice(man("tearai")).forEach(o => mkE("tearai", Object.assign({n: 1}, o.cat705 ? {cat705: o.cat705} : {})));   /* CAD-1043：選んだ商品 */
      (S.tenken || []).filter(o => o.k === "senmen").slice(man("senmen")).forEach(o => mkE("senmen", Object.assign({n: 1, size: o.w < 700 ? "600" : "750", tear: !nw, cf: !nw && !floorRecAt198(o), tx: o.x, ty: o.y}, o.cat705 ? {cat705: o.cat705} : {})));   // CAD-198: 床が記録で指定済みの部屋では床CF張替えの既定を付けない（記録側で払うため。tx/ty は見積側で部屋を特定するため）
    })();
    return calc00(...a);
  } finally { added.forEach(e => { const i = S.extras.indexOf(e); if (i >= 0) S.extras.splice(i, 1); }); lent43.forEach(e => { delete e.cat705; }); }
}

