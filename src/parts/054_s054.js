
/* ---------- CAD-5：置く操作の統一（タブを開いたら代表の種類で置ける／便器・浴槽は置く前に向きを選べる） ---------- */
(function(){
  let prevOpen = undefined;
  /* 旧 drawToolsUI ラッパー（別名 _ui）は段階1で blk02 の統合 drawToolsUI へ畳み込み済み。
     この後段は、タブの開き先が変わった時に「内側だけ（blk14 までの連鎖）」を条件付きでもう一度呼ぶ形だったため、
     統合側では内側を名前つきの相方関数 drawToolsUICore として残し、この後段からはそれを呼ぶ
     （統合関数自身を再帰させると外側の後段まで二重に走るため、置き換えていない。呼ぶのは最大1回で、再帰ではない）。
     後段の実体は prevOpen（この IIFE の局所状態）を使うため、統合側が HB 経由で呼べる様に登録だけ残す
     （registry の94種には含めない HB 内部専用の口）。 */
  HB.__dtPost36 = function(){
    try {
      if (prevOpen !== undefined && toolOpen !== prevOpen && !HB.__put && !ltTool && !enclMode){
        if (toolOpen === "win"){ HB.__put = {g: "win", label: "腰窓", fn: () => addStdOpening("winK"), autoArm: true};   /* CAD-247：自動構えの印 */ toast("腰窓：置く所をタップ"); drawToolsUICore(); }
        else if (toolOpen === "gen"){ HB.__put = {g: "gen", label: "玄関シングル", fn: () => addStdOpening("genS"), autoArm: true}; toast("玄関シングル：置く所をタップ"); drawToolsUICore(); }
        else if (toolOpen === "door"){ HB.__put = {g: "door", label: "片開き", fn: () => addStdOpening("door"), autoArm: true}; toast("片開き：置く所をタップ"); drawToolsUICore(); }   /* CAD-253：自動構えのラベルをボタンの新しい文字「片開き」に合わせた */
      }
      prevOpen = toolOpen;
      const box = document.getElementById("toolCh2");
      if (box && HB.__put && (HB.__put.g === "etc" || HB.__put.g === "mizu") && /便器|浴槽/.test(HB.__put.label || "") && !box.querySelector("[data-putdir]")){
        const dirs = [[null, "自動（近い壁）"], ["n", "上の壁"], ["e", "右の壁"], ["s", "下の壁"], ["w", "左の壁"]];
        let cur = dirs.findIndex(d => d[0] === (HB.__putDir || null)); if (cur < 0) cur = 0;
        const b = document.createElement("button");
        b.type = "button"; b.setAttribute("data-putdir", "1");
        b.style.cssText = "flex:none;min-width:104px;background:#FFF8DC;border:2px solid #FFC400;font-size:13px;line-height:1.3";
        b.innerHTML = "向き：" + dirs[cur][1] + "<br><small>（変える）</small>";
        b.onclick = () => { HB.__putDir = dirs[(cur + 1) % dirs.length][0]; drawToolsUI(); };
        box.appendChild(b);
      }
    } catch(e){}
  };
  /* 旧 addTenken ラッパー（別名 _at・向き指定の付け替え後段）は段階1で blk02 の統合 addTenken へ畳み込み済み（後段として取り込み）。
     後段は全局だけを使うため実体は統合側へ移し、ここには段の在否の印だけを残す（registry の94種には含めない HB 内部専用の印）。 */
  HB.__atSeg36 = true;})();
