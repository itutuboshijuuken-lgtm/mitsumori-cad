
/* ---------- 照明（DL/CL）も、ほかの物と同じ操作盤：十字キー・✓決定・消す・状態 ---------- */
function drawSelBarL(bar){
  const l = S.lights[sel.i], title = `${LTN[l.k]}（${LTA[l.act || "new"]}）`;
  if (HOLD.dir && bar.dataset.k === sel.t + sel.i && bar.firstElementChild){ const t = bar.querySelector(".r1 > span"); if (t) t.textContent = title; return; }
  bar.dataset.k = sel.t + sel.i;
  bar.innerHTML = `<div class="r1"><span>${title}</span><span class="r1b"><button id="sbOk" type="button" style="background:#2563B0;color:#fff;border-color:#2563B0;min-width:72px;min-height:36px;font-size:15px">OK</button><button id="sbDel" class="del" type="button">消す</button><button id="sbClose" type="button" aria-label="選択をやめる">✕</button></span></div>
    <div class="sbw"><div class="sbL o"><button id="sbStep" class="stp" type="button">${selStep}mm</button><button id="sbLS" type="button">${LTA[l.act || "new"]} ▸</button><button id="sbLK" type="button">${l.k === "down" ? "CLに変える" : l.k === "ceil" ? "レールに変える" : "DLに変える"}</button></div>
    <div class="dpad"><button class="ar" data-ar="0,-1" type="button" aria-label="上へ" style="grid-area:1/2">▲</button><button class="ar" data-ar="-1,0" type="button" aria-label="左へ" style="grid-area:2/1">◀</button><button class="ar" data-ar="1,0" type="button" aria-label="右へ" style="grid-area:2/3">▶</button><button class="ar" data-ar="0,1" type="button" aria-label="下へ" style="grid-area:3/2">▼</button></div>
    <div class="sbR">${l.k === "rail" ? `<button id="sbLRot" type="button">回転</button><button id="sbLLen" type="button">長さ${(l.len || 1500) / 1000}m</button>` : "<span></span>"}<button id="sbUndo" type="button">↶<small>戻す</small></button></div></div>`;
  $("sbClose").onclick = () => { sel = null; drawPlan(); };
  $("sbOk").onclick = () => { sel = null; HB.__put = null; HB.__sashAct = null; HB.__ltAct = null; try { ltTool = null; } catch(er){} try { drawToolsUI(); } catch(er){} drawPlan(); toast("決定しました"); };
  $("sbUndo").onclick = () => $("undoBtn").click();
  $("sbDel").onclick = () => { pushUndo(); S.lights.splice(sel.i, 1); sel = null; save(); drawPlan(); };
  $("sbStep").onclick = () => { selStep = selStep === 5 ? 10 : selStep === 10 ? 100 : selStep === 100 ? 222.5 : selStep === 222.5 ? 455 : 5; bar.dataset.k = ""; drawSelBar(); };
  $("sbLS").onclick = () => { pushUndo(); const A = S.mode === "zo" ? ["new"] : ["new", "remove", "swap"]; l.act = A[(A.indexOf(l.act || "new") + 1) % A.length]; save(); bar.dataset.k = ""; drawPlan(); };
  $("sbLK").onclick = () => { pushUndo(); l.k = l.k === "down" ? "ceil" : l.k === "ceil" ? "rail" : "down"; if (l.k === "rail"){ if (!l.len) l.len = 1500; if (!l.dir) l.dir = "h"; } save(); bar.dataset.k = ""; drawPlan(); };
  if ($("sbLRot")) $("sbLRot").onclick = () => { pushUndo(); l.dir = l.dir === "v" ? "h" : "v"; save(); bar.dataset.k = ""; drawPlan(); };
  if ($("sbLLen")) $("sbLLen").onclick = () => { pushUndo(); const LS = [1000, 1500, 2000, 2500]; l.len = LS[(LS.indexOf(l.len || 1500) + 1) % LS.length]; save(); bar.dataset.k = ""; drawPlan(); };
  const nudge = (dir, first) => { if (first){ pushUndo(); HOLD.lock = false; } else if (HOLD.lock) return; const [ax, ay] = dir.split(",").map(Number); const nx = l.x + ax * selStep, ny = l.y + ay * selStep; if (!HB.__g148 || HB.__g148.in(nx, ny)){ l.x = nx; l.y = ny; } save(); drawPlan(); };
  bar.querySelectorAll("[data-ar]").forEach(b => {
    if (b.dataset.ar === HOLD.dir) b.classList.add("on");
    b.addEventListener("pointerdown", e => { e.preventDefault(); holdStop(); HOLD.dir = b.dataset.ar; const k = sel.t + sel.i; nudge(HOLD.dir, true);
      const t0 = Date.now(); HOLD.t1 = setTimeout(() => { HOLD.t2 = setInterval(() => { if (!sel || sel.t + sel.i !== k || $("selBar").hidden || Date.now() - t0 > 6000) return holdStop(); nudge(HOLD.dir, false); }, 110); }, 400); });
    ["pointerup", "pointercancel", "touchend", "touchcancel"].forEach(ev => b.addEventListener(ev, holdStop));
  });
}
(function(){
  /* 旧 drawSelBar0 ラッパー（別名 g0・照明の振り分けのみ）は段階2で blk02 の統合 drawSelBar0 へ畳み込み済み（振り分け本文は統合側の冒頭へ verbatim 移設）。
     drawSelBarL はこのブロックのトップレベル関数のため残置・無変更。
     このブロックが読み込まれた事を統合側が判別できるよう、印だけを残す（HB 内部専用の印。registry の95種には含めない）。 */
  HB.__dsb0Seg22 = true;
  // 置いてある照明をタップ → 操作盤（今までの小さな選択画面は使わない）
  /* 旧 ltPlanClick ラッパー（別名 lp）は段階1で blk02 の統合 ltPlanClick へ畳み込み済み（段4・本文は統合側に verbatim）。
     このブロックが読み込まれた事を統合側が判別できるよう、印だけを残す（HB 内部専用の印。registry の94種には含めない）。 */
  HB.__ltSeg22 = true;
  // 照明を置いた直後も操作盤を出す（ほかの物と同じ）
  /* 旧 drawPlan ラッパー（別名 dp）は段階1で blk02 の統合 drawPlan へ畳み込み済み（前段として取り込み）。
     クロージャ変数 n0（前回の照明の個数）は HB.__dpN0 へ移した：初期化（null）は元のラッパーと同じく
     このブロックの評価時にここで行い、寿命はページと同じ（統合側は登録が有る時だけ前段を実行する）。
     registry の94種には含めない HB 内部専用の口。 */
  HB.__dpN0 = null;
})();
