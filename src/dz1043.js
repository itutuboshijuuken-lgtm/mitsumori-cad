// @block dz1043
/* ===== CAD-1042（翔伍 12/09「リフォームの便利な機能」・引き継ぎ 2-12 印刷を2種類）=====
   図面集の上の帯に［ぜんぶ｜お客さん用｜職人用］。選んだ方の図面だけを画面に出し、そのまま印刷・PDF になる（S.dz1043 に覚える）
   ・お客さん用：付近見取図・配置図・平面図・立面図・天井伏図・仕上表・建具表・電灯コンセント図・求積図（すっきり。構造・下地・刻みは出さない）
   ・職人用：付近見取図・配置図・求積図 以外ぜんぶ（軸組・基礎・伏図・耐力壁・金物・柱壁・天井下地・ボード割付・建具納まり・矩計・刻み）
   図面の描き方は変えない（出す紙を選ぶだけ） */
(function(){
"use strict";
if (window.DZ1043) return;
var CUST = ["A-00", "A-10", "A-01", "A-04", "A-05", "A-06", "A-07", "E-01", "A-08"], NOTSHOK = ["A-00", "A-10", "A-08"];
function no(sh){ var n = sh.nextElementSibling, t = n && n.classList.contains("dzAct") ? n.querySelector(".dzActName") : null; return t ? String(t.textContent).split(" ")[0].replace(/_2F$/, "") : ""; }   /* CAD-1071：2階の紙（A-01_2F など）も同じ組に */
function apply(box, m){
  [].forEach.call(box.querySelectorAll(".dzSheet"), function(sh){ var k = no(sh), on = m === "cust" ? CUST.indexOf(k) >= 0 : m === "shok" ? NOTSHOK.indexOf(k) < 0 : true, act = sh.nextElementSibling;
    sh.classList.toggle("dz43off", !on); if (act && act.classList.contains("dzAct")) act.classList.toggle("dz43off", !on); });
  var n = box.querySelectorAll(".dzSheet:not(.dz43off)").length, b = box.querySelector(".dzBar b"); if (b && b.firstChild && b.firstChild.nodeType === 3) b.firstChild.nodeValue = "図面集（A3横・" + n + "枚）";
  [].forEach.call(box.querySelectorAll("[data-dz43]"), function(x){ x.classList.toggle("on", x.dataset.dz43 === m); });
}
setInterval(function(){ try {
  var box = document.getElementById("dz411"); if (!box || box.style.display === "none") return;
  var bar = box.querySelector(".dzBar"); if (!bar || bar.querySelector(".dz43")) return;
  var m = (S && S.dz1043) || "all", w = document.createElement("span"); w.className = "dz43";
  w.innerHTML = [["all", "ぜんぶ"], ["cust", "お客さん用"], ["shok", "職人用"]].map(function(x){ return '<button type="button" data-dz43="' + x[0] + '">' + x[1] + "</button>"; }).join("");
  var pr = bar.querySelector("#dzPrint411"); bar.insertBefore(w, pr || null);
  w.onclick = function(e){ var b = e.target.closest("[data-dz43]"); if (!b) return; S.dz1043 = b.dataset.dz43; try { save(); } catch(x){} apply(box, S.dz1043); };
  apply(box, m);
} catch(e){} }, 500);
(function(){ if (document.getElementById("dz1043css")) return; var c = document.createElement("style"); c.id = "dz1043css";
  c.textContent = "#dz411 .dzBar{flex-wrap:wrap}#dz411 .dz43{display:flex;border-radius:9px;overflow:hidden;order:9;flex:1 1 100%}#dz411 .dz43 button{flex:1;border-radius:0!important;padding:8px 9px!important;font-size:13px!important;background:#e5e7eb!important;color:#111!important;font-weight:800}#dz411 .dz43 button.on{background:#fff!important;color:#1F6FB5!important}#dz411 .dz43off{display:none!important}@media print{#dz411 .dz43off{display:none!important}}";
  document.head.appendChild(c); })();
window.DZ1043 = {apply: apply};
})();
