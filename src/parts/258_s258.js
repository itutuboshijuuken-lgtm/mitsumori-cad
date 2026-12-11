
/* ================= CAD-399：間取りの手順分け（段階A：手順バー＋出し分け） =================
   翔伍の決定（2026-11-19）：間取りの中を 間仕切り → 床 → ドア・サッシ → 置く物 の
   4つの手順に分け、1つの画面では1つの事だけ出す。行き来は自由（ロックしない）。
   置ける物は手順で絞るが、既にある物を選んで直すのはどの手順でもできる
   （選択バー・部屋バーの名前/寸法は無変更。部屋バーの床まわりは CAD-176 側で
   手順を見て出し分ける）。設計書 design-stepflow-2026-11-19.md の段階A。
   状態はメモリだけに持つ（保存キーは追加しない）。見積・保存データには触らない。
   ラジアルメニュー（CAD-381）の付け替えは段階B。ここでは toolOpen の同期で
   従来どおり動く事だけ守る（ラジアルで道具を持ち替えたら手順も付いていく）。 */
(function(){
  "use strict";
  var STEPS399 = ["part", "floor", "ds", "put", "all"];
  var LABEL399 = {part: "①間仕切り", floor: "②床", ds: "③ドア窓", put: "④置く物", all: "⑤全部"};   /* CAD-443：⑤＝全部さわれる最後の確認。CAD-540で「見直し」から「全部」へ改名。幅に入るよう短い名前 */
  var step399 = "part";
  var barEl399 = null;

  var st399 = document.createElement("style");
  st399.textContent = "#stepBar399 button{font-size:12.5px;white-space:nowrap}"
    + "#stepBar399 button[aria-pressed=\"true\"]{background:var(--ai);color:#fff;border-color:var(--ai)}"
    + "body.gold #stepBar399 button[aria-pressed=\"true\"]{background:var(--gold);color:#1B1405;border-color:#F1D98A}";
  document.head.appendChild(st399);

  function tutOn399(){ try { return !!HB.__nbtut; } catch(e){ return false; } }
  /* 道具（toolOpen／置くの構えの組）が、どの手順の物か */
  function stepOfTool399(k){
    if (k === "part") return "part";
    if (k === "door" || k === "win" || k === "gen") return "ds";
    if (k === "mizu" || k === "etc" || k === "light") return "put";
    return null;
  }
  HB.__step399 = function(){ return step399; };

  function paintBar399(){
    if (!barEl399) return;
    barEl399.querySelectorAll("[data-step399]").forEach(function(b){
      b.setAttribute("aria-pressed", b.dataset.step399 === step399 ? "true" : "false");
    });
  }
  function buildBar399(){
    barEl399 = document.getElementById("stepBar399");
    if (!barEl399) return;
    barEl399.innerHTML = "";
    STEPS399.forEach(function(k){
      var b = document.createElement("button");
      b.type = "button"; b.textContent = LABEL399[k]; b.dataset.step399 = k;
      b.setAttribute("aria-pressed", k === step399 ? "true" : "false");
      b.onclick = function(){ setStep399(k); };
      barEl399.appendChild(b);
    });
  }

  /* 手順を移る：他の手順の構えだけ静かに落とし、道具の列を描き直す。
     部屋バーは閉じない（開いていれば、追随の描き直しで形が手順に合う）。 */
  function setStep399(ns){
    if (STEPS399.indexOf(ns) < 0) return;
    if (ns === step399){ paintBar399(); return; }
    step399 = ns;
    try {
      if (typeof enclMode !== "undefined" && enclMode && typeof enclReset === "function") enclReset();
      var to = (typeof toolOpen !== "undefined") ? toolOpen : null;
      var owner = stepOfTool399(to);
      if (owner && owner !== ns){
        if (to === "part" && HB.__partDrawOff) HB.__partDrawOff(true);
        toolOpen = null;
      }
      if (HB.__put && stepOfTool399(HB.__put.g) && stepOfTool399(HB.__put.g) !== ns){
        HB.__put = null; HB.__sashAct = null;   /* __putOff は「やめました」の表示を出すため、移動では直接落とす */
      }
      if (typeof ltTool !== "undefined" && ltTool && ns !== "put"){ ltTool = null; HB.__ltAct = null; }
      if (ns !== "floor" && HB.__floorOff384) HB.__floorOff384(false);   /* 床の構え・まとめて・座上げを落とす（バーが開いていれば細い形に描き直される） */
    } catch(e){}
    try { drawToolsUI(); } catch(e){}
    try { drawPlan(); } catch(e){}
    paintBar399();
  }
  HB.__setStep399 = setStep399;

  function vis399(el, on){ if (el) el.style.display = on ? "" : "none"; }
  /* 道具の列の出し分け（drawToolsUI の後に毎回かける）。データには触らない。 */
  function applyStep399(){
    if (tutOn399()) return;   /* チュートリアル中は従来の出し方を守る（合わせ直しは段階C） */
    /* タブ・ラジアル等の他の入口で道具が持ち替わっていたら、手順も合わせる */
    try {
      var owner = stepOfTool399((typeof toolOpen !== "undefined") ? toolOpen : null);
      if (owner && owner !== step399 && step399 !== "all") step399 = owner;   /* ⑤見直しでは道具を持っても手順を動かさない */
    } catch(e){}
    paintBar399();
    var s = step399;
    var tabs = document.getElementById("toolTabs");
    if (tabs) tabs.querySelectorAll("[data-tt]").forEach(function(b){
      var k = b.dataset.tt;
      vis399(b, s === "all" || (s === "part" && k === "part") || ((s === "ds" || s === "put") && k === "put"));
    });
    var sub = document.getElementById("grpSub");
    if (sub){
      if (s === "part" || s === "floor") sub.hidden = true;
      else if (window.grp136 === "put"){
        sub.hidden = false;
        sub.querySelectorAll("[data-tt]").forEach(function(b){
          var k = b.dataset.tt;
          vis399(b, s === "all" ? true : s === "ds" ? (k === "door" || k === "win" || k === "gen")
                               : (k === "mizu" || k === "light" || k === "etc"));
        });
      }
    }
    var pc = document.getElementById("partCh"); if (pc && s !== "part" && s !== "all") pc.hidden = true;
    var tc = document.getElementById("toolCh"); if (tc && s !== "ds" && s !== "all") tc.hidden = true;
    var tc2 = document.getElementById("toolCh2"); if (tc2 && s !== "put" && s !== "all") tc2.hidden = true;
    var tc3 = document.getElementById("toolCh3"); if (tc3 && s !== "put" && s !== "all") tc3.hidden = true;
    var nz = document.getElementById("nazoruBtn");   /* 囲み（床の範囲作り）は床の手順だけ。今の版にボタンが無い場合は何もしない */
    if (nz) vis399(nz, s === "floor" || (typeof enclMode !== "undefined" && enclMode));
  }

  if (typeof drawToolsUI === "function" && !drawToolsUI.__d399){
    var origDT399 = drawToolsUI;
    var wrappedDT399 = function(){ var r = origDT399.apply(this, arguments); try { applyStep399(); } catch(e){} return r; };
    wrappedDT399.__d399 = true;
    drawToolsUI = wrappedDT399;
  }
  buildBar399();
  try { applyStep399(); } catch(e){}
})();
