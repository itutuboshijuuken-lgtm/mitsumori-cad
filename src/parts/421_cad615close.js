
/* CAD-615: 開いた枠に「閉じる」が無い問題への対処。
   道具の選択肢パネル（#toolCh / #toolCh2 / #toolCh3 / #partCh / #grpSub）は、道具を構えると
   種類チップだけが出て閉じる手段が無かった。表示中なら末尾に「閉じる」を足し、
   押したら構えを落として既定（手順all・なぞれる状態）へ戻す。パネル側が再描画したら付け直す。 */
(function(){
  if (window.__cad615close) return; window.__cad615close = true;
  var PANELS = ["toolCh", "toolCh2", "toolCh3", "partCh", "grpSub"];
  function disarm615(){
    try { toolOpen = null; } catch(e){}
    try { ltTool = null; } catch(e){}
    try { window.grp136 = null; } catch(e){}
    try { HB.__put = null; } catch(e){}
    document.body.classList.remove("elecOn612");
    document.body.classList.add("elecOff612");
    try { HB.__setStep399("all"); } catch(e){}
    try { if (!window.__flEdit612 && !HB.__floorArm && HB.__partDrawOn && !HB.__partDraw) HB.__partDrawOn(); } catch(e){}
  }
  function visible(el){
    if (!el || el.hidden) return false;
    var cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") return false;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }
  function ensure(){
    if (document.body.classList.contains("nbtutRun")) return;
    PANELS.forEach(function(id){
      var el = document.getElementById(id);
      var xb = document.querySelector('[data-x629="' + id + '"]');
      if (!visible(el)){ if (xb) xb.remove(); return; }
      var hasOwn = [...el.querySelectorAll("button")].some(function(b){ return /^(閉じる|終了)$/.test(b.textContent.trim()); });
      if (hasOwn && id === "grpSub"){ if (xb) xb.remove(); return; }
      if (!el.querySelector("button")){ if (xb) xb.remove(); return; }
      if (!xb){
        xb = document.createElement("button");
        xb.type = "button";
        xb.className = "xClose629";
        xb.setAttribute("data-x629", id);
        xb.setAttribute("aria-label", "閉じる");
        xb.textContent = "×";
        xb.addEventListener("click", function(ev){ ev.stopPropagation(); disarm615(); setTimeout(ensure, 350); });
        document.body.appendChild(xb);
      }
      var r = el.getBoundingClientRect();
      xb.style.top = (r.top + 5) + "px";
      xb.style.left = (r.right - 37) + "px";
    });
  }
  new MutationObserver(function(){ ensure(); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "style", "class"] });
  setInterval(ensure, 1200);
  setTimeout(ensure, 600);
})();
