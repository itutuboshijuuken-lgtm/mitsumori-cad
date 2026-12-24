
const $ = id => document.getElementById(id);
const fmt = (v, d = 0) => { if (!isFinite(v)) return "—"; const r = Math.round(v * 10 ** d) / 10 ** d; const [i, f] = String(r).split("."); return i.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (f ? "." + f : ""); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function evalExpr(s){
  s = String(s).replace(/[，,\s]/g, "").replace(/[０-９．]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
    .replace(/[×＊]/g, "*").replace(/[÷／]/g, "/").replace(/[−ー－]/g, "-").replace(/＋/g, "+");
  s = s.replace(/[+\-*/]+$/, "");
  if (!s || !/^-?[\d.]+([+\-*/][\d.]+)*$/.test(s)) return NaN;
  const toks = s.match(/^-?[\d.]+|[+\-*/]|[\d.]+/g), vals = [], ops = [];
  toks.forEach(t => /^[+\-*/]$/.test(t) ? ops.push(t) : vals.push(parseFloat(t)));
  const v2 = [vals[0]], o2 = [];
  ops.forEach((o, i) => { const b = vals[i + 1]; if (o === "*") v2[v2.length - 1] *= b; else if (o === "/") v2[v2.length - 1] /= b; else { o2.push(o); v2.push(b); } });
  let r = v2[0]; o2.forEach((o, i) => { r = o === "+" ? r + v2[i + 1] : r - v2[i + 1]; });
  return isFinite(r) ? r : NaN;
}
function toast(t){ document.querySelectorAll(".toast").forEach(d0 => d0.remove()); const d = document.createElement("div"); d.className = "toast"; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 1800); }   /* CAD-258：トーストは同じ位置に出るため、重ねず常に1つだけにする */

/* ---------- 状態 ---------- */
const DEF = { edges: null, house: -1, ch: 2400, dfl: 40, fuko: 100, kiso: 400, keta: 180, hari: 180, moya: 105, tsuka: 105, roof: "kata", k: 2, muneStep: 600, geya: [], shokei: {mode: "pct", v: 5}, startD: "", high: "auto", ridge: "x", noki: 450, keraba: 300, colP: 1820, modul: "910", hariP: 1820, moyaP: 910, taruP: 455, genba: "",
  kisoNew: true, floor: "wood", tr: "menzai", suji: "kata", sujiN: null, gbW: "石膏ボード 12.5", gbC: "石膏ボード 9.5", cloth: true, precut: false,
  sp: { dodai: "ヒノキ", obiki: "ヒノキ", hashira: "ヒノキ", mabashira: "スギ", suji: "スギ", keta: "米松", hari: "米松", tsuka: "米松", moya: "米松", taruki: "米松", hafu: "スギ", sumigi: "米松", yukabari: "米松", tenjo: "スギ" },
  /* 動的キー（段階1・状態の1か所化）：従来は DEF に無く、実行中に S へ後付けされていた38キー。由来の大半は blk2（例外：askedRooms は blk33、hgAri・hgDan・hgShita は blk14、roofW は blk28）。
     初期値は全て undefined に統一する（JSON.stringify で落ちるため保存される形は変わらない）。[] や {} 等の具体的な初期値は入れない：DEF の配列・オブジェクトが参照共有され、破壊的変更が DEF 側へ漏れる危険があるため（design-notes 追記）。 */
  addr: undefined, askedRooms: undefined, custTx: undefined, daicho: undefined, fi: undefined, fl: undefined, frontMode: undefined, fx: undefined,
  gaiDir: undefined, gaiFace: undefined, gaiGable: undefined, gaiMid: undefined, gaiMode: undefined,
  hgAri: undefined, hgDan: undefined, hgShita: undefined, /* blk14 由来。書き込みは blk14 の seg が汎用キー経由で行う */
  kotsu: undefined, kou: undefined, lights: undefined, north: undefined, ouenN: undefined, pdf: undefined,
  rfCeilMat: undefined, rfCur: undefined, rfWallMat: undefined, roofW: undefined,
  roomFin: undefined, roomNames: undefined, roomPt: undefined, roomRecs: undefined, roomView: undefined,
  tare: undefined, tatami: undefined, tenken: undefined, tfr: undefined, trSend: undefined, tsuboWant: undefined, zones: undefined,
  sashes: [], bisou: true, margin: 30, marginEq: 15, parts2D: [], aisatsu: 0, ninkuN: null, shobun: 0, rot: 0, floors: 1, ch2: 2400, dosa: 240, gaiheki: "siding", mode: "rf", flType: "floorFin", flColor: "light", danF: true, danW: true, danC: true, danFT: 0, danWT: 0, danCT: 0, danFMat: "xps", dan266: false, danNew266: false, flSync270: false, extras: [], rfFloor: "fin", rfWall: "cloth", rfCeil: "cloth", rfCeilCur: "board", rfFloorBaseT: 12, lamiT: 5.5, rfMawari: false, tenjoSec: 36, ceilFrame: "wood", ceilFirst: "ceil", mabaSec: "45x105", mabaKata: "all", joistSec: "45", floorKoho: "goushou", underMat: "gohan", kPanelG: "std", parapet: false, paraH: 1350, noWall: -1, wallLines: [], ceilKata: (() => { try { return localStorage.getItem("gosei-ceilkata-v1") || "tante"; } catch(e){ return "tante"; } })() };
let S;
const LSg = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch(e){ return null; } };
const LSs = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch(e){ return false; } };
/* ---------- クラウド保存（自分だけが見られる場所） ---------- */
let CL = null, clBusy = false, clTimer = 0, clLast = LSg("zochiku-cloud-v1") || {at: 0, upd: {}};
function schedCloud(){ if (!CL) return; clearTimeout(clTimer); clTimer = setTimeout(() => cloudSync(), 5000); }
async function cloudSync(){
  if (!CL) return false; if (clBusy){ schedCloud(); return false; } clBusy = true; clearTimeout(clTimer);
  try {
    for (const e of PJ.list){
      if (clLast.upd[e.id] === e.upd) continue;
      const js = localStorage.getItem("zochiku-p-" + e.id); if (!js || js.length > 240000) continue;
      await CL.doc("pj_" + e.id).set({name: e.name || "", upd: e.upd || 0, mode: e.mode || "", data: js}); clLast.upd[e.id] = e.upd;
    }
    const pr = localStorage.getItem("zochiku-price-v1") || "";
    let cix = null; try { const ix = await CL.doc("index").get(); if (ix.exists) cix = ix.data() || null; } catch(e){ return false; }
    let clist = [], cdel = []; try { clist = JSON.parse((cix && cix.list) || "[]"); } catch(e){} try { cdel = JSON.parse((cix && cix.del) || "[]"); } catch(e){}
    const del = new Set([...(LSg("zochiku-del-v1") || []), ...cdel]);
    const blank = id => { const v = LSg("zochiku-p-" + id) || {}; return !v.edges && !v.genba && !(v.extras || []).length && !v.daicho; };
    const map = new Map(); clist.forEach(c => { if (c && c.id) map.set(c.id, c); });
    PJ.list.forEach(e => { if (blank(e.id) && clist.length && !map.has(e.id)) return; const c = map.get(e.id); if (!c || (e.upd || 0) >= (c.upd || 0)) map.set(e.id, {id: e.id, name: e.name, upd: e.upd, mode: e.mode}); });
    const merged = [...map.values()].filter(c => !del.has(c.id));
    await CL.doc("index").set({list: JSON.stringify(merged), del: JSON.stringify([...del].slice(-500)), price: pr.length < 240000 ? pr : ((cix && cix.price) || ""), last: LSg("cad873-last") || (cix && cix.last) || null, at: Date.now()});   /* CAD-873：前回の現場・画面 */
    clLast.at = Date.now(); LSs("zochiku-cloud-v1", clLast); return true;
  } catch(e){ return false; } finally { clBusy = false; }
}
async function cloudRestore(silent){
  if (!CL) return;
  let ix; try { ix = await CL.doc("index").get(); } catch(e){ if (!silent) toast("クラウドに繋がりませんでした"); return; }
  if (!ix.exists){ if (!silent) toast("クラウドにまだ保存がありません"); return; }
  const d = ix.data() || {}; let list = []; try { list = JSON.parse(d.list || "[]"); } catch(e){}
  let dl = []; try { dl = JSON.parse(d.del || "[]"); } catch(e){} const delS = new Set([...(LSg("zochiku-del-v1") || []), ...dl]); list = list.filter(c => c && c.id && !delS.has(c.id));
  let n = 0;
  const e0 = PJ.list.length === 1 ? (LSg("zochiku-p-" + PJ.list[0].id) || {}) : null, fresh = e0 && !e0.edges && !e0.genba && !(e0.extras || []).length;
  for (const c of list){
    const loc = PJ.list.find(x => x.id === c.id);
    if (loc && (loc.upd || 0) >= (c.upd || 0)) continue;
    let doc; try { doc = await CL.doc("pj_" + c.id).get(); } catch(e){ continue; }
    if (!doc.exists) continue; const v = doc.data();
    try { localStorage.setItem("zochiku-p-" + c.id, v.data); } catch(e){ continue; }
    if (loc) Object.assign(loc, {name: v.name, upd: v.upd, mode: v.mode}); else PJ.list.push({id: c.id, name: v.name, upd: v.upd, mode: v.mode});
    clLast.upd[c.id] = v.upd; n++;
  }
  if (n && fresh && list.length){ const old = PJ.list[0].id; if (!list.some(c => c.id === old)){ PJ.list = PJ.list.filter(x => x.id !== old); try { localStorage.removeItem("zochiku-p-" + old); } catch(e){} } PJ.cur = PJ.list.slice().sort((a, b2) => (b2.upd || 0) - (a.upd || 0))[0].id; }
  LSs("zochiku-projects-v1", PJ); LSs("zochiku-cloud-v1", clLast);
  if (n && PJ.list.some(x => x.id === PJ.cur)) loadProject(PJ.cur);
  const putPrice = () => { try { PR = JSON.parse(d.price); localStorage.setItem("zochiku-price-v1", d.price); } catch(e){} };
  if (d.price){ if (silent){ let lp873 = null, cp873 = null; try { lp873 = JSON.parse(localStorage.getItem("zochiku-price-v1") || "null"); } catch(e){} try { cp873 = JSON.parse(d.price); } catch(e){} if (!lp873 || (cp873 && (cp873.upd || 0) > (lp873.upd || 0))){ putPrice(); try { apply873(); apply874(); apply876(); apply877(); apply878(); apply879(); apply880(); if (typeof drawPrice === "function") drawPrice(); } catch(e){} } }   /* CAD-873：クラウドの方が新しい時も戻す */ else setTimeout(() => askOK("単価表もクラウドに保存した内容に戻しますか？\n（この端末の単価表は上書きされます）", "戻す", () => { putPrice(); toast("単価表も戻しました"); }), 400); }
  if (silent){ if (n){ toast(`${n}件の現場をクラウドから戻しました`); go(S.mode === "pt" ? 4 : S.edges ? 2 : 1); } try { window.__cl873 = d.last || null; } catch(e){} return; }   /* CAD-873：戻した現場に合う画面へ（前は step のまま＝最初の新築の画面に戻っていた）。前回の画面は d.last から CAD873 が開く */
  toast(n ? `${n}件の現場をクラウドから戻しました` : "この端末の方が新しいので、戻す現場はありませんでした");
  projectSheet(); go(step);
}
(async () => { try {
  if (!window.claude || !window.claude.use) return;
  const [db, us] = await Promise.all([window.claude.use("db"), window.claude.use("user")]); if (!db || !us) return;
  const uid = await us.id(); if (!uid) return;
  CL = db.collection("data/users/" + uid); try { await cloudRestore(true); } catch(e){} cloudSync();
} catch(e){} })();
let PJ = LSg("zochiku-projects-v1");
if (!PJ || !PJ.list || !PJ.list.length){
  const old = LSg("zochiku-v1") || {}, id = "p" + Date.now().toString(36);
  PJ = {cur: id, list: [{id, name: old.genba || "現場1", upd: Date.now()}]};
  LSs("zochiku-p-" + id, old); LSs("zochiku-projects-v1", PJ);
}
/* ---------- CAD-90：練習済みの印が消えていても、現場があれば初回扱いにしない ----------
   練習完了は localStorage の gosei-nbtut-done-v2 だけに残るが、現場データは
   クラウドから戻るため、端末側の保存領域がリセットされると「現場はあるのに
   練習未完了」になり、初回ゲート（CAD-7）と自動開始（CAD-33）に引っかかる。
   そこで、印が無くても中身のある現場が1件でもあれば、使い込んだ端末とみなして
   印を付け直す。本当の初回は現場が無い（自動で作られる空白の現場だけ）ので、
   ゲートと自動開始は今まで通り効く。中身の判定は cloudRestore の blank と同じ。 */
try {
  if (!localStorage.getItem("gosei-nbtut-done-v2")){
    const experienced = (PJ.list || []).some(e => { const v = LSg("zochiku-p-" + e.id) || {}; return !(!v.edges && !v.genba && !(v.extras || []).length && !v.daicho); });
    if (experienced) localStorage.setItem("gosei-nbtut-done-v2", "1");
  }
} catch(e){}
/* ---------- CAD-142：壁の間引きと建具 host の付け替え ----------
   10cmに満たない切れ端の壁を消す時、建具の host（壁の番号参照）を付け替える。
   付け替えないと番号がずれて建具が別の壁に付く（検査1110 指摘9・実測済み）。
   付け替え先が無い建具は、間違った壁に付けず、配置だけを外して
   （host=null・drawn=false）建具自体は残す（安全側）。 */
function thinParts142(){
  if (!Array.isArray(S.parts2D)) return;
  const keepIdx142 = [], kept142 = [];
  S.parts2D.forEach((q, i) => { if (Math.hypot(q.x2 - q.x1, q.y2 - q.y1) >= 100){ keepIdx142[i] = kept142.length; kept142.push(q); } });
  if (kept142.length === S.parts2D.length) return;
  S.parts2D = kept142;
  (S.sashes || []).forEach(sa => {
    if (sa.host && sa.host.t === "p"){
      const ni142 = keepIdx142[sa.host.i];
      if (ni142 == null){ sa.host = null; sa.drawn = false; }
      else if (ni142 !== sa.host.i) sa.host = {t: "p", i: ni142};
    }
  });
}
function loadProject(id){
  /* ===== 段階1・周辺一本化：loadProject（旧連鎖 blk17 → 本体 を畳み込み） ===== 本体の文面は無変更で、後段は末尾に置く。 */
  const d = LSg("zochiku-p-" + id) || {};
  S = Object.assign({}, DEF, d); S.sp = Object.assign({}, DEF.sp, S.sp || {}); S.sashes = S.sashes || []; S.extras = S.extras || []; S.geya = S.geya || [];
  /* CAD-203: DEF の具象配列（parts2D・wallLines・geya・sashes・extras）を参照共有のままにしない。
     共有したままだと、新規現場で間仕切りを足す push が DEF 自体を汚し、次の新規現場に前の間仕切りが残る（本人の実機指摘）。 */
  ["parts2D", "wallLines", "geya", "sashes", "extras"].forEach(k203 => { if (Array.isArray(S[k203])) S[k203] = S[k203].slice(); });
  /* CAD-270: 230より前の保存では、間取りで階を足しても見積の2階建て判定（S.floors）が連動しておらず、
     開いただけでは不足した見積のまま残った（直すには屋根画面で「2階建」を1回押す必要があった）。
     270より前の保存（flSync270 が無い）だけ、読み込み時に1回だけ CAD-230 と同じ連動を効かせる。
     対象は zo で階の図面が2つ以上あるのに floors が 2 でない物だけ。平屋・rf・pt・連動済みには触らない。
     逆向き（図面が1階だけなのに floors=2）は、屋根画面で自分で選んだ総2階と見分けがつかないため触らない。
     フラグは S に入れておくだけで、読み込み中は保存しない（次の通常の保存で一緒に残る）。 */
  if (!S.flSync270){
    S.flSync270 = true;
    if (S.mode === "zo" && Array.isArray(S.fl) && S.fl.length >= 2 && S.floors !== 2) S.floors = 2;
  }
  thinParts142();   // 10cmに満たない切れ端の壁は消す（建具の host も付け替える）
  /* CAD-447：写真取り込み（CAD-439〜446）が全サッシに wall: 0 を入れていた保存データの救済。
     描いた建具の wall は、付いている壁（host）から決まるのが通常経路の決まり
     （外周ならその辺番号・間仕切りなら -1）。host と食い違う物だけ host から直す。
     手で置いた建具は元から一致しているため触らない（ハーネスで手描きの保存データ
     3軒の食い違い0件を確認済み）。階のスナップショット内のサッシも同じ直しをする。 */
  try {
    const fixWall447 = list447 => { (list447 || []).forEach(sa447 => { if (!sa447 || !sa447.drawn || !sa447.host) return; const exp447 = sa447.host.t === "e" && typeof sa447.host.i === "number" ? sa447.host.i : sa447.host.t === "p" ? -1 : null; if (exp447 !== null && sa447.wall !== exp447) sa447.wall = exp447; }); };
    fixWall447(S.sashes);
    (S.fl || []).forEach(f447 => { if (f447 && f447.snap) fixWall447(f447.snap.sashes); });
  } catch(e){}
  PJ.cur = id; LSs("zochiku-projects-v1", PJ);
  /* --- 後段（旧 blk17）：旧「シートフロア」をフローリング（複合）に読み替える。fixFlSheet は blk17 が window に置く全局関数のため直接呼ぶ。
     この直後の読み込み時呼び出し loadProject(PJ.cur) は blk17 評価前で、元の連鎖でも後段は無かったため、定義済みの時だけ呼んで段階を再現する（統合 go の blk17 前段と同じ扱い） --- */
  if (typeof fixFlSheet === "function") fixFlSheet();
  /* --- CAD-187 A（段階2・手順0で統合）：種別不明ゾーンの掃除（cleanZones187）。
     187 では末尾ブロックの loadProject ラッパーが、本体（この後段込み）の後に呼んでいた。
     ただし 187 のラッパーは起動時の読み込み時呼び出し（この直後）には付いておらず、
     起動直後の掃除は末尾ブロックの即時呼び出しが担っていた。その段階を再現するため、
     印 HB.__czReady187（blk84 の末尾で立てる）が有る時だけ呼ぶ --- */
  if (HB.__czReady187) cleanZones187();
  if (window.wcKaiwake1212) wcKaiwake1212();   /* CAD-1212：壁・天井の商品を階ごとに分ける（前の保存） */
  try { [S].concat((S.fl || []).map(g => g && g.snap)).forEach(q => { if (q) (q.sashes || []).forEach(sashYobi1215); }); } catch(e){}   /* CAD-1215：前に大きさだけ変えて、呼び名が古いままの窓を直す */
}
loadProject(PJ.cur);
/* ---------- CAD-142：保存の失敗を見える形に ----------
   save() が保存APIの失敗（容量満杯など）を捨てていたため、失敗しても無言で、
   開き直すと変更が消えた（検査1110 指摘2・実測済み）。失敗したら、次に保存が
   成功するまで消えない帯を出す。 */
let __saveNgEl142 = null;
function saveNg142(bad){
  try {
    if (bad){
      if (!__saveNgEl142 || !__saveNgEl142.isConnected){
        const d = document.createElement("div");
        d.id = "saveNg142";
        d.textContent = "保存できていません。バックアップを取ってください";
        d.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:200000;background:#C62828;color:#fff;font-size:15px;font-weight:800;text-align:center;padding:10px 8px;box-shadow:0 2px 8px rgba(0,0,0,.3)";
        document.body.appendChild(d);
        __saveNgEl142 = d;
      }
      __saveNgEl142.style.display = "block";
    } else if (__saveNgEl142){ __saveNgEl142.style.display = "none"; }
  } catch(e){}
}
function save(){
  /* ===== 段階1・心臓部一本化：save（旧連鎖 blk66 → blk14 → blk02内ラッパー → 本体 を畳み込み） =====
     実行順は元の連鎖通り：旧 blk14 前段（S.fx の demo 重複除去）→ 旧 blk02 内ラッパー前段（snap5All）→ 本体 → 旧 blk66 後段（markSeen138）。本体の戻り値は元々 undefined で、全ラッパーがそれをそのまま伝播していたため、統合後も戻り値なしで一致する。
     markSeen138 は blk66 の IIFE 局所関数のため HB 経由で呼ぶ：blk66 の旧ラッパー位置で HB.__markSeen138 として登録する（window ミラーの94種には含めない HB 内部専用の口）。「まだ無ければ呼ばない」形にしてあるため、blk66 読み込み前の呼び出し（元の連鎖でも後段は無かった）でも従来通りになる。なお読み込み時に走る save() 呼び出しは全パーツを通じて無い事を事前調査で確認済み（呼び出しは全て関数・ハンドラ・非同期完了の中）。
     動的ペア（blk03 の playDemo・blk35 の startNbTut/endTut の「空実装に潰して復元」）は、どちらも入場時にその時点の save を捕捉する形のため、統合済み save をそのまま捕捉・復元できる。ペア側は無変更。 */
  /* --- 前段：旧 blk14（別名 sv）--- 室内図の「壁の一部を剥がす」：同じ面に重ねない（あとから置いた方を残す） */
  try {
    const F = S.fx || [], keep = [];
    for (let i = F.length - 1; i >= 0; i--){
      const f = F[i]; if (f.k !== "demo"){ keep.unshift(f); continue; }
      const ov = keep.some(g => g.k === "demo" && g.w === f.w && (g.sd || 0) === (f.sd || 0) && f.u < g.u + g.len && g.u < f.u + f.len && (f.z || 0) < (g.z || 0) + g.hgt && (g.z || 0) < (f.z || 0) + f.hgt);
      if (!ov) keep.unshift(f);
    }
    if (keep.length !== F.length){ S.fx = keep; try { toast("重なっていたので置き換えました"); } catch(e){} }
  } catch(e){}
  /* --- 前段：旧 blk02 内ラッパー（別名 sv）--- */
  snap5All();
  /* --- 本体（旧 blk02 本体そのまま） --- */
  const okA142 = LSs("zochiku-p-" + PJ.cur, S);
  const e = PJ.list.find(x => x.id === PJ.cur); if (e){ e.name = S.genba || e.name || "名前なし"; e.upd = Date.now(); e.mode = S.mode; }
  const okB142 = LSs("zochiku-projects-v1", PJ);
  saveNg142(!(okA142 && okB142));
  schedCloud();
  /* --- 後段：旧 blk66（別名 _save138）--- */
  if (HB.__markSeen138) HB.__markSeen138();
  try { if (HB.__est776Tick) HB.__est776Tick(); } catch(e){}   /* CAD-778：見積の行ごとの「変わった時刻」（新しく足した順・前回からの変化） */
}
let step = S.mode === "pt" ? 4 : S.edges ? 2 : 1;

/* ===== CAD-1208（Fable 12/23。Opus の点検「階高が場所ごとに4通り：階段 2,640／矩計図・柱 2,780／歩く立体 2,850／骨組みの画面 2,920」）=====
   階の高さ（1階の床〜2階の床）は、ここ1か所で出す。
   階の高さ＝1階の天井高＋ふところ＋胴差のせい＋2階の床の厚み40
   （矩計図 A-03・立面図・柱の長さ roof() の Lc／Hd・通し柱の長さと同じ決まり。2,400＋100＋240＋40＝2,780）
   階段（段数・蹴上げ・図・見積・加工図）・歩く立体・家の骨組みの画面・外の工事は、みんなここを見る。自分で「天井高＋胴差」を足さない。
   階段に手で入れた階高（o.kh）がある時は、今まで通りその数字が先。 */
function kaidaka1208(){
  var s = (typeof S !== "undefined" && S) ? S : {}, ch = +s.ch || 2400;
  /* 2階を見ている時・ほかの階を読み込んでいる途中の S.ch は1階の天井高とは限らないので、本当の1階（KOZO.pure）から */
  try { var p1 = (window.KOZO && KOZO.pure) ? KOZO.pure(1) : null; if (p1 && +p1.ch > 0) ch = +p1.ch; else if (!window.KOZO && Array.isArray(s.fl) && s.fl.length > 1 && (s.fi || 0) > 0 && s.fl[0] && s.fl[0].snap && +s.fl[0].snap.ch > 0) ch = +s.fl[0].snap.ch; } catch(e){}
  var fk = +s.fuko; if (!(fk >= 0)) fk = 100;
  return Math.round(ch + fk + (+s.dosa || 240) + 40);
}

