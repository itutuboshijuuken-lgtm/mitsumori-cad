/* ---------- 階（1階・2階…）の切り替え。いま開いている階のデータは、これまでと同じ場所に入れ、ほかの階は別に保管する ---------- */
const FLOOR_KEYS = ["edges", "po", "house", "ch", "parts2D", "sashes", "tatami", "tenken", "fx", "lights", "zones", "extras", "roomNames", "roomFin", "roomRecs", "roomPt", "rot", "rfFloor", "rfWall", "rfCeil", "rfWallMat", "rfSakanBase", "rfCeilMat", "flType", "tfr", "tare", "rfCur", "rfCeilCur", "rfFloorBaseT", "lamiT", "rfMawari", "tenjoSec", "ceilKata", "ceilFrame", "mabaSec", "mabaKata", "joistSec", "floorKoho", "underMat", "kPanelG", "parapet", "paraH", "noWall", "wallLines", "gk"];
const flClone = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
function flEnsure(){ if (!Array.isArray(S.fl) || !S.fl.length){ S.fl = [{name: "1階", snap: null}]; S.fi = 0; } if (typeof S.fi !== "number" || S.fi < 0 || S.fi >= S.fl.length) S.fi = 0; }
function flSnap(){ const o = {}; FLOOR_KEYS.forEach(k => { if (S[k] !== undefined) o[k] = flClone(S[k]); }); return o; }
function flLoad(o){
  /* ===== 段階1・周辺一本化：flLoad（旧連鎖 blk17 → 本体 を畳み込み） ===== 本体の文面は無変更で、後段は末尾に置く。 */
  FLOOR_KEYS.forEach(k => { if (o && o[k] !== undefined) S[k] = flClone(o[k]); else delete S[k]; }); if (!S.sashes) S.sashes = []; if (!S.extras) S.extras = []; ["rfFloor", "rfWall", "rfCeil"].forEach(k => { if (S[k] === undefined) S[k] = (typeof DEF !== "undefined" && DEF[k] !== undefined) ? DEF[k] : "none"; }); if (!S.rfWallMat) S.rfWallMat = "cloth"; if (!S.rfCeilMat) S.rfCeilMat = "cloth"; try { if (S.edges) solve(); } catch(e){}
  /* --- 後段（旧 blk17）：loadProject と同じ fixFlSheet。blk17 評価前の呼び出しでは段が無かった元の姿に合わせ、定義済みの時だけ呼ぶ --- */
  if (typeof fixFlSheet === "function") fixFlSheet();
  try { if (typeof snapFloorsToWalls1077 === "function") snapFloorsToWalls1077(); } catch(e){ console.warn("CAD-1077 flLoad", e); }   /* CAD-1077：見積で階ごとに読む時も、壁の芯までの帯に古い床を残さない */
  /* CAD-1209（見回りの網 Mk が見つけた）：階の控えを一時に読む時（階ごとの見積・図面。見積は calc1F が「1階を見ている形」に差し替えて数える）も、
     その階を開いて描いた時と同じ「床の範囲の整え」を掛ける（壁で区切る・壁の芯に合わせる・見えていない床を消す・同じ部屋の同じ仕上げをまとめる）。
     前は、整えが「開いて描いた階」だけに掛かっていて、古い形で保存した階は、一度開くまで床の㎡が少し違った（確認の家：階を切り替えて戻すと見積が +1,169円）。
     ・控えそのものは書き換えない（S に読んだ写しだけ整える）。同じ中身は覚えておいて、2回目からは整えずに済ます（TIDY1209）。
     ・知らせ（見えていない床を消した・コンセントを寄せた）は出さない。本当に階を切り替える時（flSwitch）はここを通さず、今まで通り描く時の整えが知らせる */
  try {
    if (!window.__flReal1209 && Array.isArray(S.tatami) && S.tatami.length && S.edges && typeof mergeFloorsInRoom587 === "function"){
      const TD = window.__TIDY1209 || (window.__TIDY1209 = new Map()), key = JSON.stringify([S.tatami, S.edges, S.parts2D || null, S.house == null ? null : S.house, S.sashes || null]);
      const hit = TD.get(key);
      if (hit !== undefined){ if (hit !== null) S.tatami = JSON.parse(hit); }
      else {
        const b1209 = JSON.stringify(S.tatami);
        try { if (typeof splitFloorsAtWalls587 === "function") splitFloorsAtWalls587(); } catch(e){}
        try { if (typeof snapFloorsToWalls1077 === "function") snapFloorsToWalls1077(); } catch(e){}
        try { if (typeof hiddenFloors1108 === "function") hiddenFloors1108(); } catch(e){}
        try { mergeFloorsInRoom587(); } catch(e){}
        const a1209 = JSON.stringify(S.tatami);
        if (TD.size > 40) TD.clear();
        TD.set(key, a1209 === b1209 ? null : a1209);
        if (a1209 !== b1209) TD.set(JSON.stringify([S.tatami, S.edges, S.parts2D || null, S.house == null ? null : S.house, S.sashes || null]), null);   /* 整えた後の形は、もう整えなくてよい */
      }
    }
  } catch(e){ console.warn("CAD-1209 flLoad", e); }
}
/* CAD-1107（翔伍 12/14「見積即答CADのところを題名消して、リフォーム、新築、増築ってわかりやすく表示したほうがいい」）：
   上の題は「見積即答CAD（1階）」をやめて、今の現場の種類を出す。新築＝増築の印（母屋の辺 S.house）が無い zo、増築＝有る zo（アプリの今の決まりと同じ）。
   色でも分ける（新築＝青・リフォーム＝茶・増築＝緑）。種類を変えた時（メニューの切り替え・描く時の母屋の指定）も、すぐ題が変わるように見回る */
function mode1107(){ try { return S.mode === "rf" ? ["rf", "リフォーム"] : S.mode === "pt" ? ["pt", "部分工事"] : (typeof S.house === "number" && S.house >= 0) ? ["zo", "増築"] : ["new", "新築"]; } catch(e){ return ["new", "新築"]; } }
function title1107(h){ const m = mode1107(); try { document.querySelectorAll("[data-ttl1107]").forEach(e => { const t = m[1] + "　" + e.dataset.ttl1107; if (e.textContent !== t) e.textContent = t; }); } catch(e){}   /* CAD-1109：見積・仕様の画面の題も */
  h = h || document.querySelector("header.top h1"); if (!h) return; if (h.textContent !== m[1]) h.textContent = m[1]; if (h.dataset.md1107 !== m[0]) h.dataset.md1107 = m[0]; }
(function(){ try { const c = document.createElement("style"); c.textContent = 'html body header.top h1[data-md1107="new"]{color:#1D4E9E!important}html body header.top h1[data-md1107="rf"]{color:#A34A0B!important}html body header.top h1[data-md1107="zo"]{color:#1F7A44!important}html body header.top h1[data-md1107="pt"]{color:#4B5563!important}'; document.head.appendChild(c); } catch(e){} setInterval(function(){ try { title1107(); } catch(e){} }, 700); })();
function flTitle(){
  const h = document.querySelector("header.top h1"); if (!h) return; if (!flTitle.base) flTitle.base = h.textContent;
  flEnsure(); title1107(h);   /* CAD-1107：題は現場の種類（階は［1F］［2F］で分かる） */
  const b = $("flBtn"); if (b) b.textContent = String(S.fl[S.fi].name || "").replace(/^(\d+)階$/, "$1F");   /* CAD-472：絵ではなく「1F」の文字 */
}
function flSwitch(i){
  HB.__tap25=null;HB.__cands=[];closePlaceActions24();
  flEnsure(); if (i === S.fi || !S.fl[i]) return;
  { const st = (S.zones || []).filter(z => z.k === "stair"); S.fl.forEach((f, k) => { if (k !== S.fi && f.snap) f.snap.zones = (f.snap.zones || []).filter(z => z.k !== "stair").concat(flClone(st)); }); }   // 階段は、どの階でも同じ位置にそろえる
  S.fl[S.fi].snap = flSnap(); const snap = S.fl[i].snap; S.fi = i; window.__flReal1209 = true; try { flLoad(snap); } finally { window.__flReal1209 = false; } S.fl[i].snap = null;   /* CAD-1209：本当の切り替えは、描く時の整え（知らせ付き）に任せる */
  undoStack.length = 0; redoStack.length = 0; sel = null; try { enclReset(); } catch(e){}
  save(); go(step); flTitle(); toast(S.fl[i].name + "に切り替えました");
}
function flAdd(){
  flEnsure(); const cur = flSnap(), snap = {};
  ["edges", "po", "house", "ch", "rot"].forEach(k => { if (cur[k] !== undefined) snap[k] = flClone(cur[k]); });
  snap.zones = (cur.zones || []).filter(z => z.k === "stair").map(flClone);
  Object.assign(snap, {rfFloor: "none", rfWall: "none", rfCeil: "none", rfWallMat: "cloth", rfCeilMat: "cloth"}); if (cur.flType) snap.flType = cur.flType;   // 新しい階は、「工事なし」から始める
  S.fl.push({name: (S.fl.length + 1) + "階", snap}); if (S.mode === "zo" && S.floors !== 2) S.floors = 2;   // CAD-230: 階を足したら、見積の2階建て判定（S.floors）も合わせる（階段・2階分が見積から落ちる不具合の修正）
  flSwitch(S.fl.length - 1);
}
function flDel(){
  flEnsure(); if (S.fl.length < 2) return; const old = S.fi, to = old > 0 ? old - 1 : 1;
  flSwitch(to); S.fl.splice(old, 1); S.fi = to > old ? to - 1 : to; S.fl.forEach((f, k) => { f.name = (k + 1) + "階"; });
  if (S.mode === "zo" && S.fl.length < 2 && S.floors !== 1) S.floors = 1;   // CAD-230: 1階だけに戻ったら、2階建て判定も平屋に戻す
  save(); go(step); flTitle(); toast("階を削除しました");
}
function flSheet(){
  flEnsure();
  $("mbox").innerHTML = `<h3>階の切り替え</h3><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0">${S.fl.map((f, i) => `<button type="button" class="btn sub" data-fi="${i}" aria-pressed="${i === S.fi}" style="min-height:46px;font-size:16px">${f.name}</button>`).join("")}</div>
  <button class="btn sub" id="flAddBtn" type="button" style="width:100%;margin-top:6px">＋ 階を足す（外周と階段を、この階からコピー）</button>
  <button class="btn sub" id="oh477Btn" type="button" style="width:100%;margin-top:6px">この階の外周を変える（2階のはね出し・玄関の引っ込みなど）</button>
  ${S.fl.length > 1 ? `<button class="btn sub" id="flDelBtn" type="button" style="width:100%;margin-top:6px;color:#C62828">この階（${S.fl[S.fi].name}）を消す</button>` : ""}
  <p class="hint" style="margin-top:8px">階ごとに、図面・部屋・仕様が別になります。見積は、すべての階を合算して出ます（階ごとの小計も出ます）。</p>
  <div class="row" style="margin-top:10px"><button class="btn pri" id="flOk" type="button">閉じる</button></div>`;
  $("mbox").querySelectorAll("[data-fi]").forEach(b => b.onclick = () => { $("modal").hidden = true; flSwitch(+b.dataset.fi); });
  $("flAddBtn").onclick = () => { $("modal").hidden = true; flAdd(); };
  if ($("oh477Btn")) $("oh477Btn").onclick = () => { $("modal").hidden = true; try { HB.__oh477ui(); } catch(e){ toast("開けませんでした"); } };
  if ($("flDelBtn")) $("flDelBtn").onclick = () => { $("modal").hidden = true; askOK(`${S.fl[S.fi].name}の図面を削除しますか？\n元に戻せません。`, "削除する", flDel); };
  $("flOk").onclick = () => { $("modal").hidden = true; };
  $("modal").hidden = false;
}
$("flBtn").addEventListener("click", flSheet);
try { flTitle(); } catch(e){}
function undoRestore(u){ const d = JSON.parse(u); if (Array.isArray(d.of) && Array.isArray(S.fl)) d.of.forEach((fx, i) => { const f = S.fl[i]; if (Array.isArray(fx) && f && f.snap && i !== (S.fi || 0)) f.snap.fx = fx; });   /* CAD-1153：ほかの階の S.fx（吹き抜けの壁の写し）も戻す */ if (d.tr) S.tare = d.tr; S.parts2D = d.p; S.sashes = d.s; if (d.t) S.tatami = d.t; if (d.k) S.tenken = d.k; if (d.f) S.fx = d.f; if (d.e){ S.edges = d.e; S.house = d.h; solve(); } if ("nw" in d) S.noWall = d.nw; if (d.wl) S.wallLines = d.wl; if (d.l) S.lights = d.l; if (d.z) S.zones = d.z; if (d.x) S.extras = (S.extras || []).filter(e => !e.zid).concat(d.x); if (d.rm) S.rm1039 = d.rm; if ("so" in d){ S.extras = (S.extras || []).filter(e => !e.soto1091).concat(d.so ? d.so.x : []); if (d.so) S.soto1091 = d.so.o; else delete S.soto1091; }   /* CAD-1091：外の工事も戻す */ if (d.kn) S.kan1140 = d.kn;   /* CAD-1141：間接照明も戻す */ save(); drawPlan(); try { if (window.RITTAI && RITTAI.isOpen && RITTAI.isOpen() && RITTAI.kan) RITTAI.kan.refresh(); } catch(e){} }
function undoUi(){ if ($("undoBtn")) $("undoBtn").disabled = !undoStack.length; if ($("redoBtn")) $("redoBtn").disabled = !redoStack.length; }
$("undoBtn").addEventListener("click", () => { const u = undoStack.pop(); if (!u) return; redoStack.push(undoSnap()); undoRestore(u); undoUi(); toast("1つ戻しました"); });
$("redoBtn").addEventListener("click", () => { const u = redoStack.pop(); if (!u) return; undoStack.push(undoSnap()); undoRestore(u); undoUi(); toast("1つ進めました"); });
function placeOpening(ty, pt){
  const nh = nearestHost(pt); if (!nh){ toast("壁の線の近くをタップしてください"); return false; }
  /* CAD-175: 距離判定は画面px基準（25px）。測れない環境では従来の 900mm。 */
  const px175 = wallTapPx175(pt, nh.h, nh.t);
  if (px175 != null ? px175 > 25 : nh.d > 900){ toast("壁の線の近くをタップしてください"); return false; }
  if (hgRemHost(nh.h)){ toast("撤去する壁には置けません"); return false; }
  const ORD = ["腰窓", "小窓", "掃き出し", "FIX"];
  const x = (HB.__pickSash && TYPE_CATS[ty](HB.__pickSash)) ? HB.__pickSash : SASH.filter(q => TYPE_CATS[ty](q)).sort((a, b) => ty === "win" ? ORD.indexOf(a.cat) - ORD.indexOf(b.cat) : 0)[0];
  pushUndo();
  const L = nh.L, pos = Math.max(0, Math.min(L - x.w, Math.round((nh.t * L - x.w / 2) / 5) * 5));
  S.sashes.push({cat: x.cat, name: x.name, w: x.w, h: x.h, wall: nh.h.t === "e" ? nh.h.i : -1, n: 1, price: 0, drawn: true, host: nh.h, pos, flip: (nh.h.t === "e" && /玄関|勝手口/.test(x.cat) && !/引/.test(x.name || "")) ? 1 : 0});
  try { var s752 = S.sashes[S.sashes.length - 1]; s752._o752 = 1; s752._f752 = +s752.flip || 0; } catch(e){}   /* CAD-752：取り込み・手で置く時も、おすすめの向き（少し後で） */
  save(); sel = {t: "o", i: S.sashes.length - 1}; flashAt = Date.now(); drawPlan();
}
function placePart(pt){
  const b = bbox(); pushUndo();
  // 近い方の壁と直角に、壁から壁まで
  const dl = pt[0] - b.x0, dr = b.x1 - pt[0], du = pt[1] - b.y0, dd = b.y1 - pt[1];
  const vert = Math.min(du, dd) > Math.min(dl, dr);
  const r5 = v => Math.round(v / 5) * 5;
  let q = vert ? {x1: r5(pt[0]), y1: b.y0, x2: r5(pt[0]), y2: b.y1} : {x1: b.x0, y1: r5(pt[1]), x2: b.x1, y2: r5(pt[1])};
  q = snapPart(vert ? [[q.x1, pt[1] - 10], [q.x1, pt[1] + 10]] : [[pt[0] - 10, q.y1], [pt[0] + 10, q.y1]]);
  if (vert){ q.y1 = extendTo(q, true, -1); q.y2 = extendTo(q, true, 1); } else { q.x1 = extendTo(q, false, -1); q.x2 = extendTo(q, false, 1); }
  const fq148 = clipSeg148(q); if (!fq148) return; q.x1 = fq148.x1; q.y1 = fq148.y1; q.x2 = fq148.x2; q.y2 = fq148.y2;
  q.isNew = false; S.parts2D = S.parts2D || []; S.parts2D.push(q); sel = {t: "p", i: S.parts2D.length - 1}; flashAt = Date.now(); save(); drawPlan();
}
// 間仕切りを、ぶつかる壁・間仕切りまで伸ばす
function extendTo(q, vert, dir){
  const p = pts(), segs = p.map((a, i) => [a, p[(i + 1) % p.length]]).concat((S.parts2D || []).filter(z => z !== q).map(z => [[z.x1, z.y1], [z.x2, z.y2]]));
  const b = bbox();
  if (vert){ const x = q.x1, y0 = (q.y1 + q.y2) / 2; let best = dir < 0 ? b.y0 : b.y1;
    segs.forEach(([a, c]) => { if (Math.abs(a[1] - c[1]) < 1 && x >= Math.min(a[0], c[0]) - 1 && x <= Math.max(a[0], c[0]) + 1){ const y = a[1]; if (dir < 0 && y < y0 - 1 && y > best) best = y; if (dir > 0 && y > y0 + 1 && y < best) best = y; } }); return best; }
  const y = q.y1, x0 = (q.x1 + q.x2) / 2; let best = dir < 0 ? b.x0 : b.x1;
  segs.forEach(([a, c]) => { if (Math.abs(a[0] - c[0]) < 1 && y >= Math.min(a[1], c[1]) - 1 && y <= Math.max(a[1], c[1]) + 1){ const x = a[0]; if (dir < 0 && x < x0 - 1 && x > best) best = x; if (dir > 0 && x > x0 + 1 && x < best) best = x; } }); return best;
}
$("plan").addEventListener("pointerup", e => {
  if (!tool || tapCancel || moved || pinch) return;
  e.preventDefault(); HB.__justPlaced = Date.now();
  const pt = toMM(planPt(e)), t0 = tool; tool = null; drawToolsUI();
  if (t0 === "part") placePart(pt); else if (placeOpening(t0, pt) === false){ tool = t0; drawToolsUI(); }
});
$("plan").addEventListener("pointermove", e => { if (!drawMode || !pInk) return; const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; for (const ce of evs){ const q = planPt(ce), l = pInk[pInk.length - 1]; if (Math.hypot(q[0] - l[0], q[1] - l[1]) > 2) pInk.push(q); } if (!HB.__pInkPend){ HB.__pInkPend = true; requestAnimationFrame(() => { HB.__pInkPend = false; const g = document.getElementById("planInk"); if (g && pInk){ let pl = g.querySelector("polyline"); if (!pl){ g.innerHTML = "<polyline/>"; pl = g.querySelector("polyline"); } if (pl) pl.setAttribute("points", pInk.map(v => v.join(",")).join(" ")); } }); } });
function inkEnd(){
  if (!pInk || pinch) { pInk = null; return; } const st = pInk; pInk = null;
  const g = document.getElementById("planInk"); if (g) g.innerHTML = "";
  if (st.length < 4) return;
  let len = 0; for (let i = 1; i < st.length; i++) len += Math.hypot(st[i][0] - st[i - 1][0], st[i][1] - st[i - 1][1]);
  const ch = Math.hypot(st[st.length - 1][0] - st[0][0], st[st.length - 1][1] - st[0][1]);
  if (len < 15) return;
  const sp = rdp(st, 5); let flips = 0, prev = 0;
  for (let i = 1; i < sp.length - 1; i++){ const a = sp[i - 1], b = sp[i], c = sp[i + 1], cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); const sg = Math.sign(cr); if (sg && prev && sg !== prev) flips++; if (sg) prev = sg; }
  const mm = st.map(toMM), mid = mm[Math.floor(mm.length / 2)], A = mm[0], Z = mm[mm.length - 1], c0 = [(A[0] + Z[0]) / 2, (A[1] + Z[1]) / 2];
  let guess;
  if (sp.length >= 5 && flips >= 2) guess = "closet";
  else if (ch > 0 && (len / ch > 1.2 || (() => { const a0 = st[0], z0 = st[st.length - 1]; let m = 0; st.forEach(q => { const d = Math.abs((z0[0] - a0[0]) * (a0[1] - q[1]) - (a0[0] - q[0]) * (z0[1] - a0[1])) / ch; if (d > m) m = d; }); return m / ch > 0.12; })())) guess = "door";
  else { const nh = nearestHost(c0); guess = nh && nh.h.t === "e" && nh.d < 250 ? "win" : "part"; }
  drawSheet({guess, mm, c0, mid, lenMM: len / HB.__planT.s});
}
$("plan").addEventListener("pointerup", inkEnd); $("plan").addEventListener("pointercancel", inkEnd);
// 尺モジュールで統一：227.5（1間の8分の1）の倍数に合わせる。455の倍数（910・1820・2730・3640…）が近ければそちらを優先
/* CAD-957（翔伍 12/07「新築はメーターモジュールと尺モジュールの切り替えを」）：MOD は仕様のモジュール（S.modul）で決まる。
   尺＝227.5（半間455・1間910）、メーター＝250（500・1000）。なぞる時のそろえ・坪数から四角・通り芯・柱の間隔（MOD を使う所）が一緒に切り替わる */
try { Object.defineProperty(window, "MOD", { configurable: true, get: function(){ try { return (typeof S !== "undefined" && S && S.modul === "1000") ? 250 : 227.5; } catch(e){ return 227.5; } } }); } catch(e){ window.MOD = 227.5; }
function kenL957(n){ return MOD === 250 ? n + "m" : ken(n); }   /* 坪数から四角の形の名前（尺＝○間、メーター＝○m） */
function gLen(len){ const H = MOD * 2, a = Math.round(len / H) * H; if (a >= H && Math.abs(len - a) <= 120) return a; return Math.max(MOD, Math.round(len / MOD) * MOD); }   /* CAD-957：半間（455／500） */
function gSnap(v, o){ return o + Math.round((v - o) / MOD) * MOD; }
function snapPart(mm){
  const xs = mm.map(q => q[0]), ys = mm.map(q => q[1]), b = bbox(), dx = Math.max(...xs) - Math.min(...xs), dy = Math.max(...ys) - Math.min(...ys);
  const r5 = v => Math.round(v / 5) * 5;
  let q;
  if (dx >= dy){ const y = gSnap(ys.reduce((a, v) => a + v, 0) / ys.length, b.y0); q = {x1: Math.max(b.x0, Math.min(...xs)), y1: y, x2: Math.min(b.x1, Math.max(...xs)), y2: y}; }
  else { const x = gSnap(xs.reduce((a, v) => a + v, 0) / xs.length, b.x0); q = {x1: x, y1: Math.max(b.y0, Math.min(...ys)), x2: x, y2: Math.min(b.y1, Math.max(...ys))}; }
  // 端を近くの壁・間仕切りに吸い付ける
  const snap = (pt, horiz) => { let best = null; const p = pts(); const cands = p.map((a, i) => [a, p[(i + 1) % p.length]]).concat((S.parts2D || []).map(z => [[z.x1, z.y1], [z.x2, z.y2]]));
    cands.forEach(([a, c]) => { const vert = Math.abs(a[0] - c[0]) < 1, hor = Math.abs(a[1] - c[1]) < 1;
      if (horiz && vert && pt[1] >= Math.min(a[1], c[1]) - 1 && pt[1] <= Math.max(a[1], c[1]) + 1){ const d = Math.abs(pt[0] - a[0]); if (d < 450 && (!best || d < best.d)) best = {d, v: a[0]}; }
      if (!horiz && hor && pt[0] >= Math.min(a[0], c[0]) - 1 && pt[0] <= Math.max(a[0], c[0]) + 1){ const d = Math.abs(pt[1] - a[1]); if (d < 450 && (!best || d < best.d)) best = {d, v: a[1]}; } });
    return best ? best.v : null; };
  if (q.y1 === q.y2){ const s1 = snap([q.x1, q.y1], true), s2 = snap([q.x2, q.y1], true); q.x1 = s1 != null ? s1 : Math.max(b.x0, gSnap(q.x1, b.x0)); q.x2 = s2 != null ? s2 : Math.min(b.x1, gSnap(q.x2, b.x0)); }
  else { const s1 = snap([q.x1, q.y1], false), s2 = snap([q.x1, q.y2], false); q.y1 = s1 != null ? s1 : Math.max(b.y0, gSnap(q.y1, b.y0)); q.y2 = s2 != null ? s2 : Math.min(b.y1, gSnap(q.y2, b.y0)); }
  return q;
}
// 建具・窓の選び方：①種類 → ②形・枠 → ③大きさ（規格から、または寸法を入れる）
const KINDS = [["door", "ドア"], ["hiki", "引き戸"], ["closet", "クローゼット"], ["win", "窓"], ["ext", "玄関・勝手口"]];
const WIN_CATS = ["掃き出し", "腰窓", "小窓", "FIX"];
const kindOf = sa => sa.cat === "開口" ? "open" : sa.cat === "シャッター" ? "shut" : sa.cat === "クローゼット" ? "closet" : /玄関|勝手口/.test(sa.cat) ? "ext" : sa.cat === "室内ドア" ? (/引/.test(sa.name) ? "hiki" : "door") : "win";
function pickInit(sa){ const k = sa ? kindOf(sa) : "door"; return {kind: k, form: sa && sa.cat === "室内ドア" && /引違い/.test(sa.name) ? "chigai" : "kata", frame: sa && (sa.frame === "outset" || sa.frame === "casing") ? sa.frame : "fixed", wcat: sa && WIN_CATS.includes(sa.cat) ? sa.cat : "腰窓", drive: sa && sa.cat === "シャッター" ? sa.name : "手動"}; }
function pickList(p){
  const L = SASH.map((x, j) => [x, j]);
  if (p.kind === "door") return L.filter(([x]) => x.cat === "室内ドア" && x.name === "片開き");
  if (p.kind === "hiki") return L.filter(([x]) => x.cat === "室内ドア" && x.name === (p.form === "chigai" ? "引違い戸" : "片引き戸"));
  if (p.kind === "closet") return L.filter(([x]) => x.cat === "クローゼット");
  if (p.kind === "shut") return L.filter(([x]) => x.cat === "シャッター" && x.name === p.drive);
  if (p.kind === "open") return L.filter(([x]) => x.cat === "開口");
  if (p.kind === "ext") return L.filter(([x]) => /玄関|勝手口/.test(x.cat));
  return L.filter(([x]) => x.cat === p.wcat);
}
function pickBase(p){ const l = pickList(p); return l.length ? l[0][0] : {cat: "室内ドア", name: "片開き", w: 780, h: 2033}; }
const pkRow = (arr, cur, attr) => `<div class="seg" style="margin-top:6px">${arr.map(([k, n]) => `<button type="button" data-${attr}="${k}" aria-pressed="${cur === k}">${n}</button>`).join("")}</div>`;
function pickerHtml(p, withPart){
const TG = ["door", "hiki", "closet"], inTg = TG.includes(p.kind);
const top = (withPart ? [["part", "間仕切り", p.kind === "part"]] : []).concat([[inTg ? p.kind : "door", "建具枠", inTg], ["win", "窓", p.kind === "win"], ["ext", "玄関・勝手口", p.kind === "ext"], ["shut", "シャッター", p.kind === "shut"], ["open", "開口（建具なし）", p.kind === "open"]]);
let h = `<div class="sub2">① 種類</div><div class="chips">${top.map(([k, n, on]) => `<button data-pk="${k}" aria-pressed="${on}" type="button">${n}</button>`).join("")}</div>`;
if (inTg) h += `<div class="sub2" style="margin-top:8px">建具の種類（ドア・引き戸・クローゼット）</div><div class="chips">${KINDS.filter(([k]) => TG.includes(k)).map(([k, n]) => `<button data-pk="${k}" aria-pressed="${p.kind === k}" type="button">${n}</button>`).join("")}</div>`;
  if (p.kind === "part") return h;
  if (p.kind === "hiki") h += `<div class="sub2" style="margin-top:8px">② 形と枠</div>` + pkRow([["kata", "片引き"], ["chigai", "引違い"]], p.form, "pf") + pkRow([["fixed", "固定枠"], ["casing", "ケーシング枠"], ["outset", "アウトセット"]], p.frame, "pr") + `<p style="margin:4px 2px 0;font-size:11.5px;color:var(--sub);line-height:1.45">固定枠＝枠が見える収まり。ケーシング枠＝枠と壁の境目に額縁が付く収まり。アウトセット＝壁の外側に戸を取り付ける形です</p>`;
  else if (p.kind === "door") h += `<div class="sub2" style="margin-top:8px">② 枠</div>` + pkRow([["fixed", "固定枠"], ["casing", "ケーシング枠"]], p.frame === "casing" ? "casing" : "fixed", "pr") + `<p style="margin:4px 2px 0;font-size:11.5px;color:var(--sub);line-height:1.45">固定枠＝枠が見える収まり。ケーシング枠＝枠と壁の境目に額縁が付く収まりです</p>`;
  else if (p.kind === "win") h += `<div class="sub2" style="margin-top:8px">② 窓の種類</div>` + pkRow(WIN_CATS.map(c => [c, c]), p.wcat, "pw") + `<p style="margin:4px 2px 0;font-size:11.5px;color:var(--sub);line-height:1.45">FIX＝開かない窓（はめ殺し）です</p>`;
  else if (p.kind === "shut") h += `<div class="sub2" style="margin-top:8px">② 駆動</div>` + pkRow([["手動", "手動"], ["電動", "電動"], ["オーバースライダー", "オーバースライダー"]], p.drive, "pd");
  h += `<div class="sub2" style="margin-top:8px">③ 大きさ</div>${["door", "hiki", "closet", "ext", "win"].includes(p.kind) ? `<p class="hint" style="margin:4px 2px 0">寸法は枠外寸法です（窓と同じ物差し）</p>` : ""}<div style="display:grid;gap:6px;margin-top:4px">${pickList(p).map(([x, j]) => `<button class="set" data-sz="${j}" type="button"><span style="display:flex;gap:8px;align-items:center">${sashIcon(x.cat, x.name)}<span>${x.cat === "室内ドア" ? x.name + (p.frame === "outset" && p.kind === "hiki" ? "（アウトセット）" : p.frame === "casing" ? "（ケーシング枠）" : "") : x.cat + " " + x.name}<small>${x.w}×${x.h}</small></span></span><b>選ぶ</b></button>`).join("")}<button class="set" data-szc="1" type="button"><span>寸法を入れる<small>幅と高さを数字で</small></span><b>入力</b></button></div>`;
  return h;
}
// 選んだ結果を返す（x: 規格の行、または寸法）
function pickerBind(p, rerender, onPick){
  const mb = $("mbox");
  mb.querySelectorAll("[data-pk]").forEach(b => b.onclick = () => { p.kind = b.dataset.pk; if (p.kind !== "hiki" && p.frame === "outset") p.frame = "fixed"; if (p.kind === "win" || p.kind === "ext") p.frame = "fixed"; rerender(); });
  mb.querySelectorAll("[data-pf]").forEach(b => b.onclick = () => { p.form = b.dataset.pf; rerender(); });
  mb.querySelectorAll("[data-pr]").forEach(b => b.onclick = () => { p.frame = b.dataset.pr; rerender(); });
  mb.querySelectorAll("[data-pw]").forEach(b => b.onclick = () => { p.wcat = b.dataset.pw; rerender(); });
  mb.querySelectorAll("[data-pd]").forEach(b => b.onclick = () => { p.drive = b.dataset.pd; rerender(); });
  mb.querySelectorAll("[data-sz]").forEach(b => b.onclick = () => { const x = SASH[+b.dataset.sz]; onPick({cat: x.cat, name: x.name, w: x.w, h: x.h, frame: (p.kind === "hiki" || ((p.kind === "door" || p.kind === "closet") && p.frame === "casing")) ? p.frame : "fixed"}); });
  mb.querySelectorAll("[data-szc]").forEach(b => b.onclick = () => {
    const base = pickBase(p); $("modal").hidden = true;
    openPad({title: ["door", "hiki", "closet", "ext", "win"].includes(p.kind) ? "幅（枠外・W）" : "幅（W）", unit: "mm", value: base.w, done: w => { if (!w){ rerender(); return; }
      openPad({title: ["door", "hiki", "closet", "ext", "win"].includes(p.kind) ? "高さ（枠外・H）" : "高さ（H）", unit: "mm", value: base.h, done: hh => { if (!hh){ rerender(); return; } onPick({cat: base.cat, name: base.name, w: Math.round(w), h: Math.round(hh), frame: (p.kind === "hiki" || ((p.kind === "door" || p.kind === "closet") && p.frame === "casing")) ? p.frame : "fixed"}); }}); }});
  });
}
function drawSheet(c){
  const p = pickInit(null); p.kind = c.guess === "part" ? "part" : c.guess === "win" ? "win" : c.guess === "closet" ? "closet" : (c.guess === "hiki" || c.guess === "chigai") ? "hiki" : "door"; if (c.guess === "chigai") p.form = "chigai";
  let nw = false, tare = false;
  const render = () => {
    $("mbox").innerHTML = `<h3>何を描きましたか？</h3>` + pickerHtml(p, true) +
      (p.kind === "part" ? `<p class="hint">まっすぐに直して、近くの壁にくっつけます。あとからタップで位置や「新設」を変えられます。</p><div class="seg"><button data-nw="0" aria-pressed="${!nw && !tare}" type="button">今ある壁</button><button data-nw="1" aria-pressed="${nw && !tare}" type="button">新しく作る壁</button><button data-nw="2" aria-pressed="${tare}" type="button">垂れ壁</button></div>` : "") +
      `<div class="row">${p.kind === "part" ? `<button class="btn pri" id="dsOk" type="button">間仕切りを入れる</button>` : ""}<button class="btn sub" id="dsNo" type="button">×</button></div>`;
    $("modal").hidden = false;
    $("dsNo").onclick = () => { $("modal").hidden = true; };
    $("mbox").querySelectorAll("[data-nw]").forEach(b => b.onclick = () => { nw = b.dataset.nw === "1"; tare = b.dataset.nw === "2"; render(); });
    if ($("dsOk")) $("dsOk").onclick = () => { pushUndo(); const q = clipSeg148(snapPart(c.mm)); if (!q){ $("modal").hidden = true; return; } if (tare){ (S.tare = S.tare || []).push({x1: q.x1, y1: q.y1, x2: q.x2, y2: q.y2, h: 400}); save(); $("modal").hidden = true; drawPlan(); toast(`垂れ壁 ${fmt(Math.hypot(q.x2 - q.x1, q.y2 - q.y1))}mm を入れました`); return; } q.isNew = nw; S.parts2D = S.parts2D || []; S.parts2D.push(q); save(); $("modal").hidden = true; drawPlan(); toast(`間仕切り ${fmt(Math.hypot(q.x2 - q.x1, q.y2 - q.y1))}mm を入れました`); };
    pickerBind(p, render, x => {
      const nh = nearestHost(c.c0);
      if (!nh){ toast("壁の近くに描いてください"); return; }
      if (hgRemHost(nh.h)){ toast("撤去する壁には置けません"); return; }
      const pos = Math.max(0, Math.round((nh.t * nh.L - x.w / 2) / 5) * 5);
      pushUndo();
      const sa = {cat: x.cat, name: x.name, w: x.w, h: x.h, frame: x.frame, wall: nh.h.t === "e" ? nh.h.i : -1, n: 1, price: 0, drawn: true, host: nh.h, pos, flip: 0};
      S.sashes.push(sa); save(); $("modal").hidden = true; sel = {t: "o", i: S.sashes.length - 1}; flashAt = Date.now(); drawPlan();
    });
  };
  render();
}
function changeSheet(i){
  const sa = S.sashes[i]; if (!sa) return;
  const p = pickInit(sa);
  const render = () => {
    $("mbox").innerHTML = `<h3>種類・大きさを変える</h3><p class="hint" style="margin-top:0">今：${sashLabel(sa)}（${wakuLbl405(sa.cat)}${sa.w}×${sa.h}）</p>` + pickerHtml(p, false) + (sa.cat === "玄関" ? elockSeg248(sa) : "") + (sa.cat === "室内ドア" ? glassSeg283(sa) : "") + (sa.cat === "室内ドア" ? tobSeg581(sa) : "") + (typeOf(sa) === "door" ? `<div class="chips"><button data-cfl="1" type="button">開く向きを反対に</button><button data-cfl="2" type="button">吊元を左右反対に</button></div>` : "") + `<div class="row"><button class="btn sub" id="csNo" type="button">戻る</button></div>`;
    $("modal").hidden = false;
    $("csNo").onclick = () => { $("modal").hidden = true; };
    $("mbox").querySelectorAll("[data-cfl]").forEach(b => b.onclick = () => { pushUndo(); sa.flip = (sa.flip || 0) ^ +b.dataset.cfl; save(); drawPlan(); });
    $("mbox").querySelectorAll("[data-elk248]").forEach(b => b.onclick = () => { pushUndo(); if (b.dataset.elk248) sa.elock = b.dataset.elk248; else delete sa.elock; save(); drawPlan(); render(); });   /* CAD-248：電子錠の選択 */
    $("mbox").querySelectorAll("[data-gls283]").forEach(b => b.onclick = () => { pushUndo(); if (b.dataset.gls283) sa.glass = 1; else delete sa.glass; save(); drawPlan(); render(); });   /* CAD-283：ガラスの選択 */
    $("mbox").querySelectorAll("[data-tob581]").forEach(b => b.onclick = () => { pushUndo(); if (b.dataset.tob581) sa.tob581 = b.dataset.tob581; else { delete sa.tob581; delete sa.tobM581; delete sa.tobK581; } save(); drawPlan(); render(); });   /* CAD-581：戸袋の作り（片側壁／両側薄壁） */
    $("mbox").querySelectorAll("[data-tobm581]").forEach(b => b.onclick = () => { pushUndo(); if (b.dataset.tobm581) sa.tobM581 = b.dataset.tobm581; else delete sa.tobM581; save(); drawPlan(); render(); });   /* CAD-581：戸袋の作り方（現場造作／メーカーユニット） */
    $("mbox").querySelectorAll("[data-tobk581]").forEach(b => b.onclick = () => { pushUndo(); if (b.dataset.tobk581) sa.tobK581 = 1; else delete sa.tobK581; save(); drawPlan(); render(); });   /* CAD-581：点検口の有無 */
    pickerBind(p, render, x => { pushUndo(); Object.assign(sa, {cat: x.cat, name: x.name, w: x.w, h: x.h, frame: x.frame}); if (x.cat !== "玄関") delete sa.elock; if (x.cat !== "室内ドア") delete sa.glass; if (!kata308(sa)){ delete sa.tob581; delete sa.tobM581; delete sa.tobK581; }   /* CAD-581：片引き（戸袋あり）でなくなったら戸袋の作りの選択も消す */ if (!sOpts(sa).includes(sState(sa))) sa.st = "new";   /* CAD-248：玄関以外に変えたら電子錠の選択は消す */ save(); drawPlan(); $("modal").hidden = true; toast(`${sa.w}×${sa.h} にしました`); });
  };
  render();
}
function glassSeg283(sa){ const cur = sa.glass ? "1" : ""; return `<div class="sub2" style="margin-top:8px">ガラス</div><div class="seg">${[["", "ガラスなし"], ["1", `ガラス入り（＋${fmt(workP("doorGlass").p)}円/枚）`]].map(([v, n]) => `<button data-gls283="${v}" aria-pressed="${cur === v}" type="button">${n}</button>`).join("")}</div>`; }   /* CAD-283：室内ドアのガラス有無を選ぶ段（電子錠と同じ作り・初期値はガラスなし） */
function elockSeg248(sa){ const cur = sa.elock || ""; return `<div class="sub2" style="margin-top:8px">電子錠（任意）</div><div class="seg">${[["", "付けない"]].concat(ELOCK248.map(x => [x[0], x[1] + " ＋" + fmt(workP(x[2]).p) + "円"])).map(([v, n]) => `<button data-elk248="${v}" aria-pressed="${cur === v}" type="button">${n}</button>`).join("")}</div>`; }   /* CAD-248：電子錠を選ぶ段 */
function sashLabel(s){ return s.cat === "室内ドア" ? (s.name === "片開き" ? "ドア 片開き" : s.name) + (s.frame === "outset" ? "（アウトセット）" : s.frame === "casing" ? "（ケーシング枠）" : "（固定枠）") + (s.tob581 === "both" ? "（両側薄壁）" : "") : `${s.cat} ${s.name}`; }   /* CAD-581：両側薄壁の時は表示にも出す */

function openSheet(i){
  const sa = S.sashes[i]; if (!sa) return;
  const seg = hostSeg(sa.host), L = seg ? Math.hypot(seg[1][0] - seg[0][0], seg[1][1] - seg[0][1]) : 0;
  const ty = typeOf(sa);
  $("mbox").innerHTML = `<h3 style="display:flex;gap:8px;align-items:center">${sashIcon(sa.cat, sa.name)}${sashLabel(sa)}（${wakuLbl405(sa.cat)}${sa.w}×${sa.h}）</h3>
    <div class="sub2">位置：壁の端から <b id="osPos">${fmt(sa.pos)}</b>mm（壁の長さ ${fmt(L)}）</div>
    <div class="chips"><button data-mv="-100" type="button">◀ 100</button><button data-mv="-10" type="button">◀ 10</button><button data-mv="10" type="button">10 ▶</button><button data-mv="100" type="button">100 ▶</button><button data-mv="pad" type="button">数字で</button></div>
    <div class="chips"><button data-fl="1" type="button">${ty === "door" ? "開く向きを反対に" : "内外を反対に"}</button>${ty === "door" ? `<button data-fl="2" type="button">吊元を左右反対に</button>` : ""}</div>
    <button class="btn sub" id="osChg" type="button" style="width:100%;margin-top:8px">種類・大きさ・枠を変える ▸</button>
    <div class="row"><button class="btn sub" id="osDel" type="button" style="color:var(--ng)">消す</button><button class="btn pri" id="osOk" type="button">OK</button></div>`;
  $("modal").hidden = false;
  const upd = () => { sa.pos = Math.max(0, Math.min(Math.round(sa.pos), Math.max(0, L - sa.w))); $("osPos").textContent = fmt(sa.pos); save(); drawPlan(); };
  $("mbox").querySelectorAll("[data-mv]").forEach(b => b.onclick = () => { if (b.dataset.mv === "pad"){ $("modal").hidden = true; openPad({title: "壁の端からの距離", value: sa.pos, done: v => { if (v != null){ sa.pos = v; upd(); } openSheet(i); }}); return; } sa.pos += +b.dataset.mv; upd(); });
  $("mbox").querySelectorAll("[data-fl]").forEach(b => b.onclick = () => { sa.flip = (sa.flip || 0) ^ +b.dataset.fl; save(); drawPlan(); });
  $("osChg").onclick = () => changeSheet(i);
  $("osOk").onclick = () => { $("modal").hidden = true; drawPlan(); };
  $("osDel").onclick = () => { pushUndo(); S.sashes.splice(i, 1); save(); $("modal").hidden = true; drawPlan(); };
}
function partSheet(i){
  const q = S.parts2D[i]; if (!q) return;
  const horiz = q.y1 === q.y2, b = bbox(), L = Math.round(Math.hypot(q.x2 - q.x1, q.y2 - q.y1));
  const off = horiz ? q.y1 - b.y0 : q.x1 - b.x0, st = horiz ? q.x1 - b.x0 : q.y1 - b.y0;
  const row = (id, label, val, sub) => `<div class="sub2" style="margin-top:8px">${label}：<b>${fmt(val)}</b>mm${sub ? `<small style="margin-left:4px">${sub}</small>` : ""}</div><div class="chips"><button data-${id}="-100" type="button">−100</button><button data-${id}="-10" type="button">−10</button><button data-${id}="10" type="button">＋10</button><button data-${id}="100" type="button">＋100</button><button data-${id}="pad" type="button">数字で</button></div>`;
  $("mbox").innerHTML = `<h3>間仕切り</h3>
    <div class="seg">${(S.mode === "zo" ? ["keep", "new"] : ["keep", "new", "remove"]).map(k => `<button data-nw="${k}" aria-pressed="${pState(q) === k}" type="button">${PST[k][0]}</button>`).join("")}</div>
    <div class="seg" style="margin-top:6px"><button data-or="h" aria-pressed="${horiz}" type="button">横向き</button><button data-or="v" aria-pressed="${!horiz}" type="button">縦向き</button></div>
    <div class="sub2" style="margin-top:10px">壁の形</div>
    <div class="seg">${["full", "tare", "koshi", "fuka", "open"].map(f => `<button data-wf="${f}" aria-pressed="${partForm292(q) === f}" type="button">${PFN292[f]}</button>`).join("")}</div>
    ${partForm292(q) === "tare" ? row("pf", "天井からの下がり", q.wfh || 600) : partForm292(q) === "koshi" ? row("pf", "床からの高さ", q.top || q.wfh || 900) : ""}
    ${row("po", horiz ? "上の壁からの位置" : "左の壁からの位置", off)}${row("ps", horiz ? "始まり（左の壁から）" : "始まり（上の壁から）", st)}${row("pl", "長さ", L)}
    <div class="row"><button class="btn sub" id="psFit" type="button">壁から壁まで伸ばす</button></div>
    <div class="row"><button class="btn sub" id="psDel" type="button" style="color:var(--ng)">消す</button><button class="btn pri" id="psOk" type="button">OK</button></div>`;
  $("modal").hidden = false;
  const apply = (o, s0, len) => { len = Math.max(100, len); const o148 = {x1: q.x1, y1: q.y1, x2: q.x2, y2: q.y2}; if (horiz){ q.y1 = q.y2 = b.y0 + o; q.x1 = b.x0 + s0; q.x2 = q.x1 + len; } else { q.x1 = q.x2 = b.x0 + o; q.y1 = b.y0 + s0; q.y2 = q.y1 + len; } try { if (HB.__g148 && !HB.__g148.seg(q) && HB.__g148.seg(o148)){ q.x1 = o148.x1; q.y1 = o148.y1; q.x2 = o148.x2; q.y2 = o148.y2; } } catch(e){} save(); drawPlan(); partSheet(i); };
  const bind = (id, fn, title, cur) => $("mbox").querySelectorAll(`[data-${id}]`).forEach(x => x.onclick = () => { pushUndo(); const v = x.dataset[id]; if (v === "pad"){ $("modal").hidden = true; openPad({title, value: cur, done: nv => { if (nv != null) fn(nv); else partSheet(i); }}); } else fn(cur + +v); });
  bind("po", v => apply(v, st, L), "位置", off); bind("ps", v => apply(off, v, L), "始まり", st); bind("pl", v => apply(off, st, v), "長さ", L);
  $("mbox").querySelectorAll("[data-nw]").forEach(x => x.onclick = () => { setPState(q, x.dataset.nw); save(); drawPlan(); partSheet(i); });
  $("mbox").querySelectorAll("[data-or]").forEach(x => x.onclick = () => { if ((x.dataset.or === "h") === horiz) return; pushUndo(); const o148 = {x1: q.x1, y1: q.y1, x2: q.x2, y2: q.y2}; const cx = (q.x1 + q.x2) / 2, cy = (q.y1 + q.y2) / 2; if (horiz){ q.x1 = q.x2 = Math.round(cx); q.y1 = cy - 10; q.y2 = cy + 10; q.y1 = extendTo(q, true, -1); q.y2 = extendTo(q, true, 1); } else { q.y1 = q.y2 = Math.round(cy); q.x1 = cx - 10; q.x2 = cx + 10; q.x1 = extendTo(q, false, -1); q.x2 = extendTo(q, false, 1); } try { if (HB.__g148 && !HB.__g148.seg(q) && HB.__g148.seg(o148)){ q.x1 = o148.x1; q.y1 = o148.y1; q.x2 = o148.x2; q.y2 = o148.y2; } } catch(e){} save(); drawPlan(); partSheet(i); });
  $("mbox").querySelectorAll("[data-wf]").forEach(x => x.onclick = () => { pushUndo(); setPartForm292(q, x.dataset.wf); save(); drawPlan(); partSheet(i); drawSelBar(); });   /* CAD-292 */
  if (partForm292(q) === "tare" || partForm292(q) === "koshi") bind("pf", v => { pushUndo(); setPartForm292(q, partForm292(q), v); save(); drawPlan(); partSheet(i); drawSelBar(); }, partForm292(q) === "tare" ? "天井からの下がり" : "床からの高さ", partForm292(q) === "tare" ? (q.wfh || 600) : (q.top || q.wfh || 900));   /* CAD-292 */
  $("psFit").onclick = () => { pushUndo(); const o148 = {x1: q.x1, y1: q.y1, x2: q.x2, y2: q.y2}; if (horiz){ q.x1 = extendTo(q, false, -1); q.x2 = extendTo(q, false, 1); } else { q.y1 = extendTo(q, true, -1); q.y2 = extendTo(q, true, 1); } try { if (HB.__g148 && !HB.__g148.seg(q) && HB.__g148.seg(o148)){ q.x1 = o148.x1; q.y1 = o148.y1; q.x2 = o148.x2; q.y2 = o148.y2; } } catch(e){} save(); drawPlan(); partSheet(i); };
  $("psOk").onclick = () => { $("modal").hidden = true; drawPlan(); };
  $("psDel").onclick = () => { pushUndo(); delPart(i); $("modal").hidden = true; drawPlan(); };
}
