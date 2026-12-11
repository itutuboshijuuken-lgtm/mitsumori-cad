
/* CAD-419：室内図の入れ替え（見た目と並びだけ。要素とIDはそのまま移動） */
(function(){
  var st6 = document.getElementById("st6");
  if (!st6) return;
  /* 図面ステージ：平面＋展開図を1つのスクロール領域へ */
  var stage = document.createElement("div");
  stage.className = "fs419stage";
  var mp = document.getElementById("miniPlan219");
  var eb = document.getElementById("elevBox");
  if (mp && eb){
    mp.parentNode.insertBefore(stage, mp);
    stage.appendChild(mp); stage.appendChild(eb);
  }
  /* 器具の引き出しパネル */
  var d = document.createElement("div");
  d.className = "fs419drawer"; d.hidden = true;
  var h = document.createElement("div"); h.className = "fs418dh";
  var b = document.createElement("b"); b.textContent = "置く物・器具";
  var c = document.createElement("button"); c.type = "button"; c.textContent = "× 閉じる";
  c.addEventListener("click", function(){ d.hidden = true; });
  h.appendChild(b); h.appendChild(c); d.appendChild(h);
  ["fxBranch219", "fxMenu", "fxHint", "fxList"].forEach(function(id){
    var el = document.getElementById(id);
    if (el) d.appendChild(el);
  });
  st6.appendChild(d);
  /* 開閉バー */
  var bar = document.createElement("div"); bar.className = "fs419bar";
  var tb = document.createElement("button"); tb.type = "button"; tb.className = "btn"; tb.textContent = "器具を置く";
  d.id = "roomFixtureDrawer";
  tb.setAttribute("aria-controls", d.id);
  const syncDrawerButton = () => tb.setAttribute("aria-expanded", String(!d.hidden));
  syncDrawerButton();
  new MutationObserver(syncDrawerButton).observe(d, {attributes:true, attributeFilter:["hidden"]});
  tb.addEventListener("click", function(){ d.hidden = !d.hidden; });
  bar.appendChild(tb);
  st6.appendChild(bar);
  /* 器具を選んだら閉じる（分岐の切替と一覧の編集では閉じない） */
  d.addEventListener("click", function(e){
    if (e.target.closest && e.target.closest("[data-fk]")) setTimeout(function(){ d.hidden = true; }, 60);
  });
  /* 室内図モードの判定：st6表示中 かつ pvOn でない */
  function upd(){ st6.classList.toggle("fsRoom", !st6.hidden && !st6.classList.contains("pvOn")); }
  new MutationObserver(upd).observe(st6, { attributes: true, attributeFilter: ["class", "hidden"] });
  document.addEventListener("click", function(){ setTimeout(upd, 30); }, true);
  upd();
})();
