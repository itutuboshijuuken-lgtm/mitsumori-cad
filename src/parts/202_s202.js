
/* ================= CAD-271 C11: 見積画面に「材料の本数を見る」ボタン =================
   「くわしく」は縦に非常に長い（工程表・内訳・材料表）ため、見積の上のボタン置き場
   （#estActs）から、材料表（#mat）の木材の行へ直接飛べるようにする。 */
(function(){
  "use strict";
  function addBtn(){
    var grp = document.getElementById("estActs");
    if (!grp || document.getElementById("estJumpMat271")) return;
    var b = document.createElement("button");
    b.type = "button"; b.id = "estJumpMat271"; b.className = "btn";
    b.style.cssText = "width:100%;margin:0;min-height:54px;font-size:16px";
    b.textContent = "材料の本数を見る";
    b.onclick = function(){
      var more = document.getElementById("estMore");
      if (more) more.open = true;
      setTimeout(function(){
        var t = document.getElementById("mat"); if (!t) return;
        var rows = t.querySelectorAll("tr.grp"), tgt = null;
        for (var i = 0; i < rows.length; i++){ if (/木材/.test(rows[i].textContent || "")){ tgt = rows[i]; break; } }
        if (!tgt) tgt = rows[0] || t;
        try { tgt.scrollIntoView({ block: "start" }); } catch(e){}
        if (tgt && tgt.style){ tgt.style.outline = "3px solid #E8742C"; setTimeout(function(){ tgt.style.outline = ""; }, 1600); }
      }, 80);
    };
    grp.appendChild(b);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", addBtn);
  else addBtn();
})();
