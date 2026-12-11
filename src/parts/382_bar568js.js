
/* ===== CAD-568：表示切替トレイの開閉。模型の切替処理・部屋選択・表示設定/資料の導線は
   既存（#modelDock の同期・#h3dView254・#modelLocation）のまま使い、ここでは
   「トレイの開閉・位置・開いている間の誤操作防止」だけを足す ===== */
(function(){
  "use strict";
  var section = document.getElementById("st6"), dock = document.getElementById("modelDock"),
      bar = document.getElementById("ctl530"), cnv = document.getElementById("h3d");
  if (!section || !dock || !bar || !cnv) return;
  var card = cnv.closest(".card"); if (!card) return;
  if (getComputedStyle(card).position === "static") card.style.position = "relative";
  document.body.classList.add("has568");
  card.appendChild(dock);   /* トレイはカードの中へ（バーの上に重ねるため） */
  var close = document.createElement("button");
  close.type = "button"; close.className = "t568close"; close.textContent = "閉じる ×";
  close.setAttribute("aria-label", "表示切替を閉じる");
  dock.appendChild(close);
  var tgl = document.createElement("button");
  tgl.type = "button"; tgl.id = "tgl568";
  tgl.setAttribute("aria-label", "表示切替"); tgl.setAttribute("aria-expanded", "false");
  tgl.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/></svg><span class="nm568">外観</span><span class="car568">▴</span>';
  bar.appendChild(tgl);
  var open = false;
  function place(){ dock.style.bottom = (card.clientHeight - bar.offsetTop + 8) + "px"; }
  function setOpen(v){
    if (v === open) { if (v) place(); return; }
    open = v;
    dock.classList.toggle("t568open", v);
    bar.classList.toggle("t568lock", v);
    tgl.setAttribute("aria-expanded", String(v));
    if (v) place();
  }
  tgl.addEventListener("click", function(){ setOpen(!open); });
  close.addEventListener("click", function(){ setOpen(false); });
  dock.querySelectorAll("[data-model]").forEach(function(b){ b.addEventListener("click", function(){ setOpen(false); }); });
  dock.addEventListener("pointerdown", function(e){ e.stopPropagation(); }, true);
  function sync(){
    var active = section.classList.contains("modelActive");
    if (!active && open) setOpen(false);
    var cur = dock.querySelector('[data-model][aria-pressed="true"]');
    if (cur){ var nm = tgl.querySelector(".nm568"), t = cur.textContent.trim(); if (nm && nm.textContent !== t) nm.textContent = t; }
    if (open) place();
  }
  setInterval(sync, 300);
  window.addEventListener("resize", function(){ if (open) place(); });
})();
