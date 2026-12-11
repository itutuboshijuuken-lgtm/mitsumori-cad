
/* ===== CAD-276：床仕様のボタン背景に、その材料の絵を敷く（まずフローリング） =====
   RULES は「セレクタ → テクスチャキー」の対応表。キー "cur" は今選んでいる色（S.flColor）。
   将来、畳・タイル・CF・土間などの画像が用意できたら、window.__flTex275 に画像を足して
   RULES に1行追加するだけで、その材料のボタンにも背景が付く。
   枝分かれバーなど innerHTML で作り直されるボタンにも付くよう、400ms ごとに走査する。 */
(function(){ "use strict";
  var RULES = [
    ['#floorPanel [data-flk="flComp"]', "cur"],
    ['#enclBar [data-eflk="flComp"]', "cur"],
    ['#flBranch [data-zf="flComp"], #enclBranch [data-zf="flComp"]', "cur"],
    ['[data-rfk="flComp"]', "cur"],
    ['[data-gfk="flComp"]', "cur"],
    ['#floorPanel [data-flk="floorFin"]', "ftile"],
    ['#enclBar [data-eflk="floorFin"]', "ftile"],
    ['[data-rfk="floorFin"]', "ftile"],
    ['[data-gfk="floorFin"]', "ftile"],
    ['#floorPanel [data-flk="flCF"]', "cf"],
    ['#enclBar [data-eflk="flCF"]', "cf"],
    ['#flBranch [data-zf="flCF"], #enclBranch [data-zf="flCF"]', "cf"],
    ['[data-rfk="flCF"]', "cf"],
    ['[data-gfk="flCF"]', "cf"],
    ['#floorPanel [data-flk="flMuku"]', "muku"],
    ['#floorPanel [data-flk="flMuku30"]', "muku"],
    ['#enclBar [data-eflk="flMuku"]', "muku"],
    ['#enclBar [data-eflk="flMuku30"]', "muku"],
    ['#flBranch [data-zf="flMuku"], #enclBranch [data-zf="flMuku"]', "muku"],
    ['#flBranch [data-zf="flMuku30"], #enclBranch [data-zf="flMuku30"]', "muku"],
    ['[data-rfk="flMuku"]', "muku"],
    ['[data-rfk="flMuku30"]', "muku"],
    ['[data-gfk="flMuku"]', "muku"],
    ['[data-gfk="flMuku30"]', "muku"],
    ['#floorPanel [data-flk="flDoma"]', "doma"],
    ['#enclBar [data-eflk="flDoma"]', "doma"],
    ['[data-rfk="flDoma"]', "doma"],
    ['[data-gfk="flDoma"]', "doma"],
    ['#floorPanel [data-flk="tatami"]', "tatami"],
    ['#enclBar [data-eflk="tatami"]', "tatami"],
    ['[data-gfk="tatami"]', "tatami"],
    ['[data-flc275="light"]', "light"],
    ['[data-flc275="natural"]', "natural"],
    ['[data-flc275="dark"]', "dark"]
  ];
  var VEIL = "linear-gradient(rgba(26,15,3,.44), rgba(26,15,3,.44))";
  function cur(){
    try { var c = (typeof S !== "undefined" && S) ? S.flColor : null; return (c === "dark" || c === "natural") ? c : "light"; }
    catch(e){ return "light"; }
  }
  function apply(){
    try{
      var T = window.__flTex275; if (!T) return;
      RULES.forEach(function(r){
        var key = r[1] === "cur" ? cur() : r[1];
        var uri = T[key]; if (!uri) return;
        document.querySelectorAll(r[0]).forEach(function(b){
          if (b.getAttribute("data-btex276") === key) return;
          b.setAttribute("data-btex276", key);
          b.classList.add("btnTex276");
          b.style.backgroundImage = VEIL + ", url(\"" + uri + "\")";
        });
      });
    }catch(e){}
  }
  setInterval(apply, 400); apply();
  /* 座上げの枝分かれバーなどは、描き直しのたびに innerHTML でボタンが作り直される
     （renderBar138）。400ms 走査だけだと作り直しの瞬間に素のボタンが見えるため、
     DOM の差し替えを MutationObserver で見て、その場で付け直す（1フレームに合算）。 */
  if (window.MutationObserver && document.body){
    var queued276 = false;
    var mo276 = new MutationObserver(function(){
      if (queued276) return; queued276 = true;
      requestAnimationFrame(function(){ queued276 = false; apply(); });
    });
    mo276.observe(document.body, { childList: true, subtree: true });
  }
})();
