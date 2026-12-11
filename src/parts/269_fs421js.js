
/* CAD-421：完成図の入れ替え＋モード判定（見た目と並びだけ） */
(function(){
  var st6 = document.getElementById("st6");
  if (!st6) return;
  /* 凡例・説明の引き出しパネル */
  var d = document.createElement("div");
  d.className = "fs421drawer"; d.hidden = true;
  var h = document.createElement("div"); h.className = "fs418dh";
  var b = document.createElement("b"); b.textContent = "説明・凡例";
  var c = document.createElement("button"); c.type = "button"; c.textContent = "× 閉じる";
  c.addEventListener("click", function(){ d.hidden = true; });
  h.appendChild(b); h.appendChild(c); d.appendChild(h);
  var lg = document.getElementById("pvLegend");
  if (lg) d.appendChild(lg);
  st6.appendChild(d);
  var bar = document.createElement("div"); bar.className = "fs421bar";
  var tb = document.createElement("button"); tb.type = "button"; tb.className = "btn sub"; tb.textContent = "説明・凡例を見る";
  tb.addEventListener("click", function(){ d.hidden = !d.hidden; });
  bar.appendChild(tb);
  var pvBar = document.getElementById("pvBar");
  if (pvBar && pvBar.parentNode === st6) st6.insertBefore(bar, pvBar.nextSibling);
  else st6.appendChild(bar);
  /* モード判定：部屋チップ列が見えていれば室内図（fsRm）、それ以外は完成図（fsPv） */
  var rb = document.getElementById("roomBar");
  function upd(){
    var vis = !st6.hidden;
    var room = false;
    if (vis && rb && !rb.hidden && getComputedStyle(rb).display !== "none" && rb.getBoundingClientRect().height > 0) room = true;
    st6.classList.toggle("fsRm", room);
    st6.classList.toggle("fsPv", vis && !room);
    var pvVis = pvBar && !pvBar.hidden && getComputedStyle(pvBar).display !== "none";
    bar.style.display = (vis && !room && pvVis) ? "" : "none";
  }
  new MutationObserver(upd).observe(st6, { attributes: true, attributeFilter: ["class", "hidden"] });
  if (rb) new MutationObserver(upd).observe(rb, { attributes: true, attributeFilter: ["class", "hidden", "style"] });
  document.addEventListener("click", function(){ setTimeout(upd, 30); }, true);
  setInterval(upd, 700);
  upd();
})();
