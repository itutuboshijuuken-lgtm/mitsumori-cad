
/* ===== CAD-292：間仕切りの形の選択シート =====
   コントローラーの「形：○○」ボタンと、編集画面（partSheet）の「壁の形」の段から使う。
   形は q.wf に記録（無い＝普通の壁）。垂れ壁・腰壁は高さを数字で入れられる。
   仮の初期値：腰壁＝床から900mm、垂れ壁＝天井から600mm下がり。 */
function partFormSheet292(i){
  const q = (typeof S !== "undefined" && S && S.parts2D) ? S.parts2D[i] : null; if (!q) return;
  const f = partForm292(q);
  const hv = f === "tare" ? (q.wfh || 600) : f === "koshi" ? (q.top || q.wfh || 900) : 0;
  const desc = {full: "天井まで届く、今まで通りの壁です。", tare: "天井から下の途中まで下がる壁です。下は開いています。", koshi: "床から上の途中まで立つ壁です。上は開いています。", fuka: "今ある壁の前に下地を組んで、壁を前に出す形です。ふかした面（片面）の下地・ボード・仕上げが見積に入ります。", open: "壁はありません。部屋の分かれと床の境だけが残り、壁としては見積に入りません。"}[f];
  $("mbox").innerHTML = `<h3>間仕切りの形</h3>
    <div class="seg">${["full", "tare", "koshi", "fuka", "open"].map(k => `<button data-wf292="${k}" aria-pressed="${f === k}" type="button">${PFN292[k]}</button>`).join("")}</div>
    <p class="hint" style="margin-top:8px">${desc}</p>
    ${f === "tare" || f === "koshi" ? `<div class="sub2" style="margin-top:8px">${f === "tare" ? "天井からの下がり" : "床からの高さ"}：<b>${fmt(hv)}</b>mm</div><div class="chips"><button data-h292="-100" type="button">−100</button><button data-h292="-10" type="button">−10</button><button data-h292="10" type="button">＋10</button><button data-h292="100" type="button">＋100</button><button data-h292="pad" type="button">数字で</button></div>` : ""}
    <div class="row"><button class="btn pri" id="pfOk292" type="button">OK</button></div>`;
  $("modal").hidden = false;
  $("mbox").querySelectorAll("[data-wf292]").forEach(x => x.onclick = () => { if (x.dataset.wf292 === f) return; pushUndo(); setPartForm292(q, x.dataset.wf292); save(); drawPlan(); partFormSheet292(i); });
  $("mbox").querySelectorAll("[data-h292]").forEach(x => x.onclick = () => {
    const v = x.dataset.h292;
    if (v === "pad"){ $("modal").hidden = true; openPad({title: f === "tare" ? "天井からの下がり" : "床からの高さ", unit: "mm", std: false, value: hv, done: nv => { if (nv != null && nv > 0){ pushUndo(); setPartForm292(q, f, nv); save(); drawPlan(); } partFormSheet292(i); }});
    } else { pushUndo(); setPartForm292(q, f, hv + (+v)); save(); drawPlan(); partFormSheet292(i); }
  });
  $("pfOk292").onclick = () => { $("modal").hidden = true; drawPlan(); };
}
window.__form292 = true;
