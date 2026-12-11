
/* ================= CAD-159：横画面で道具を畳む＋囲みプレビューの追従 =================
   本人の決定（2026-11-10夜）: 横画面は単純に。入口を押したら道具類は消えて
   図面が全面になる。作業中は今の道具と「閉じる」だけ（全画面の閉じるは従来）。
   ここでは横画面の時だけ body に landA159 / landB159 を付け外しする
   （見た目の規則は cad159Sty の中。縦画面ではクラスが付いても無効）。
   あわせて、囲みの枝分かれバーが開閉した時に図面を描き直し、床プレビューが
   raw の形へ即切り替わる様にする。 */
(function(){
  "use strict";
  var MQ159 = "(orientation: landscape) and (max-height: 600px)";
  function land159(){ try { return !!(window.matchMedia && window.matchMedia(MQ159).matches); } catch(e){ return false; } }
  function vis159(el){ return !!(el && !el.hidden && el.style.display !== "none" && el.innerHTML); }
  function branchOpen159(){
    return vis159(document.getElementById("flBranch")) || vis159(document.getElementById("enclBranch"));
  }
  function toolName159(){
    try {
      if (HB.__put && HB.__put.label) return HB.__put.label;
      if (typeof ltTool !== "undefined" && ltTool) return (typeof LTN !== "undefined" && LTN[ltTool]) || "照明";
      if (HB.__floorArm) return (HB.__FLN && HB.__FLN[HB.__floorArm]) || "床";
      if (HB.__partDraw) return "描く・選ぶ";
      if (typeof enclMode !== "undefined" && enclMode) return "なぞる";
      if (typeof toolOpen !== "undefined" && toolOpen){
        return {part: "描く・選ぶ", door: "建具", win: "窓", gen: "玄関", mizu: "水まわり", etc: "造作・その他", light: "電気"}[toolOpen] || "道具";
      }
      if (HB.__floorTab) return "床の仕様";
      if (window.grp136 === "put") return "置く";
    } catch(e){}
    return "道具";
  }
  function identity159(){
    try {
      return [
        (typeof toolOpen !== "undefined" ? toolOpen : null),
        window.grp136 || null,
        (HB.__put && HB.__put.label) || null,
        HB.__floorArm || null,
        (typeof ltTool !== "undefined" ? ltTool : null),
        (typeof enclMode !== "undefined" && enclMode) ? 1 : 0,
        HB.__floorTab ? 1 : 0,
        HB.__partDraw ? 1 : 0
      ].join("|");
    } catch(e){ return ""; }
  }
  var mini159 = null, recallId159 = null, work159 = false;
  function ensureMini159(){
    if (mini159) return mini159;
    var stM = document.getElementById("stM"); if (!stM) return null;
    mini159 = document.createElement("div");
    mini159.id = "landMini159";
    mini159.style.cssText = "display:none;position:absolute;right:10px;bottom:10px;z-index:40;align-items:center;gap:6px";
    mini159.innerHTML = "<span id='landMiniName159' style='background:rgba(255,255,255,.88);border:1px solid #B9C9DC;border-radius:999px;padding:4px 10px;font-size:12.5px;font-weight:700;color:#234'></span>"
      + "<button type='button' id='landMiniBtn159' style='min-height:40px;padding:0 14px;border-radius:999px;background:#2563B0;color:#fff;font-weight:800;border:none;box-shadow:0 2px 8px rgba(0,0,0,.25)'>道具</button>";
    stM.appendChild(mini159);
    mini159.querySelector("#landMiniBtn159").onclick = function(){ recallId159 = identity159(); work159 = false; sync159(); };
    return mini159;
  }
  function sync159(){
    var body = document.body; if (!body) return;
    var on = false, stageB = false;
    try {
      var stM = document.getElementById("stM");
      var tut = body.classList.contains("nbtutRun");
      if (land159() && HB.__pageM && stM && !stM.hidden && !tut){
        var armedB = false, choosing = false;
        try {
          /* B（選ぶ行まで畳む）に入る道具の決まり方:
             ・指描き・床・照明・なぞるは、押した／決定した時点で作業に入るので即 B
             ・置く道具（__put）は、葉を開くと先頭チップが自動で構わる作りのため、
               構わっただけでは「選んでいる途中」として A に留め、図面を触って
               作業に入ってから B にする（葉や道具の切り替えを邪魔しない） */
          armedB = !!(HB.__partDraw || HB.__floorArm
            || (typeof ltTool !== "undefined" && ltTool)
            || (typeof enclMode !== "undefined" && enclMode)
            || (HB.__put && work159));
          choosing = !!((typeof toolOpen !== "undefined" && toolOpen)
            || window.grp136 === "put" || HB.__floorTab);
        } catch(e){}
        var br = branchOpen159();
        stageB = armedB && !br;
        on = stageB || choosing || br;
        /* 道具が何も構わっていない時は「作業中」を解除（古い状態を持ち越さない） */
        try {
          var anyArm = !!(HB.__put || HB.__partDraw || HB.__floorArm
            || (typeof ltTool !== "undefined" && ltTool)
            || (typeof enclMode !== "undefined" && enclMode));
          if (!anyArm) work159 = false;
        } catch(e){}
        if (recallId159 !== null){
          if (identity159() === recallId159) on = false;
          else recallId159 = null;
        }
      }
    } catch(e){}
    body.classList.toggle("landA159", on);
    body.classList.toggle("landB159", on && stageB);
    var m = ensureMini159();
    if (m){
      var sb = document.getElementById("selBar"), eb = document.getElementById("enclBar");
      var barVis = !!((sb && !sb.hidden) || (eb && !eb.hidden));
      var show = !!(on && land159() && !barVis);
      m.style.display = show ? "flex" : "none";
      if (show){ var nm = m.querySelector("#landMiniName159"); if (nm) nm.textContent = toolName159(); }
    }
  }
  HB.__syncLand159 = sync159;
  /* 図面側を触ったら「作業中」として B へ（操作系の帯・ボタン・シートは除く。
     トースト表示が図面に被っている時も、図面を触った事として扱う）。
     道具の帯を触ったら「選んでいる途中」へ戻す */
  window.addEventListener("pointerdown", function(e){
    try {
      if (!HB.__pageM) return;
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest(".mtools") || t.closest("#planBar") || t.closest("#selBar") || t.closest("#enclBar")
        || t.closest("#landMini159") || t.closest("#modal") || t.closest("button")
        || t.closest("input") || t.closest("select") || t.closest("a")) return;
      work159 = true; recallId159 = null; sync159();
    } catch(err){}
  }, true);
  window.addEventListener("click", function(e){
    try {
      var t = e.target;
      if (t && t.closest && (t.closest(".mtools") || t.closest("#planBar"))) work159 = false;
    } catch(err){}
  }, true);
  function sig159(){
    var b = document.body; if (!b) return "";
    return (b.classList.contains("landA159") ? "A" : "") + (b.classList.contains("landB159") ? "B" : "");
  }
  var lastSig159 = "";
  /* drawPlan の前で同期する（帯が消えた後の大きさで図面を合わせるため）
     旧差し替え（window.drawPlan = w159）は段階1で blk02 の統合 drawPlan へ畳み込み済み（前段として取り込み）。
     前段の実体はこの IIFE の局所（sync159・sig159・lastSig159）を使うため、旧 w159 の前段本体そのままを
     HB 内部専用の口として登録だけ残す（registry の94種には含めない）。元の差し替え条件
     （drawPlan が関数で未ラップ）は、このブロックの評価時点では読み込み順上常時成立していたため、
     登録は無条件で元の姿と一致する（統合側は登録が有る時だけ前段を呼ぶ）。 */
  HB.__dpPre159 = function(){
    try { sync159(); lastSig159 = sig159(); var sm = document.getElementById("slotM"); if (sm) void sm.clientHeight; } catch(e){}
  };
  /* drawPlan を呼ばない操作（床の決定など）と、囲みバーの開閉にも追従する。
     window の capture で受ける（床モジュールが document capture で
     stopImmediatePropagation するクリックでも後追いが届く様に） */
  window.addEventListener("click", function(e){
    var inEncl = false;
    try { inEncl = !!(e.target && e.target.closest && e.target.closest("#enclBar")); } catch(err){}
    setTimeout(function(){
      try {
        sync159();
        var changed = sig159() !== lastSig159;
        lastSig159 = sig159();
        if ((changed || inEncl) && HB.__pageM && typeof window.drawPlan === "function") window.drawPlan();
      } catch(err){}
    }, 0);
  }, true);
  /* 画面の向きが変わったら付け直す */
  try {
    var mq159 = window.matchMedia(MQ159);
    var onCh159 = function(){ try { recallId159 = null; sync159(); lastSig159 = sig159(); if (HB.__pageM && typeof window.drawPlan === "function") window.drawPlan(); } catch(e){} };
    if (mq159.addEventListener) mq159.addEventListener("change", onCh159);
    else if (mq159.addListener) mq159.addListener(onCh159);
  } catch(e){}
  try { sync159(); lastSig159 = sig159(); } catch(e){}
})();
