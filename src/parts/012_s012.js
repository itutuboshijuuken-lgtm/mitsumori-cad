
// アプリ名：「見積即答CAD」に決定（2026/11/3）。変えるときはここ1か所だけ
const APP_NAME = "見積即答CAD";
document.title = APP_NAME; { const h = document.querySelector("h1"); if (h) h.textContent = APP_NAME; }
document.querySelectorAll(".mo .mm button").forEach(function(b){b.addEventListener("click",function(){b.closest("details").open=false})})