/* ===== 段階1・心臓部一本化：drawToolsUI（旧連鎖 blk66 → blk61 → blk58 → blk46 → blk36 → blk14 → blk06 → 本体 blk02 を畳み込み） =====
   実行順は元の連鎖通り：内側（blk06 前段 → 本体 → blk06 後段 → blk14 後段）→ blk36 後段 → blk46 後段 → blk58 後段 → blk61 後段 → blk66 後段。
   戻り値は元の連鎖の全段が undefined の伝播だったため、統合後も戻り値なしで一致する。本体が例外を投げると全後段が走らず伝播する点も元の連鎖通り。
   blk36 後段は、タブの開き先が変わった時に「内側だけ（blk14 までの連鎖）」を条件付きでもう一度呼ぶ形だった（呼ぶのは最大1回・再帰ではない）。
   そのため内側を名前つきの相方関数 drawToolsUICore として隣に残し、blk36 後段からはそれを呼ぶ。統合関数自身への再帰に置き換えると、
   外側の後段（blk46・58・61・66）まで二重に走り、prevOpen の更新順も変わるため、置き換えていない。
   IIFE 局所の相方は旧ラッパー位置に HB 登録だけを残す：blk14 後段 = HB.__dtPost14、blk36 後段 = HB.__dtPost36（prevOpen は blk36 の局所のまま）、
   blk46 後段 = HB.__bindWin46 と HB.__upd46（upd は作業6で登録済み）、blk61 後段 = HB.__dtPost61、blk66 後段 = HB.__dtPost66。
   blk58 後段は局所関数を使わないため統合側へ verbatim で移設した。いずれの HB 口も registry の94種には含めない HB 内部専用の口。
   読み込み途中の呼び出し：blk02 評価中の初期 go(step) → drawPlan() 末尾の drawToolsUI() は、元の連鎖では本体だけが効いていた。
   blk14 評価末尾の drawToolsUI() は blk06＋blk14 の段までが効いていた（blk14 の登録は自ブロック内で、その呼び出しより前に置く）。
   そのため blk06 の段は HB.__dtSeg06（blk06 が立てる印）で、後段は各 HB 登録が有る時だけ呼ぶ形にして、読み込み途中の段階を元の連鎖と一致させた。 */
function drawToolsUICore(){
  /* --- CAD-196（本線 CAD-196 の取り込み）：照明（ltTool）を構えたまま他の道具を選び直すと、
     新しい構えが下のガードで即解除され、平面タップで照明が置かれてしまった。
     今の道具の組と新しい構えの組が一致する時は、選び直しが新しい方だと分かるので、
     ガードの直前で照明の構えを落とす（本線の drawToolsUI ラッパー先頭の1文と同義） --- */
  if (HB.__dtSeg06 && HB.__put && ltTool && toolOpen === HB.__put.g){ try { ltTool = null; HB.__ltAct = null; } catch(er){} }
  /* --- 旧 blk06（origUI）前段：構えが今のタブ・状態と合わなければ落とす（clearPut の中身そのまま） --- */
  if (HB.__dtSeg06 && HB.__put && (toolOpen !== HB.__put.g || ltTool || enclMode)){ HB.__put = null; HB.__sashAct = null; }
  /* --- CAD-384: 持ち替えで落ちない構えを落とす（床・照明・解体） ---
     床の構え（__floorArm）は道具を選び直しても落ちる入口が無く、部屋タップで
     床が入り続けた（本人の実機報告 2026-11-18）。他の構えが立った時に落とす。
     照明（ltTool）は「電気」以外の葉に残ると平面タップで照明が置けたため、
     葉が light でない時は落とす。解体（hgMode）は置く構え等と重なると壁タップ
     1回で解体の切替と配置が両方走るため、重なったら落とす。 */
  if (HB.__dtSeg06){ try {
    var busy384 = !!(HB.__put || ltTool || enclMode || HB.__partDraw || HB.__delMode || HB.__hgMode);
    if (busy384 && HB.__floorOff384) HB.__floorOff384(true);
    if (ltTool && toolOpen !== "light"){ ltTool = null; HB.__ltAct = null; }
    if (HB.__hgMode && (HB.__put || ltTool || HB.__delMode || enclMode) && HB.__hgOff384) HB.__hgOff384();
  } catch(er){} }
  /* --- 本体（旧 blk02 本体そのまま） --- */
  drawNotchRow();
  /* CAD-216: 長さチップ（455・910・1,820・2,730・長さ…）と垂れ壁・腰壁の専用ボタンは廃止。
     壁は指でなぞって描くだけにし、壁の種類（通常・垂れ壁・腰壁）は壁をタップした時の
     「高さ寸法」の中で変える形に寄せた。#partCh の行自体は残す（解体ボタンが
     blk14 後段から append される器のため）。 */
  $("partCh").innerHTML = "";
  $("toolCh").innerHTML = toolOpen === "door" ? `<span class="grp253">開き戸</span><button data-tool="door" type="button">片開き</button><span class="grp253">引き戸</span><button data-tool="hiki" type="button">片引き</button><button data-tool="chigai" type="button">引違い</button><button data-tool="tsuri" type="button">上吊り</button><span class="grp253">折れ戸</span><button data-tool="closet" type="button">折れ戸</button><span class="grp253">クローゼット</span><button data-tool="closet" type="button">クローゼット</button>` : (toolOpen === "win" ? [["winK", "腰窓"], ["winS", "小窓"], ["winH", "掃き出し"], ["winF", "FIX"]] : toolOpen === "gen" ? [["genS", "玄関シングル"], ["genO", "玄関親子"], ["genK", "玄関片引き"], ["genH", "玄関2枚建"], ["genD", "勝手口ドア"]] : TOOLS.filter(([k]) => k !== "part" && k !== "win")).map(([k, n]) => `<button data-tool="${k}" type="button">${n}</button>`).join("");   /* CAD-253：扉は5グループ（開き戸／引き戸／折れ戸／玄関／クローゼット）。玄関は玄関の葉が担う。アプリの折れ戸はクローゼット用だけなので、折れ戸とクローゼットの両方の名前で同じ道具（closet）を出す。種類キー・単価は不変 */
  $("toolCh").classList.toggle("winmode", toolOpen === "win" || toolOpen === "gen");
  /* CAD-221: 「設備・その他」を3つに分割（2026-11-12 本人承認）。水まわり＝toolOpen "mizu"／造作・その他＝"etc"。
     電気（ダウンライト・シーリング・エアコン）は照明の葉 "light"（#toolCh3）へ寄せた。置く操作そのものは不変。 */
  $("toolCh2").innerHTML = toolOpen === "mizu"
    ? `<button type="button" data-tk="wc">便器</button><button type="button" data-tk="tearai">手洗い</button><button type="button" data-tk="bath">浴槽</button><button type="button" data-tk="senmen">洗面台</button><button type="button" data-tk="senpan">洗濯機パン</button><button type="button" data-tk="kitchen">キッチン</button>`
    : `<button type="button" data-tk="counter">カウンター</button><button type="button" data-tk="makura">枕棚</button><button type="button" data-tk="chudan">中段棚</button><button type="button" data-tk="pillar">独立柱</button><button type="button" data-tk="floor">床点検</button><button type="button" data-tk="ceil">天点検</button><button type="button" data-tk="dansa">段差</button><button type="button" data-tk="yukashu">床下収納</button><button type="button" data-tk="yukaten">床下点検口</button><button type="button" data-tk="geta">下駄箱</button><button type="button" data-tk="stair">階段</button>`;
  $("toolCh2").querySelectorAll("[data-tk]").forEach(b => b.onclick = () => addTenken(b.dataset.tk));
  $("toolCh3").innerHTML = Object.keys(LTN).map(k => `<button type="button" data-lt="${k}" aria-pressed="${ltTool === k}">${LTN[k]}</button>`).join("") + `<button type="button" data-tk="acout" aria-pressed="${!!(HB.__put && HB.__put.g === "light" && HB.__put.label === "エアコン")}">エアコン</button>` + (ltTool && HB.__ltAct && HB.__ltAct.k === ltTool ? `<button type="button" data-ltact="1" class="armBlink" style="grid-column:1/-1;background:#FFF8DC;border:2px solid #FFC400;font-size:13px;line-height:1.3">いま：${LTA[HB.__ltAct.act]}<br><small>（変える）</small></button>` : "");
  $("toolCh3").querySelectorAll("[data-ltact]").forEach(b => b.onclick = () => { HB.__ltAct = null; toast("次に置くときに、選びます"); drawToolsUI(); });
  $("toolCh3").querySelectorAll("[data-lt]").forEach(b => b.onclick = () => { HB.__ltAct = null; ltTool = ltTool === b.dataset.lt ? null : b.dataset.lt; sel = null; if (ltTool){ toolOpen = "light"; HB.__put = null; HB.__sashAct = null; } toast(ltTool ? `${LTN[ltTool]}：置く所をタップ` : "照明をやめました"); drawToolsUI(); drawPlan(); });
  /* CAD-221: エアコン（室内機の位置＝コンセント・専用回路）は電気の葉から tenken として置く。構えは g="light" で持ち、照明の構え（ltTool）とは排他にする */
  $("toolCh3").querySelectorAll("[data-tk]").forEach(b => b.onclick = () => { if (HB.__put && HB.__put.g === "light" && HB.__put.label === "エアコン"){ HB.__putOff(); return; } ltTool = null; HB.__ltAct = null; sel = null; toolOpen = "light"; HB.__put = {g: "light", label: "エアコン", fn: () => addTenken("acout")}; toast("エアコン：置く所をタップ"); drawToolsUI(); });
  $("toolCh").querySelectorAll("[data-tool]").forEach(b => b.onclick = () => addStdOpening(b.dataset.tool));
  $("undoBtn").disabled = !undoStack.length; if ($("redoBtn")) $("redoBtn").disabled = !redoStack.length;
  // 描いた物の一覧
  const it = [];
  (S.parts2D || []).forEach((q, i) => it.push(`<div class="sprow"><div>${partForm292(q) === "full" ? "間仕切り" : PFN292[partForm292(q)]}（${PST[pState(q)][0]}）<small>長さ ${fmtD319(Math.hypot(q.x2 - q.x1, q.y2 - q.y1))}・${q.y1 === q.y2 ? "横" : "縦"}</small></div><div style="display:flex;gap:4px"><button class="btn" data-ep="${i}" type="button" style="min-height:38px;padding:0 10px;font-size:14px">選ぶ</button><button class="btn sub" data-dp="${i}" type="button" style="min-height:38px;padding:0 10px;font-size:14px;color:var(--ng)">消す</button></div></div>`));
  S.sashes.forEach((sa, i) => { if (sa.drawn) it.push(`<div class="sprow"><div style="display:flex;gap:6px;align-items:center">${sashIcon(sa.cat, sa.name)}<span>${sa.cat} ${sa.name}<small>${fmtD319(sa.w)}×${fmtD319(sa.h)}</small></span></div><div style="display:flex;gap:4px"><button class="btn" data-eo="${i}" type="button" style="min-height:38px;padding:0 10px;font-size:14px">選ぶ</button><button class="btn sub" data-do="${i}" type="button" style="min-height:38px;padding:0 10px;font-size:14px;color:var(--ng)">消す</button></div></div>`); });
  (S.tatami || []).forEach((r, i) => it.push(`<div class="sprow"><div>${r.fk ? (r.fk === "flAge" && HB.__ageLabel ? HB.__ageLabel(r) : "床 " + ((HB.__FLN || {})[r.fk] || r.fk)) : `畳 ${fmt(tatCount(r), 1)}帖（${TST[r.st || "new"][0]}）`}<small>${fmtD319(r.x1 - r.x0)}×${fmtD319(r.y1 - r.y0)}</small></div><div style="display:flex;gap:4px"><button class="btn" data-et="${i}" type="button" style="min-height:38px;padding:0 10px;font-size:14px">変える</button><button class="btn sub" data-dt="${i}" type="button" style="min-height:38px;padding:0 10px;font-size:14px;color:var(--ng)">消す</button></div></div>`));
  (S.tenken || []).forEach((o, i) => it.push(`<div class="sprow"><div>${TKN[o.k]}<small>${o.k === "dansa" ? "幅" + fmtD319(o.w) : (o.k === "geta" || o.k === "senpan" || o.k === "stair" || o.k === "yukaten") ? fmtD319(o.w) + "×" + fmtD319(o.d) : o.w + "角"}</small></div><div style="display:flex;gap:4px"><button class="btn" data-ek="${i}" type="button" style="min-height:38px;padding:0 10px;font-size:14px">選ぶ</button><button class="btn sub" data-dk="${i}" type="button" style="min-height:38px;padding:0 10px;font-size:14px;color:var(--ng)">消す</button></div></div>`));
  $("drawnList").innerHTML = it.length ? `<h3>置いた物</h3><div>${it.join("")}</div><div class="row"><button class="btn sub" id="dlClose" type="button">閉じる</button></div>` : `<h3>置いた物</h3><p class="hint">まだありません。</p><div class="row"><button class="btn sub" id="dlClose" type="button">閉じる</button></div>`;
  $("drawnList").querySelectorAll("[data-ep]").forEach(b => b.onclick = () => { sel = {t: "p", i: +b.dataset.ep}; drawPlan(); $("plan").scrollIntoView({block: "center"}); });
  $("drawnList").querySelectorAll("[data-eo]").forEach(b => b.onclick = () => { sel = {t: "o", i: +b.dataset.eo}; drawPlan(); $("plan").scrollIntoView({block: "center"}); });
  $("drawnList").querySelectorAll("[data-dp]").forEach(b => b.onclick = () => { pushUndo(); sel = null; delPart(+b.dataset.dp); drawPlan(); });
  $("drawnList").querySelectorAll("[data-ek]").forEach(b => b.onclick = () => { sel = {t: "k", i: +b.dataset.ek}; drawPlan(); });
  $("drawnList").querySelectorAll("[data-dk]").forEach(b => b.onclick = () => { pushUndo(); sel = null; S.tenken.splice(+b.dataset.dk, 1); save(); drawPlan(); });
  $("drawnList").querySelectorAll("[data-et]").forEach(b => b.onclick = () => tatSheet(+b.dataset.et));
  $("drawnList").querySelectorAll("[data-dt]").forEach(b => b.onclick = () => { pushUndo(); S.tatami.splice(+b.dataset.dt, 1); save(); drawPlan(); });
  $("drawnList").querySelectorAll("[data-do]").forEach(b => b.onclick = () => { pushUndo(); sel = null; S.sashes.splice(+b.dataset.do, 1); save(); drawPlan(); });
  drawSelBar();
  /* --- 旧 blk06 後段：置く物のボタンへの結線と、構え中ボタンの点滅 --- */
  if (HB.__dtSeg06){ try {
      const mk = (qs, key, grp, run) => document.querySelectorAll(qs).forEach(b => { b.onclick = () => { const v = b.dataset[key]; const lbl = b.textContent.trim(); const gg = grp === "door" ? (toolOpen === "win" ? "win" : toolOpen === "gen" ? "gen" : "door") : grp; if (HB.__put && HB.__put.label === lbl && HB.__put.g === gg){ if (HB.__put.autoArm){ HB.__put.autoArm = false; toast(`${lbl}：置く所をタップ`); drawToolsUI(); return; } HB.__putOff(); return; }   /* CAD-247：自動で構えられた道具は、最初の再押し（選ぶつもりの押し直し）では外さない */ if (key === "tool") HB.__pickSash = null;
        sel = null; if(key==="tool") HB.__pickSash=null; HB.__put = {g: gg, label: lbl, meetingQuick: !HB.__nbtut, fn: () => run(v)}; toast(`${HB.__put.label}：置く所をタップ`); drawToolsUI(); }; });
      mk("#toolCh [data-tool]", "tool", "door", v => addStdOpening(v));
      mk("#toolCh2 [data-tk]", "tk", toolOpen === "mizu" ? "mizu" : "etc", v => addTenken(v));
      /* CAD-95：「いま：○○（やめる）」チップは廃止。やめる操作は、光っている道具ボタンをもう一度押す（R2のトグル／window.__putOff） */
      /* CAD-172：サッシ系は label が「チップ名 大きさ名」になる（CAD-24 の arm）ため、完全一致が無い時は「チップ名＋空白」の前方一致でも点滅させる */
      const btns172 = [...document.querySelectorAll("#toolCh button, #toolCh2 button")].filter(b => !b.hasAttribute("data-putdir"));
      let hit172 = null;
      if (HB.__put){ hit172 = btns172.find(b => b.textContent.trim() === HB.__put.label) || btns172.find(b => { const t172 = b.textContent.trim(); return !!t172 && HB.__put.label.indexOf(t172 + " ") === 0; }) || null; }
      btns172.forEach(b => b.classList.toggle("armBlink", b === hit172));
  } catch(e){} }
  /* --- 旧 blk14 後段：解体ボタンの足し込み --- */
  if (HB.__dtPost14) HB.__dtPost14();
}
function drawToolsUI(){
  drawToolsUICore();
  /* --- 旧 blk36 後段：タブを開いたら代表の種類で構える（条件で内側だけ再呼び出し）＋便器・浴槽の向きボタン --- */
  if (HB.__dtPost36) HB.__dtPost36();
  /* --- 旧 blk46 後段：窓・玄関の大きさ選びの結線と、案内文の更新（upd は HB.__upd46 経由に統一） --- */
  try { if (HB.__bindWin46) HB.__bindWin46(); } catch(e){}
  try { if (HB.__upd46) HB.__upd46(); } catch(e){}
  /* --- 旧 blk58 後段：消す道具の自動解除と、なぞるボタンの押下表示の同期（このブロックの読み込み済みは HB.__delSet の有無で判別） --- */
  if (HB.__delSet){ try {
      if (HB.__delMode && (HB.__put || ltTool || enclMode || !HB.__pageM)) HB.__delSet(false);
      const n = document.getElementById("nazoruBtn");
      if (n) n.setAttribute("aria-pressed", enclMode ? "true" : "false");
  } catch(e){} }
  /* --- 旧 blk61 後段：消しゴムの表示と、浮き物の同期 --- */
  if (HB.__dtPost61) HB.__dtPost61();
  /* --- 旧 blk66 後段：置いた物一覧の詳細ラベル差し替え --- */
  if (HB.__dtPost66) HB.__dtPost66();
}
$("plan").addEventListener("touchstart", e => { if (!HB.__pageM || e.touches.length > 1) return; const t = e.touches[0]; const sv = $("plan"), q = sv.createSVGPoint(); q.x = t.clientX; q.y = t.clientY; const v = q.matrixTransform(sv.getScreenCTM().inverse()); if (pickItem(toMM([v.x, v.y]))) e.preventDefault(); }, {passive: false});
$("plan").addEventListener("touchmove", e => { if (HB.__pageM && dragging) e.preventDefault(); }, {passive: false});
function pickCands(pt){
  /* ===== 段階1・周辺一本化：pickCands（旧連鎖 blk15 → 本体 を畳み込み） =====
     旧 blk15 ラッパーは前段ガードのみ：置く道具を構えている間（armed）は候補を拾わず [] を返す。構え判定は
     blk15 が HB.__armedAny として登録済みの armed そのもので、統合側も同じ口を使う（新規の登録は作らない）。
     HB.__armedAny がまだ無い間（blk15 評価前）の呼び出しではガードが無かった元の姿と一致する。本体の文面は
     無変更で、戻り値（候補の配列）もそのまま返す。
     ※ 修正（ゲートFAIL 12件の診断・2026-11-12）：このガードは当初 drawToolsUI の blk58 段の中に
     誤って入っており、pickCands 本体にはガードが無かった（構え中でも近くの物を拾って選択・ドラッグに
     化け、置く動作が潰れていた）。本来の位置＝pickCands の冒頭へ移した。 */
  if (HB.__pageM && HB.__armedAny && HB.__armedAny() && !HB.__pickGrab477) return [];   /* CAD-477：置いた直後の物をつかむ時だけ、コアの pointerdown が HB.__pickGrab477 を立てて候補を拾う */   /* 旧 blk15 ガード */
  const r = $("plan").getBoundingClientRect(), mmPx = (HB.__pageM ? PV.W : PV.W / PV.z) / r.width / HB.__planT.s, rad = 26 * mmPx;
  const c = [];
  S.sashes.forEach((sa, i) => {
    if (!sa.drawn || !sa.host) return; const seg = hostSeg(sa.host); if (!seg) return;
    const L = Math.hypot(seg[1][0] - seg[0][0], seg[1][1] - seg[0][1]) || 1, u = [(seg[1][0] - seg[0][0]) / L, (seg[1][1] - seg[0][1]) / L];
    const A = [seg[0][0] + u[0] * sa.pos, seg[0][1] + u[1] * sa.pos], B = [A[0] + u[0] * sa.w, A[1] + u[1] * sa.w];
    const sd = segDist(pt, A, B); let d = sd.d;
    if (typeOf(sa) === "door"){ const m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; d = Math.min(d, Math.max(0, Math.hypot(pt[0] - m[0], pt[1] - m[1]) - sa.w * 0.45)); }
    if (d < rad) c.push({t: "o", i, d});
  });
  (S.parts2D || []).forEach((q, i) => { const d = segDist(pt, [q.x1, q.y1], [q.x2, q.y2]).d; if (d < rad * 1.3) c.push({t: "p", i, d}); });
  (S.tenken || []).forEach((o, i) => { const [hx, hy] = tkExt(o), d = Math.max(0, Math.abs(pt[0] - o.x) - hx, Math.abs(pt[1] - o.y) - hy); if (d < rad) c.push({t: "k", i, d: d + 1}); });
  (S.tare || []).forEach((q, i) => { const d = segDist(pt, [q.x1, q.y1], [q.x2, q.y2]).d; if (d < rad * 1.3) c.push({t: "r", i, d: d + 2}); });
  c.sort((a, b) => { const da = a.d * (a.t === "o" ? 0.8 : 1), db = b.d * (b.t === "o" ? 0.8 : 1); if (da === db && a.t === "k" && b.t === "k") return b.i - a.i; return da - db; }); // 建具・窓は、間仕切りより優先して拾う。CAD-296：点検口同士が重なって距離が同じ時は、後に描かれた（上に見えている）物を拾う
  return c;
}
function pickItem(pt){ return pickCands(pt)[0] || null; }
window.addEventListener("resize", () => { if (HB.__pageM){ document.documentElement.style.setProperty("--hdrH", document.querySelector("header.top").offsetHeight + "px"); drawPlan(); } });
function mViewCenterSvg(){ const c = mCard(), sv = $("plan"); return [(c.scrollLeft + c.clientWidth / 2) / sv.clientWidth * PV.W, (c.scrollTop + c.clientHeight / 2) / sv.clientHeight * PV.H]; }
function viewCenterMM(){ return toMM(HB.__pageM ? mViewCenterSvg() : [PV.cx, PV.cy]); }
/* ---------- 形状のへこみ・欠き（できあがった外周に後から入れる） ---------- */
const NT_VEC = {R: [1, 0], L: [-1, 0], D: [0, 1], U: [0, -1]};
const NT_D = v => v[0] > 0 ? "R" : v[0] < 0 ? "L" : v[1] > 0 ? "D" : "U";
const NT_START = {R: "左", L: "右", D: "上", U: "下", A: "始め"}, NT_END = {R: "右", L: "左", D: "下", U: "上", A: "終わり"};   /* CAD-785：A＝斜め */
function notchGeo(i){
  const p = pts(), e = S.edges[i], P = p[i], dv = NT_VEC[e.d] || (e.d === "A" && e.v > 0 ? [(+e.dx || 0) / e.v, (+e.dy || 0) / e.v] : [1, 0]);   /* CAD-783 */
  const mid = [P[0] + dv[0] * e.v / 2, P[1] + dv[1] * e.v / 2];
  let n = [-dv[1], dv[0]];
  if (!inside([mid[0] + n[0] * 20, mid[1] + n[1] * 20], p)) n = [dv[1], -dv[0]];
  return {p, e, P, dv, n};
}
// 入れられるか調べる（だめな理由を返す。OKなら空）
function notchCheck(i, a, w, h){
  const e = S.edges[i], N = S.edges.length;
  if (!(w >= 100 && h >= 100)) return "幅と奥行は100mm以上にしてください";
  if (a < 0 || a + w > e.v) return `壁の長さ ${fmt(e.v)}mm に収まりません`;
  const g = notchGeo(i), nd = NT_D(g.n), od = NT_D([-g.n[0], -g.n[1]]);
  for (const fa of [2, w / 2, w - 2]) for (const fh of [2, h / 2, h - 2]){
    const q = [g.P[0] + g.dv[0] * (a + fa) + g.n[0] * fh, g.P[1] + g.dv[1] * (a + fa) + g.n[1] * fh];
    if (!inside(q, g.p)) return "その大きさだと、部屋の外にはみ出します";
  }
  const pv = S.edges[(i + N - 1) % N], nx = S.edges[(i + 1) % N];
  if (a <= 0 && pv.d === od && pv.v <= h) return "隣の壁が短くて、その奥行は入りません";
  if (a + w >= e.v && nx.d === nd && nx.v <= h) return "隣の壁が短くて、その奥行は入りません";
  return "";
}
function applyNotch(i, a, w, h){
  const err = notchCheck(i, a, w, h); if (err){ toast(err); return false; }
  const g = notchGeo(i), e = g.e, nd = NT_D(g.n), od = NT_D([-g.n[0], -g.n[1]]), N = S.edges.length;
  const mk = (d, v, tag) => ({d, v: Math.round(v), set: true, tag});
  const pcs = [];
  if (a > 0) pcs.push(mk(e.d, a, "a"));
  pcs.push(mk(nd, h, "in")); pcs.push(mk(e.d, w, "w")); pcs.push(mk(od, h, "out"));
  if (e.v - a - w > 0) pcs.push(mk(e.d, e.v - a - w, "rest"));
  pushUndo();
  const op = pts();
  const pv = S.edges[(i + N - 1) % N], nx = S.edges[(i + 1) % N];
  if (a <= 0){ if (pv.d === od) pv.v -= h; else pv.v += h; pcs.shift(); }          // 角：前の壁に溶け込ませる
  if (a + w >= e.v){ if (nx.d === nd) nx.v -= h; else nx.v += h; pcs.pop(); }      // 角：次の壁に溶け込ませる
  const k = pcs.length - 1, idxOf = t => { const j = pcs.findIndex(q => q.tag === t); return j < 0 ? -1 : i + j; };
  let big = i, bv = -1; pcs.forEach((q, j) => { if (["a", "w", "rest"].includes(q.tag) && q.v > bv){ bv = q.v; big = i + j; } });
  // 窓・ドアなどが付いている壁の番号を付け直す
  S.sashes.forEach(sa => {
    const hostE = sa.host && sa.host.t === "e";
    const cur = hostE ? sa.host.i : (typeof sa.wall === "number" ? sa.wall : -1);
    if (cur < 0) return;
    let ni = cur;
    if (cur > i) ni = cur + k;
    else if (cur === i){
      ni = big;
      if (hostE){
        const p0 = sa.pos || 0, sw = sa.w || 0;
        if (idxOf("a") >= 0 && p0 + sw <= a) ni = idxOf("a");
        else if (idxOf("rest") >= 0 && p0 >= a + w){ ni = idxOf("rest"); sa.pos = p0 - (a + w); }
        else if (idxOf("w") >= 0){ ni = idxOf("w"); sa.pos = Math.max(0, Math.min(p0 - a, w - sw)); }
      }
    }
    if (hostE) sa.host.i = ni;
    if (typeof sa.wall === "number" && sa.wall === cur) sa.wall = ni;
  });
  (S.fx || []).forEach(f => { if (typeof f.w === "number" && f.w >= 0 && f.w < 100){ if (f.w > i) f.w += k; else if (f.w === i) f.w = big; } });
  if (S.house > i) S.house += k; else if (S.house === i) S.house = big;
  S.edges.splice(i, 1, ...pcs.map(q => ({d: q.d, v: q.v, set: true})));
  // 図の原点（最初の角）が動いた分だけ、間仕切り・畳・点検口・照明の位置をずらして、部屋に対する位置を保つ
  { const np = pts(), jr = (i + 2) % N, jn = jr > i ? jr + k : jr, tx = np[jn][0] - op[jr][0], ty = np[jn][1] - op[jr][1];
    if (tx || ty){
      (S.parts2D || []).forEach(q => { q.x1 += tx; q.x2 += tx; q.y1 += ty; q.y2 += ty; });
      (S.tatami || []).forEach(r => { r.x0 += tx; r.x1 += tx; r.y0 += ty; r.y1 += ty; });
      (S.tenken || []).forEach(o => { o.x += tx; o.y += ty; });
      (S.lights || []).forEach(l => { l.x += tx; l.y += ty; });
    } }
  solve(); save(); drawPlan();
  toast(`へこみ ${fmt(w)}×${fmt(h)} を入れました`);
  return true;
}
/* ---------- 消しゴム：指でなぞった所を、外周から消す ---------- */
let eraMode = false, eraInk = null;
function eraOff(){ eraMode = false; document.body.classList.remove("eramode"); }
function eraSnapAxis(lo, hi, list, bmin, bmax, tol){
  const sn = v => {
    if (v <= bmin) return [bmin, true];
    if (v >= bmax) return [bmax, true];
    let best = null; list.forEach(l => { if (Math.abs(l - v) < tol && (best == null || Math.abs(l - v) < Math.abs(best - v))) best = l; });
    return best == null ? [gSnap(v, bmin), false] : [best, true];
  };
  let [a, sa] = sn(lo), [c, sc] = sn(hi);
  if (sa !== sc){
    const len = sa ? hi - a : c - lo, L = gLen(len);
    if (sa) c = Math.min(bmax, a + L); else a = Math.max(bmin, c - L);
  }
  return [a, c, sa, sc];
}
// なぞった線 → 消す四角（壁の線や外周にぴったり合わせる）
function eraFromStroke(pm){
  const xs = pm.map(q => q[0]), ys = pm.map(q => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  if (x1 - x0 < 150 || y1 - y0 < 150) return null;
  const pol = pts(), b = bbox(), vx = [], hy = [];
  pol.forEach((a, i) => { const c = pol[(i + 1) % pol.length]; if (Math.abs(a[0] - c[0]) < 1) vx.push(a[0]); else hy.push(a[1]); });
  (S.parts2D || []).forEach(q => { if (pState(q) === "remove") return; if (q.x1 === q.x2) vx.push(q.x1); else hy.push(q.y1); });
  const tol = Math.max(250, Math.min(x1 - x0, y1 - y0) * 0.3);
  const [X0, X1, ax0, ax1] = eraSnapAxis(x0, x1, vx, b.x0, b.x1, tol), [Y0, Y1, ay0, ay1] = eraSnapAxis(y0, y1, hy, b.y0, b.y1, tol);
  if (X1 - X0 < 100 || Y1 - Y0 < 100) return null;
  return {x0: X0, x1: X1, y0: Y0, y1: Y1, ax0, ax1, ay0, ay1};
}
// 外周から四角を切り取る。うまくいけば {ok:true}、だめなら理由の文字列を返す
function eraseRect(r, pre, op){
  if ((S.edges || []).some(e => e.d === "A")) return "斜めの壁がある外形は、まだ" + (op === "add" ? "描き足せません" : "消しゴムで消せません") + "。［描き直す］で外形ごとなぞり直してください";   /* CAD-785 */   /* CAD-477：op "add" で外形に四角を足す（はね出し・張り出し）。既定は消す */
  const P = pts(), N = P.length;
  let ar = 0; P.forEach((q, i) => { const c = P[(i + 1) % N]; ar += q[0] * c[1] - c[0] * q[1]; });
  const X = [...new Set(P.map(q => q[0]).concat([r.x0, r.x1]))].sort((a, b) => a - b);
  const Y = [...new Set(P.map(q => q[1]).concat([r.y0, r.y1]))].sort((a, b) => a - b);
  const nx = X.length - 1, ny = Y.length - 1, ins = [];
  let gone = 0;
  for (let j = 0; j < ny; j++){ ins[j] = []; for (let i = 0; i < nx; i++){
    const cx = (X[i] + X[i + 1]) / 2, cy = (Y[j] + Y[j + 1]) / 2, inP = inside([cx, cy], P), inR = cx > r.x0 && cx < r.x1 && cy > r.y0 && cy < r.y1;
    ins[j][i] = op === "add" ? (inP || inR) : (inP && !inR); if (op === "add" ? (inR && !inP) : (inP && inR)) gone += (X[i + 1] - X[i]) * (Y[j + 1] - Y[j]);
  } }
  if (gone < 1) return op === "add" ? "足す所がありません（もう外形の中です）" : "消える所がありません（図の外側をなぞっています）";
  const get = (i, j) => i >= 0 && j >= 0 && i < nx && j < ny && ins[j][i];
  const out = new Map(); let cnt = 0;
  const add = (a, c) => { const k = a.join(","); if (!out.has(k)) out.set(k, []); out.get(k).push(c); cnt++; };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++){
    if (!ins[j][i]) continue;
    if (!get(i, j - 1)) add([X[i], Y[j]], [X[i + 1], Y[j]]);
    if (!get(i + 1, j)) add([X[i + 1], Y[j]], [X[i + 1], Y[j + 1]]);
    if (!get(i, j + 1)) add([X[i + 1], Y[j + 1]], [X[i], Y[j + 1]]);
    if (!get(i - 1, j)) add([X[i], Y[j + 1]], [X[i], Y[j]]);
  }
  if (!cnt) return "全部消えてしまいます";
  for (const l of out.values()) if (l.length > 1) return "角だけでつながる形になるので、消す範囲を少しずらしてください";
  const first = out.keys().next().value.split(",").map(Number), path = [first];
  let cur = first;
  for (let g = 0; g <= cnt + 1; g++){
    const nx2 = (out.get(cur.join(",")) || [])[0]; if (!nx2) return "形をうまく作れませんでした";
    cur = nx2; if (cur[0] === first[0] && cur[1] === first[1]) break; path.push(cur);
  }
  if (path.length !== cnt) return "穴があいたり、2つに分かれる消し方はできません。端から消してください";
  const M0 = path.length;
  let V = path.filter((p, k) => { const a = path[(k + M0 - 1) % M0], c = path[(k + 1) % M0]; return !((a[0] === p[0] && p[0] === c[0]) || (a[1] === p[1] && p[1] === c[1])); });
  if (ar <= 0) V.reverse();                       // 元の回り方に合わせる
  let s0 = V.findIndex(q => q[0] === P[0][0] && q[1] === P[0][1]);
  if (s0 < 0){ let bd = Infinity; V.forEach((q, k) => { const d = Math.hypot(q[0] - P[0][0], q[1] - P[0][1]); if (d < bd){ bd = d; s0 = k; } }); }
  V = V.slice(s0).concat(V.slice(0, s0));
  const M = V.length, st = V[0]; let tx = -st[0], ty = -st[1];
  const newE = V.map((a, k) => { const c = V[(k + 1) % M], dx = c[0] - a[0], dy = c[1] - a[1]; return {d: dx > 0 ? "R" : dx < 0 ? "L" : dy > 0 ? "D" : "U", v: Math.round(Math.abs(dx || dy)), set: true}; });
  // 古い辺と同じ線の上にある、新しい辺を探す
  const onLine = oi => {
    const e0 = S.edges[oi], A = P[oi], dv = NT_VEC[e0.d], res = [];
    newE.forEach((ne, k) => {
      if (ne.d !== e0.d) return; const a = V[k];
      if (dv[0] ? Math.abs(a[1] - A[1]) > 0.5 : Math.abs(a[0] - A[0]) > 0.5) return;
      const t0 = (a[0] - A[0]) * dv[0] + (a[1] - A[1]) * dv[1]; res.push({k, t0, t1: t0 + ne.v});
    });
    return res;
  };
  const whole = oi => { const L = S.edges[oi].v; let best = -1, bo = 0.5; onLine(oi).forEach(q => { const o = Math.min(q.t1, L) - Math.max(q.t0, 0); if (o > bo){ bo = o; best = q.k; } }); return best; };
  pushUndo();
  if (pre) pre();
  let dropped = 0;
  const sashes = [];
  S.sashes.forEach(sa => {
    const hostE = sa.host && sa.host.t === "e";
    const cur2 = hostE ? sa.host.i : (typeof sa.wall === "number" ? sa.wall : -1);
    if (cur2 < 0 || cur2 >= N){ sashes.push(sa); return; }
    if (!hostE){ const k = whole(cur2); sa.wall = k < 0 ? 0 : k; sashes.push(sa); return; }
    const p0 = sa.pos || 0, p1 = p0 + (sa.w || 0), L = onLine(cur2);
    let hit = L.find(q => q.t0 <= p0 + 1 && q.t1 >= p1 - 1);
    if (hit){ sa.pos = p0 - hit.t0; }
    else {
      let bo = 0.5; L.forEach(q => { const o = Math.min(q.t1, p1) - Math.max(q.t0, p0); if (o > bo){ bo = o; hit = q; } });
      if (!hit){ dropped++; return; }
      sa.pos = Math.max(0, Math.min(Math.max(p0, hit.t0) - hit.t0, (hit.t1 - hit.t0) - (sa.w || 0)));
    }
    sa.host.i = hit.k; sa.wall = hit.k; sashes.push(sa);
  });
  S.sashes = sashes;
  S.fx = (S.fx || []).filter(f => { if (typeof f.w === "number" && f.w >= 0 && f.w < 100){ const k = f.w < N ? whole(f.w) : -1; if (k < 0) return false; f.w = k; } return true; });
  if (S.house >= 0) S.house = S.house < N ? whole(S.house) : -1;
  /* CAD-477：階が2つ以上の時は、物を動かさず、外形の始点（S.po）をずらす（1階と2階の位置関係を崩さない） */
  if (Array.isArray(S.fl) && S.fl.length > 1){ if (st[0] || st[1]) S.po = [st[0], st[1]]; else delete S.po; tx = 0; ty = 0; }
  else delete S.po;
  if (tx || ty){
    (S.parts2D || []).forEach(q => { q.x1 += tx; q.x2 += tx; q.y1 += ty; q.y2 += ty; });
    (S.tatami || []).forEach(q => { q.x0 += tx; q.x1 += tx; q.y0 += ty; q.y1 += ty; });
    (S.tenken || []).forEach(o => { o.x += tx; o.y += ty; });
    (S.lights || []).forEach(l => { l.x += tx; l.y += ty; });
  }
  if (tx || ty) (S.zones || []).forEach(z => { z.x0 += tx; z.x1 += tx; z.y0 += ty; z.y1 += ty; });
  S.edges = newE;
  solve(); save();
  return {ok: true, dropped};
}
(() => {
  const slot = $("slotM"); if (!slot) return;
  slot.addEventListener("pointerdown", e => {
    if (!eraMode || !HB.__pageM || (e.target.closest && e.target.closest("button"))) return;
    e.preventDefault(); e.stopPropagation();
    try { slot.setPointerCapture(e.pointerId); } catch(er){}
    const p = planPt(e); eraInk = {id: e.pointerId, sv: [p], mm: [toMM(p)]};
    const pl = document.createElementNS("http://www.w3.org/2000/svg", "polyline"); pl.id = "eraInk";
    pl.setAttribute("fill", "rgba(198,40,40,.12)"); pl.setAttribute("stroke", "#C62828"); pl.setAttribute("stroke-width", "10"); pl.setAttribute("stroke-opacity", ".45"); pl.setAttribute("stroke-linecap", "round"); pl.setAttribute("stroke-linejoin", "round");
    $("plan").appendChild(pl); eraInk.el = pl;
  }, true);
  slot.addEventListener("pointermove", e => {
    if (!eraInk || e.pointerId !== eraInk.id) return; e.preventDefault(); e.stopPropagation();
    const p = planPt(e), l = eraInk.sv[eraInk.sv.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) < 2) return;
    eraInk.sv.push(p); eraInk.mm.push(toMM(p)); eraInk.el.setAttribute("points", eraInk.sv.map(q => q.join(",")).join(" "));
  }, true);
  const end = e => {
    if (!eraInk || e.pointerId !== eraInk.id) return; e.stopPropagation();
    const mm = eraInk.mm; eraInk.el.remove(); eraInk = null;
    if (mm.length < 6){ toast("消したい所を、指でなぞってください"); return; }
    const r = eraFromStroke(mm); if (!r){ toast("もう少し大きくなぞってください"); return; }
    const b0 = bbox(), w = Math.min(r.x1, b0.x1) - Math.max(r.x0, b0.x0), h = Math.min(r.y1, b0.y1) - Math.max(r.y0, b0.y0);
    const res = eraseRect(r);
    if (typeof res === "string"){ toast(res); return; }
    eraOff(); drawToolsUI(); drawPlan();
    toast(`${fmt(w)}×${fmt(h)} を消しました${res.dropped ? `（消えた壁の窓・ドア ${res.dropped}個は外しました）` : ""}`);
  };
  slot.addEventListener("pointerup", end, true); slot.addEventListener("pointercancel", end, true);
})();
/* ---------- 囲む：畳・土間・水回り・収納・部屋・消す を1つの操作に統一 ---------- */
const f5 = v => fmt(v, Number.isInteger(v) ? 0 : 1);
// [名前, 塗り色, 文字色, 見積の項目（なければnull）]
const ZT = {doma: ["土間", "#D9BF98", "#6B4F2A", "doma"], ub: ["浴室", "#BFDCEF", "#1F5F8B", "ub"], toilet: ["トイレ", "#CFE8E0", "#2F6B5F", "toilet"], closet: ["収納", "#F2D9B8", "#9A5B14", null], hall: ["廊下", "#E6DDF2", "#5B4A7A", null], stair: ["階段室", "#EADFCB", "#7A5A2A", null]};
const ENCL_TYPES = [["tatami", "畳"], ["doma", "土間"], ["closet", "収納"], ["hall", "廊下"], ["stair", "階段"], ["room", "部屋"], ["erase", "外周消"], ["cut", "配置消"]];
let enclMode = false, encl = null, enclInk = null, enclNew = false;
function enclReset(){
  HB.__flEncl507 = false;   /* CAD-507：床の囲みの印も外す */
  enclMode = false; encl = null; document.body.classList.remove("enclmode"); if ($("enclBar")) $("enclBar").hidden = true;
  try { if (HB.__syncEncl185) HB.__syncEncl185(); } catch(e){}   /* 旧 blk83 後段：囲み編集の同期（HB.__syncEncl185＝sync185 本体そのもの） */
}
function enclOff(){ enclReset(); drawToolsUI(); drawPlan(); }
const zid = () => "z" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
function hallSvg(z, P, a, b, t){
  const x0 = Math.min(a[0], b[0]), y0 = Math.min(a[1], b[1]), wp = Math.abs(b[0] - a[0]), hp = Math.abs(b[1] - a[1]);
  const others = (S.zones || []).filter(q => q !== z && q.k === "hall");
  const inside = (x, y) => others.some(q => x >= q.x0 - 1 && x <= q.x1 + 1 && y >= q.y0 - 1 && y <= q.y1 + 1);
  let ln = "";
  [[z.x0, z.y0, z.x1, z.y0, 1], [z.x0, z.y1, z.x1, z.y1, 1], [z.x0, z.y0, z.x0, z.y1, 0], [z.x1, z.y0, z.x1, z.y1, 0]].forEach(([x1, y1, x2, y2, hz]) => {
    const len = hz ? x2 - x1 : y2 - y1, n = Math.max(1, Math.round(len / 50)); let cur = null;
    const at = f => hz ? P([x1 + (x2 - x1) * f, y1]) : P([x1, y1 + (y2 - y1) * f]);
    const flush = () => { if (!cur) return; const p1 = at(cur[0]), p2 = at(cur[1]); ln += `<line x1="${p1[0]}" y1="${p1[1]}" x2="${p2[0]}" y2="${p2[1]}" stroke="${t[2]}" stroke-width="1.5"/>`; cur = null; };
    for (let k = 0; k < n; k++){ const t0 = k / n, t1 = (k + 1) / n, mx = hz ? x1 + (x2 - x1) * (t0 + t1) / 2 : x1, my = hz ? y1 : y1 + (y2 - y1) * (t0 + t1) / 2; if (!inside(mx, my)){ if (!cur) cur = [t0, t1]; else cur[1] = t1; } else flush(); }
    flush();
  });
  /* CAD-258：ホール（廊下）にも他のゾーンと同じく名前を出す（従来は塗りだけで名前が無かった） */
  let txt258 = "";
  if (wp >= 30 && hp >= 16) txt258 += `<text x="${x0 + wp / 2}" y="${y0 + hp / 2 + 5}" text-anchor="middle" class="halo" style="font-size:14px;font-weight:900;fill:${t[2]}">${t[0]}</text>`;
  if (wp >= 52 && hp >= 30) txt258 += `<text x="${x0 + wp / 2}" y="${y0 + hp / 2 + 20}" text-anchor="middle" class="halo" style="font-size:10.5px;font-weight:800;fill:${t[2]}">${f5(z.x1 - z.x0)}×${f5(z.y1 - z.y0)}</text>`;
  return `<g pointer-events="none"><rect x="${x0}" y="${y0}" width="${wp}" height="${hp}" fill="${t[1]}" fill-opacity=".8" shape-rendering="crispEdges"/>${ln}${txt258}</g>`;
}
function zoneSvg(z, P){
  const t = ZT[z.k]; if (!t) return "";
  const a = P([z.x0, z.y0]), b = P([z.x1, z.y1]), cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, wp = Math.abs(b[0] - a[0]), hp = Math.abs(b[1] - a[1]);
  if (z.k === "hall") return hallSvg(z, P, a, b, t);
const rz = z.k === "ub" || z.k === "toilet" || z.k === "stair";
let txt = "";
  if (wp >= 30 && hp >= 16){
    if (!rz) txt += `<text x="${cx}" y="${cy + 5}" text-anchor="middle" class="halo" style="font-size:14px;font-weight:900;fill:${t[2]}">${t[0]}</text>`;
    if (wp >= 52 && hp >= 30) txt += `<text x="${cx}" y="${cy + (rz ? 5 : 20)}" text-anchor="middle" class="halo" style="font-size:10.5px;font-weight:800;fill:${t[2]}">${f5(z.x1 - z.x0)}×${f5(z.y1 - z.y0)}</text>`;
  }
  if (z.k === "ub" && HB.__doorSvg205){ try { txt += HB.__doorSvg205(z, P, wp, hp); } catch(e){} }   /* CAD-205：浴室の入口マーク（建具の記号とは別の見た目） */
  return `<g pointer-events="none"><rect x="${Math.min(a[0], b[0])}" y="${Math.min(a[1], b[1])}" width="${wp}" height="${hp}" fill="${t[1]}" fill-opacity=".8" stroke="${t[2]}" stroke-width="1.5"/>${txt}</g>`;
}
function enclPrevSvg(P){
  let out = (function(P){
  if (!enclMode || !encl || !encl.r) return "";
  // CAD-159: 囲みを床として決める場面（囲み用の枝分かれバーが開いている時）は、
  // 実際に記録される「なぞった形（raw）」でプレビューする。壁に吸着した四角の
  // ままだと、色の付く四角と記録される範囲が食い違って見えるため。
  // 手直しした後（raw が無い時）と、部屋・ゾーンの場面では従来通り encl.r を出す。
  let r = encl.r;
  if (!encl.edit && encl.raw){
    const eb159 = document.getElementById("enclBranch");
    if (eb159 && eb159.style.display !== "none" && eb159.innerHTML) r = encl.raw;
  }
  const a = P([r.x0, r.y0]), b = P([r.x1, r.y1]), cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2;
  const pick = encl.edit ? encl.edit.type : (encl.pick || "room");
  let fill = "rgba(37,99,176,.14)", fo = "1", stroke = "#2563B0", tcol = "#2563B0", name = "部屋";
  if (ZT[pick]){ fill = ZT[pick][1]; fo = ".8"; stroke = ZT[pick][2]; tcol = ZT[pick][2]; name = ZT[pick][0]; }
  else if (pick === "tatami"){ fill = "#E4E9C4"; fo = ".9"; stroke = "#7E8752"; tcol = "#5B6428"; name = "畳"; }
  else if (pick === "erase" || pick === "cut"){ fill = "rgba(198,40,40,.14)"; stroke = "#C62828"; tcol = "#C62828"; name = pick === "erase" ? "外周消" : "配置消"; }
  else if (pick === "floor507"){ fill = "rgba(242,184,75,.22)"; stroke = "#B7791F"; tcol = "#8A5A12"; name = "床"; }   /* CAD-507：床の囲みは「床」と出す（部屋ではない） */
  return `<g pointer-events="none"><rect x="${a[0]}" y="${a[1]}" width="${b[0] - a[0]}" height="${b[1] - a[1]}" fill="${fill}" fill-opacity="${fo}" stroke="${stroke}" stroke-width="3" stroke-dasharray="8 5"/><text x="${cx}" y="${cy + 1}" text-anchor="middle" class="halo" style="font-size:15px;font-weight:900;fill:${tcol}">${name}</text><text x="${cx}" y="${cy + 17}" text-anchor="middle" class="halo" style="font-size:10.5px;font-weight:800;fill:${tcol}">${f5(r.x1 - r.x0)}×${f5(r.y1 - r.y0)}</text></g>`;
  })(P);
  if (HB.__enclPrevSeg77){   /* 旧 blk77 後段：囲み編集中は最初の text を仕上げ名に差し替え（原文 verbatim） */
    try {
        if (typeof encl !== "undefined" && encl && encl.edit && encl.edit.fl177 && out){
          var nm = encl.edit.flName || "";
          if (nm) out = out.replace(/(<text[^>]*>)[^<]*<\/text>/, "$1" + nm + "</text>");
        }
    } catch(e){}
  }
  return out;
}
// CAD-141: 床レコードの複製。det は参照共有にしない（切れ端の片方を決め直すと
// もう片方まで変わるため。検査1110 指摘7）。四角の複製は Object.assign の代わりにこれを使う。
function cpRec141(a, patch){
  const q = Object.assign({}, a, patch || {});
  if (a && a.det) q.det = JSON.parse(JSON.stringify(a.det));
  return q;
}
// 四角 a から 四角 r を引いた残り
function rectSub(a, r){
  const ix0 = Math.max(a.x0, r.x0), ix1 = Math.min(a.x1, r.x1), iy0 = Math.max(a.y0, r.y0), iy1 = Math.min(a.y1, r.y1);
  if (ix0 >= ix1 || iy0 >= iy1) return [a];
  const out = [];
  if (iy0 > a.y0) out.push(cpRec141(a, {y1: iy0}));
  if (iy1 < a.y1) out.push(cpRec141(a, {y0: iy1}));
  if (ix0 > a.x0) out.push(cpRec141(a, {x1: ix0, y0: iy0, y1: iy1}));
  if (ix1 < a.x1) out.push(cpRec141(a, {x0: ix1, y0: iy0, y1: iy1}));
  return out.filter(q => q.x1 - q.x0 >= 100 && q.y1 - q.y0 >= 100);
}
// 畳・土間などの割り当てから、囲んだ範囲を切り取る
function cutAssign(r){
  S.tatami = (S.tatami || []).flatMap(a => rectSub(a, r));
  const zs = [];
  (S.zones || []).forEach(z => { const parts = rectSub(z, r); parts.forEach((q, k) => { if (k > 0 || q === z) { if (k > 0) q.id = zid(); } zs.push(q); }); });
  S.zones = zs;
}
// 土間・UB・トイレの広さや数を、見積の項目に反映する
function syncZoneExtras(){
  S.zones = S.zones || []; S.extras = S.extras || [];
  const byId = {}; S.zones.forEach(z => { byId[z.id] = z; });
  S.extras = S.extras.filter(e => { if (!e.zid) return true; const z = byId[e.zid]; return z && ZT[z.k] && ZT[z.k][3] === e.k; });
  S.zones.forEach(z => {
    const k = ZT[z.k] && ZT[z.k][3]; if (!k) return;
    const w = (z.x1 - z.x0) / 1000, h = (z.y1 - z.y0) / 1000;
    let e = S.extras.find(x => x.zid === z.id);
    if (!e){ e = normEx({k, zid: z.id}); if (S.mode === "zo"){ if (k === "ub") e.tear = false; if (k === "toilet"){ e.nw = true; e.cf = false; e.cross = false; e.acc = false; } } S.extras.push(e); }
    if (k === "doma"){ e.L = Math.round(h * 100) / 100; e.W = Math.round(w * 100) / 100; }
    if (k === "toilet"){ e.fa = Math.round(w * h * 100) / 100; e.n = 1; }
    if (k === "ub") e.n = 1;
  });
}
// 囲んだ四角の4辺のうち、まだ壁が無い所に間仕切りを入れる（＝そこが1つの部屋になる）
function roomWalls(r, isNew){
  const P = pts(), N = P.length, segs = (S.parts2D || []).filter(q => pState(q) !== "remove");
  const onPoly = (x, y) => P.some((a, i) => { const c = P[(i + 1) % N]; if (Math.abs(a[0] - c[0]) < 1) return Math.abs(x - a[0]) < 1 && y >= Math.min(a[1], c[1]) - 1 && y <= Math.max(a[1], c[1]) + 1; return Math.abs(y - a[1]) < 1 && x >= Math.min(a[0], c[0]) - 1 && x <= Math.max(a[0], c[0]) + 1; });
  const onPart = (x, y) => segs.some(q => Math.abs(q.x1 - q.x2) < 1 ? (Math.abs(x - q.x1) < 1 && y >= Math.min(q.y1, q.y2) - 1 && y <= Math.max(q.y1, q.y2) + 1) : (Math.abs(y - q.y1) < 1 && x >= Math.min(q.x1, q.x2) - 1 && x <= Math.max(q.x1, q.x2) + 1));
  const added = [];
  const side = (horiz, c, lo, hi) => {
    const brk = new Set([lo, hi]);
    P.forEach(a => { const v = horiz ? a[0] : a[1]; if (v > lo && v < hi) brk.add(v); });
    segs.concat(added).forEach(q => [[q.x1, q.y1], [q.x2, q.y2]].forEach(([x, y]) => { const v = horiz ? x : y; if (v > lo && v < hi) brk.add(v); }));
    const B = [...brk].sort((a, b) => a - b); let cur = null; const runs = [];
    for (let k = 0; k < B.length - 1; k++){
      const m = (B[k] + B[k + 1]) / 2, x = horiz ? m : c, y = horiz ? c : m;
      const need = inside([x, y], P) && !onPoly(x, y) && !onPart(x, y) && !added.some(q => Math.abs(q.x1 - q.x2) < 1 ? (Math.abs(x - q.x1) < 1 && y >= Math.min(q.y1, q.y2) - 1 && y <= Math.max(q.y1, q.y2) + 1) : (Math.abs(y - q.y1) < 1 && x >= Math.min(q.x1, q.x2) - 1 && x <= Math.max(q.x1, q.x2) + 1));
      if (need){ if (!cur) cur = [B[k], B[k + 1]]; else cur[1] = B[k + 1]; } else if (cur){ runs.push(cur); cur = null; }
    }
    if (cur) runs.push(cur);
    runs.forEach(([a, b]) => added.push(horiz ? {x1: a, y1: c, x2: b, y2: c, isNew} : {x1: c, y1: a, x2: c, y2: b, isNew}));
  };
  side(true, r.y0, r.x0, r.x1); side(true, r.y1, r.x0, r.x1); side(false, r.x0, r.y0, r.y1); side(false, r.x1, r.y0, r.y1);
  return added;
}
// 部屋（壁で囲んだ四角）をタップしたとき、その部屋の範囲を取り出す
function roomRectAt(x, y){
  const R = roomsCalc(), rm = roomAt(x, y); if (!rm) return null;
  let i0 = 1e9, i1 = -1, j0 = 1e9, j1 = -1;
  rm.cells.forEach(c => { const i = c % R.NX, j = (c - i) / R.NX; i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j); });
  if (rm.cells.length !== (i1 - i0 + 1) * (j1 - j0 + 1)) return {bad: true, cid: rm.cid};
  let r = {x0: R.b.x0 + i0 * R.st, x1: R.b.x0 + (i1 + 1) * R.st, y0: R.b.y0 + j0 * R.st, y1: R.b.y0 + (j1 + 1) * R.st};
  const P = pts(), vl = [], hl = [];
  P.forEach((a, k) => { const c = P[(k + 1) % P.length]; if (Math.abs(a[0] - c[0]) < 1) vl.push([a[0], Math.min(a[1], c[1]), Math.max(a[1], c[1])]); else if (Math.abs(a[1] - c[1]) < 1) hl.push([a[1], Math.min(a[0], c[0]), Math.max(a[0], c[0])]); });
  (S.parts2D || []).forEach(q => { if (pState(q) === "remove") return; if (Math.abs(q.x1 - q.x2) < 1) vl.push([q.x1, Math.min(q.y1, q.y2), Math.max(q.y1, q.y2)]); else if (Math.abs(q.y1 - q.y2) < 1) hl.push([q.y1, Math.min(q.x1, q.x2), Math.max(q.x1, q.x2)]); });
  const snap = (v, lines, lo, hi) => { let best = v, bd = 130; lines.forEach(([p, a, b]) => { if (b < lo + 1 || a > hi - 1) return; const d = Math.abs(p - v); if (d < bd){ bd = d; best = p; } }); return best; };
  return {x0: snap(r.x0, vl, r.y0, r.y1), x1: snap(r.x1, vl, r.y0, r.y1), y0: snap(r.y0, hl, r.x0, r.x1), y1: snap(r.y1, hl, r.x0, r.x1), cid: rm.cid};
}
function enclStartRoom(rr){
  encl = {r: {x0: rr.x0, y0: rr.y0, x1: rr.x1, y1: rr.y1, ax0: false, ax1: false, ay0: false, ay1: false}, edit: {kind: "room", cid: rr.cid, rec: (S.roomRecs || []).find(x => Math.abs(x.x0 - rr.x0) < 5 && Math.abs(x.y0 - rr.y0) < 5 && Math.abs(x.x1 - rr.x1) < 5 && Math.abs(x.y1 - rr.y1) < 5) || null, orig: {x0: rr.x0, y0: rr.y0, x1: rr.x1, y1: rr.y1}, type: "room"}};
  drawEnclBar(); drawPlan();
}
// 直した範囲で、部屋の壁を作り直す。隣の四角い部屋（Aなど）の壁は残す。範囲が隣の部屋に被る分は、隣の部屋が小さくなる
function enclRoomApply(type){
  const ed = encl.edit, o = ed.orig, r = encl.r, n = {x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1}, E = 2, R0 = roomsCalc();
  pushUndo(); S.parts2D = S.parts2D || [];
  const isV = q => Math.abs(q.x1 - q.x2) < 1, isH = q => Math.abs(q.y1 - q.y2) < 1;
  const onSide = q => {
    if (isV(q)){ const a = Math.min(q.y1, q.y2), b = Math.max(q.y1, q.y2); return (Math.abs(q.x1 - o.x0) < E || Math.abs(q.x1 - o.x1) < E) && a >= o.y0 - E && b <= o.y1 + E; }
    if (isH(q)){ const a = Math.min(q.x1, q.x2), b = Math.max(q.x1, q.x2); return (Math.abs(q.y1 - o.y0) < E || Math.abs(q.y1 - o.y1) < E) && a >= o.x0 - E && b <= o.x1 + E; }
    return false;
  };
  const shared = q => {
    if (q.rid) return !(ed.rec && ed.rec.rid === q.rid);
    const d2 = R0.st * 2, v = isV(q), mx = (q.x1 + q.x2) / 2, my = (q.y1 + q.y2) / 2;
    const ps = v ? [[q.x1 - d2, my], [q.x1 + d2, my]] : [[mx, q.y1 - d2], [mx, q.y1 + d2]];
    return ps.some(([px, py]) => { const rr = roomRectAt(px, py); if (!rr || rr.bad || rr.cid === ed.cid) return false; return v ? (Math.abs(rr.x0 - q.x1) < 5 || Math.abs(rr.x1 - q.x1) < 5) : (Math.abs(rr.y0 - q.y1) < 5 || Math.abs(rr.y1 - q.y1) < 5); });
  };
  const gone = S.parts2D.filter(q => onSide(q) && !shared(q)), isNew = gone.length ? !!gone[0].isNew : enclNew;
  S.parts2D = S.parts2D.filter(q => !gone.includes(q));
  const rid = ed.rec ? ed.rec.rid : "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 4);
  if (type === "del"){ S.roomRecs = (S.roomRecs || []).filter(x => x.rid !== rid); enclFinish("部屋の壁を消しました"); return; }
  // 新しい範囲の中に入る壁は、範囲の外の部分だけ残す（被った部屋は、その分小さくなる）
  const out = [];
  S.parts2D.forEach(q => {
    if (isV(q) && q.x1 > n.x0 + E && q.x1 < n.x1 - E){
      const a = Math.min(q.y1, q.y2), b = Math.max(q.y1, q.y2), keep = [];
      if (a < n.y0 - E) keep.push([a, Math.min(b, n.y0)]); if (b > n.y1 + E) keep.push([Math.max(a, n.y1), b]);
      keep.forEach(([s0, s1]) => { if (s1 - s0 > 1) out.push(Object.assign({}, q, {y1: s0, y2: s1})); }); return;
    }
    if (isH(q) && q.y1 > n.y0 + E && q.y1 < n.y1 - E){
      const a = Math.min(q.x1, q.x2), b = Math.max(q.x1, q.x2), keep = [];
      if (a < n.x0 - E) keep.push([a, Math.min(b, n.x0)]); if (b > n.x1 + E) keep.push([Math.max(a, n.x1), b]);
      keep.forEach(([s0, s1]) => { if (s1 - s0 > 1) out.push(Object.assign({}, q, {x1: s0, x2: s1})); }); return;
    }
    out.push(q);
  });
  S.parts2D = out;
  roomWalls(n, isNew).forEach(q => { q.rid = rid; S.parts2D.push(q); });
  S.roomRecs = (S.roomRecs || []).filter(x => x.rid !== rid).concat([{rid, x0: n.x0, y0: n.y0, x1: n.x1, y1: n.y1}]);
  enclFinish(`部屋を直しました ${f5(n.x1 - n.x0)}×${f5(n.y1 - n.y0)}`);
}
// 直している部屋に被っている、ほかの四角い部屋の名前
function enclOverlaps(){
  if (!encl || !encl.edit || encl.edit.kind !== "room" || !encl.r) return [];
  const R = roomsCalc(), r = encl.r, own = encl.edit.cid, hit = new Map();
  for (let j = 0; j < R.NY; j++) for (let i = 0; i < R.NX; i++){
    const cid = R.comp[j * R.NX + i]; if (cid == null || cid < 0 || cid === own) continue;
    const x = R.b.x0 + (i + 0.5) * R.st, y = R.b.y0 + (j + 0.5) * R.st;
    if (x > r.x0 + 1 && x < r.x1 - 1 && y > r.y0 + 1 && y < r.y1 - 1) hit.set(cid, (hit.get(cid) || 0) + 1);
  }
  return [...hit.entries()].filter(([cid, k]) => { const rm = R.byCid[cid]; if (!rm || k < 4) return false; let i0 = 1e9, i1 = -1, j0 = 1e9, j1 = -1; rm.cells.forEach(c => { const i = c % R.NX, j = (c - i) / R.NX; i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j); }); return rm.cells.length === (i1 - i0 + 1) * (j1 - j0 + 1); }).map(([cid]) => roomLbl(R.byCid[cid])).filter(Boolean);
}
// 部屋ごとの「工事なし」の切り替え（床・壁・天井をすべて工事なしにして、図に赤いバッテンを出す）
function roomIsNoWork(rm){ const f = rm && roomFinOf(rm); return !!f && f.f === "none" && f.w === "none" && f.c === "none"; }
function roomNoWorkToggle(cid){
  const R = roomsCalc(), rm = R.byCid[cid]; if (!rm) return;
  const was = roomIsNoWork(rm);
  const at = e => { const i = Math.floor((e.p[0] - R.b.x0) / R.st), j = Math.floor((e.p[1] - R.b.y0) / R.st); return i >= 0 && j >= 0 && i < R.NX && j < R.NY && R.comp[j * R.NX + i] === rm.cid; };
  const cur = Object.assign({}, roomFinOf(rm) || {}); delete cur.p; delete cur.auto; delete cur.manual;
  S.roomFin = (S.roomFin || []).filter(e => !at(e));
  if (!was){ S.roomFin.push(Object.assign({p: rm.p.slice()}, cur, {f: "none", w: "none", c: "none"})); }
  else {
    ["f", "w", "c"].forEach(k => { if (cur[k] === "none") delete cur[k]; });
    if (cur.f || cur.w || cur.c || cur.rr || roomZoneKind(rm) === "ub") S.roomFin.push(Object.assign({p: rm.p.slice(), manual: true}, cur));
  }
  save(); drawPlan(); drawEnclBar(); toast(was ? "工事ありに戻しました" : "この部屋は工事なしにしました");
}
function enclNoWorkRow(){
  if (!encl || !encl.edit || encl.edit.kind !== "room") return "";
  const rm = roomsCalc().byCid[encl.edit.cid], off = roomIsNoWork(rm);
  return `<div class="ecd" style="grid-template-columns:1fr;margin-top:6px"><button id="ecNo" type="button" style="${off ? "" : "color:#C62828"}"><b style="font-size:15px">${off ? "工事ありに戻す" : "この部屋は工事なし（赤いバッテン）"}</b></button></div>`;
}
// 囲んだ範囲の1辺を、いちばん近い壁・外周・ほかの部屋（土間など）まで伸ばす。すでにぶつかっている辺は、1ピッチずつ縮める
const ENC_STEPS = [10, 50, 100, 227.5, 455, 910];
let ENC_STEP = (() => { try { const v = +localStorage.getItem("yubi-encstep"); return ENC_STEPS.includes(v) ? v : 227.5; } catch(e){ return 227.5; } })();
function enclStop(dir){
  const r = encl && encl.r; if (!r) return null;
  const b = bbox(), h = dir === "l" || dir === "r", E = 2; let best = {l: b.x0, r: b.x1, u: b.y0, d: b.y1}[dir];
  const take = v => { if (dir === "l" || dir === "u") best = Math.max(best, v); else best = Math.min(best, v); };
  (S.zones || []).forEach(z => {
    if (h ? !(z.y0 < r.y1 - E && z.y1 > r.y0 + E) : !(z.x0 < r.x1 - E && z.x1 > r.x0 + E)) return;
    if (dir === "l" && z.x1 <= r.x0 + E) take(z.x1); if (dir === "r" && z.x0 >= r.x1 - E) take(z.x0);
    if (dir === "u" && z.y1 <= r.y0 + E) take(z.y1); if (dir === "d" && z.y0 >= r.y1 - E) take(z.y0);
  });
  const P = pts();
  for (let i = 0; i < P.length; i++){
    const a = P[i], c = P[(i + 1) % P.length];
    if (h && a[0] === c[0] && Math.min(a[1], c[1]) < r.y1 - E && Math.max(a[1], c[1]) > r.y0 + E){ const x = a[0]; if (dir === "l" && x <= r.x0 + E) take(x); if (dir === "r" && x >= r.x1 - E) take(x); }
    if (!h && a[1] === c[1] && Math.min(a[0], c[0]) < r.x1 - E && Math.max(a[0], c[0]) > r.x0 + E){ const y = a[1]; if (dir === "u" && y <= r.y0 + E) take(y); if (dir === "d" && y >= r.y1 - E) take(y); }
  }
  const own = !!(encl.edit && encl.edit.kind === "room"), cv = {l: r.x0, r: r.x1, u: r.y0, d: r.y1}[dir];
  (S.parts2D || []).forEach(q => {
    if (pState(q) === "remove") return;
    const vert = Math.abs(q.x1 - q.x2) < 1, horz = Math.abs(q.y1 - q.y2) < 1;
    if (h && vert && Math.min(q.y1, q.y2) < r.y1 - E && Math.max(q.y1, q.y2) > r.y0 + E){ const x = q.x1; if (own && Math.abs(x - cv) < E) return; if (dir === "l" && x <= r.x0 + E) take(x); if (dir === "r" && x >= r.x1 - E) take(x); }
    if (!h && horz && Math.min(q.x1, q.x2) < r.x1 - E && Math.max(q.x1, q.x2) > r.x0 + E){ const y = q.y1; if (own && Math.abs(y - cv) < E) return; if (dir === "u" && y <= r.y0 + E) take(y); if (dir === "d" && y >= r.y1 - E) take(y); }
  });
  return {best, cur: {l: r.x0, r: r.x1, u: r.y0, d: r.y1}[dir]};
}
function enclShrinks(dir){ const s = enclStop(dir); return !!s && ((encl.shr && encl.shr[dir]) || Math.abs(s.best - s.cur) < 1); }
const enclExLabel = dir => enclShrinks(dir) ? "縮める " + ENC_STEP + "mm" : "壁まで伸ばす";
function enclExtend(dir){
  const r = encl && encl.r; if (!r) return;
  encl.raw = null; // CAD-158: 手で直したら、なぞった形ではなく今の四角を使う
  if (enclShrinks(dir)){
    const v = ENC_STEP, bad = ((dir === "l" || dir === "r") ? r.x1 - r.x0 : r.y1 - r.y0) - v < 50;
    if (bad){ toast("これ以上小さくできません"); return; }
    // 壁に接している辺はそのまま。反対側の辺が、その壁のほうへ縮む
    if (dir === "l"){ r.x1 -= v; r.ax1 = false; } else if (dir === "r"){ r.x0 += v; r.ax0 = false; } else if (dir === "u"){ r.y1 -= v; r.ay1 = false; } else { r.y0 += v; r.ay0 = false; }
    encl.shr = {[dir]: true};
  } else {
    const s = enclStop(dir);
    if (dir === "l"){ r.x0 = s.best; r.ax0 = true; } else if (dir === "r"){ r.x1 = s.best; r.ax1 = true; } else if (dir === "u"){ r.y0 = s.best; r.ay0 = true; } else { r.y1 = s.best; r.ay1 = true; }
    encl.shr = {};
    if (encl.edit && encl.edit.kind === "room"){ const R = roomsCalc(), hz = dir === "l" || dir === "r", mid = hz ? (r.y0 + r.y1) / 2 : (r.x0 + r.x1) / 2, off = {l: -2, r: 2, u: -2, d: 2}[dir] * R.st, nb = roomRectAt(hz ? s.best + off : mid, hz ? mid : s.best + off); if (nb && !nb.bad && nb.cid !== encl.edit.cid){ const nm = roomLbl(R.byCid[nb.cid]); toast(`${nm}の壁まで伸ばしました`); } }
  }
  drawEnclBar(); drawPlan();
}
// 囲んだ範囲を直す（幅・奥行・左から・上から）
function enclEdit(k, v){ if (encl){ encl.shr = {}; encl.raw = null; }
  const r = encl.r, b = bbox(), w = r.x1 - r.x0, h = r.y1 - r.y0;
  if (k === "w"){ if (r.ax1 && !r.ax0) r.x0 = r.x1 - v; else r.x1 = r.x0 + v; }
  else if (k === "h"){ if (r.ay1 && !r.ay0) r.y0 = r.y1 - v; else r.y1 = r.y0 + v; }
  else if (k === "x"){ r.x0 = b.x0 + v; r.x1 = r.x0 + w; r.ax0 = r.ax1 = false; }
  else if (k === "y"){ r.y0 = b.y0 + v; r.y1 = r.y0 + h; r.ay0 = r.ay1 = false; }
  r.x0 = Math.max(b.x0, r.x0); r.x1 = Math.min(b.x1, r.x1); r.y0 = Math.max(b.y0, r.y0); r.y1 = Math.min(b.y1, r.y1);
  if (r.x1 - r.x0 < 50 || r.y1 - r.y0 < 50){ toast("その寸法だと図からはみ出します"); r.x0 = Math.max(b.x0, r.x1 - w); r.y0 = Math.max(b.y0, r.y1 - h); }
}
// 外周の中に入る部分だけを、四角に分けて返す
function clipRectToPoly(a){
  const P = pts();
  const X = [...new Set(P.map(q => q[0]).concat([a.x0, a.x1]))].filter(v => v >= a.x0 && v <= a.x1).sort((p, q) => p - q);
  const Y = [...new Set(P.map(q => q[1]).concat([a.y0, a.y1]))].filter(v => v >= a.y0 && v <= a.y1).sort((p, q) => p - q);
  const nx = X.length - 1, ny = Y.length - 1; if (nx < 1 || ny < 1) return [];
  const g = []; let all = true;
  for (let j = 0; j < ny; j++){ g[j] = []; for (let i = 0; i < nx; i++){ g[j][i] = inside([(X[i] + X[i + 1]) / 2, (Y[j] + Y[j + 1]) / 2], P); if (!g[j][i]) all = false; } }
  if (all) return [a];
  const rects = []; let open = new Map();
  for (let j = 0; j < ny; j++){
    const next = new Map();
    for (let i = 0; i < nx;){
      if (!g[j][i]){ i++; continue; }
      const i0 = i; while (i < nx && g[j][i]) i++;
      const key = i0 + "-" + i, o = open.get(key);
      if (o){ o.y1 = Y[j + 1]; next.set(key, o); } else next.set(key, {x0: X[i0], x1: X[i], y0: Y[j], y1: Y[j + 1]});
    }
    open.forEach((o, k) => { if (!next.has(k)) rects.push(o); });
    open = next;
  }
  open.forEach(o => rects.push(o));
  return rects.filter(q => q.x1 - q.x0 >= 100 && q.y1 - q.y0 >= 100).map(q => cpRec141(a, q));
}
