
/* ---------- 手順の流れ：間取り → 屋根/室内図 → 仕様 → 見積 ---------- */
(function(){
  const add = (id, label, fn) => { const s = document.getElementById(id); if (!s || s.querySelector(".flowNext")) return; const r = document.createElement("div"); r.className = "row flowNext"; r.style.marginTop = "12px"; r.innerHTML = `<button class="btn pri" type="button">${label}</button>`; r.firstChild.onclick = () => go(fn()); s.appendChild(r); };
  add("stM", "次へ", () => RF() ? 6 : (HB.__elevStep ? HB.__elevStep() : 3));
  add("st6", "次へ（仕様）", () => 4);
})();
