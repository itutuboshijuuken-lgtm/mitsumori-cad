
/* CAD-420：屋根の入れ替え（見た目と並びだけ。要素とIDはそのまま移動） */
(function(){
  var st3 = document.getElementById("st3");
  var sec = document.getElementById("sec");
  if (!st3 || !sec) return;
  var card = sec.closest(".card");
  if (!card) return;
  card.classList.add("fs420stage");
  st3.insertBefore(card, st3.firstChild);
  var scroll = document.createElement("div");
  scroll.className = "fs420scroll";
  st3.insertBefore(scroll, card.nextSibling);
  /* 設定群を元の順番のままスクロール領域へ（flowNext と断面カード以外） */
  [...st3.children].forEach(function(ch){
    if (ch !== card && ch !== scroll && !ch.classList.contains("flowNext")) scroll.appendChild(ch);
  });
})();
