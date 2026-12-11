
(function(){ "use strict";
  function decorate(){
    try {
      var box = document.getElementById("rfRooms"); if (!box) return;
      var R = null;
      box.querySelectorAll(":scope > button.set[data-rr]").forEach(function(b){
        if (!R) R = roomsCalc();
        var cid = b.dataset.rr, rm = R.byCid[cid]; if (!rm) return;
        var w = document.createElement("div"); w.className = "row254"; b.parentNode.insertBefore(w, b); w.appendChild(b);
        var off = roomIsNoWork(rm);
        var n = document.createElement("button"); n.type = "button"; n.className = "nw254" + (off ? " on254" : "");
        n.innerHTML = off ? "工事あり<br>に戻す" : "×<br>工事なし";
        if (S.mode === "zo"){ n.disabled = true; n.classList.add("lock254"); n.title = "新築では使いません"; }   /* 新築・増築：うっすら表示で押せない */
        else n.onclick = function(){ try { roomNoWorkToggle(cid); drawRfRooms(); } catch(e){} };
        w.appendChild(n);
      });
    } catch(e){}
  }
  setInterval(decorate, 400);
})();
