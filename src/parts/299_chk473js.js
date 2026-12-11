
/* CAD-473：「チェック」を上の列（置いた物のボタンがあった所）へ。押すと今まで通りチェックの一覧を出す。CAD-557：表示を「✔ チェック N」に変更（初めての人に何のボタンか分かる様に。変えたのは表示の文字だけで、チェック処理・件数の数え方・遷移先は不変） */
(function(){
  "use strict";
  function sync(){
    try {
      var lb = document.getElementById("listBtn"); if (!lb) return;
      var b = document.getElementById("chk473");
      if (!b){ b = document.createElement("button"); b.id = "chk473"; b.type = "button"; b.title = "見積の前のチェック";
        b.onclick = function(){ var c = document.querySelector('#chips434 [data-w="check"]'); if (c) c.click(); else toast("チェックは間取りの画面で使えます"); };
        lb.parentNode.insertBefore(b, lb); }
      var c = document.querySelector('#chips434 [data-w="check"]'), t = c ? c.textContent.replace(/\s+/g, " ").trim() : "✔ チェック";
      var m = t.match(/(\d+)\s*$/), want = m ? "✓ チェック " + m[1] : "✓ チェック";
      if (b.textContent !== want) b.textContent = want;
      b.classList.toggle("ok473", !m);
      b.style.display = c ? "" : "none";
    } catch(e){}
  }
  setInterval(sync, 700); sync();
})();
