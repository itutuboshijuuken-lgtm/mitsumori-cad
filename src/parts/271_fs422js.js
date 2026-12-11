
/* CAD-422：上のボタンを「⋯」メニューへ（要素とIDはそのまま移動） */
(function(){
  var mm = document.querySelector("details.mo .mm");
  if (!mm) return;
  var ids = ["themeBtn227", "unitBtn319", "btnStyleBtn376", "saveBtn"];
  var frag = document.createDocumentFragment();
  ids.forEach(function(id){
    var el = document.getElementById(id);
    if (el) frag.appendChild(el);
  });
  var tr = document.getElementById("tradeRow");
  if (tr) frag.appendChild(tr);
  mm.insertBefore(frag, mm.firstChild);
  /* ヘッダーが低くなった分、--hdrH を付け直す（アプリ自身の付け方と同じ） */
  function hdr(){
    var hd = document.querySelector("header.top");
    if (hd) document.documentElement.style.setProperty("--hdrH", (document.body.classList.contains("fsDraw") ? 0 : hd.offsetHeight) + "px");
  }
  hdr(); setTimeout(hdr, 150);
  setTimeout(function(){ window.dispatchEvent(new Event("resize")); }, 250);
  /* 仕様の「見積を見る」の行を下端 sticky に */
  var st4 = document.getElementById("st4");
  if (st4){
    var b = [...st4.querySelectorAll("button")].find(function(x){ return x.textContent.trim() === "見積を見る"; });
    if (b){ var row = b.closest(".row") || b.parentElement; if (row) row.classList.add("fs422next"); }
  }
})();
