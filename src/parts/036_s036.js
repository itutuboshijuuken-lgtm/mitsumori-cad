
/* ---------- 窓・ドアの状態（新設・既存・インプラスなど）：ボタンを押すと、一覧から1回で選べる ---------- */
function sashPickState(i){
  const s = S.sashes[i]; if (!s) return;
  const D = {new: ["新設", "新しく付ける"], keep: ["既存のまま", "見積に入りません"], waku: ["窓枠交換", "窓はそのまま、窓枠だけ交換"], ip: ["インプラス", "今の窓の内側に内窓を付ける"], fusuma: ["襖 張替え", "既存の襖を張り替える"], shoji: ["障子 張替え", "既存の障子を張り替える"]};
  const cur = sState(s);
  $("mbox").innerHTML = `<h3>${i + 1}番　${s.cat} ${fmt(s.w)}</h3><p class="hint" style="margin-top:0">どうしますか？</p>${(ipOK(s) && sState(s) === "new" && sOptsMode149(s).includes("waku")) ? `<p class="hint" style="margin:0 0 6px">「既存のまま」を選ぶと、窓枠交換・インプラスが出ます。</p>` : ""}<div class="seg v">${sOptsShown(s).map(k => `<button type="button" data-sa2="${k}" aria-pressed="${cur === k}" style="min-height:54px;text-align:left;padding:6px 12px;${cur === k ? "background:var(--ai);color:#fff" : ""}"><b>${D[k][0]}</b><br><small style="font-weight:400;opacity:.85">${D[k][1]}</small></button>`).join("")}</div><div class="row" style="margin-top:8px"><button class="btn sub" id="sa2Close" type="button">閉じる</button></div>`;
  $("modal").hidden = false;
  $("mbox").querySelectorAll("[data-sa2]").forEach(b => b.onclick = () => { try { pushUndo(); } catch(e){} s.st = b.dataset.sa2; $("modal").hidden = true; save(); drawPlan(); try { drawSash(); } catch(e){} toast(`${i + 1}番：${SST[s.st][0]}`); });
  $("sa2Close").onclick = () => { $("modal").hidden = true; };
}
(function(){
  const bar = document.getElementById("selBar"); if (!bar) return;
  const bind = () => { const b = document.getElementById("sbSt"); if (b && typeof sel !== "undefined" && sel && sel.t === "o" && !b.dataset.pk2){ b.dataset.pk2 = "1"; b.onclick = e => { if (e){ e.preventDefault(); e.stopPropagation(); } sashPickState(sel.i); }; } };
  new MutationObserver(bind).observe(bar, {childList: true, subtree: true}); bind();
})();
