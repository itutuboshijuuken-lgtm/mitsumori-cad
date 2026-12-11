
(function(){
  "use strict";
  if (!/^https?:/.test(location.protocol)) return;
  var mine = Date.parse(document.lastModified) || 0, lastChk = 0, shown = false;
  var bar = document.createElement("div"); bar.id = "upd531"; bar.innerHTML = '新しい版があります<button type="button">更新</button>';
  bar.querySelector("button").onclick = function(){ location.replace(location.pathname + "?v=" + Date.now()); };
  document.body.appendChild(bar);
  function chk(){
    var now = Date.now(); if (shown || now - lastChk < 60000) return; lastChk = now;
    try {
      fetch(location.pathname + "?chk=" + now, {method: "HEAD", cache: "no-store"}).then(function(r){
        var lm = Date.parse(r.headers.get("last-modified") || "") || 0;
        if (mine && lm && lm - mine > 5000){ shown = true; bar.style.display = "flex"; }
      }).catch(function(){});
    } catch(e){}
  }
  setTimeout(chk, 3000);
  document.addEventListener("visibilitychange", function(){ if (!document.hidden) chk(); });
  setInterval(chk, 5 * 60000);
})();
