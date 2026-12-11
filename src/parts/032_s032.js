
/* ---------- 置く道具を選んでいる時は、間仕切り・壁の線をタップしても「選択」にせず、そこへ置く ---------- */
(function(){
  const armed = () => !enclMode && !HB.__hgMode && ((typeof ltTool !== "undefined" && ltTool) || (HB.__put && typeof toolOpen !== "undefined" && toolOpen === HB.__put.g));
  HB.__armedAny = armed;
  // 置く道具を選んでいる間は、近くの物を拾って選択しない
  /* 旧 pickCands ラッパー（別名 pc・構え中は [] を返す前段ガード）は段階1で blk02 の統合 pickCands へ
     畳み込み済み（ガードとして取り込み。構え判定は上の HB.__armedAny = armed を統合側もそのまま使う）。 */
  let swallow = 0;
  const host = document.getElementById("slotM") || document;
  host.addEventListener("pointerdown", e => {
    swallow = 0;
    if (!armed() || !HB.__pageM) return;
    const t = e.target; if (!t.closest || t.closest("button")) return;
    /* CAD-477：置いた直後の物を押した時は、飲み込まず選択も外さない（コア側のドラッグへ渡す） */
    try {
      if (sel && HB.__grab476 && HB.__grab476 === sel.t + sel.i){
        const opEl477 = t.closest("[data-op]");
        if (sel.t === "o" && opEl477 && +opEl477.dataset.op === sel.i) return;
        if (sel.t === "lt"){ let hitL477 = false; try { hitL477 = ltNear(toMM(planPt(e))) === sel.i; } catch(er){} if (hitL477) return; }   /* 照明の記号は data-sno 付きで飲み込み対象のため、置いた直後の物だけ先に逃がす */
        if (sel.t === "k" || sel.t === "p"){
          const mm477 = toMM(planPt(e)), r477 = document.getElementById("plan").getBoundingClientRect(), rad477 = 26 * (PV.W / r477.width / HB.__planT.s);
          let hit477 = false;
          if (sel.t === "k"){ const o477 = S.tenken[sel.i]; if (o477){ const ex477 = tkExt(o477); hit477 = Math.max(0, Math.abs(mm477[0] - o477.x) - ex477[0], Math.abs(mm477[1] - o477.y) - ex477[1]) <= rad477; } }
          else { const q477 = (S.parts2D || [])[sel.i]; if (q477) hit477 = segDist(mm477, [q477.x1, q477.y1], [q477.x2, q477.y2]).d <= rad477 * 1.3; }
          if (hit477) return;
        }
      }
    } catch(er){}
    if (t.closest("[data-pt],[data-edge],[data-op],[data-sno]")){
      e.preventDefault(); e.stopPropagation(); swallow = Date.now();
      sel = null;
      try { ltPlanClick(toMM(planPt(e))); } catch(er){}
      try { drawSelBar(); } catch(er){}
      return;
    }
    /* CAD-217：ドア・窓・玄関の配置中は、壁の近くのタップ（部屋の塗りポリゴン等が最前面でも）を
       「何もない所」と誤判定して選択解除しない。解除すると再描画で図面の収まりが変わり、続くクリックの
       位置がずれて置けなくなる。置けるかどうかはクリック側（ltPlanClick）が壁との距離で決める。 */
    /* CAD-223：照明の配置中も、ドア・窓と同じく押した瞬間の選択解除をしない。解除すると
       バーの再構築→図面の再描画で押した要素が消え、クリックが取り消されて次の1つが
       1回のタップで置けなくなる。置けるかどうかはクリック側（ltPlanClick）が決める。 */
    if (sel && !(typeof ltTool !== "undefined" && ltTool) && !(HB.__put && (HB.__put.g === "door" || HB.__put.g === "win" || HB.__put.g === "gen"))){ sel = null; try { drawSelBar(); } catch(er){} }   // 何もない所：選択を外して、そのまま置けるように
  }, true);
  ["click", "pointerup", "mousedown", "touchstart"].forEach(ev => host.addEventListener(ev, e => { if (swallow && Date.now() - swallow < 1500){ e.stopPropagation(); if (ev !== "touchstart") e.preventDefault(); if (ev === "click") swallow = 0; } }, true));
})();
