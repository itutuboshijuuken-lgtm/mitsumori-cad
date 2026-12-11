
/* CAD-119: 「なぞる」をコンパスの列へ移動＋「消す」道具
   - なぞるボタンは #planBar の右端（#nazoruBtn, data-tt="encl"）。道具タブからは外した。
     動作は従来のタブと同一（enclMode のオン/オフ、チュートリアルの [data-tt="encl"] もこのボタンを指す）。
   - 「消す」ボタンは なぞる の左隣（#delToolBtn）。持っている間は、間取り図の上で
     置いた物（サッシ・間仕切り・設備・垂れ壁＝pickCands の対象）をタップで即削除する。
     削除は pushUndo してから行うので「戻る」で戻せる。置く道具・照明・なぞる等に
     持ち替えたら（drawToolsUI のタイミングで）自動で解除される。 */
(function(){
  "use strict";
  const st = document.createElement("style");
  st.textContent = "#planBar #delToolBtn,#planBar #nazoruBtn{width:auto;padding:0 5px;font-size:12.5px;font-weight:800}"
    + "#planBar #nazoruBtn{font-size:11.5px}"
    + "#planBar #nazoruBtn[aria-pressed=\"true\"]{background:var(--ai);color:#fff;border-color:var(--ai)}"
    + "#toolTabs{grid-template-columns:0.95fr 0.7fr 1.3fr 0.95fr 0.7fr 0.95fr}";
  document.head.appendChild(st);

  HB.__delMode = false;
  HB.__delSet = on => {
    HB.__delMode = !!on;
    const b = document.getElementById("delToolBtn");
    if (b){ b.classList.toggle("armBlink", !!on); b.setAttribute("aria-pressed", on ? "true" : "false"); }
  };

  const nz = document.getElementById("nazoruBtn");
  if (nz) nz.onclick = () => {
    if (HB.__delMode) HB.__delSet(false);
    if (enclMode){ enclOff(); return; }
    enclMode = true; encl = {r: null}; tatMode = false; eraMode = false; ltTool = null; sel = null; enclNew = S.mode === "zo"; toolOpen = null;
    document.body.classList.remove("tatmode", "eramode"); document.body.classList.add("enclmode");
    drawToolsUI(); drawPlan();
  };

  const db = document.getElementById("delToolBtn");
  if (db) db.onclick = () => {
    if (HB.__delMode){ HB.__delSet(false); drawPlan(); return; }
    if (HB.__put) HB.__putOff();
    if (enclMode) enclOff();
    ltTool = null; tatMode = false; eraMode = false; sel = null;
    document.body.classList.remove("tatmode", "eramode");
    HB.__delSet(true);
    drawToolsUI(); drawPlan();
    toast("消す道具：消したい物をタップ");
  };

  /* 置く道具・照明・なぞる等が有効になったら「消す」は自動で外す。なぞるボタンの押下表示も同期 */
  /* 旧 drawToolsUI ラッパー（別名 ui0・後段で消す道具の自動解除となぞる表示の同期）は段階1で blk02 の統合 drawToolsUI へ畳み込み済み（後段として取り込み）。
     後段はこの IIFE の局所関数を使わないため、登録は残さず統合側へ verbatim で移設した（統合側では、このブロックの読み込み済みを HB.__delSet の有無で判別する）。 */

  /* 間取り図のタップで削除（アプリ本体の pointerdown より先に捕捉フェーズで受ける） */
  document.addEventListener("pointerdown", e => {
    if (!HB.__delMode || !HB.__pageM) return;
    if (enclMode || tatMode || eraMode || ltTool || HB.__put || HB.__nbtut) return;
    if (e.button && e.button !== 0) return;
    const svg = document.getElementById("plan");
    if (!svg || !svg.contains(e.target)) return;
    let pk = null, mm = null;
    try { mm = toMM(planPt(e)); const cands = pickCands(mm); pk = cands && cands[0]; } catch(err){}
    /* CAD-169: 照明は pickCands の対象に入っておらず「消す」で消せなかった
       （本人の実機報告 2026-11-11）。照明道具と同じ近さ判定 ltNear で拾い、
       既存の候補より近い時だけ照明を削除対象にする（他の物は従来通り）。 */
    try {
      if (mm && typeof ltNear === "function"){
        const li = ltNear(mm), L = li >= 0 ? (S.lights || [])[li] : null;
        if (L){ const dL = Math.hypot(L.x - mm[0], L.y - mm[1]); if (!pk || dL <= pk.d) pk = {t: "lt", i: li, d: dL}; }
      }
    } catch(err){}
    if (!pk) return;
    e.preventDefault(); e.stopPropagation();
    pushUndo();
    if (pk.t === "p") delPart(pk.i);
    else if (pk.t === "o"){ S.sashes.splice(pk.i, 1); save(); }
    else if (pk.t === "k"){ S.tenken.splice(pk.i, 1); save(); }
    else if (pk.t === "r"){ S.tare.splice(pk.i, 1); save(); }
    else if (pk.t === "lt"){ S.lights.splice(pk.i, 1); save(); }
    sel = null;
    drawPlan();
    toast("消しました（↶で戻せます）");
  }, true);
})();
