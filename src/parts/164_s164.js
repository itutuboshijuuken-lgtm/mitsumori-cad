
(function(){ "use strict";
  var strip = null;
  function armedLabel(){ try { return HB.__put ? HB.__put.label : ((typeof ltTool !== "undefined" && ltTool && typeof LTN !== "undefined") ? LTN[ltTool] : ""); } catch(e){ return ""; } }
  function ensure(){
    if (strip) return;
    strip = document.createElement("div"); strip.id = "tcStrip254";
    strip.innerHTML = '<span class="tcLbl"></span><button type="button">変える</button>';
    strip.querySelector("button").onclick = function(){ document.body.classList.remove("ux-sheet-off"); };
    document.body.appendChild(strip);
  }
  /* 一覧が閉じていて、置く物を構えている間だけ、細い帯を出す。置き終わったら一覧を開いた形に戻す。 */
  setInterval(function(){
    try {
      ensure();
      var off = document.body.classList.contains("ux-sheet-off");
      var ch = document.getElementById("toolCh");
      var lbl = armedLabel();
      var tabsOn = !!(document.getElementById("toolTabs") && document.getElementById("toolTabs").getClientRects().length);
      var show = off && !!lbl && !!ch && tabsOn;
      strip.classList.toggle("on254", show); document.body.classList.toggle("tc254", show);
      if (show) strip.querySelector(".tcLbl").textContent = "▲ 「" + lbl + "」を置いています";
      if (off && !lbl && ch && tabsOn) document.body.classList.remove("ux-sheet-off");
    } catch(e){}
  }, 250);
})();
