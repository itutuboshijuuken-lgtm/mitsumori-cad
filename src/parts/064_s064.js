
/* ---------- CAD-24：窓・玄関は置く前に大きさを選ぶ／操作の逐一説明／コントローラーの説明 ---------- */
(function(){
  "use strict";
  const WINKEYS = ["winK", "winS", "winH", "winF", "genS", "genO", "genK", "genH", "genD"];
  HB.__pickSash = null;
  function arm(key, entry, label){
    HB.__pickSash = entry || null;
    HB.__sashAct = null; sel = null;
    HB.__put = {g: key.indexOf("gen") === 0 ? "gen" : "win", label, meetingQuick:true, fn: () => addStdOpening(key)}; // CAD-164: 玄関のキーは g="gen"（toolOpen="gen" と合わせる。"win" 固定だと構えが即解除され置けなかった）
    const tt252 = label + "：置きたい壁をタップ", tt252b = label.indexOf(" ") >= 0 ? label.split(" ").slice(1).join(" ") + "：置きたい壁をタップ" : tt252; toast(tt252.length <= 20 ? tt252 : tt252b.length <= 20 ? tt252b : "置きたい壁をタップ");   /* CAD-252：名前が長い時（例：玄関シングル シングル（片開き））は大きさの名前だけにして20文字に収める */
    drawToolsUI();
  }
  function bindWin(){
    if (HB.__nbtut) return;
    document.querySelectorAll("#toolCh [data-tool]").forEach(b => {
      const key = b.dataset.tool; if (WINKEYS.indexOf(key) < 0) return;
      const entries = SASH.filter(q => TYPE_CATS[key](q)); if (!entries.length) return;
      const chip = b.textContent.trim();
      b.onclick = () => arm(key, entries[0], chip);
    });
  }
  let lastG = "__init__", lastH = "__init__";
  function guideText(){
    if (sel) return null;
    if (typeof enclMode !== "undefined" && enclMode){
      const hasRoom = ((S.roomRecs || []).length || (S.parts2D || []).length || (S.zones || []).length) > 0;
      return hasRoom ? "部屋を直す時は、できた部屋をタップ。もう一部屋は、またぐるっとなぞります。次に進む時は「終了」を押して、建具や窓を置きます。" : "部屋を、指でぐるっと囲んでください。囲んだ所が部屋になります。";
    }
    if (HB.__put) return HB.__put.label + "：置きたい壁をタップ。1つ置いたら終わりです。やめる時は、光っている「" + HB.__put.label + "」をもう一度押します。";
    if (typeof ltTool !== "undefined" && ltTool){
      const a = HB.__ltAct;
      return a ? LTN[ltTool] + "（" + LTA[a.act] + "）：置く所をタップ。1つ置いたら終わりです。"
               : S.mode === "zo" ? LTN[ltTool] + "：置く所をタップ" : LTN[ltTool] + "：置く所をタップすると、新設・撤去・交換を選べます。";
    }
    if (toolOpen === "part") return "間仕切り：長さのボタンを押すと、その長さで入ります。図をタップすると、壁から壁まで入ります。";
    if (toolOpen === "door") return "建具：付けたい物を選んで、置きたい壁をタップ。1つ置いたら終わりです。";
    if (toolOpen === "win") return "窓：種類を選んで壁をタップ。大きさは置いた後に変更できます。1つ置いたら終わりです。";
    if (toolOpen === "gen") return "玄関：種類を選んで壁をタップ。大きさは置いた後に変更できます。1つ置いたら終わりです。";
    if (toolOpen === "etc") return "その他：置きたい物を選んで、置く所をタップ。便器は、置くと自動でトイレになります。";
    if (toolOpen === "light") return "照明：種類を選んで、置く所をタップ。新設か、今ある物を使うかを聞かれます。";
    return "上のボタンで、付けたい物を選びます。置いた物を直す時は、図の上の物をタップしてください。";
  }
  function selHelpText(){
    if (!sel) return null;
    const bar = document.getElementById("selBar"); if (!bar || bar.hidden) return null;
    const has = id => !!bar.querySelector("#" + id);
    const L = ["選んだ物は、図の上でピンクに光っています。",
      "矢印：押すと" + selStep + "mm動きます。押しっぱなしで、続けて動きます。壁や他の物にそろう所で、一度止まります。",
      "「" + selStep + "mm」のボタン：1回で動く幅を変えます（5→10→100→455）。"];
    if (sel.t === "p"){
      L.push("長さ：間仕切りの長さを、数字で決めます。");
      L.push("壁まで：両端を、いちばん近い壁・間仕切りまで伸ばします。");
      if (has("sbForm292")) L.push("形：普通の壁・垂れ壁（天井から下がる）・腰壁（床から途中まで）・壁をふかす（壁の前に下地を組んで前に出す）・開放（壁なし）を選びます。見積も形に合わせて変わります。");
      if (has("sbBeam")) L.push("梁補強：撤去する壁に、梁の補強が要るかを選びます。");
      if (has("sbNew")) L.push("状態のボタン：新設・既存のまま・撤去を切り替えます。");
      L.push("⟳90°：縦と横を入れ替えます。");
    } else if (sel.t === "o"){
      L.push("大きさ・種類：窓やドアの大きさと種類を変えます。上の名前をタップしても開きます。");
      L.push("⟳向き：開く向きや吊元を、裏返します。");
      if (has("sbSt")) L.push("状態のボタン：新設・既存のまま・窓枠だけ交換・インプラスなどを切り替えます。");
      L.push("矢印は壁に沿って動きます。壁と直角の矢印は、隣の壁へ移る動きです。");
    } else if (sel.t === "k"){
      L.push("寸法・幅のボタン：大きさを切り替えます。");
      L.push("⟳向き：向きを変えます。");
    } else return null;
    L.push((sel.t === "o" && HB.__put && (HB.__put.g === "door" || HB.__put.g === "win" || HB.__put.g === "gen")) ? "終了：置くのを終わりにします。消す：この物を消します。↶戻す：直前の操作を1つ戻します。" : "OK：終わりです。消す：この物を消します。↶戻す：直前の操作を1つ戻します。");   /* CAD-217：配置の流れでは「終了」 */
    return L.join("<br>");
  }
  let helpOpen = true;
  try { helpOpen = localStorage.getItem("gosei-selhelp-open") !== "0"; } catch(e){}
  function setHelp(v){ helpOpen = v; try { localStorage.setItem("gosei-selhelp-open", v ? "1" : "0"); } catch(e){} lastH = "__force__"; upd(); }
  function upd(){
    const g = document.getElementById("guideLine"), h = document.getElementById("selHelp"); if (!g || !h) return;
    if (HB.__nbtut){ if (!g.hidden) g.hidden = true; if (!h.hidden) h.hidden = true; lastG = lastH = "__tut__"; return; }
    if (HB.__guideOff && HB.__guideOff()){ if (!g.hidden) g.hidden = true; if (!h.hidden) h.hidden = true; lastG = lastH = "__off__"; return; } /* CAD-84 */
    const gt = guideText();
    if (gt !== lastG){ lastG = gt; if (gt == null) g.hidden = true; else { g.hidden = false; g.textContent = gt; } }
    const base = selHelpText();
    const ht = base == null ? null : (helpOpen ? base + "<br><span data-hclose style=\"color:#2563B0;text-decoration:underline\">説明をとじる</span>" : "<span style=\"color:#2563B0;text-decoration:underline\">ボタンの説明を見る ▸</span>");
    if (ht !== lastH){ lastH = ht; if (ht == null) h.hidden = true; else { h.hidden = false; h.innerHTML = ht; const c = h.querySelector("[data-hclose]"); if (c) c.onclick = () => setHelp(false); if (!helpOpen) h.onclick = () => setHelp(true); else h.onclick = null; } }
    if (!HB.__put && HB.__pickSash) HB.__pickSash = null;
  }
  /* 旧 drawToolsUI ラッパー（別名 _ui・後段で bindWin と upd）は段階1で blk02 の統合 drawToolsUI へ畳み込み済み（後段として取り込み）。
     upd は HB.__upd46 として下で登録済みのため統合側はそれを使い、bindWin はこの IIFE の局所関数のため登録だけ残す
     （registry の94種には含めない HB 内部専用の口）。 */
  HB.__bindWin46 = bindWin;
  /* 旧 drawSelBar ラッパー（別名 _sb・後段で upd）は段階1で blk02 の統合 drawSelBar へ畳み込み済み（後段として取り込み）。
     後段の実体 upd は下の HB.__upd46（作業6で登録済み）を統合側も使うため、ここに登録行は足さない。 */
  /* 旧 drawPlan ラッパー（別名 _dp）は段階1で blk02 の統合 drawPlan へ畳み込み済み（後段として取り込み）。
     後段の実体 upd はこの IIFE の局所関数のため、統合側が HB 経由で呼べる様に登録だけ残す
     （registry の94種には含めない HB 内部専用の口）。 */
  HB.__upd46 = upd;
  setInterval(upd, 1500);
  setTimeout(upd, 600);
})();
