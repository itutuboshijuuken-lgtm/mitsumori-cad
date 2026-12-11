
/* CAD-475：見本・定型を選んだら引き出しを閉じる（図面が見えるように） */
document.addEventListener("click", function(e){
  var d = e.target.closest && e.target.closest("#st1 .fs418drawer"); if (!d) return;
  if (e.target.closest("#presetBox363 button,#presetBox363 [data-k],#presetBox363 .card,[data-preset]")) setTimeout(function(){ d.hidden = true; }, 50);
}, true);
