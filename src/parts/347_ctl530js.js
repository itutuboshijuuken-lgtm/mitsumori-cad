
(function(){
  "use strict";
  var cnv = document.getElementById("h3d"), joy = document.getElementById("joy525"), put = document.getElementById("put529");
  if (!cnv || !joy || !put) return;
  var row = document.createElement("div"); row.id = "ctl530";
  cnv.parentNode.insertBefore(row, cnv.nextSibling);
  row.appendChild(joy); row.appendChild(put);
  setInterval(function(){ var on = joy.style.display === "block"; if (row.classList.contains("on530") !== on) row.classList.toggle("on530", on); }, 300);
})();
