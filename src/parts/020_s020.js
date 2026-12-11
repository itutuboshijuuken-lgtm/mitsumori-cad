
/* ---------- ④見積を、すっきり：金額＋3ボタン＋「くわしく」 estMore ---------- */
(function(){
  const s = document.getElementById("st5"), top = document.getElementById("estTop"), share = document.getElementById("shareBtn"), sh = document.getElementById("toShorui"), tr = document.getElementById("trSendBtn"), pdf = document.getElementById("pdfBtn");
  if (!s || !top || !share || !sh || !tr) return;
  const grp = document.createElement("div"); grp.id = "estActs"; grp.style.cssText = "display:grid;gap:8px;margin:12px 0";
  [[share, "お客様へ送る（LINE）"], [sh, "📄 見積書を作る（請求書・領収書まで）"], [tr, "📤 職人さんへ図面を送る（金額なし）"]].forEach(([b, txt], i) => {
    b.textContent = txt; b.style.cssText = "width:100%;margin:0;min-height:54px;font-size:16px"; if (i === 0) b.classList.add("pri"); grp.appendChild(b);
  });
  if (pdf) pdf.textContent = "📄 かんたんPDF（見積書）";
  const more = document.createElement("details"); more.id = "estMore";
  const sm = document.createElement("summary");
  sm.style.cssText = "min-height:50px;display:flex;align-items:center;justify-content:center;gap:6px;border:1px solid #C9D2DC;border-radius:12px;background:#fff;font-size:15px;font-weight:700;color:#2563B0;padding:0 12px";
  sm.textContent = "見積の内訳・工程表を見る";
  more.appendChild(sm);
  const rest = [...s.children].filter(e => e !== top && e !== grp && !grp.contains(e) && e.previousElementSibling !== null && [...s.children].indexOf(e) > [...s.children].indexOf(top));
  top.after(grp);
  const body = document.createElement("div"); body.style.cssText = "padding-top:6px";
  rest.forEach(e => { if (e !== grp) body.appendChild(e); });
  more.appendChild(body); grp.after(more);
})();
